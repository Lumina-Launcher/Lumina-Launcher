// Offline only. The SDK talks exclusively to the in-memory preview.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateManifest } from "../validate.mjs";

const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const { createSimulator, createLumina } = new Function(
  ["scene.js", "runtime.js", "simulator.js"].map(read).join("\n") + "\nreturn { createSimulator, createLumina };"
)();
const defaults = ["catalog.read", "content.read", "content.install", "versions.read", "game.install",
  "instances.read", "instances.details", "instances.select", "tasks.read", "tasks.cancel", "ui.scene"];
const localGrants = [...defaults, "game.launch", "game.control", "instances.reorder", "mods.manage"];
const mod = { type: "mod", instanceId: "harbour", projectId: "mapDemo", fileId: "mapDemo-2" };
const pkg = { id: "test.provider", api: 1, version: "1.0.0", name: "Provider", author: "SDK" };
function preview(permissions = defaults) {
  const sim = createSimulator(), calls = [];
  function run(options) {
    return createLumina(sim.input({ ...pkg, permissions }, options), req => { calls.push(req); return sim.request(req); });
  }
  function effect(fn, options) {
    const sdk = run({ ...options, event: { type: "action", id: "pick", value: null } });
    fn(sdk.ctx);
    return sdk.finish(sdk.ui.page("Choose", [])).effect;
  }
  function submit(value, snapshot) {
    sim.input({ ...pkg, permissions }, { event: { type: "action", id: "pick", value: null } });
    return sim.apply(value, snapshot);
  }
  function queue(value) {
    const task = submit(value);
    assert.equal(task.ok, true, task.error);
    return task.value;
  }
  return { sim, run, calls, effect, queue, submit };
}

test("installation grants and detail routes require matching read permissions", () => {
  for (const [action, read] of [["game.install", "versions.read"], ["content.install", "catalog.read"]]) {
    assert.throws(() => validateManifest({ ...pkg, permissions: [action] }), new RegExp(read));
    validateManifest({ ...pkg, permissions: [action, read] });
  }
  const contributes = { pages: ["contentDetail", "createInstance", "changeLoader", "importModpack", "taskCenter"] };
  assert.throws(() => validateManifest({ ...pkg, contributes, permissions: ["ui.scene"] }), /catalog.read/);
  validateManifest({ ...pkg, contributes, permissions: ["ui.scene", "catalog.read"] });
  assert.throws(() => validateManifest({ ...pkg, permissions: defaults,
    contributes: { bindings: { logo: { context: "contentDetail" } } } }), /bindings/);
  validateManifest({ ...pkg, permissions: [], contributes: { bindings: { logo: { context: "taskCenter" } } } });
});

test("versions distinguish filters, unsupported combinations and missing games", async () => {
  const { run, calls } = preview();
  const { versions } = run().ctx;
  const first = await versions.minecraft({ channel: "release", query: " 1.21 ", limit: 1 });
  assert.deepEqual(calls[0], { method: "minecraft", channel: "release", query: "1.21", offset: 0, limit: 1 });
  assert.equal(first.items[0].id, first.latest.release);
  const second = await versions.minecraft({ channel: "release", query: "1.21", offset: first.next });
  assert.deepEqual([first.next, second.items[0].id, second.next, second.stale], [1, "1.21.1", null, false]);
  for (const channel of ["snapshot", "fools", "history"])
    assert.equal((await versions.minecraft({ channel })).items[0].channel, channel);
  for (const loader of ["fabric", "forge", "quilt", "neoforge"]) {
    const result = await versions.loaders("1.21.1", loader, { stable: true });
    assert.ok(result.items.length && result.items.every(item => item.stable));
    assert.equal(result.unsupported, false);
  }
  const filtered = await versions.loaders("1.21.1", "fabric", { query: "no-match" });
  assert.deepEqual([filtered.unsupported, filtered.total], [false, 0]);
  assert.equal((await versions.loaders("1.20.1", "neoforge")).unsupported, true);
  await assert.rejects(versions.loaders("unknown", "fabric"), { code: "not_found" });
  for (const options of [{ limit: 129 }, { offset: -1 }, { channel: "all" }, { query: "x".repeat(81) }, { url: "other" }])
    await assert.rejects(run().ctx.versions.minecraft(options), { code: "invalid_argument" });
  await assert.rejects(versions.loaders("../1.21", "fabric"), { code: "invalid_argument" });
  await assert.rejects(preview([]).run().ctx.versions.minecraft(), { code: "permission_denied" });
});

