import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { test } from "node:test";

// Load only bundled SDK code, this local kit and its own reference examples.
const sdk = resolve(import.meta.dirname, "..");
const read = file => readFileSync(join(sdk, file), "utf8").replaceAll("\r\n", "\n");
const library = "../examples/workbench/lib/widget.js";
const kit = read(library);
const entries = JSON.parse(read("../reference/kit-widget.json"));
const runtime = read("runtime.js");
const create = new Function(read("scene.js") + "\n" + runtime + "\nreturn createLumina")();
const withoutScene = new Function(runtime + "\nreturn createLumina")();
const register = new Function("lumina", '"use strict";\n' + kit + "\nreturn widgetKit");
const area = Object.freeze({ x: 8, y: 12, width: 360, height: 40 });
const choices = Object.freeze([
  Object.freeze({ id: "oak", label: { en: "Oak", "zh-CN": "橡树", "zh-TW": "橡樹" } }),
  Object.freeze({ id: "birch", label: "Birch", disabled: true }),
  Object.freeze({ id: "pine", label: "Pine" })
]);
function load({ scene = false, locale = "en", theme = "light", event = { type: "open" },
                form = {}, state = {}, build = create } = {}) {
  const app = build({
    extension: { name: "Controls", permissions: scene ? ["ui.scene"] : [] },
    locale, theme, form, state, event, storage: {}
  }, () => assert.fail("Widget controls must work offline"));
  return { app, ctx: app.ctx, kit: register(app.lumina) };
}
const action = id => ({ type: "action", id, value: null });
const fails = (code, run) => assert.throws(run, e => e.code === code, code);

test("one MIT library registers without permissions or effects and assembles an ordinary page", async () => {
  const { app, kit: k } = load();
  assert.ok(kit.includes(read("LICENSE").trim()));
  assert.ok(Object.isFrozen(k));
  assert.equal(app.lumina.use("kit.widget"), k);
  assert.deepEqual(app.lumina.libraries(), ["kit.widget"]);
  const out = await app.run(ctx => ctx.ui.page("Library", [
    k.tabs(ctx, choices, "oak"),
    k.search(ctx, "q"),
    k.field(ctx, "name", "World"),
    k.picker(ctx, "trees", choices, "oak"),
    k.stepper(ctx, "slots", "Players", 6),
    k.status(ctx, "Game", "Ready", "success"),
    ...k.grid([ctx.ui.metric("Time", 20), ctx.ui.metric("Size", 42)]),
    k.pager(ctx, "list", 1, 1)
  ]));
  const [tabs, search, field, picker, count, status, metrics, pager] = out.view.rows;
  assert.equal(tabs[0].label, "[Oak]");
  assert.equal(tabs[0].variant, "primary");
  assert.equal(tabs[1].enabled, false);
  assert.deepEqual(search.map(c => c.id), ["q", "q.submit"]);
  assert.equal(field[1].label, "World");
  assert.equal(picker[0].enabled, false);
  assert.equal(count[1].value, "6");
  assert.equal(status[1].tone, "success");
  assert.equal(metrics.length, 2);
  assert.deepEqual([pager[0].enabled, pager[2].enabled], [false, false]);
  assert.equal(out.effect, null);
  assert.deepEqual([out.state, out.storage], [{}, {}]);
  assert.equal(out.view.scene, undefined);
});

