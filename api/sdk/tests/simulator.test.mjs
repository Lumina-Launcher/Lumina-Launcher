import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cellsOf, sampleBundle } from "./sample.mjs";

// Only compile trusted SDK sources and the fixed examples below. All requests
// and effects terminate in the simulator, even on a machine with network access.
const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
const createSimulator = new Function(read("../simulator.js") + "\nreturn createSimulator;")();
const createLumina = new Function(read("../scene.js") + "\n" + read("../social.js") + "\n" + read("../runtime.js") + "\nreturn createLumina;")();
const locales = ["en", "zh-CN", "zh-TW"];
const pkg = {
  id: "test.preview", name: { en: "Sample", "zh-CN": "示例", "zh-TW": "範例" }, version: "1.0.0",
  permissions: ["instances.read", "instances.select", "content.read", "blueprints.read", "storage",
    "settings.read", "settings.write", "tasks.read", "tasks.cancel", "catalog.read"]
};
const action = id => ({ type: "action", id, value: null });
const fail = error => ({ ok: false, error });

function sample(folder, locale) {
  const manifest = sampleBundle(folder);
  const build = new Function("ui", "scene", "lumina", '"use strict";\n' + manifest.main + "\nreturn main;");
  const sim = createSimulator();
  let result;
  const cells = () => cellsOf(result.view);
  const control = id => cells().find(cell => cell.id === id);
  async function run(event, edits = {}) {
    const form = result ? Object.fromEntries(cells().filter(c => c.kind === "input").map(c => [c.id, c.value])) : {};
    if (event.type === "action") {
      const item = control(event.id);
      assert.ok(item && item.enabled !== false, "Missing action " + event.id);
      event.value = item.kind === "toggle" ? !item.checked : edits[event.id] ?? null;
    }
    let requests = 0, raw = 0;
    const input = sim.input(manifest, { locale, event, state: result?.state, form: { ...form, ...edits } });
    const sdk = createLumina(input, req => {
      requests++;
      if (["get", "post", "status"].includes(req.method)) raw++;
      return sim.request(req);
    });
    result = await sdk.run(build(sdk.ui, sdk.scene, sdk.lumina));
    assert.ok(requests <= 12 && raw <= 4);
    if (event.type !== "action") assert.equal(result.effect, null);
    sim.apply(result.effect);
    return result;
  }
  return { control, text: () => cells().map(c => [c.label, c.value].join(" ")).join("\n"),
    open: () => run({ type: "open" }), tick: form => run({ type: "tick" }, form),
    click: (id, edits) => run(action(id), edits) };
}

