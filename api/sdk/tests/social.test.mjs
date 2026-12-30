import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cellsOf, dimensions, sampleBundle } from "./sample.mjs";
import { once } from "node:events";
import { startSocialService } from "../../examples/social-service/server.mjs";
import { createHub } from "../../examples/social-service/hub.mjs";

// Only fixed repository fixtures are run. No user projects are evaluated.
const source = path => readFileSync(new URL(path, import.meta.url), "utf8");
const { main, assets, ...extension } = sampleBundle("social");
const adapter = source("../social.js");
const social = new Function(adapter + "\nreturn createSocial;")();
const compileFixture = script => new Function("input", "transport", '"use strict";\n' + adapter + "\n" +
  source("../scene.js") + "\n" + source("../runtime.js") + "\nconst { ctx, ui, finish, scene, lumina } = createLumina(input, transport);\n" +
  script + "\nreturn main(ctx).then(finish);");
const evaluate = compileFixture(main);
const [origin] = extension.origins;
const [gameServer] = extension.servers;
const configured = { ...extension, origins: ["https://chat.example.net"], servers: ["play.example.net:25566"] };
const rejected = (promise, code) => assert.rejects(promise, error => error.code === code);

// Some systems assign ephemeral ports from a range that overlaps Fetch's
// blocked ports. Probe only our own fixture before any guest or POST exists.
async function fixtureOrigin(t, servers, clock) {
  for (let attempt = 1; ; attempt++) {
    const server = await startSocialService({ port: 0, servers, clock });
    const close = async () => {
      const closed = once(server, "close");
      server.close();
      server.closeAllConnections();
      await closed;
    };
    try {
      const { address, port } = server.address();
      assert.equal(address, "127.0.0.1");
      const local = "http://127.0.0.1:" + port;
      const probe = await fetch(local + "/v1/status", {
        method: "HEAD", redirect: "error", signal: AbortSignal.timeout(3000)
      });
      assert.equal(probe.status, 405);
      t.after(close);
      return local;
    } catch (error) {
      await close();
      if (attempt >= 5 || !(error instanceof TypeError) || error.cause?.message !== "bad port") throw error;
    }
  }
}