test("a click, a typed query and a second click use the same IDs on both native surfaces", async () => {
  for (const scene of [false, true]) {
    let state = {};
    async function render(event, form = {}) {
      const { app, kit: k } = load({ scene, event, form, state });
      const result = await app.run(ctx => {
        const s = ctx.state;
        s.mode = k.selection(ctx, "mode", choices, s.mode ?? "oak");
        s.page ??= 1;
        s.count ??= 2;
        s.tab ??= "oak";
        if (ctx.event.type === "action") {
          const id = ctx.event.id;
          if (id === "q" || id === "q.submit") s.query = ctx.form.q;
          if (id === "page.next") s.page++;
          if (id === "page.prev") s.page--;
          if (id === "players.inc") s.count += 2;
          if (id === "players.dec") s.count -= 2;
          if (choices.some(item => item.id === id && !item.disabled)) s.tab = id;
        }
        const place = index => ({ ...area, y: 12 + index * 50 });
        const bounds = { min: 2, max: 4, step: 2 };
        if (scene) return ctx.ui.scene([
          k.sceneTabs(ctx, place(0), choices, s.tab),
          k.sceneSearch(ctx, place(1), "q"),
          k.scenePicker(ctx, place(2), "mode", choices, s.mode),
          k.scenePager(ctx, place(3), "page", s.page, 2),
          k.sceneStepper(ctx, place(4), "players", "Slots", s.count, bounds),
          k.sceneField(ctx, place(5), "name", "World"),
          k.sceneBadge(ctx, place(6), "Online", "success")
        ]);
        return ctx.ui.page("Library", [
          k.tabs(ctx, choices, s.tab), k.search(ctx, "q"),
          k.picker(ctx, "mode", choices, s.mode), k.pager(ctx, "page", s.page, 2),
          k.stepper(ctx, "players", "Slots", s.count, bounds), k.field(ctx, "name", "World")
        ]);
      });
      assert.equal(result.effect, null);
      state = structuredClone(result.state);
      return result.view.scene?.layers ?? result.view.rows.flat();
    }

    let controls = await render({ type: "open" });
    const get = id => controls.find(c => c.id === id);
    const draft = { q: "Harbour", name: "My world" };
    const click = async id => {
      assert.equal(get(id)?.enabled, true, id);
      controls = await render(action(id), draft);
    };
    assert.equal(get("mode.prev").enabled, false);
    assert.equal(get("players.dec").enabled, false);
    await click("mode.next");
    assert.equal(state.mode, "pine");
    assert.equal(get("mode.next").enabled, false);
    await click("mode.prev");
    assert.equal(state.mode, "oak");
    await click("pine");
    assert.equal(get("pine").text ?? get("pine").label, "[Pine]");
    await click("players.inc");
    assert.equal(state.count, 4);
    assert.equal(get("players.inc").enabled, false);
    await click("players.dec");
    await click("page.next");
    assert.equal(state.page, 2);
    assert.equal(get("page.next").enabled, false);
    await click("page.prev");
    await click("q.submit");
    assert.equal(state.query, "Harbour");
    assert.equal(get("name").value, "My world");
    controls = await render({ ...action("q"), value: "Pine" }, { q: "Pine" });
    assert.equal(state.query, "Pine");
    assert.equal(get("q").value, "Pine");
  }
});

test("selection handles changed data, disabled choices and unrelated events without writing state", () => {
  for (const [event, current, expected] of [
    [action("x.next"), "oak", "pine"], [action("x.next"), "pine", "pine"],
    [action("x.prev"), "pine", "oak"], [action("x.prev"), "oak", "oak"],
    [action("other"), "pine", "pine"], [{ type: "open" }, "birch", "oak"],
    [{ type: "context" }, "removed", "oak"]
  ]) {
    const { kit: k, ctx } = load({ event, state: Object.freeze({}) });
    assert.equal(k.selection(ctx, "x", choices, current), expected);
  }
  const { kit: k, ctx } = load({ scene: true });
  const long = Array.from({ length: 256 }, (_, i) => ({ id: "x" + i, label: "Item " + i }));
  const layers = k.scenePicker(ctx, area, "list", long, "x127");
  assert.equal(layers.length, 3);
  assert.equal(layers[1].text, "Item 127");
  assert.equal(k.tabs(ctx, choices, "birch")[0].label, "[Oak]");
});

