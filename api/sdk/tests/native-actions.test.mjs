import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateManifest } from "../validate.mjs";

const read = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");
const { createSimulator, createLumina } = new Function(
  ["simulator.js", "scene.js", "runtime.js"].map(read).join("\n") + "\nreturn { createSimulator, createLumina };"
)();
const action = { type: "action", id: "choose", value: null };

function preview(...permissions) {
  const pkg = { id: "test.native", version: "1.0.0", name: "Native", permissions };
  const sim = createSimulator();
  function open(options = {}) {
    const input = sim.input(pkg, options);
    return createLumina(input, sim.request);
  }
  function emit(handler) {
    const sdk = open({ event: action });
    handler(sdk.ctx);
    return sdk.finish(sdk.ui.page("Native", [])).effect;
  }
  function submit(effect, snapshot) {
    open({ event: action });
    return sim.apply(effect, snapshot);
  }
  function click(handler) {
    const effect = emit(handler);
    sim.apply(effect);
    return effect;
  }
  return { open, click, sim, pkg, emit, submit };
}

test("account slots are display handles, never names or credentials, and selection takes one action", () => {
  const hidden = preview("ui.scene");
  const sample = preview("ui.scene", "accounts.show", "accounts.select");
  const { ctx, scene } = sample.open();
  const slots = ctx.accounts.list(), other = slots.find(slot => !slot.current && !slot.reauth);
  const stale = slots.find(slot => slot.reauth);
  assert.deepEqual(slots.find(slot => slot.current), ctx.accounts.current());
  for (const slot of slots) {
    assert.deepEqual(Object.keys(slot).sort(), ["current", "id", "reauth"]);
    assert.match(slot.id, /^acct-[a-f0-9]{32}$/);
  }
  slots[0].current = false;
  assert.equal(ctx.accounts.current().current, true);
  assert.deepEqual(hidden.sim.input(hidden.pkg).accounts, []);
  assert.throws(() => hidden.open().ctx.accounts.list(), { code: "permission_denied" });
  assert.throws(() => hidden.open().ctx.observe("accounts"), { code: "permission_denied" });
  assert.throws(() => hidden.open().scene.accountSlot(other.id, "avatar", 0, 0, 40, 40), { code: "permission_denied" });
  assert.throws(() => preview("accounts.show").click(c => c.accounts.select(other.id)), { code: "permission_denied" });
  assert.throws(() => ctx.accounts.add(), { code: "gesture_required" });
  assert.throws(() => sample.click(c => c.accounts.select("acct-" + "f".repeat(32))), { code: "not_found" });
  for (const display of ["name", "avatar", "full"]) {
    const layer = scene.accountSlot(other.id, display, 5, 5, 160, 40, { align: "right", alt: "Switch" });
    assert.deepEqual([layer.kind, layer.content, layer.text, layer.id], ["accountSlot", display, other.id, ""]);
  }
  const send = handler => sample.sim.apply(sample.emit(handler));
  assert.equal(send(c => c.accounts.add()).value.native, "accounts");
  assert.equal(send(c => c.accounts.wardrobe(other.id)).value.native, "wardrobe");
  assert.equal(sample.open().ctx.requests.last(), null);
  assert.equal(send(c => c.accounts.select(stale.id)).error, "invalid_argument");
  assert.notEqual(sample.open().ctx.accounts.current().id, other.id);
  sample.sim.watch(["accounts", "requests"]);
  assert.equal(send(c => c.accounts.select(other.id)).ok, true);
  assert.deepEqual(sample.sim.takeChanges().topics, ["accounts", "requests"]);
  assert.equal(sample.open().ctx.accounts.current().id, other.id);
  assert.equal(sample.open().ctx.requests.last().status, "accepted");
  assert.equal(send(c => c.accounts.select(other.id)).error, "invalid_argument");
  assert.equal(sample.open().ctx.requests.last().operation, "selectAccount");
});

test("profile writes compare target fields, preserve unrelated changes and duplicate into an independent instance", async () => {
  const read = preview("instances.read");
  assert.throws(() => validateManifest({ ...read.pkg, api: 1, author: "SDK", permissions: ["accounts.select"] }), /accounts.show/);
  assert.throws(() => validateManifest({ ...read.pkg, api: 1, author: "SDK", permissions: ["instances.read", "instances.write"] }), /instances.details/);
  await assert.rejects(read.open().ctx.instances.profile(), { code: "permission_denied" });
  const icons = await read.open().ctx.instances.icons();
  assert.ok(icons.includes("mc:amethyst") && icons.every(key => /^mc:[a-z0-9_]+$/.test(key)));
  assert.equal(preview("ui.scene").open().scene.minecraftIcon(icons[0], 0, 0, 32, 32).text, icons[0]);
  assert.throws(() => read.click(c => c.instances.configure({ favorite: true })), { code: "permission_denied" });
  const p = preview("instances.read", "instances.details", "instances.write", "instances.select", "content.read", "mods.toggle");
  const profile = () => p.open().ctx.instances.profile();
  const edit = patch => p.emit(c => c.instances.configure(patch));
  const initial = await profile();
  assert.doesNotMatch(JSON.stringify(initial), /https?:|file:|token|address|password|jvm/i);
  for (const patch of [{}, { notes: null }, { address: "other" }, { homeMessage: "one\ntwo" },
    { lockMemory: 1 }, { minMemoryMb: 513 }, { notes: "\u202eevil" }, { minMemoryMb: 4096, maxMemoryMb: 2048 }])
    assert.throws(() => edit(patch), { code: "invalid_argument" });
  assert.equal(p.sim.preflight(edit({ minMemoryMb: initial.maxMemoryMb + 256 })).error, "invalid_argument");
  assert.equal(p.sim.preflight(edit({ icon: "mc:missing" })).error, "invalid_argument");
  const update = edit({ favorite: true, icon: "mc:amethyst", notes: "A\nB", priority: "high" });
  const snapshot = p.sim.preflight(update).value;
  assert.deepEqual(await profile(), initial);
  assert.equal(p.sim.apply(edit({ windowWidth: 1200 })).ok, true);
  assert.equal(p.submit(update, snapshot).ok, true);
  assert.equal(p.submit(update, snapshot).error, "expired_request");
  const changed = await profile();
  assert.deepEqual(changed, { ...initial, windowWidth: 1200, ...update.request.patch });
  assert.equal(p.open().ctx.instances.current().notes, changed.notes);
  const before = await p.open().ctx.game.worlds();
  assert.equal(p.sim.apply(p.emit(c => c.instances.duplicate(changed.name))).ok, true);
  assert.equal((await profile()).id, initial.id);
  const added = p.open().ctx.instances.list().at(-1);
  p.click(c => c.instances.select(added.id));
  const duplicate = await profile();
  assert.deepEqual([duplicate.windowWidth, duplicate.priority, duplicate.hasServer, duplicate.autoJava], [1200, "high", false, true]);
  assert.deepEqual([duplicate.icon, duplicate.notes, duplicate.favorite, duplicate.playtimeSeconds, duplicate.lastPlayed],
    [changed.icon, changed.notes, changed.favorite, 0, null]);
  assert.notEqual((await p.open().ctx.game.worlds()).items[0].id, before.items[0].id);
  p.click(c => c.mods.setEnabled("Atlas.jar", false));
  p.click(c => c.instances.select(initial.id));
  assert.equal((await p.open().ctx.mods.page({ query: "Atlas" })).items[0].enabled, true);
});

