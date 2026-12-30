import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

// Run only this repository's native SDK, local library and fixed documentation examples.
const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const code = read("../../examples/workbench/lib/timeline.js").replaceAll("\r\n", "\n");
const reference = JSON.parse(read("../../reference/kit-timeline.json"));
const runtime = new Function(read("../scene.js") + "\n" + read("../runtime.js") + "\nreturn createLumina;")();
const load = new Function("lumina", "scene", '"use strict";\n' + code + "\nreturn timelineKit;");
function host(native = false, locale = "en", reducedMotion = false) {
  return runtime({
    locale, reducedMotion, event: { type: "open" }, state: {}, storage: {}, form: {},
    assets: { stamp: { width: 16, height: 16 } },
    extension: { name: "Timeline", permissions: native ? ["ui.scene"] : [] }
  }, () => assert.fail("No host requests during animation setup"));
}
const sdk = host(true), { scene } = sdk;
const kit = load(sdk.lumina, scene);
const track = n => Array.from({ length: n }, (_, at) => ({ at, dx: at }));
const times = frames => frames.map(k => k.at);
const close = (a, b, tolerance = 1e-10) => assert.ok(Math.abs(a - b) <= tolerance, a + " differs from " + b);
const simple = Object.freeze([Object.freeze({ at: 0, dx: 0 }), Object.freeze({ at: 400, dx: 80 })]);

test("the MIT script registers one immutable local kit and data methods work without ui.scene", () => {
  assert.ok(code.includes(read("../LICENSE").trim().replaceAll("\r\n", "\n")));
  assert.ok(Object.isFrozen(kit));
  assert.equal(sdk.lumina.use("kit.timeline"), kit);
  assert.deepEqual(sdk.lumina.libraries(), ["kit.timeline"]);
  const plain = host();
  const local = load(plain.lumina, plain.scene);
  assert.deepEqual(local.lane("dy", [[40, 5]]), [scene.frame(40, { dy: 5 })]);
  assert.throws(() => local.apply([], []), { code: "permission_denied" });
});

test("lane uses native bounds and defaults and rejects malformed or oversized input", () => {
  for (const [name, low, high] of [
    ["dx", -1920, 1920], ["dy", -1200, 1200], ["opacity", 0, 1], ["scale", 0.01, 3], ["angle", -3600, 3600]
  ]) {
    const frames = kit.lane(name, [[0, low], [10000, high]]);
    assert.deepEqual(frames, [scene.frame(0, { [name]: low }), scene.frame(10000, { [name]: high })]);
    for (const n of [low - 0.01, high + 0.01, NaN, Infinity, "1", undefined])
      assert.throws(() => kit.lane(name, [[0, n]]), RangeError);
  }
  for (const pairs of [[], [[-1, 1]], [[0.5, 1]], [[10001, 1]], [[1, 1], [1, 2]], [[25, 1], [20, 1]], Array(1e6)])
    assert.throws(() => kit.lane("dx", pairs), RangeError);
  for (const pairs of [null, {}, [[5]], [[10, 0, 4]], Array(1)]) assert.throws(() => kit.lane("dx", pairs), TypeError);
  assert.throws(() => kit.lane("rotation", [[0, 0]]), TypeError);
  assert.throws(() => kit.sampleAt([{ at: 0, typo: true }], [0]), TypeError);
  assert.throws(() => kit.sampleAt([null], [0]), TypeError);
});

test("overlay keeps all key times, adds displacement and angles, and samples simultaneous products", () => {
  const base = [{ at: 0, dx: 10, angle: 20 }, { at: 500, dx: 50, angle: 360 }];
  const fade = kit.lane("opacity", [[100, 0], [300, 1]]);
  const offset = [{ at: 0, dx: -10, angle: 5, scale: 0.5 }];
  const result = kit.overlay([base, fade, offset]);
  assert.deepEqual(times(result), [0, 100, 300, 500]);
  assert.deepEqual(result[1], scene.frame(100, { dx: 8, angle: 93, opacity: 0, scale: 0.5 }));
  assert.deepEqual(result[3], scene.frame(500, { dx: 40, angle: 365, opacity: 1, scale: 0.5 }));
  const a = [{ at: 0, opacity: 0, scale: 1 }, { at: 1000, opacity: 1, scale: 2 }];
  const b = [{ at: 0, opacity: 1, scale: 2 }, { at: 1000, opacity: 0, scale: 1 }];
  const both = kit.overlay([a, b]);
  assert.ok(both.length > 2 && both.length <= 64);
  for (let ms = 0; ms <= 1000; ms += 5) {
    const t = ms / 1000, pose = scene.at(both, ms);
    close(pose.scale, (1 + t) * (2 - t), 0.001);
    close(pose.opacity, t * (1 - t), 0.001);
  }
  // Valid endpoint products can hide an illegal scale in the middle.
  assert.throws(() => kit.overlay([kit.lane("scale", [[0, 1], [100, 3]]),
    kit.lane("scale", [[0, 3], [100, 1]])]), RangeError);
  for (const [key, value] of [["angle", 1801], ["scale", 0.09], ["dx", -1000], ["dy", 610]]) {
    const one = [{ at: 0, [key]: value }];
    assert.throws(() => kit.overlay([one, one]), RangeError);
  }
});

