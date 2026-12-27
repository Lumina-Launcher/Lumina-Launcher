import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Execute only the SDK, the checked-in curve kit and its published snippets.
const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const code = read("../../examples/orbit/lib/curve.js");
const entries = JSON.parse(read("../../reference/kit-curve.json"));
const createLumina = new Function(read("../scene.js") + "\n" + read("../runtime.js") + "\nreturn createLumina;")();
function host(locale = "en", permissions = []) {
  return createLumina({
    locale, event: { type: "open" }, state: {}, storage: {}, form: {},
    extension: { name: "Orbit", permissions }
  }, () => assert.fail("Curves must work offline"));
}
const sdk = host("en", ["ui.scene"]);
const k = new Function("lumina", '"use strict";\n' + code + "\nreturn curveKit;")(sdk.lumina);
const point = (x, y) => ({ x, y });
const zero = point(0, 0);
const linear = t => t;
const close = (actual, expected, tolerance = 1e-10) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + " differs from " + expected);

test("the frozen kit registers once and supplies host-ready native displacement frames", async () => {
  assert.ok(Object.isFrozen(k));
  assert.equal(sdk.lumina.use("kit.curve"), k);
  assert.deepEqual(sdk.lumina.libraries(), ["kit.curve"]);
  assert.deepEqual(host().lumina.libraries(), []);
  const center = point(180, 112);
  const path = k.orbit(center, 120, 66, 360, -35);
  const offset = k.offset(path, center);
  const frames = sdk.scene.sample(2400, offset, { steps: 40 });
  const output = await sdk.run(ctx => ctx.ui.scene([
    ctx.scene.circle(center.x, center.y, 9, { frames })
  ], { width: 360, height: 224 }));
  const keys = output.view.scene.layers[0].frames;
  assert.equal(keys.length, 41);
  for (const [i, frame] of keys.entries()) {
    assert.equal(frame.at, i * 60);
    const position = path(i / 40);
    close(center.x + frame.dx, position.x);
    close(center.y + frame.dy, position.y);
  }
  assert.equal(output.effect, null);
  assert.throws(() => sdk.scene.sample(120, k.offset(t => point(t * 2000, 0))), { code: "invalid_argument" });
});

test("mix interpolates, extrapolates and keeps endpoints even across very different magnitudes", () => {
  assert.equal(k.mix(-8, 12, 0.25), -3);
  assert.equal(k.mix(10, 20, -100), -990);
  assert.equal(k.mix(10, 20, 100), 1010);
  assert.equal(k.mix(1e6, 1e-12, 1), 1e-12);
  assert.equal(k.mix(-1e-12, -1e6, 0), -1e-12);
  const values = [0, 10, 18];
  const stops = k.stops(values);
  values[1] = 100;
  assert.equal(stops(0.25), 5);
  assert.equal(stops(0.5), 10);
  assert.equal(stops(0.75), 14);
  assert.equal(stops(1), 18);
});

test("steps and stops hit every exact boundary without advancing the previous floating-point value", () => {
  // For example, (15 / 22) * 22 rounds down to 14.999999999999998.
  const sample = new Float64Array(1);
  const bits = new BigUint64Array(sample.buffer);
  for (let n = 1; n <= 256; n++) {
    const end = k.steps(n), start = k.steps(n, "start");
    const values = Array.from({ length: n + 1 }, (_, i) => i % 2 ? 1e6 : 1e-12);
    const stops = n < 256 ? k.stops(values) : null;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      assert.equal(end(t), t);
      assert.equal(start(t), Math.min(n, i + 1) / n);
      if (stops) assert.equal(stops(t), values[i]);
      if (i) {
        sample[0] = t;
        bits[0]--;
        assert.equal(end(sample[0]), (i - 1) / n);
        assert.equal(start(sample[0]), i / n);
      }
    }
  }
});

test("cubicBezier inverts elapsed time, handles flat tangents and allows overshoot", () => {
  const slowStart = k.cubicBezier(0, 1 / 3, 0, 2 / 3);
  const slowEnd = k.cubicBezier(1, 1 / 3, 1, 2 / 3);
  const flatMiddle = k.cubicBezier(1, 1 / 3, 0, 2 / 3);
  for (const x of [0, Number.EPSILON, 0.12, 0.5 - Number.EPSILON, 0.5, 0.5 + Number.EPSILON,
    0.94, 1 - Number.EPSILON, 1]) {
    close(slowStart(x), Math.cbrt(x), 1e-12);
    close(slowEnd(x), 1 - Math.cbrt(1 - x), 1e-12);
    close(flatMiddle(x), 0.5 + Math.cbrt((x - 0.5) / 4), 1e-12);
  }
  const value = (a, b, t) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
  // Pick x2 so that x(0.5 - h) = 0.5 even when x2 is below machine epsilon.
  for (const h of [1e-4, 1e-5, 1e-6, 1e-7]) {
    const s = 0.5 - h;
    const x2 = 4 * h ** 3 / (3 * s ** 2 * (1 - s));
    close(k.cubicBezier(1, 1 / 3, x2, 2 / 3)(0.5), s, 1e-12);
  }
  for (const controls of [[0.42, 0, 0.58, 1], [0, -50, 1, 50], [0.85, 2, 0.15, -1], [1, 1, 0, 0]]) {
    const [x1, y1, x2, y2] = controls;
    const ease = k.cubicBezier(...controls);
    for (let i = 0; i <= 128; i++) {
      const t = i / 128;
      close(ease(value(x1, x2, t)), value(y1, y2, t), 1e-9);
    }
  }
  assert.ok(k.cubicBezier(0.5, 2, 0.5, 2)(0.5) > 1);
});

