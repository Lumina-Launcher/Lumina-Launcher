import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { validateFixtures } from "../fixtures.mjs";
import { validatePackage } from "../validate.mjs";
import { startBook } from "../serve.mjs";

const sdk = dirname(import.meta.dirname);
const source = name => readFileSync(join(sdk, name + ".js"), "utf8");
const { createSimulator, createLumina } = new Function(
  ["simulator", "social", "runtime"].map(source).join("\n") + "\nreturn {createSimulator, createLumina};"
)();
const address = "play.example.org:25566", origin = "https://api.example.org", social = "https://chat.example.org";
const url = origin + "/news?channel=a&lang=en";
const manifest = {
  api: 1, id: "example.fixtures", version: "1.0.0", author: "Demo", name: "Local fixtures",
  permissions: ["network", "servers.status"], origins: [origin, social, "https://api.example.com"],
  servers: [address, "away.example.org", "other.example.org", "play.example.com"]
};
const main = 'function main(ctx) { return ctx.ui.page("Local", []); }';
const pkg = validatePackage({ ...manifest, main });
const mock = {
  status: [
    { address, players: { online: 9, max: 40 }, version: "1.21.1", protocol: 767, motd: "Oak\n橡樹", latencyMs: 28 },
    { address: "away.example.org", error: "timeout" }
  ],
  http: [
    { method: "GET", url, json: { title: "Custom news", items: ["Tree"] } },
    { method: "POST", url, json: { saved: true } },
    { method: "GET", url: origin + "/missing", error: "http_error" },
    { method: "POST", url: origin + "/empty", json: null },
    { method: "GET", url: origin + "/unrelated", json: "unrelated private reply" }
  ],
  social: { origin: social, server: address }
};
const failed = error => ({ ok: false, error });
const ok = value => ({ ok: true, value });
const simulator = (fixture = mock, project = pkg) => createSimulator(validateFixtures(fixture, project));