test("scoped requests use stable IDs through interleaved reads, duplicate names and explicit navigation", async () => {
  const p = preview("instances.read", "instances.details", "instances.write", "instances.select",
    "instances.openFolder", "content.read", "mods.toggle", "mods.manage", "game.control", "game.launch");
  const selected = () => p.open().ctx.instances.current().id;
  const handle = id => p.open().ctx.instances.at(id);
  function send(id, fn) {
    const sdk = p.open({ event: action });
    fn(sdk.ctx.instances.at(id));
    const out = sdk.finish(sdk.ui.page("Inspect", []));
    assert.equal(out.target, id);
    return p.sim.apply(out.effect, undefined, out.target);
  }
  const { ctx } = p.open(), harbour = ctx.instances.at("harbour"), garden = ctx.instances.at("garden");
  assert.throws(() => preview().open().ctx.instances.at("garden"), { code: "permission_denied" });
  assert.throws(() => ctx.instances.at("missing"), { code: "no_instance" });
  assert.equal(p.sim.request({ method: "mods", instanceId: "missing" }).error, "no_instance");
  assert.equal(p.sim.preflight({ type: "launch" }, null).error, "invalid_argument");
  assert.deepEqual(garden.info(), ctx.instances.get("garden"));
  assert.equal(garden.game.state(), "running");
  assert.equal(harbour.game.state(), "idle");
  assert.equal(garden.mods.open, undefined);
  const [a, b, c, d] = await Promise.all([garden.profile(), harbour.memory(), garden.content.list("mods"), harbour.mods.page()]);
  assert.deepEqual([a.id, b.requiredJava, c.length, d.total], ["garden", 21, 1, 8]);
  assert.equal(send("garden", i => i.game.stop()).ok, true);
  assert.equal(handle("garden").game.state(), "idle");
  assert.equal(send("garden", i => i.duplicate(harbour.info().name)).ok, true);
  const copyId = p.open().ctx.instances.list().at(-1).id;
  assert.equal(handle(copyId).info().name, harbour.info().name);
  assert.deepEqual((await handle(copyId).content.list()).map(file => file.name), ["Garden-Tools.jar"]);
  assert.equal(send(copyId, i => i.configure({ notes: "copy only" })).ok, true);
  assert.equal((await handle(copyId).profile()).notes, "copy only");
  assert.notEqual((await handle("harbour").profile()).notes, "copy only");
  assert.equal(send(copyId, i => i.mods.setEnabled("Garden-Tools.jar", false)).ok, true);
  assert.equal((await handle("garden").mods.list())[0].enabled, true);
  assert.equal(send(copyId, i => i.mods.reveal("Garden-Tools.jar")).error, "not_found");
  assert.equal(send(copyId, i => i.mods.reveal("Garden-Tools.jar.disabled")).ok, true);
  assert.equal(p.open().ctx.requests.last().operation, "localMod");
  assert.equal(send(copyId, i => i.mods.trash("Garden-Tools.jar.disabled")).ok, true);
  assert.equal((await handle(copyId).mods.trashPage()).total, 1);
  assert.equal((await handle("harbour").mods.trashPage()).total, 0);
  assert.equal(send(copyId, i => i.mods.restore("Garden-Tools.jar.disabled")).ok, true);
  const world = (await handle(copyId).game.worlds()).items[0];
  assert.equal(send(copyId, i => i.game.playWorld(world.id)).ok, true);
  assert.equal(handle(copyId).game.state(), "starting");
  assert.equal(handle("harbour").game.state(), "idle");
  assert.equal(send(copyId, i => i.game.cancelStart()).ok, true);
  assert.equal(p.sim.finishStart(copyId, true).ok, true);
  assert.equal(selected(), "harbour");
  assert.deepEqual(send(copyId, i => i.open("mods")).value, { page: "mods", changed: true });
  assert.equal(selected(), copyId);
  assert.equal(p.open().ctx.requests.last(), null);
});

