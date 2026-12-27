// MIT · Offline tests for the standalone Lumina color kit.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const source = read("../../examples/orbit/lib/color.js");
const docs = JSON.parse(read("../../reference/kit-color.json"));
const createLumina = new Function(read("../scene.js") + "\n" + read("../runtime.js") + "\nreturn createLumina")();
const load = new Function("lumina", '"use strict";\n' + source + "\nreturn colorKit");
function adapter(locale = "en", permissions = []) {
  return createLumina({
    event: { type: "open" }, state: {}, storage: {}, form: {}, locale,
    extension: { name: "Palette", permissions, origins: [], servers: [] }
  }, () => assert.fail("Color operations must stay local"));
}
const sdk = adapter();
const kit = load(sdk.lumina);
const invalid = fn => assert.throws(fn, { code: "invalid_argument" });

test("colorKit works directly and through the event-local registry, without permissions", () => {
  assert.equal(sdk.lumina.use("kit.color"), kit);
  assert.ok(Object.isFrozen(kit));
  assert.throws(() => { kit.mix = null; }, TypeError);
  const next = adapter();
  assert.throws(() => next.lumina.use("kit.color"), { code: "missing_library" });
  assert.notEqual(load(next.lumina), kit);
  assert.equal(next.lumina.use("kit.color").rgb(3, 4, 5), "#030405");
});

test("RGB and opacity round once, preserve hidden channels and omit an opaque suffix", () => {
  assert.equal(kit.rgb(0.2, 0.5, 254.5, 0.5), "#0001FF80");
  assert.deepEqual(kit.toRgb("#aB23018F"), { r: 171, g: 35, b: 1, a: 143 / 255 });
  assert.deepEqual(kit.toRgb("#0000FF"), { r: 0, g: 0, b: 255, a: 1 });
  assert.equal(kit.alpha("#abcdef60", 0.5), "#ABCDEF80");
  assert.equal(kit.alpha("#abcdef00", 1), "#ABCDEF");
  assert.equal(kit.alpha("#ABCDEF", 0), "#ABCDEF00");
  for (let n = 0; n < 256; n++) {
    const hex = kit.rgb(n, 255 - n, n, n / 255);
    assert.deepEqual(kit.toRgb(hex), { r: n, g: 255 - n, b: n, a: n / 255 });
    assert.equal(hex.length, n === 255 ? 7 : 9);
  }
});

test("HSL wraps signed hue, gives gray a stable hue and round-trips the sRGB cube", () => {
  assert.equal(kit.hsl(-120, 1, 0.5), "#0000FF");
  assert.equal(kit.hsl(480, 1, 0.5, 0.25), "#00FF0040");
  assert.equal(kit.hsl(360, 0, 0.5), "#808080");
  assert.equal(kit.hsl(2, 1, 0.5), "#FF0900");
  assert.equal(kit.rotate("#FEFEFE33", 90), "#FEFEFE33");
  assert.equal(kit.rotate("#FF0000A0", -180), "#00FFFFA0");
  assert.deepEqual(kit.toHsl("#808080"), { h: 0, s: 0, l: 128 / 255, a: 1 });
  assert.deepEqual(kit.toHsl("#FF00FF00"), { h: 300, s: 1, l: 0.5, a: 0 });
  const channels = [0, 1, 16, 64, 127, 128, 191, 254, 255];
  for (const r of channels) for (const g of channels) for (const b of channels) {
    const hex = kit.rgb(r, g, b, g / 255);
    const { h, s, l, a } = kit.toHsl(hex);
    assert.ok(h >= 0 && h < 360);
    assert.equal(kit.hsl(h, s, l, a), hex);
  }
});

test("premultiplied mixing and foreground compositing use distinct opacity weights", () => {
  assert.equal(kit.mix("#000000", "#FFFFFF"), "#808080");
  assert.equal(kit.mix("#FF000000", "#0000FF"), "#0000FF80");
  assert.equal(kit.mix("#FF000000", "#0000FF", 0), "#FF000000");
  assert.equal(kit.mix("#FF0000", "#0000FF00", 1), "#0000FF00");
  assert.equal(kit.mix("#FF000000", "#0000FF00"), "#80008000");
  assert.equal(kit.mix("#FF000001", "#0000FF20"), "#0800F711");
  assert.equal(kit.mix("#FF000001", "#0000FF21"), "#0800F811");
  assert.equal(kit.over("#FF000080", "#0000FF"), "#80007F");
  assert.equal(kit.over("#FF000080", "#0000FF80"), "#AA0055C0");
  assert.equal(kit.over("#96000006", "#0000001E"), "#1A000023");
  assert.equal(kit.over("#FF000000", "#0000FF00"), "#0000FF00");
  assert.equal(kit.over("#FF0000", "#0000FF80"), "#FF0000");
});

test("gradient and scale share stop positions and preserve even fully transparent stops", () => {
  const stops = Object.freeze(["#000000", "#ff0000", "#FFFFFF"]);
  assert.deepEqual(kit.scale(stops, 5), ["#000000", "#800000", "#FF0000", "#FF8080", "#FFFFFF"]);
  assert.deepEqual(kit.scale(stops, 2), ["#000000", "#FFFFFF"]);
  assert.equal(kit.gradient(stops, 0.75), "#FF8080");
  assert.equal(kit.scale(["#000000", "#070000"], 15)[1], "#010000");
  for (let n = 2; n <= 64; n++) {
    const colors = Array.from({ length: n }, (_, i) => kit.rgb(i, 100, 255, i % 2));
    assert.deepEqual(kit.scale(colors, n), colors);
  }
  const palette = kit.scale(stops, 256);
  assert.equal(palette.length, 256);
  palette.forEach((color, i) => assert.equal(color, kit.gradient(stops, i / 255)));
});