test("catalog pages carry provider identity, file IDs and no download URL", async () => {
  const { run, calls } = preview();
  const { catalog } = run().ctx;
  assert.deepEqual(await catalog.sources(), ["modrinth"]);
  const first = await catalog.versions("mapDemo", { limit: 1, query: "  HARBOUR " });
  assert.deepEqual(calls[1], { method: "catalog", source: "modrinth",
    query: { kind: "versions", id: "mapDemo", query: "HARBOUR", limit: 1, offset: 0 } });
  assert.deepEqual([first.total, first.offset, first.next], [2, 0, 1]);
  const next = await catalog.versions("mapDemo", { source: "modrinth", offset: first.next });
  assert.deepEqual([next.next, next.items[0].id], [null, "mapDemo-1"]);
  assert.deepEqual((await catalog.versions("mapDemo", { query: "1.0.0" })).items, next.items);
  assert.deepEqual((await catalog.versions("mapDemo", { gameVersion: "1.21.1", loader: "fabric" })).items, first.items);
  assert.equal(first.items[0].source, "modrinth");
  assert.ok(!("url" in first.items[0]));
  await assert.rejects(catalog.versions("mapDemo", { limit: 65 }), { code: "invalid_argument" });
  await assert.rejects(catalog.project("123", "curseforge"), { code: "source_unavailable" });
  await assert.rejects(catalog.search("Garden", { source: "curseforge" }), { code: "source_unavailable" });
  await assert.rejects(catalog.search("Garden", { source: "curseforge", offset: 9999, limit: 2 }), { code: "invalid_argument" });
  await assert.rejects(catalog.project("0123", "curseforge"), { code: "invalid_argument" });
  await assert.rejects(preview([]).run().ctx.catalog.sources(), { code: "permission_denied" });
});

test("catalog groups combine AND across filters, deduplicate within one request and retain single-value rules", async () => {
  const { calls, run } = preview();
  const search = args => run().ctx.catalog.search("", args);
  const result = await search({ gameVersions: ["1.21.1", "1.20.1", "1.21.1"], loaders: ["quilt", "forge", "forge"] });
  assert.deepEqual(result.items.map(item => item.id), ["gardenDemo"]);
  assert.deepEqual(calls, [{ method: "catalog", source: "modrinth", query: { kind: "search", text: "",
    gameVersions: ["1.20.1", "1.21.1"], loaders: ["forge", "quilt"] } }]);
  assert.equal((await search({ gameVersions: ["1.19.4"], loaders: ["fabric", "forge"] })).total, 0);
  for (const bad of [{ gameVersions: [] }, { loaders: null }, { gameVersion: "1.21.1", gameVersions: ["1.20.1"] },
    { loader: "forge", loaders: ["fabric"] }, { loaders: Array(9).fill("fabric") }, { gameVersions: Array(13).fill("1.21") },
    { source: "curseforge", loaders: ["iris"] }, { gameVersions: [".."] }])
    await assert.rejects(search(bad), { code: "invalid_argument" });
  await assert.rejects(run().ctx.catalog.files("mapDemo", { loaders: ["fabric"] }), { code: "invalid_argument" });
});