test("blend mixes held endpoints and multiple turns without taking the shortest angle", () => {
  const first = [{ at: 100, angle: 720, scale: 2 }, { at: 200, angle: 1080, scale: 1.5 }];
  const second = [{ at: 0, angle: -720 }, { at: 300, angle: 0 }];
  for (const weight of [0, 0.25, 0.5, 1]) {
    const mixed = kit.blend(first, second, weight);
    assert.deepEqual(times(mixed), [0, 100, 200, 300]);
    for (const ms of [0, 80, 150, 240, 300]) {
      const a = scene.at(first, ms), b = scene.at(second, ms), actual = scene.at(mixed, ms);
      for (const prop of Object.keys(a)) close(actual[prop], a[prop] * (1 - weight) + b[prop] * weight);
    }
  }
  for (const weight of [NaN, -0.1, 1.1]) assert.throws(() => kit.blend(first, second, weight), RangeError);
});

test("slice, hold and bridge preserve interior timing and leave source poses untouched", () => {
  const section = kit.slice(simple, 100, 300);
  assert.deepEqual(section, [scene.frame(0, { dx: 20 }), scene.frame(200, { dx: 60 })]);
  const padded = kit.slice([{ at: 70, dy: 2 }, { at: 120, dy: 10 }], 20, 140);
  assert.deepEqual(times(padded), [0, 50, 100, 120]);
  assert.deepEqual(padded.map(k => k.dy), [2, 2, 10, 10]);
  const paused = kit.hold(simple, 200, 50);
  assert.deepEqual(times(paused), [0, 200, 250, 450]);
  for (const ms of [0, 30, 200, 219, 250, 312, 450]) {
    const source = ms <= 200 ? ms : ms <= 250 ? 200 : ms - 50;
    close(scene.at(paused, ms).dx, scene.at(simple, source).dx);
  }
  assert.deepEqual(times(kit.hold(simple, 0, 20)), [0, 20, 420]);
  assert.deepEqual(times(kit.hold(simple, 400, 20)), [0, 400, 420]);
  const next = [{ at: 800, dx: -80 }, { at: 900, dx: 25 }];
  const joined = kit.bridge(simple, next, 50);
  assert.deepEqual(times(joined), [0, 400, 450, 550]);
  close(scene.at(joined, 425).dx, 0);
  joined[2].dx = 123;
  assert.equal(next[0].dx, -80);
  for (const bad of [() => kit.slice(simple, 2, 2), () => kit.slice(simple, 4, 2),
    () => kit.hold(simple, 401, 1), () => kit.hold(simple, 10, 0), () => kit.hold(simple, 200, 9601),
    () => kit.bridge(simple, next, 0), () => kit.bridge(simple, next, 9501)]) assert.throws(bad, RangeError);
});