test("task summaries count active byte transfers separately from item progress and unknown totals", () => {
  const p = preview("tasks.read", "tasks.cancel", "game.install", "versions.read");
  const stats = () => p.open().ctx.tasks.summary();
  const baseline = stats();
  assert.deepEqual([baseline.totalBytes, baseline.downloadedBytes, baseline.speedBps], [125829120, 78014054, 5033165]);
  const job = p.sim.apply(p.emit(c => c.install.create({ name: "Test version", mcVersion: "1.21.1" }))).value;
  assert.equal(stats().totalBytes, null);
  assert.equal(stats().downloadedBytes, baseline.downloadedBytes);
  assert.equal(p.sim.finishInstall(job.id, true).ok, true);
  assert.equal(stats().totalBytes, baseline.totalBytes);
  p.click(c => c.tasks.cancel("packs"));
  assert.deepEqual(stats(), { total: 4, running: 1, active: 1, completed: 2, failed: 1,
    downloadedBytes: 0, totalBytes: null, speedBps: 0 });
});

test("one user action identifies one installed mod without exposing a fingerprint or granting install access", async () => {
  const required = ["instances.read", "content.read", "catalog.read", "mods.identify"];
  const p = preview(...required);
  validateManifest({ ...p.pkg, api: 1, author: "SDK" });
  for (const missing of required) {
    const limited = preview(...required.filter(key => key !== missing));
    if (missing !== "mods.identify") assert.throws(() => validateManifest({ ...limited.pkg, api: 1, author: "SDK" }), new RegExp(missing));
    assert.throws(() => limited.click(c => c.mods.identify("Atlas.jar")), { code: "permission_denied" });
  }
  const name = "Atlas.jar";
  const read = () => p.open().ctx.mods.detail(name);
  assert.equal((await read()).project, null);
  assert.throws(() => p.open().ctx.mods.identify(name), { code: "gesture_required" });
  assert.throws(() => p.click(c => c.mods.identify("../Atlas.jar")), { code: "invalid_argument" });
  assert.throws(() => p.click(c => c.mods.identify(name, "custom")), { code: "invalid_argument" });
  p.sim.watch(["requests", "mods"]);
  const effect = p.click(c => c.mods.identify(name));
  assert.deepEqual(effect, { type: "localMod", request: { kind: "identify", name, source: "modrinth" } });
  assert.deepEqual(p.sim.lastResult(), { sequence: 1, action: "choose", operation: "localMod", status: "accepted", code: null });
  assert.deepEqual(p.sim.takeChanges().topics, ["mods", "requests"]);
  const bound = await read();
  assert.deepEqual(bound.project, { source: "modrinth", id: "mapDemo", fileId: "mapDemo-2" });
  assert.doesNotMatch(JSON.stringify(bound), /hash|fingerprint|https?:|file:|sha1/i);
  p.click(c => c.mods.identify(name));
  assert.deepEqual(p.sim.takeChanges().topics, ["requests"]);
  p.click(c => c.mods.identify(name, "curseforge"));
  assert.equal(p.sim.lastResult().code, "source_unavailable");
  p.click(c => c.mods.identify("Winds.jar"));
  assert.equal(p.sim.lastResult().code, "not_found");
  assert.deepEqual(await read(), bound);
  assert.throws(() => p.click(c => c.mods.update(name)), { code: "permission_denied" });
});

test("request outcomes remain page-local, run on one gesture and confer no action privileges", () => {
  const { sim, open, emit } = preview("game.launch");
  assert.equal(open().ctx.requests.last(), null);
  sim.watch(["requests"]);
  const launch = { type: "launch" };
  assert.equal(sim.apply(launch).error, "gesture_required");
  assert.equal(sim.takeChanges(), undefined);
  assert.equal(sim.apply(emit(c => c.game.launch())).ok, true);
  assert.equal(sim.lastResult().status, "accepted");
  assert.equal(sim.apply(launch).error, "gesture_required");
  assert.equal(sim.pendingStarts().length, 1);
  open({ event: { ...action, id: "second" } });
  assert.equal(sim.apply(launch).error, "instance_busy");
  const decision = sim.lastResult();
  assert.deepEqual(decision, { sequence: 2, action: "second", operation: "launch", status: "failed", code: "instance_busy" });
  const event = sim.takeChanges();
  assert.deepEqual(event, { type: "change", topics: ["requests"] });
  const { ctx } = open({ event });
  assert.ok(Object.isFrozen(ctx.requests.last()));
  assert.throws(() => ctx.game.launch(), { code: "gesture_required" });
  assert.equal(open({ page: "taskCenter" }).ctx.requests.last(), null);
  assert.deepEqual(open({ page: "community", decision }).ctx.requests.last(), decision);
});

test("only the selected instance discloses details and only with the additional grant", () => {
  const read = preview("instances.read");
  const input = read.sim.input(read.pkg);
  assert.equal(input.details, null);
  input.details = { notes: "not authorized" };
  assert.equal("notes" in createLumina(input, read.sim.request).ctx.instances.current(), false);
  const p = preview("instances.read", "instances.details", "instances.select", "ui.scene");
  const { ctx, scene } = p.open({ page: "overview" });
  assert.equal(ctx.app.page, "overview");
  assert.ok(Object.isFrozen(ctx.app.features));
  assert.ok(ctx.app.features.includes("instanceDetails"));
  const instance = ctx.instances.current();
  assert.equal(instance.loaderVersion, "0.16.10");
  assert.equal(Date.parse(instance.lastPlayed), Date.UTC(2026, 3, 19, 8, 30));
  assert.ok(instance.notes && instance.homeMessage);
  for (const row of [...ctx.instances.list(), ...ctx.instances.running(), ctx.instances.get(instance.id)])
    assert.deepEqual(Object.keys(row).sort(), ["id", "loader", "mcVersion", "name", "running"]);
  assert.equal(scene.instanceIcon(instance.id, 1, 1, 36, 36).text, instance.id);
  assert.equal(scene.account(1, 1, 36, 36).text, "");
  assert.throws(() => scene.instanceIcon("unknown", 0, 0, 24, 24), { code: "invalid_argument" });
  assert.throws(() => preview("ui.scene").open().scene.instanceIcon("harbour", 0, 0, 24, 24), { code: "permission_denied" });
  p.click(c => c.instances.select("vanilla"));
  assert.equal(p.open().ctx.instances.current().loaderVersion, null);
  assert.equal(p.open().ctx.instances.current().lastPlayed, null);
});

