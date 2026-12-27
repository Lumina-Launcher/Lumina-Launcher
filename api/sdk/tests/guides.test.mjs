import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, realpathSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { titles, chapter, permissions } from "../../guides.mjs";
import { PERMISSIONS, validateManifest } from "../validate.mjs";
import { examples } from "../examples.mjs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const runtime = ["scene", "designs", "social", "runtime", "simulator"].map(f => read("../" + f + ".js")).join("\n");
const { createLumina, createSimulator } = new Function(runtime + "\nreturn {createLumina,createSimulator}")();
const manifest = id => JSON.parse(read("../../examples/" + id + "/lumina.json"));

function samples(name, index) {
  const snippets = new Map();
  const t = (...v) => {
    assert.equal(v.length, 3, name);
    assert.ok(v.every(s => typeof s === "string" && s.length), name);
    return v[index];
  };
  const page = chapter(name, {
    t, p: t, note: t, h: (_, title) => title, title: key => t(...titles[key]),
    code: (file, source) => { snippets.set(file, source); return file; },
    links: () => "", table: (labels, rows) => [labels, ...rows].flat().join(" "), repo: ""
  });
  assert.ok(page.length > 100);
  return snippets;
}

async function run(name, code, event, settings = {}) {
  const sim = createSimulator();
  const template = name === "third-party" ? { ...manifest("hello"), permissions: ["instances.read", "ui.webview2"] } : manifest(name);
  const sdk = createLumina(sim.input(settings.template ?? template, { event, ...settings }), sim.request);
  const main = new Function("ui", "html", "scene", "lumina", '"use strict";\n' + code + "\nreturn main;");
  return sdk.run(main(sdk.ui, sdk.html, sdk.scene, sdk.lumina));
}
const click = id => ({ type: "action", id, value: null });

test("the permission guide and template notices are complete", () => {
  assert.deepEqual(new Set(Object.keys(permissions)), new Set(PERMISSIONS));
  for (const words of [...Object.values(titles), ...Object.values(permissions)]) {
    assert.equal(words.length, 3);
    assert.ok(words.every(s => s.length > 0));
  }
  const notice = read("../../examples/LICENSE").trim();
  for (const id of Object.keys(examples)) assert.ok(read("../../examples/" + id + "/main.js").includes(notice), id);
});

for (const [i, locale] of ["zh-CN", "zh-TW", "en"].entries()) {
  test(locale + " · guide snippets run as written with the stated templates", async () => {
    const opts = { locale };
    const start = samples("start", i);
    const counter = await run("hello", start.get("my-tool/main.js"), click("add"), opts);
    assert.equal(counter.state.count, 2);
    const event = samples("lifecycle", i);
    const settings = await run("hello", event.get("main.js"), click("prefs"), opts);
    assert.equal(settings.effect.target, "settings");
    const layout = samples("layout", i);
    const scene = await run("studio-native", layout.get("main.js · ui.scene"), click("settings"), opts);
    assert.equal(scene.effect.target, "settings");
    assert.equal(scene.view.scene.layers.length, 3);
    const controls = layout.get("main.js · controls");
    const applied = await run("studio-native", controls, click("save"), { ...opts, form: { name: " Lake " } });
    assert.equal(applied.state.name, "Lake");
    const adjusted = await run("studio-native", controls, { ...click("level"), value: 0.25 }, opts);
    assert.equal(adjusted.state.level, 0.25);
    const hidden = await run("studio-native", controls, { ...click("visible"), value: false }, opts);
    assert.equal(hidden.view.scene.layers.length, 4);
    const fallback = await run("studio-native", layout.get("main.js · assets"), { type: "open" }, opts);
    assert.equal(fallback.view.scene.layers[0].kind, "path");
    const screen = await run("third-party", samples("webview2", i).get("main.js · ui.webview2"), click("next"), opts);
    assert.ok(screen.view.screen.actions.includes("back"));
    const library = samples("library", i);
    const project = library.get("lib/bounce.js") + "\n;\n" + library.get("main.js");
    const bounce = await run("studio-native", project, click("replay"), opts);
    assert.equal(bounce.view.scene.layers[0].frames.length, 31);
    assert.equal(bounce.view.scene.play, "take1");
    const still = await run("studio-native", project, { type: "open" }, { ...opts, reducedMotion: true });
    assert.equal(still.view.scene.layers[0].frames.length, 0);
    const connect = samples("connect", i);
    const server = validateManifest(JSON.parse(connect.get("lumina.json · server")));
    assert.deepEqual(server.permissions, manifest("server").permissions);
    assert.equal(JSON.parse(connect.get("GET /news")).events.length, 1);
    for (const id of ["permissions", "install", "budgets", "errors"]) samples(id, i);
  });
}

