import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// Only execute the SDK and literal examples checked into this repository.
const read = path => readFileSync(join(import.meta.dirname, "..", path), "utf8");
const { createScene, createLumina } = new Function(
  read("scene.js") + "\n" + read("runtime.js") + "\nreturn { createScene, createLumina };"
)();
const { scene: s, build } = createScene("Graphics");
const reject = (fn, code = "invalid_argument") => assert.throws(fn, { code });
const field = (id, opts) => s.input(id, "Search", 16, 10, 240, 40, opts);
const toggle = (id, checked = true, opts) => s.toggle(id, "Alerts", checked, 16, 60, 240, 40, opts);
const commands = n => [["M", 0, 0], ...Array.from({ length: n - 1 }, (_, i) => ["L", i % 80, i % 40])];
const path = data => s.path(data, 20, 20, 80, 40);
const count = layer => layer.text.match(/[MLQCZ]/g).length;

function app(options = {}) {
  return createLumina({
    locale: "en", extension: { name: "Graphics", permissions: ["ui.scene"] },
    event: { type: "open" }, state: {}, form: {}, storage: {}, ...options
  }, () => assert.fail("Unexpected transport request"));
}

test("all 12 native graphics and control examples compose in three locales with ui.scene alone", async () => {
  const names = ["input", "toggle", "path", "line", "polyline", "polygon",
    "ellipse", "star", "arc", "ring", "progress", "sparkline"].map(key => "scene." + key);
  const docs = JSON.parse(read("../reference/ui.json")).filter(item => names.includes(item.name));
  assert.deepEqual(docs.map(item => item.name).sort(), names.sort());
  for (const [locale, query] of [["zh-CN", "搜索"], ["zh-TW", "搜尋"], ["en", "Search"]]) {
    const sdk = app({ locale, form: { query: "🌊" } });
    const groups = docs.map(item => {
      assert.equal(item.permission, "ui.scene");
      assert.equal(item.gesture, false);
      assert.equal(item.description.length, 3);
      assert.ok(item.signature.startsWith(item.name + "("));
      assert.ok(item.example.includes(item.name + "("));
      const draw = new Function("ctx", "scene", '"use strict";return (' + item.example + ");");
      const layers = draw(sdk.ctx, sdk.scene);
      assert.equal(item.returns, Array.isArray(layers) ? "LuminaLayer[]" : "LuminaLayer");
      const single = sdk.ui.scene(layers);
      if (item.name === "scene.input") {
        assert.equal(single.scene.layers[0].text, query);
        assert.equal(single.scene.layers[0].value, "🌊");
      }
      return layers;
    });
    const out = await sdk.run(ctx => ctx.ui.scene(groups));
    assert.equal(out.effect, null);
    assert.deepEqual(out.view.scene, JSON.parse(JSON.stringify(out.view.scene)));
    assert.equal(out.view.scene.layers.length, 14);
  }
});

test("input drafts, explicit overrides and toggle event state survive native page composition", async () => {
  const state = {};
  function render(ctx) {
    const { scene, event } = ctx;
    if (event.type === "action" && event.id === "alerts") ctx.state.alerts = event.value;
    if (event.type === "action" && event.id === "query") ctx.state.submitted = ctx.form.query;
    return ctx.ui.scene(scene.group(8, 10, [
      scene.input("query", "搜索", 12, 8, 180, 36),
      scene.input("override", "別名", 12, 54, 180, 36, { value: "New", enabled: false }),
      scene.toggle("alerts", "Notifications", ctx.state.alerts ?? false, 12, 100, 200, 36,
        { stroke: "#12ABCD" })
    ]));
  }
  const form = { query: "世界 🌊", override: "Old" };
  const first = await app({ state, form }).run(render);
  const [input, override, off] = first.view.scene.layers;
  assert.equal(input.value, form.query);
  assert.deepEqual([input.x, input.y], [20, 18]);
  assert.equal(override.enabled, false);
  assert.equal(override.value, "New");
  assert.equal(form.override, "Old");
  assert.equal(off.checked, false);
  assert.equal(off.stroke, "#12ABCD");
  const act = (id, value) => app({ state, form, event: { type: "action", id, value } }).run(render);
  assert.equal((await act("alerts", true)).view.scene.layers[2].checked, true);
  const submitted = await act("query", form.query);
  assert.deepEqual(submitted.state, { alerts: true, submitted: "世界 🌊" });
  assert.equal((await act("alerts", false)).view.scene.layers[2].checked, false);
  assert.equal(createScene("Form", false, Object.create({ test: "inherited" })).scene
    .input("test", "Draft", 0, 0, 40, 24).value, "");
});