test("the eight current-instance folders and original views accept one action without paths", () => {
  const p = preview("instances.read", "instances.openFolder");
  assert.equal(p.open().ctx.app.page, "community");
  for (const kind of ["root", "screenshots", "shaderpacks", "resourcepacks", "mods", "config", "saves", "logs"])
    assert.deepEqual(p.click(c => c.instances.openFolder(kind)), { type: "folder", kind });
  assert.throws(() => p.open().ctx.instances.openFolder("root"), { code: "gesture_required" });
  assert.throws(() => preview("instances.read").click(c => c.instances.openFolder("root")), { code: "permission_denied" });
  for (const kind of ["..", "mods/example", "logs\\latest.log", "", "C:\\Games", undefined])
    assert.throws(() => p.click(c => c.instances.openFolder(kind)), { code: "invalid_argument" });
  const empty = p.sim.input(p.pkg, { event: action });
  empty.current = "";
  assert.throws(() => createLumina(empty, p.sim.request).ctx.instances.openFolder("root"), { code: "no_instance" });
  for (const target of ["terrain", "wardrobe", "modSearch"]) {
    assert.deepEqual(p.click(c => c.navigate(target)), { type: "navigate", target });
    assert.deepEqual(p.click(c => c.native.open(target)), { type: "original", target });
  }
  for (const kind of ["createInstance", "importModpack", "changeLoader", "tasks", "community"])
    assert.deepEqual(p.click(c => c.native.dialog(kind)), { type: "dialog", kind });
  assert.throws(() => p.click(c => c.native.open("community")), { code: "invalid_argument" });
  assert.throws(() => p.click(c => c.native.dialog("delete")), { code: "invalid_argument" });
  assert.throws(() => p.click(c => { c.navigate("home"); c.instances.openFolder("root"); }), { code: "effect_limit" });
});

test("scene gestures reach listeners without gaining action privileges", async () => {
  const p = preview("ui.scene", "instances.read", "instances.openFolder");
  const event = { type: "gesture", id: "a".repeat(64), trigger: "drag", x: 0.7, y: 0.2, dx: 0.1, dy: -0.3, key: "" };
  const sdk = p.open({ event });
  const seen = [];
  sdk.lumina.on("gesture", g => seen.push(g.trigger));
  sdk.lumina.on("gesture:" + event.id, g => seen.push(g.dx));
  sdk.lumina.on("action", () => assert.fail("a gesture is not an action"));
  assert.ok(Object.isFrozen(sdk.ctx.event));
  const result = await sdk.run(ctx => {
    ctx.event = action;
    assert.throws(() => ctx.toast("no"), { code: "gesture_required" });
    assert.throws(() => ctx.instances.openFolder("root"), { code: "gesture_required" });
    assert.throws(() => ctx.native.open("settings"), { code: "gesture_required" });
    return sdk.ui.page("Native", []);
  });
  assert.deepEqual(seen, ["drag", 0.1]);
  assert.equal(result.effect, null);
  assert.throws(() => preview().open({ event }), { code: "permission_denied" });
});

test("mod toggles use exact names, reject paths and cannot mutate running instances", async () => {
  const p = preview("content.read", "mods.toggle", "instances.select");
  const list = () => p.open().ctx.mods.list();
  const rows = await list();
  assert.ok(rows.some(row => row.title && row.version));
  assert.ok(rows.some(row => !row.title));
  const item = rows.find(m => !m.enabled);
  const name = item.name;
  assert.deepEqual(p.click(c => c.mods.setEnabled(name, true)), { type: "mod", names: [name], enabled: true });
  assert.ok((await list()).some(row => row.enabled && row.name === name.replace(/\.disabled$/, "")));
  assert.throws(() => preview("content.read").click(c => c.mods.setEnabled(name, true)), { code: "permission_denied" });
  for (const invalid of ["../demo.jar", "C:\\dir\\lib.jar", "item.zip", ".hidden.jar", "NUL.jar", "a.jar\nb.jar"])
    assert.throws(() => p.click(c => c.mods.setEnabled(invalid, true)), { code: "invalid_argument" });
  p.click(c => c.instances.select("garden"));
  const before = await list();
  p.click(c => c.mods.setEnabled(before[0].name, false));
  assert.deepEqual(await list(), before);
});

test("mounted libraries initialize once in request order and receive non-privileged entry events", async () => {
  const p = preview();
  p.pkg.contributes = { entries: [{ id: "settings", title: "Settings" }] };
  const event = { type: "entry", id: "settings" };
  const sdk = p.open({ event });
  const { lumina, ui } = sdk;
  const seen = [];
  lumina.mount("starter", "next", "starter");
  lumina.mount("next");
  lumina.define("next", () => { seen.push("next"); return {}; });
  lumina.define("starter", (ctx, registry) => {
    assert.throws(() => registry.mount("next"), { code: "invalid_registration" });
    seen.push(registry.use("dependency").id);
    registry.register("settings", () => assert.fail("An entry must never execute a matching command"));
    registry.on("entry", (e, c) => {
      assert.ok(Object.isFrozen(e));
      assert.equal(e, c.event);
      assert.throws(() => registry.mount("next"), { code: "invalid_registration" });
      seen.push(e.type);
    });
    registry.on("entry:settings", e => seen.push(e.id));
    return {};
  });
  lumina.define("dependency", () => ({ id: "dependency" }));
  lumina.define("lazy", () => assert.fail("Lazy factories remain dormant"));
  const out = await sdk.run(ctx => {
    assert.deepEqual(ctx.event, event);
    assert.throws(() => ctx.navigation.openEntry(p.pkg.id, "settings"), { code: "gesture_required" });
    assert.throws(() => ctx.toast("No"), { code: "gesture_required" });
    assert.throws(() => lumina.mount("next"), { code: "invalid_registration" });
    lumina.use("starter");
    seen.push("main");
    return ui.page("Tools", []);
  });
  assert.equal(out.effect, null);
  assert.deepEqual(seen, ["dependency", "next", "entry", "settings", "main"]);
  const other = p.open().lumina;
  assert.deepEqual(other.libraries(), []);
  assert.throws(() => other.mount(), { code: "invalid_registration" });
  assert.throws(() => other.mount("bad key"), { code: "invalid_id" });
  other.mount(...Array.from({ length: 128 }, (_, i) => "tool" + i));
  other.mount("tool0");
  assert.throws(() => other.mount("another"), { code: "invalid_registration" });
  assert.throws(() => p.open({ event: { ...event, id: "other" } }), { code: "not_found" });
  assert.throws(() => p.open({ event: { ...event, data: { arbitrary: true } } }), { code: "invalid_argument" });
});

