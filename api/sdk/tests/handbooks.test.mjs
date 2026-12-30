import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { localizeMethod, PERMISSIONS, validateManifest } from "../validate.mjs";
import { examples, exampleFiles, exampleWallpapers } from "../examples.mjs";
import { chapter, remedies, titles, rippleMotion } from "../../guides.mjs";

const root = new URL("../../", import.meta.url);
const read = file => readFileSync(new URL(file, root), "utf8");
const index = JSON.parse(read("ai/index.json"));
const contract = JSON.parse(read(index.contract));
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
  assert.deepEqual(index.features.names, contract.features);
  assert.deepEqual(index.authoring.change.topics, contract.observable);
  assert.deepEqual(Object.keys(index.examples), Object.keys(examples));
  assert.deepEqual(Object.values(index.sections).map(group => group.path).sort(),
    readdirSync(new URL("reference/", root)).filter(file => file.endsWith(".json") && file !== "contract.json").sort().map(file => "reference/" + file));
  for (const file of [index.schema, index.service, index.contract, index.schemaMotion, index.authoring.motion.path, index.authoring.motion.declarations, ...index.types]) assert.ok(read(file).length > 100);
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
    const theme = !existsSync(new URL("main.js", dir));
    const bundled = meta.appearance?.background?.source === "package";
    assert.equal(project.view, theme ? "appearance" : meta.permissions.includes("ui.scene") ? "ui.scene" : "ui.page");
    assert.equal(exampleWallpapers.includes(name), bundled);
    assert.deepEqual(project.permissions, meta.permissions, name);
    assert.deepEqual(project.contributes, meta.contributes, name);
    assert.deepEqual(project.sources, [...entries("lib"), ...(theme ? [] : ["main.js"])], name);
    assert.deepEqual(project.assets, [...entries("assets"), ...(bundled ? ["wallpaper.png"] : [])], name);
    assert.deepEqual(exampleFiles(name), ["lumina.json", ...project.sources, ...project.assets], name);
    for (const file of exampleFiles(name)) assert.ok(existsSync(new URL(file, dir)), name + "/" + file);
    for (const locale of locales) {
      const bytes = readFileSync(new URL("art/" + name + "-" + locale + ".webp", root));
      assert.equal(bytes.subarray(8,12).toString("ascii"), "WEBP");
    }
    if (theme) assert.ok(!existsSync(new URL("main.js", dir)));
    else assert.ok(!/\bui\.webview2\s*\(/.test(read("examples/" + name + "/main.js")), name);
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
      for (const permission of row.additionalPermissions ?? []) {
        assert.ok(PERMISSIONS.includes(permission) && permission !== row.permission, key);
      }
      for (const grants of Object.values(row.permissionsByTarget ?? {})) {
        assert.ok(grants.length > 0 && grants.every(p => PERMISSIONS.includes(p) && p !== row.permission), key);
      }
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
        assert.deepEqual(item.permissionsByTarget, row.permissionsByTarget, key);
        assert.deepEqual(item.additionalPermissions, row.additionalPermissions, key);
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
    for (const feature of index.features.names) assert.ok(text.includes("`" + feature + "`"), feature);
    const blocks = type => text.split("```" + type + "\n").slice(1).map(s => s.split("```")[0]);
    const manifest = validateManifest(JSON.parse(blocks("json").find(source => source.includes('"api"'))));
    const layoutOnly = JSON.parse(blocks("json").find(source => source.includes('"home.tools"')));
    assert.deepEqual(layoutOnly, index.views.nativeLayout.example);
    assert.deepEqual(validateManifest({ ...manifest, ...layoutOnly }).permissions, []);
    const sim = sdk.createSimulator();
    const app = sdk.createLumina(sim.input(manifest, {
      locale: lang, event: { type: "action", id: "convert", value: null }, form: { coords: "-9 80" }
    }), sim.request);
    const main = new Function("ui", '"use strict";\n' + blocks("js")[0] + "\nreturn main")(app.ui);
    const result = await app.run(main);
    assert.deepEqual(result.state.block, [-2, 10]);
    assert.equal(result.view.rows[0][1].label, ["换算","換算","Convert"][i]);
    assert.equal(result.view.rows[1][0].value, "-2  /  10");
    const starCode = blocks("js").find(source => source.includes("ctx.requests.last()"));
    const starPackage = validateManifest({ ...manifest, permissions: ["instances.read", "instances.details", "instances.write"] });
    const drawStar = (event, state = {}) => {
      const env = sdk.createLumina(sim.input(starPackage, { locale: lang, state, event }), sim.request);
      return env.run(new Function("ui", '"use strict";\n' + starCode + "\nreturn main")(env.ui));
    };
    const beforeStar = await drawStar({ type: "open" });
    const star = await drawStar({ type: "action", id: "star", value: null }, beforeStar.state);
    assert.deepEqual(star.effect.request.patch, { favorite: !beforeStar.state.star });
    assert.equal(sim.apply(star.effect, { previous: "stale" }).error, "expired_request");
    const afterStar = await drawStar({ type: "change", topics: ["requests"] }, star.state);
    assert.equal(afterStar.effect, null);
    assert.ok(JSON.stringify(afterStar.view).includes("expired_request"));
    const localManifest = JSON.parse(blocks("json").find(s => s.includes('"localMod"')));
    const localPackage = validateManifest({ ...manifest, ...localManifest });
    const localCode = blocks("js").find(source => source.includes("ctx.mods.current("));
    const buildLocal = new Function("ui", "scene", '"use strict";\n' + localCode + "\nreturn main");
    const renderLocal = (event, state = {}) => {
      const env = sdk.createLumina(sim.input(localPackage, { locale: lang, page: "localMod", state, event }), sim.request);
      return env.run(buildLocal(env.ui, env.scene));
    };
    const initialLocal = await renderLocal({ type: "open" });
    assert.equal(initialLocal.effect, null);
    const pin = await renderLocal({ type: "action", id: "pin", value: null }, initialLocal.state);
    assert.equal(pin.effect.request.kind, "pin");
    assert.equal(sim.apply(pin.effect).ok, true);
    const detailManifest = JSON.parse(blocks("json").find(s => s.includes('"contentDetail"')));
    const details = sdk.createLumina(sim.input(validateManifest({ ...manifest, ...detailManifest }), {
      locale: lang, page: "contentDetail", event: { type: "open" }
    }), sim.request);
    const detailCode = blocks("js").find(source => source.includes("ctx.catalog.detail("));
    const detailPage = new Function("ui", "scene", '"use strict";\n' + detailCode + "\nreturn main")(details.ui, details.scene);
    const detail = await details.run(detailPage);
    assert.deepEqual(detail.view.scene.layers.map(l => l.kind), ["art", "text", "document"]);
    const installs = sdk.createLumina(sim.input({ ...manifest,
      permissions: ["content.install", "catalog.read", "content.read", "instances.read"] }, {
      locale: lang, event: { type: "action", id: "install", value: null }
    }), sim.request);
    const installCode = blocks("js").find(source => source.includes("function requestInstall("));
    const submit = new Function('"use strict";\n' + installCode + "\nreturn requestInstall")();
    const proposal = await installs.run(async ctx => {
      await submit(ctx, { source: "modrinth", projectId: "paintDemo", fileId: "paintDemo-2", type: "resourcepack", instanceId: "harbour" });
      return installs.ui.page("Install", []);
    });
    assert.equal(sim.apply(proposal.effect).ok, true);
    assert.equal(sim.pendingInstalls().length, 1);
    assert.equal(sim.lastResult().status, "accepted");
    assert.equal(sim.finishInstall(sim.pendingInstalls()[0].id, true).ok, true);
    const parts = blocks("js").find(source => source.includes("scene.part("));
    const host = sdk.createLumina(sim.input({ ...manifest, permissions: ["ui.scene", "instances.read", "instances.select"] },
      { locale: lang, event: { type: "open" } }), sim.request);
    const build = new Function("ui", "scene", '"use strict";\n' + parts + "\nreturn main")(host.ui, host.scene);
    const { view, effect } = await host.run(build);
    assert.equal(view.scene.layers[0].kind, "account");
    assert.ok(view.scene.layers.slice(1).every(l => l.part === "instance" && !l.id));
    assert.equal(effect, null);
    const popover = blocks("js").find(source => source.includes("scene.popover("));
    const menu = sdk.createLumina(sim.input({ ...manifest, permissions: ["ui.scene"] },
      { locale: lang, event: { type: "open" } }), sim.request);
    const show = new Function("ui", "scene", '"use strict";\n' + popover + "\nreturn main")(menu.ui, menu.scene);
    const panel = await menu.run(show);
    assert.equal(panel.view.scene.layers.find(l => l.kind === "popover").popover.placement, "right");
    assert.equal(panel.view.scene.layers.find(l => l.id === "prefs").owner, "panel");
    const wardrobe = JSON.parse(blocks("json").find(text => text.includes('"wardrobe"')));
    assert.deepEqual(wardrobe, index.views.pageOverrides.optionalModules.wardrobe.manifest);
    assert.deepEqual(validateManifest({ ...manifest, ...wardrobe }).permissions, ["ui.scene"]);
    assert.deepEqual(JSON.parse(blocks("json").find(text => text.includes('"ripples"'))), rippleMotion);
    const frame = JSON.parse(blocks("json").find(s => s.includes('"window"')));
    assert.deepEqual(frame, index.views.customWindow.manifest);
    const full = validateManifest({ ...manifest, ...frame });
    const screen = sdk.createLumina(sim.input(full, {
      locale: lang, event: { type: "action", id: "nav.settings" }
    }), sim.request);
    const sceneEntry = (source, env) =>
      new Function("ui", "scene", '"use strict";\n' + source + "\nreturn main")(env.ui, env.scene);
    const nav = await screen.run(sceneEntry(blocks("js").find(s => s.includes("scene.windowControl(")), screen));
    assert.deepEqual(nav.view.scene.frame.map(control => control.role), ["move", "minimize", "close"]);
    assert.equal(nav.view.scene.wallpaper, true);
    const tools = JSON.parse(blocks("json").find(s => s.includes('"entries"')));
    const owner = validateManifest({ ...manifest, ...tools });
    assert.deepEqual(owner.permissions, []);
    const mounted = sdk.createLumina(sim.input(owner, {
      locale: lang, event: { type: "entry", id: "packs" }
    }), sim.request);
    const library = blocks("js").find(s => s.includes("lumina.mount("));
    const runTool = new Function("ui", "lumina", '"use strict";\n' + library +
      '\nreturn ctx => ui.page(ctx.extension.name, [ui.text(String(lumina.call("garden.active", "packs")))])'
    )(mounted.ui, mounted.lumina);
    const tool = await mounted.run(runTool);
    assert.equal(tool.view.rows[0][0].label, "true");
    assert.equal(tool.effect, null);
    assert.deepEqual(nav.effect, { type: "tab", id: "settings" });
    const scroller = sdk.createLumina(sim.input({ ...manifest, permissions: ["ui.scene", "tasks.read"] },
      { locale: lang, event: { type: "change", topics: ["tasks"] } }), sim.request);
    const tasks = await scroller.run(sceneEntry(blocks("js").find(s => s.includes("scene.scroll(")), scroller));
    const [heading, region, ...children] = tasks.view.scene.layers;
    assert.equal(heading.owner, undefined);
    assert.equal(region.kind, "scroll");
    assert.equal(region.scroll.notify, false);
    assert.ok(children.length && children.every(child => child.owner === region.id));
    assert.equal(tasks.effect, null);
    const grid = sdk.createLumina(sim.input({ ...manifest, permissions: ["ui.scene"] }, {
      locale: lang, event: { type: "collection", id: "worlds", change: "reorder",
        item: "Snow", order: ["Snow", "Oak", "Ice"], selected: ["Ice"] }
    }), sim.request);
    const list = await grid.run(sceneEntry(blocks("js").find(s => s.includes("scene.collection(")), grid));
    const { items, selected } = list.view.scene.layers[0].collection;
    assert.deepEqual(items.map(item => item.id), ["Snow", "Oak", "Ice"]);
    assert.deepEqual(selected, ["Ice"]);
    assert.equal(list.effect, null);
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
        code: () => "", repo: "",
        table(_, rows) {
          if (key === "theme" && seen.has("features")) {
            const names = rows.flatMap(([label]) => label.split(" · "));
            assert.deepEqual(names.sort(), [...index.features.names].sort());
          }
          return "";
        }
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
