// Verify pack workflows with synthetic labels only. No file picker, archive or network access.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateManifest } from "../validate.mjs";

const sdk = ["runtime", "simulator"].map(name =>
  readFileSync(new URL("../" + name + ".js", import.meta.url), "utf8")).join("\n");
const { createLumina, createSimulator } = new Function(sdk + "\nreturn { createLumina, createSimulator };")();
const base = { id: "test.packs", api: 1, version: "1.0.0", author: "SDK", name: "Packs" };
function preview(...permissions) {
  const sim = createSimulator();
  let page = "community", pkg = { ...base, permissions };
  function open(event) { return createLumina(sim.input(pkg, { page, event }), sim.request); }
  function send(fn) {
    const sdk = open({ type: "action", id: "pick", value: null });
    fn(sdk.ctx);
    const out = sdk.finish(sdk.ui.page("Packs", []));
    return sim.apply(out.effect, undefined, out.target);
  }
  return { sim, ctx: () => open().ctx, send,
    owner(id) { pkg = { ...pkg, id }; },
    page(name) { page = name; } };
}

test("pack import grants and page-local drafts are independent of instance and archive access", async () => {
  validateManifest({ ...base, permissions: ["packs.import"] });
  assert.throws(() => validateManifest({ ...base, permissions: ["packs.export"] }), /instances.read/);
  assert.throws(() => preview().ctx().observe("packs"), { code: "permission_denied" });
  const p = preview("packs.import");
  const state = () => p.ctx().packs.preview();
  p.ctx().observe("packs");
  p.sim.watch(["packs"]);
  assert.deepEqual(await state(), { status: "idle", pack: null, code: null });
  assert.throws(() => p.ctx().packs.pick(), { code: "gesture_required" });
  await assert.rejects(p.ctx().packs.entries(), { code: "permission_denied" });
  const choose = () => p.send(c => c.packs.pick()).value.id;
  const first = choose();
  assert.equal(p.ctx().requests.last().operation, "packPick");
  assert.equal((await state()).status, "picking");
  p.sim.finishPack(first, false);
  assert.equal((await state()).status, "cancelled");
  p.sim.finishPack(choose(), true);
  assert.deepEqual(p.sim.takeChanges().topics, ["packs"]);
  const { pack, status } = await state();
  assert.equal(status, "ready");
  assert.match(pack.id, /^pack-[a-f0-9]{32}$/);
  assert.equal(pack.loader, "fabric");
  assert.deepEqual(Object.keys(pack).sort(), ["fileCount", "format", "id", "loader", "loaderVersion", "mcVersion", "name", "overrideCount"]);
  p.sim.finishPack(choose(), true);
  assert.equal(p.send(c => c.packs.import(pack.id)).error, "not_found");
  for (const bad of [{ name: "" }, { pinMods: 1 }, { name: "a\nb" }, { path: "archive.zip" }])
    assert.throws(() => p.send(c => c.packs.import(pack.id, bad)), { code: "invalid_argument" });
  p.page("importModpack");
  assert.equal((await state()).status, "idle");
  p.sim.finishPack(choose(), true);
  p.owner("test.peer");
  assert.equal((await state()).pack, null);
});

test("approved catalog downloads become drafts only with import access and do not select a new instance", async () => {
  const remote = { projectId: "islandDemo", fileId: "islandDemo-2" };
  const download = c => c.install.modpack(remote);
  const original = preview("catalog.read", "content.install");
  assert.equal(original.sim.finishInstall(original.send(download).value.id, true).value.kind, "modpack");
  await assert.rejects(original.ctx().packs.preview(), { code: "permission_denied" });
  const p = preview("packs.import", "catalog.read", "content.install", "tasks.read", "instances.read", "content.read");
  const state = () => p.ctx().packs.preview();
  const first = p.send(download).value.id;
  assert.equal((await state()).status, "downloading");
  p.send(c => c.packs.discard());
  assert.equal(p.ctx().requests.last().operation, "packDiscard");
  assert.equal((await state()).status, "cancelled");
  assert.equal(p.sim.finishInstall(first, true).ok, false);
  const detached = p.send(download).value.id;
  p.page("importModpack");
  assert.equal((await state()).status, "idle");
  assert.equal(p.sim.finishInstall(detached, true).ok, false);
  p.sim.finishInstall(p.send(download).value.id, true);
  const { id } = (await state()).pack;
  const task = p.send(c => c.packs.import(id, { name: "  Islands  " })).value;
  assert.deepEqual(await state(), { status: "importing", pack: null, code: null });
  assert.equal(p.ctx().tasks.get(task.id).status, "running");
  assert.equal(p.ctx().requests.last().operation, "packImport");
  assert.equal(p.sim.finishPack(task.id, true).ok, true);
  assert.equal((await state()).status, "completed");
  const { instances } = p.ctx(), added = instances.list().at(-1);
  assert.equal(added.name, "Islands");
  assert.equal(added.loader, "Fabric");
  assert.equal(instances.current().id, "harbour");
  assert.ok((await instances.at(added.id).mods.list()).every(item => item.pinned));
  p.send(c => c.packs.discard());
  assert.equal((await state()).status, "idle");
  assert.ok(p.ctx().instances.get(added.id));
});

