import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { validatePackage } from "../validate.mjs";

// Only execute this repository's SDK and fixed example fixture.
const read = name => readFileSync(join(import.meta.dirname, "..", name), "utf8");
const { createScene, createLumina } = new Function(
  read("scene.js") + "\n" + read("runtime.js") + "\nreturn {createScene,createLumina};"
)();
const { scene: s, build } = createScene("Cove");
const tile = s.box(1, 2, 10, 20, { fill: "#adddce80" });
const button = s.button("go", "Play", 12, 4, 100, 42);
const frame = s.frame(0);
const fails = (run, code = "invalid_argument") => assert.throws(run, { code });

test("using a host wallpaper keeps the fallback color and accepts only a boolean", () => {
  const data = build([tile], { wallpaper: true, background: "#122334" });
  assert.equal(data.wallpaper, true);
  assert.equal(data.background, "#122334");
  for (const wallpaper of [null, 0, "file", {}, []]) fails(() => build([tile], { wallpaper }));
});

test("canonical scene data has one flat, JSON-safe layer list and no extra fields", () => {
  const circle = s.circle(15, 10, 5, { stroke: "#012345", border: 1 });
  assert.deepEqual([circle.x, circle.y, circle.width, circle.height, circle.radius], [10, 5, 10, 10, 5]);
  const data = build([tile, [false, circle, [null, undefined, button]], s.text(0, 1, 2, 7, 8)]);
  assert.deepEqual(data, {
    title: "Cove", width: 900, height: 540, background: "#F6F5F1", wallpaper: false, play: "main",
    layers: [tile, circle, button, s.text("0", 1, 2, 7, 8)]
  });
  assert.deepEqual(data, JSON.parse(JSON.stringify(data)));
  for (const layer of data.layers) {
    assert.deepEqual(Object.keys(layer).sort(), [
      "kind", "x", "y", "width", "height", "fill", "radius", "stroke", "border", "text",
      "color", "size", "weight", "align", "id", "enabled", "frames"
    ].sort());
  }
  assert.deepEqual(frame, { at: 0, dx: 0, dy: 0, scale: 1, opacity: 1, angle: 0 });
  assert.equal(data.layers[0].fill, "#adddce80");
  assert.equal(data.layers[2].id, "go");
  assert.equal(build(s.button("off", "Off", 0, 0, 1, 1, { enabled: false })).layers[0].enabled, false);
  data.layers[0].x++;
  assert.equal(tile.x, 1);
});

test("reject invalid scene sizes, IDs, colors, unknown keys and malformed layers", () => {
  for (const options of [
    { width: 319 }, { height: 1201 }, { width: 800.5 }, { background: "#FFFFFF80" },
    { title: "  " }, { title: "a\nb" }, { title: "x".repeat(121) }, { save: true }
  ]) fails(() => build(tile, options));
  fails(() => build([], {}), "invalid_view");
  fails(() => build([button, [button]]), "duplicate_id");
  fails(() => build(tile, { play: "constructor" }), "invalid_id");
  for (const key of ["prototype", "", "bad id", "1", "x".repeat(65)]) {
    fails(() => s.button(key, "X", 1, 2, 3, 4), "invalid_id");
  }
  for (const extra of [
    { id: "go" }, { width: 0 }, { height: NaN }, { x: Infinity }, { y: -1201 },
    { text: "extra" }, { fill: "#fff" }, { stroke: "#1234567" }, { color: "blue" },
    { radius: -1 }, { border: 13 }, { weight: 600.5 }, { size: 129 }, { align: "start" },
    { kind: "script" }, { enabled: 0 }, { rotate: 90 }, { frames: {} }
  ]) fails(() => build({ ...tile, ...extra }));
  fails(() => build({ kind: "text", text: "x" }));
  fails(() => s.circle(20, 20, 2, { radius: 3 }));
  fails(() => s.box(0, 0, 3, 3, { onclick: () => {} }));
  for (const value of ["x\ty", "x\u202Ey", "x\u2028y", "\ud800", "🌅".repeat(201)]) {
    fails(() => s.text(value, 1, 2, 3, 4));
  }
  assert.equal(s.text("🌅".repeat(200), 1, 2, 3, 4).text.length, 400);
  assert.equal(build(tile, { width: 1920, height: 1200, play: "tour:2" }).play, "tour:2");
  assert.equal(build(tile, { width: 320, height: 200 }).width, 320);
});

