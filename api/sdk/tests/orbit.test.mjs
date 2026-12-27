// MIT · Run only the bundled Orbit sources and their README example.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { examples } from "../examples.mjs";
import { validatePackage } from "../validate.mjs";

const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
const orbit = file => read("../../examples/orbit/" + file);
const runtime = ["scene", "runtime", "simulator"].map(name => read("../" + name + ".js")).join("\n");
const { createLumina, createSimulator } = new Function(runtime + "\nreturn { createLumina, createSimulator }")();
const bundle = (libs, code) => [...libs.map(name => orbit("lib/" + name + ".js")), code].join("\n;\n");
const pkg = { ...JSON.parse(orbit("lumina.json")), main: bundle(examples.orbit, orbit("main.js")) };
const compile = code => new Function("ui", "scene", "lumina", '"use strict";\n' + code + "\nreturn main");
const main = compile(pkg.main);
const action = id => ({ type: "action", id, value: null });
const button = (result, id) => result.layers.find(layer => layer.id === id);
const head = result => result.layers.find(layer => layer.fill === "#FFFFFF");
const frames = result => result.layers.reduce((sum, layer) => sum + layer.frames.length, 0);
const narrow = { width: 390, height: 780 };
const wide = { width: 820, height: 480 };

async function render(options = {}, build = main) {
  const input = createSimulator().input(pkg, options);
  const sdk = createLumina(input, () => assert.fail("Orbit must work without transport"));
  const result = await sdk.run(build(sdk.ui, sdk.scene, sdk.lumina));
  assert.equal(result.effect, null);
  assert.deepEqual(result.storage, {});
  assert.ok(JSON.stringify(result.state).length < 256);
  assert.ok(Buffer.byteLength(JSON.stringify(result)) < 128 * 1024);
  return { ...result.view.scene, state: result.state };
}

function click(previous, id, options = {}) {
  assert.equal(button(previous, id)?.enabled, true, id);
  return render({ ...options, state: previous.state, event: action(id) });
}

test("Orbit is an offline, scene-only package with a complete license", () => {
  assert.deepEqual(examples.orbit, ["color", "curve", "data", "layout"]);
  assert.deepEqual(pkg.permissions, ["ui.scene"]);
  assert.equal(pkg.license, "MIT");
  assert.ok(pkg.main.replaceAll("\r", "").includes(read("../../examples/LICENSE").replaceAll("\r", "").trim()));
  validatePackage(pkg);
});

function inside(result, layer, dx = 0, dy = 0) {
  const left = layer.x + dx, top = layer.y + dy;
  assert.ok(left >= 0 && top >= 0 && left + layer.width <= result.width + 1e-6 &&
    top + layer.height <= result.height + 1e-6, layer.id || layer.text || layer.fill);
}

function overlaps(a, b) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

test("all locales keep controls unobscured in a wide or stacked layout", async () => {
  for (const locale of ["zh-CN", "zh-TW", "en"]) for (const viewport of [wide, narrow]) {
    const result = await render({ locale, ...viewport });
    assert.equal(result.title, pkg.name[locale]);
    assert.equal(result.width < result.height, viewport === narrow);
    assert.equal(result.layers.filter(layer => layer.kind === "button").length, 19);
    for (const [i, item] of result.layers.entries()) {
      inside(result, item);
      if (item.kind !== "button") continue;
      assert.ok(item.height >= 36 && item.width >= 36, item.id);
      for (const next of result.layers.slice(i + 1)) {
        assert.equal(overlaps(item, next), false, item.id + " covered by " + (next.id || next.kind));
      }
    }
    assert.equal(button(result, "replay").text, locale === "en" ? "Replay" : "重播");
    assert.equal(button(result, "path.0").text, { "zh-CN": "椭圆", "zh-TW": "橢圓", en: "Ellipse" }[locale]);
  }
});

test("all path, timing and palette combinations stay within native limits and the drawing area", async () => {
  for (const viewport of [wide, narrow]) for (const path of [0, 1, 2]) {
    for (const pace of [0, 1, 2]) for (const tint of [0, 1, 2]) {
      const duration = pace === 2 ? 1500 : 8000;
      const result = await render({ ...viewport, event: { type: "context" }, state: { path, pace, tint, duration } });
      assert.ok(result.layers.length <= 192 && frames(result) <= 768);
      assert.equal(head(result).frames.length, 57);
      for (const key of ["path", "pace", "tint"]) {
        assert.equal(button(result, key + "." + result.state[key]).fill, button(result, "replay").fill);
      }
      for (const item of result.layers) {
        if (!item.frames.length) continue;
        assert.equal(item.frames[0].at, 0);
        assert.equal(item.frames.at(-1).at, duration);
        for (const f of item.frames) {
          inside(result, item, f.dx, f.dy);
          if (item.frames.length === 2) continue; // The timeline cursor has a separate track.
          assert.ok(item.y + f.dy > 56);
          assert.ok(item.y + f.dy + item.height < (viewport === narrow ? 278 : 417));
          assert.ok(item.x + f.dx + item.width < (viewport === narrow ? 420 : 560));
        }
      }
    }
  }
});

