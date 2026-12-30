import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sampleBundle } from "./sample.mjs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const pkg = sampleBundle("horizon");
const common = ["scene", "runtime", "simulator"].map(f => read("../" + f + ".js")).join("\n");
const { createLumina, createSimulator } = new Function(common + "\nreturn { createLumina, createSimulator }")();
const main = new Function("ui", "html", "scene", "lumina", '"use strict";\n' + pkg.main + "\nreturn main;");

function horizon(options = {}) {
  const sim = createSimulator();
  let state = {}, storage = {};
  const requests = [];
  async function run(id = "open", value = null, form = {}) {
    const event = ["open", "refresh", "context"].includes(id) ? { type: id } : { type: "action", id, value };
    const input = sim.input(pkg, { state, storage, event, form, ...options });
    const sdk = createLumina(input, (...args) => { requests.push(args[0]); return sim.request(...args); });
    const result = await sdk.run(main(sdk.ui, sdk.html, sdk.scene, sdk.lumina));
    sim.apply(result.effect);
    state = result.state;
    storage = result.storage;
    assert.ok(result.view.scene && !result.view.screen && !result.view.css);
    const { layers, width, height, play } = result.view.scene;
    for (const l of layers) {
      assert.ok(l.x >= 0 && l.x + l.width <= width + .01, JSON.stringify([l.kind, l.id, l.x, l.width, width]));
      assert.ok(l.y >= 0 && l.y + l.height <= height + .01, JSON.stringify([l.kind, l.id, l.y, l.height, height]));
    }
    return { ...result, play, layers, text: layers.filter(l => l.kind !== "path").map(l => l.text).join(" ") };
  }
  return { run, requests };
}

test("Horizon uses native layers for selection, launch, task cancellation and direct settings changes", async () => {
  const { run, requests } = horizon();
  const out = await run();
  assert.match(out.text, /Harbour/);
  assert.equal(out.play, "home");
  assert.deepEqual(out.layers.filter(l => l.kind === "image").map(l => l.text),
    ["dusk","menu","play","switch","lens"]);
  assert.deepEqual((await run("view")).layers.filter(l => l.kind === "button").map(l => l.id), ["view"]);
  assert.equal((await run("view")).play, "home");
  assert.ok(out.layers.some(l => l.frames.length > 0));
  assert.equal((await run("context")).play, out.play);
  assert.equal((await run("launch")).effect.type, "launch");
  const picker = await run("library");
  assert.match(picker.text, /Tea garden/);
  const account = picker.layers.find(l => l.kind === "account");
  assert.equal(account.content, "auto");
  assert.ok(account.width > account.height && account.radius === account.height / 2);
  assert.equal(account.id, "");
  assert.ok(account.alt && account.enabled);
  assert.ok(!out.layers.some(l => l.kind === "account"));
  assert.equal((await run("pick.1")).effect.id, "garden");
  assert.match((await run("refresh")).text, /Tea garden/);
  assert.ok(!(await run("launch")).effect);
  assert.ok(!(await run("pick.30")).effect);
  const jobs = await run("jobs");
  assert.match(jobs.text, /Harbour textures/);
  assert.equal((await run("cancel.0")).effect.type, "cancel");
  assert.doesNotMatch((await run("refresh")).text, /Harbour textures/);
  assert.ok((await run("prefs")).layers.some(row => row.id === "palette.oled"));
  assert.equal((await run("palette.oled")).effect.key, "theme");
  assert.equal((await run("adaptive", true)).effect.key, "adaptive");
  assert.equal((await run("remember", true)).effect.key, "rememberSize");
  assert.equal((await run("tray", false)).effect.key, "minimizeToTray");
  assert.equal((await run("back")).play, "jobs");
  assert.equal((await run("back")).play, "home");
  assert.deepEqual(requests, []);
});

test("Instance menus keep row selection independent and pin only the chosen ID", async () => {
  const { run, requests } = horizon();
  await run();
  const menu = await run("library");
  const row = menu.layers.find(l => l.id === "pick.1");
  const trigger = menu.layers.find(l => l.id === "actions.0.1");
  assert.equal(trigger.popover.trigger, "hover");
  assert.equal(trigger.popover.placement, "left");
  assert.ok(trigger.x >= row.x + row.width);
  const children = menu.layers.filter(l => l.owner === trigger.id && l.kind === "button");
  assert.deepEqual(children.map(l => l.id), ["pick.more.1", "pin.1"]);
  assert.equal((await run("overview.0")).effect.target, "overview");
  const pinned = await run("pin.1");
  assert.equal(pinned.effect, null);
  assert.deepEqual(pinned.storage, { pinned: "garden" });
  assert.equal(pinned.state.cards["pick.0"], "garden");
  await run("open");
  assert.equal((await run("library")).state.cards["pick.0"], "garden");
  const reverted = await run("pin.0");
  assert.deepEqual(reverted.storage, {});
  assert.equal(reverted.state.cards["pick.1"], "garden");
  assert.equal((await run("pick.more.1")).effect.id, "garden");
  assert.deepEqual(requests, []);
});

