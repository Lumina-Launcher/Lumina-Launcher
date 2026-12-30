import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const rows = JSON.parse(read("../../types/services.json"));
const names = [
  "Instance", "InstanceFolder", "Dialog", "ContentKind", "Content", "Mod", "ContentOptions", "ContentPage", "ModPage",
  "GameState", "World", "Worlds", "ModVersionOptions", "LocalMod", "ModPageOptions", "InstalledMod",
  "SettingsPatch", "JavaRuntime", "JavaProvider", "Memory",
  "PackState", "PackPreview", "ExportOptions", "ExportFormat", "ExportEntry", "ExportReport", "ExportPage",
  "AccountSlot", "InstanceProfile", "InstancePatch", "InstanceScope", "DocumentBlock",
  "OfficialExtension", "Material", "Status", "Peer", "Message", "Snapshot", "Social",
  "Source", "Channel", "Loader", "MinecraftOptions", "MinecraftVersion", "MinecraftPage", "LoaderOptions", "LoaderVersion",
  "LoaderPage", "CreateOptions", "ContentInstall", "ModpackInstall", "ProjectType", "Side", "Project", "Compatibility",
  "Search", "Results", "File", "FileOptions", "FilePage", "Task", "Theme", "Settings",
  "ProjectRef", "GalleryItem", "ProjectDetail", "Dependency", "FileDetail", "StatusOptions", "FileStatus", "LinkOptions"
].map(name => "Lumina" + name);
const source = read("../lumina.d.ts").replace(/\/\*\*[\s\S]*?\*\//g, "");
const declarations = new Map();
for (const item of source.split(/\n(?=(?:interface|type|declare const) )/)) {
  const name = /^(?:interface|type) (Lumina\w+)/.exec(item.trim())?.[1];
  if (names.includes(name)) declarations.set(name, item.trim());
}

// Service interfaces put one field per line, or use a single line with semicolons.
// Keep players as one object field and include the filters inherited by LuminaSearch.
function fieldsOf(name) {
  const syntax = declarations.get(name);
  if (name === "LuminaSettingsPatch") {
    const omitted = [...syntax.matchAll(/"(\w+)"/g)].map(match => match[1]);
    const readonly = [...declarations.get("LuminaSettings").matchAll(/readonly (\w+):/g)].map(match => match[1]);
    assert.deepEqual(omitted.sort(), readonly.sort());
    return fieldsOf("LuminaSettings").filter(field => !omitted.includes(field.name))
      .map(field => ({ ...field, optional: true }));
  }
  if (syntax.startsWith("type ") || name === "LuminaSocial") return [];
  const base = / extends (\w+)/.exec(syntax)?.[1];
  const body = syntax.slice(syntax.indexOf("{") + 1, -1).trim();
  const lines = body.split(body.includes("\n") ? "\n" : ";").map(line => line.trim()).filter(Boolean);
  const fields = lines.map(line => {
    const [, key, mark, type] = /^(?:readonly )?(\w+)(\??): (.+)$/.exec(line);
    return { name: key, type, optional: mark === "?" };
  });
  return base ? fieldsOf(base).filter(field => !fields.some(item => item.name === field.name)).concat(fields) : fields;
}

function localized(text, label) {
  assert.equal(text.length, 3, label);
  for (const part of text) {
    assert.equal(part.trim(), part, label);
    assert.doesNotMatch(part, /https?:\/\/|\uFFFD/, label);
  }
  assert.match(text[0], /\p{Script=Han}/u, label);
  assert.match(text[1], /\p{Script=Han}/u, label);
  assert.match(text[2], /[a-zA-Z]/, label);
  assert.doesNotMatch(text[2], /\p{Script=Han}/u, label);
}

test("service types mirror the SDK, including inherited filters and optional fields", () => {
  assert.deepEqual(rows.map(row => row.name).sort(), [...names].sort());
  const compact = value => value.replace(/\s+/g, " ");
  for (const row of rows) {
    assert.deepEqual(Object.keys(row).sort(), ["description", "example", "fields", "name", "syntax"]);
    localized(row.description, row.name);
    assert.equal(compact(row.syntax), compact(declarations.get(row.name)), row.name);
    const fields = row.fields.map(({ description, ...field }) => {
      localized(description, row.name + "." + field.name);
      return field;
    });
    assert.deepEqual(fields, fieldsOf(row.name), row.name);
  }
});

// Only the checked-in SDK and examples run here. The transport never leaves this process.
const scripts = ["social", "runtime", "simulator"].map(name => read("../" + name + ".js")).join("\n");
const { createLumina, createSimulator } = new Function(scripts + "\nreturn { createLumina, createSimulator };")();
const manifest = {
  id: "test.services", version: "1.0.0", name: "Services",
  permissions: ["network", "instances.read", "blueprints.read", "content.read", "catalog.read",
    "servers.status", "tasks.read", "settings.read"],
  origins: ["https://social.example.com"], servers: ["play.example.com"]
};
function examples(locale = "en") {
  const input = createSimulator().input(manifest, { locale });
  const sdk = createLumina(input, () => assert.fail("a type example issued a request"));
  const values = {};
  for (const { name, example, fields } of rows) {
    assert.doesNotMatch(example, /\bawait\b|;|\.\.\.|…|https?:\/\//, name);
    const value = new Function("ctx", '"use strict"; return (' + example + ");")(sdk.ctx);
    assert.ok(!(value instanceof Promise), name);
    if (fields.length) {
      for (const field of fields) {
        if (!field.optional) assert.ok(Object.hasOwn(value, field.name), name + "." + field.name);
      }
      assert.ok(Object.keys(value).every(key => fields.some(field => field.name === key)), name);
    } else if (name === "LuminaSocial") {
      const methods = [...declarations.get(name).matchAll(/^\s+(\w+)\(/gm)].map(match => match[1]);
      assert.deepEqual(Object.keys(value).sort(), methods.sort());
      for (const method of methods) assert.equal(typeof value[method], "function");
    } else {
      assert.ok(declarations.get(name).includes(JSON.stringify(value)), name);
    }
    values[name.slice("Lumina".length)] = value;
  }
  const { state, storage, effect, toast } = sdk.finish(sdk.ui.page("Services", []));
  assert.deepEqual({ state, storage, effect, toast }, { state: {}, storage: {}, effect: null, toast: "" });
  return values;
}

test("all service examples evaluate independently without network, storage or launcher actions", () => {
  for (const language of ["zh-CN", "zh-TW", "en"]) examples(language);
});

test("instance, content, server and catalog samples agree with the offline simulator", async () => {
  const sample = examples();
  const sim = createSimulator();
  const event = () => createLumina(sim.input(manifest), sim.request).ctx;
  const ctx = event();
  assert.deepEqual(ctx.instances.current(), sample.Instance);
  assert.deepEqual(ctx.blueprints.materials()[0], sample.Material);
  assert.deepEqual(ctx.tasks.list()[0], sample.Task);
  assert.deepEqual(ctx.settings.get(), sample.Settings);
  assert.deepEqual(await ctx.servers.status(sample.Status.address), sample.Status);
  assert.deepEqual((await ctx.content.list()).find(item => !item.enabled), sample.Content);
  assert.ok((await ctx.content.list(sample.ContentKind)).some(item => item.bytes === null));
  assert.ok(ctx.tasks.active().some(task => task.percent === null));
  const { catalog } = event();
  const result = await catalog.search("Harbour Map", sample.Search);
  assert.deepEqual(result.items, [sample.Project]);
  assert.deepEqual(await catalog.search("absent project", sample.Search), sample.Results);
  assert.deepEqual(await catalog.files(sample.Project.id, sample.Compatibility), [sample.File]);
});

test("the social client accepts the documented snapshot, guest and invitation together", async () => {
  const { Snapshot, Peer, Message } = examples();
  const data = { ...Snapshot, channel: "dm:" + Peer.id, friends: [Peer], messages: [Message] };
  const input = createSimulator().input(manifest);
  const sdk = createLumina(input, () => ({ ok: true, value: { ok: true, data } }));
  const social = sdk.ctx.social(manifest.origins[0], "offline");
  assert.deepEqual(await social.snapshot(data.channel), data);
  assert.equal(Message.from.id, Peer.id);
  assert.ok(manifest.servers.includes(Message.server));
});