test("batched installed bindings preserve duplicates, distinguish exact builds and include disabled files", async () => {
  const { run, calls } = preview();
  const ctx = run().ctx;
  const matches = await ctx.catalog.search("Lantern");
  const [trail] = matches.items, other = { source: "curseforge", id: "123" };
  const refs = [trail, other, trail, { source: "modrinth", id: "gardenDemo" }];
  const bound = await ctx.catalog.installed(refs, "harbour");
  assert.deepEqual(calls.at(-1), { method: "installed", instanceId: "harbour", projects: refs.map(({ source, id }) => ({ source, id })) });
  assert.deepEqual(bound[0], { filename: "Lantern-Trails.jar.disabled", enabled: false, fileId: "trailsDemo-0" });
  assert.deepEqual(bound[2], bound[0]);
  assert.equal(bound[1], null);
  assert.equal(bound[3].fileId, null);
  assert.equal((await ctx.catalog.installed(refs, "garden"))[3].fileId, "gardenDemo-1");
  assert.equal(ctx.instances.current().id, "harbour");
  const target = { type: "mod", instanceId: "harbour" };
  const current = await ctx.catalog.status(trail.id, "trailsDemo-0", target);
  assert.ok(current.installed && current.exact && !current.enabled);
  assert.equal(current.installedFileId, "trailsDemo-0");
  const upgrade = await ctx.catalog.status(trail.id, "trailsDemo-2", target);
  assert.deepEqual(upgrade, { ...current, exact: false });
  assert.deepEqual(await ctx.catalog.status(trail.id, "trailsDemo-2", { ...target, instanceId: "vanilla" }),
    { compatible: false, installed: false, filename: null, installedFileId: null, exact: false, enabled: null, busy: false });
  await assert.rejects(ctx.catalog.installed(refs, "missing"), { code: "no_instance" });
  await assert.rejects(preview(["instances.read", "catalog.read"]).run().ctx.catalog.installed(refs, "harbour"), { code: "permission_denied" });
  for (const bad of [[], [{ id: "unknown" }], Array(65).fill(other), [{ ...other, id: "0" }]])
    await assert.rejects(ctx.catalog.installed(bad, "harbour"), { code: "invalid_argument" });
});

test("metadata pages search local titles, IDs and authors without a catalog grant", async () => {
  const { calls, run } = preview(["instances.read", "content.read"]);
  const { mods, content } = run().ctx;
  const enhanced = await mods.page({ metadata: true, query: " lantern_trails " });
  assert.deepEqual(calls, [{ method: "modPage", page: { offset: 0, limit: 64, query: "lantern_trails" } }]);
  const row = enhanced.items[0];
  assert.equal(row.name, "Lantern-Trails.jar.disabled");
  assert.equal(row.updateFileId, "trailsDemo-2");
  assert.equal(row.project.fileId, "trailsDemo-0");
  const { description, authors, ...brief } = await mods.detail(row.name);
  assert.deepEqual(brief, row);
  assert.equal((await mods.page({ metadata: true, query: authors, limit: 1 })).total, 3);
  assert.equal((await mods.page({ metadata: true, query: "Harbour Map" })).items[0].name, "Harbour-Map.jar");
  assert.equal((await mods.page({ query: "lantern_trails" })).total, 0);
  await assert.rejects(preview(["content.read"]).run().ctx.mods.page({ metadata: true }), { code: "permission_denied" });
  for (const invalid of [{ metadata: null }, { metadata: true, limit: 65 }])
    assert.throws(() => mods.page(invalid), { code: "invalid_argument" });
  assert.throws(() => content.page("mods", { metadata: true }), { code: "invalid_argument" });
  await assert.rejects(mods.trashPage({ metadata: true }), { code: "invalid_argument" });
});

