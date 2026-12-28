import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateManifest } from "../validate.mjs";
import { sampleBundle } from "./sample.mjs";

const sample = sampleBundle("appearance");
const runtime = ["scene", "runtime", "simulator"].map(f => readFileSync(new URL("../" + f + ".js", import.meta.url), "utf8"));
const { createLumina, createSimulator } = new Function(runtime.join("\n") + "\nreturn {createLumina,createSimulator}")();
const build = new Function("ui", "scene", '"use strict";\n' + sample.main + "\nreturn main;");

// Use only the packaged example and offline SDK. Capture effects without touching the clipboard or settings.
async function studio(options = {}) {
  const simulator = createSimulator();
  let out;
  const layers = () => out.view.scene.layers;
  const find = id => layers().find(node => node.id === id);
  async function click(id, edits = {}, value) {
    if (id) assert.ok(find(id)?.enabled, id);
    const fields = out ? layers().filter(c => c.kind === "input").map(c => [c.id, c.value]) : [];
    const form = { ...Object.fromEntries(fields), ...edits };
    const event = id ? { type: "action", id, value: value ?? form[id] ?? null } : { type: "open" };
    const input = simulator.input(sample, { ...options, state: out?.state, storage: out?.storage ?? options.storage, event, form });
    const sdk = createLumina(input, () => assert.fail("Unexpected service request"));
    out = await sdk.run(build(sdk.ui, sdk.scene));
    if (id !== "copy" && id !== "manage") assert.equal(out.effect, null);
    return out;
  }
  await click();
  return { click, layers, find };
}

function copied(output) {
  assert.equal(output.effect.type, "copy");
  const appearance = JSON.parse(output.effect.text);
  const manifest = { api: 1, id: "test.glaze", version: "0.1.0", name: "Glaze", author: "Example",
    permissions: ["appearance"], appearance };
  validateManifest(manifest);
  return appearance;
}

test("Glaze Studio copies six usable color pairs and resets to its actual installed preset", async () => {
  const app = await studio();
  const pairs = new Set();
  for (let i = 0; i < 6; i++) {
    await app.click("glaze." + i);
    const pair = copied(await app.click("copy"));
    assert.equal(pair.accentLight, app.find("accentLight").value);
    assert.equal(pair.accentDark, app.find("accentDark").value);
    if (!i) assert.deepEqual(pair, sample.appearance);
    pairs.add(pair.accentLight + pair.accentDark);
    await app.click("view");
  }
  assert.equal(pairs.size, 6);
  assert.deepEqual((await app.click("reset")).storage, {});
  assert.deepEqual(copied(await app.click("copy")), sample.appearance);
});

test("the preview tracks layout and motion, keeps edits across visits and never applies a draft itself", async () => {
  const app = await studio({ locale: "zh-TW", width: 390, height: 650 });
  const before = app.find("replay").x;
  await app.click("dark");
  await app.click("rail.left");
  assert.ok(app.find("replay").x > before);
  await app.click("home.right");
  await app.click("radius", {}, 1);
  await app.click("motionScale", {}, 0.75);
  await app.click("accentDark", { accentDark: "f4c997" });
  const replay = app.find("replay");
  assert.equal(replay.radius, 20);
  assert.equal(replay.fill, "#F4C997");
  assert.equal(replay.frames.at(-1).at, 750);
  assert.ok(app.layers().some(layer => layer.kind === "image" && layer.text === "night"));
  const result = await app.click("copy", { accentLight: "#bc4422" });
  const draft = copied(result);
  assert.deepEqual(draft, { accentLight: "#BC4422", accentDark: "#F4C997", radius: 20,
    motionScale: 1.5, railSide: "left", homeAlign: "right" });
  const reopened = await studio({ storage: result.storage, reducedMotion: true });
  assert.ok(reopened.layers().every(layer => !layer.frames.length));
  assert.deepEqual(copied(await reopened.click("copy")), draft);
  assert.deepEqual((await reopened.click("manage")).effect, { type: "navigate", target: "community" });
});

test("bad hex input cannot copy a stale draft, and a preset repairs the form", async () => {
  const app = await studio({ locale: "zh-CN" });
  const invalid = await app.click("copy", { accentDark: "#0000" });
  assert.equal(invalid.effect, null);
  assert.equal(app.find("copy").enabled, false);
  assert.equal(app.find("accentDark").value, "#0000");
  await app.click("glaze.0");
  await app.click("motionScale", {}, 0);
  assert.ok(app.layers().every(layer => !layer.frames.length));
  assert.equal(copied(await app.click("copy")).motionScale, 0);
});