test("draft overrides, localization and Unicode boundaries are consistent", () => {
  for (const [locale, find, tree, previous] of [
    ["en", "Search", "Oak", "Previous"], ["zh-CN", "搜索", "橡树", "上一页"], ["zh-TW", "搜尋", "橡樹", "上一頁"]
  ]) {
    const { ctx, kit: k } = load({ scene: true, locale, form: Object.freeze({ q: "Saved" }) });
    assert.equal(k.search(ctx, "q")[1].label, find);
    assert.equal(k.sceneSearch(ctx, area, "q")[0].text, find);
    assert.equal(k.picker(ctx, "p", choices, "oak")[1].label, tree);
    assert.equal(k.scenePager(ctx, area, "page", 1, 2)[0].text, previous);
    assert.equal(k.sceneBadge(ctx, area, choices[0].label).text, tree);
    assert.equal(k.field(ctx, "q", "Label")[1].value, "Saved");
    assert.equal(k.sceneField(ctx, area, "q", "Label", "Hint", "")[1].value, "");
    assert.equal(k.search(ctx, "q", "Hint", "🔎".repeat(1024))[0].value.length, 2048);
    fails("invalid_argument", () => k.sceneSearch(ctx, area, "q", "Hint", "🔎".repeat(1025)));
    fails("invalid_argument", () => k.status(ctx, "Test", "A\u202eB"));
    fails("invalid_argument", () => k.search(ctx, "q", "Hint", "a\nb"));
  }
});

test("scene widgets respect minimum sizes and remain disjoint at fractional widths", () => {
  const { ctx, kit: k } = load({ scene: true });
  for (const [width, height, draw] of [
    [3 * 56 + 2 * 8, 36, a => k.sceneTabs(ctx, a, choices, "oak")],
    [240, 36, a => k.scenePicker(ctx, a, "mode", choices, "oak")],
    [240, 36, a => k.scenePager(ctx, a, "page", 1, 1)],
    [176, 36, a => k.sceneSearch(ctx, a, "q")],
    [224, 36, a => k.sceneStepper(ctx, a, "p", "Players", 4)],
    [236, 36, a => k.sceneStepper(ctx, a, "p", "Players", 0, { step: 100 })],
    [216, 36, a => k.sceneField(ctx, a, "name", "Name")],
    [40, 24, a => [k.sceneBadge(ctx, a, "OK")]]
  ]) {
    for (const size of [width, width + 1 / 3, 320, 610.8, 1912]) {
      const a = Object.freeze({ ...area, width: size, height });
      const layers = ctx.ui.scene(draw(a)).scene.layers;
      let x = a.x;
      for (const layer of layers) {
        assert.ok(Math.abs(layer.x - x) < 1e-8);
        assert.equal(layer.y, a.y);
        assert.equal(layer.height, a.height);
        assert.deepEqual(layer.frames, []);
        x += layer.width + 8;
      }
      assert.ok(Math.abs(x - 8 - (a.x + size)) < 1e-8);
    }
    fails("invalid_argument", () => draw({ ...area, width: width - 1 }));
    fails("invalid_argument", () => draw({ ...area, height: height - 1 }));
  }
  fails("invalid_argument", () => k.sceneSearch(ctx, { ...area, x: 1920 }, "q"));
  fails("invalid_argument", () => k.sceneField(ctx, { ...area, width: Infinity }, "q", "World"));
  fails("invalid_argument", () => k.scenePager(ctx, null, "p", 1, 2));
});

