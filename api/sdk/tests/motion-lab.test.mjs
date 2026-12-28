import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { exampleAssets } from "../examples.mjs";
import { validatePackage } from "../validate.mjs";

// Only execute this repository's SDK, fixed project fixture and README sample.
const read = path => readFileSync(join(import.meta.dirname, "..", path), "utf8");
const fixture = name => read("../examples/motion-lab/" + name);
const runtime = new Function(read("scene.js") + "\n" + read("runtime.js") + "\nreturn createLumina;")();
const library = fixture("lib/paper.js");
const pkg = validatePackage({
  ...JSON.parse(fixture("lumina.json")),
  assets: Object.fromEntries(exampleAssets["motion-lab"].map(name => [name,
    readFileSync(join(import.meta.dirname, "../../examples/motion-lab/assets", name + ".png"), "base64")])),
  main: library + "\n;\n" + fixture("main.js")
});
const compile = code => new Function("ui", "scene", "lumina", '"use strict";\n' + code + "\nreturn main;");
const example = compile(pkg.main);

function setup(locale = "en", options = {}) {
  const input = {
    locale, theme: "light", assets: Object.fromEntries(Object.entries(pkg.assets).map(([name, data]) => {
      const bytes = Buffer.from(data, "base64");
      return [name, { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }];
    })), extension: { ...pkg, name: pkg.name[locale] },
    event: { type: "open" }, state: {}, form: {}, storage: {}, ...options
  };
  let output;
  const make = () => runtime(structuredClone(input), () => assert.fail("Unexpected network or data access"));
  async function draw(type = "open", id, value = null) {
    input.event = { type, id, value };
    const app = make();
    const result = await app.run(example(app.ui, app.scene, app.lumina));
    input.state = result.state;
    output = result.effect;
    if (id !== "copy") assert.equal(output, null);
    assert.deepEqual(result.storage, {});
    assert.deepEqual(app.lumina.libraries(), ["paper"]);
    assert.deepEqual(app.lumina.commands(), ["paper.play"]);
    assert.equal(result.view.screen, undefined);
    assert.equal(result.view.css, undefined);
    assert.equal(result.view.scene.title, pkg.name[locale]);
    return result.view.scene;
  }
  return { make, input, draw, effect: () => output, click: (id, value) => draw("action", id, value) };
}

const button = (view, id) => view.layers.find(layer => layer.id === id);
const animated = view => view.layers.filter(layer => layer.frames.length);
const labels = view => view.layers.map(layer => layer.text);
const end = view => Math.max(0, ...animated(view).map(layer => layer.frames.at(-1).at));

test("Motion Desk opens in three languages with two layouts and no WebView", async () => {
  assert.deepEqual(pkg.permissions, ["ui.scene", "clipboard.write"]);
  assert.equal(pkg.refreshMs, undefined);
  assert.equal(existsSync(join(import.meta.dirname, "../../examples/motion-lab/style.css")), false);
  assert.doesNotMatch(pkg.main, /ui\.webview2|ctx\.styles|setInterval|setTimeout/i);
  assert.match(pkg.main, /MIT License[\s\S]+THE SOFTWARE IS PROVIDED/);
  for (const [locale, names] of Object.entries({
    "zh-CN": ["实例", "菜单", "通知", "复制代码"],
    "zh-TW": ["實例", "選單", "通知", "複製程式碼"],
    en: ["Instances", "Menu", "Notices", "Copy code"]
  })) for (const width of [380, 1080]) {
    const app = setup(locale, { window: { width, height: 680, scale: 1 }, theme: width === 380 ? "oled" : "light" });
    const view = await app.draw();
    assert.equal(view.width < view.height, width === 380);
    assert.deepEqual(["mode.0", "mode.1", "mode.2", "copy"].map(id => button(view, id).text.trim()), names);
    assert.equal(view.layers.filter(item => item.kind === "image").length, 3);
    assert.equal(end(view), 760);
    assert.equal((await app.draw("context")).play, view.play);
    for (const a of view.layers.filter(layer => layer.id)) {
      assert.ok(a.x >= 0 && a.x + a.width <= view.width && a.y >= 0 && a.y + a.height <= view.height, a.id);
    }
  }
});

