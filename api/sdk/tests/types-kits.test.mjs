import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { kitSources } from "../examples.mjs";

const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
const entries = JSON.parse(read("../../types/kits.json"));
const sources = Object.fromEntries(Object.entries(kitSources).map(([name, project]) =>
  [name, read("../../examples/" + project + "/lib/" + name + ".js")]));
const create = new Function(read("../scene.js") + "\n" + read("../runtime.js") + "\nreturn createLumina")();

function setup(locale = "en") {
  const app = create({
    extension: { name: "Types", permissions: ["ui.scene"] }, event: { type: "open" },
    locale, theme: "light", form: {}, state: {}, storage: {}
  }, () => assert.fail("Type examples must work offline"));
  // Only repository libraries and dictionary expressions are evaluated.
  new Function("lumina", "scene", '"use strict";\n' + Object.values(sources).join("\n;\n"))(app.lumina, app.ctx.scene);
  const kits = Object.fromEntries(Object.keys(sources).map(name => [name, app.lumina.use("kit." + name)]));
  const values = Object.fromEntries(entries.map(({ name, example }) => {
    const fn = new Function("ctx", '"use strict";\nreturn (' + example + "\n)");
    return [name, fn(app.ctx)];
  }));
  return { app, kits, values };
}

function translations(lines) {
  assert.equal(lines.length, 3);
  for (const line of lines) assert.ok(typeof line === "string" && line.trim());
  assert.match(lines[0], /\p{Script=Han}/u);
  assert.match(lines[1], /\p{Script=Han}/u);
  assert.match(lines[2], /[A-Za-z]/);
}

test("the kit dictionary covers named public JSDoc types and excludes private helpers", () => {
  const { kits } = setup();
  const declarations = new Map();
  for (const [library, source] of Object.entries(sources)) {
    const docs = [...source.matchAll(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*function\s+(\w+)/g)]
      .filter(([, , method]) => Object.hasOwn(kits[library], method))
      .map(([, doc]) => doc).join("\n");
    for (const [, type, name] of source.matchAll(/@typedef\s+\{([^*\n]+)\}\s+(\w+)/g)) {
      if (new RegExp("\\b" + name + "\\b").test(docs)) declarations.set(name, { library, type });
    }
  }
  assert.deepEqual(entries.map(row => row.name).sort(), [...declarations.keys()].sort());
  const compact = text => text.replace(/\s/g, "").replaceAll(";", ",");
  for (const row of entries) {
    const { name, fields } = row;
    const { library, type } = declarations.get(name);
    assert.equal(row.library, library, name);
    assert.equal(compact(row.syntax), compact("type " + name + " = " + type), name);
    translations(row.description);
    assert.doesNotMatch(row.example, /\bawait\b|https?:\/\/|\.{3}|…|;\s*$/);
    if (type.startsWith("{")) {
      const members = fields.map(field => {
        translations(field.description);
        assert.equal(typeof field.optional, "boolean");
        return field.name + (field.optional ? "?" : "") + ":" + field.type;
      });
      assert.equal(compact("{" + members.join(",") + "}"), compact(type), name);
    } else assert.deepEqual(fields, [], name);
  }
});

test("curve and timeline expressions produce an animated native layer", async () => {
  const { app, kits: { curve, layout, timeline }, values: v } = setup();
  const anchor = v.CurveKitPoint;
  const move = curve.offset(v.CurveKitPath, anchor);
  const time = v.CurveKitEase(0.5);
  const point = v.CurveKitPath(time);
  assert.deepEqual(move(time), { dx: point.x - anchor.x, dy: point.y - anchor.y });
  const lane = timeline.lane(v.TimelineKitProperty, [[0, 1], [100, 0]]);
  assert.equal(lane[0][v.TimelineKitProperty], 1);
  const track = v.TimelineKitTrack;
  const tracks = timeline.cascade(track, 3, 30, v.TimelineKitOrder);
  assert.deepEqual(tracks.map(t => t[0].at), [30, 0, 30]);
  const result = await app.run(ctx => {
    const boxes = layout.columns(v.LayoutRect, [1, 1, 1], 4).map(r => ctx.scene.box(...layout.args(r)));
    return ctx.ui.scene(timeline.apply(boxes, tracks));
  });
  assert.deepEqual(result.view.scene.layers.map(l => l.frames), tracks);
  assert.equal(result.effect, null);
});

test("data fields keep missing values last and keys preserve their types", () => {
  const { kits: { data }, values: { Key: key, Field: missing } } = setup();
  assert.deepEqual(data.uniqueBy([key, 1, "1", key], x => x), [key, 1, "1"]);
  assert.deepEqual(data.search([missing, undefined, key], "null"), []);
  for (const order of ["asc", "desc"]) {
    assert.deepEqual(data.sortBy([missing, undefined, key], x => x, order), [key, missing, undefined]);
  }
});

test("localized choices and bounds work on pages and native scenes", async () => {
  for (const locale of ["zh-CN", "zh-TW", "en"]) {
    const { app, kits: { widget }, values: { WidgetArea: area, WidgetChoice: item, WidgetBounds: options } } = setup(locale);
    const { min, max, step } = options;
    const page = widget.tabs(app.ctx, [item], item.id);
    assert.equal(page[0].label, "[" + item.label[locale] + "]");
    const result = await app.run(ctx => ctx.ui.scene([
      widget.sceneTabs(ctx, area, [item], item.id),
      widget.sceneStepper(ctx, { ...area, y: area.y + area.height + 8 }, "count", "Count", min, options)
    ]));
    const [tab, dec, , inc] = result.view.scene.layers;
    assert.equal(tab.text, page[0].label);
    assert.equal(dec.enabled, false);
    assert.equal(inc.enabled, min + step <= max);
    assert.equal(result.effect, null);
  }
});