test("visible state labels keep at least 4.5:1 foreground contrast across all themes", () => {
  const luminance = hex => {
    const [r, g, b] = hex.slice(1).match(/../g).map(c => parseInt(c, 16) / 255)
      .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const theme of ["light", "dark", "oled"]) {
    const { ctx, kit: k } = load({ scene: true, theme });
    const layers = ["normal", "muted", "accent", "success", "warning", "danger"]
      .map(tone => k.sceneBadge(ctx, area, "Ready", tone));
    for (const layer of [...layers, ...k.sceneSearch(ctx, area, "x")]) {
      const a = luminance(layer.fill), b = luminance(layer.color);
      assert.ok((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5, theme + " " + layer.text);
    }
  }
});

test("grid and IDs enforce the same boundaries as composed pages", () => {
  const { kit: k, ctx } = load();
  const cells = Object.freeze(Array.from({ length: 320 }, (_, i) => ctx.ui.button("b" + i, "Go")));
  assert.deepEqual(k.grid([]), []);
  assert.deepEqual(k.grid(cells.slice(0, 3)).map(row => row.length), [2, 1]);
  assert.equal(ctx.ui.page("All", k.grid(cells, 4)).rows.length, 80);
  fails("invalid_view", () => k.grid([...cells, ctx.ui.divider()], 4));
  fails("invalid_view", () => k.grid([cells.slice(0, 1)]));
  fails("invalid_argument", () => k.grid(cells, 1.1));
  fails("duplicate_id", () => k.grid([cells[0], cells[0]]));
  fails("invalid_id", () => k.grid([{ kind: "button", id: "__proto__" }]));
  fails("duplicate_id", () => ctx.ui.page("Mixed", [k.search(ctx, "q"), ctx.ui.button("q.submit", "Go")]));
  for (const [limit, draw] of [
    [57, key => k.search(ctx, key)], [59, key => k.pager(ctx, key, 1, 1)],
    [60, key => k.stepper(ctx, key, "Value", 2)], [64, key => k.field(ctx, key, "Name")]
  ]) {
    assert.equal(draw("a".repeat(limit)).at(-1).id.length, 64);
    for (const bad of ["a".repeat(limit + 1), "0x", "prototype", "constructor", "a b", "x\n"]) {
      fails("invalid_id", () => draw(bad));
    }
  }
  for (const invalid of [[], new Array(4), [...choices, ...choices], [{ id: "x", label: "" }],
      [{ id: "x", label: "X", disabled: true }], [{ id: "x", label: "X", disabled: 1 }]]) {
    fails("invalid_argument", () => k.tabs(ctx, invalid, "x"));
  }
  fails("duplicate_id", () => k.picker(ctx, "q", [choices[0], choices[0]], "oak"));
  fails("invalid_argument", () => k.picker(ctx, "q", new Array(257), "oak"));
  fails("invalid_argument", () => k.pager(ctx, "p", 0, 1));
  fails("invalid_argument", () => k.pager(ctx, "p", 1, Infinity));
  fails("invalid_argument", () => k.pager(ctx, "p", 2, 1));
  for (const invalid of [{ min: 3 }, { max: 1 }, { step: 0 }, { step: 0.1 }, { start: 2 }, { max: 2 ** 53 }]) {
    fails("invalid_argument", () => k.stepper(ctx, "n", "Value", 2, invalid));
  }
  const bounded = k.stepper(ctx, "n", "Value", 4, { min: 2, max: 6, step: 3 });
  assert.equal(bounded[0].enabled, false);
  assert.equal(bounded[2].enabled, false);
  fails("invalid_argument", () => k.status(ctx, "Game", "Open", "green"));
});

test("all documented components run independently in three locales with only the listed permission", async () => {
  const { kit: k } = load();
  const names = readdirSync(join(sdk, "..", "reference")).filter(file => file.endsWith(".json") && file !== "contract.json")
    .flatMap(file => JSON.parse(read("../reference/" + file)).map(r => r.name));
  assert.deepEqual(entries.map(e => e.name).sort(), Object.keys(k).map(key => "widgetKit." + key).sort());
  const triple = text => {
    assert.equal(text.length, 3);
    assert.match(text[0], /\p{Script=Han}/u);
    assert.match(text[1], /\p{Script=Han}/u);
    assert.doesNotMatch(text[2], /\p{Script=Han}/u);
    assert.ok(text.every(s => s.trim() && s === s.trim()));
  };
  for (const entry of entries) {
    const { name, signature, permission, params, example, gesture, errors, related } = entry;
    const method = name.slice("widgetKit.".length);
    assert.equal(permission, method.startsWith("scene") ? "ui.scene" : null);
    assert.equal(gesture, false);
    assert.ok(example.includes(name + "("));
    assert.equal(signature, name + "(" + params.map(p => p.name + (p.optional ? "?" : "")).join(", ") + ")");
    assert.ok(errors.every(code => typeof code === "string") && new Set(errors).size === errors.length);
    assert.ok(related.length > 0 && related.length <= 4 && new Set(related).size === related.length);
    for (const link of related) assert.ok(link !== name && names.includes(link), link);
    triple(entry.description);
    triple(entry.result);
    for (const p of params) {
      assert.ok(p.type && typeof p.optional === "boolean");
      triple(p.description);
    }
    const invoke = new Function("widgetKit", "ctx", '"use strict"; return (' + example + ");");
    if (permission) {
      const denied = load();
      fails("permission_denied", () => invoke(denied.kit, denied.ctx));
      const unsupported = load({ scene: true, build: withoutScene });
      fails("unsupported_api", () => invoke(unsupported.kit, unsupported.ctx));
    }
    for (const locale of ["zh-CN", "zh-TW", "en"]) {
      const { app, kit } = load({ locale, scene: !!permission });
      const out = await app.run(ctx => {
        const result = invoke(kit, ctx);
        assert.deepEqual(JSON.parse(JSON.stringify(result)), result);
        if (permission) return ctx.ui.scene(result);
        if (entry.returns === "string") return ctx.ui.page("Selected", [ctx.ui.text(result)]);
        return ctx.ui.page("Widgets", entry.returns === "LuminaCell[][]" ? result : [result]);
      });
      assert.equal(out.effect, null, name);
      assert.equal(Boolean(out.view.scene), Boolean(permission), name);
      assert.deepEqual(out.state, {});
    }
  }
});

// TypeScript is optional. No packages are downloaded by this test suite.
const require = createRequire(import.meta.url);
let compiler;
try { compiler = require.resolve("typescript"); }
catch (e) { if (e.code !== "MODULE_NOT_FOUND") throw e; }

test("JSDoc matches the reference and all examples type-check with the published declarations", {
  skip: compiler ? false : "Requires a local TypeScript compiler"
}, () => {
  const ts = require(compiler);
  const source = ts.createSourceFile(library, kit, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
  const methods = new Map();
  function collect(node) {
    if (ts.isFunctionDeclaration(node) && node.name) methods.set("widgetKit." + node.name.text, node);
    ts.forEachChild(node, collect);
  }
  collect(source);
  const examples = entries.map((entry, index) => {
    const node = methods.get(entry.name);
    assert.ok(node, entry.name);
    assert.deepEqual(entry.params.map(({ name, type, optional }) => ({ name, type, optional })),
      node.parameters.map(p => ({
        name: p.name.getText(source), type: ts.getJSDocType(p).getText(source),
        optional: !!ts.getJSDocParameterTags(p)[0]?.isBracketed
      })), entry.name);
    assert.equal(ts.getJSDocReturnType(node).getText(source), entry.returns);
    return "function example" + index + "(ctx: LuminaContext): " + entry.returns + " { return " + entry.example + " }";
  }).join("\n");
  const virtual = join(sdk, "widget-examples.in-memory.ts");
  const options = {
    noEmit: true, allowJs: true, checkJs: true, strict: true,
    target: ts.ScriptTarget.ES2022, lib: ["lib.es2022.d.ts"], types: []
  };
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (file, ...args) => resolve(file) === virtual
    ? ts.createSourceFile(file, examples, ts.ScriptTarget.ES2022, true)
    : getSourceFile(file, ...args);
  const program = ts.createProgram([join(sdk, "lumina.d.ts"), join(sdk, library), virtual], options, host);
  const errors = ts.getPreEmitDiagnostics(program);
  assert.equal(errors.length, 0, ts.formatDiagnostics(errors, host));
});
