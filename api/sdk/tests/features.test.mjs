import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validatePackage } from "../validate.mjs";

// Evaluate only these two repository examples. All requests terminate in memory.
// Actions remain plain objects. No accounts, game client, clipboard or file exports are used.
const source = path => readFileSync(new URL(path, import.meta.url), "utf8");
const runtime = new Function(source("../runtime.js") + "\nreturn createLumina;")();
const ok = value => ({ ok: true, value });
const failure = error => ({ ok: false, error });

function fixture(name, reply, options = {}) {
  const path = "../../examples/" + name + "/";
  const manifest = { ...JSON.parse(source(path + "lumina.json")), ...options.manifest };
  const main = source(path + "main.js");
  validatePackage({ ...manifest, main });
  const build = new Function("ui", '"use strict";\n' + main + "\nreturn main;");
  const locale = options.locale ?? "en";
  const input = {
    extension: { origins: [], servers: [], ...manifest, name: manifest.name[locale] },
    app: { preview: options.preview ?? true, api: 1, version: "preview" },
    locale, theme: "light", state: {}, form: {}, storage: {},
    current: options.current ?? "", instances: options.instances ?? []
  };
  let output;
  const calls = [];
  const cells = () => output.view.rows.flat();
  const control = id => cells().find(cell => cell.id === id);
  async function run(type, id, form = {}) {
    const event = { type };
    if (type === "action") {
      const item = control(id);
      assert.ok(item && item.enabled !== false, "Missing or disabled control " + id);
      event.id = id;
      event.value = item.kind === "toggle" ? !item.checked : form[id] ?? null;
    }
    const before = calls.length;
    const { ctx, ui, finish } = runtime(structuredClone({ ...input, event, form: { ...input.form, ...form } }),
      request => {
        calls.push(request);
        return structuredClone(reply(request));
      });
    output = finish(await build(ui)(ctx));
    assert.ok(calls.length - before <= 4);
    if (type !== "action") assert.equal(output.effect, null);
    assert.ok(Buffer.byteLength(JSON.stringify(output.state)) <= 64 * 1024);
    assert.ok(output.view.rows.length <= 80 && output.view.rows.every(row => row.length >= 1 && row.length <= 4));
    assert.deepEqual(output.storage, {});
    input.state = structuredClone(output.state);
    input.form = Object.fromEntries(cells().filter(cell => cell.kind === "input").map(cell => [cell.id, cell.value]));
    return output;
  }
  return {
    input, calls, control, cells,
    open: () => run("open"), tick: () => run("tick"), refresh: () => run("refresh"),
    context: () => run("context"), click: (id, form) => run("action", id, form),
    text: () => cells().map(cell => [cell.label, cell.value].filter(Boolean).join(" ")).join("\n")
  };
}

const server = "play.example.com";
const ping = { address: server, online: true, players: { online: 7, max: 28 },
  version: "1.21.1", protocol: 767, motd: "Harbour", latencyMs: 34 };
const news = {
  title: { en: "Weekend", "zh-CN": "周末", "zh-TW": "週末" },
  body: { en: "Meet at the docks", "zh-CN": "码头集合", "zh-TW": "碼頭集合" },
  events: [{ title: { en: "Boat race", "zh-CN": "赛艇", "zh-TW": "賽艇" }, time: "14:00 UTC" }]
};

test("server lobby localizes both feeds and keeps effects tied to their exact click", async () => {
  for (const locale of ["en", "zh-CN", "zh-TW"]) {
    const app = fixture("server", request => ok(request.method === "status" ? ping : news), { locale });
    const opened = await app.open();
    assert.equal(opened.view.title, app.input.extension.name);
    const requests = [{ method: "status", address: server }, { method: "get", url: "https://api.example.com/news" }];
    assert.deepEqual(app.calls, requests);
    for (const part of ["7 / 28", "34 ms", "1.21.1", "Harbour", news.title[locale], news.body[locale],
      news.events[0].title[locale], "14:00 UTC"]) assert.ok(app.text().includes(part), part);
    assert.equal(app.cells().find(c => c.kind === "progress").progress, 0.25);
    assert.deepEqual((await app.click("join")).effect, { type: "join", address: server });
    assert.deepEqual((await app.click("copy")).effect, { type: "copy", text: server });
    await app.context();
    assert.deepEqual(app.calls, requests);
    assert.equal((await app.click("refresh")).effect, null);
    await app.tick();
    await app.refresh();
    assert.deepEqual(app.calls, Array(4).fill(requests).flat());
  }
});