test("SDK input filters each permission, clones snapshots and applies only supported effects", async () => {
  const sim = createSimulator();
  const run = (options, manifest = pkg) => createLumina(sim.input(manifest, options), sim.request);
  const storage = { draft: [1] };
  const { ctx } = run({ locale: "zh-TW", theme: "dark", width: 1280, height: 720, reducedMotion: true, storage });
  assert.equal(ctx.extension.name, "範例");
  assert.equal(ctx.app.preview, true);
  assert.equal(ctx.motion.reduced, true);
  assert.deepEqual(ctx.window, { width: 1280, height: 720, scale: 1, custom: false, insetTop: 0 });
  assert.equal(ctx.theme, "dark");
  assert.equal(ctx.instances.running().length, 1);
  assert.ok(ctx.blueprints.materials().every(m => m.id.startsWith("minecraft:") && m.count > 0));
  assert.equal(ctx.blueprints.materials()[1].name, "石磚");
  assert.deepEqual(ctx.tasks.summary(), { total: 4, running: 2, active: 2, completed: 1, failed: 1,
    downloadedBytes: 78014054, totalBytes: 125829120, speedBps: 5033165 });
  assert.ok(ctx.tasks.active().some(i => i.percent === null));
  ctx.storage.get("draft").push(2);
  assert.deepEqual(storage.draft, [1]);
  const other = ctx.instances.running()[0].id;
  assert.throws(() => ctx.instances.select(other), { code: "gesture_required" });

  function click(handler) {
    const sdk = run({ event: action("change") });
    handler(sdk.ctx);
    sim.apply(sdk.finish(sdk.ui.page("Preview", [])).effect);
  }
  click(c => c.instances.select(other));
  const second = run().ctx;
  assert.equal(second.instances.current().id, other);
  assert.equal((await second.content.list()).length, 1);
  click(c => c.tasks.cancel(c.tasks.active()[0].id));
  click(c => c.settings.setTheme("oled"));
  click(c => c.settings.setLocale("zh-CN"));
  click(c => c.settings.setAdaptive(false));
  click(c => c.settings.setRememberSize(false));
  click(c => c.settings.setMinimizeToTray(true));
  const changed = run().ctx;
  assert.equal(changed.theme, "oled");
  assert.equal(changed.locale, "zh-CN");
  assert.deepEqual(changed.settings.get(), { theme: "oled", locale: "zh-CN",
    adaptive: false, rememberSize: false, minimizeToTray: true, fullscreen: false, windowWidth: 854, windowHeight: 480,
    menuBlur: 5, panoramaPercent: 100, distortionPercent: 100, fovEffectPercent: 100, damageTiltPercent: 100,
    fov: 70, hideLightning: false, wallpaperFps: 30, instanceRailCentered: false,
    accessibilityEnabled: true, gameSystemLanguage: true, monochromeLogo: true, disableNarratorHotkey: true,
    showSplash: false, skipOnboarding: true, toggleSprint: false, toggleSneak: false, mouseSide: 0,
    verboseLogs: false, defaultIsolation: "all", gameWindowTitle: "", visibility: "keep", priority: "normal",
    maxMemoryMb: 0, optimizeMemory: false, encryptedDns: false, backgroundHealthMonitor: false, downloadStrategy: "auto",
    proxyMode: "system", curseforgeAvailable: false,
    java: { busy: false, scanning: false, cancelling: false, major: null, percent: null },
    network: { checking: false, probing: false, reportReady: false, routeCount: null, rateMiBs: null, outcome: "idle" } });
  assert.equal(changed.tasks.active().length, 1);

  const bare = sim.input({ ...pkg, permissions: [] }, { storage });
  assert.deepEqual([bare.instances, bare.current, bare.materials, bare.tasks, bare.settings, bare.storage],
    [[], "", [], [], {}, {}]);
  bare.extension.permissions.push(...pkg.permissions);
  for (const method of ["content", "catalog", "get", "post", "status"])
    assert.deepEqual(sim.request({ method }), fail("permission_denied"));
  sim.apply({ type: "select", id: "harbour" });
  sim.apply({ type: "setting", key: "adaptive", value: true });
  assert.equal(run().ctx.instances.current().id, other);
  assert.equal(run().ctx.settings.get().adaptive, false);
  assert.notEqual(createSimulator().input(pkg).current, other);
});

