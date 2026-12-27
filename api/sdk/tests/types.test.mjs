import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { groups, matchingTypes, localizeType, methodTypes } from "../types.mjs";

const read = file => readFileSync(new URL("../../" + file, import.meta.url), "utf8");
const index = JSON.parse(read("ai/index.json"));
const types = groups.flatMap(group => JSON.parse(read("types/" + group + ".json")));
const byName = new Map(types.map(entry => [entry.name, entry]));
const sdk = resolve(import.meta.dirname, "..");
const cli = (...args) => JSON.parse(execFileSync(process.execPath,
  [join(sdk, "cli.mjs"), "types", ...args, "--json"], { encoding: "utf8", windowsHide: true, timeout: 15000 }));

test("type index and inline lookups cover every declared API type", () => {
  assert.equal(byName.size, types.length);
  assert.equal(types.length, 75);
  assert.deepEqual(Object.keys(index.dictionary), groups);
  assert.deepEqual(readdirSync(resolve(sdk, "../types")).sort(), groups.map(g => g + ".json").sort());
  for (const [group, item] of Object.entries(index.dictionary)) {
    assert.equal(item.path, "types/" + group + ".json");
    assert.deepEqual(JSON.parse(read(item.path)).map(entry => entry.name), item.entries);
  }
  const definitions = new Set(index.types.flatMap(path => [...read(path).matchAll(/^(?:interface|type) (\w+)/gm)].map(m => m[1])));
  assert.deepEqual(new Set(types.filter(t => !t.library).map(t => t.name)), definitions);
  const methods = Object.values(index.sections).flatMap(group =>
    JSON.parse(read(group.path)).map(row => ({ ...row, library: group.library })));
  for (const row of methods) {
    const found = methodTypes(byName, row).map(item => item.name);
    for (const shape of [row.returns, ...row.params.map(p => p.type)]) {
      for (const name of shape.match(/\b(?:Lumina|TimelineKit|CurveKit|Widget|Layout)[a-zA-Z]+\b/g) ?? []) {
        assert.ok(found.includes(name), row.name + " → " + name);
      }
    }
  }
  for (const entry of types) {
    const fields = entry.fields.map(f => f.name);
    assert.equal(new Set(fields).size, fields.length);
    assert.ok(entry.syntax.includes(entry.name));
    assert.ok(entry.example.trim() && !entry.example.endsWith(";"));
    for (const field of entry.fields) {
      assert.equal(typeof field.optional, "boolean");
      assert.ok(field.name && field.type);
    }
    for (const { description } of [entry, ...entry.fields]) {
      assert.equal(description.length, 3, entry.name);
      assert.ok(description.every(text => text.trim() && !/\]\(|<a\b/i.test(text)));
      assert.doesNotMatch(description[2], /\p{Script=Han}/u);
    }
  }
});

test("CLI types returns the same fields as the browser, including optional and nullable values", () => {
  for (const lang of index.locales) {
    assert.deepEqual(cli("--lang", lang), types.map(entry => localizeType(entry, lang)));
    assert.ok(read("ai/" + lang + ".md").includes("types LuminaStatus --lang " + lang));
  }
  assert.deepEqual(cli("luminastatus.players").map(t => t.name), ["LuminaStatus"]);
  assert.ok(matchingTypes(types, "延迟").some(t => t.name === "LuminaStatus"));
  assert.deepEqual(matchingTypes(types, "WidgetArea").map(t => t.name), ["WidgetArea"]);
  assert.deepEqual(cli("no-such-type"), []);
  assert.equal(cli("LuminaSettings")[0].fields.find(f => f.name === "theme").optional, false);
  assert.equal(cli("LuminaSearch")[0].fields.find(f => f.name === "limit").optional, true);
});

test("all type examples are expressions, with no host requests, state changes or effects", async () => {
  const source = ["scene", "designs", "social", "runtime", "simulator"].map(name => read("sdk/" + name + ".js")).join("\n");
  const { createLumina, createSimulator } = new Function(source + "\nreturn {createLumina,createSimulator};")();
  const sim = createSimulator();
  for (const locale of index.locales) {
    const input = sim.input({ id: "local.check", name: "Check", version: "1.0.0",
      permissions: ["ui.scene", "ui.webview2", "network"], origins: ["https://social.example.com"] }, { locale });
    const app = createLumina(input, () => assert.fail("Unexpected request"));
    const out = await app.run(ctx => {
      for (const entry of types) {
        const use = new Function("ctx", "ui", "scene", "html", "lumina", '"use strict";return (' + entry.example + ');');
        const result = use(ctx, app.ui, app.scene, app.html, app.lumina);
        assert.notEqual(result, undefined, entry.name);
      }
      return app.ui.page("Ready", []);
    });
    assert.deepEqual(out.state, {});
    assert.deepEqual(out.storage, {});
    assert.equal(out.effect, null);
  }
});

const require = createRequire(import.meta.url);
let compiler;
try { compiler = require.resolve("typescript"); }
catch (error) { if (error.code !== "MODULE_NOT_FOUND") throw error; }
test("all dictionary examples type-check against SDK definitions and kit aliases", {
  skip: compiler ? false : "Optional local TypeScript compiler"
}, () => {
  const ts = require(compiler);
  const source = [
    "export {};",
    ...types.filter(entry => entry.library).map(entry => entry.syntax),
    ...types.map(({ name, example }) => "function test" + name + "(ctx: LuminaContext): " + name + " { return (" + example + "); }")
  ].join("\n");
  const virtual = join(sdk, "types.in-memory.ts");
  const options = { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, lib: ["lib.es2022.d.ts"], types: [] };
  const host = ts.createCompilerHost(options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (file, ...args) => resolve(file) === virtual
    ? ts.createSourceFile(file, source, ts.ScriptTarget.ES2022, true)
    : original(file, ...args);
  const program = ts.createProgram([join(sdk, "lumina.d.ts"), virtual], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnostics(diagnostics, host));
});