test("one verified action queues one virtual game task and rechecks the current loader target", () => {
  const { sim, run, effect, queue, submit } = preview();
  const create = { name: "  Archive  ", mcVersion: "1.21.1", loader: "fabric", loaderVersion: "0.16.11" };
  assert.throws(() => run().ctx.install.create(create), { code: "gesture_required" });
  for (const bad of [{ ...create, loader: undefined }, { ...create, loaderVersion: undefined },
    { ...create, name: "" }, { ...create, mcVersion: "../demo" }, { ...create, path: "fake" }])
    assert.throws(() => effect(c => c.install.create(bad)), { code: "invalid_argument" });
  const request = effect(c => c.install.create(create));
  assert.deepEqual(request, { type: "install", request: { kind: "create", ...create, name: "Archive" } });
  const snapshot = sim.preflight(request);
  assert.equal(snapshot.value.owner, pkg.id);
  assert.equal(run().ctx.instances.list().length, 3);
  assert.equal(submit(request, { ...snapshot.value, mcVersion: "1.20.1" }).ok, false);
  sim.watch(["tasks", "instances"]);
  const task = queue(request);
  assert.deepEqual(sim.takeChanges().topics, ["tasks"]);
  assert.equal(run().ctx.tasks.active()[0].id, task.id);
  assert.equal(sim.preflight(request).error, "instance_busy");
  assert.equal(sim.finishInstall(task.id, true).ok, true);
  assert.deepEqual(sim.takeChanges().topics, ["tasks", "instances"]);
  const added = run().ctx.instances.list().find(i => i.name === "Archive");
  assert.equal(added.loader, "Fabric");
  assert.equal(sim.finishInstall(task.id, true).ok, false);
  const change = effect(c => c.install.loader("fabric", "0.16.11"));
  const original = sim.preflight(change);
  sim.apply(effect(c => c.instances.select(added.id)));
  assert.equal(submit(change, original.value).ok, false);
  assert.throws(() => effect(c => c.install.loader("forge", "52.0.20")), { code: "incompatible_version" });
  sim.apply(effect(c => c.instances.select("harbour")));
  assert.equal(sim.finishInstall(queue(change).id, true).ok, true);
  assert.equal(run().ctx.instances.current().loaderVersion, "0.16.11");
  assert.throws(() => preview(["versions.read", "game.install"]).effect(c => c.install.loader("fabric", "0.16.11")),
    { code: "permission_denied" });
  assert.throws(() => effect(c => { c.install.create(create); c.install.create(create); }), { code: "effect_limit" });
});

test("catalog installs check identity, target and dependencies before any simulated mutation", async () => {
  const { sim, run, effect, queue } = preview();
  const request = effect(c => c.install.content(mod));
  assert.deepEqual(request.request, { kind: "content", source: "modrinth", ...mod, dependencies: true });
  assert.equal(sim.preflight(effect(c => c.install.content({ ...mod, fileId: "skyDemo-2" }))).error, "not_found");
  assert.equal(sim.preflight(effect(c => c.install.content({ ...mod, instanceId: "vanilla" }))).error, "incompatible_version");
  assert.throws(() => effect(c => c.install.content({ ...mod, instanceId: "garden" })), { code: "instance_busy" });
  assert.throws(() => effect(c => c.install.content({ ...mod, instanceId: "missing" })), { code: "no_instance" });
  assert.throws(() => effect(c => c.install.content({ ...mod, type: "shader", dependencies: false })), { code: "invalid_argument" });
  for (const key of ["url", "path", "filename", "args", "apiKey"])
    assert.throws(() => effect(c => c.install.content({ ...mod, [key]: "untrusted" })), { code: "invalid_argument" });
  const denied = preview(["catalog.read", "content.install"]);
  assert.throws(() => denied.effect(c => c.install.content(mod)), { code: "permission_denied" });
  const before = await run().ctx.mods.list();
  sim.watch(["tasks", "mods"]);
  const cancelled = queue(request);
  assert.equal(sim.preflight(request).error, "instance_busy");
  sim.apply(effect(c => c.tasks.cancel(cancelled.id)));
  assert.equal(sim.pendingInstalls().length, 0);
  assert.equal(sim.finishInstall(cancelled.id, true).ok, false);
  assert.deepEqual(await run().ctx.mods.list(), before);
  assert.deepEqual(sim.takeChanges().topics, ["tasks"]);
  assert.equal(sim.finishInstall(queue(request).id, true).ok, true);
  assert.deepEqual(sim.takeChanges().topics, ["tasks", "mods"]);
  assert.equal((await run().ctx.mods.list()).length, before.length + 1);
  assert.equal(sim.preflight(request).error, "already_installed");
  for (const [projectId, type, kind] of [["paintDemo", "resourcepack", "resourcepacks"], ["skyDemo", "shader", "shaderpacks"]]) {
    const fileId = projectId + "-2";
    const task = queue(effect(c => c.install.content({ projectId, fileId, type, instanceId: "harbour" })));
    assert.equal(sim.finishInstall(task.id, true).ok, true);
    assert.ok((await run().ctx.content.list(kind)).some(item => item.name === fileId + ".zip"));
  }
  const pack = denied.effect(c => c.install.modpack({ projectId: "islandDemo", fileId: "islandDemo-2" }));
  const item = denied.queue(pack);
  assert.deepEqual(denied.sim.finishInstall(item.id, true).value, { kind: "modpack" });
});

