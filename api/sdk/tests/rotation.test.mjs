import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { validatePackage } from "../validate.mjs";

// Execute only the local SDK and examples from this repository.
const read = file => readFileSync(join(import.meta.dirname, "..", file), "utf8");
const { createScene, createLumina, createSimulator } = new Function(
  [read("scene.js"), read("runtime.js"), read("simulator.js"),
    "return {createScene, createLumina, createSimulator};"].join("\n")
)();
const { scene: s, build } = createScene("Rotation");
const fail = (fn, code = "invalid_argument") => assert.throws(fn, { code });
const tile = s.box(20, 40, 50, 30, { fill: "#127168" });
const keys = [
  s.frame(0, { angle: -20, dy: 10 }),
  s.frame(20, { angle: 40, dx: 12 }),
  s.frame(100, { angle: 360, scale: 2 })
];
const sprite = { width: 1, height: 1 };
function app(options = {}) {
  return createLumina({
    extension: { name: "Turn", permissions: ["ui.scene"] }, locale: "en",
    assets: { logo: { ...sprite } }, event: { type: "open" }, state: {}, form: {}, storage: {},
    ...options
  }, () => assert.fail("Unexpected transport request"));
}

test("rotation adds to each layer independently without moving its center or changing the source", () => {
  const moving = s.animate(s.star(120, 120, 36, 14), keys)[0];
  const [a, b] = s.rotate([tile, [null, moving]], 25);
  assert.deepEqual(a, { ...tile, frames: [s.frame(0, { angle: 25 })] });
  assert.deepEqual(b, { ...moving, frames: keys.map(f => ({ ...f, angle: f.angle + 25 })) });
  assert.deepEqual(tile.frames, []);
  assert.deepEqual(moving.frames, keys);
  assert.deepEqual(s.rotate(b, -25), [moving]);
  assert.deepEqual(createScene("Still", true).build(b).layers[0].frames,
    [s.frame(0, { angle: 385, scale: 2 })]);
  assert.equal(s.frame(100).angle, 0);
  assert.equal(s.rotate(tile, -3600)[0].frames[0].angle, -3600);
  assert.equal(s.rotate(tile, 3600)[0].frames[0].angle, 3600);
  for (const angle of [Infinity, NaN, -3601, 3601, "12", null]) {
    fail(() => s.frame(0, { angle }));
    fail(() => s.rotate(tile, angle));
  }
  fail(() => s.rotate(moving, 3400));
  fail(() => build({ ...tile, frames: [{ ...keys[0], angle: 3601 }] }));
  fail(() => s.sequence(keys, [s.frame(0, { scale: 2, angle: 0 })]));
});

test("nonzero angles are limited to box, path and image layers, even before motion reduction", () => {
  const sdk = app();
  const artwork = [tile, s.circle(64, 64, 32), s.line(50, 50, 90, 90),
    s.polygon([[30, 42], [60, 80], [120, 70]]), sdk.scene.image("logo", 20, 25, 64, 64)];
  const page = sdk.ui.scene(sdk.scene.rotate(artwork, -15));
  assert.deepEqual(page.scene.layers.map(l => l.kind), ["box", "box", "path", "path", "image"]);
  assert.ok(page.scene.layers.every(l => l.frames[0].angle === -15));
  for (const item of [
    s.text("Text", 8, 8, 160, 40), s.button("go", "Go", 8, 8, 160, 40),
    s.input("name", "Name", 8, 8, 160, 40), s.toggle("show", "Show", true, 8, 8, 160, 40),
    s.slider("size", "Size", 0.7, 8, 8, 160, 40)
  ]) {
    assert.equal(build(s.rotate(item, 0)).layers[0].frames[0].angle, 0);
    fail(() => sdk.ui.scene(s.rotate(item, 1)));
    const frames = [s.frame(0, { angle: -5 }), s.frame(120)];
    fail(() => build({ ...item, frames }));
    fail(() => createScene("Reduced", true).build({ ...item, frames }));
  }
});

test("sampled poses preserve full turns, interpolate all properties and hold endpoints", () => {
  const initial = { dx: 0, dy: 0, angle: 0, scale: 1, opacity: 1 };
  assert.deepEqual(s.at([], 500), initial);
  assert.deepEqual(s.at([s.frame(70, { angle: 270 })], 0), { ...initial, angle: 270 });
  const turn = s.tween({ angle: -360, dx: 10, scale: 0.5, opacity: 0 },
    { angle: 720, dy: -12, scale: 1.5 }, { duration: 100, delay: 50, easing: "linear" });
  assert.deepEqual(s.at(turn, 25), { ...initial, angle: -360, dx: 10, scale: 0.5, opacity: 0 });
  assert.deepEqual(s.at(turn, 100), { dx: 5, dy: -6, angle: 180, scale: 1, opacity: 0.5 });
  assert.deepEqual(s.at(turn, 10000), { ...initial, angle: 720, dy: -12, scale: 1.5 });
  assert.equal(s.at(keys, 20).angle, 40);
  assert.equal(s.at(keys, 20.5).angle, 42);
  assert.equal(s.at(s.sample(100, t => ({ angle: t * 360 }), { steps: 4 }), 75).angle, 270);
  for (const ms of [-1, 10001, NaN, "0"]) fail(() => s.at(keys, ms));
});