test("warp uses rounded millisecond progress and sampleAt retains arbitrary requested times", () => {
  const result = kit.warp(simple, t => t * t, 4);
  assert.deepEqual(times(result), [0, 100, 200, 300, 400]);
  assert.deepEqual(result.map(f => f.dx), [0, 5, 20, 45, 80]);
  assert.equal(kit.warp(simple, t => t).length, 13);
  const original = [{ at: 60, dx: 0 }, { at: 62, dx: 50 }, { at: 65, dx: -10 }];
  const seen = [];
  const baked = kit.warp(original, t => { seen.push(t); return 1 - t; }, 3);
  assert.deepEqual(seen, [0, 0.4, 0.6, 1]);
  assert.deepEqual(times(baked), [60, 62, 63, 65]);
  assert.deepEqual(baked.map(k => k.dx), [-10, 30, 50, 0]);
  const samples = kit.sampleAt(original, [0, 61, 62, 64, 10000]);
  assert.deepEqual(times(samples), [0, 61, 62, 64, 10000]);
  for (const key of samples) close(key.dx, scene.at(original, key.at).dx);
  assert.throws(() => kit.warp(simple, "ease"), TypeError);
  for (const fn of [() => NaN, () => -0.1, () => 1.01, () => "0.1"])
    assert.throws(() => kit.warp(simple, fn), RangeError);
  for (const steps of [0, 1.5, 6, 64, null]) assert.throws(() => kit.warp(original, t => t, steps), RangeError);
  assert.throws(() => kit.warp(track(1), t => t), RangeError);
  for (const stamps of [[2, 1], [], [1, 1], [2.5], [10001], Array(65)])
    assert.throws(() => kit.sampleAt(simple, stamps), RangeError);
});

test("simplify bounds each channel independently and keeps endpoints even on a constant track", () => {
  const keys = Array.from({ length: 64 }, (_, i) => ({ at: i * 10, dx: i * 2, dy: Math.sin(i / 5) * 8,
    scale: 1 + Math.cos(i / 7) / 2, opacity: i / 63, angle: i * 5 }));
  const tolerance = { dx: 0, dy: 0.45, scale: 0.025, opacity: 0.01, angle: 0.01 };
  const compact = kit.simplify(keys, tolerance);
  assert.ok(compact.length > 2 && compact.length < keys.length / 2);
  assert.deepEqual(compact[0], keys[0]);
  assert.deepEqual(compact.at(-1), keys.at(-1));
  for (let ms = 0; ms <= 630; ms++) {
    const expected = scene.at(keys, ms), actual = scene.at(compact, ms);
    for (const p of Object.keys(tolerance)) close(actual[p], expected[p], tolerance[p] + 1e-10);
  }
  assert.equal(kit.simplify(track(1)).length, 1);
  assert.equal(kit.simplify(track(3)).length, 2);
  assert.deepEqual(times(kit.simplify([{ at: 7 }, { at: 8 }, { at: 9 }])), [7, 9]);
  assert.equal(kit.simplify([{ at: 0 }, { at: 20, angle: 1 }, { at: 40 }], { dx: 10 }).length, 3);
  for (const value of [-0.01, Infinity, NaN]) assert.throws(() => kit.simplify(keys, { dy: value }), RangeError);
  assert.throws(() => kit.simplify(keys, { at: 10 }), TypeError);
  assert.throws(() => kit.simplify(keys, null), TypeError);
});

test("pivot keeps a translated offset anchor fixed at keys even for clockwise rotation and scale", () => {
  const x = -40, y = 18;
  const turns = [{ at: 0, angle: -130, scale: 0.5 }, { at: 413, angle: 219, scale: 1.5, dx: 20, dy: -3 }];
  const keys = kit.pivot(turns, x, y);
  assert.ok(keys.length > turns.length);
  for (const [i, key] of keys.entries()) {
    const angle = key.angle * Math.PI / 180;
    const original = scene.at(turns, key.at);
    close(key.dx + key.scale * (x * Math.cos(angle) - y * Math.sin(angle)), x + original.dx);
    close(key.dy + key.scale * (x * Math.sin(angle) + y * Math.cos(angle)), y + original.dy);
    if (i) assert.ok(Math.abs(key.angle - keys[i - 1].angle) <= 15 + 1e-9);
  }
  assert.deepEqual(kit.pivot([{ at: 0, angle: 90 }], -40, 0), [scene.frame(0, { angle: 90, dx: -40, dy: 40 })]);
  assert.deepEqual(times(kit.pivot([{ at: 0 }, { at: 3, angle: 30 }], 1, 1)), [0, 1, 2, 3]);
  assert.deepEqual(times(kit.pivot(turns, 0, 0)), [0, 413]);
  assert.throws(() => kit.pivot([{ at: 0 }, { at: 1, angle: 16 }], x, y), RangeError);
  assert.throws(() => kit.pivot([{ at: 0 }, { at: 300, angle: 1000 }], x, y), RangeError);
  assert.throws(() => kit.pivot([{ at: 0, angle: 180 }], 1500, 0), RangeError);
  assert.throws(() => kit.pivot([{ at: 0 }], 0, -1201), RangeError);
});

