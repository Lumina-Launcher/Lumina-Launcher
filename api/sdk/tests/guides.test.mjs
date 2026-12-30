import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, realpathSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { titles, chapter, permissions } from "../../guides.mjs";
import { PERMISSIONS, validateManifest, validatePackage } from "../validate.mjs";
import { examples, exampleFiles } from "../examples.mjs";
import { validateMotion } from "../motion.mjs";
import { sampleBundle } from "./sample.mjs";
import { components, starter } from "../../tools/glass/project.mjs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const runtime = ["scene", "designs", "social", "runtime", "simulator"].map(f => read("../" + f + ".js")).join("\n");
const { createLumina, createSimulator } = new Function(runtime + "\nreturn {createLumina,createSimulator}")();
const manifest = id => JSON.parse(read("../../examples/" + id + "/lumina.json"));

function samples(name, index) {
  const snippets = new Map();
  const t = (...v) => {
    assert.equal(v.length, 3, name);
    assert.ok(v.every(s => typeof s === "string" && s.length), name);
    return v[index];
  };
  const page = chapter(name, {
    t, p: t, note: t, h: (_, title) => title, title: key => t(...titles[key]),
    code: (file, source) => { snippets.set(file, source); return file; },
    links: () => "", table: (labels, rows) => [labels, ...rows].flat().join(" "), repo: ""
  });
  assert.ok(page.length > 100);
  return snippets;
}

async function run(name, code, event, settings = {}) {
  const sim = createSimulator();
  const template = name === "third-party" ? { ...manifest("hello"), permissions: ["instances.read", "ui.webview2"] } : manifest(name);
  const input = sim.input(settings.template ?? template, { event, ...settings });
  const sdk = createLumina(input, sim.request);
  const main = new Function("ui", "html", "scene", "lumina", '"use strict";\n' + code + "\nreturn main;");
  return sdk.run(main(sdk.ui, sdk.html, sdk.scene, sdk.lumina));
}
const click = id => ({ type: "action", id, value: null });

test("Glass Studio exports a working Slint action, with the lens and hit area kept in view", async () => {
  const art = sampleBundle("studio-native").assets;
  const png = key => new Blob([Buffer.from(art[key], "base64")]);
  for (const style of [
    { kind: "button", x: 660, y: 565, w: 185, h: 68, radius: 28, light: true, mode: "water" },
    { kind: "dock", x: 222, y: 551, w: 637, h: 96, radius: 39, light: false, mode: "water" }
  ]) {
    const layers = components(style, style.kind, "studio-native", key => key === "play" ? "Play" : "Pine Ridge");
    const pkg = await starter({
      artwork: { background: png("frostmere"), glass: png(style.kind === "button" ? "button" : "glass") },
      style, layers, name: 'My "local" view', id: "local.glass-one", width: 1080, height: 680, custom: true
    });
    assert.equal(pkg.license, undefined);
    assert.ok(!pkg.main.includes(pkg.name));
    assert.deepEqual(pkg.permissions, ["ui.scene", "instances.read", "game.launch"]);
    const app = new Function("ui", "scene", '"use strict";\n' + pkg.main + "\nreturn main;");
    for (const [locale, label, width, height] of [
      ["zh-CN", "启动游戏", 1080, 642], ["zh-TW", "啟動遊戲", 820, 442], ["en", "Play", 900, 522]
    ]) {
      const sim = createSimulator();
      const input = sim.input(pkg, { locale, width, height, event: { type: "open" } });
      async function draw() {
        const sdk = createLumina(structuredClone(input), sim.request);
        const result = await sdk.run(app(sdk.ui, sdk.scene));
        input.state = result.state;
        return result;
      }
      const first = await draw();
      assert.equal(first.effect, null);
      const stage = first.view.scene;
      const [background, glass] = stage.layers;
      const button = stage.layers.find(l => l.id === "glass.action");
      assert.equal(button.text, label);
      assert.deepEqual([glass.x - background.x, glass.y - background.y], [style.x, style.y]);
      for (const item of [glass, button]) {
        assert.ok(item.x >= 0 && item.x + item.width <= stage.width);
        assert.ok(item.y >= 0 && item.y + item.height <= stage.height);
      }
      input.event = click("glass.action");
      assert.deepEqual((await draw()).effect, { type: "launch" });
      input.instances.find(i => i.id === input.current).running = true;
      assert.equal((await draw()).effect, null);
      input.current = "";
      input.instances = [];
      assert.equal((await draw()).effect, null);
      assert.deepEqual((await draw()).effect, { type: "navigate", target: "create" });
    }
  }
});

test("the starter converts locations in the native scene without executing commands", async () => {
  const template = sampleBundle("hello");
  assert.deepEqual(template.permissions, ["ui.scene"]);
  const submit = async (coords, id = "coords", state = {}, options = {}) => {
    const { view, effect } = await run("hello", template.main, click(id),
      { template, form: { coords }, state, ...options });
    assert.equal(effect, null);
    return view.scene.layers;
  };
  const values = layers => layers.filter(cell => cell.kind === "text" && /^-?[\d.]+$/.test(cell.text)).map(c => c.text);
  const islands = layers => layers.filter(c => c.kind === "image" && c.text !== "night").map(c => c.text);
  const down = await submit("XYZ: −9 / 64 / 80");
  assert.deepEqual(islands(down), ["grove", "basalt"]);
  assert.deepEqual(values(down), ["-1.125", "10"]);
  assert.ok(down.some(cell => /X\s+-2\s+Z\s+10/.test(cell.text)));
  const reverse = await submit("-9 80", "reverse", {}, { reducedMotion: true, width: 400, height: 620 });
  assert.deepEqual(islands(reverse), ["basalt", "grove"]);
  assert.deepEqual(values(reverse), ["-72", "640"]);
  assert.ok(reverse.every(cell => !cell.frames.length));
  assert.deepEqual(values(await submit("-.000001 99999999.123451")), ["-0.000000125", "12499999.890431375"]);

  const location = "/execute in minecraft:the_nether run tp @s -9.5 64 80 1.2 3.4";
  const up = await submit(location, "convert");
  assert.deepEqual(values(up), ["-76", "640"]);
  assert.equal(up.find(cell => cell.id === "coords").value, "-9.5 64 80");
  const bad = await submit(location + " extra", "convert", { reverse: true });
  assert.deepEqual(values(bad), []);
  assert.ok(bad.some(cell => cell.id === "sample"));
});