test("status, GET and POST use exact matches and only the requested reply reaches the adapter", async () => {
  const sim = simulator();
  const input = sim.input(pkg);
  const markers = [];
  const run = req => sim.request(req, tag => markers.push(tag));
  assert.doesNotMatch(JSON.stringify(input), /Custom news|unrelated private reply|\/news\?|\/empty|fixtures":/);
  const status = run({ method: "status", address });
  assert.deepEqual(status, ok({ ...mock.status[0], online: true }));
  assert.deepEqual(run({ method: "status", address: "away.example.org" }), failed("timeout"));
  const get = run({ method: "get", url });
  assert.deepEqual(get, ok(mock.http[0].json));
  get.value.items.push("Local change");
  assert.deepEqual(run({ method: "get", url }).value.items, ["Tree"]);
  assert.deepEqual(run({ method: "post", url, body: { name: "private body" } }), ok({ saved: true }));
  assert.deepEqual(run({ method: "post", url: origin + "/empty", body: null }), ok(null));
  assert.deepEqual(run({ method: "get", url: origin + "/missing" }), failed("http_error"));
  assert.ok(markers.length && markers.every(tag => tag === "custom"));
  const misses = [
    { method: "status", address: "other.example.org" },
    { method: "get", url: origin + "/news?lang=en&channel=a" },
    { method: "get", url: origin + "/news" },
    { method: "get", url: origin + "/News?channel=a&lang=en" },
    { method: "get", url: origin + "/extra/../news?channel=a&lang=en" },
    { method: "get", url: url + "&private=do-not-log" },
    { method: "post", url: origin + "/missing", body: { token: "do-not-log" } }
  ];
  markers.length = 0;
  for (const req of misses) assert.deepEqual(run(req), failed("network_error"));
  assert.deepEqual(markers, misses.map(() => "unmatched"));
  assert.equal(run({ method: "get", url: "https://api.example.com/news" }).ok, true);
  assert.equal(run({ method: "status", address: "play.example.com" }).value.players.online, 7);

  const app = createLumina(input, run);
  const out = await app.run(async ctx => {
    const ping = await ctx.servers.status(address);
    const article = await ctx.net.get(url);
    const post = await ctx.net.post(url, { private: "never returned" });
    await assert.rejects(ctx.net.get(origin + "/missing"), e => e.code === "http_error");
    await assert.rejects(ctx.net.get(url), e => e.code === "request_limit");
    return ctx.ui.page(article.title, [ctx.ui.text(ping.motd), ctx.ui.toggle("save", "Saved", post.saved)]);
  });
  assert.equal(out.view.title, "Custom news");
  assert.equal(out.view.rows[0][0].label, "Oak\n橡樹");
  assert.equal(out.view.rows[1][0].checked, true);
  assert.doesNotMatch(JSON.stringify(out), /never returned|unrelated private reply|\/news\?/);
  assert.equal(out.effect, null);
});

test("explicit entries override sample data and the original simulator still works without a file", () => {
  const news = "https://api.example.com/news";
  const sim = simulator({
    http: [{ method: "GET", url: news, error: "network_error" }],
    status: [{ address: "play.example.com" }]
  });
  sim.input(pkg);
  let last;
  assert.deepEqual(sim.request({ method: "get", url: news }, tag => { last = tag; }), failed("network_error"));
  assert.equal(last, "custom");
  assert.deepEqual(sim.request({ method: "status", address: "play.example.com" }), ok({
    address: "play.example.com", online: true, players: { online: null, max: null },
    version: "", protocol: null, motd: "", latencyMs: 0
  }));
  const original = createSimulator();
  original.input(pkg);
  const untouched = () => assert.fail("No custom marker without mock.json");
  assert.equal(original.request({ method: "get", url: news }, untouched).value.events.length, 2);
  assert.equal(original.request({ method: "status", address: "play.example.com" }, untouched).value.players.online, 7);
  assert.deepEqual(original.request({ method: "get", url }, untouched), failed("network_error"));
});

test("permissions, destinations and POST body limits run before fixture matching", () => {
  const sim = simulator();
  const deny = () => assert.fail("A denied request must not inspect a fixture");
  sim.input({ ...pkg, permissions: [] });
  assert.deepEqual(sim.request({ method: "get", url }, deny), failed("permission_denied"));
  assert.deepEqual(sim.request({ method: "status", address }, deny), failed("permission_denied"));
  sim.input({ ...pkg, origins: [social], servers: ["play.example.com"] });
  assert.deepEqual(sim.request({ method: "get", url }, deny), failed("origin_denied"));
  assert.deepEqual(sim.request({ method: "status", address }, deny), failed("server_denied"));
  sim.input(pkg);
  assert.deepEqual(sim.request({ method: "post", url }, deny), failed("invalid_argument"));
  assert.deepEqual(sim.request({ method: "post", url, body: "界".repeat(11000) }, deny), failed("too_large"));
  assert.deepEqual(sim.request({ method: "post", url, body: "x".repeat(32766) }), ok({ saved: true }));
  assert.deepEqual(sim.request({ method: "get", url: "https://api.curseforge.com/news" }, deny), failed("origin_denied"));
});

test("a custom guest lobby uses its assigned origin and invitation address, without a real service", async () => {
  const sim = simulator();
  const connect = (project = pkg) => createLumina(sim.input(project), sim.request).ctx;
  const client = connect().social(social);
  const session = await client.connect("Skipper");
  assert.ok(session);
  const fresh = connect().social(social, session);
  assert.equal((await fresh.snapshot("dm:pip")).messages[0].server, address);
  await fresh.invite("pip", address);
  assert.equal((await fresh.snapshot("dm:pip")).messages.at(-1).server, address);
  await assert.rejects(fresh.invite("pip", "play.example.com"), e => e.code === "invalid_server");
  assert.deepEqual(sim.request({ method: "post", url: social + "/v1/connect?x=1", body: {} }), failed("network_error"));
  const other = connect({ ...pkg, id: "example.other" }).social(social, session);
  await assert.rejects(other.snapshot("lobby"), e => e.code === "session_expired");

  const onlyNetwork = { ...pkg, permissions: ["network"], servers: [] };
  const noServer = simulator({ social: { origin: social } }, onlyNetwork);
  const visitor = createLumina(noServer.input(onlyNetwork), noServer.request).ctx.social(social);
  await visitor.connect("Visitor");
  assert.equal((await visitor.snapshot("dm:pip")).messages[0].server, "play.example.com");
});

test("fixture fields, URLs, sizes, text, integer bounds and error codes are strict", () => {
  const endpoint = (extra = {}) => ({ method: "GET", url, json: false, ...extra });
  const status = (extra = {}) => ({ address, ...extra });
  const reject = (input, project = pkg) => assert.throws(() => validateFixtures(input, project),
    e => /^mock\.json/.test(e.message) && !e.message.includes("secret"));
  for (const input of [null, [], {}, { secret: 1 }, { http: [] }, { social: true }, { status: null },
    { status: [null] }, { http: [null] }, { social: { origin: "https://missing.example" } },
    { social: { origin: social, server: "invalid.example" } }, { social: { origin: social, secret: "x" } },
    { status: Array(17).fill(status()) }, { http: Array(33).fill(endpoint()) },
    { status: [status(), status()] }, { http: [endpoint(), endpoint()] }]) reject(input);
  reject({ status: [status()] }, { ...pkg, permissions: ["network", "game.join"] });
  reject({ http: [endpoint()] }, { ...pkg, permissions: ["servers.status"] });
  reject({ social: { origin: social } }, { ...pkg, permissions: ["game.join"] });
  for (const invalid of [
    status({ secret: true }), status({ address: "other.example" }), status({ online: false }),
    status({ players: null }), status({ players: { secret: 1 } }), status({ players: { max: -1 } }),
    status({ players: { online: 4294967296 } }), status({ version: "x".repeat(97) }),
    status({ motd: "🌳".repeat(513) }), status({ motd: "do\u202enot" }), status({ motd: null }),
    status({ protocol: 2147483648 }), status({ protocol: 1.5 }), status({ latencyMs: 5001 }),
    status({ latencyMs: -1 }), status({ error: "timeout", version: "x" }), status({ error: "http_error" })
  ]) reject({ status: [invalid] });
  const edge = {
    players: { online: 0, max: 4294967295 }, version: "x".repeat(96),
    protocol: -2147483648, motd: "🌳".repeat(512), latencyMs: 5000
  };
  assert.deepEqual(validateFixtures({ status: [status(edge)] }, pkg).status[0].reply, ok({ address, online: true, ...edge }));
  for (const invalid of [
    "http://api.example.org/x", "https://secret@api.example.org/", origin + "/#secret", origin + ":443/",
    origin + "\\secret", origin + "/a b", origin + ".evil.example", "https://api.curseforge.com/",
    "https://127.0.0.1", "https://localhost", origin + "/\udfff", "x".repeat(10000), origin + "/" + "x".repeat(2048)
  ]) reject({ http: [endpoint({ url: invalid })] });
  for (const item of [
    endpoint({ method: "PATCH" }), endpoint({ method: "get" }), { method: "POST", url },
    endpoint({ body: {} }), endpoint({ error: "timeout" }), { method: "GET", url, error: "secret" },
    endpoint({ json: "🌳".repeat(65536) }), endpoint({ json: "x".repeat(262143) }),
    endpoint({ json: { tooBig: Infinity } }), endpoint({ json: "\udfff" })
  ]) reject({ http: [item] });
  const depth = n => JSON.parse("[".repeat(n) + "null" + "]".repeat(n));
  validateFixtures({ http: [endpoint({ json: depth(64) })] }, pkg);
  reject({ http: [endpoint({ json: depth(65) })] });
  validateFixtures({ http: [endpoint({ json: "x".repeat(262142) })] }, pkg);
  for (const error of ["network_error", "timeout", "rate_limited", "invalid_response", "too_large", "address_denied"]) {
    const data = validateFixtures({ status: [{ address, error }], http: [{ method: "GET", url, error }] }, pkg);
    assert.deepEqual(data.status[0].reply, failed(error));
    assert.deepEqual(data.http[0].reply, failed(error));
  }
  for (const [lang, text] of [["zh-CN", "重复"], ["zh-TW", "重複"], ["en", "Duplicate"]]) {
    assert.throws(() => validateFixtures({ http: [endpoint(), endpoint()] }, pkg, lang), e => e.message.includes(text));
  }
});

function project(t) {
  const base = realpathSync(tmpdir());
  const root = mkdtempSync(join(base, "lumina-fixtures-"));
  t.after(() => {
    const path = realpathSync(root);
    assert.equal(dirname(path), base);
    assert.match(basename(path), /^lumina-fixtures-/);
    rmSync(path, { recursive: true, force: true });
  });
  writeFileSync(join(root, "lumina.json"), JSON.stringify(manifest));
  writeFileSync(join(root, "main.js"), main);
  return { root, file: join(root, "mock.json") };
}
const cli = (command, root) => spawnSync(process.execPath, [join(sdk, "cli.mjs"), "--lang", "en", command, root],
  { encoding: "utf8", timeout: 5000, windowsHide: true });
const previewHeaders = { "X-Lumina-Preview": "1" };

function get(base, route, headers = {}) {
  assert.equal(new URL(base).hostname, "127.0.0.1");
  return new Promise((resolve, reject) => {
    const req = request(base, { path: route, headers, timeout: 3000 }, res => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", text => { body += text; });
      res.on("end", () => resolve({ body, status: res.statusCode, headers: res.headers }));
    });
    req.on("timeout", () => req.destroy(new Error("Loopback timeout")));
    req.on("error", reject);
    req.end();
  });
}