async function fixture(t, { manifest = extension, preview = true } = {}) {
  let now = Date.UTC(2026, 0, 1);
  const [serviceOrigin] = manifest.origins;
  const local = await fixtureOrigin(t, manifest.servers, () => now);
  const calls = [];
  async function post(url, body) {
    const target = new URL(url);
    assert.equal(target.origin, serviceOrigin);
    assert.equal(target.search, "");
    calls.push(target.pathname.split("/").pop());
    // Rewrite only in this test. Public hosts never access a server on this machine.
    const response = await fetch(local + target.pathname, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      redirect: "error"
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    return response.json();
  }
  return {
    local, post, calls, manifest, preview, advance(ms) { now += ms; },
    async guest(name) {
      const client = social({ post }, serviceOrigin);
      const session = await client.connect(name);
      const { me } = await client.snapshot();
      return { client, session, id: me.id };
    }
  };
}

test("three guests, friend consent, DMs, unread invites, revocation and room privacy", async t => {
  const app = await fixture(t);
  const { client: a, id: aid, session } = await app.guest("River");
  const { client: b, id: bid } = await app.guest("杉木");
  const { client: c, id: cid } = await app.guest("Jules");
  const ab = "dm:" + bid, ba = "dm:" + aid;
  assert.notEqual(aid, session);
  assert.ok(!JSON.stringify(await b.snapshot()).includes(session));
  await rejected(a.send(ab, "too soon"), "not_friends");
  await rejected(c.snapshot(ab), "not_friends");
  await rejected(a.invite(bid, gameServer), "not_friends");
  await a.request(bid);
  assert.equal((await b.snapshot()).incoming[0].id, aid);
  assert.equal((await a.snapshot()).outgoing[0].id, bid);
  await rejected(a.accept(bid), "invalid_request");
  await rejected(c.accept(aid), "invalid_request");
  await b.decline(aid);
  assert.equal((await a.snapshot()).outgoing.length, 0);
  await a.request(bid);
  await b.accept(aid);
  assert.equal((await a.snapshot()).friends[0].id, bid);
  await a.send("survival", "Join us");
  assert.equal((await c.snapshot("survival")).messages[0].from.id, aid);
  assert.equal((await c.snapshot()).messages.length, 0);
  await a.send(ab, "私信");
  await a.invite(bid, gameServer);
  await rejected(a.invite(bid, "unlisted.example.com"), "invalid_server");
  assert.equal((await b.snapshot()).friends[0].unread, 2);
  const messages = (await b.snapshot(ba)).messages;
  assert.equal(messages[0].text, "私信");
  assert.equal(messages[1].server, gameServer);
  assert.equal(messages[1].from.id, aid);
  assert.equal((await b.snapshot()).friends[0].unread, 0);
  await rejected(c.snapshot(ba), "not_friends");
  await rejected(a.send("dm:" + cid, "not a friend"), "not_friends");

  await b.block(aid);
  assert.equal((await b.snapshot()).blocked[0].id, aid);
  assert.equal((await a.snapshot()).friends.length, 0);
  assert.ok(!(await a.snapshot()).people.some(p => p.id === bid));
  assert.equal((await b.snapshot("survival")).messages.length, 0);
  await rejected(a.send(ab, "hidden"), "not_friends");
  await rejected(a.request(bid), "unavailable");
  await b.unblock(aid);
  await rejected(a.send(ab, "friendship is not restored"), "not_friends");
  await b.request(aid);
  await a.accept(bid);
  assert.equal((await a.snapshot(ab)).messages.length, 0);
  await b.remove(aid);
  await rejected(a.snapshot(ab), "not_friends");
  await a.leave();
  await rejected(a.snapshot(), "session_expired");
  await rejected(social({ post: app.post }, origin, session).snapshot(), "session_expired");
  assert.equal((await c.snapshot("survival")).messages.length, 0);
  assert.notEqual((await app.guest("River")).id, aid);
});

test("session lifetime, name normalization, presence and input validation", async t => {
  const app = await fixture(t);
  const { client: a, id: aid } = await app.guest("Kite");
  const { client: b, id: bid } = await app.guest("Rook");
  await rejected(app.guest(" ＫＩＴＥ "), "name_taken");
  await rejected(app.guest("☁️"), "invalid_name");
  await rejected(app.guest("a".repeat(21)), "invalid_name");
  await rejected(a.send("lobby", " "), "invalid_message");
  await rejected(a.send("lobby", "A\nB"), "invalid_message");
  await rejected(a.send("lobby", "x\u202ey"), "invalid_message");
  await rejected(a.send("lobby", "\u200d"), "invalid_message");
  await a.send("lobby", "建造者 👩‍💻");
  assert.equal((await b.snapshot()).messages[0].text, "建造者 👩‍💻");
  await rejected(a.send("lobby", "🌿".repeat(241)), "invalid_message");
  await a.send("lobby", "🌿".repeat(240));
  await rejected(a.snapshot("unknown"), "invalid_channel");
  await rejected(a.request(aid), "unavailable");
  await a.request(bid);
  await b.accept(aid);
  app.advance(45_000);
  assert.equal((await b.snapshot()).friends[0].online, false);
  app.advance(30 * 60_000 - 45_000);
  assert.equal((await b.snapshot()).friends.length, 0);
  await rejected(a.snapshot(), "session_expired");
  assert.equal((await b.snapshot()).messages.length, 0);
});

test("bounded room history, guest capacity and independent rate limits", () => {
  let now = 0;
  const hub = createHub({ clock: () => now });
  const session = hub.dispatch("connect", { name: "Sage" }).data;
  const send = i => hub.dispatch("send", { session, channel: "lobby", text: String(i) });
  const read = () => hub.dispatch("snapshot", { session, channel: "lobby" });
  for (let i = 0; i < 30; i++) assert.equal(send(i).ok, true);
  assert.equal(send(30).error, "rate_limited");
  const { messages } = read().data;
  assert.equal(messages.length, 24);
  assert.equal(messages[0].text, "6");
  for (let i = 1; i < 90; i++) assert.equal(read().ok, true);
  assert.equal(read().error, "rate_limited");
  now += 60_000;
  assert.ok(send(31).ok && read().ok);
  for (let i = 0; i < 63; i++) assert.equal(hub.dispatch("connect", { name: "p" + i }).ok, true);
  assert.equal(hub.dispatch("connect", { name: "Extra" }).error, "full");
  now += 30 * 60_000;
  hub.expire();
  assert.equal(read().error, "session_expired");
  assert.ok(hub.dispatch("connect", { name: "Sage" }).ok);
});

test("HTTP transport accepts only bounded UTF-8 JSON posts and explicit fields", async t => {
  const { local, post } = await fixture(t);
  const url = local + "/v1/connect";
  const raw = (body, headers = {}) => fetch(url, {
    method: "POST", body, headers: { "Content-Type": "application/json", ...headers }
  });
  assert.equal((await fetch(url)).status, 405);
  assert.equal((await fetch(url + "?query=1", { method: "POST" })).status, 404);
  assert.equal((await raw("{}", { origin: "https://preview.example.com" })).status, 403);
  assert.equal((await raw("{}", { "content-type": "text/plain" })).status, 415);
  assert.equal((await raw("{")).status, 400);
  assert.equal((await raw(Uint8Array.of(0xff))).status, 400);
  assert.equal((await raw("a".repeat(8193))).status, 413);
  const chunks = new ReadableStream({
    start(stream) {
      stream.enqueue(new Uint8Array(8192));
      stream.enqueue(new Uint8Array(1));
      stream.close();
    }
  });
  const streamed = await fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" }, duplex: "half", body: chunks
  });
  assert.equal(streamed.status, 413);
  for (const body of [null, 3, [], { name: 1 }, { name: "A", id: "forged" }]) {
    assert.equal((await post(origin + "/v1/connect", body)).error, "invalid_request");
  }
  assert.equal((await post(origin + "/v1/constructor", {})).error, "invalid_request");
  assert.equal((await post(origin + "/v1/snapshot", { session: "missing", channel: "lobby" })).error, "session_expired");
});