test("group, animation, delay and stagger leave reusable layers and poses unchanged", () => {
  const frames = [frame, s.frame(30, { dy: 8 })];
  const pair = s.animate([tile, tile], frames);
  const group = s.group(-2, 1, [pair, false]);
  assert.deepEqual(group.map(item => [item.x, item.y]), [[-1, 3], [-1, 3]]);
  const delayed = s.stagger([group, false, [], s.delay(pair, 5)], 10, 20);
  assert.deepEqual(delayed.map(item => item.frames.map(f => f.at)), [[20, 50], [20, 50], [35, 65], [35, 65]]);
  assert.deepEqual(tile.frames, []);
  assert.equal(pair[0].x, 1);
  delayed[0].frames[0].dx = 2;
  assert.equal(delayed[1].frames[0].dx, 0);
  assert.equal(frames[0].dx, 0);
  fails(() => s.group(1920, 0, tile));
  fails(() => s.delay(pair, 10000));
  fails(() => s.stagger([pair, pair], -1));
});

test("curve sampling uses absolute milliseconds, ordered endpoints and relative sequences", () => {
  const a = s.tween({ scale: 0.2 }, {}, { duration: 99, easing: "linear" });
  const b = s.tween({}, { opacity: 0.4 }, { duration: 50, steps: 2, easing: "linear" });
  const keys = s.sequence([], a, b);
  assert.deepEqual(keys.map(f => f.at), [0, 99, 124, 149]);
  assert.equal(keys[2].opacity, 0.7);
  assert.equal(s.sequence(a, [s.frame(25)])[2].at, 124);
  assert.equal(b[0].at, 0);
  const sampled = s.sample(9, t => ({ dx: t * 100 }), { steps: 2, delay: 1, easing: t => t * t });
  assert.deepEqual(sampled.map(key => [key.at, key.dx]), [[1, 0], [6, 25], [10, 100]]);
  for (const easing of ["linear", "in", "out", "inOut"]) {
    const track = s.tween({ dy: -112 }, { opacity: 0.3 }, { easing, steps: 5 });
    assert.equal(track.length, 6);
    assert.equal(track[0].dy, -112);
    assert.equal(track.at(-1).opacity, 0.3);
  }
  fails(() => s.sequence(b, a));
  fails(() => s.sample(50, () => undefined));
  fails(() => s.sample(50, () => ({}), { steps: 51 }));
  fails(() => s.sample(1, () => ({}), { easing: "toString" }));
  fails(() => s.sample(1, () => ({}), { easing: () => Infinity }));
  fails(() => s.tween({}, {}, { delay: 9999, duration: 2 }));
});

test("frame, time and layer budgets are enforced before reduced motion", () => {
  for (const patch of [{ dx: 1921 }, { dy: -1201 }, { scale: 0 }, { scale: 3.1 }, { opacity: 1.1 }, { rotation: 1 }]) {
    fails(() => s.frame(1, patch));
  }
  for (const at of [-1, 10001, NaN, 0.5]) fails(() => s.frame(at));
  fails(() => s.animate(tile, [frame, frame]));
  fails(() => s.animate(tile, [s.frame(10), frame]));
  const track = s.sample(10000, t => ({ opacity: t }), { steps: 63 });
  assert.equal(track.length, 64);
  fails(() => s.animate(tile, [...track, frame]), "too_large");
  assert.equal(build(Array(192).fill(tile)).layers.length, 192);
  fails(() => build(Array(193).fill(tile)), "too_large");
  const cyclic = [];
  cyclic.push(cyclic);
  fails(() => build(cyclic), "too_large");
  const animated = s.animate(Array(12).fill(tile), track);
  assert.equal(build(animated).layers.length, 12);
  const reduced = createScene("Still", true).build;
  for (const render of [build, reduced]) {
    fails(() => render([animated, s.animate(tile, [frame])]), "too_large");
  }
  const result = reduced([tile, animated]).layers;
  assert.deepEqual(result[0].frames, []);
  assert.deepEqual(result[1].frames, [s.frame(0)]);
  assert.equal(animated[0].frames.length, 64);
});

