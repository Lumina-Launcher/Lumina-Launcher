import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { PERMISSIONS, validatePackage } from "../validate.mjs";
import { sampleBundle } from "./sample.mjs";
import { examples } from "../examples.mjs";

const file = path => readFileSync(new URL(path, import.meta.url), "utf8");
const bundle = ["scene", "designs", "social", "runtime", "simulator"].map(name => file("../" + name + ".js")).join("\n");
const { createLumina, createSimulator } = new Function(bundle + "\nreturn {createLumina, createSimulator}")();
const reference = ["core", "design", "ui", "services", "social"].flatMap(name =>
  JSON.parse(file("../../reference/" + name + ".json")));
const manifest = {
  id: "example.reference", api: 1, name: "Reference", author: "Lumina", version: "1.0.0",
  permissions: PERMISSIONS.filter(p => p !== 'ui.webview2'), origins: ["https://api.example.com", "https://social.example.com"],
  contributes: { entries: [{ id: "packs", title: "Resource packs" }] },
  servers: ["play.example.com"], appearance: { radius: 10 }, main: "function main(){}"
};
function adapter(options = {}) {
  const sim = createSimulator();
  const input = sim.input(options.webview ? { ...manifest, permissions: ['ui.webview2'], styles: 'body{}' } : manifest, options);
  return createLumina(input, sim.request);
}

test("the searchable index includes every callable once, excluding aliases and data fields", () => {
  validatePackage(manifest);
  const sdk = adapter();
  const printed = new Set(["html"]);
  const methods = (name, obj) => {
    // Window data stays serializable. Its resetSize method is non-enumerable.
    for (const [key, { value }] of Object.entries(Object.getOwnPropertyDescriptors(obj))) {
      if (typeof value === "function" && value !== sdk.html) printed.add(name + "." + key);
    }
  };
  for (const name of ["ui", "scene", "lumina"]) methods(name, sdk[name]);
  const web = adapter({ webview: true });
  methods("html", web.html);
  methods("ctx", sdk.ctx);
  for (const [key, obj] of Object.entries(sdk.ctx)) {
    if (obj && typeof obj === "object" && obj !== sdk.ui && obj !== sdk.scene) methods("ctx." + key, obj);
  }
  const scope = sdk.ctx.instances.at(sdk.ctx.instances.list()[0].id);
  // Scope forwards the existing instance, game, content and Mod methods.
  methods("scope", Object.fromEntries(Object.entries(scope).filter(([key]) => !(key in sdk.ctx.instances))));
  methods("social", sdk.ctx.social(manifest.origins[1]));
  const entries = reference.map(row => row.name).sort();
  assert.deepEqual(entries, [...printed].sort());
  const allowed = new Set(PERMISSIONS);
  const schema = JSON.parse(file("../manifest.schema.json"));
  assert.deepEqual(new Set(schema.properties.permissions.items.enum), allowed);
  for (const row of reference) {
    assert.ok(row.signature.startsWith(row.name + "("), row.name);
    assert.ok(row.returns && row.example.includes(row.name), row.name);
    assert.ok(row.permission === null || allowed.has(row.permission), row.name);
    assert.equal(typeof row.gesture, "boolean");
    assert.equal(row.description.length, 3);
    assert.ok(row.description.every(s => s.trim().length > 8), row.name);
    assert.match(row.description[0], /\p{Script=Han}/u);
    assert.match(row.description[1], /\p{Script=Han}/u);
    assert.doesNotMatch(row.description[2], /\p{Script=Han}/u);
  }
});

for (const locale of ["zh-CN", "zh-TW", "en"]) {
  test(locale + " · all reference examples run independently with the offline simulator", async () => {
    for (const row of reference) {
      const event = row.gesture ? { type: "action", id: "example", value: null } : { type: "open" };
      const sdk = adapter({ locale, event, webview: row.permission === "ui.webview2" });
      let prelude = "";
      if (row.name.startsWith("social.")) {
        prelude += 'const social = ctx.social("https://social.example.com");\n';
        if (row.name !== "social.connect") prelude += 'await social.connect("Stevie");\n';
      }
      const topLevel = row.name === "lumina.mount";
      const build = new Function("ui", "html", "scene", "lumina",
        '"use strict";\n' + (topLevel ? row.example + "\n" : "") +
        'return async function main(ctx){\n' + prelude + (topLevel ? "" : row.example) +
        '\n;return ui.page("Reference",[]);\n}');
      try {
        const out = await sdk.run(build(sdk.ui, sdk.html, sdk.scene, sdk.lumina));
        assert.ok(out && typeof out.view.title === "string", row.name);
        if (row.name === "ctx.navigation.openEntry") {
          assert.deepEqual(out.effect, { type: "entry", extension: manifest.id, id: "packs" });
        }
      } catch (error) {
        throw Error(row.name + " · " + row.example, { cause: error });
      }
    }
  });
}

test("the curated example allowlist and sorted library sources match the published projects", () => {
  const root = new URL("../../examples/", import.meta.url);
  const projects = readdirSync(root, { withFileTypes: true }).filter(e =>
    e.isDirectory() && readdirSync(new URL(e.name + "/", root)).includes("lumina.json"));
  assert.deepEqual(projects.map(e => e.name).sort(), Object.keys(examples).sort());
  for (const { name } of projects) {
    const dir = new URL(name + "/", root);
    const files = readdirSync(dir);
    const libs = files.includes("lib") ? readdirSync(new URL("lib/", dir)).sort() : [];
    assert.deepEqual(examples[name].map(n => n + ".js"), libs, name);
    const read = f => readFileSync(new URL(f, dir), "utf8");
    const pkg = JSON.parse(read("lumina.json"));
    assert.ok(!files.includes("style.css") && !pkg.permissions.includes("ui.webview2"), name + " must be Slint only");
    const bundle = sampleBundle(name);
    if (!files.includes("main.js")) {
      assert.ok(pkg.appearance || pkg.contributes?.bindings);
      assert.equal("main" in bundle, false);
    } else {
      assert.equal(bundle.main, [...libs.map(n => read("lib/" + n)), read("main.js")].join("\n;\n"));
    }
    for (const lang of ["en", "zh-CN", "zh-TW"]) assert.ok(pkg.name[lang].length > 0);
    assert.equal(pkg.license, "MIT");
  }
});