test("adapter rejects malformed replies, unknown service codes and credential-bearing origins", async () => {
  const broken = value => social({ post: async () => value }, origin, "test");
  await rejected(broken(null).connect("a"), "invalid_response");
  await rejected(broken({ ok: false, error: "unexpected" }).snapshot(), "invalid_response");
  await rejected(broken({ ok: true, data: {} }).snapshot(), "invalid_response");
  const hub = createHub();
  const session = hub.dispatch("connect", { name: "Bee" }).data;
  const snapshot = hub.dispatch("snapshot", { session, channel: "lobby" });
  const contact = { id: "spruce", name: "Spruce", online: true };
  snapshot.data.friends.push(contact);
  snapshot.data.incoming.push(contact);
  await rejected(broken(snapshot).snapshot(), "invalid_response");
  await rejected(broken({ ok: true, data: 1 }).leave(), "invalid_response");
  assert.throws(() => social({}, "https://person@social.example.com"), { code: "invalid_url" });
  assert.throws(() => social({}, "http://social.example.com"), { code: "invalid_url" });
});

test("custom services must use the documented token, contact, room and message limits", async () => {
  const client = data => social({ post: async () => ({ ok: true, data }) }, origin, "test");
  for (const length of [1, 256]) assert.equal((await client("x".repeat(length)).connect("Guest")).length, length);
  for (const value of ["", "x".repeat(257), 123]) await rejected(client(value).connect("Guest"), "invalid_response");
  const peer = i => ({ id: "guest" + i, name: "Guest " + i, online: true });
  const people = Array.from({ length: 64 }, (_, i) => peer(i));
  const max = {
    me: peer(65), channel: "lobby", rooms: ["lobby", "survival", "craft", "build"],
    people, friends: [{ ...peer(0), unread: 999 }], incoming: people.slice(1, 22),
    outgoing: people.slice(22, 43), blocked: people.slice(43),
    messages: Array.from({ length: 24 }, (_, i) => ({ id: "m" + i, from: peer(0), at: i, text: "Hello" }))
  };
  assert.deepEqual(await client(max).snapshot(), max);
  const invalid = [
    { me: { ...max.me, online: 1 } }, { me: { ...max.me, name: " " } }, { me: { ...max.me, name: "A".repeat(21) } },
    { channel: "survival" }, { rooms: ["lobby", "lobby"] }, { rooms: ["survival"] }, { rooms: [...max.rooms, "one"] },
    { people: [...people, peer(64)] }, { people: [peer(1), peer(1)] }, { incoming: [peer(0)] },
    { blocked: [...max.blocked, peer(64)] }, { messages: [...max.messages, { ...max.messages[0], id: "extra" }] },
    { messages: [max.messages[0], max.messages[0]] },
    ...[-1, 0.5, 1000].map(unread => ({ friends: [{ ...peer(0), unread }] }))
  ];
  for (const fields of invalid) await rejected(client({ ...max, ...fields }).snapshot(), "invalid_response");
});