test("preview reloads only validated local fixtures, repairs bad edits and keeps the package clean", { timeout: 20000 }, async t => {
  const { root, file } = project(t);
  const child = spawn(process.execPath, [join(sdk, "cli.mjs"), "--lang", "en", "preview", root],
    { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  try {
    const [line] = await once(child.stdout, "data", { signal: AbortSignal.timeout(5000) });
    const base = line.toString().match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
    assert.ok(base, line.toString());
    const route = "/project.preview.json";
    const snapshot = async () => {
      const response = await get(base, route, previewHeaders);
      assert.equal(response.status, 200, response.body);
      assert.equal(response.headers["cache-control"], "no-store");
      assert.equal(response.headers["access-control-allow-origin"], undefined);
      return JSON.parse(response.body);
    };
    const badEdit = async () => {
      const response = await get(base, route, previewHeaders);
      assert.equal(response.status, 422);
      assert.match(response.body, /mock\.json/);
      assert.doesNotMatch(response.body, /private|secret|\/news\?/i);
      assert.ok(!response.body.includes(root));
      return response.body;
    };
    assert.deepEqual(await snapshot(), { project: pkg, fixtures: null });
    writeFileSync(file, JSON.stringify(mock));
    const loaded = await snapshot();
    assert.deepEqual(loaded.fixtures, validateFixtures(mock, pkg));
    assert.deepEqual(loaded.project, pkg);
    for (const headers of [{}, { ...previewHeaders, Host: "other.example" }, { ...previewHeaders, "Sec-Fetch-Site": "cross-site" },
      { ...previewHeaders, Origin: "https://other.example" }]) assert.equal((await get(base, route, headers)).status, 403);
    for (const path of ["/mock.json", "/fixtures.mjs", route + "?mock=1"]) {
      assert.equal((await get(base, path, previewHeaders)).status, 404);
    }
    const clean = await get(base, "/project.lumina.json");
    assert.deepEqual(JSON.parse(clean.body), pkg);
    assert.doesNotMatch(clean.body, /Custom news|secret|private/);
    writeFileSync(file, JSON.stringify({ status: [{ address, latencyMs: 77 }] }));
    assert.equal((await snapshot()).fixtures.status[0].reply.value.latencyMs, 77);

    writeFileSync(file, JSON.stringify(mock));
    writeFileSync(join(root, "lumina.json"), JSON.stringify({ ...manifest, origins: [social] }));
    assert.match(await badEdit(), /http\[0\]\.url/);
    writeFileSync(join(root, "lumina.json"), JSON.stringify(manifest));
    for (const invalid of [
      '{"http":[{"secret":"PRIVATE","secret":0}]}', '{"http":[{"secret":"PRIVATE",???}]}',
      '{"secret":"PRIVATE"}', 'throw Error("PRIVATE")', Buffer.from([0xff, 0xfe]), " ".repeat(524289)
    ]) {
      writeFileSync(file, invalid);
      await badEdit();
    }
    writeFileSync(file, JSON.stringify(mock));
    assert.deepEqual((await snapshot()).fixtures, loaded.fixtures);
    unlinkSync(file);
    assert.equal((await snapshot()).fixtures, null);
    const target = join(root, "fixture-source.json");
    writeFileSync(target, JSON.stringify(mock));
    linkSync(target, file);
    assert.match(await badEdit(), /Hard link refused/);
    unlinkSync(file);
    const folder = join(root, "data");
    mkdirSync(folder);
    symlinkSync(folder, file, process.platform === "win32" ? "junction" : "dir");
    assert.match(await badEdit(), /Symbolic link refused/);
    unlinkSync(file);
    try {
      symlinkSync(target, file, "file");
      assert.match(await badEdit(), /Symbolic link refused/);
    } catch (error) {
      if (!["EPERM", "EACCES", "ENOSYS"].includes(error.code)) throw error;
      t.diagnostic("Directory links tested. This system cannot create file symlinks.");
    }
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const stopped = once(child, "exit");
      child.kill();
      await stopped;
    }
  }
});

test("check and pack ignore even invalid mock data, and offline books have no project route", async t => {
  const { root, file } = project(t);
  for (const content of [JSON.stringify(mock), '{"secret":"PRIVATE"}']) {
    writeFileSync(file, content);
    for (const command of ["check", "pack"]) {
      const result = cli(command, root);
      assert.equal(result.status, 0, result.stderr);
      assert.doesNotMatch(result.stdout, /mock|PRIVATE/);
    }
    const output = JSON.parse(readFileSync(join(root, manifest.id + ".lumina.json"), "utf8"));
    assert.deepEqual(output, pkg);
  }
  const invalid = cli("preview", root);
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /mock\.json/);
  assert.doesNotMatch(invalid.stderr, /secret|PRIVATE/);
  const { server, url } = await startBook();
  t.after(() => server.close());
  for (const route of ["/project.preview.json", "/api/sdk/project.preview.json", "/api/sdk/mock.json"]) {
    assert.equal((await get(url, route, previewHeaders)).status, 404);
  }
});