test("export selection keeps one undo across folders, rejects foreign IDs and isolates scoped instances", async () => {
  const p = preview("instances.read", "packs.export", "instances.select");
  const api = () => p.ctx().packs;
  p.ctx().observe("packs");
  await assert.rejects(api().preview(), { code: "permission_denied" });
  const root = await api().entries();
  const mods = root.items.find(row => row.name === "mods");
  assert.ok(mods.checked && !mods.mixed);
  assert.equal(root.name, "");
  assert.deepEqual([root.folder, root.parent, root.canUndo], [null, null, false]);
  const folder = { folder: mods.id, limit: 1 };
  const page = await api().entries(folder);
  const [first] = page.items;
  assert.deepEqual([page.name, page.parent, page.next, page.total], ["mods", null, 1, 8]);
  assert.notEqual(first.id, (await api().entries({ ...folder, offset: page.next })).items[0].id);
  const changed = await api().select(first.id, false);
  assert.ok(changed.items.find(entry => entry.id === mods.id).mixed);
  assert.equal((await api().entries(folder)).items[0].checked, false);
  const other = p.ctx().instances.at("garden").packs;
  const foreign = (await other.entries()).items[0].id;
  await assert.rejects(api().select([mods.id, foreign], false), { code: "not_found" });
  assert.ok((await api().entries()).items.find(row => row.id === mods.id).checked);
  assert.equal((await api().select(mods.id, true, folder)).items[0].checked, true);
  assert.equal((await api().undo(folder)).items[0].checked, false);
  assert.equal((await api().undo(folder)).canUndo, false);
  assert.equal((await api().reset(folder)).items[0].checked, true);
  assert.equal((await api().undo(folder)).items[0].checked, false);
  p.send(c => c.instances.select("garden"));
  await assert.rejects(api().entries(folder), { code: "not_found" });
  assert.equal((await p.ctx().instances.at("harbour").packs.entries(folder)).items[0].checked, false);
  p.page("export");
  await assert.rejects(p.ctx().instances.at("harbour").packs.entries(folder), { code: "not_found" });
  for (const invalid of [{ limit: 129 }, { offset: 65536 }, { folder: "" }, { folder: "mods" }, { path: "x" }])
    await assert.rejects(api().entries(invalid), { code: "invalid_argument" });
  for (const ids of [[], [first.id, first.id], Array(257).fill(first.id), ["../config"]])
    await assert.rejects(api().select(ids, true), { code: "invalid_argument" });
});

test("saving snapshots the checklist and cancellation preserves choices without creating files", async () => {
  const p = preview("instances.read", "packs.export");
  const target = c => c.instances.at("garden").packs;
  const entries = () => target(p.ctx()).entries();
  const save = format => p.send(c => target(c).export(format));
  assert.throws(() => target(p.ctx()).export("files"), { code: "gesture_required" });
  assert.throws(() => save("zip"), { code: "invalid_argument" });
  const selected = (await entries()).items.find(item => item.name === "config");
  await target(p.ctx()).select(selected.id, false);
  const before = await entries();
  const job = save("prism").value;
  assert.equal((await entries()).status, "saving");
  assert.equal(save("prism").error, "instance_busy");
  assert.equal(p.send(c => target(c).cancelExport()).ok, true);
  assert.equal(p.ctx().requests.last().operation, "packCancelExport");
  assert.equal((await entries()).status, "cancelled");
  assert.deepEqual((await entries()).items, before.items);
  assert.equal(p.sim.finishPack(job.id, true).ok, false);
  const next = save("files").value;
  assert.equal(p.ctx().requests.last().operation, "packExport");
  await target(p.ctx()).reset();
  p.sim.finishPack(next.id, true);
  const complete = await entries();
  assert.equal(complete.status, "completed");
  assert.deepEqual(Object.keys(complete.report).sort(), ["bundledMods", "files", "references", "skipped"]);
  assert.equal(complete.report.files, 2);
  assert.equal(p.ctx().instances.current().id, "harbour");
  assert.equal((await p.ctx().packs.entries()).status, "idle");
  p.sim.finishPack(save("curseforge").value.id, true);
  assert.equal((await entries()).code, "source_unavailable");
});