test("entries are localized, permission filtered and resolved by both owner and ID", () => {
  const p = preview();
  p.pkg.contributes = { entries: [{ id: "edit", title: { en: "Edit", "zh-CN": "编辑", "zh-TW": "編輯" } }] };
  const enabledExtensions = [{ id: "other.enabled", name: "Other", contributes: { entries: [{ id: "edit", title: "Other editor" }] } }];
  const own = { extension: p.pkg.id, name: "Native", id: "edit", title: "編輯" };
  const peer = { extension: "other.enabled", name: "Other", id: "edit", title: "Other editor" };
  const options = { locale: "zh-TW", enabledExtensions, event: action };
  const input = p.sim.input(p.pkg, options);
  assert.deepEqual(input.entries, [own]);
  input.entries.push(peer);
  const sdk = createLumina(input, p.sim.request);
  const entries = sdk.ctx.navigation.entries();
  assert.ok(Object.isFrozen(entries) && Object.isFrozen(entries[0]));
  assert.deepEqual(entries, [own]);
  assert.throws(() => sdk.ctx.navigation.openEntry(peer.extension, peer.id), { code: "permission_denied" });
  assert.throws(() => sdk.ctx.navigation.openEntry(own.extension, "absent"), { code: "not_found" });
  assert.throws(() => sdk.ctx.navigation.openEntry(own.extension, "../edit"), { code: "invalid_argument" });
  sdk.ctx.navigation.openEntry(own.extension, own.id);
  const effect = sdk.finish(sdk.ui.page("Tools", [])).effect;
  assert.deepEqual(effect, { type: "entry", extension: own.extension, id: own.id });
  assert.deepEqual(p.sim.apply(effect), { type: "entry", id: own.id });
  p.pkg.permissions = ["extensions.read"];
  const other = p.open(options);
  assert.deepEqual(other.ctx.navigation.entries(), [own, peer]);
  other.ctx.navigation.openEntry(peer.extension, peer.id);
  const external = other.finish(other.ui.page("Tools", [])).effect;
  assert.deepEqual(external, { type: "entry", extension: peer.extension, id: peer.id });
  assert.equal(p.sim.apply(external), null);
  p.open();
  assert.equal(p.sim.apply(external), undefined);
});

test("render-scoped subscriptions coalesce signals, filter permissions and never authorize an action", async () => {
  const p = preview("tasks.read", "storage", "content.read", "mods.toggle");
  const sdk = p.open();
  sdk.lumina.define("updates", ctx => { ctx.observe("tasks", "theme"); return {}; });
  const out = await sdk.run(ctx => {
    ctx.observe();
    ctx.observe("theme", "navigation", "theme");
    sdk.lumina.use("updates");
    return sdk.ui.page("Watch", []);
  });
  assert.deepEqual(out.watch, ["theme", "navigation", "tasks"]);
  p.sim.watch(out.watch);
  assert.equal(p.sim.notify("instances", "mods"), false);
  assert.equal(p.sim.notify("tasks", "theme"), true);
  assert.equal(p.sim.notify("theme"), true);
  const event = p.sim.takeChanges();
  assert.deepEqual(event, { type: "change", topics: ["theme", "tasks"] });
  assert.equal(p.sim.takeChanges(), undefined);
  const changed = p.open({ event });
  const seen = [];
  for (const name of ["change", "change:theme", "change:tasks", "change:navigation"])
    changed.lumina.on(name, (payload, ctx) => {
      assert.equal(payload, ctx.event);
      assert.ok(Object.isFrozen(payload) && Object.isFrozen(payload.topics));
      seen.push(name);
    });
  const next = await changed.run(ctx => {
    ctx.state.seen = seen;
    ctx.storage.set("updates", 1);
    assert.throws(() => ctx.mods.setEnabled("Atlas.jar", false), { code: "gesture_required" });
    assert.throws(() => ctx.navigation.open("home"), { code: "gesture_required" });
    assert.throws(() => ctx.toast("No"), { code: "gesture_required" });
    return changed.ui.page("Updated", []);
  });
  assert.deepEqual(next.state.seen, ["change", "change:theme", "change:tasks"]);
  assert.equal(next.storage.updates, 1);
  assert.deepEqual(next.watch, []);
  p.sim.notify("navigation");
  p.sim.watch(next.watch);
  assert.equal(p.sim.takeChanges(), undefined);
  assert.equal(p.sim.notify("theme"), false);
  for (const topics of [["theme", "theme"], ["unknown"]]) {
    assert.throws(() => p.sim.watch(topics), /invalid_argument/);
    assert.throws(() => p.open({ event: { type: "change", topics } }), { code: "invalid_argument" });
  }
  const denied = preview();
  assert.throws(() => denied.open().ctx.observe("unknown"), { code: "invalid_argument" });
  for (const topic of ["tasks", "settings", "instances", "mods", "extensions"]) {
    assert.throws(() => denied.open().ctx.observe(topic), { code: "permission_denied" });
    assert.throws(() => denied.sim.watch([topic]), /permission_denied/);
    assert.throws(() => denied.open({ event: { type: "change", topics: [topic] } }), { code: "permission_denied" });
  }
  p.sim.watch(["tasks"]);
  p.sim.notify("tasks");
  p.sim.input({ ...p.pkg, permissions: [] });
  assert.equal(p.sim.takeChanges(), undefined);
});

