import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { validatePackage } from "../validate.mjs";

// Only execute this repository's SDK, fixed project fixture and README sample.
const read = path => readFileSync(join(import.meta.dirname, "..", path), "utf8");
const fixture = name => read("../examples/motion-lab/" + name);
const runtime = new Function(read("scene.js") + "\n" + read("runtime.js") + "\nreturn createLumina;")();
const library = fixture("lib/paper.js");
const pkg = validatePackage({
  ...JSON.parse(fixture("lumina.json")),
  main: library + "\n;\n" + fixture("main.js")
});
const compile = code => new Function("ui", "scene", "lumina", '"use strict";\n' + code + "\nreturn main;");
const example = compile(pkg.main);

function setup(locale = "en", options = {}) {
  const input = {
    locale, theme: "light", extension: { ...pkg, name: pkg.name[locale] },
    event: { type: "open" }, state: {}, form: {}, storage: {}, ...options
  };
  const make = () => runtime(structuredClone(input), () => assert.fail("Unexpected network or data access"));
  async function draw(type = "open", id, value = null) {
    input.event = { type, id, value };
    const app = make();
    const result = await app.run(example(app.ui, app.scene, app.lumina));
    input.state = result.state;
    assert.equal(result.effect, null);
    assert.deepEqual(result.storage, {});
    assert.deepEqual(app.lumina.libraries(), ["paper"]);
    assert.deepEqual(app.lumina.commands(), ["paper.play"]);
    assert.equal(result.view.screen, undefined);
    assert.equal(result.view.css, undefined);
    assert.equal(result.view.scene.title, pkg.name[locale]);
    return result.view.scene;
  }
  return { make, input, draw, click: id => draw("action", id) };
}

const button = (view, id) => view.layers.find(layer => layer.id === id);
const animated = view => view.layers.filter(layer => layer.frames.length);
const labels = view => view.layers.map(layer => layer.text);
const end = view => Math.max(0, ...animated(view).map(layer => layer.frames.at(-1).at));

test("Motion Lab is native-only and localized in all three languages", async () => {
  assert.deepEqual(pkg.permissions, ["ui.scene"]);
  assert.equal(pkg.refreshMs, undefined);
  assert.equal(pkg.styles, undefined);
  assert.equal(existsSync(join(import.meta.dirname, "../../examples/motion-lab/style.css")), false);
  assert.doesNotMatch(pkg.main, /\bhtml\b|ui\.webview2|ctx\.styles|setInterval|setTimeout/i);
  assert.match(pkg.main, /MIT License[\s\S]+THE SOFTWARE IS PROVIDED/);
  for (const [locale, names] of Object.entries({
    "zh-CN": ["展扇", "逐浪", "绽放", "重新播放"],
    "zh-TW": ["展扇", "逐浪", "綻放", "重新播放"],
    en: ["Fan", "Wave", "Bloom", "Replay"]
  })) {
    const app = setup(locale);
    const start = await app.draw();
    const ids = ["fan", "wave", "bloom", "replay"];
    assert.deepEqual(ids.map(id => button(start, id).text), names);
    assert.equal(end(start), 1280);
    assert.ok(labels(start).includes("1.28 s"));
    for (const type of ["context", "tick", "refresh"]) {
      assert.equal((await app.draw(type)).play, start.play);
    }
  }
});