const fixture = name => read("../examples/studio-native/" + name);
const library = fixture("lib/tide.js");
const images = ["button", "drawer", "frostmere", "glass", "glint", "menu"].map(name =>
  [name, readFileSync(join(import.meta.dirname, "../../examples/studio-native/assets", name + ".png"))]);
const { assets, ...pkg } = validatePackage({
  ...JSON.parse(fixture("lumina.json")),
  main: library + "\n;\n" + fixture("main.js"),
  assets: Object.fromEntries(images.map(([name, data]) => [name, data.toString("base64")]))
});
const sizes = Object.fromEntries(images.map(([name, data]) =>
  [name, { width: data.readUInt32BE(16), height: data.readUInt32BE(20) }]));
const compile = src => new Function("ui", "scene", "lumina", '"use strict";\n' + src + "\nreturn main;");
const example = compile(pkg.main);

function setup(options = {}) {
  const locale = options.locale ?? "en";
  const input = {
    locale, theme: "light", reducedMotion: false, extension: { ...pkg, name: pkg.name[locale] },
    form: {}, storage: {}, state: {}, current: "i0", assets: sizes,
    instances: Array.from({ length: 7 }, (_, i) => ({
      id: "i" + i, name: "Instance " + i, running: i === 1, mcVersion: "1.21.1", loader: "Fabric"
    })),
    ...options
  };
  async function draw(id, type = id ? "action" : "open") {
    const app = createLumina(structuredClone({ ...input, event: { type, id, value: null } }),
      () => assert.fail("Unexpected network access"));
    const result = await app.run(example(app.ui, app.scene, app.lumina));
    input.state = result.state;
    assert.equal(app.ctx.scene, app.scene);
    assert.equal(result.view.motion, "none");
    assert.deepEqual(result.view.rows, []);
    assert.equal(result.view.screen, undefined);
    assert.deepEqual(result.storage, {});
    const scene = result.view.scene;
    assert.equal(scene.title, pkg.name[locale]);
    return { ...scene, effect: result.effect, find: key => scene.layers.find(layer => layer.id === key) };
  }
  return { input, draw };
}

test("ui.scene requires explicit permission and Tide also works in a second project", async () => {
  const input = { extension: { name: "Second", permissions: [] }, event: { type: "open" }, state: {} };
  const denied = createLumina(input);
  assert.equal(denied.scene, undefined);
  fails(() => denied.ui.scene([]), "permission_denied");
  input.extension.permissions.push("ui.scene");
  const app = createLumina(input);
  const main = compile(library + '\nfunction main() { return ui.scene(lumina.use("tide").rise(scene.circle(90, 70, 30))); }');
  const result = await app.run(main(app.ui, app.scene, app.lumina));
  assert.equal(result.view.scene.layers[0].frames[0].dy, 28);
  assert.equal(result.view.scene.layers[0].frames.at(-1).dy, 0);
});