test("custom detail sheets resolve artwork, versions, changelogs, status and links without exposing URLs", async () => {
  const { sim, run, effect, queue } = preview();
  const open = effect(c => c.catalog.open("mapDemo"));
  const project = sim.apply(open).value;
  assert.deepEqual(project, { id: "mapDemo", source: "modrinth", type: "mod" });
  const parent = run().ctx;
  assert.equal(parent.catalog.current(), null);
  assert.equal(parent.navigation.canGoBack(), false);
  assert.throws(() => effect(c => c.navigation.back()), { code: "invalid_argument" });
  assert.throws(() => effect(c => c.navigate("contentDetail")), { code: "invalid_argument" });
  assert.throws(() => effect(c => c.native.open("contentDetail")), { code: "invalid_argument" });
  const options = { project, page: "contentDetail", canGoBack: true };
  const { ctx, scene, ui } = run(options);
  assert.deepEqual(ctx.catalog.current(), project);
  assert.equal(ctx.navigation.canGoBack(), true);
  assert.throws(() => ctx.navigation.back(), { code: "gesture_required" });
  assert.deepEqual(effect(c => c.navigation.back(), options), { type: "back" });
  assert.deepEqual(effect(c => c.native.open("contentDetail"), options), { type: "original", target: "contentDetail" });
  const detail = await ctx.catalog.detail(project.id);
  assert.deepEqual(detail.blocks.map(block => detail.body.slice(block.start, block.end)), detail.body.split("\n\n"));
  assert.equal(detail.blocks[0].kind, "heading");
  assert.equal(detail.blocks[0].level, 1);
  const file = await ctx.catalog.file(project.id, mod.fileId);
  assert.ok(detail.hasWiki && detail.license && file.dependencies[0].projectId);
  const changes = await ctx.catalog.changelog(project.id, file.id);
  assert.equal(file.filename, mod.fileId + ".jar");
  assert.doesNotMatch(JSON.stringify([detail, file, changes]), /https?:|file:|data:/i);
  const card = ui.scene([scene.art(detail.icon, 0, 0, 48, 48),
    scene.art(detail.gallery[0].art, 80, 0, 120, 64), scene.document("body", detail.body + changes, 0, 80, 300, 110)]);
  assert.deepEqual(card.scene.layers.map(layer => layer.kind), ["art", "art", "document"]);
  const status = () => run().ctx.catalog.status(project.id, file.id, { type: "mod", instanceId: mod.instanceId });
  // Harbour has a bound copy without a verified file ID. It is not an exact match.
  assert.deepEqual(await status(), { compatible: true, installed: true, busy: false, filename: "Harbour-Map.jar",
    installedFileId: null, exact: false, enabled: true });
  const task = queue(effect(c => c.install.content(mod)));
  assert.equal((await status()).busy, true);
  sim.finishInstall(task.id, true);
  assert.deepEqual(await status(), { compatible: true, installed: true, busy: false, filename: file.filename,
    installedFileId: file.id, exact: true, enabled: true });
  const info = preview(["catalog.read", "instances.read"]).run().ctx;
  await assert.rejects(info.catalog.status(project.id, file.id, { type: "mod", instanceId: mod.instanceId }), { code: "permission_denied" });
  assert.throws(() => ctx.catalog.openLink(project.id, "wiki"), { code: "gesture_required" });
  assert.throws(() => effect(c => c.catalog.openLink(project.id, "wiki", { fileId: file.id })), { code: "invalid_argument" });
  assert.throws(() => effect(c => c.catalog.openLink(project.id, "changelog")), { code: "invalid_argument" });
  const link = effect(c => c.catalog.openLink(project.id, "changelog", { fileId: file.id }));
  assert.deepEqual(link, { type: "projectLink", source: "modrinth", id: "mapDemo", kind: "mod",
    target: "changelog", fileId: file.id });
  assert.equal(sim.apply(link).ok, true);
  assert.equal(sim.apply({ ...link, fileId: "paintDemo-2" }).error, "not_found");
});

