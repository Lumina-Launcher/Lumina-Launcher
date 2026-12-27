import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { examples } from "../examples.mjs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const sdk = new Function(["scene", "runtime", "simulator"].map(file => read("../" + file + ".js")).join("\n") +
  "\nreturn {createLumina,createSimulator}")();
const project = file => read("../../examples/workbench/" + file);
const pkg = JSON.parse(project("lumina.json"));
const code = [...examples.workbench.map(name => project("lib/" + name + ".js")), project("main.js")].join("\n;\n");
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
    return { width, layers, play, state, effect: output.effect, calls,
      byId: id => layers.find(layer => layer.id === id),
      text: layers.map(layer => layer.text).join("\n") };
  };
}

for (const locale of ["zh-CN", "zh-TW", "en"]) {
  test(locale + " · native rows, paging, filters, drafts, submit by button or Enter", async () => {
    const render = session({ locale });
    const first = await render();
    assert.match(first.text, /Atlas\.jar/);
    assert.equal(first.width, 856);
    assert.ok(!first.byId("list.prev").enabled && first.byId("list.next").enabled);
    const animated = first.layers.filter(layer => layer.frames.length);
    assert.equal(animated.length, 25);
    for (let i = 0; i < 25; i++) assert.equal(animated[i].frames[0].at, Math.floor(i / 5) * 34);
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
  const run = session({ locale: "en", theme: "oled", width: 480, height: 640, reducedMotion: true });
  const first = await run();
  assert.equal(first.width, 520);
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