test("Frostmere fits the viewport in all locales and themes, with finite snowfall", async () => {
  assert.deepEqual(pkg.permissions, ["ui.scene", "instances.read", "instances.select", "game.launch"]);
  assert.equal(pkg.refreshMs, undefined);
  for (const [locale, launch] of Object.entries({ en: "Play", "zh-CN": "启动游戏", "zh-TW": "啟動遊戲" })) {
    for (const theme of ["light", "dark", "oled"]) {
      for (const [areaWidth, areaHeight] of [[820, 442], [900, 522], [1080, 642], [1400, 862]]) {
        const app = setup({ locale, theme, window: { width: areaWidth, height: areaHeight, scale: 1 } });
        // Frostmere limits the internal canvas to 1320 px and preserves the host's aspect ratio.
        const width = Math.min(areaWidth, 1320), height = Math.round(areaHeight * width / areaWidth);
        const first = await app.draw();
        assert.equal(first.width, width);
        assert.equal(first.height, height);
        const background = first.layers[0];
        assert.equal(background.kind, "image");
        assert.equal(background.text, "frostmere");
        assert.equal(background.fit, "cover");
        assert.deepEqual([background.width, background.height], [width, height]);
        assert.equal(first.effect, null);
        assert.equal(first.find("launch").text, launch);
        const duration = Math.max(...first.layers.flatMap(l => l.frames.map(f => f.at)));
        assert.ok(duration > 0 && duration <= 3100);
        const glint = first.layers.find(l => l.kind === "image" && l.text === "glint");
        const rim = first.layers.find(l => l.kind === "image" && l.text === "glass");
        assert.equal(glint.y, rim.y);
        assert.ok(glint.height <= 6 && glint.frames.at(-1).dx > 0);
        assert.ok(glint.x + glint.width + glint.frames.at(-1).dx <= rim.x + rim.width);
        assert.equal(glint.frames.at(-1).opacity, 0);
        assert.equal((await app.draw(null, "context")).play, first.play);
        assert.notEqual((await app.draw("replay")).play, first.play);
        const menu = await app.draw("switch");
        assert.ok(menu.find("close"));
        assert.ok(menu.find("choose.1"));
        assert.ok(!(await app.draw("close")).layers.some(l => l.text === "glint"));
        for (const view of [first, menu]) {
          assert.ok(view.layers.every(l => l.x >= 0 && l.y >= 0 &&
            l.x + l.width <= width && l.y + l.height <= height));
          for (const l of view.layers.filter(l => l.kind === "image")) assert.ok(assets[l.text]);
        }
      }
    }
  }
  const app = setup({ reducedMotion: true });
  for (const still of [await app.draw(), await app.draw("switch")]) {
    assert.equal(still.find("replay"), undefined);
    assert.ok(!still.layers.some(l => l.text === "glint"));
    assert.ok(still.layers.every(l => l.frames.every(f => f.at === 0)));
  }
});

test("native actions navigate, paginate, select and launch without automatic effects", async () => {
  const app = setup();
  const first = await app.draw();
  assert.equal(first.find("previous"), undefined);
  assert.ok(first.find("switch"));
  for (const target of ["settings", "browse"]) {
    assert.deepEqual((await app.draw(target)).effect, { type: "navigate", target });
  }
  assert.deepEqual((await app.draw("launch")).effect, { type: "launch" });
  const menu = await app.draw("switch");
  assert.equal(menu.find("previous").enabled, false);
  assert.equal(menu.find("choose.0"), undefined);
  for (const target of ["create", "import"]) {
    assert.deepEqual((await app.draw(target)).effect, { type: "navigate", target });
  }
  assert.equal((await app.draw("next")).effect, null);
  assert.equal((await app.draw("next")).find("next").enabled, false);
  await app.draw("previous");
  const switchTo = await app.draw("choose.2");
  assert.deepEqual(switchTo.effect, { type: "select", id: "i5" });
  assert.equal(switchTo.find("choose.0"), undefined);
  app.input.current = "i5";
  await app.draw(null, "context");
  assert.equal((await app.draw("switch")).find("choose.2"), undefined);
  assert.deepEqual((await app.draw("choose.0")).effect, { type: "select", id: "i3" });
  app.input.current = "i1";
  const running = await app.draw(null, "context");
  assert.equal(running.find("launch").enabled, false);
  assert.equal((await app.draw("launch")).effect, null);
});

test("stale clicks cannot select a replacement row or launch a newly selected instance", async () => {
  const app = setup();
  await app.draw();
  await app.draw("switch");
  app.input.instances.reverse();
  assert.deepEqual((await app.draw("choose.2")).effect, { type: "select", id: "i2" });
  await app.draw("switch");
  app.input.instances.shift();
  assert.equal((await app.draw("choose.0")).effect, null);
  app.input.current = "i3";
  assert.equal((await app.draw("launch")).effect, null);
  app.input.instances.find(x => x.id === "i3").name = "\u202e\n" + "🌅".repeat(500);
  const long = await app.draw(null, "context");
  assert.ok(long.layers.some(layer => layer.text.endsWith("…")));
  app.input.current = "";
  const none = await app.draw(null, "context");
  assert.equal(none.find("launch"), undefined);
  assert.ok((await app.draw("pick")).find("choose.0"));
  app.input.instances = [];
  const empty = await app.draw(null, "context");
  assert.equal(empty.find("launch"), undefined);
  assert.equal(empty.find("choose.0"), undefined);
  assert.ok(empty.find("create") && empty.find("import"));
  assert.deepEqual((await app.draw("create")).effect, { type: "navigate", target: "create" });
  assert.deepEqual((await app.draw("import")).effect, { type: "navigate", target: "import" });
});