test("art handles and scrollable text have independent budgets and no callbacks", () => {
  const { scene, ui } = preview().run();
  const art = i => scene.art("art-" + i.toString(16).padStart(32, "0"), 0, 0, 40, 40);
  const icons = Array.from({ length: 32 }, (_, i) => art(i));
  assert.equal(ui.scene([...icons, art(0)]).scene.layers.length, 33);
  assert.throws(() => ui.scene([...icons, art(32)]), { code: "too_large" });
  assert.throws(() => scene.art("badge", 0, 0, 40, 40), { code: "invalid_argument" });
  assert.throws(() => preview(["ui.scene"]).run().scene.art(art(1).text, 0, 0, 40, 40), { code: "permission_denied" });
  const doc = (body, settings) => scene.document("notes", body, 10, 30, 160, 100, settings);
  assert.equal(doc("").text, "");
  assert.equal(doc("😀".repeat(8192)).size, 16);
  assert.throws(() => doc("😀".repeat(8192) + "x"), { code: "too_large" });
  assert.throws(() => doc("before\u0000after"), { code: "invalid_argument" });
  for (const settings of [{ size: 49 }, { size: 8 }, { frames: [] }, { onClick: "run" }])
    assert.throws(() => doc("text", settings), { code: "invalid_argument" });
  assert.throws(() => ui.scene(Array.from({ length: 9 }, (_, i) => scene.document("n" + i, "Text", 0, 0, 32, 36))), { code: "too_large" });
});

function localPreview() {
  const p = preview(localGrants);
  const prepare = fn => {
    const request = p.effect(fn);
    const check = p.sim.preflight(request);
    assert.equal(check.ok, true, check.error);
    return { request, plan: check.value };
  };
  function perform(fn) {
    const result = p.sim.apply(p.effect(fn));
    assert.equal(result.ok, true, result.error);
    return result.value;
  }
  return { ...p, prepare, perform, refuse: fn => p.sim.apply(p.effect(fn)).error };
}