test("the permission guide and template notices are complete", () => {
  assert.deepEqual(new Set(Object.keys(permissions)), new Set(PERMISSIONS));
  for (const words of [...Object.values(titles), ...Object.values(permissions)]) {
    assert.equal(words.length, 3);
    assert.ok(words.every(s => s.length > 0));
  }
  const notice = read("../../examples/LICENSE").trim();
  for (const id of Object.keys(examples)) {
    if (!exampleFiles(id).includes("main.js")) assert.equal(manifest(id).license, "MIT");
    else assert.ok(read("../../examples/" + id + "/main.js").includes(notice), id);
  }
});

for (const [i, locale] of ["zh-CN", "zh-TW", "en"].entries()) {
  test(locale + " · portal guide snippets run as a two-file form", async () => {
    const opts = { locale };
    const start = samples("start", i);
    const code = start.get("my-form/main.js");
    const template = validateManifest(JSON.parse(start.get("my-form/lumina.json")));
    assert.deepEqual(template.permissions, []);
    const portal = await run("hello", code, click("coords"), { ...opts, template, form: { coords: "-9 80" } });
    assert.deepEqual(portal.state.block, [-2, 10]);
    assert.equal(portal.view.rows[1][0].value, "-2  /  10");
    const stale = await run("hello", code, click("convert"), { ...opts, template, state: portal.state, form: { coords: "-9" } });
    assert.equal(stale.state.block, null);
    assert.equal(stale.view.rows[1][0].tone, "warning");
  });

  test(locale + " · entry and mounted library both show the selected tool on first dispatch", async () => {
    const layout = samples("layout", i);
    const library = samples("library", i);
    const code = layout.get("main.js · entries");
    const template = validateManifest({ ...manifest("hello"), ...JSON.parse(layout.get("lumina.json · entries")) });
    const opts = { locale, template };
    const first = await run("hello", code, click("show"), opts);
    assert.deepEqual(first.effect, { type: "entry", id: "packs", extension: template.id });
    const event = { type: "entry", id: "packs" };
    const direct = await run("hello", code, event, opts);
    assert.equal(direct.state.tab, "packs");
    assert.equal(direct.view.title, template.contributes.entries[0].title[locale]);
    assert.match(direct.view.rows[0][0].label, /^\d+\+?$/);
    assert.equal(direct.effect, null);
    for (const active of library.get("main.js · active").split("\n")) {
      const mounted = library.get("lib/tools.js") + code.slice(code.indexOf("\n"))
        .replace('ctx.state.tab !== "packs"', "!" + active);
      const loaded = await run("hello", mounted, event, opts);
      assert.deepEqual(loaded.view, direct.view);
      assert.equal(loaded.effect, null);
    }
  });

  test(locale + " · switch accounts, submit profile edits and extract detail sections", async () => {
    const source = samples("profiles", i);
    const open = { type: "open" };
    function page(id) {
      const sim = createSimulator();
      const main = source.get("main.js · " + id);
      const pkg = validatePackage({ ...manifest("hello"), ...JSON.parse(source.get("lumina.json · " + id)), main });
      const build = new Function("ui", "scene", '"use strict";\n' + main + "\nreturn main");
      let state = {};
      async function draw(event = open, form = {}) {
        const input = sim.input(pkg, { locale, page: pkg.contributes.pages[0], state, event, form });
        const env = createLumina(input, sim.request);
        const result = await env.run(build(env.ui, env.scene));
        state = result.state;
        return result;
      }
      return { draw, sim };
    }
    const layer = (result, id) => result.view.scene.layers.find(row => row.id === id);
    const accounts = page("accounts");
    const list = await accounts.draw();
    assert.equal(layer(list, "use.0").enabled, false);
    assert.deepEqual(list.view.scene.layers.filter(row => row.kind === "accountSlot").map(row => row.text),
      list.state.visible);
    const switcher = await accounts.draw(click("use.1"));
    assert.equal(switcher.effect.request.id, list.state.visible[1]);
    assert.equal(accounts.sim.apply(switcher.effect).ok, true);
    assert.equal(accounts.sim.lastResult().operation, "selectAccount");
    const changed = await accounts.draw({ type: "change", topics: ["accounts"] });
    assert.equal(layer(changed, "use.1").enabled, false);
    assert.equal(layer(changed, "use.0").enabled, true);
    assert.equal(accounts.sim.apply((await accounts.draw(click("use.2"))).effect).value.native, "accounts");
    assert.equal(accounts.sim.apply((await accounts.draw(click("wear.0"))).effect).value.native, "wardrobe");

    const { draw, sim } = page("profile");
    const first = await draw();
    const edit = await draw(click("favorite"));
    assert.deepEqual(edit.effect.request.patch, { favorite: !first.state.favorite });
    // The target changed after rendering. The launcher rejects stale data, leaving the setting intact.
    assert.equal(sim.apply(edit.effect, { previous: "stale" }).error, "expired_request");
    const failed = await draw({ type: "change", topics: ["requests"] });
    assert.equal(failed.effect, null);
    assert.equal(failed.state.favorite, first.state.favorite);
    assert.equal(failed.state.message, "expired_request");
    const retry = await draw(click("favorite"));
    assert.equal(sim.apply(retry.effect).ok, true);
    const saved = await draw({ type: "change", topics: ["instances", "requests"] });
    assert.equal(saved.state.favorite, !first.state.favorite);
    assert.equal(saved.state.message, ["已受理", "已受理", "Accepted"][i]);
    const icon = saved.view.scene.layers.find(row => row.id?.startsWith("icon.") && row.enabled);
    const pick = await draw(click(icon.id));
    assert.deepEqual(pick.effect.request.patch, { icon: saved.state.icons[Number(icon.id.slice(5))] });
    const copy = await draw(click("duplicate"), { [saved.state.field]: "Harbour 2" });
    assert.deepEqual(copy.effect.request, { kind: "duplicate", name: "Harbour 2" });
    assert.equal(sim.apply(copy.effect).ok, true);
    assert.equal(sim.lastResult().operation, "duplicate");

    const splitCode = samples("details", i).get("main.js · splitBody");
    const split = new Function('"use strict";\n' + splitCode + "\nreturn splitBody")();
    const info = { title: "Guide", body: "⚓🌍\nA\nOne\nB\nTwo", blocks: [
      { kind: "heading", start: 4, end: 5, level: 1 },
      { kind: "paragraph", start: 6, end: 9 },
      { kind: "heading", start: 10, end: 11, level: 2 }
    ] };
    assert.deepEqual(split(info), [{ title: "Guide", text: "⚓🌍\n" }, { title: "A", text: "One" }, { title: "B", text: "Two" }]);
    assert.deepEqual(split({ ...info, blocks: [] }), [{ title: "Guide", text: info.body }]);
  });

  test(locale + " · play, cancel and reorder, then pin, restore and switch a disabled mod", async () => {
    const source = samples("local", i);
    const sim = createSimulator();
    const open = { type: "open" };
    const disabled = "Lantern-Trails.jar.disabled";
    function page(id, options = {}) {
      const main = source.get("main.js · " + id);
      const pkg = validatePackage({ ...manifest("hello"), ...(["local", "identify"].includes(id)
        ? JSON.parse(source.get("lumina.json · " + id))
        : { permissions: JSON.parse(source.get("permissions · " + id)) }), main });
      const build = new Function("ui", "scene", '"use strict";\n' + main + "\nreturn main");
      let state = {};
      return async (event = open) => {
        const env = createLumina(sim.input(pkg, { locale, state, event, ...options }), sim.request);
        const out = await env.run(build(env.ui, env.scene));
        state = out.state;
        return out;
      };
    }
    function execute(out, kind) {
      assert.equal(out.effect.request.kind, kind);
      const plan = sim.preflight(out.effect);
      assert.equal(plan.ok, true, plan.error);
      const result = sim.apply(out.effect);
      assert.equal(result.ok, true, result.error);
      return plan.value;
    }
    const match = page("identify", { page: "localMod", localMod: "Atlas.jar" });
    assert.ok((await match()).view.scene.layers.some(row => row.id === "match.modrinth"));
    const identification = await match(click("match.modrinth"));
    assert.equal(identification.effect.request.name, "Atlas.jar");
    assert.equal(sim.apply(identification.effect).ok, true);
    const matched = await match({ type: "change", topics: ["mods", "requests"] });
    assert.equal(matched.effect, null);
    assert.ok(matched.view.scene.layers.some(row => row.text.includes("mapDemo")));
    assert.ok(!matched.view.scene.layers.some(row => row.id === "match.modrinth"));
    const unmatched = page("identify", { page: "localMod", localMod: "Winds.jar" });
    await unmatched();
    assert.equal(sim.apply((await unmatched(click("match.modrinth"))).effect).error, "not_found");
    assert.ok((await unmatched({ type: "change", topics: ["requests"] })).view.scene.layers.some(row => row.text === "not_found"));
    const game = page("worlds");
    const worlds = await game();
    assert.equal(execute(await game(click("world.0")), "playWorld").worldId, worlds.state.worlds[0]);
    assert.equal(sim.pendingStarts()[0].state, "starting");
    execute(await game(click("cancel")), "cancelStart");
    assert.equal(sim.pendingStarts()[0].state, "cancelling");
    assert.equal(sim.finishStart("harbour", false).ok, true);
    execute(await game(click("world.0")), "playWorld");
    assert.equal(sim.finishStart("harbour", true).ok, true);
    execute(await game(click("stop")), "stop");
    const order = page("order");
    const list = await order();
    const preview = await order({ type: "collection", id: "rail", item: "r2", change: "reorder",
      selected: [], order: ["r0", "r2", "r1"] });
    assert.equal(preview.effect, null);
    const moved = execute(await order(click("apply")), "move");
    assert.equal(moved.instanceId, "vanilla");
    assert.equal(moved.before, "garden");
    const reordered = await order({ type: "change", topics: ["instances"] });
    assert.equal(reordered.view.scene.layers[0].collection.items[1].label, list.view.scene.layers[0].collection.items[2].label);
    const local = page("local", { page: "localMod", localMod: disabled });
    await local();
    assert.equal(execute(await local(click("pin")), "pin").pinned, true);
    const pinned = await local({ type: "change", topics: ["mods"] });
    assert.equal(pinned.view.scene.layers.find(l => l.id === "choose").enabled, false);
    assert.equal(execute(await local(click("pin")), "pin").pinned, false);
    await local({ type: "change", topics: ["mods"] });
    const bin = execute(await local(click("trash")), "trash");
    const trash = page("trash");
    const trashed = await trash();
    const n = trashed.state.names.indexOf(bin.binName);
    assert.ok(n >= 0);
    assert.equal(execute(await trash(click("restore." + n)), "restore").previous, bin.binName);
    const picker = page("local", { page: "modVersions", localMod: disabled });
    const history = await picker();
    const pick = history.state.files.findIndex(file => file.id === "trailsDemo-2");
    assert.ok(pick >= 0);
    const mod = execute(await picker(click("file." + pick)), "install");
    assert.ok(mod.filename.endsWith(".jar.disabled"));
    assert.equal(sim.finishInstall(sim.pendingInstalls()[0].id, true).ok, true);
  });

  test(locale + " · download recipes select verified versions and submit one install on click", async () => {
    const recipes = samples("downloads", i);
    const detail = samples("details", i);
    const open = { type: "open" };
    const project = (id, overrides = {}) => {
      const sim = createSimulator();
      const source = id === "detail" ? detail : recipes;
      const main = source.get("main.js · " + id);
      const pkg = validatePackage({ ...manifest("hello"),
        ...(id === "detail" ? JSON.parse(source.get("lumina.json · detail"))
          : { permissions: JSON.parse(source.get("permissions · " + id)) }), main });
      let state = {};
      const build = new Function("ui", "scene", '"use strict";\n' + main + "\nreturn main");
      async function show(event = open, form = {}) {
        const env = createLumina(sim.input(pkg, { locale, state, form, event, ...overrides }), sim.request);
        const out = await env.run(build(env.ui, env.scene));
        state = out.state;
        return out;
      }
      function execute(out, kind) {
        assert.equal(out.effect?.type, "install");
        assert.equal(out.effect.request.kind, kind);
        const plan = sim.preflight(out.effect);
        assert.equal(plan.ok, true, plan.error);
        assert.equal(sim.pendingInstalls().length, 0);
        const task = sim.apply(out.effect);
        assert.equal(task.ok, true, task.error);
        assert.equal(sim.pendingInstalls()[0]?.id, task.value.id);
        assert.equal(sim.finishInstall(task.value.id, true).ok, true);
        return plan.value;
      }
      return { show, execute };
    };
    const create = project("create");
    const versions = await create.show(click("find"), { name: "Bay", query: "1.21.1" });
    assert.equal(versions.effect, null);
    const game = await create.show(click("mc.0"), { name: "Bay" });
    assert.equal(create.execute(game, "create").mcVersion, "1.21.1");
    const loader = project("loader");
    const fabric = await loader.show();
    assert.equal(fabric.effect, null);
    const pick = fabric.state.page.items.findIndex(item => item.version === "0.16.11");
    assert.notEqual(pick, -1);
    assert.equal(loader.execute(await loader.show(click("choose." + pick)), "loader").instanceId, "harbour");
    for (const type of ["mod", "shader", "resourcepack", "modpack"]) {
      const files = project("files");
      const search = await files.show(click(type));
      assert.equal(search.effect, null);
      const versions = await files.show(click("project.0"));
      assert.equal(versions.effect, null);
      assert.equal(versions.state.project.type, type);
      const proposal = await files.show(click("install.0"));
      const plan = files.execute(proposal, type === "modpack" ? "modpack" : "content");
      assert.equal(plan.fileId, versions.state.files[0].fileId);
      assert.equal(plan.type, type);
    }
    const page = project("detail", { page: "contentDetail", canGoBack: true });
    const about = await page.show();
    const layer = (out, id) => out.view.scene.layers.find(l => l.id === id);
    assert.equal(about.effect, null);
    assert.ok(about.view.scene.layers.some(l => l.kind === "art"));
    assert.equal(layer(about, "body").kind, "document");
    assert.equal(layer(about, "add").enabled, false);
    assert.equal((await page.show(click("add"))).effect, null);
    const notes = await page.show(click("notes"));
    assert.notEqual(layer(notes, "body").text, layer(about, "body").text);
    assert.equal((await page.show(click("wiki"))).effect.target, "wiki");
    const packs = project("detail", { page: "contentDetail", project: { source: "modrinth", id: "paintDemo", type: "resourcepack" } });
    assert.equal(layer(await packs.show(), "add").enabled, true);
    const content = packs.execute(await packs.show(click("add")), "content");
    assert.equal(content.fileId, "paintDemo-2");
    assert.equal(layer(await packs.show({ type: "context" }), "add").enabled, false);
    assert.deepEqual((await page.show(click("back"))).effect, { type: "back" });
    const fallback = await project("detail").show(click("browse"));
    assert.equal(fallback.effect.type, "navigate");
  });

  test(locale + " · themes, independent shortcuts and scene snippets follow API 1", async () => {
    const theme = samples("theme", i);
    const minimal = validatePackage(JSON.parse(theme.get("lumina.json · theme")));
    assert.deepEqual(minimal.permissions, ["appearance"]);
    const shortcuts = validatePackage(JSON.parse(theme.get("lumina.json · shortcuts")));
    assert.deepEqual(shortcuts.permissions, []);
    assert.equal(shortcuts.contributes.bindings.account.context, "wardrobe");
    assert.equal("main" in shortcuts, false);
    const pkg = sampleBundle("seaglass");
    validatePackage({ ...pkg, appearance: {
      ...pkg.appearance, ...JSON.parse(theme.get("appearance · pages")),
      ...JSON.parse(theme.get("appearance · instanceRail"))
    } });
    const ripples = readFileSync(new URL("../../art/ripples.png", import.meta.url));
    const motion = samples("motion", i);
    const grids = JSON.parse(motion.get("appearance.motion · sprites"));
    assert.deepEqual([ripples.readUInt32BE(16), ripples.readUInt32BE(20)], [384, 96]);
    assert.deepEqual(grids.layers[0].sheet, [2, 2]);
    validatePackage({ ...pkg, assets: { ripples: ripples.toString("base64") }, appearance: {
      ...pkg.appearance, instanceRail: JSON.parse(theme.get("appearance.instanceRail")), motion: grids
    } });
    validateMotion(JSON.parse(motion.get("appearance.motion · mesh")));
    if (i === 0) {
      const built = execFileSync(process.execPath, ["--input-type=module", "-"], {
        input: motion.get("build-motion.mjs"), cwd: new URL("../../../", import.meta.url),
        encoding: "utf8", stdio: ["pipe", "pipe", "pipe"]
      });
      validateMotion(JSON.parse(built));
    }
    const layout = samples("layout", i);
    const project = manifest("studio-native");
    const layoutOnly = validatePackage(JSON.parse(layout.get("lumina.json · nativeLayout")));
    assert.deepEqual(layoutOnly.permissions, []);
    assert.deepEqual(layoutOnly.contributes.layout.rows["home.tools"], ["home.mods", "*", "page:settings"]);
    const tools = { ...manifest("hello"), ...JSON.parse(layout.get("lumina.json · instanceEntry")),
      main: layout.get("main.js · instanceEntry") };
    const menu = validatePackage({ ...tools, contributes: { ...tools.contributes, tab: false } });
    const entry = instanceId => run("hello", menu.main, { type: "entry", id: "version", instanceId },
      { locale, template: menu });
    const row = await entry("garden");
    assert.equal(row.state.target, "garden");
    assert.equal(row.effect, null);
    assert.ok(JSON.stringify(row.view).includes("1.20.1"));
    assert.equal((await entry("stale")).state.target, null);
    const full = validateManifest({ ...project, ...JSON.parse(layout.get("lumina.json · window")) });
    const nav = await run("studio-native", layout.get("main.js · window"), click("nav.settings"), {
      locale, template: full, width: 820, height: 480
    });
    assert.deepEqual(nav.view.scene.frame.map(c => c.role), ["move", "minimize", "close"]);
    assert.equal(nav.view.scene.wallpaper, true);
    assert.deepEqual(nav.effect, { type: "tab", id: "settings" });
    const withRail = { ...project, permissions: JSON.parse(layout.get("permissions · rail")) };
    const open = { type: "open" };
    const railway = await run("studio-native", layout.get("main.js · rail"), open, { locale, template: withRail });
    assert.deepEqual(railway.view.scene.layers.slice(1).map(layer => layer.part), ["rail", "camera"]);
    const panels = await run("studio-native", layout.get("main.js · popover"), open, { locale, template: project });
    const entries = panels.view.scene.layers.filter(l => l.kind === "popover");
    assert.deepEqual(entries.map(l => l.popover.placement), ["auto", "right", "inline"]);
    assert.deepEqual(entries.map(l => l.popover.trigger), ["hover", "hover", "click"]);
    assert.equal(panels.effect, null);
    for (const [id, target] of [["jobs", "tasks"], ["user", "accounts"], ["prefs", "settings"]]) {
      const action = await run("studio-native", layout.get("main.js · popover"), click(id), { locale, template: project });
      assert.deepEqual(action.effect, { type: "navigate", target });
    }
    const wardrobe = validateManifest({ ...project, ...JSON.parse(layout.get("lumina.json · wardrobe")) });
    assert.deepEqual(wardrobe.permissions, ["ui.scene"]);
    assert.deepEqual(wardrobe.contributes.pages, ["wardrobe"]);
    assert.equal(wardrobe.contributes.bindings.account.context, "wardrobe");
    assert.equal(wardrobe.appearance, undefined);
    const template = validateManifest({ ...project, ...JSON.parse(layout.get("lumina.json · pages")) });
    const route = page => run("studio-native", layout.get("main.js · pages"), click("switch"),
      { template, locale, page });
    assert.equal((await route("mods")).effect.target, "modSearch");
    assert.equal((await route("modSearch")).effect.target, "mods");
    assert.equal((await route("community")).effect.target, "modSearch");
    const permissions = JSON.parse(layout.get("permissions · backdrop"));
    const current = await run("studio-native", layout.get("main.js · backdrop"), click("settings"), {
      locale, template: { ...project, permissions, assets: sampleBundle("studio-native").assets }
    });
    assert.equal(current.effect.target, "settings");
    assert.deepEqual(current.view.scene.layers.map(l => l.kind), ["image", "box", "account", "instanceIcon", "button"]);
    assert.equal(current.view.scene.layers[1].backdrop.kind, "liquid");
    const partTemplate = validateManifest({ ...project, permissions: JSON.parse(layout.get("permissions · parts")) });
    const panel = (event, opts) => run("studio-native", layout.get("main.js · parts"), event,
      { locale, template: partTemplate, ...opts });
    const opened = await panel(click("panel"), { width: 820, height: 442 });
    assert.deepEqual(opened.view.scene.layers.map(l => l.kind), ["button", "box", "account", "part"]);
    assert.equal(opened.view.scene.layers[2].content, "icon");
    assert.equal(opened.view.scene.layers[3].part, "statusBar");
    assert.equal(opened.effect, null);
    assert.equal((await panel(click("panel"), { state: opened.state })).view.scene.layers.length, 1);
    const custom = "function main(ctx) {\n" + layout.get("scene.part · custom") + "\nreturn ui.scene(badge);\n}";
    const badge = await run("studio-native", custom, { type: "open" }, { locale, template: partTemplate });
    assert.equal(badge.view.scene.layers.at(-1).content, "custom");
    const dragged = await run("studio-native", layout.get("main.js · zone"), {
      type: "gesture", trigger: "drag", id: "split", x: 0.81, y: 0.5, dx: 0.31, dy: 0, key: ""
    }, { locale, template });
    assert.equal(dragged.state.split, 0.81);
    assert.equal(dragged.effect, null);
    const sort = (event, state) => run("studio-native", layout.get("main.js · collection"),
      event, { locale, template: { ...project, permissions: ["ui.scene"] }, state });
    const reorder = await sort({ type: "collection", id: "worlds", item: "snow",
      change: "reorder", selected: ["ice"], order: ["snow", "ice"] },
      { cold: true, selected: ["oak", "ice"] });
    assert.deepEqual(reorder.state.ids, ["oak", "snow", "sand", "ice"]);
    assert.deepEqual(reorder.view.scene.layers[1].collection.selected, ["ice"]);
    const all = await sort(click("filter"), reorder.state);
    assert.deepEqual(all.view.scene.layers[1].collection.selected, ["oak", "ice"]);
    assert.equal(all.effect, null);
  });

  test(locale + " · guide snippets run as written with the stated templates", async () => {
    const opts = { locale };
    const event = samples("lifecycle", i);
    const settings = await run("hello", event.get("main.js"), click("prefs"), opts);
    assert.equal(settings.effect.target, "settings");
    const layout = samples("layout", i);
    const scene = await run("studio-native", layout.get("main.js · ui.scene"), click("settings"), opts);
    assert.equal(scene.effect.target, "settings");
    assert.equal(scene.view.scene.layers.length, 3);
    const images = sampleBundle("studio-native").assets;
    const glass = await run("studio-native", layout.get("main.js · glass"), click("settings"), {
      ...opts, template: { ...manifest("studio-native"), permissions:["ui.scene"], assets:{lake:images.frostmere,glass:images.button} }
    });
    assert.equal(glass.effect.target, "settings");
    assert.deepEqual(glass.view.scene.layers.map(l => l.kind), ["image","image","button"]);
    const controls = layout.get("main.js · controls");
    const applied = await run("studio-native", controls, click("save"), { ...opts, form: { name: " Lake " } });
    assert.equal(applied.state.name, "Lake");
    const adjusted = await run("studio-native", controls, { ...click("level"), value: 0.25 }, opts);
    assert.equal(adjusted.state.level, 0.25);
    const hidden = await run("studio-native", controls, { ...click("visible"), value: false }, opts);
    assert.equal(hidden.view.scene.layers.length, 4);
    const fallback = await run("studio-native", layout.get("main.js · assets"), { type: "open" }, opts);
    assert.equal(fallback.view.scene.layers[0].kind, "path");
    const screen = await run("third-party", samples("webview2", i).get("main.js · ui.webview2"), click("next"), opts);
    assert.ok(screen.view.screen.actions.includes("back"));
    const library = samples("library", i);
    const project = library.get("lib/bounce.js") + "\n;\n" + library.get("main.js");
    const bounce = await run("studio-native", project, click("replay"), opts);
    assert.equal(bounce.view.scene.layers[0].frames.length, 31);
    assert.equal(bounce.view.scene.play, "take1");
    const still = await run("studio-native", project, { type: "open" }, { ...opts, reducedMotion: true });
    assert.equal(still.view.scene.layers[0].frames.length, 0);
    const connect = samples("connect", i);
    const server = validateManifest(JSON.parse(connect.get("lumina.json · server")));
    assert.deepEqual(server.permissions, manifest("server").permissions);
    assert.equal(JSON.parse(connect.get("GET /news")).events.length, 1);
    for (const id of ["permissions", "install", "budgets", "errors"]) samples(id, i);
  });
}

