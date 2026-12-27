import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Execute only the repository's layout kit, SDK and published reference examples.
const read = file => readFileSync(join(import.meta.dirname, "..", file), "utf8");
const kit = read("../examples/orbit/lib/layout.js");
const entries = JSON.parse(read("../reference/kit-layout.json"));
const createLumina = new Function(read("scene.js") + "\n" + read("runtime.js") + "\nreturn createLumina;")();
function load(permissions = []) {
  const app = createLumina({
    extension: { name: "Layout", permissions },
    event: { type: "open" }, state: {}, form: {}, storage: {}, locale: "en"
  }, () => assert.fail("Layout must work offline"));
  const layout = new Function("lumina", '"use strict";\n' + kit + "\nreturn layoutKit;")(app.lumina);
  return { app, layout };
}
const { layout: k } = load();
const area = Object.freeze(k.rect(10, 20, 320, 180));
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + " differs from " + b);

test("the kit has a single frozen API and works with real native layers", async () => {
  const { app, layout } = load(["ui.scene"]);
  assert.ok(Object.isFrozen(layout));
  assert.equal(app.lumina.use("kit.layout"), layout);
  assert.deepEqual(app.lumina.libraries(), ["kit.layout"]);
  const start = layout.inset(area, 16, 10);
  const [title, body] = layout.rows(start, [1, 3], 8);
  const cells = layout.grid(body, 3, 2, 6);
  const result = await app.run(ctx => ctx.ui.scene([
    ctx.scene.text("Layout", ...layout.args(title)),
    cells.map((cell, index) => ctx.scene.button("open." + index, index, ...layout.args(cell)))
  ]));
  assert.equal(result.view.scene.layers.length, 7);
  assert.equal(result.view.scene.layers[1].id, "open.0");
  assert.deepEqual(layout.args(result.view.scene.layers.at(-1)), layout.args(cells[5]));
  assert.equal(result.effect, null);
});

test("padding, translation and placement leave inputs intact", () => {
  assert.deepEqual(k.inset(area, 10), k.rect(20, 30, 300, 160));
  assert.deepEqual(k.inset(area, 14, 4), k.rect(24, 24, 292, 172));
  assert.deepEqual(k.move(area, -16, 2), k.rect(-6, 22, 320, 180));
  assert.deepEqual(k.align(area, 20, 40), k.rect(160, 90, 20, 40));
  assert.deepEqual(k.align(area, 80, 60, "right", "bottom"), k.rect(250, 140, 80, 60));
  assert.deepEqual(k.align(area, 80, 60, "left", "top"), k.rect(10, 20, 80, 60));
  assert.deepEqual(k.args(area), [10, 20, 320, 180]);
  assert.notEqual(k.inset(area, 0), area);
});

test("weights reserve the gap first and remain stable across very different scales", () => {
  const expected = [k.rect(10, 20, 204, 180), k.rect(228, 20, 102, 180)];
  for (const pair of [[2, 1], [1e308, 5e307], [2e-300, 1e-300]]) {
    assert.deepEqual(k.columns(area, Object.freeze(pair), 14), expected);
  }
  assert.deepEqual(k.rows(area, [1, 2, 1], 10), [
    k.rect(10, 20, 320, 40), k.rect(10, 70, 320, 80), k.rect(10, 160, 320, 40)
  ]);
  const thirds = k.columns(area, [1, 1, 1]);
  close(thirds[1].width, 320 / 3);
  close(thirds[2].x + thirds[2].width, 330);
  for (let middle = 1; middle <= 190; middle++) {
    const parts = k.columns(k.rect(0, 0, middle + 2, 8), [1, middle, 1]);
    assert.deepEqual(parts.map(r => k.args(r)[2]), [1, middle, 1]);
  }
});

test("row-major grids keep exact one-pixel cells at every supported column count", () => {
  const cells = k.grid(area, 2, 2, 10);
  assert.deepEqual(cells, [
    k.rect(10, 20, 155, 85), k.rect(175, 20, 155, 85),
    k.rect(10, 115, 155, 85), k.rect(175, 115, 155, 85)
  ]);
  for (let n = 1; n <= 192; n++) {
    const strip = k.grid(k.rect(0, 0, n, 1), n, 1);
    assert.equal(strip.length, n);
    assert.ok(strip.every((r, i) => r.x === i && r.width === 1 && r.height === 1));
  }
});

test("wrapping uses actual item widths, nonzero origins and decimal boundaries", () => {
  assert.deepEqual(k.wrap(area, [100, 210, 50, 100], 30, 10), [
    k.rect(10, 20, 100, 30), k.rect(120, 20, 210, 30),
    k.rect(10, 60, 50, 30), k.rect(70, 60, 100, 30)
  ]);
  assert.deepEqual(k.wrap(area, [], 32), []);
  const fraction = k.wrap(k.rect(0, 0, 0.3, 1), [0.1, 0.2], 1);
  assert.equal(fraction[1].y, 0);
  assert.throws(() => k.wrap(area, [321], 16), RangeError);
  assert.throws(() => k.wrap(area, [240, 240], 90, 1), RangeError);
});