test("unconfigured native package never contacts or joins the placeholder hosts", async () => {
  const app = fixture("server", () => failure("network_error"), { preview: false });
  await app.open();
  await app.click("refresh");
  await app.tick();
  assert.deepEqual(app.calls, []);
  assert.equal(app.control("join").enabled, false);
  assert.equal(app.control("copy").enabled, false);
  assert.match(app.text(), /servers\[0\]/);
  assert.match(app.text(), /origins\[0\]/);
});

test("a custom server and news service fail independently and never trust a news destination", async () => {
  const address = "island.example.com:25566";
  let status = failure("timeout");
  let bulletin = ok({ title: "Festival", body: "🌿".repeat(3000), server: "other.example.com",
    events: Array(8).fill({ title: "Only four", time: "Saturday" }) });
  const app = fixture("server", request => request.method === "status" ? status : bulletin,
    { preview: false, manifest: { origins: ["https://island.example.com:8443"], servers: [address] } });
  await app.open();
  assert.deepEqual(app.calls, [{ method: "status", address }, { method: "get", url: "https://island.example.com:8443/news" }]);
  assert.match(app.text(), /No status reply/);
  assert.match(app.text(), /Festival/);
  assert.equal(app.cells().filter(cell => cell.label === "Only four").length, 4);
  assert.ok(!JSON.stringify(app.input.state).includes("other.example.com"));
  assert.deepEqual((await app.click("join")).effect, { type: "join", address });
  bulletin = ok({ title: "", body: 10 });
  status = ok({ ...ping, address, players: { online: null, max: null } });
  await app.click("refresh");
  assert.match(app.text(), /Hidden/);
  assert.match(app.text(), /Check the JSON/);
  assert.doesNotMatch(app.text(), /Festival/);
  assert.ok(!app.cells().some(cell => cell.kind === "progress"));
  status = ok({ ...ping, address, players: { online: 4, max: 2 } });
  bulletin = failure("http_error");
  await app.tick();
  assert.equal(app.cells().find(cell => cell.kind === "progress").progress, 1);
  assert.match(app.text(), /News unavailable/);
  status = failure("address_denied");
  await app.refresh();
  assert.match(app.text(), /public address/);
  assert.doesNotMatch(app.text(), /34 ms/);
});

const instances = Array.from({ length: 8 }, (_, i) => ({
  id: "demo-" + i, name: "Garden " + i, mcVersion: "1.21.1", loader: "Fabric", running: i === 1
}));
const file = (name, enabled = true, bytes = 2048) => ({ name, enabled, bytes });
const content = {
  mods: [...Array.from({ length: 7 }, (_, i) => file("Garden-" + i + ".jar")), file("LANTERN.jar.disabled", false)],
  resourcepacks: [file("Harbour.zip", true, 1048576)], shaderpacks: [file("Clouds", true, null)],
  worlds: [file("Tea garden", true, null)]
};
const folders = Object.keys(content);
const selected = { current: instances[0].id, instances };