test("the kit tutorial packs the generated library and optional kit together", async t => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "lumina-kits-tutorial-")));
  t.after(() => {
    assert.equal(dirname(root), realpathSync(tmpdir()));
    rmSync(root, { recursive: true, force: true });
  });
  const cli = (...args) => execFileSync(process.execPath, [join(import.meta.dirname, "../cli.mjs"), ...args], {
    cwd: root, encoding: "utf8", windowsHide: true, timeout: 15000
  });
  cli("new", "my-canvas", "studio-native");
  cli("add", "my-canvas", "color");
  cli("lib", "my-canvas", "greeting");
  writeFileSync(join(root, "my-canvas/main.js"), samples("library", 0).get("main.js · kits"));
  cli("check", "my-canvas");
  cli("pack", "my-canvas", "test.lumina.json");
  const pkg = JSON.parse(readFileSync(join(root, "test.lumina.json"), "utf8"));
  for (const locale of ["zh-CN", "zh-TW", "en"]) {
    const output = await run("studio-native", pkg.main, { type: "open" }, { locale, template: pkg });
    const layers = output.view.scene.layers;
    assert.equal(layers.length, 2);
    assert.equal(layers[1].text, (locale === "en" ? "Hello" : "你好") + " Stevie");
  }
  for (const name of ["widget", "timeline"]) cli("add", "my-canvas", name);
  writeFileSync(join(root, "my-canvas/main.js"), samples("library", 0).get("main.js · widget + timeline"));
  cli("pack", "my-canvas", "tabs.lumina.json");
  const tabs = JSON.parse(readFileSync(join(root, "tabs.lumina.json"), "utf8"));
  for (const locale of ["zh-CN", "zh-TW", "en"]) {
    const options = { locale, template: tabs };
    const initial = await run("studio-native", tabs.main, { type: "open" }, options);
    assert.deepEqual(initial.view.scene.layers.map(layer => layer.frames[0].at), [0, 70, 140]);
    const clicked = await run("studio-native", tabs.main, click("B"), { ...options, reducedMotion: true });
    assert.equal(clicked.view.scene.layers[1].text, "[B]");
    assert.notEqual(clicked.view.scene.play, initial.view.scene.play);
    assert.ok(clicked.view.scene.layers.every(l => l.frames.length === 1 && l.frames[0].at === 0));
  }
});