test("Page entry and return preserve local tabs and bound mod commands to the current instance", async () => {
  assert.deepEqual(pkg.contributes.pages, ["home", "mods", "modSearch", "settings"]);
  const options = { locale: "en", width: 1080, height: 642, page: "mods" };
  const { run, requests } = horizon(options);
  const first = await run();
  assert.equal(first.play, "mods");
  assert.match(first.text, /Atlas/);
  assert.ok(first.layers.some(layer => layer.kind === "instanceIcon"));
  assert.equal(requests.length, 1);
  await run("context");
  assert.equal(requests.length, 1);
  const filtered = await run("filter", null, { modFilter: "Lantern" });
  assert.match(filtered.text, /Lantern/);
  assert.equal(filtered.layers.find(l => l.id === "change.0").checked, false);
  assert.deepEqual((await run("change.0", true)).effect, { type: "mod", names: ["Lantern-Trails.jar.disabled"], enabled: true });
  const applied = await run("context");
  assert.equal(applied.layers.find(l => l.id === "change.0").checked, true);
  assert.equal((await run("change.9", true)).effect, null);
  assert.ok(!applied.layers.some(layer => layer.id === "original"));
  assert.deepEqual((await run("addMods")).effect, { type: "navigate", target: "modSearch" });
  options.page = "modSearch";
  const before = requests.length;
  assert.equal((await run("context")).play, "modSearch");
  assert.equal(requests.length, before);
  const results = await run("search", null, { modQuery: "" });
  assert.equal(requests.at(-1).query.gameVersion, "1.21.1");
  assert.equal(requests.at(-1).query.loader, "fabric");
  assert.equal(requests.at(-1).query.type, "mod");
  assert.ok(results.state.compatible.hits.length);
  assert.equal((await run("project.0")).effect.id, results.state.compatible.hits[0].id);
  assert.ok(!results.layers.some(layer => layer.id === "original"));
  assert.deepEqual((await run("back")).effect, { type: "navigate", target: "mods" });
  options.page = "settings";
  assert.equal((await run("context")).play, "prefs");
  assert.ok(!(await run("context")).layers.some(layer => layer.id === "settings"));
  const game = await run("gameTab");
  assert.ok(game.layers.some(l => l.id === "fov" && l.kind === "slider"));
  assert.deepEqual((await run("fov", 0.75)).effect, { type: "setting", key: "fov", value: 90 });
  assert.deepEqual((await run("blur", 0.3)).effect, { type: "setting", key: "menuBlur", value: 3 });
  assert.deepEqual((await run("fullscreen", true)).effect, { type: "setting", key: "fullscreen", value: true });
  assert.deepEqual((await run("back")).effect, { type: "navigate", target: "home" });
  options.page = "home";
  assert.equal((await run("context")).play, "home");
  assert.equal((await run("library")).play, "library");
  assert.equal((await run("context")).play, "library");
  await run("pick.1");
  options.page = "mods";
  const busy = await run("context");
  assert.equal(busy.layers.find(l => l.id === "change.0").enabled, false);
  assert.equal((await run("change.0", false)).effect, null);
  assert.equal(requests.filter(r => r.method === "catalog").length, 1);
});

for (const locale of ["zh-CN", "zh-TW", "en"]) {
  test(locale + " · responsive Slint layouts keep all tasks and controls on canvas", async () => {
    for (const [width,height] of [[820,442],[900,522],[1080,642],[1400,862],[1920,1080]]) {
      const options = { locale, width, height, theme: "dark", reducedMotion: true };
      const { run, requests } = horizon(options);
      for (const route of ["open","library","jobs","prefs","home","find"]) {
        const { layers } = await run(route);
        assert.ok(layers.every(l => l.frames.length === 0));
        if (route === "library") {
          const badge = layers.find(l => l.kind === "account");
          const create = layers.find(l => l.id === "create");
          assert.ok(badge.x + badge.width < create.x);
          assert.equal(badge.content, width < 900 ? "icon" : "auto");
        }
      }
      assert.equal(requests.length, 0);
      const find = await run("search");
      assert.ok(find.state.hits.length > 0);
      const project = find.state.hits[0];
      assert.equal((await run("project.0")).effect.id, project.id);
      assert.ok(!(await run("project.40")).effect);
      await run("home");
      await run("find");
      assert.equal(requests.length, 1);
      assert.ok((await run("query", project.title, { query: project.title })).state.hits.length > 0);
      const invalid = await run("search", null, { query: "x".repeat(97) });
      assert.equal(invalid.state.error, "invalid_argument");
      assert.equal(requests.length, 2);
      for (const page of ["mods", "modSearch", "settings"]) {
        options.page = page;
        const response = await run("context");
        assert.ok(response.layers.every(l => l.frames.length === 0));
        assert.ok(response.layers.some(layer => layer.kind === "box" && layer.backdrop));
        if (page === "settings") await run("gameTab");
        if (page === "modSearch") await run("search");
      }
    }
  });
}