test("nine strips and a clock settle inside the stage in both layouts and every theme", async () => {
  for (const theme of ["light", "dark", "oled"]) {
    for (const width of [360, 1080]) {
      const app = setup("en", { theme, window: { width, height: 690, scale: 1 } });
      const compact = width === 360;
      let previous = await app.draw();
      assert.equal(previous.width, compact ? 380 : 900);
      if (theme === "oled") assert.equal(previous.background, "#000000");
      const poses = new Set();
      for (const preset of ["wave", "bloom", "fan"]) {
        const view = await app.click(preset);
        assert.notEqual(view.play, previous.play);
        previous = view;
        const moving = animated(view);
        const clock = moving.pop();
        assert.equal(clock.frames[0].at, 0);
        assert.equal(clock.frames[1].at, 1280);
        assert.deepEqual([...new Set(moving.map(layer => layer.frames[0].at))],
          Array.from({ length: 9 }, (_, i) => i * 60));
        assert.ok(view.layers.length <= 192);
        assert.ok(view.layers.reduce((sum, l) => sum + l.frames.length, 0) <= 488);
        assert.ok(view.layers.every(layer => layer.x >= 0 && layer.y >= 0 &&
          layer.x + layer.width <= view.width && layer.y + layer.height <= view.height));
        assert.ok(view.layers.filter(l => l.kind === "button").every(l => l.frames.length === 0));
        poses.add(JSON.stringify(moving.map(l => [l.x, l.y, l.width, l.height])));
        for (const layer of moving) {
          const last = layer.frames.at(-1);
          assert.equal(last.at - layer.frames[0].at, 800);
          assert.deepEqual(last, { at: last.at, dx: 0, dy: 0, opacity: 1, scale: 1, angle: 0 });
          for (const frame of layer.frames) {
            const x = layer.x + layer.width / 2 + frame.dx;
            const y = layer.y + layer.height / 2 + frame.dy;
            const rx = layer.width * frame.scale / 2, ry = layer.height * frame.scale / 2;
            assert.ok(x - rx >= (compact ? 20 : 26) && x + rx <= (compact ? 360 : 526));
            assert.ok(y - ry >= (compact ? 66 : 80) && y + ry <= (compact ? 325 : 460));
          }
        }
      }
      assert.equal(poses.size, 3);
    }
  }
});

test("steppers replay each change, enforce both boundaries and restore defaults", async () => {
  const app = setup();
  const start = await app.draw();
  const longer = await app.click("duration.up");
  assert.notEqual(longer.play, start.play);
  assert.equal(end(longer), 1330);
  const adjusted = await app.click("gap.down");
  assert.notEqual(adjusted.play, longer.play);
  assert.equal(end(adjusted), 1250);
  assert.ok(labels(adjusted).includes("1.25 s"));
  const replay = await app.click("replay");
  assert.notEqual(replay.play, adjusted.play);
  assert.deepEqual(replay.layers, adjusted.layers);
  Object.assign(app.input.state, { duration: 1550, gap: 150 });
  await app.click("duration.up");
  const high = await app.click("gap.up");
  assert.equal(end(high), 2880);
  assert.equal(button(high, "duration.up").enabled, false);
  assert.equal(button(high, "gap.up").enabled, false);
  assert.equal((await app.click("duration.up")).play, high.play);
  Object.assign(app.input.state, { duration: 300, gap: 10 });
  await app.click("duration.down");
  const low = await app.click("gap.down");
  assert.equal(end(low), 250);
  assert.equal(button(low, "duration.down").enabled, false);
  assert.equal(button(low, "gap.down").enabled, false);
  assert.equal(end(await app.click("reset")), 1280);
});

test("both reduced-motion settings skip all keyframes and retain the final pose", async () => {
  const app = setup();
  const animatedBloom = await app.click("bloom");
  const quiet = await app.click("reduce");
  assert.equal(animated(quiet).length, 0);
  assert.equal(button(quiet, "replay").enabled, false);
  assert.ok(labels(quiet).includes("Still preview"));
  for (const layer of animated(animatedBloom).slice(0, -1)) {
    assert.ok(quiet.layers.some(l => layer.x === l.x && layer.y === l.y && layer.fill === l.fill));
  }
  for (const id of ["replay", "wave", "duration.up"]) assert.equal(end(await app.click(id)), 0);
  assert.equal(end(await app.click("reduce")), 1330);
  const forced = setup("zh-TW", { reducedMotion: true });
  for (const id of ["reduce", "replay", "bloom", "gap.up"]) {
    const view = await forced.click(id);
    assert.equal(button(view, "reduce").enabled, false);
    assert.equal(button(view, "reduce").text, "系統已減少動效");
    assert.equal(animated(view).length, 0);
  }
});

test("paper works independently in the README project and enforces a bounded frame budget", async () => {
  const sample = fixture("README.md").split("```js\n")[1].split("```")[0];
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

test("slider releases and keyboard buttons share the same duration and interval steps", async () => {
  const app = setup();
  const first = await app.draw();
  assert.equal(button(first, "duration").steps, 27);
  assert.equal(button(first, "gap").steps, 16);
  assert.equal(end(await app.draw("action", "duration", 1)), 1600 + 60 * 8);
  assert.equal(end(await app.draw("action", "gap", 0)), 1600);
  assert.equal(end(await app.click("duration.down")), 1550);
  assert.equal(end(await app.click("reset")), 1280);
});