for (const [i, locale] of ["zh-CN", "zh-TW", "en"].entries()) {
  function example(chapterName, id) {
    const sim = createSimulator();
    const code = samples(chapterName, i);
    const main = code.get("main.js · " + id);
    const permissions = JSON.parse(code.get("permissions · " + id));
    const pkg = validatePackage({ ...manifest("hello"), main, permissions });
    const build = new Function("ui", "scene", '"use strict";\n' + main + "\nreturn main");
    let state = {};
    async function show(event = { type: "open" }, changeInput) {
      const input = sim.input(pkg, { locale, event, state });
      changeInput?.(input);
      const host = createLumina(input, sim.request);
      const result = await host.run(build(host.ui, host.scene));
      state = result.state;
      return result;
    }
    const apply = result => {
      const action = sim.apply(result.effect, undefined, result.target);
      assert.equal(action.ok, true, action.error);
      return action.value;
    };
    return { sim, show, apply, snapshot: () => sim.input(pkg, { locale }) };
  }

  test(locale + " · edit preferences inside a scroll region and save from the fixed footer", async () => {
    const page = example("layout", "scroll");
    const layer = (output, id) => output.view.scene.layers.find(item => item.id === id);
    const first = await page.show();
    const region = layer(first, "prefs");
    assert.equal(region.scroll.notify, false);
    assert.ok(region.scroll.contentHeight > region.height);
    assert.equal(layer(first, "fullscreen").owner, "prefs");
    assert.equal(layer(first, "save").owner, undefined);
    assert.equal(layer(first, "save").enabled, false);
    const value = !page.snapshot().settings.fullscreen;
    const draft = await page.show({ ...click("fullscreen"), value });
    assert.equal(draft.effect, null);
    assert.equal(layer(draft, "fullscreen").checked, value);
    assert.equal(layer(draft, "save").enabled, true);
    page.apply(await page.show(click("save")));
    assert.equal(page.snapshot().settings.fullscreen, value);
    const saved = await page.show({ type: "change", topics: ["settings"] });
    assert.equal(layer(saved, "save").enabled, false);

    const listener = samples("layout", i).get("main.js · scrollListener");
    const main = listener + '\nfunction main() { return ui.scene([scene.scroll("results", 20, 20, 280, 200, '
      + '{ contentHeight: 700, notify: true, layers: [scene.text("End", 0, 650, 120, 44)] })]) }';
    const end = await run("hello", main, { type: "scroll", id: "results", x: 0, y: 484, maxX: 0, maxY: 500 },
      { locale, template: { ...manifest("hello"), permissions: ["ui.scene"] } });
    assert.equal(end.state.nearEnd, true);
    assert.equal(end.effect, null);
  });

  test(locale + " · target an instance by stable ID and check the local search results", async () => {
    const target = example("launcher", "target");
    const duplicateNames = input => {
      for (const instance of input.instances) instance.name = "A";
    };
    assert.equal((await target.show({ type: "open" }, duplicateNames)).effect, null);
    const folder = await target.show(click("dir.1"), input => {
      duplicateNames(input);
      input.instances.reverse();
    });
    assert.equal(folder.target, "garden");
    assert.equal(folder.effect.kind, "saves");
    target.apply(folder);
    assert.equal(target.snapshot().current, "harbour");
    const stale = await target.show(click("mods.1"), input => {
      input.instances = input.instances.filter(x => x.id !== "garden");
    });
    assert.equal(stale.effect, null);
    await target.show();
    const mods = await target.show(click("mods.1"));
    assert.equal(target.apply(mods).page, "mods");
    assert.equal(target.snapshot().current, "garden");
    const filtered = await example("downloads", "filters").show();
    assert.ok(JSON.stringify(filtered.view).includes(["已启用", "已啟用", "Enabled"][i]));
  });

  test(locale + " · read back saved settings, Java, memory and diagnostic results", async () => {
    const patch = example("system", "patch");
    patch.apply(await patch.show(click("hd")));
    const saved = patch.snapshot().settings;
    assert.deepEqual([saved.fullscreen, saved.windowWidth, saved.windowHeight], [false, 1280, 720]);
    assert.equal((await patch.show(click("hd"))).effect, null);
    const java = example("system", "java");
    const job = java.apply(await java.show(click("jdk.Eclipse.Temurin")));
    assert.equal(job.kind, "javaInstall");
    assert.equal(java.sim.finishSystem(job.id, true).ok, true);
    assert.equal((await java.show(click("jdk.Eclipse.Temurin"))).effect, null);
    const memory = example("system", "memory");
    assert.equal((await memory.show()).effect, null);
    memory.apply(await memory.show(click("auto")));
    assert.equal(memory.sim.lastResult().operation, "configure");
    memory.apply(await memory.show(click("inherit")));
    const network = example("system", "network");
    assert.equal((await network.show(click("report"))).effect, null);
    const run = network.apply(await network.show(click("run")));
    assert.equal(network.sim.finishSystem(run.id, true).ok, true);
    assert.equal(network.apply(await network.show(click("report"))).kind, "saveReport");
  });

  test(locale + " · preview a chosen modpack, edit the export checklist and wait for completion", async () => {
    const imports = example("packs", "packImport");
    const changed = { type: "change", topics: ["packs"] };
    assert.equal((await imports.show()).effect, null);
    const picker = imports.apply(await imports.show(click("pick")));
    assert.equal((await imports.show(click("import"))).effect, null);
    assert.equal(imports.sim.finishPack(picker.id, true).ok, true);
    const ready = await imports.show(changed);
    const request = await imports.show(click("import"));
    assert.equal(request.effect.request.id, ready.state.shown);
    const task = imports.apply(request);
    assert.equal(imports.sim.finishPack(task.id, true).ok, true);
    assert.ok(JSON.stringify((await imports.show(changed)).view).includes("completed"));
    const exports = example("packs", "packExport");
    const page = await exports.show();
    const row = Object.keys(page.state.shown)[0];
    assert.ok(row);
    const selection = await exports.show(click(row));
    assert.notDeepEqual(selection.view, page.view);
    assert.deepEqual((await exports.show(click("undo"))).view, page.view);
    const save = exports.apply(await exports.show(click("save")));
    assert.equal(exports.sim.finishPack(save.id, true).ok, true);
    assert.ok(JSON.stringify((await exports.show(changed)).view).includes("completed"));
  });

  test(locale + " · run the launcher recipes with only their declared permissions", async () => {
    const project = samples("project", i);
    samples("testing", i);
    const minimal = validateManifest(JSON.parse(project.get("lumina.json")));
    const appearance = JSON.parse(project.get("lumina.json · appearance"));
    validateManifest({ ...minimal, appearance, permissions: ["appearance"] });
    const snippets = samples("launcher", i);
    const recipe = (id, event = { type: "open" }, state = {}) => {
      const permissions = JSON.parse(snippets.get("permissions · " + id));
      const template = validateManifest({ ...minimal, permissions });
      return run("hello", snippets.get("main.js · " + id), event, { template, state, locale });
    };
    const switcher = await recipe("launch", click("next"));
    assert.deepEqual(switcher.effect, { type: "select", id: "garden" });
    assert.equal((await recipe("launch", click("play"))).effect.type, "launch");
    for (const kind of ["root", "screenshots", "mods", "config", "saves", "logs", "shaderpacks", "resourcepacks"]) {
      assert.deepEqual((await recipe("folders", click(kind))).effect, { type: "folder", kind });
    }
    assert.deepEqual((await recipe("original", click("tasks"))).effect, { type: "dialog", kind: "tasks" });
    assert.deepEqual((await recipe("original", click("settings"))).effect, { type: "original", target: "settings" });
    const observed = await run("hello", samples("lifecycle", i).get("main.js · observe"),
      { type: "change", topics: ["tasks"] }, { template: { ...minimal, permissions: ["tasks.read"] }, locale });
    assert.deepEqual(observed.watch, ["tasks"]);
    assert.equal(observed.effect, null);
    const paging = await recipe("paging");
    assert.equal(paging.state.next, null);
    const available = await recipe("batch");
    assert.deepEqual(available.watch, ["instances", "mods"]);
    const choice = await recipe("batch", { type: "collection", id: "mods",
      change: "select", selected: ["m0", "m1"], order: [], item: "m0" }, available.state);
    assert.equal(choice.effect, null);
    const picked = choice.state.names.slice(0, 2);
    assert.equal(picked.length, 2);
    const stale = await recipe("batch", click("disable"), { ...choice.state, names: ["Moved.jar"] });
    assert.equal(stale.effect, null);
    const batch = await recipe("batch", click("disable"), choice.state);
    assert.deepEqual(batch.effect, { type: "mod", names: picked, enabled: false });
    const mods = await recipe("mods");
    assert.ok(mods.state.filename.endsWith(".jar.disabled"));
    assert.equal((await recipe("mods", click("enable"), { filename: "stale" })).effect, null);
    assert.deepEqual((await recipe("mods", click("enable"), mods.state)).effect, {
      type: "mod", names: [mods.state.filename], enabled: true
    });
    assert.deepEqual((await recipe("preferences", click("fov"))).effect, { type: "setting", key: "fov", value: 80 });
    const files = await recipe("content", click("scan"));
    assert.equal(files.state.info.id, "harbour");
    assert.ok(files.state.info.count >= 0);
    const search = await recipe("catalog", click("query"));
    assert.ok(search.state.hits.length);
    const visit = await recipe("catalog", click("open0"), search.state);
    assert.equal(visit.effect.id, search.state.hits[0].id);
    const tasks = await recipe("tasks");
    assert.equal(tasks.state.target, "packs");
    const cancel = await recipe("tasks", click("cancel"), tasks.state);
    assert.deepEqual(cancel.effect, { type:"cancel", id:"packs" });
    assert.ok(!(await recipe("tasks", click("cancel"), { target:"stale" })).effect);
    const materials = await recipe("materials");
    assert.equal(materials.view.rows[0][0].value, "132");
  });
}