test("the five time buttons freeze the corresponding native poses, including the whole tail", async () => {
  for (const viewport of [wide, narrow]) {
    const initial = await render(viewport);
    const loop = await click(initial, "path.2", viewport);
    const smooth = await click(loop, "pace.1", viewport);
    const moving = await click(smooth, "longer", viewport);
    assert.equal(moving.state.duration, 4500);
    for (let i = 0; i <= 4; i++) {
      const frozen = await click(moving, "seek." + i, viewport);
      assert.equal(frames(frozen), 0);
      assert.equal(frozen.state.frame, i);
      assert.equal(button(frozen, "seek." + i).text, i * 1.125 + " s");
      const layers = moving.layers.flatMap((item, n) => item.frames.length === 57 ? [n] : []);
      assert.equal(layers.length, 12);
      for (const n of layers) {
        const item = moving.layers[n], f = item.frames[14 * i];
        assert.equal(f.at, 1125 * i);
        assert.ok(Math.abs(frozen.layers[n].x - item.x - f.dx) < 1e-8);
        assert.ok(Math.abs(frozen.layers[n].y - item.y - f.dy) < 1e-8);
      }
    }
  }
});

test("edits retain a selected time fraction and replay restarts only on request", async () => {
  const start = await render();
  const loop = await click(start, "path.2");
  const right = await click(loop, "seek.1");
  const left = await click(right, "seek.3");
  assert.ok(head(right).x > 280 && head(left).x < 280);
  const coast = await click(left, "pace.2");
  assert.notEqual(head(left).x, head(coast).x);
  const iris = await click(coast, "tint.2");
  assert.equal(iris.state.frame, 3);
  assert.equal(frames(iris), 0);
  assert.notEqual(button(iris, "replay").fill, button(coast, "replay").fill);
  const playing = await click(iris, "replay");
  const again = await click(playing, "replay");
  assert.notEqual(again.play, playing.play);
  assert.deepEqual(head(again).frames, head(playing).frames);
  const refreshed = await render({ state: again.state, event: { type: "context" } });
  assert.equal(refreshed.play, again.play);
  assert.equal((await click(again, "reset")).state.path, 0);
});

test("duration stops at both bounds and readouts use actual segment times", async () => {
  let result = await render();
  for (let i = 0; i < 5; i++) result = await click(result, "shorter");
  assert.equal(result.state.duration, 1500);
  assert.equal(button(result, "shorter").enabled, false);
  for (let i = 0; i < 13; i++) result = await click(result, "longer");
  assert.equal(result.state.duration, 8000);
  assert.equal(button(result, "longer").enabled, false);
  const coast = await click(result, "pace.2");
  const track = head(coast).frames;
  let distance = 0, peak = 0;
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1], b = track[i];
    const length = Math.hypot(b.dx - a.dx, b.dy - a.dy);
    distance += length;
    peak = Math.max(peak, length / ((b.at - a.at) / 1000));
  }
  const labels = coast.layers.map(item => item.text);
  assert.ok(labels.includes(Math.round(distance) + " px"));
  assert.ok(labels.includes(Math.round(peak) + " px/s"));
});

test("system and user reduced motion keep scrubbing available without creating any frames", async () => {
  const start = await render();
  const quiet = await click(start, "reduce");
  const reset = await click(quiet, "reset");
  assert.equal(frames(reset), 0);
  assert.equal(button(reset, "replay").enabled, false);
  assert.ok(frames(await click(reset, "reduce")) > 0);
  const locked = await render({ reducedMotion: true });
  assert.equal(button(locked, "reduce").enabled, false);
  assert.equal(button(locked, "replay").enabled, false);
  assert.equal(frames(locked), 0);
  const preview = await click(locked, "seek.2", { reducedMotion: true });
  assert.notEqual(head(preview).x, head(locked).x);
  assert.equal(frames(preview), 0);
  assert.equal(frames(await render({ state: preview.state, reducedMotion: true, event: action("replay") })), 0);
});

test("the README sample needs only the two named libraries", async () => {
  const code = /```js\r?\n([\s\S]*?)\r?\n```/.exec(orbit("README.md"))[1];
  const sample = compile(bundle(["color", "curve"], code));
  const scene = await render({}, sample);
  assert.equal(scene.layers.length, 2);
  assert.equal(frames(scene), 41);
  assert.equal((await render({ reducedMotion: true }, sample)).layers[1].frames[0].at, 0);
});