test("simulated native edits notify subscribed topics only when data changes", () => {
  const p = preview("instances.read", "instances.select", "settings.read", "settings.write", "content.read", "tasks.read", "tasks.cancel");
  const { ctx } = p.open();
  const task = ctx.tasks.active()[0];
  p.sim.watch(["settings", "theme", "navigation", "instances", "mods", "tasks"]);
  p.click(c => c.settings.setTheme("dark"));
  p.click(c => c.instances.select("garden"));
  p.click(c => c.tasks.cancel(task.id));
  assert.deepEqual(p.sim.takeChanges(), { type: "change", topics: ["theme", "tasks", "settings", "instances", "mods"] });
  p.click(c => c.settings.setTheme("dark"));
  p.click(c => c.instances.select("garden"));
  assert.equal(p.sim.takeChanges(), undefined);
});

test("paged content and metadata use the same filtered order and bounded wire format", async () => {
  const p = preview("content.read");
  const calls = [];
  const { ctx } = createLumina(p.sim.input(p.pkg), req => { calls.push(req); return p.sim.request(req); });
  const options = { query: "  .JAR ", offset: 1, limit: 2, enabled: true };
  const details = await ctx.mods.page(options), files = await ctx.content.page("mods", options);
  assert.deepEqual(calls[0], { method: "mods", page: { ...options, query: ".JAR" } });
  assert.deepEqual(calls[1], { method: "content", kind: "mods", page: calls[0].page });
  assert.ok(details.items[0].title);
  assert.equal("title" in files.items[0], false);
  assert.deepEqual(details.items.map(item => item.name), ["Boats.jar", "Fabric-API.jar"]);
  assert.deepEqual({ ...details, items: details.items.map(({ name, enabled, bytes }) => ({ name, enabled, bytes })) }, files);
  assert.deepEqual([files.offset, files.next, files.total, files.truncated], [1, 3, 7, false]);
  assert.deepEqual((await ctx.content.page("shaderpacks", { enabled: false })).items.map(i => i.name), ["Night.zip.disabled"]);
  assert.deepEqual(await ctx.mods.page({ offset: 16384 }), { items: [], offset: 16384, total: 8, next: null, truncated: false });
  const plain = p.open().ctx;
  assert.deepEqual((await plain.mods.page()).items, await plain.mods.list());
  assert.deepEqual((await plain.content.page("worlds")).items, await plain.content.list("worlds"));
  assert.throws(() => p.open().ctx.content.page(), { code: "invalid_argument" });
  for (const bad of [null, [], { limit: 257 }, { limit: 0 }, { offset: 16385 }, { offset: -1 },
    { query: "a\nb" }, { query: "海".repeat(81) }, { enabled: 1 }, { sort: "name" }])
    assert.throws(() => p.open().ctx.mods.page(bad), { code: "invalid_argument" });
  await assert.rejects(preview().open().ctx.mods.page(), { code: "permission_denied" });
  await assert.rejects(preview().open().ctx.content.page("mods"), { code: "permission_denied" });
});

test("large lists report incomplete scans and sort by Unicode scalars before slicing", async () => {
  const rows = Array.from({ length: 16385 }, (_, i) => ({ name: i + ".jar", enabled: true }));
  rows[16384] = { name: "unscanned.jar", enabled: false };
  const page = createSimulator.contentPage;
  assert.deepEqual(page(rows, { enabled: false }).value, { items: [], total: 0, offset: 0, next: null, truncated: true });
  assert.equal(page(rows.slice(0, 1024)).value.length, 1024);
  const tooMany = page(rows.slice(0, 1025));
  assert.deepEqual(tooMany, { ok: false, error: "too_large" });
  const p = preview("content.read");
  const { ctx } = createLumina(p.sim.input(p.pkg), () => tooMany);
  await assert.rejects(ctx.mods.list(), /ctx\.mods\.page/);
  await assert.rejects(ctx.content.list("mods"), /ctx\.content\.page/);
  const entries = ["\u{10000}.jar", "\ue000.jar", "a.jar", "A.jar"].map(name => ({ name, enabled: true }));
  assert.deepEqual(page(entries, { limit: 3 }).value.items.map(i => i.name), ["A.jar", "a.jar", "\ue000.jar"]);
  assert.deepEqual(page(entries, { offset: 3 }).value.items.map(i => i.name), ["\u{10000}.jar"]);
});