test("reverse mirrors intervals while retime removes the start delay and preserves poses", () => {
  const delayed = keys.map(f => ({ ...f, at: f.at + 40 }));
  const backwards = s.reverse(delayed);
  assert.deepEqual(backwards.map(f => [f.at, f.angle]), [[40, 360], [120, 40], [140, -20]]);
  assert.deepEqual(s.reverse(backwards), delayed);
  assert.deepEqual(s.reverse([]), []);
  assert.deepEqual(s.reverse([delayed[0]]), [delayed[0]]);
  const timed = s.retime(delayed, 203);
  assert.deepEqual(timed, keys.map((f, i) => ({ ...f, at: [0, 41, 203][i] })));
  assert.deepEqual(delayed.map(f => f.at), [40, 60, 140]);
  assert.equal(s.retime(keys, 10000).at(-1).at, 10000);
  for (const duration of [0, 1, -1, 1.5, 10001, NaN]) fail(() => s.retime(keys, duration));
  fail(() => s.retime([keys[0]], 100));
  fail(() => s.reverse([keys[2], keys[0]]));
  fail(() => s.at([keys[1], keys[1]], 20));
});

test("repeat joins compatible tracks with finite duration and frame budgets", () => {
  const pingPong = s.repeat(keys, 2, true);
  assert.deepEqual(pingPong.map(f => [f.at, f.angle]), [[0, -20], [20, 40], [100, 360], [180, 40], [200, -20]]);
  assert.deepEqual(s.repeat(keys, 4, true), s.repeat(pingPong, 2));
  assert.deepEqual(s.repeat(keys, 1), keys);
  const pair = [s.frame(0), s.frame(100, { angle: 180 })];
  assert.equal(s.repeat(pair, 63, true).length, 64);
  fail(() => s.repeat(pair, 64, true), "too_large");
  fail(() => s.repeat([s.frame(0), s.frame(5001)], 2));
  fail(() => s.repeat(keys, 2));
  fail(() => s.repeat(keys.slice(1), 2, true));
  fail(() => s.repeat([keys[0]], 2));
  fail(() => s.repeat(pair, 2, 1));
  for (const n of [0, 1.5, 65]) fail(() => s.repeat(pair, n, true));
});

test("slider positions snap to discrete steps and native actions carry numbers", async () => {
  const slider = (n, opts) => s.slider("speed", "速度", n, 20, 40, 250, 32, opts);
  const control = slider(0.53, { steps: 4, color: "#236854", stroke: "#DDEBED", enabled: false });
  assert.equal(control.position, 0.5);
  assert.equal(control.steps, 4);
  assert.equal(control.enabled, false);
  assert.equal(control.text, "速度");
  assert.equal(slider(0).steps, 100);
  assert.equal(slider(1, { steps: 10000 }).position, 1);
  assert.equal(slider(0.5, { steps: 1 }).position, 1);
  fail(() => build([control, s.button("speed", "Go", 0, 0, 50, 30)]), "duplicate_id");
  fail(() => s.slider("bad id", "Speed", 0, 0, 0, 20, 20), "invalid_id");
  fail(() => s.slider("speed", "", 0, 0, 0, 20, 20));
  fail(() => slider(0.5, { fill: "#3366DD" }));
  fail(() => slider(0.5, { enabled: 0 }));
  fail(() => build({ ...control, position: 1.1 }));
  fail(() => build({ ...control, steps: 0 }));
  for (const steps of [-1, 0, 0.5, 10001, Infinity, "3"]) fail(() => slider(0.5, { steps }));
  for (const n of [-0.1, 1.1, "0.5", false, NaN, Infinity]) fail(() => slider(n));

  const sdk = app({ event: { type: "action", id: "speed", value: 0.75 } });
  const result = await sdk.run(ctx => {
    if (ctx.event.id === "speed" && typeof ctx.event.value === "number") ctx.state.speed = ctx.event.value;
    return ctx.ui.scene(ctx.scene.slider("speed", "Speed", ctx.state.speed, 0, 0, 220, 36));
  });
  assert.equal(result.view.scene.layers[0].position, 0.75);
  assert.deepEqual(result.state, { speed: 0.75 });
  assert.equal(result.effect, null);
});