test("cascade ties symmetric pairs, preserves layer order and makes independent copies", () => {
  for (const [count, order, expected] of [
    [4, "center", [20, 0, 0, 20]], [5, "center", [40, 20, 0, 20, 40]],
    [4, "edges", [0, 20, 20, 0]], [5, "edges", [0, 20, 40, 20, 0]],
    [3, "reverse", [40, 20, 0]], [3, undefined, [0, 20, 40]]
  ]) {
    const copies = kit.cascade(simple, count, 20, order);
    assert.deepEqual(copies.map(t => t[0].at), expected);
    copies[0][0].dx = 55;
    assert.equal(copies[1][0].dx, 0);
    assert.equal(simple[0].dx, 0);
  }
  assert.throws(() => kit.cascade(simple, 2, 1, "sideways"), TypeError);
  for (const [n, gap] of [[0, 0], [193, 0], [1.5, 0], [2, -1], [2, 9601]])
    assert.throws(() => kit.cascade(simple, n, gap), RangeError);
});

test("the three-card example renders all locales with and without reduced motion", async () => {
  const source = "function main(ctx) {\n  const k = timelineKit;\n  const enter = k.overlay([\n    k.warp(k.lane(\"dy\", [[0, 32], [480, 0]]), t => 1 - (1 - t) ** 3),\n    k.lane(\"opacity\", [[0, 0], [240, 1]])\n  ]);\n  const cards = [0, 1, 2].map(i => scene.box(40 + 120 * i, 60, 100, 70, { fill: \"#27736B\", radius: 16 }));\n  return ui.scene(k.apply(cards, k.cascade(enter, 3, 70, \"center\"), ctx.motion.reduced),\n    { width: 480, height: 240 });\n}";
  const build = new Function("ui", "scene", "lumina", '"use strict";\n' + code + "\n" + source + "\nreturn main;");
  for (const locale of ["zh-CN", "zh-TW", "en"]) for (const reduced of [false, true]) {
    const runtime = host(true, locale, reduced);
    const out = await runtime.run(build(runtime.ui, runtime.scene, runtime.lumina));
    const cards = out.view.scene.layers;
    assert.deepEqual(cards.map(c => c.frames.length), reduced ? [1, 1, 1] : [13, 13, 13]);
    assert.deepEqual(cards.map(c => c.frames[0].at), reduced ? [0, 0, 0] : [70, 0, 70]);
    for (const [i, c] of cards.entries()) {
      assert.deepEqual(c.frames.at(-1), scene.frame(reduced ? 0 : i === 1 ? 480 : 550));
      if (!reduced) assert.deepEqual(c.frames[6], scene.frame(i === 1 ? 240 : 310, { dy: 4 }));
    }
  }
});

test("apply flattens layers, composes existing motion and rejects unsupported rotation or missing assets", () => {
  const old = scene.box(10, 20, 80, 40, { frames: [scene.frame(0, { dy: 5 })] });
  const layer = scene.image("stamp", 12, 30, 45, 45);
  const at = [{ at: 100, dy: 20, angle: 90 }];
  const keys = kit.apply([[old, false], null, [layer]], [at, at]);
  assert.deepEqual(keys[0].frames.at(-1), scene.frame(100, { dy: 25, angle: 90 }));
  assert.equal(old.frames[0].dy, 5);
  assert.equal(layer.frames.length, 0);
  assert.equal(sdk.ui.scene(keys).scene.layers.length, 2);
  assert.deepEqual(kit.apply(old, [at], true)[0].frames, [scene.frame(0, { dy: 25, angle: 90 })]);
  for (const l of [scene.text("Hi", 0, 0, 40, 20), scene.button("test", "Hi", 0, 0, 40, 20),
    scene.input("name", "Name", 0, 0, 40, 20), scene.toggle("flag", "Flag", true, 0, 0, 40, 20),
    scene.slider("speed", "Speed", 0.5, 0, 0, 40, 20)]) {
    assert.throws(() => kit.apply(l, [at]), RangeError);
  }
  const button = scene.button("test", "Hi", 0, 0, 40, 20);
  assert.throws(() => kit.apply({ ...button, id: "42" }, [at]), { code: "invalid_id" });
  assert.throws(() => kit.apply({ ...layer, text: "missing" }, [at]), { code: "missing_asset" });
  assert.throws(() => kit.apply({ ...old, x: NaN }, [at]), { code: "invalid_argument" });
  assert.throws(() => kit.apply(Array(193).fill(old), [at]), { code: "too_large" });
  assert.throws(() => kit.apply(old, [at], 1), TypeError);
  assert.throws(() => kit.apply([old, old], [at]), RangeError);
});