test("batch execution rechecks exact filenames and refuses an entire stale or invalid group", async () => {
  const p = preview("content.read", "mods.toggle", "instances.select");
  const sdk = p.open({ event: action });
  const names = ["Atlas.jar", "Boats.jar"];
  sdk.ctx.mods.setEnabled(names, false);
  const effect = sdk.finish(sdk.ui.page("Mods", [])).effect;
  assert.deepEqual(effect, { type: "mod", names, enabled: false });
  const list = async () => (await p.open().ctx.mods.page({ enabled: false })).items.map(i => i.name);
  const before = await list();
  p.sim.watch(["mods"]);
  assert.deepEqual(p.sim.preflight(effect).value, { id: "harbour", names, enabled: false });
  assert.deepEqual(await list(), before);
  for (const changedNames of [["Atlas.jar", "gone.jar"], ["Atlas.jar", "boats.jar"], ["Atlas.jar", "Atlas.jar"]])
    assert.equal(p.submit({ ...effect, names: changedNames }).ok, false);
  assert.deepEqual(await list(), before);
  assert.equal(p.sim.takeChanges(), undefined);
  assert.equal(p.submit(effect).ok, true);
  assert.deepEqual(await list(), ["Atlas.jar.disabled", "Boats.jar.disabled", ...before]);
  assert.deepEqual(p.sim.takeChanges(), { type: "change", topics: ["mods"] });
  assert.equal(p.submit(effect).error, "not_found");
  assert.equal(p.submit({ ...effect, names: ["Atlas.jar.disabled"] }).ok, true);
  assert.equal(p.sim.takeChanges(), undefined);
  p.click(c => c.instances.select("garden"));
  assert.equal(p.sim.preflight({ ...effect, names: ["Garden-Tools.jar"] }).error, "instance_busy");
  for (const bad of [[], ["Atlas.jar", "ATLAS.JAR.DISABLED"], ["É.jar", "é.jar"], ["Atlas.jar", "../bad.jar"],
    Array.from({ length: 65 }, (_, i) => i + ".jar"),
    Array.from({ length: 16 }, (_, i) => "海".repeat(200) + i + ".jar")])
    assert.throws(() => p.click(c => c.mods.setEnabled(bad, true)), { code: "invalid_argument" });
});

test("native preferences preserve the slider ranges and official packages expose no paths", () => {
  const p = preview("settings.read", "settings.write", "extensions.read");
  const cases = {
    fullscreen: true, windowWidth: 1280, windowHeight: 720, menuBlur: 3, panoramaPercent: 40,
    distortionPercent: 30, fovEffectPercent: 90, damageTiltPercent: 0, fov: 68, hideLightning: true,
    wallpaperFps: 0, instanceRailCentered: true, accessibilityEnabled: false, gameSystemLanguage: false,
    monochromeLogo: false, disableNarratorHotkey: false, showSplash: true, skipOnboarding: false,
    toggleSprint: true, toggleSneak: true, mouseSide: 2, verboseLogs: true, defaultIsolation: "modded_snapshot",
    gameWindowTitle: "Harbour", visibility: "hide_reopen", priority: "low", maxMemoryMb: 6144,
    optimizeMemory: true, encryptedDns: true, backgroundHealthMonitor: true, downloadStrategy: "bmclapi"
  };
  for (const [key, value] of Object.entries(cases)) {
    const method = "set" + key[0].toUpperCase() + key.slice(1);
    const expected = key === "fov" ? 70 : value;
    assert.deepEqual(p.click(c => c.settings[method](value)), { type: "setting", key, value: expected });
    assert.equal(p.open().ctx.settings.get()[key], expected);
  }
  for (const [method, invalid] of [["setFullscreen", 1], ["setFov", 111], ["setWindowWidth", 319],
    ["setWindowHeight", 16385], ["setMenuBlur", 1.5], ["setDamageTiltPercent", 15],
    ["setWallpaperFps", 29], ["setMouseSide", 3], ["setInstanceRailCentered", 1]])
    assert.throws(() => p.click(c => c.settings[method](invalid)), { code: "invalid_argument" });
  const rows = p.open().ctx.extensions.official();
  assert.equal(rows.length, 8);
  for (const row of rows) assert.deepEqual(Object.keys(row).sort(), ["id", "installed", "name"]);
  assert.throws(() => preview().open().ctx.extensions.official(), { code: "permission_denied" });
});

test("settings patch is atomic, excludes runtime readouts and delivers one coalesced change", () => {
  const p = preview("settings.read", "settings.write");
  const read = () => p.open().ctx.settings.get();
  const original = read();
  p.sim.watch(["settings", "theme", "requests"]);
  for (const invalid of [{}, null, [], { theme: "dark", patch: {} }, { java: {} }, { network: null },
    { proxyMode: "direct" }, { curseforgeAvailable: true }, { priority: null }, { maxMemoryMb: 1537 },
    { gameWindowTitle: "line\nbreak" }, { gameWindowTitle: "\u202e" }, { gameWindowTitle: "海".repeat(129) }])
    assert.throws(() => p.emit(c => c.settings.patch(invalid)), { code: "invalid_argument" });
  const patch = { theme: "dark", maxMemoryMb: 6144, fov: 69, gameWindowTitle: "海港" };
  const effect = p.emit(c => c.settings.patch(patch));
  assert.deepEqual(effect, { type: "setting", key: "patch", value: { ...patch, fov: 70 } });
  assert.equal(p.submit({ ...effect, value: { ...patch, proxyMode: "custom" } }).error, "invalid_argument");
  assert.deepEqual(read(), original);
  assert.deepEqual(p.sim.takeChanges().topics, ["requests"]);
  assert.equal(p.submit(effect).ok, true);
  assert.deepEqual(read(), { ...original, ...patch, fov: 70 });
  assert.deepEqual(p.sim.takeChanges().topics, ["theme", "settings", "requests"]);
  assert.throws(() => p.emit(c => c.settings.set("patch", patch)), { code: "invalid_argument" });
  assert.throws(() => p.open().ctx.settings.set("priority", "normal"), { code: "gesture_required" });
  p.click(c => c.settings.set("maxMemoryMb", 0));
  assert.equal(read().maxMemoryMb, 0);
  assert.equal(p.open().ctx.requests.last().operation, "setting");
});