test("scrubbing freezes each group at its own delayed pose, replay and reset restart once", async () => {
  const app = setup();
  const first = await app.draw();
  const images = view => view.layers.filter(layer => layer.kind === "image");
  const paused = await app.click("seek", 150 / 760);
  assert.equal(end(paused), 0);
  assert.ok(labels(paused).includes("150 / 760 ms"));
  for (const [i, image] of images(first).entries()) {
    assert.deepEqual(images(paused)[i].frames, [{ at: 0, ...app.make().scene.at(image.frames, 150) }]);
  }
  const next = await app.click("replay");
  assert.notEqual(next.play, first.play);
  assert.deepEqual(next.layers, first.layers);
  await app.click("duration", 1);
  assert.equal(end(await app.click("gap", 1)), 1920);
  await app.click("duration", 0);
  assert.equal(end(await app.click("gap", 0)), 250);
  assert.equal(end(await app.click("reset")), 760);
});

test("copied main.js runs with ui.scene alone and matches every preview track without artwork", async () => {
  for (const mode of [0, 1, 2]) {
    const app = setup();
    await app.draw();
    await app.click("mode." + mode);
    await app.click("curve." + mode);
    if (mode === 2) await app.click("direction.0");
    await app.click("duration", 0.4);
    await app.click("gap", 0.75);
    const source = await app.click("copy");
    const copied = app.effect();
    assert.equal(copied.type, "copy");
    assert.doesNotMatch(copied.text, /clipboard|lumina\.use|eval\(/);
    // Exercise only the code generated above by our local example, never system clipboard data.
    const input = { ...app.input, state: {}, event: { type: "open" }, assets: {},
      extension: { ...app.input.extension, permissions: ["ui.scene"] } };
    const target = runtime(input, () => assert.fail("Unexpected request"));
    const result = await target.run(compile(copied.text)(target.ui, target.scene, target.lumina));
    assert.equal(result.effect, null);
    assert.equal(end(result.view.scene), end(source));
    const tracks = view => animated(view).filter(layer => layer.kind === "text" && layer.size >= 15);
    assert.equal(tracks(result.view.scene).length, 3);
    assert.deepEqual(tracks(result.view.scene).map(l => [l.text, l.frames]), tracks(source).map(l => [l.text, l.frames]));
  }
});

test("reduced motion keeps manual inspection available with no playback", async () => {
  for (const reducedMotion of [true, false]) {
    const app = setup("zh-TW", { reducedMotion });
    await app.draw();
    const quiet = await app.click("reduce", true);
    assert.equal(button(quiet, "replay").enabled, false);
    assert.equal(button(quiet, "reduce").enabled, !reducedMotion);
    assert.equal(animated(quiet).length, 0);
    assert.equal(end(await app.click("seek", 0.5)), 0);
    assert.equal(end(await app.click("replay")), 0);
    assert.equal(end(await app.click("reduce", false)), reducedMotion ? 0 : 760);
  }
});

test("paper works independently in the README project and enforces a bounded frame budget", async () => {
  const sample = fixture("README.md").replaceAll("\r", "").split("```js\n")[1].split("```")[0];
  const app = setup().make();
  const main = compile(library + "\n;\n" + sample)(app.ui, app.scene, app.lumina);
  const paper = app.lumina.use("paper");
  assert.equal(app.lumina.use("paper"), paper);
  assert.deepEqual(paper.plan({ preset: "unknown", duration: 12, gap: 9999, count: 40 }), {
    preset: "fan", duration: 250, gap: 160, count: 32, reduced: false, total: 5210
  });
  assert.equal(paper.plan({ reduced: true }).total, 0);
  const box = app.scene.box(0, 0, 10, 20);
  for (const groups of [[], [[]], Array(33).fill(box), [Array(97).fill(box)]]) {
    assert.throws(() => paper.play(groups), RangeError);
  }
  const largest = paper.play(Array(32).fill([box, box, box]), { duration: 1600, gap: 160 });
  assert.equal(largest.length, 96);
  assert.ok(largest.reduce((sum, l) => sum + l.frames.length, 0) <= 486);
  assert.equal(largest.at(-1).frames.at(-1).at, 6560);
  assert.deepEqual(box.frames, []);
  const { view, state } = await app.run(main);
  assert.deepEqual(state, {});
  assert.equal(animated(view.scene).length, 3);
  assert.equal(end(view.scene), 760);
  assert.equal(view.scene.play, "take.0");
  const again = setup("en", { event: { type: "action", id: "again", value: null } }).make();
  const next = await again.run(compile(library + "\n;\n" + sample)(again.ui, again.scene, again.lumina));
  assert.equal(next.view.scene.play, "take.1");
});
