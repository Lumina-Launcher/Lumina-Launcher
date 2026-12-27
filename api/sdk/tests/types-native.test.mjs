import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Keep these checks offline. Only the SDK and examples checked into this repository run here.
const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
const rows = JSON.parse(read("../../types/native.json"));
const types = new Map(rows.map(row => [row.name, row]));
const source = read("../scene.d.ts").replace(/\/\*\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
const declarations = new Map();
for (const item of source.split(/\n(?=(?:interface|type|declare const) )/)) {
  const name = /^(?:interface|type) (Lumina\w+)/.exec(item.trim())?.[1];
  if (name && name !== "LuminaContext" && name !== "LuminaUI") declarations.set(name, item.trim());
}
const compact = text => text.replace(/[\s;]+/g, "");
const sorted = fields => fields.slice().sort((a, b) => a.name.localeCompare(b.name));

// This declaration file uses flat fields, two Required bases and one Pick subset.
// Method signatures on LuminaScene are covered in the API method reference.
function fieldsOf(name) {
  const text = declarations.get(name);
  if (name === "LuminaScene") return [];
  const pick = /Pick<(\w+), (.+)>/.exec(text);
  if (pick) {
    const keys = new Set([...pick[2].matchAll(/"(\w+)"/g)].map(m => m[1]));
    return fieldsOf(pick[1]).filter(field => keys.has(field.name));
  }
  if (text.startsWith("type ")) return [];
  const base = /extends Required<(\w+)>/.exec(text)?.[1];
  const fields = base ? fieldsOf(base).map(field => ({ ...field, optional: false })) : [];
  const body = text.slice(text.indexOf("{") + 1, text.lastIndexOf("}"));
  for (const line of body.split(/[;\n]/).map(s => s.trim()).filter(Boolean)) {
    const match = /^(\w+)(\?)?: (.+)$/.exec(line);
    assert.ok(match, name + "." + line);
    fields.push({ name: match[1], type: match[3], optional: !!match[2] });
  }
  return fields;
}

function localized(description, label) {
  assert.equal(description.length, 3, label);
  for (const text of description) {
    assert.ok(text.length > 6 && text.trim() === text, label);
    assert.doesNotMatch(text, /https?:\/\/|\uFFFD/, label);
  }
  assert.match(description[0], /\p{Script=Han}/u, label);
  assert.match(description[1], /\p{Script=Han}/u, label);
  assert.doesNotMatch(description[2], /\p{Script=Han}/u, label);
}

test("the native dictionary matches all scene declarations, inherited fields and optional flags", () => {
  assert.equal(rows.length, 15);
  assert.equal(types.size, rows.length);
  assert.deepEqual([...types.keys()].sort(), [...declarations.keys()].sort());
  for (const row of rows) {
    assert.deepEqual(Object.keys(row).sort(), ["description", "example", "fields", "name", "syntax"]);
    localized(row.description, row.name);
    const syntax = row.name === "LuminaScene" ? "declare const scene: LuminaScene" : declarations.get(row.name);
    assert.equal(compact(row.syntax), compact(syntax), row.name);
    assert.doesNotMatch(row.example, /\bawait\b|;|\.\.\.|…|https?:\/\//, row.name);
    const actual = row.fields.map(({ description, ...field }) => {
      localized(description, row.name + "." + field.name);
      return field;
    });
    assert.deepEqual(sorted(actual), sorted(fieldsOf(row.name)), row.name);
  }
});

const createLumina = new Function(read("../scene.js") + "\n" + read("../runtime.js") + "\nreturn createLumina;")();
function host(locale = "en", reducedMotion = false, permission = true) {
  return createLumina({
    locale, reducedMotion, event: { type: "open" }, state: {}, storage: {}, form: { search: "Sky" },
    extension: { name: "Garden", permissions: permission ? ["ui.scene"] : [] },
    assets: { badge: { width: 64, height: 64 } }
  }, () => assert.fail("A type example must not issue requests"));
}

function values(sdk) {
  return Object.fromEntries(rows.map(row => {
    const evaluate = new Function("ctx", "ui", "scene", '"use strict"; return (' + row.example + ');');
    const value = evaluate(sdk.ctx, sdk.ui, sdk.scene);
    if (row.fields.length) assertFields(row.name, value);
    return [row.name, value];
  }));
}

function assertFields(name, value) {
  const fields = types.get(name).fields;
  for (const field of fields) {
    if (field.optional && !Object.hasOwn(value, field.name)) continue;
    assert.ok(Object.hasOwn(value, field.name), name + "." + field.name);
    if (/^(number|string|boolean)$/.test(field.type)) assert.equal(typeof value[field.name], field.type);
    if (field.type.endsWith("[]")) assert.ok(Array.isArray(value[field.name]));
  }
  for (const key of Object.keys(value)) assert.ok(fields.some(f => f.name === key), name + "." + key);
}

for (const locale of ["zh-CN", "zh-TW", "en"]) {
  test(locale + " · every example is a standalone expression usable in an offline native scene", async () => {
    const sdk = host(locale);
    const { scene, ui } = sdk;
    const sample = values(sdk);
    assert.equal(sample.LuminaScene, scene);
    assert.equal(sample.LuminaScene, sdk.ctx.scene);
    const frame = scene.frame(0, sample.LuminaPose);
    assert.deepEqual(frame, { at: 0, ...sample.LuminaPose });
    const animated = scene.box(20, 20, 120, 40, { ...sample.LuminaLayerStyle, frames: [frame, sample.LuminaFrame] });
    const keys = scene.sample(240, dx => ({ dx }), sample.LuminaSampling);
    assert.equal(keys.length, 13);
    assert.equal(keys[0].at, 80);
    assert.equal(keys.at(-1).at, 320);
    const eased = scene.tween({ dx: 0 }, { dx: 64 }, { easing: sample.LuminaEasing, steps: 4 });
    assert.equal(eased[2].dx, 16);
    const path = scene.path([["M", 0, 40], sample.LuminaPathStep], 0, 0, 80, 40, sample.LuminaPathStyle);
    const line = scene.polyline([[0, 0], sample.LuminaPoint]);
    const ring = scene.ring(0.5, 120, 120, 30, sample.LuminaMeterStyle);
    const bar = scene.progress(0.5, 20, 180, 240, 10, sample.LuminaMeterStyle);
    assert.equal(path.fill, sample.LuminaPathStyle.fill);
    assert.equal(ring[1].stroke, sample.LuminaMeterStyle.color);
    assert.equal(bar[0].fill, sample.LuminaMeterStyle.track);
    assert.deepEqual(sample.LuminaAsset, sdk.ctx.assets.get("badge"));
    assert.equal(sdk.ctx.assets.get("missing"), null);
    const icon = scene.image(sample.LuminaAsset.name, 400, 40, 32, 32);
    const page = ui.scene([animated, sample.LuminaLayer, sample.LuminaLayers, path, line, ring, bar, icon],
      sample.LuminaSceneOptions);
    assertFields("LuminaSceneData", page.scene);
    assert.deepEqual(ui.scene(sample.LuminaSceneData.layers).scene, sample.LuminaSceneData);
    assert.deepEqual(page.scene.layers.slice(0, 4).map(l => l.kind), ["box", "button", "box", "text"]);
    const result = await sdk.run(() => page);
    assert.equal(result.effect, null);
    assert.equal(result.toast, "");
    assert.deepEqual(result.state, {});
    assert.deepEqual(result.storage, {});
  });
}

test("all eight layer kinds expose only the documented common and kind-specific fields", () => {
  const { scene } = host();
  const layers = [
    scene.box(0, 0, 10, 12), scene.text("Example", 0, 0, 120, 30),
    scene.button("play", "Play", 0, 0, 120, 30), scene.input("search", "Name", 0, 0, 120, 30),
    scene.toggle("mute", "Mute", true, 0, 0, 120, 30), scene.slider("speed", "Speed", 0.751, 0, 0, 120, 30),
    scene.image("badge", 0, 0, 32, 32), scene.line(0, 0, 40, 40)
  ];
  const conditional = { input: ["value"], toggle: ["checked"], slider: ["position", "steps"], image: ["alt", "fit"] };
  const optional = types.get("LuminaLayer").fields.filter(f => f.optional).map(f => f.name);
  for (const layer of layers) {
    assertFields("LuminaLayer", layer);
    assert.deepEqual(optional.filter(k => Object.hasOwn(layer, k)).sort(), conditional[layer.kind] ?? []);
  }
  const [box, text, button, input, toggle, slider, image, line] = layers;
  assert.equal(box.fill, "#FFFFFF");
  assert.equal(box.border, 0);
  assert.equal(text.color, "#1D2929");
  assert.equal(text.weight, 400);
  assert.equal(button.weight, 600);
  assert.equal(button.align, "center");
  assert.equal(button.fill, "#235D53");
  assert.equal(input.value, "Sky");
  assert.equal(toggle.checked, true);
  assert.equal(slider.steps, 100);
  assert.equal(slider.position, 0.75);
  assert.equal(image.fit, "contain");
  assert.equal(image.alt, "");
  assert.equal(line.border, 2);
  assert.equal(line.stroke, "#235D53");
  const solid = scene.line(0, 0, 40, 40, { fill: "#FEFEFE" });
  assert.equal(solid.border, 0);
  assert.equal(solid.stroke, "#00000000");
});

test("scene defaults, sampling, reduced motion, permissions and null behavior match the dictionary", () => {
  const { scene, ui } = host();
  assert.deepEqual(scene.frame(0), { at: 0, dx: 0, dy: 0, angle: 0, scale: 1, opacity: 1 });
  assert.equal(scene.sample(5, t => ({ dx: t })).length, 6);
  assert.equal(scene.tween({}, {}).length, 13);
  assert.equal(scene.tween({}, {}, { easing: "linear" }).length, 2);
  const frames = [scene.frame(40, { dy: 20 }), scene.frame(120, { dy: 8 })];
  assert.equal(scene.at(frames, 0).dy, 20);
  assert.equal(scene.at(frames, 80).dy, 14);
  assert.equal(scene.at(frames, 500).dy, 8);
  const layer = scene.box(0, 0, 40, 40, { frames });
  assert.deepEqual(ui.scene([false, layer, undefined, null]).scene, {
    title: "Garden", width: 900, height: 540, background: "#F6F5F1", play: "main", layers: [layer]
  });
  const reduced = host("en", true);
  assert.deepEqual(reduced.ui.scene(layer).scene.layers[0].frames, [scene.frame(0, { dy: 8 })]);
  assert.equal(layer.frames[1].at, 120);
  const limited = host("en", false, false);
  assert.equal(limited.ctx.scene, undefined);
  assert.throws(() => limited.ctx.assets.get("badge"), { code: "permission_denied" });
  assert.throws(() => ui.scene([false, null]), { code: "invalid_view" });
  assert.throws(() => ui.scene(layer, { play: "constructor" }), { code: "invalid_id" });
  assert.throws(() => ui.scene(layer, { background: "#ABCDEFAA" }), { code: "invalid_argument" });
  assert.throws(() => scene.frame(20, { scale: null }), { code: "invalid_argument" });
  assert.throws(() => scene.sample(240, () => ({}), { easing: () => 1.01 }), { code: "invalid_argument" });
  assert.throws(() => scene.sample(240, () => ({}), { steps: 64 }), { code: "invalid_argument" });
  assert.throws(() => ui.scene(scene.text("Label", 0, 0, 120, 30, {
    frames: [scene.frame(0, { angle: 15 })]
  })), { code: "invalid_argument" });
});