test("relative luminance and contrast account for sRGB transfer and foreground opacity", () => {
  assert.equal(kit.luminance("#000000"), 0);
  assert.equal(kit.luminance("#FFFFFFFF"), 1);
  assert.equal(kit.luminance("#FF0000"), 0.2126);
  assert.ok(Math.abs(kit.luminance("#0A0A0A") - 10 / 255 / 12.92) < 1e-12);
  assert.ok(Math.abs(kit.luminance("#808080") - 0.2158605) < 1e-7);
  assert.equal(kit.contrast("#000000", "#FFFFFF"), 21);
  assert.equal(kit.contrast("#FFFFFF", "#000000"), 21);
  assert.equal(kit.contrast("#FFFFFF00", "#000000"), 1);
  assert.equal(kit.contrast("#FFFFFF80", "#000000"), kit.contrast("#808080", "#000000"));
  assert.equal(kit.foreground("#165F57"), "#FFFFFF");
  assert.equal(kit.foreground("#FFCF83"), "#000000");
  assert.equal(kit.foreground("#000000", ["#ffffff60", "#a0a0a0"]), "#A0A0A0");
  assert.equal(kit.foreground("#000000", ["#ffffff80", "#808080"]), "#FFFFFF80");
  assert.equal(kit.foreground("#000000", Array(64).fill("#ffffffFF")), "#FFFFFF");
});

test("invalid shapes, missing channels, nonfinite values and transparent bases are rejected", () => {
  for (const bad of [null, 1, {}, "#123", "#abcd", "abc123", "#1234567", "#1234567g", "#123456\n"]) {
    invalid(() => kit.toRgb(bad));
  }
  for (const bad of [null, "1", NaN, Infinity, -Infinity, -1, 1.001]) {
    invalid(() => kit.alpha("#FFFFFF", bad));
    invalid(() => kit.hsl(0, bad, 1));
    invalid(() => kit.hsl(0, 1, bad));
    invalid(() => kit.mix("#FFFFFF", "#000000", bad));
    invalid(() => kit.gradient(["#FFFFFF", "#000000"], bad));
  }
  invalid(() => kit.rgb(0, 256, 0));
  invalid(() => kit.rgb(0, 0, 0, -1));
  invalid(() => kit.rotate("#123456", "0"));
  invalid(() => kit.hsl(Infinity, 1, 0.5));
  invalid(() => kit.alpha("#000000"));
  invalid(() => kit.luminance("#FFFFFFFE"));
  invalid(() => kit.contrast("#FFFFFF", "#00000001"));
  invalid(() => kit.foreground("#00000080"));
  for (const values of [[], null, "#ABCDEF", Array(2), ["#FFFFFF", "bad"], Array(65).fill("#FFFFFF")]) {
    invalid(() => kit.gradient(values, 0));
    invalid(() => kit.scale(values, 2));
    invalid(() => kit.foreground("#000000", values));
  }
  invalid(() => kit.gradient(["#ABCDEF"], 1));
  for (const count of [undefined, 1, 2.5, 257, "2", Infinity]) invalid(() => kit.scale(["#FFFFFF", "#000000"], count));
});

test("the SDK accepts generated colors as scene backgrounds, strokes, fills and labels", async () => {
  const host = adapter("en", ["ui.scene"]);
  const color = load(host.lumina);
  const { scene, ui } = host;
  const background = color.over("#FFCF8340", "#165F57");
  const fills = color.scale(["#165F57", "#8ADAC7", "#FFCF837F"], 6);
  const { view } = await host.run(() => ui.scene([
    ...fills.map((fill, i) => scene.box(10 + 42 * i, 12, 40, 32, { fill, border: 1, stroke: color.alpha(fill, 0.4) })),
    scene.text("Palette", 10, 60, 200, 24, { color: color.foreground(background) })
  ], { background }));
  assert.equal(view.scene.background, background);
  assert.deepEqual(view.scene.layers.slice(0, 6).map(layer => layer.fill), fills);
  assert.equal(view.scene.layers.at(-1).color, color.foreground(background));
});

test("every color kit method has one trilingual example that runs in isolation", () => {
  assert.deepEqual(docs.map(row => row.name).sort(), Object.keys(kit).map(method => "colorKit." + method).sort());
  for (const row of docs) {
    assert.ok(row.signature.startsWith(row.name + "(") && row.returns.trim());
    assert.equal(row.permission, null);
    assert.equal(row.gesture, false);
    assert.equal(row.description.length, 3);
    assert.match(row.description[0], /\p{Script=Han}/u);
    assert.match(row.description[1], /\p{Script=Han}/u);
    assert.doesNotMatch(row.description[2], /\p{Script=Han}/u);
    assert.ok(row.example.startsWith(row.name + "("));
    const run = new Function("lumina", '"use strict";\n' + source + "\nreturn (" + row.example + ")");
    for (const locale of ["zh-CN", "zh-TW", "en"]) {
      const host = adapter(locale);
      const result = run(host.lumina);
      if (row.returns === "string") assert.match(result, /^#[0-9A-F]{6}(?:[0-9A-F]{2})?$/);
      else if (row.returns === "number") assert.ok(Number.isFinite(result));
      else if (row.returns === "string[]") assert.ok(Array.isArray(result) && result.length >= 2);
      else assert.ok(Object.values(result).every(Number.isFinite));
    }
  }
});