test("instance checklist searches, pages, filters, exports and navigates without redundant scans", async () => {
  for (const locale of ["en", "zh-CN", "zh-TW"]) {
    const app = fixture("instance-kit", request => ok(content[request.kind]), { ...selected, locale });
    const result = await app.open();
    assert.equal(result.view.title, app.input.extension.name);
    assert.equal(result.view.subtitle, instances[0].name);
    assert.deepEqual(app.calls, folders.map(kind => ({ method: "content", kind })));
    assert.match(app.text(), /Garden-0\.jar/);
    assert.doesNotMatch(app.text(), /LANTERN/);
    const exported = (await app.click("export")).effect;
    assert.equal(exported.type, "export");
    assert.match(exported.text, /LANTERN/);
    await app.click("next");
    assert.match(app.text(), /LANTERN/);
    await app.click("prev");
    await app.click("query", { query: "lantern" });
    assert.doesNotMatch(app.text(), /Garden-0\.jar/);
    assert.match(app.text(), /LANTERN/);
    await app.click("clear");
    await app.click("disabled");
    assert.equal(app.control("disabled").checked, true);
    const filtered = (await app.click("export")).effect.text;
    assert.match(filtered, /LANTERN/);
    assert.doesNotMatch(filtered, /Garden-0\.jar|Harbour\.zip/);
    await app.click("clear");
    await app.click("tab.resourcepacks");
    assert.match(app.text(), /1\.0 MiB/);
    await app.click("tab.shaderpacks");
    assert.match(app.text(), /Clouds/);
    await app.click("tab.worlds");
    assert.match(app.text(), /Tea garden/);
    await app.click("instances");
    assert.match(app.text(), /Garden 1/);
    await app.click("next");
    assert.match(app.text(), /Garden 7/);
    assert.deepEqual((await app.click("home")).effect, { type: "navigate", target: "home" });
    await app.click("back");
    assert.match(app.text(), /Tea garden/);
    assert.deepEqual((await app.click("launch")).effect, { type: "launch" });
    for (const target of ["mods", "overview"]) {
      assert.deepEqual((await app.click(target)).effect, { type: "navigate", target });
    }
    assert.equal(app.calls.length, 4);
    await app.click("refresh");
    assert.equal(app.calls.length, 8);
  }
});

test("no instance, changed selection, running game and partial read failures are recoverable", async () => {
  let unavailable = true;
  const app = fixture("instance-kit", ({ kind }) => unavailable && kind === "mods" ? failure("too_large") : ok(content[kind]));
  await app.open();
  assert.equal(app.calls.length, 0);
  assert.match(app.text(), /No instances/);
  assert.equal(app.control("launch"), undefined);
  Object.assign(app.input, selected);
  await app.context();
  assert.match(app.text(), /Too many items/);
  assert.equal(app.control("export").enabled, false);
  await app.click("tab.resourcepacks");
  assert.match(app.text(), /Harbour/);
  unavailable = false;
  await app.refresh();
  await app.click("tab.mods");
  await app.click("filter", { query: "missing" });
  assert.match(app.text(), /No matches/);
  app.input.current = instances[1].id;
  const stale = await app.click("launch");
  assert.equal(stale.effect, null);
  assert.equal(stale.view.subtitle, instances[1].name);
  assert.equal(app.control("launch").enabled, false);
  assert.equal(app.control("query").value, "");
  assert.match(app.text(), /Garden-0\.jar/);
});

test("large Unicode folders keep a bounded page and only reread the selected folder on demand", async () => {
  const huge = Array.from({ length: 250 }, (_, i) => file("Entry-" + i + "-" + "🌿".repeat(210) + ".jar"));
  const app = fixture("instance-kit", ({ kind }) => ok(kind === "mods" ? huge : content[kind]), selected);
  await app.open();
  assert.equal(app.control("export").label, "Export page");
  const record = (await app.click("export")).effect;
  assert.match(record.text, /Entry-5-/);
  assert.doesNotMatch(record.text, /Entry-6-/);
  await app.click("instances");
  await app.click("back");
  assert.equal(app.calls.length, 4);
  await app.click("next");
  assert.match(app.text(), /Entry-6-/);
  await app.click("filter", { query: "entry-249-" });
  assert.match(app.text(), /Entry-249-/);
  assert.deepEqual(app.calls.slice(4), Array(2).fill({ method: "content", kind: "mods" }));
});