test("contain, cover, overlap and hit testing share the same coordinate system", () => {
  const inner = k.fit(area, 1, 1);
  assert.deepEqual(inner, k.rect(80, 20, 180, 180));
  const outer = k.fit(area, 1, 1, "cover");
  assert.deepEqual(outer, k.rect(10, -50, 320, 320));
  assert.deepEqual(k.intersection(outer, area), area);
  assert.deepEqual(k.intersection(inner, area), inner);
  assert.deepEqual(k.fit(area, 32, 9), k.rect(10, 65, 320, 90));
  assert.deepEqual(k.fit(area, 32, 9, "cover"), k.rect(-150, 20, 640, 180));
  const [left, right] = k.columns(area, [1, 1]);
  assert.equal(k.hit(left, 10, 20), true);
  assert.equal(k.hit(left, 170, 20), false);
  assert.equal(k.hit(right, 170, 20), true);
  assert.equal(k.hit(right, 170, 200), false);
  assert.equal(k.intersection(left, right), null);
  assert.equal(k.intersection(left, k.move(right, 1, 0)), null);
  assert.deepEqual(k.intersection(k.move(left, 12, 5), right), k.rect(170, 25, 12, 175));
  const tiny = k.rect(1000, -20, 0.000001, 0.000001);
  assert.deepEqual(k.intersection(tiny, tiny), tiny);
});

test("automatic columns honor both gaps and the maximum, with one column for narrow screens", () => {
  assert.equal(k.autoColumns(50, 100), 1);
  assert.equal(k.autoColumns(319, 100, 10), 2);
  assert.equal(k.autoColumns(320, 100, 10), 3);
  assert.equal(k.autoColumns(0.3, 0.1), 3);
  assert.equal(k.autoColumns(3000, 20), 12);
  assert.equal(k.autoColumns(3000, 20, 5, 8), 8);
  for (let width = 100; width <= 1920; width += 13) {
    const n = k.autoColumns(width, 100, 8, 24);
    const grid = k.grid(k.rect(0, 0, width, 80), n, 1, 8);
    assert.ok(grid.every(c => c.width >= 100));
    assert.ok((n + 1) * 100 + n * 8 > width);
  }
});

test("invalid data, impossible dimensions and oversize batches fail before allocation", () => {
  assert.deepEqual(k.args(k.rect(-1920, -1200, 1920, 1200)), [-1920, -1200, 1920, 1200]);
  for (const f of [
    () => k.rect(null, 0, 8, 9), () => k.rect(0, 0, 0, 1), () => k.rect(1e10, 0, 1, 1),
    () => k.args(k.rect(0, 0, 0.9, 2)), () => k.args(k.rect(0, 1201, 20, 10)),
    () => k.args(k.rect(0, 0, 1921, 10)), () => k.inset(area, 160), () => k.inset(area, -1),
    () => k.move(area, "1", 2), () => k.move(area, 4, Infinity), () => k.hit(area, NaN, 1),
    () => k.align(area, 400, 10), () => k.align(area, 12, 12, "top"),
    () => k.fit(area, 4, 0), () => k.fit(area, 16, 9, "stretch"),
    () => k.autoColumns(300, -10), () => k.autoColumns(300, 30, 10, 193),
    () => k.columns(area, []), () => k.columns(area, [1, 0]), () => k.rows(area, [NaN]),
    () => k.columns(area, Array(2)), () => k.rows(area, [1, 1], 180),
    () => k.grid(area, 1000000000, 1), () => k.grid(area, 16, 13), () => k.grid(area, 1.5, 2),
    () => k.wrap(area, [2, 3], 1, -1), () => k.wrap(area, Array(193), 1)
  ]) assert.throws(f, RangeError);
  assert.throws(() => k.args(null), TypeError);
  assert.throws(() => k.rows(area, "12"), TypeError);
  assert.throws(() => k.wrap(area, {}, 3), TypeError);
});

test("every documented layout example runs independently with no permissions", () => {
  assert.deepEqual(entries.map(e => e.name).sort(), Object.keys(k).map(key => "layoutKit." + key).sort());
  for (const entry of entries) {
    const { name, signature, returns, permission, gesture, description, example } = entry;
    assert.ok(signature.startsWith(name + "("));
    assert.equal(permission, null);
    assert.equal(gesture, false);
    assert.ok(returns && example.includes(name + "("));
    assert.equal(description.length, 3);
    assert.match(description[0], /\p{Script=Han}/u);
    assert.match(description[1], /\p{Script=Han}/u);
    assert.doesNotMatch(description[2], /\p{Script=Han}/u);
    const { layout, app } = load();
    const value = new Function("layoutKit", '"use strict"; return (' + example + ");")(layout);
    assert.notEqual(value, undefined);
    assert.deepEqual(JSON.parse(JSON.stringify(value)), value);
    assert.deepEqual(app.lumina.libraries(), ["kit.layout"]);
  }
});
