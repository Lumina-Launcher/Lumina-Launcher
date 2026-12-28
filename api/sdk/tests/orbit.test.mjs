// MIT · Run only the bundled Orbit sources and their README example.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { examples, exampleAssets } from "../examples.mjs";
import { validatePackage } from "../validate.mjs";

const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
const orbit = file => read("../../examples/orbit/" + file);
const runtime = ["scene", "runtime", "simulator"].map(name => read("../" + name + ".js")).join("\n");
const { createLumina, createSimulator } = new Function(runtime + "\nreturn { createLumina, createSimulator }")();
const bundle = (libs, code) => [...libs.map(name => orbit("lib/" + name + ".js")), code].join("\n;\n");
const pkg = validatePackage({
  ...JSON.parse(orbit("lumina.json")), main: bundle(examples.orbit, orbit("main.js")),
  assets: Object.fromEntries(exampleAssets.orbit.map(name => [name,
    readFileSync(new URL("../../examples/orbit/assets/" + name + ".png", import.meta.url), "base64")]))
});
const compile = code => new Function("ui", "scene", "lumina", '"use strict";\n' + code + "\nreturn main");
const main = compile(pkg.main);
const action = (id, value = null) => ({ type: "action", id, value });
const button = (result, id) => result.layers.find(layer => layer.id === id);
const labels = scene => scene.layers.filter(layer => layer.kind === "text").map(layer => layer.text);
const frames = result => result.layers.reduce((sum, layer) => sum + layer.frames.length, 0);
const narrow = { width: 390, height: 780 };
const wide = { width: 820, height: 480 };

async function render(options = {}, build = main) {
  const input = createSimulator().input(pkg, options);
  const sdk = createLumina(input, () => assert.fail("Orbit must work without transport"));
  const result = await sdk.run(build(sdk.ui, sdk.scene, sdk.lumina));
  if (options.event?.id !== "copy") assert.equal(result.effect, null);
  assert.deepEqual(result.storage, {});
  assert.ok(JSON.stringify(result.state).length < 256);
  assert.ok(Buffer.byteLength(JSON.stringify(result)) < 128 * 1024);
  return { ...result.view.scene, state: result.state, effect: result.effect };
}

test("Daylight bundles the MIT artwork with native controls in both layouts", async () => {
  assert.deepEqual(examples.orbit, ["color", "curve", "data", "layout"]);
  assert.deepEqual(pkg.permissions, ["ui.scene", "clipboard.write"]);
  assert.equal(pkg.license, "MIT");
  assert.ok(pkg.main.replaceAll("\r", "").includes(read("../../examples/LICENSE").replaceAll("\r", "").trim()));
  for (const locale of ["zh-CN", "zh-TW", "en"]) for (const viewport of [wide, narrow]) {
    const result = await render({ locale, ...viewport });
    assert.equal(result.title, pkg.name[locale]);
    assert.equal(result.width < result.height, viewport === narrow);
    assert.ok(labels(result).includes("16:12"));
    assert.equal(button(result, "copy").text, { "zh-CN": "复制时间指令", "zh-TW": "複製時間指令", en: "Copy time command" }[locale]);
    const controls = result.layers.filter(layer => layer.id);
    for (const [index, a] of controls.entries()) {
      assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.width <= result.width && a.y + a.height <= result.height, a.id);
      for (const b of controls.slice(index + 1)) {
        assert.ok(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y, a.id + "/" + b.id);
      }
    }
  }
});

test("the Java day starts at 06:00, ends just before the next 06:00 and covers eight moon phases", async () => {
  const first = await render();
  const edited = await render({ state: first.state, event: action("next") });
  assert.equal(edited.state.day, 1);
  for (const [i, time, tick] of [[0, "06:00", 0], [2, "12:00", 6000], [4, "18:00", 12000], [6, "00:00", 18000], [8, "05:59", 23999]]) {
    const picked = await render({ state: edited.state, event: action("hour." + i) });
    assert.ok(labels(picked).includes(time));
    assert.equal(button(picked, "tick").value, String(tick));
    const copied = await render({ state: picked.state, event: action("copy") });
    assert.deepEqual(copied.effect, { type: "copy", text: "/time set " + (24000 + tick) });
  }
  const phases = ["Full moon", "Waning gibbous", "Last quarter", "Waning crescent", "New moon", "Waxing crescent", "First quarter", "Waxing gibbous"];
  for (let day = 0; day <= 8; day++) {
    const picked = await render({ locale: "en", form: { day: String(day), tick: "18000" }, event: action("day") });
    assert.ok(labels(picked).includes(phases[day % 8]));
  }
});

test("typed and dragged time stay local until copy and invalid input cannot produce commands", async () => {
  const selected = await render({ event: action("seek", 0.75), form: { day: "2", tick: "200" } });
  assert.equal(selected.state.tick, 18000);
  const changed = await render({ state: selected.state, event: action("copy"), form: { day: "1", tick: "18200" } });
  assert.deepEqual(changed.effect, { type: "copy", text: "/time set 42200" });
  for (const form of [{ day: "699" }, { day: "-1" }, { tick: "24000" }, { tick: "3.5" }, { tick: "" }]) {
    const invalid = await render({ state: selected.state, event: action("copy"), form });
    assert.equal(invalid.effect, null);
  }
  const max = await render({ event: action("copy"), form: { day: "698", tick: "23999" } });
  assert.equal(max.effect.text, "/time set 16775999");
});

test("preview closes on the chosen time and reduced motion still permits seeking", async () => {
  const first = await render({ form: { day: "3", tick: "18000" }, event: action("day") });
  const result = await render({ state: first.state, event: action("play") });
  assert.equal(result.state.tick, first.state.tick);
  assert.equal(result.state.day, first.state.day);
  assert.ok(frames(result) > 0 && frames(result) <= 768);
  for (const layer of result.layers.filter(layer => layer.frames.length)) {
    const [a, b] = [layer.frames[0], layer.frames.at(-1)];
    assert.deepEqual(a, { ...b, at: 0 });
    assert.equal(b.at, 8000);
  }
  const quiet = await render({ reducedMotion: true, state: first.state, event: action("play") });
  assert.equal(button(quiet, "play").enabled, false);
  assert.ok(quiet.layers.every(layer => layer.frames.every(frame => frame.at === 0)));
  const seek = await render({ reducedMotion: true, state: first.state, event: action("seek", 0.25) });
  assert.ok(labels(seek).includes("12:00"));
});

test("the README sample needs only the two named libraries", async () => {
  const code = /```js\r?\n([\s\S]*?)\r?\n```/.exec(orbit("README.md"))[1];
  const sample = compile(bundle(["color", "curve"], code));
  const scene = await render({}, sample);
  assert.equal(scene.layers.length, 2);
  assert.equal(frames(scene), 41);
  assert.equal((await render({ reducedMotion: true }, sample)).layers[1].frames[0].at, 0);
});