test("instance control and local mod sheets require their own grants and targets", async () => {
  for (const action of ["game.control", "instances.reorder", "mods.manage"]) {
    assert.throws(() => validateManifest({ ...pkg, permissions: [action] }), /instances.read/);
  }
  assert.throws(() => validateManifest({ ...pkg, permissions: ["mods.manage", "instances.read"] }), /content.read/);
  for (const target of ["localMod", "modVersions"]) {
    const contributes = { pages: [target] };
    for (const grant of ["content.read", "instances.read"])
      assert.throws(() => validateManifest({ ...pkg, contributes, permissions: ["ui.scene", grant] }), /content.read/);
    validateManifest({ ...pkg, contributes, permissions: ["ui.scene", "content.read", "instances.read"] });
    assert.throws(() => validateManifest({ ...pkg, permissions: localGrants,
      contributes: { bindings: { logo: { context: target } } } }), /bindings/);
  }
  const denied = preview(["content.read"]), readonly = preview(["instances.read", "content.read"]);
  const blocked = { code: "permission_denied" };
  assert.throws(() => denied.run().ctx.game.state(), blocked);
  assert.throws(() => denied.run().ctx.mods.current(), blocked);
  await assert.rejects(denied.run().ctx.game.worlds(), blocked);
  await assert.rejects(denied.run().ctx.mods.trashPage(), blocked);
  await assert.rejects(readonly.run().ctx.mods.versions("Atlas.jar"), blocked);
  for (const fn of [c => c.instances.move("harbour", null), c => c.game.stop(), c => c.mods.trash("Atlas.jar"),
    c => c.mods.update("Atlas.jar"), c => c.mods.restore("Atlas.jar"), c => c.mods.setPinned("Atlas.jar", true)])
    assert.throws(() => readonly.effect(fn), blocked);
  const p = localPreview();
  assert.throws(() => p.run().ctx.mods.open("Atlas.jar"), { code: "gesture_required" });
  assert.throws(() => p.effect(c => c.native.open("localMod")), { code: "invalid_argument" });
  assert.equal(p.run().ctx.mods.current(), null);
  const local = { page: "localMod", localMod: "Atlas.jar" };
  assert.equal(p.run(local).ctx.mods.current(), local.localMod);
  assert.equal(p.effect(c => c.native.open("localMod"), local).target, "localMod");
  assert.throws(() => p.effect(c => c.native.open("modVersions"), local), { code: "invalid_argument" });
  assert.equal(p.prepare(c => c.mods.openVersions("Atlas.jar")).plan.page, "modVersions");
});

test("world handles stay instance-scoped and one action starts one cancellable launch", async () => {
  const { sim, run, effect, submit, perform, prepare, refuse } = localPreview();
  const state = () => run().ctx.game.state();
  const worlds = await run().ctx.game.worlds();
  assert.equal(worlds.supported, true);
  const { id } = worlds.items[0];
  assert.match(id, /^world-[0-9a-f]{32}$/);
  assert.deepEqual(Object.keys(worlds.items[0]).sort(), ["id", "name"]);
  assert.throws(() => effect(c => c.game.playWorld("Harbour")), { code: "invalid_argument" });
  const play = c => c.game.playWorld(id);
  sim.watch(["instances"]);
  const { request, plan } = prepare(play);
  assert.equal(state(), "idle");
  assert.equal(submit(request, { ...plan, world: "Other" }).error, "expired_request");
  perform(play);
  assert.deepEqual(sim.takeChanges().topics, ["instances"]);
  assert.equal(state(), "starting");
  assert.throws(() => effect(play), { code: "instance_busy" });
  perform(c => c.game.cancelStart());
  assert.equal(state(), "cancelling");
  sim.finishStart(sim.pendingStarts()[0].id, true);
  assert.equal(state(), "idle");
  perform(play);
  sim.finishStart(sim.pendingStarts()[0].id, true);
  assert.equal(state(), "running");
  assert.equal(run().ctx.instances.current().running, true);
  perform(c => c.game.stop());
  assert.equal(state(), "idle");
  sim.apply(effect(c => c.instances.select("garden")));
  perform(c => c.mods.setPinned("Garden-Tools.jar", true));
  assert.throws(() => effect(c => c.mods.trash("Garden-Tools.jar")), { code: "instance_busy" });
  perform(c => c.game.stop());
  assert.equal(refuse(play), "not_found");
  assert.notEqual((await run().ctx.game.worlds()).items[0].id, id);
  perform(c => c.instances.move("vanilla", "harbour"));
  perform(c => c.instances.move("harbour", null));
  assert.deepEqual(run().ctx.instances.list().map(item => item.id), ["vanilla", "garden", "harbour"]);
  assert.equal(run().ctx.instances.current().id, "garden");
  assert.throws(() => effect(c => c.instances.move("garden", "garden")), { code: "invalid_argument" });
});