test("desktop setup blocks sending a guest name until both placeholder addresses are replaced", async () => {
  const input = {
    app: { api: 1, preview: false }, assets: dimensions({ assets }), state: {}, storage: {}, extension, locale: "en",
    form: { guest: "Example" }, event: { type: "action", id: "connect" }
  };
  const noNetwork = () => assert.fail("A placeholder cannot be contacted");
  for (const manifest of [extension, { ...extension, origins: configured.origins }, { ...extension, servers: configured.servers }]) {
    const result = await evaluate({ ...input, extension: manifest }, noNetwork);
    assert.match(result.view.title, /Set up/);
    assert.deepEqual(result.state, {});
  }
  const manage = await evaluate({ ...input, event: { type: "action", id: "manage" } }, noNetwork);
  assert.deepEqual(manage.effect, { type: "navigate", target: "extensions" });
});

function simulatedPlayer(app, locale, render = evaluate) {
  let state = {};
  let form = {};
  let result;
  let online = true;
  const cells = () => cellsOf(result.view);
  async function event(type, id = "", values = {}) {
    if (type === "action") assert.ok(cells().some(c => c.id === id && c.enabled !== false), "Button or input missing: " + id);
    const input = {
      app: { api: 1, preview: app.preview }, assets: dimensions({ assets }), extension: app.manifest, locale, event: { type, id }, state,
      form: { ...form, ...values }, storage: {}
    };
    const before = app.calls.length;
    result = await render(input, async ({ method, url, body }) => {
      assert.equal(method, "post");
      if (!online) return { ok: false, error: "network_error" };
      return { ok: true, value: await app.post(url, body) };
    });
    assert.ok(app.calls.length - before <= 4);
    if (type === "tick") assert.ok(app.calls.slice(before).every(call => call === "snapshot"));
    if (type !== "action") assert.equal(result.effect, null);
    state = structuredClone(result.state);
    form = Object.fromEntries(cells().filter(c => c.kind === "input").map(c => [c.id, c.value]));
    if (state.session) assert.ok(!JSON.stringify(result.view).includes(state.session));
    assert.deepEqual(result.storage, {});
    return result;
  }
  return {
    open: () => event("open"),
    async enter(guest) { await event("open"); return event("action", "guest", { guest }); },
    click: (id, values) => event("action", id, values),
    tick: values => event("tick", "", values),
    button(prefix) {
      const found = cells().find(c => c.id?.startsWith(prefix));
      assert.ok(found, "Button missing: " + prefix);
      return found.id;
    },
    connection(value) { online = value; },
    draft() { return form.draft; }
  };
}

test("offline camp isolates private drafts, joins and chat from real services", async () => {
  const local = {
    manifest: extension, preview: false, calls: [],
    post() { assert.fail("Offline camp must not make an HTTP request"); }
  };
  const app = simulatedPlayer(local, "en");
  const entry = await app.open();
  assert.ok(cellsOf(entry.view).some(c => c.kind === "image" && c.text === "camp"));
  assert.ok(!cellsOf(entry.view).some(c => c.id === "guest"));
  const camp = await app.click("rehearse");
  assert.equal(camp.state.session, undefined);
  assert.ok(JSON.stringify(camp.view).includes("Offline demo"));
  await app.tick({ draft: "Room draft" });
  await app.click("contacts");
  await app.click("dm:pip");
  assert.equal(app.draft(), "");
  await app.tick({ draft: "Private draft" });
  await app.click("room:lobby");
  assert.equal(app.draft(), "Room draft");
  await app.click("contacts");
  await app.click("dm:pip");
  assert.equal(app.draft(), "Private draft");
  const joined = await app.click("join:welcome");
  assert.equal(joined.effect, null);
  assert.ok(joined.toast);
  await app.click("send");
  assert.equal(app.draft(), "");
  await app.click("contacts");
  await app.click("block:pip");
  assert.deepEqual((await app.click("leave")).state, {});
  const partial = simulatedPlayer({ ...local, manifest: { ...extension, servers: configured.servers } }, "en");
  assert.ok(!cellsOf((await partial.open()).view).some(c => c.id === "rehearse" || c.id === "guest"));
});

function tutorial() {
  const guide = source("../../examples/social-service/README.md");
  const sample = guide.match(/```js\r?\n([\s\S]*?)\r?\n```/);
  assert.ok(sample);
  return compileFixture(sample[1]);
}

