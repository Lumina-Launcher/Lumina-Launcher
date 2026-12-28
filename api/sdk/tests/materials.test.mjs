import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sampleBundle } from "./sample.mjs";

const source = file => readFileSync(new URL("../" + file + ".js", import.meta.url), "utf8");
const sdk = new Function(["scene", "runtime", "simulator"].map(source).join("\n") + "\nreturn {createLumina, createSimulator}")();
const pkg = sampleBundle("materials");
const main = new Function("ui", "scene", "lumina", '"use strict";\n' + pkg.main + "\nreturn main;");

function session(options = {}) {
  const sim = sdk.createSimulator();
  let state = {}, cells = [], form = {};
  const find = id => cells.find(cell => cell.id === id);
  return async (id, edits = {}, override = {}) => {
    const target = find(id);
    if (id) assert.ok(target?.enabled, "Missing or disabled control " + id);
    const event = id ? { type: "action", id, value: target.kind === "toggle" ? !target.checked : edits[id] ?? null }
      : { type: "open" };
    const input = sim.input(pkg, { ...options, event, state, form: { ...form, ...edits } });
    const app = sdk.createLumina({ ...input, ...override }, () => assert.fail("Unexpected request"));
    const output = await app.run(main(app.ui, app.scene, app.lumina));
    const { width, height, layers } = output.view.scene;
    for (const layer of layers) {
      assert.ok(layer.x >= 0 && layer.y >= 0 && layer.x + layer.width <= width && layer.y + layer.height <= height);
    }
    cells = layers;
    form = Object.fromEntries(cells.filter(cell => cell.kind === "input").map(cell => [cell.id, cell.value]));
    state = output.state;
    assert.ok(Buffer.byteLength(JSON.stringify(state)) <= 65536);
    return { find, effect: output.effect, text: cells.map(cell => cell.text).join("\n") };
  };
}

for (const locale of ["zh-CN", "zh-TW", "en"]) {
  test(locale + " · stack choices, checkmarks, pending filter and export", async () => {
    const render = session({ locale, width: 360, height: 640, theme: "dark" });
    assert.match((await render()).text, /204/);
    const first = await render("stack.0");
    assert.match(first.find("stack.0").text, /^16 /);
    await render("done.0");
    const all = (await render("save")).effect;
    assert.equal(all.type, "export");
    assert.match(all.text, /\[x\] 132 × .*minecraft:oak_planks/);
    assert.match(all.text, /16\t8 /);
    const pending = await render("pending");
    assert.doesNotMatch(pending.text, /132/);
    assert.doesNotMatch((await render("save")).effect.text, /minecraft:oak_planks/);
    await render("pending");
    assert.equal((await render("done.0")).find("done.0").checked, false);
    assert.equal((await render()).find("stack.0").text, "64  ↻");
  });
}

test("single-slot items, shulker boxes, name and ID filters, source groups and no shared list", async () => {
  const materials = [
    { id: "minecraft:oak_planks", name: "Oak planks", count: 64 * 29 + 3 },
    { id: "garden:hand_tool", name: "Cultivator", count: 34 }
  ];
  const render = session({ locale: "en" });
  const visit = id => render(id, {}, { materials });
  const initial = await visit();
  assert.match(initial.text, /1 box\s+·\s+2 stacks\s+·\s+3 items/);
  assert.match(initial.text, /Need 31 slots\s+·\s+2 boxes/);
  assert.match(initial.text, /Last box 4 \/ 27/);
  await visit("source.next");
  assert.doesNotMatch((await visit("save")).effect.text, /Cultivator/);
  await visit("source.next");
  await visit("stack.0");
  const tools = await visit("stack.0");
  assert.match(tools.text, /1 box\s+·\s+7 items/);
  assert.match(tools.text, /Need 64 slots\s+·\s+3 boxes/);
  assert.match(tools.text, /Last box 10 \/ 27/);
  assert.match((await visit("done.0")).text, /Need 30 slots\s+·\s+2 boxes/);
  await visit("source.next");
  const found = await render("query", { query: "GARDEN:" }, { materials });
  assert.match(found.text, /Cultivator/);
  assert.doesNotMatch(found.text, /Oak planks/);
  const empty = await render(null, {}, { materials: [] });
  assert.equal(empty.find("save"), undefined);
  assert.equal((await render("blueprints", {}, { materials: [] })).effect.target, "blueprints");
});

test("a large checklist exports only the marked page and keeps checks through paging", async () => {
  const materials = Array.from({ length: 1300 }, (_, index) => ({ id: "tools:item_" + index, name: "Part " + index, count: 64 }));
  const render = session({ locale: "en" });
  const visit = id => render(id, {}, { materials });
  assert.equal((await visit()).find("save").text, "Export page");
  await visit("done.0");
  await visit("next");
  assert.doesNotMatch((await visit("save")).effect.text, /tools:item_0\)/);
  assert.equal((await visit("back")).find("done.0").checked, true);
  assert.match((await visit("save")).effect.text, /\[x\] 64 × Part 0/);
});