test("all composition paths reject excess time and frame budgets before producing an invalid scene", () => {
  const full = track(64);
  const later = full.map(f => ({ ...f, at: f.at + 1 }));
  assert.equal(kit.overlay([full]).length, 64);
  assert.throws(() => kit.overlay(Array(17).fill(simple)), RangeError);
  assert.throws(() => kit.overlay([full, later]), RangeError);
  assert.throws(() => kit.blend(full, later, 0.5), RangeError);
  assert.throws(() => kit.slice(later, 0, 80), RangeError);
  assert.throws(() => kit.hold(full, 15, 20), RangeError);
  assert.throws(() => kit.bridge(full, simple, 30), RangeError);
  assert.throws(() => kit.cascade(full, 13, 10), RangeError);
  const one = scene.circle(30, 30, 10);
  const layers = kit.apply(Array(12).fill(one), kit.cascade(full, 12, 10));
  assert.equal(sdk.ui.scene(layers).scene.layers.flatMap(l => l.frames).length, 768);
  assert.throws(() => kit.apply(Array(13).fill(one), Array(13).fill(full)), RangeError);
  const still = kit.apply(Array(13).fill(one), Array(13).fill(full), true);
  assert.ok(still.every(l => l.frames.length === 1 && l.frames[0].at === 0 && l.frames[0].dx === 63));
  assert.equal(kit.cascade(track(4), 192, 0).length, 192);
});

test("all twelve trilingual references link to existing methods and run independently as published", () => {
  const examples = {
    lane: f => times(f), overlay: f => times(f), blend: f => f[0].dx, slice: f => f.map(k => k.dx),
    hold: f => times(f), bridge: f => times(f), warp: f => f[2].angle, sampleAt: f => f.map(k => k.dx),
    simplify: f => f.length, pivot: f => [f.at(-1).dx, f.at(-1).dy], cascade: f => f.map(k => k[0].at),
    apply: f => f[0].frames.map(k => k.opacity)
  };
  const expected = {
    lane: [0, 240], overlay: [0, 160, 400], blend: 20, slice: [20, 60], hold: [0, 100, 180, 380],
    bridge: [100, 180, 300], warp: 45, sampleAt: [0, 50, 100], simplify: 2, pivot: [-40, 40],
    cascade: [70, 0, 70], apply: [0, 1]
  };
  const names = new Set(readdirSync(new URL("../../reference/", import.meta.url))
    .filter(name => name.endsWith(".json") && name !== "contract.json").flatMap(name => JSON.parse(read("../../reference/" + name)).map(r => r.name)));
  const localized = labels => {
    assert.equal(labels.length, 3);
    assert.match(labels[0], /\p{Script=Han}/u);
    assert.match(labels[1], /\p{Script=Han}/u);
    assert.doesNotMatch(labels[2], /\p{Script=Han}/u);
  };
  assert.deepEqual(Object.keys(kit).sort(), Object.keys(expected).sort());
  assert.deepEqual(reference.map(r => r.name).sort(), Object.keys(kit).map(n => "timelineKit." + n).sort());
  for (const row of reference) {
    const method = row.name.split(".")[1];
    assert.equal(row.signature, row.name + "(" + row.params.map(p => p.name + (p.optional ? "?" : "")).join(", ") + ")");
    assert.equal(row.gesture, false);
    assert.equal(row.permission, method === "apply" ? "ui.scene" : null);
    assert.ok(row.example.includes(row.name));
    assert.ok(row.related.length >= 1 && row.related.length <= 4 && row.related.every(k => k !== row.name && names.has(k)));
    assert.ok(row.errors.includes("TypeError") && row.errors.includes("RangeError"));
    for (const p of row.params) {
      assert.ok(p.type.length > 0 && typeof p.optional === "boolean");
      localized(p.description);
    }
    localized(row.description);
    localized(row.result);
    const run = new Function("ctx", "scene", "lumina", '"use strict";\n' + code + "\nreturn (" + row.example + ");");
    for (const locale of ["zh-CN", "zh-TW", "en"]) {
      const instance = host(row.permission === "ui.scene", locale);
      const result = run(instance.ctx, instance.scene, instance.lumina);
      assert.deepEqual(examples[method](result), expected[method], row.name);
    }
  }
});