test("Modrinth search, filters, paging, categories, project IDs, slugs and files agree", async () => {
  const sim = createSimulator();
  const view = () => createLumina(sim.input(pkg), sim.request).ctx;
  const ctx = view();
  const first = await ctx.catalog.search("", { categories: ["utility"], gameVersion: "1.21.1", loader: "fabric", limit: 1 });
  assert.equal(first.total, 2);
  assert.equal(first.items[0].id, "gardenDemo");
  assert.equal((await view().catalog.search("", { categories: ["utility", "decoration"] })).total, 3);
  const second = await ctx.catalog.search("", { categories: ["utility"], offset: 1, limit: 1 });
  assert.notEqual(first.items[0].id, second.items[0].id);
  const project = await ctx.catalog.project(first.items[0].slug);
  assert.deepEqual(project, first.items[0]);
  const files = await ctx.catalog.files(project.id, { loader: "fabric", gameVersion: "1.21.1" });
  assert.equal(files.length, 1);
  assert.equal(files[0].projectId, project.id);
  assert.ok(files[0].bytes > 0 && !("url" in files[0]));
  assert.deepEqual([ctx.limits.perEvent, ctx.limits.rawPerEvent], [12, 4]);
  for (let i = 4; i < 12; i++) assert.ok((await ctx.catalog.categories()).length);
  await assert.rejects(ctx.catalog.categories(), { code: "request_limit" });

  for (const type of ["mod", "modpack", "resourcepack", "shader"]) {
    const { catalog } = view();
    const categories = await catalog.categories(type);
    const { items } = await catalog.search("", { type, sort: "downloads" });
    assert.ok(items.length && items.every(p => p.type === type && p.source === "modrinth"));
    assert.ok(items.every((p, i) => p.categories.every(c => categories.includes(c)) &&
      (!i || items[i - 1].downloads >= p.downloads)));
    assert.equal((await catalog.search(items[0].title, { type })).total, 1);
    assert.deepEqual(await catalog.files(items[0].id, { gameVersion: "0.0.0" }), []);
  }
  for (const filter of [{ type: "unknown" }, { type: null }, { offset: -1 }, { limit: 21 }, { sort: "old" },
    { loader: "FABRIC" }, { gameVersion: null }, { categories: ["a", "a"] }, { extra: "bad" }])
    await assert.rejects(view().catalog.search("", filter), { code: "invalid_argument" });
  await assert.rejects(view().catalog.project("missing"), { code: "not_found" });
  await assert.rejects(view().catalog.files(".."), { code: "invalid_argument" });
  for (const query of [{ kind: ["search"] }, null, { kind: "constructor" }])
    assert.deepEqual(sim.request({ method: "catalog", source: "modrinth", query }), fail("invalid_argument"));
});

test("offline transport binds status and JSON to declared fixtures only", () => {
  const sim = createSimulator();
  const origin = "https://api.example.com";
  const input = sim.input({ ...pkg, permissions: ["network", "servers.status"],
    origins: [origin, "https://other.example.com"], servers: ["play.example.com", "other.example.com"] });
  input.extension.origins.push("https://new.example.com");
  const get = url => sim.request({ method: "get", url });
  assert.equal(get(origin + "/news").value.events.length, 2);
  assert.deepEqual(get(origin + "/other"), fail("network_error"));
  assert.deepEqual(get("https://other.example.com/news"), fail("network_error"));
  assert.deepEqual(get("https://new.example.com/news"), fail("origin_denied"));
  assert.deepEqual(get("https://api.curseforge.com/"), fail("origin_denied"));
  for (const url of ["%%%", "http://api.example.com/news", "https://abc@api.example.com/news", origin + "/news#x"])
    assert.deepEqual(get(url), fail("invalid_url"));
  assert.deepEqual(sim.request({ method: "post", url: origin, body: "界".repeat(12000) }), fail("too_large"));
  assert.deepEqual(sim.request({ method: "status", address: "private.example.com" }), fail("server_denied"));
  assert.deepEqual(sim.request({ method: "status", address: "other.example.com" }), fail("network_error"));
});

test("server and instance examples render localized data and queue only simulated effects", async () => {
  for (const locale of locales) {
    const lobby = sample("server", locale);
    const { state } = await lobby.open();
    assert.match(lobby.text(), /7 \/ 24/);
    assert.equal(state.news.events[0].title, { en: "Boat race", "zh-CN": "赛艇", "zh-TW": "賽艇" }[locale]);
    assert.deepEqual((await lobby.click("join")).effect, { type: "join", address: "play.example.com" });
    assert.equal((await lobby.click("copy")).effect.type, "copy");
    await lobby.tick();

    const kit = sample("instance-kit", locale);
    const { state: { cache } } = await kit.open();
    assert.ok(cache.mods.length > 6 && cache.mods.some(m => !m.enabled));
    assert.ok(cache.worlds.some(item => item.bytes === null));
    assert.ok(cache.resourcepacks.length && cache.shaderpacks.length);
    await kit.click("next");
    assert.match(kit.text(), /Lantern-Trails/);
    await kit.click("disabled");
    assert.equal((await kit.click("export")).effect.type, "export");
    await kit.click("clear");
    await kit.click("tab.worlds");
    assert.match(kit.text(), /Tea garden/);
    assert.equal((await kit.click("launch")).effect.type, "launch");
  }
});