test("the minimal chat tutorial works verbatim with two guests", async t => {
  const chat = tutorial();
  const app = await fixture(t);
  const a = simulatedPlayer(app, "en", chat);
  const b = simulatedPlayer(app, "zh-TW", chat);
  assert.equal((await a.enter("Pine")).view.title, "Lobby");
  assert.equal((await b.enter("Spruce")).view.title, "大廳");
  await a.click("send", { draft: "First message" });
  assert.match(JSON.stringify((await b.tick()).view), /First message/);
  await b.click("draft", { draft: "Second message" });
  assert.match(JSON.stringify((await a.tick()).view), /Second message/);
  assert.deepEqual((await a.click("leave")).state, {});
});

test("a failed send preserves the draft, recovery reads only and an acknowledged message stays cleared", async t => {
  for (const render of [tutorial(), evaluate]) {
    const app = await fixture(t);
    const guest = simulatedPlayer(app, "zh-CN", render);
    await guest.enter("Sky");
    guest.connection(false);
    await guest.click("send", { draft: "Wait" });
    assert.equal(guest.draft(), "Wait");
    const before = app.calls.length;
    guest.connection(true);
    await guest.click("retry");
    await guest.tick();
    assert.equal(guest.draft(), "Wait");
    assert.deepEqual(app.calls.slice(before), ["snapshot", "snapshot"]);

    // Simulate acknowledgement of the send followed by a failed refresh.
    const post = app.post;
    app.post = (url, body) => url.endsWith("/snapshot")
      ? { ok: false, error: "rate_limited" }
      : post(url, body);
    await guest.click("draft");
    assert.equal(guest.draft(), "");
    app.post = post;
    const recovered = await guest.click("retry");
    assert.match(JSON.stringify(recovered.view), /Wait/);
    assert.equal(guest.draft(), "");
    assert.equal(app.calls.filter(method => method === "send").length, 1);
  }
});

test("desktop client uses the configured HTTPS origin and exact game port through an isolated test transport", async t => {
  const app = await fixture(t, { manifest: configured, preview: false });
  const a = simulatedPlayer(app, "en");
  const b = simulatedPlayer(app, "zh-TW");
  await a.enter("Moss");
  await b.enter("Pine");
  await a.click("people");
  await a.click(a.button("request:"));
  await b.click("contacts");
  await b.click(b.button("accept:"));
  await a.click("contacts");
  await a.click(a.button("dm:"));
  await b.click(b.button("dm:"));
  await a.click("send", { draft: "See you there" });
  await a.click(a.button("invite:"));
  assert.match(JSON.stringify((await b.tick()).view), /See you there/);
  const result = await b.click(b.button("join:"));
  assert.deepEqual(result.effect, { type: "join", address: "play.example.net:25566" });
});

test("extension through the SDK and real loopback service, including Enter, polling and join gating", async t => {
  const app = await fixture(t);
  const a = simulatedPlayer(app, "zh-CN");
  const b = simulatedPlayer(app, "zh-TW");
  const c = simulatedPlayer(app, "en");
  assert.equal((await a.enter("山泉")).view.title, "伙伴大厅");
  assert.equal((await b.enter("溪水")).view.title, "夥伴大廳");
  await a.click("people");
  await a.click(a.button("request:"));
  await b.click("contacts");
  await b.click(b.button("accept:"));
  await a.click("contacts");
  await a.click(a.button("dm:"));
  await b.click(b.button("dm:"));
  await a.tick({ draft: "Hello" });
  assert.equal(a.draft(), "Hello");
  await a.click("draft");
  assert.equal(a.draft(), "");
  assert.match(JSON.stringify((await b.tick()).view), /Hello/);
  await a.click(a.button("invite:"));
  await b.tick();
  const join = b.button("join:");
  assert.deepEqual((await b.click(join)).effect, { type: "join", address: gameServer });
  await a.click("contacts");
  await a.click(a.button("remove:"));
  assert.equal((await b.click(join)).effect, null);
  assert.equal((await c.enter("Guest")).view.title, "Party lounge");
  await c.click("room:survival");
  c.connection(false);
  assert.match(JSON.stringify((await c.tick({ draft: "Wait" })).view), /interrupted/);
  c.connection(true);
  await c.click("retry");
  assert.equal(c.draft(), "Wait");
  assert.deepEqual((await c.click("leave")).state, {});
  app.advance(30 * 60_000);
  assert.deepEqual((await a.tick()).state, {});
});