test("the kit tutorial packs the generated library and optional kit together", async t => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "lumina-kits-tutorial-")));
  t.after(() => {
    assert.equal(dirname(root), realpathSync(tmpdir()));
    rmSync(root, { recursive: true, force: true });
  });
  const cli = (...args) => execFileSync(process.execPath, [join(import.meta.dirname, "../cli.mjs"), ...args], {
    cwd: root, encoding: "utf8", windowsHide: true, timeout: 15000
  });
  cli("new", "my-canvas", "studio-native");
  cli("add", "my-canvas", "color");
  cli("lib", "my-canvas", "greeting");
  writeFileSync(join(root, "my-canvas/main.js"), samples("library", 0).get("main.js · kits"));
  cli("check", "my-canvas");
  cli("pack", "my-canvas", "test.lumina.json");
  const pkg = JSON.parse(readFileSync(join(root, "test.lumina.json"), "utf8"));
  for (const locale of ["zh-CN", "zh-TW", "en"]) {
    const output = await run("studio-native", pkg.main, { type: "open" }, { locale, template: pkg });
    const layers = output.view.scene.layers;
    assert.equal(layers.length, 2);
    assert.equal(layers[1].text, (locale === "en" ? "Hello" : "你好") + " Stevie");
  }
  for (const name of ["widget", "timeline"]) cli("add", "my-canvas", name);
  writeFileSync(join(root, "my-canvas/main.js"), samples("library", 0).get("main.js · widget + timeline"));
  cli("pack", "my-canvas", "tabs.lumina.json");
  const tabs = JSON.parse(readFileSync(join(root, "tabs.lumina.json"), "utf8"));
  for (const locale of ["zh-CN", "zh-TW", "en"]) {
    const options = { locale, template: tabs };
    const initial = await run("studio-native", tabs.main, { type: "open" }, options);
    assert.deepEqual(initial.view.scene.layers.map(layer => layer.frames[0].at), [0, 70, 140]);
    const clicked = await run("studio-native", tabs.main, click("B"), { ...options, reducedMotion: true });
    assert.equal(clicked.view.scene.layers[1].text, "[B]");
    assert.notEqual(clicked.view.scene.play, initial.view.scene.play);
    assert.ok(clicked.view.scene.layers.every(l => l.frames.length === 1 && l.frames[0].at === 0));
  }
});

for (const [i, locale] of ["zh-CN", "zh-TW", "en"].entries()) {
  test(locale + " · run the launcher recipes with only their declared permissions", async () => {
    const project = samples("project", i);
    samples("testing", i);
    const minimal = validateManifest(JSON.parse(project.get("lumina.json")));
    const appearance = JSON.parse(project.get("lumina.json · appearance"));
    validateManifest({ ...minimal, appearance, permissions: ["appearance"] });
    const snippets = samples("launcher", i);
    const recipe = (id, event = { type: "open" }, state = {}) => {
      const permissions = JSON.parse(snippets.get("permissions · " + id));
      const template = validateManifest({ ...minimal, permissions });
      return run("hello", snippets.get("main.js · " + id), event, { template, state, locale });
    };
    const switcher = await recipe("launch", click("next"));
    assert.deepEqual(switcher.effect, { type: "select", id: "garden" });
    assert.equal((await recipe("launch", click("play"))).effect.type, "launch");
    const files = await recipe("content", click("scan"));
    assert.equal(files.state.info.id, "harbour");
    assert.ok(files.state.info.count >= 0);
    const search = await recipe("catalog", click("query"));
    assert.ok(search.state.hits.length);
    const visit = await recipe("catalog", click("open0"), search.state);
    assert.equal(visit.effect.id, search.state.hits[0].id);
    const tasks = await recipe("tasks");
    assert.equal(tasks.state.target, "packs");
    const cancel = await recipe("tasks", click("cancel"), tasks.state);
    assert.deepEqual(cancel.effect, { type:"cancel", id:"packs" });
    assert.ok(!(await recipe("tasks", click("cancel"), { target:"stale" })).effect);
    const materials = await recipe("materials");
    assert.equal(materials.view.rows[0][0].value, "132");
  });
}