test("system actions use separate grants and do not inspect files or start an installer", async () => {
  const p = preview("settings.read", "settings.write", "java.manage", "data.openFolder", "extensions.read");
  const send = fn => p.sim.apply(p.emit(fn));
  const state = () => p.open().ctx.settings.get();
  const list = () => p.open().ctx.java.list();
  assert.throws(() => validateManifest({ ...p.pkg, api: 1, author: "SDK", permissions: ["java.manage"] }), /settings.read/);
  assert.throws(() => preview("settings.write").emit(c => c.settings.openDataFolder()), { code: "permission_denied" });
  assert.throws(() => preview("settings.read").emit(c => c.java.scan()), { code: "permission_denied" });
  assert.throws(() => preview("settings.write").emit(c => c.network.check()), { code: "permission_denied" });
  assert.throws(() => preview().emit(c => c.extensions.open("terrain")), { code: "permission_denied" });
  assert.throws(() => p.open().ctx.window.resetSize(), { code: "gesture_required" });
  assert.equal(send(c => c.settings.openDataFolder()).value.kind, "openDataFolder");
  assert.equal(send(c => c.window.resetSize()).value.kind, "resetSize");
  assert.equal(send(c => c.extensions.open("terrain")).error, "unavailable");
  assert.equal(p.open().ctx.requests.last().operation, "official");
  assert.deepEqual(send(c => c.extensions.open("blueprints")).value, { page: "blueprints" });
  assert.equal(send(c => c.java.cancel()).error, "not_found");
  const runtimes = await list();
  assert.ok(runtimes.length && runtimes.every(item => /^java-[0-9a-f]{16}$/.test(item.id) && !("path" in item)));
  const choices = major => p.open().ctx.java.choices(major);
  assert.deepEqual((await choices(11)).map(item => item.vendor), ["Eclipse Temurin", "Azul Zulu"]);
  assert.equal((await choices(21))[0].installed, true);
  assert.equal(send(c => c.java.install(21, "Mojang")).error, "already_installed");
  await assert.rejects(choices(19), { code: "invalid_argument" });
  const scan = send(c => c.java.scan()).value;
  assert.equal(state().java.scanning, true);
  assert.equal(send(c => c.java.import()).error, "instance_busy");
  assert.equal(send(c => c.java.cancel()).error, "not_found");
  p.sim.finishSystem(scan.id, true);
  const task = send(c => c.java.install(25, "Mojang")).value;
  assert.equal(state().java.major, 25);
  assert.equal(send(c => c.java.cancel()).ok, true);
  assert.equal(state().java.cancelling, true);
  assert.equal(p.sim.finishSystem(task.id, true).value.complete, false);
  assert.deepEqual(await list(), runtimes);
  const retry = send(c => c.java.install(25, "Mojang")).value;
  assert.equal(p.sim.finishSystem(task.id, true).ok, false);
  assert.equal(p.sim.finishSystem(retry.id, true).ok, true);
  assert.equal((await choices(25))[0].installed, true);
  assert.equal((await list()).length, runtimes.length + 1);
  assert.equal(p.open().ctx.requests.last().operation, "system");
});

test("network tasks publish state, respect download strategy and require a finished report", () => {
  const p = preview("settings.read", "settings.write");
  const send = fn => p.sim.apply(p.emit(fn));
  const state = () => p.open().ctx.settings.get().network;
  state();
  p.sim.watch(["settings"]);
  assert.equal(send(c => c.network.saveReport()).error, "unavailable");
  const check = send(c => c.network.check()).value;
  assert.equal(state().checking, true);
  assert.deepEqual(p.sim.takeChanges().topics, ["settings"]);
  assert.equal(send(c => c.network.probeRoutes()).error, "instance_busy");
  assert.equal(p.sim.finishSystem(check.id, true).ok, true);
  assert.equal(state().reportReady, true);
  assert.equal(state().outcome, "ok");
  assert.equal(send(c => c.network.saveReport()).ok, true);
  const probe = send(c => c.network.probeRoutes()).value;
  assert.equal(state().probing, true);
  assert.equal(send(c => c.network.saveReport()).error, "instance_busy");
  p.sim.finishSystem(probe.id, true);
  assert.ok(state().rateMiBs > 0 && state().routeCount > 0);
  send(c => c.settings.setDownloadStrategy("official"));
  assert.equal(send(c => c.network.probeRoutes()).error, "unavailable");
  assert.deepEqual(p.sim.pendingSystems(), []);
});

test("memory inheritance and Java selection are per instance and preserve explicit overrides", async () => {
  const p = preview("settings.read", "settings.write", "instances.read", "instances.details", "instances.write", "instances.select");
  const send = fn => p.sim.apply(p.emit(fn));
  const memory = () => p.open().ctx.instances.memory();
  const initial = await memory();
  assert.ok(initial.automatic && !initial.overridden && initial.mb === initial.recommendedMb);
  await assert.rejects(preview("instances.read").open().ctx.instances.memory(), { code: "permission_denied" });
  assert.throws(() => preview("instances.read", "instances.details", "instances.write").emit(c => c.instances.setJava(null)),
    { code: "permission_denied" });
  const id = (await p.open().ctx.java.list()).find(row => row.major === initial.requiredJava).id;
  assert.equal(send(c => c.instances.setJava("java-" + "f".repeat(16))).error, "not_found");
  assert.equal(send(c => c.instances.setJava(id)).ok, true);
  assert.equal((await memory()).javaId, id);
  assert.equal((await p.open().ctx.instances.profile()).autoJava, false);
  send(c => c.settings.setMaxMemoryMb(6144));
  assert.equal((await memory()).mb, 6144);
  send(c => c.instances.configure({ isolated: false, maxMemoryMb: 8192 }));
  assert.equal((await p.open().ctx.instances.profile()).isolated, false);
  assert.equal((await memory()).mb, 8192);
  send(c => c.instances.setMemoryMode("auto"));
  const auto = await memory();
  assert.ok(auto.automatic && auto.overridden && auto.mb === initial.recommendedMb);
  p.click(c => c.instances.select("vanilla"));
  assert.equal((await memory()).javaId, null);
  p.click(c => c.instances.select("harbour"));
  send(c => c.instances.setMemoryMode("inherit"));
  assert.deepEqual(await memory(), { ...initial, javaId: id, mb: 6144, automatic: false });
  send(c => c.instances.setJava(null));
  assert.equal((await memory()).javaId, null);
  assert.equal(p.open().ctx.requests.last().operation, "configure");
});