test("control ids, single-line text, booleans and distinct field limits are validated", () => {
  const limit = "🌅".repeat(1024);
  assert.equal(field("draft", { value: limit }).value, limit);
  for (const value of [limit + "x", "a\nb", "x\t", "\u202e", "\u2066", "\udfff", 1, false, null]) {
    reject(() => field("draft", { value }));
  }
  for (const caption of [0, true, "", "  ", "A".repeat(201), "a\u2028b"]) {
    reject(() => s.input("test", caption, 0, 0, 30, 30));
    reject(() => s.toggle("test", caption, true, 0, 0, 30, 30));
  }
  for (const key of ["", "1.bad", "__proto__", "prototype", "constructor", "x".repeat(65)]) {
    reject(() => field(key), "invalid_id");
    reject(() => toggle(key), "invalid_id");
  }
  for (const checked of [0, 1, null, "true", {}]) reject(() => toggle("a", checked));
  reject(() => toggle("a", false, { checked: true }));
  reject(() => field("a", { enabled: "false" }));
  reject(() => build({ ...toggle("a"), value: "extra" }));
  reject(() => build({ ...field("a"), checked: false }));
  const { value, ...missing } = field("a");
  reject(() => build(missing));
  reject(() => build([field("same"), [toggle("same")]]), "duplicate_id");
  reject(() => build([toggle("same"), s.button("same", "Go", 0, 0, 90, 30)]), "duplicate_id");
  const fields = Array.from({ length: 64 }, (_, i) => field("search." + i));
  assert.equal(build([fields, toggle("more")]).layers.length, 65);
  reject(() => build([fields, field("extra")]), "too_large");
});

test("absolute paths support curves and multiple contours with bounded local coordinates", () => {
  const source = [
    ["M", 0, 0], ["L", 10, 20], ["Q", 12, 25, 16, 40],
    ["C", 20, 24, 28, 12, 32, 0], ["Z"], ["M", 60, 10], ["L", 80, 40]
  ];
  const p = path(source);
  assert.equal(p.kind, "path");
  assert.equal(p.text, source.flat().join(" "));
  assert.equal(count(p), 7);
  assert.equal(p.border, 2);
  const grouped = s.group(10, -3, s.animate(p, [s.frame(0, { opacity: 0 }), s.frame(200)]));
  assert.deepEqual([grouped[0].x, grouped[0].y], [30, 17]);
  assert.equal(grouped[0].text, p.text);
  assert.equal(p.frames.length, 0);
  assert.deepEqual(createScene("Static", true).build(grouped).layers[0].frames, [s.frame(0)]);
  const fractional = s.path([["M", 0, 0], ["L", 14.9999, 10.25555]], -10, -5, 14.9999, 20);
  assert.equal(fractional.text, "M 0 0 L 14.999 10.256");
});

test("reject malformed commands and invalid serialized path data", () => {
  const start = ["M", 0, 0];
  for (const data of [
    null, "M 0 0", [], [start], [start, ["Z"]], [["L", 1, 2]], [start, ["l", 3, 4]],
    [start, ["A", 3, 4]], [start, ["Q", 3, 4]], [start, ["C", 1, 2, 3, 4, 5]],
    [start, ["Z", 1]], [start, ["Z"], ["L", 0, 1]], [start, ["L", -1, 2]],
    [start, ["L", 81, 40]], [start, ["L", 80, 40.001]], [start, ["L", Infinity, 40]],
    [start, ["L", "3", 4]], [start, ["Q", NaN, 0, 1, 1]], [start, ["constructor"]]
  ]) reject(() => path(data));
  const layer = path(commands(3));
  for (const text of [
    "M 0 0", "M 0 0 L 80 41", "M 1 2 L -2 4", "M 0 0 L 9.9999 2",
    "M 0 0 L 1e1 2", "M 0 0 L 12", "M 0 0 L 0 1 Z L 2 2", "M 0 0 <script>",
    "M 0 0 L 1 2 ".repeat(1200)
  ]) reject(() => build({ ...layer, text }));
  reject(() => s.line(0, 0, 4, 4, { radius: 2 }));
  reject(() => s.line(0, 0, 4, 4, { stroke: "red" }));
});

test("path, command and layer counts are independent budgets", () => {
  const full = path(commands(192));
  reject(() => path(commands(193)), "too_large");
  reject(() => build({ ...full, text: full.text + " L 0 0" }), "too_large");
  const ten = Array(10).fill(full);
  assert.equal(build([ten, path(commands(128))]).layers.reduce((n, l) => n + count(l), 0), 2048);
  reject(() => build([ten, path(commands(129))]), "too_large");
  const line = s.line(0, 0, 20, 10);
  assert.equal(build(Array(192).fill(line)).layers.length, 192);
  reject(() => build(Array(193).fill(line)), "too_large");
});