test("local versions are compatible, pinned updates fail and changing a disabled mod preserves that state", async () => {
  const { run, sim, submit, prepare, perform, refuse } = localPreview();
  const name = "Lantern-Trails.jar.disabled";
  const read = name => run().ctx.mods.detail(name);
  const item = await read(name);
  assert.deepEqual(item.project, { source: "modrinth", id: "trailsDemo", fileId: "trailsDemo-0" });
  assert.equal(item.updateAvailable, true);
  await assert.rejects(read("Lantern-Trails.jar"), { code: "not_found" });
  await assert.rejects(run().ctx.mods.versions("Atlas.jar"), { code: "not_found" });
  const latest = await run().ctx.mods.versions(name, { limit: 1 });
  assert.equal(latest.next, 1);
  assert.equal(latest.items[0].id, "trailsDemo-2");
  assert.deepEqual((await run().ctx.mods.versions(name, { query: "  1.0.0 " })).items.map(f => f.id), ["trailsDemo-0"]);
  assert.equal(refuse(c => c.mods.installVersion(name, "trailsDemo-1")), "incompatible_version");
  assert.equal(refuse(c => c.mods.installVersion(name, item.project.fileId)), "already_installed");
  const update = c => c.mods.update(name);
  const { request, plan } = prepare(update);
  perform(c => c.mods.setPinned(name, true));
  const pinned = await read(name);
  assert.deepEqual([pinned.pinned, pinned.updateAvailable, pinned.updateVersion], [true, false, null]);
  assert.equal(submit(request, plan).error, "mod_pinned");
  assert.equal(refuse(update), "mod_pinned");
  perform(c => c.mods.setPinned(name, false));
  sim.watch(["mods", "tasks"]);
  const job = perform(update);
  assert.equal((await read(name)).version, item.version);
  const result = sim.finishInstall(job.id, true).value;
  assert.equal(result.filename, "trailsDemo-2.jar.disabled");
  assert.equal((await read(result.filename)).enabled, false);
  assert.deepEqual(sim.takeChanges().topics, ["tasks", "mods"]);
  assert.equal(refuse(c => c.mods.update(result.filename)), "no_update");
  const revert = perform(c => c.mods.installVersion(result.filename, item.project.fileId));
  const previous = sim.finishInstall(revert.id, true).value;
  assert.equal((await read(previous.filename)).version, item.version);
  assert.equal((await read(previous.filename)).enabled, false);
});

test("trash is scoped, restorable and never overwrites another copy of the same file", async () => {
  const { run, sim, queue, effect, perform, refuse } = localPreview();
  const bin = options => run().ctx.mods.trashPage(options);
  const disabled = "Lantern-Trails.jar.disabled";
  perform(c => c.mods.trash(disabled));
  assert.equal((await bin({ enabled: false })).items[0].name, disabled);
  assert.equal(run({ page: "localMod", localMod: disabled }).ctx.mods.current(), null);
  sim.apply(effect(c => c.instances.select("vanilla")));
  assert.equal((await bin()).total, 0);
  sim.apply(effect(c => c.instances.select("harbour")));
  perform(c => c.mods.restore(disabled));
  assert.equal((await run().ctx.mods.detail(disabled)).enabled, false);
  const install = () => sim.finishInstall(queue(effect(c => c.install.content(mod))).id, true);
  install();
  const filename = mod.fileId + ".jar";
  perform(c => c.mods.trash(filename));
  install();
  assert.equal(refuse(c => c.mods.restore(filename)), "already_installed");
  perform(c => c.mods.trash(filename));
  const { items } = await bin({ query: mod.fileId });
  assert.equal(items.length, 2);
  assert.equal(new Set(items.map(row => row.name)).size, 2);
  perform(c => c.mods.restore(items[0].name));
  assert.equal((await bin()).total, 1);
});