test("spring, decay and bounce preserve endpoints and their expected intermediate shapes", () => {
  for (const cycles of [0.1, 1, 1.5, 16]) for (const damping of [0, 6, 60]) {
    const spring = k.spring(cycles, damping);
    assert.equal(spring(0), 0);
    assert.equal(spring(1), 1);
    assert.ok(Number.isFinite(spring(0.25)));
  }
  close(k.spring(1, 0)(0.5), 2.5);
  close(k.spring(1, 4)(0.5), 1 + Math.exp(-2) + Math.exp(-4) / 2);
  close(k.decay(Math.log(4))(0.5), 2 / 3);
  for (const rate of [0, Number.MIN_VALUE, 1e-14, 5, 60]) {
    const decay = k.decay(rate);
    let last = 0;
    for (let i = 0; i <= 100; i++) {
      const t = i / 100, value = decay(t);
      assert.ok(value >= last && value <= 1);
      if (rate < 1e-12) close(value, t, 1e-13);
      last = value;
    }
    assert.equal(last, 1);
  }
  const bounce = k.bounce(1, 0.5);
  assert.equal(bounce(0.25), 0.25);
  assert.equal(bounce(0.5), 1);
  assert.equal(bounce(0.75), 0.75);
  for (let i = 1; i <= 12; i++) for (const retention of [0.1, 0.5, 0.95]) {
    const curve = k.bounce(i, retention);
    assert.equal(curve(0), 0);
    assert.equal(curve(1), 1);
    for (let j = 0; j <= 128; j++) assert.ok(curve(j / 128) >= 0 && curve(j / 128) <= 1);
  }
});

test("custom curves reverse, mirror and chain with normalized local progress", () => {
  const square = t => t * t, out = k.reverse(square), pulse = k.mirror(square);
  close(out(0.25), 0.4375);
  close(pulse(0.25), 0.25);
  close(pulse(0.5), 1);
  close(pulse(0.75), 0.25);
  for (const split of [0.001, 0.4, 0.5, 0.999]) {
    const both = k.chain(square, out, split);
    close(both(0), 0);
    close(both(split / 2), split / 4);
    close(both(split), split);
    close(both((1 + split) / 2), split + (1 - split) * 0.75);
    close(both(1), 1);
  }
  const order = [];
  const joined = k.chain(t => { order.push("first"); return t; }, t => { order.push("second"); return t; });
  assert.equal(joined(0.25), 0.25);
  assert.equal(joined(0.5), 0.5);
  assert.deepEqual(order, ["first", "second"]);
  const composed = k.mirror(k.reverse(k.chain(k.decay(3), k.spring())));
  for (let i = 0; i <= 64; i++) close(composed(i / 64), composed(1 - i / 64));
  for (const value of [NaN, Infinity, 1000001, "one"]) assert.throws(() => k.reverse(() => value)(0.1), RangeError);
  assert.throws(() => k.chain(linear, null), TypeError);
  assert.throws(() => k.mirror(0), TypeError);
});

test("wave and orbit use degrees, signed travel and exact closure for whole turns", () => {
  close(k.wave()(0.25), 1);
  close(k.wave(-1)(0.25), -1);
  close(k.wave(2, 90)(0.25), -1);
  const center = point(120, 80);
  const ellipse = k.orbit(center, 40, 20, -180, 90);
  center.y = -10;
  close(ellipse(0).y, 100);
  close(ellipse(0.5).x, 160);
  close(ellipse(1).y, 60);
  for (const cycles of [-64, -1, 0, 1, 64]) for (const start of [-1e6, 0, 17, 1e6]) {
    const path = k.orbit(zero, 1e6, 1e6, cycles * 360, start);
    const wave = k.wave(cycles, start);
    assert.deepEqual(path(0), path(1));
    assert.equal(wave(0), wave(1));
    for (let i = 0; i <= 32; i++) {
      const p = path(i / 32);
      close(Math.hypot(p.x, p.y), 1e6, 1e-8);
      close(wave(i / 32), p.y / 1e6);
    }
  }
});

test("quadratic and cubic paths agree with polynomial samples and copy their points", () => {
  const a = point(-1, 2), b = point(5, 7), c = point(11, -4), d = point(8, 19);
  const first = { ...a };
  const quadratic = k.quadratic(first, b, c);
  const cubic = k.cubic(first, b, c, d);
  first.x = 200;
  for (const axis of ["x", "y"]) for (let i = 0; i <= 100; i++) {
    const t = i / 100, u = 1 - t;
    close(quadratic(t)[axis], u ** 2 * a[axis] + 2 * t * u * b[axis] + t ** 2 * c[axis]);
    close(cubic(t)[axis], u ** 3 * a[axis] + 3 * t * u ** 2 * b[axis] + 3 * u * t ** 2 * c[axis] + t ** 3 * d[axis]);
  }
});