test("point lists use scene coordinates and enforce distinct open and closed limits", () => {
  const a = s.line(10, -20, 10, 0);
  assert.deepEqual([a.x, a.y, a.width, a.height, a.text], [10, -20, 1, 20, "M 0 0 L 0 20"]);
  const points = [[-10, 12], [20, -5], [40, 7]];
  assert.equal(s.polyline(points).text, "M 0 17 L 30 0 L 50 12");
  assert.equal(s.polygon(points).text, "M 0 17 L 30 0 L 50 12 Z");
  const many = Array.from({ length: 192 }, (_, i) => [i, i % 15]);
  assert.equal(count(s.polyline(many)), 192);
  assert.equal(count(s.polygon(many.slice(1))), 192);
  for (const input of [[], [[0, 0]], [[1, 2], [3]], [[0, 0], [2, 3, 4]], [[NaN, 0], [1, 2]], [...many, [0, 0]]]) {
    reject(() => s.polyline(input));
  }
  reject(() => s.polygon(many));
  reject(() => s.polygon([[0, 0], [1, 2]]));
  reject(() => s.line(-1920, 0, 1920, 0));
});

test("ellipses, stars and signed arcs produce bounded paths with the expected orientation", () => {
  const ellipse = s.ellipse(30, 25, 20, 10, { fill: "#ABCDEFAA" });
  assert.deepEqual([ellipse.x, ellipse.y, ellipse.width, ellipse.height], [10, 15, 40, 20]);
  assert.equal(ellipse.text.match(/C /g).length, 4);
  assert.ok(ellipse.text.endsWith(" Z"));
  assert.equal(count(s.star(40, 40, 30, 14)), 11);
  assert.equal(count(s.star(40, 40, 30, 14, 95)), 191);
  const clockwise = s.arc(40, 40, 20, 0, 90);
  assert.ok(clockwise.text.startsWith("M 40 20 "));
  assert.ok(clockwise.text.endsWith(" L 20 40"));
  assert.ok(s.arc(40, 40, 20, 0, -90).text.endsWith(" L 20 0"));
  assert.equal(count(s.arc(40, 40, 20, 3600, -360)), 73);
  for (const fn of [
    () => s.ellipse(0, 0, 0, 10), () => s.ellipse(0, 0, 960, 601),
    () => s.star(10, 10, 8, 9), () => s.star(10, 10, 8, 3, 2),
    () => s.star(10, 10, 8, 3, 96), () => s.star(10, 10, 8, 3, 5.5),
    () => s.arc(20, 20, 10, 0, 0), () => s.arc(20, 20, 10, 3601, 80),
    () => s.arc(20, 20, 10, 0, -361), () => s.arc(20, 20, 601, 0, 90)
  ]) reject(fn);
});

test("meter layers keep zero empty and draw fractional, tiny and full values", () => {
  assert.equal(s.ring(0, 50, 50, 40).length, 1);
  assert.equal(s.progress(0, 0, 0, 100, 8).length, 1);
  const [track, arc] = s.ring(0.25, 50, 50, 40, { track: "#AAAAAA", color: "#235566", border: 8 });
  assert.deepEqual([track.stroke, arc.stroke, arc.border], ["#AAAAAA", "#235566", 8]);
  assert.ok(arc.text.startsWith("M 40 0 "));
  assert.ok(arc.text.endsWith(" L 80 40"));
  const [bar, value] = s.progress(0.5, 0, 0, 200, 10, { track: "#AAAAAA", color: "#112233" });
  assert.deepEqual([bar.width, value.width, value.fill, value.radius], [200, 100, "#112233", 5]);
  assert.equal(s.progress(0.0001, 0, 0, 100, 8)[1].width, 1);
  assert.equal(s.progress(1, 0, 0, 100, 8, { radius: 0 })[1].width, 100);
  for (const n of [-0.1, 1.1, NaN, "0.3"]) {
    reject(() => s.ring(n, 50, 50, 40));
    reject(() => s.progress(n, 0, 0, 80, 8));
  }
  reject(() => s.ring(0, 50, 50, 40, { color: "blue" }));
  reject(() => s.ring(1, 50, 50, 40, { border: 13 }));
  reject(() => s.progress(1, 0, 0, 80, 8, { border: 1 }));
});

test("sparklines normalize negative, constant, extreme and malformed series", () => {
  const draw = values => s.sparkline(values, 20, 24, 200, 100);
  assert.equal(draw([-1, 0, 1]).text, "M 0 100 L 100 50 L 200 0");
  assert.equal(draw([-1e308, 0, 1e308]).text, draw([-1, 0, 1]).text);
  assert.equal(draw([Number.MIN_VALUE, 2 * Number.MIN_VALUE]).text, "M 0 100 L 200 0");
  assert.equal(draw([0, 0, 0]).text, "M 0 50 L 100 50 L 200 50");
  assert.equal(count(draw(Array(192).fill(8))), 192);
  for (const bad of [[], [2], [3, null], [0, Infinity], [NaN, 2], [0, "3"], Array(193).fill(4)]) {
    reject(() => draw(bad));
  }
});