test("guest example covers invitations, private and room messages, contacts, blocking and sign-out", async () => {
  for (const locale of locales) {
    const app = sample("social", locale);
    await app.open();
    await app.click("connect", { guest: "Pip" });
    assert.ok(app.control("guest"));
    await app.click("guest", { guest: "Drift" });
    await app.click("room:survival");
    await app.tick({ draft: "ship" });
    assert.equal(app.control("draft").value, "ship");
    await app.click("send");
    assert.equal(app.control("draft").value, "");
    assert.match(app.text(), /ship/);
    await app.click("room:lobby");
    assert.doesNotMatch(app.text(), /ship/);
    await app.click("contacts");
    await app.click("accept:fern");
    await app.click("decline:reed");
    assert.ok(app.control("dm:fern") && !app.control("dm:reed"));
    await app.click("dm:pip");
    assert.deepEqual((await app.click("join:welcome")).effect, { type: "join", address: "play.example.com" });
    assert.equal((await app.click("invite:pip")).effect, null);
    await app.click("draft", { draft: "Secret cove" });
    assert.match(app.text(), /Secret cove/);
    await app.click("contacts");
    await app.click("block:pip");
    assert.equal(app.control("dm:pip"), undefined);
    await app.click("unblock:pip");
    await app.click("people");
    await app.click("request:mica");
    await app.click("request:cove");
    await app.click("contacts");
    assert.ok(app.control("remove:mica") && !app.control("dm:mica"));
    await app.tick();
    assert.ok(app.control("dm:mica") && !app.control("dm:cove"));
    await app.click("remove:cove");
    await app.click("remove:mica");
    assert.equal(app.control("dm:mica"), undefined);
    assert.deepEqual((await app.click("leave")).state, {});
    assert.ok(app.control("guest"));
  }
});

test("social adapter rejects stale sessions, enforces room boundaries and isolates extensions", async t => {
  const sim = createSimulator();
  const manifest = JSON.parse(read("../../examples/social/lumina.json"));
  const open = (token, id = manifest.id) => createLumina(sim.input({ ...manifest, id }), sim.request)
    .ctx.social(manifest.origins[0], token);
  const hub = open();
  await assert.rejects(hub.connect(""), { code: "invalid_name" });
  const token = await hub.connect("Drift");
  const data = await hub.snapshot();
  data.friends[0].name = "Changed";
  assert.equal((await hub.snapshot()).friends[0].name, "Pip");
  await assert.rejects(open(token).invite("pip", "other.example.com"), { code: "invalid_server" });
  await assert.rejects(open(token).send("lobby", " "), { code: "invalid_message" });
  await assert.rejects(open(token).snapshot("dm:fern"), { code: "not_friends" });
  await assert.rejects(open(token).snapshot("missing"), { code: "invalid_channel" });
  await open(token).leave();
  await assert.rejects(open(token).snapshot(), { code: "session_expired" });
  const next = await open().connect("Drift");
  assert.notEqual(token, next);
  await assert.rejects(open(next, "other.demo").snapshot(), { code: "session_expired" });
  const after = await open().connect("Drift");
  const later = Date.now() + 30 * 60000;
  t.mock.method(Date, "now", () => later);
  await assert.rejects(open(after).snapshot(), { code: "session_expired" });
});
