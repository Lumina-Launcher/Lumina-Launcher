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
  let state = {};
  const requests = [];
  async function run(id = "open", value = null, form = {}) {
    const event = ["open", "refresh", "context"].includes(id) ? { type: id } : { type: "action", id, value };
    const input = sim.input(pkg, { state, event, form, ...options });
    const sdk = createLumina(input, (...args) => { requests.push(args[0]); return sim.request(...args); });
    const result = await sdk.run(main(sdk.ui, sdk.html, sdk.scene, sdk.lumina));
    sim.apply(result.effect);
    state = result.state;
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

test("Horizon uses native layers for selection, launch, task cancellation and confirmed settings", async () => {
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
  assert.match((await run("library")).text, /Tea garden/);
  assert.equal((await run("pick.1")).effect.id, "garden");
  assert.match((await run("refresh")).text, /Tea garden/);
  assert.ok(!(await run("launch")).effect);
  assert.ok(!(await run("pick.30")).effect);
  const jobs = await run("jobs");
  assert.match(jobs.text, /Harbour textures/);
  assert.equal((await run("cancel.0")).effect.type, "cancel");
  assert.doesNotMatch((await run("refresh")).text, /Harbour textures/);
  assert.match((await run("prefs")).text, /Manage, choose Reset home/);
  assert.equal((await run("palette.oled")).effect.key, "theme");
  assert.equal((await run("adaptive", true)).effect.key, "adaptive");
  assert.equal((await run("remember", true)).effect.key, "rememberSize");
  assert.equal((await run("tray", false)).effect.key, "minimizeToTray");
  assert.equal((await run("back")).play, "jobs");
  assert.equal((await run("back")).play, "home");
  assert.deepEqual(requests, []);
});

for (const locale of ["zh-CN", "zh-TW", "en"]) {
  test(locale + " · responsive Slint layouts keep all tasks and controls on canvas", async () => {
    for (const [width,height] of [[320,568],[560,730],[800,530],[1080,642],[1740,790],[1920,1080],[900,360]]) {
      const { run, requests } = horizon({ locale, width, height, theme: "dark", reducedMotion: true });
      for (const route of ["open","library","jobs","prefs","home","find"]) {
        assert.ok((await run(route)).layers.every(l => l.frames.length === 0));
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
    }
  });
}
