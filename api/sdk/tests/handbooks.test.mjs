import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { localizeMethod, PERMISSIONS, validateManifest } from "../validate.mjs";
import { examples, exampleAssets } from "../examples.mjs";
import { chapter, remedies, titles } from "../../guides.mjs";

const root = new URL("../../", import.meta.url);
const read = file => readFileSync(new URL(file, root), "utf8");
const index = JSON.parse(read("ai/index.json"));
const all = Object.values(index.sections).flatMap(section => section.methods);
const locales = ["zh-CN", "zh-TW", "en"];
const validErrors = new Set(remedies((...strings) => strings[0]).flatMap(([codes]) => codes.split(" / ")));

function localized(labels, key) {
  assert.equal(labels.length, locales.length, key);
  for (const value of labels) {
    assert.ok(value.trim(), key);
    assert.doesNotMatch(value, /https?:\/\/[^\s]+\.github\.io|\]\(https?:\/\//, key);
  }
  assert.doesNotMatch(labels[2], /\p{Script=Han}/u, key);
}

test("the AI index covers every section, project, type file and callable", () => {
  assert.deepEqual(index.locales, locales);
  assert.equal(new Set(all).size, all.length);
  assert.equal(all.length, 248);
  assert.deepEqual(Object.keys(index.examples), Object.keys(examples));
  assert.deepEqual(Object.values(index.sections).map(group => group.path).sort(),
    readdirSync(new URL("reference/", root)).filter(file => file.endsWith(".json")).sort().map(file => "reference/" + file));
  for (const file of [index.schema, index.service, ...index.types]) assert.ok(read(file).length > 100);
  assert.ok(read("llms.txt").includes("/api/ai/index.json"));
  for (const name of Object.keys(examples)) {
    const meta = validateManifest(JSON.parse(read("examples/" + name + "/lumina.json")));
    assert.ok(!meta.permissions.includes("ui.webview2"), name);
    const project = index.projects[name];
    const dir = new URL(project.directory, root);
    const entries = sub => {
      const folder = new URL(sub + "/", dir);
      return existsSync(folder) ? readdirSync(folder).sort().map(n => sub + "/" + n) : [];
    };
    assert.equal(project.view, meta.permissions.includes("ui.scene") ? "ui.scene" : "ui.page");
    assert.deepEqual(project.permissions, meta.permissions, name);
    assert.deepEqual(project.sources, [...entries("lib"), "main.js"], name);
    assert.deepEqual(project.assets, entries("assets"), name);
    assert.deepEqual(project.sources, [...examples[name].map(key => "lib/" + key + ".js"),"main.js"], name);
    assert.deepEqual(project.assets, exampleAssets[name].map(key => "assets/" + key + ".png"), name);
    for (const locale of locales) {
      const bytes = readFileSync(new URL("art/" + name + "-" + locale + ".webp", root));
      assert.equal(bytes.subarray(8,12).toString("ascii"), "WEBP");
    }
    assert.ok(!/\bui\.webview2\s*\(/.test(read("examples/" + name + "/main.js")), name);
  }
});

for (const [group, section] of Object.entries(index.sections)) {
  test(group + " · names, arguments, results, errors and references agree", () => {
    const entries = JSON.parse(read(section.path));
    assert.deepEqual(entries.map(row => row.name), section.methods);
    for (const row of entries) {
      const key = row.name;
      assert.match(key, /^(?:[a-zA-Z][a-zA-Z0-9]*\.)*[a-zA-Z][a-zA-Z0-9]*$/);
      assert.ok(row.signature.startsWith(key + "("), key);
      assert.ok(row.returns && row.example, key);
      assert.ok(row.permission == null || PERMISSIONS.includes(row.permission), key);
      assert.equal(typeof row.gesture, "boolean", key);
      if (section.library) {
        const scene = /^widgetKit\.scene|^timelineKit\.apply$/.test(key);
        assert.equal(row.permission, scene ? "ui.scene" : null, key);
      }
      if (section.explicitOptIn) assert.equal(row.permission, section.explicitOptIn, key);
      const args = row.signature.slice(key.length + 1, -1).split(",").map(s => s.trim()).filter(Boolean);
      assert.deepEqual(row.params.map(p => p.name), args.map(x => x.replace(/^\.\.\.|\?$/g, "")), key);
      for (const [i, p] of row.params.entries()) {
        assert.equal(typeof p.optional, "boolean", key);
        if (!args[i].startsWith("...")) assert.equal(p.optional, args[i].endsWith("?"), key + "." + p.name);
        assert.ok(p.type.trim(), key);
        localized(p.description, key);
      }
      localized(row.description, key);
      localized(row.result, key);
      assert.equal(row.errors.length, new Set(row.errors).size, key);
      for (const error of row.errors) assert.ok(validErrors.has(error), key + " " + error);
      assert.ok(row.related.length > 0 && row.related.length <= 4, key);
      assert.equal(new Set(row.related).size, row.related.length, key);
      for (const name of row.related) assert.ok(name !== key && all.includes(name), name);
      for (const [i, lang] of locales.entries()) {
        const item = localizeMethod(row, lang, section.library);
        assert.equal(item.description, row.description[i]);
        assert.equal(item.result, row.result[i]);
        assert.deepEqual(item.params.map(arg => arg.description), row.params.map(arg => arg.description[i]));
      }
    }
  });
}

const sdk = new Function(["scene", "social", "runtime", "simulator"].map(name => read("sdk/" + name + ".js")).join("\n") +
  "\nreturn { createLumina, createSimulator }")();
for (const [i, lang] of locales.entries()) {
  test(lang + " · AI manual contains a working manifest and entry point", async () => {
    const text = read("ai/" + lang + ".md");
    const blocks = type => text.split("```" + type + "\n").slice(1).map(s => s.split("```")[0]);
    const manifest = validateManifest(JSON.parse(blocks("json")[0]));
    const sim = sdk.createSimulator();
    const app = sdk.createLumina(sim.input(manifest, {
      locale: lang, event: { type: "action", id: "convert", value: null }, form: { coords: "-9 80" }
    }), sim.request);
    const main = new Function("ui", '"use strict";\n' + blocks("js")[0] + "\nreturn main")(app.ui);
    const result = await app.run(main);
    assert.deepEqual(result.state.block, [-2, 10]);
    assert.equal(result.view.rows[0][1].label, ["换算","換算","Convert"][i]);
    assert.equal(result.view.rows[1][0].value, "-2  /  10");
    assert.ok(read("llms.txt").includes("/api/ai/" + lang + ".md"));
    assert.ok(blocks("sh")[0].includes("--lang " + lang));
  });

  test(lang + " · prose is plain and section links resolve", () => {
    const t = (...words) => words[i];
    const target = url => {
      if (!url.startsWith("#")) return;
      const [group, part] = url.slice(1).split("/");
      if (group === "m") assert.ok(all.includes(part), url);
      else if (group === "ref") assert.ok(Object.hasOwn(index.sections, part), url);
      else assert.ok(Object.hasOwn(titles, group), url);
    };
    const prose = (...words) => {
      assert.doesNotMatch(t(...words), /<a\b|\]\(|https:\/\/[\w-]+\.github\.io/i);
      return "";
    };
    for (const key of Object.keys(titles)) {
      const seen = new Set();
      chapter(key, {
        t, title: name => t(...titles[name]), p: prose, note: prose,
        h(id) { assert.ok(!seen.has(id), key + "/" + id); seen.add(id); return ""; },
        links(...items) { for (const [url] of items) target(url); return ""; },
        code: () => "", table: () => "", repo: ""
      });
    }
  });
}

test("Markdown guides keep groups of links in tables or navigation lists", () => {
  const files = ["README.md", ...locales.map(locale => "ai/" + locale + ".md")];
  for (const dir of readdirSync(new URL("examples/", root), { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const prefix = "examples/" + dir.name + "/";
    if (readdirSync(new URL(prefix, root)).includes("README.md")) files.push(prefix + "README.md");
  }
  for (const file of files) {
    const text = read(file).replaceAll("\r\n", "\n").replace(/```[^\n]*\n[\s\S]*?\n```/g, "");
    const anchors = new Set([
      ...Array.from(text.matchAll(/^#+ (.+)$/gm), m => m[1].toLowerCase().replaceAll(" ", "-")),
      ...Array.from(text.matchAll(/<a name="([^"]+)"/g), m => m[1])
    ]);
    for (const block of text.split(/\n{2,}/)) {
      const cells = block.startsWith("|") ? block.split("|") :
        block.startsWith("- ") ? block.split(/\n- /) : [block];
      for (const cell of cells) {
        const links = [...cell.matchAll(/\]\(([^)]+)\)|<a\b[^>]*?\bhref="([^"]+)"/gi)];
        assert.ok(links.length <= 1, file + " · " + cell.slice(0, 90));
        for (const link of links) {
          const target = link[1] || link[2];
          if (target.startsWith("#")) assert.ok(anchors.has(target.slice(1)), file + " · " + target);
          else if (!target.startsWith("https://")) assert.ok(existsSync(new URL(target, new URL(file, root))), target);
        }
      }
    }
  }
});