test("a real packed PNG becomes metadata only when passed to the extension", async () => {
  const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  const pkg = validatePackage({
    api: 1, name: "Image", id: "example.logo", version: "1.0.0", author: "Studio",
    permissions: ["ui.scene"], assets: { logo: png }, main: "function main() {}"
  });
  const input = createSimulator().input(pkg);
  assert.deepEqual(input.assets, { logo: sprite });
  assert.ok(!JSON.stringify(input).includes(png));
  const adapter = app(input);
  const { assets } = adapter.ctx;
  assert.equal(assets.has("logo"), true);
  assert.equal(assets.has("missing"), false);
  assert.equal(assets.get("missing"), null);
  assert.equal(assets.has("toString"), false);
  assert.deepEqual(assets.list(), [{ name: "logo", width: 1, height: 1 }]);
  assets.list()[0].width = 99;
  assets.get("logo").height = 100;
  assert.deepEqual(assets.get("logo"), { name: "logo", width: 1, height: 1 });
  const rendered = await adapter.run(ctx => ctx.ui.scene(ctx.scene.image("logo", 8, 8, 64, 64, { alt: "Blue" })));
  assert.equal(rendered.view.scene.layers[0].text, "logo");
  assert.ok(!JSON.stringify(rendered).includes(png));
  const denied = app({ extension: { name: "Other", permissions: [] } });
  assert.equal(denied.ctx.scene, undefined);
  for (const fn of [() => denied.ctx.assets.has("logo"), () => denied.ctx.assets.get("logo"),
    () => denied.ctx.assets.list()]) fail(fn, "permission_denied");
});

test("image layers refer to existing assets and combine with animated rotation", () => {
  const { scene, ui } = app();
  const make = opts => scene.image("logo", 10, 20, 80, 30, opts);
  assert.equal(make().fit, "contain");
  assert.equal(make().alt, "");
  for (const fit of ["contain", "cover", "fill"]) {
    const layer = make({ fit, alt: "標誌", frames: keys });
    const view = ui.scene(scene.rotate(layer, 15));
    const result = view.scene.layers[0];
    assert.equal(result.kind, "image");
    assert.equal(result.fit, fit);
    assert.equal(result.alt, "標誌");
    assert.equal(result.frames[1].angle, 55);
  }
  for (const name of ["missing", "logo.png", "../logo", "toString", "constructor"]) {
    fail(() => scene.image(name, 0, 0, 40, 40), "missing_asset");
  }
  fail(() => make({ fit: "stretch" }));
  fail(() => make({ alt: "A\nB" }));
  fail(() => make({ alt: "x".repeat(201) }));
  fail(() => make({ src: "logo" }));
  fail(() => ui.scene({ ...make(), text: "absent" }), "missing_asset");
  fail(() => ui.scene({ ...make(), id: "wrong" }));
});

test("all ten published examples run with and without a packaged logo", () => {
  const names = ["scene.rotate", "scene.at", "scene.retime", "scene.reverse", "scene.repeat", "scene.slider",
    "scene.image", "ctx.assets.get", "ctx.assets.has", "ctx.assets.list"];
  const docs = JSON.parse(read("../reference/ui.json")).filter(row => names.includes(row.name));
  assert.deepEqual(docs.map(d => d.name).sort(), names.sort());
  for (const withLogo of [false, true]) {
    for (const entry of docs) {
      assert.equal(entry.permission, "ui.scene");
      assert.equal(entry.gesture, false);
      assert.equal(entry.description.length, 3);
      const sdk = app({ assets: withLogo ? { logo: sprite } : {} });
      const draw = new Function("ctx", "scene", '"use strict";return (' + entry.example + ");");
      const result = draw(sdk.ctx, sdk.scene);
      assert.notEqual(result, undefined);
      if (entry.name === "scene.image") {
        assert.ok(entry.example.includes("assets/logo.png"));
        assert.equal(result.kind, withLogo ? "image" : "box");
      }
      if (entry.name === "ctx.assets.has") assert.equal(result, withLogo);
      if (entry.name === "ctx.assets.list") assert.equal(result.length, Number(withLogo));
      if (entry.name === "ctx.assets.get") assert.equal(result?.name, withLogo ? "logo" : undefined);
      if (entry.returns.startsWith("LuminaLayer")) sdk.ui.scene(result);
      if (entry.returns === "LuminaFrame[]") sdk.ui.scene(sdk.scene.animate(tile, result));
      if (entry.name === "scene.at") assert.equal(result.angle, 45);
    }
  }
});