test("polyline follows total distance, skips duplicates and feeds offsets from either anchor", () => {
  const corners = [point(1, 2), point(1, 2), point(4, 2), point(4, 2), point(4, 6)];
  const path = k.polyline(corners);
  corners[2].x = -10;
  assert.deepEqual(path(3 / 7), point(4, 2));
  assert.deepEqual(path(0.5), point(4, 2.5));
  assert.deepEqual(k.offset(path)(0.5), { dx: 3, dy: 0.5 });
  const anchor = point(2, 5);
  const relative = k.offset(path, anchor);
  anchor.x = 100;
  assert.deepEqual(relative(1), { dx: 2, dy: 1 });
  const fixed = k.polyline(Array(256).fill(point(12, 34)));
  fixed(0).x = 90;
  for (const t of [0, 0.4, 1]) assert.deepEqual(fixed(t), point(12, 34));
  assert.throws(() => k.offset({}), TypeError);
  assert.throws(() => k.offset(() => point(0, Infinity)), RangeError);
});

test("out-of-range inputs fail at creation or sampling instead of producing invalid poses", () => {
  const curves = [k.stops([0, 1]), k.cubicBezier(0, 0, 1, 1), k.spring(), k.decay(), k.bounce(), k.steps(3),
    k.reverse(linear), k.mirror(linear), k.chain(linear, linear), k.wave(), k.orbit(zero, 1),
    k.quadratic(zero, zero, zero), k.cubic(zero, zero, zero, zero), k.polyline([zero, zero]), k.offset(() => zero)];
  for (const sample of curves) for (const v of [-Number.EPSILON, 1 + Number.EPSILON, Infinity, NaN, "0.5", null])
    assert.throws(() => sample(v), RangeError);
  for (const call of [
    () => k.mix(1e6 + 1, 0, 0), () => k.mix(0, 1, 101), () => k.stops([1]), () => k.stops(Array(257).fill(0)),
    () => k.stops([1, Infinity]), () => k.cubicBezier(-0.1, 0, 1, 1), () => k.cubicBezier(0, -51, 1, 1),
    () => k.spring(0), () => k.spring(17), () => k.spring(1, 61), () => k.decay(-1), () => k.decay(61),
    () => k.bounce(0), () => k.bounce(1.5), () => k.bounce(13), () => k.bounce(1, 0.96),
    () => k.steps(0), () => k.steps(257), () => k.steps(2, "middle"), () => k.steps(2.5),
    () => k.chain(linear, linear, 0), () => k.chain(linear, linear, 1), () => k.wave(65), () => k.wave(1, -1e6 - 1),
    () => k.orbit(zero, -1), () => k.orbit(zero, 1, 1, 23041), () => k.orbit(zero, 1, 1, 1, Infinity),
    () => k.quadratic(zero, point(NaN, 1), zero), () => k.cubic(zero, zero, point(1, 1000001), zero),
    () => k.polyline([zero]), () => k.polyline(Array(257).fill(zero))
  ]) assert.throws(call, RangeError);
  assert.throws(() => k.orbit(null, 1), TypeError);
});

test("all 16 methods have trilingual references and independent, numerically verified snippets", () => {
  const expected = {
    mix: 60, stops: 70, cubicBezier: 0.5, spring: 1 + 2 * Math.exp(-3) / Math.PI - Math.exp(-6) / 2,
    decay: 1 / (1 + Math.exp(-2.5)), bounce: 0.75, steps: 0.5, reverse: 0.75, mirror: 0.25, chain: 0.85, wave: -1,
    orbit: point(120, 100), quadratic: point(5, 5), cubic: point(10, 15), polyline: point(3, 0.5), offset: { dx: 20, dy: -10 }
  };
  assert.deepEqual(Object.keys(k).sort(), Object.keys(expected).sort());
  assert.deepEqual(entries.map(row => row.name).sort(), Object.keys(k).map(name => "curveKit." + name).sort());
  for (const row of entries) {
    const target = expected[row.name.split(".")[1]];
    assert.ok(row.signature.startsWith(row.name + "(") && row.example.includes(row.name));
    assert.ok(row.returns);
    assert.equal(row.permission, null);
    assert.equal(row.gesture, false);
    assert.equal(row.description.length, 3);
    assert.match(row.description[0], /\p{Script=Han}/u);
    assert.match(row.description[1], /\p{Script=Han}/u);
    assert.doesNotMatch(row.description[2], /\p{Script=Han}/u);
    const run = new Function("lumina", '"use strict";\n' + code + "\nreturn (" + row.example + ");");
    for (const locale of ["zh-CN", "zh-TW", "en"]) {
      const value = run(host(locale).lumina);
      if (typeof target === "number") close(value, target);
      else for (const key of Object.keys(target)) close(value[key], target[key]);
    }
  }
});
