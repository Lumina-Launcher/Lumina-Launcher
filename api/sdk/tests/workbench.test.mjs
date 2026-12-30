import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sampleBundle } from "./sample.mjs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const sdk = new Function(["scene", "runtime", "simulator"].map(file => read("../" + file + ".js")).join("\n") +
  "\nreturn {createLumina,createSimulator}")();
const pkg = sampleBundle("workbench");
const code = pkg.main;
const load = new Function("ui", "scene", "lumina", '"use strict";\n' + code + "\nreturn main;");
function session(options = {}) {
  const sim = sdk.createSimulator();
  let state = {};
  return async (id, form = {}, override = {}) => {
    const event = typeof id === "string" ? { type: "action", id, value: form[id] ?? null } : id ?? { type: "open" };
    const input = sim.input(pkg, { state, form, event, ...options });
    const calls = [];
    const app = sdk.createLumina({ ...input, ...override.input }, req => {
      calls.push(req);
      return override.reply ?? sim.request(req);
    });
    const output = await app.run(load(app.ui, app.scene, app.lumina));
    assert.ok(calls.length <= 1);
    if (calls.length) assert.deepEqual(calls[0], { method: "content", kind: "mods" });
    state = output.state;
    const { width, height, layers, play } = output.view.scene;
    for (const layer of layers) {
      assert.ok(layer.x >= 0 && layer.y >= 0 && layer.x + layer.width <= width && layer.y + layer.height <= height);
    }
    return { window: app.ctx.window, width, height, layers, play, state, effect: output.effect, calls,
      byId: id => layers.find(layer => layer.id === id),
      text: layers.map(layer => layer.text).join("\n") };
  };
}

function expectLayout(view, width, height, canvasHeight) {
  // ctx.window excludes Lumina's 38 px protected title bar. Workbench keeps
  // the five rows readable on its own logical canvas, then Slint fits it.
  assert.deepEqual(view.window, { width, height, scale: 1, custom: false, insetTop: 38 });
  assert.equal(view.height, canvasHeight);
  assert.equal(view.width, Math.round(canvasHeight * width / height));
  const fit = Math.min(width / view.width, height / view.height);
  assert.ok(width - fit * view.width < 1 && height - fit * view.height < 1);
}

for (const locale of ["zh-CN", "zh-TW", "en"]) {
  test(locale + " · native rows, paging, filters, drafts, submit by button or Enter", async () => {
    const render = session({ locale });
    const first = await render();
    assert.match(first.text, /Atlas\.jar/);
    expectLayout(first, 900, 522, 560);
    assert.ok(first.layers.some(layer => layer.kind === "image" && layer.text === "gear"));
    assert.ok(!first.byId("list.prev").enabled && first.byId("list.next").enabled);
    for (let i = 0; i < 5; i++) {
      const row = first.byId("inspect." + i);
      assert.equal(row.frames[0].at, i * 34);
      assert.equal(row.frames.at(-1).opacity, 1);
    }
    const second = await render("list.next", { q: "Boats" });
    assert.notEqual(first.play, second.play);
    assert.match(second.text, /Lantern-Trails.jar.disabled/);
    assert.equal(second.byId("q").value, "Boats");
    assert.equal(second.state.page, 2);
    assert.ok(second.byId("list.prev").enabled && !second.byId("list.next").enabled);
    const filtered = await render("off");
    assert.equal(filtered.state.page, 1);
    assert.match(filtered.text, /1 \/ 8/);
    assert.doesNotMatch(filtered.text, /Winds.jar/);
    await render("all");
    assert.match((await render("q.submit", { q: " BOATs " })).text, /Boats\.jar/);
    assert.match((await render("q", { q: "atlas" })).text, /Atlas\.jar/);
    assert.match((await render("q", { q: "missing" })).text, /0 \/ 8/);
    assert.match((await render("q", { q: "" })).text, /8 \/ 8/);
    const open = await render("browse");
    assert.equal(open.effect.target, "mods");
  });
}

test("compact theme, reduced motion, no instance, failures and context changes", async () => {
  const run = session({ locale: "en", theme: "oled", width: 820, height: 746, reducedMotion: true });
  const first = await run();
  expectLayout(first, 820, 746, 680);
  assert.ok(first.layers.every(layer => layer.frames.every(key => key.at === 0 && key.opacity === 1)));
  await run("list.next");
  const changed = await run({ type: "context" }, {}, { input: { current: "garden" } });
  assert.equal(changed.state.page, 1);
  const empty = await run(undefined, {}, { input: { current: "", instances: [] } });
  assert.equal(empty.calls.length, 0);
  assert.match(empty.text, /Select an instance/);
  assert.match((await run(null, {}, { reply: { ok: true, value: [] } })).text, /No mods in/);
  assert.match((await run(null, {}, { reply: { ok: false, error: "too_large" } })).text, /1,024/);
  assert.match((await run(null, {}, { reply: { ok: false, error: "read_error" } })).text, /Refresh/);
  assert.equal((await run("browse", {}, { input: { current: "", instances: [] } })).effect.target, "home");
});

test("multi-word version lookup, similar filenames, size ordering and a reshuffled directory", async () => {
  const render = session({ locale: "en" });
  const files = [
    { name: "Copper-Lights-1.2.0.jar", enabled: true, bytes: 8120 },
    { name: "Copper-Lights-1.1.8.jar.disabled", enabled: false, bytes: 11320 },
    { name: "Atlas.jar", enabled: true, bytes: null },
    { name: "Copper-Tools-1.2.0.jar", enabled: true, bytes: 4800 }
  ];
  const show = (id, form) => render(id, form, { reply: { ok: true, value: files } });
  assert.equal((await show()).byId("inspect.0").text, "Atlas.jar");
  const sorted = await show("sort");
  assert.equal(sorted.byId("inspect.0").text, files[1].name);
  assert.equal(sorted.byId("inspect.3").text, "Atlas.jar");
  const lookup = await show("q", { q: "1.2.0  LIGHTS" });
  assert.match(lookup.text, /1 \/ 4 mods/);
  await show("clear");
  const similar = await show("similar");
  assert.match(similar.text, /2 \/ 4 mods/);
  assert.doesNotMatch(similar.text, /Copper-Tools|Atlas/);
  assert.match(similar.text, /Grouped by name only/);
  files.unshift({ name: "Copper-Lights-2.0.jar", enabled: true, bytes: 20000 });
  const detail = await show("inspect.0");
  assert.match(detail.text, /Copper-Lights-1\.1\.8\.jar\.disabled/);
  assert.match(detail.text, /Similar filenames/);
  assert.match(detail.text, /This file 25\.6%/);
  assert.doesNotMatch(detail.text, /Copper-Tools/);
  assert.match((await show("close")).text, /3 \/ 5 mods/);
});
