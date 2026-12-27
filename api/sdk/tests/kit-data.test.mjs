import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

// Evaluate only this repository's fixed library, SDK and reference examples.
const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const code = read("../../examples/orbit/lib/data.js");
const reference = JSON.parse(read("../../reference/kit-data.json"));
const createLumina = new Function(read("../runtime.js") + "\nreturn createLumina;")();
const load = new Function("lumina", '"use strict";\n' + code + "\nreturn dataKit;");
function host(locale = "en") {
  return createLumina({
    locale, event: { type: "open" }, state: {}, storage: {}, form: {},
    extension: { name: "Offline", permissions: [] }
  }, () => assert.fail("A local list operation must never call the host"));
}
const kit = load(host().lumina);
const id = row => row.id;
const identity = value => value;

test("one frozen API works as a script and through the per-event Lumina registry", async () => {
  const sdk = host();
  const data = load(sdk.lumina);
  assert.ok(Object.isFrozen(data));
  assert.equal(sdk.lumina.use("kit.data"), data);
  assert.deepEqual(sdk.lumina.libraries(), ["kit.data"]);
  assert.deepEqual(host().lumina.libraries(), []);
  const result = await sdk.run(ctx => {
    const found = data.search(["Lantern", "Table", "Lamp"], "la");
    ctx.state.keys = data.toggle([], "Lamp");
    const selected = data.select(found, ctx.state.keys, identity);
    return sdk.ui.page("Selected", selected.map(name => sdk.ui.text(name)));
  });
  assert.equal(result.view.rows[0][0].label, "Lamp");
  assert.deepEqual(result.storage, {});
  assert.equal(result.effect, null);
});

test("helpers run without browser, Node or locale-specific APIs", () => {
  const result = runInNewContext(code + '\nJSON.stringify(dataKit.sortBy(dataKit.search(["Ｂay", "bay", "Buoy"], "ba"), s => s))', {
    lumina: { define(name) { assert.equal(name, "kit.data"); } },
    Intl: undefined, TextEncoder: undefined, window: undefined, document: undefined, fetch: undefined
  });
  assert.deepEqual(JSON.parse(result), ["Ｂay", "bay"]);
});

test("search matches literal terms across fields and computes fields only once per row", () => {
  const rows = Object.freeze([
    { title: "海港 [1]", tags: "Ｆａｂｒｉｃ" }, { title: "海港 [2]", tags: null }, { title: "Garden", tags: "Fabric" }
  ]);
  let calls = 0;
  assert.deepEqual(kit.search(rows, " FAbric　海港 [1]  fabric ", row => {
    calls++;
    return [row.title, row.tags];
  }), [rows[0]]);
  assert.equal(calls, rows.length);
  assert.deepEqual(kit.search([12, 123, false, null], "2"), [12, 123]);
  assert.deepEqual(kit.search(["[*]", "abc"], "[*]"), ["[*]"]);
  const all = kit.search(rows, " \t\n", () => assert.fail("Blank queries skip field extraction"));
  assert.deepEqual(all, rows);
  assert.notEqual(all, rows);
  assert.throws(() => kit.search(rows, "title"), TypeError);
});

test("sortBy is stable in both directions and never moves missing values to the front", () => {
  const rows = Object.freeze([null, 10, 2, 10, undefined].map((score, id) => Object.freeze({ id, score })));
  let lookups = 0;
  const sorted = kit.sortBy(rows, item => { lookups++; return item.score; });
  assert.deepEqual(sorted.map(id), [2, 1, 3, 0, 4]);
  assert.equal(lookups, rows.length);
  assert.deepEqual(kit.sortBy(rows, item => item.score, "desc").map(id), [1, 3, 2, 0, 4]);
  assert.deepEqual(kit.sortBy(["WIND", "bay", "Ｂay"], identity), ["bay", "Ｂay", "WIND"]);
  assert.deepEqual(kit.sortBy([true, false, true], identity), [false, true, true]);
  assert.throws(() => kit.sortBy(rows, id, "up"), TypeError);
  assert.throws(() => kit.sortBy([NaN], identity), TypeError);
});

test("grouping, indexing and deduplication preserve order and keep key types distinct", () => {
  const rows = [{ id: "__proto__" }, { id: "constructor" }, { id: 1 }, { id: "1" }, { id: "__proto__" }];
  const first = kit.uniqueBy(rows, id);
  assert.deepEqual(first, rows.slice(0, 4));
  assert.equal(first[0], rows[0]);
  const groups = kit.groupBy(rows, id);
  assert.deepEqual(groups.map(g => g.key), ["__proto__", "constructor", 1, "1"]);
  assert.deepEqual(groups[0].items, [rows[0], rows[4]]);
  const map = kit.indexBy(first, id);
  assert.equal(map.get("__proto__"), rows[0]);
  assert.notEqual(map.get(1), map.get("1"));
  assert.equal(map.get("missing"), undefined);
  assert.throws(() => kit.indexBy(rows, id), RangeError);
  for (const value of [null, undefined, NaN, Infinity, {}, []])
    assert.throws(() => kit.groupBy([value], identity), TypeError);
});

test("page clamps stale page numbers and copies just the visible slice of large inputs", () => {
  assert.deepEqual(kit.page([]), { items: [], page: 1, size: 10, total: 0, pages: 1, hasPrev: false, hasNext: false });
  const rows = [1, 2, 3, 4, 5];
  assert.deepEqual(kit.page(rows, -10, 2).items, [1, 2]);
  assert.deepEqual(kit.page(rows, 2, 2), { items: [3, 4], page: 2, size: 2,
    total: 5, pages: 3, hasPrev: true, hasNext: true });
  const huge = new Array(5000001);
  Object.defineProperty(huge, 0, { get: () => assert.fail("A different page was touched") });
  huge[5000000] = "last";
  assert.deepEqual(kit.page(huge, Number.MAX_SAFE_INTEGER), { items: ["last"], page: 500001,
    size: 10, total: 5000001, pages: 500001, hasPrev: true, hasNext: false });
  for (const value of [1.1, Infinity, NaN, "1"]) assert.throws(() => kit.page(rows, value), RangeError);
  for (const size of [0, -1, 1.5, 16385]) assert.throws(() => kit.page(rows, 1, size), RangeError);
});

test("toggle returns fresh keys and select keeps row order across filtering and paging", () => {
  const keys = Object.freeze(["c", "b", "b", "old"]);
  const updated = kit.toggle(keys, "b");
  assert.deepEqual(updated, ["c", "old"]);
  const again = kit.toggle(updated, "a");
  assert.deepEqual(again, ["c", "old", "a"]);
  assert.deepEqual(kit.select(["a", "b", "c"], again, identity), ["a", "c"]);
  assert.deepEqual(kit.select(["b"], again, identity), []);
  assert.throws(() => kit.toggle([], {}), TypeError);
});

test("merge replaces whole rows in their original slots and diff compares flat or nested snapshots", () => {
  const a = Object.freeze({ id: "a", count: 1 });
  const b = Object.freeze({ id: "b", count: 2, old: true });
  const c = Object.freeze({ id: "c", count: 3 });
  const next = Object.freeze({ id: "b", count: 4 });
  const rows = Object.freeze([a, b]);
  const updates = Object.freeze([c, next]);
  assert.deepEqual(kit.mergeBy(rows, updates, id), [a, next, c]);
  assert.deepEqual(kit.diff(rows, updates, id), {
    added: [c], removed: [a], changed: [{ before: b, after: next }]
  });
  assert.deepEqual(kit.diff(rows, [{ ...b }, { count: 1, id: "a" }], id),
    { added: [], removed: [], changed: [] });
  const replica = () => [{ id: "a", server: { online: true } }];
  assert.equal(kit.diff(replica(), replica(), id).changed.length, 1);
  assert.equal(kit.diff(replica(), replica(), id, (x, y) => x.server.online === y.server.online).changed.length, 0);
  for (const method of [kit.mergeBy, kit.diff]) {
    assert.throws(() => method([a, a], [], id), RangeError);
    assert.throws(() => method([], [a, a], id), RangeError);
  }
});

test("statistics ignore missing values, reject non-finite totals and scan large arrays without spreading them", () => {
  assert.deepEqual(kit.stats([null, undefined]), { count: 0, missing: 2, min: null, max: null, total: 0, average: null });
  assert.deepEqual(kit.stats([null, -2, 3, 8].map(n => ({ n })), item => item.n),
    { count: 3, missing: 1, min: -2, max: 8, total: 9, average: 3 });
  assert.equal(kit.stats([1e16, 1, -1e16]).total, 1);
  assert.equal(kit.stats(Array(250000).fill(2)).total, 500000);
  for (const n of [NaN, Infinity, "5", true]) assert.throws(() => kit.stats([n]), TypeError);
  assert.throws(() => kit.stats([Number.MAX_VALUE, Number.MAX_VALUE]), RangeError);
  assert.throws(() => kit.stats(new Array(1048577)), RangeError);
});

test("bounded work rejects oversized arrays before extraction and caps search terms and text", () => {
  const huge = new Array(16385);
  const never = () => assert.fail("A rejected list should not run callbacks");
  for (const method of [kit.uniqueBy, kit.groupBy, kit.indexBy, kit.sortBy])
    assert.throws(() => method(huge, never), RangeError);
  assert.throws(() => kit.search(huge, "abc", never), RangeError);
  assert.throws(() => kit.select([], huge, never), RangeError);
  for (const method of [kit.mergeBy, kit.diff])
    assert.throws(() => method(["one"], huge, never), RangeError);
  const full = Array.from({ length: 16384 }, (_, i) => i);
  assert.equal(kit.indexBy(full, identity).size, full.length);
  assert.throws(() => kit.mergeBy(full, [-1], identity), RangeError);
  assert.throws(() => kit.toggle(full, -1), RangeError);
  assert.throws(() => kit.search([], full.slice(0, 33).join(" ")), RangeError);
  assert.throws(() => kit.search([], "a".repeat(2049)), RangeError);
  assert.throws(() => kit.search([1], "x", () => new Array(65)), RangeError);
  const long = "x".repeat(524289);
  assert.throws(() => kit.search([long, long], "x"), RangeError);
  assert.throws(() => kit.sortBy([long, long], identity), RangeError);
});

test("every public method has one trilingual entry and an independently executable example", () => {
  const expected = {
    search: [{ name: "Harbour", loader: "Fabric" }],
    sortBy: [{ bytes: 90 }, { bytes: 30 }, { bytes: null }],
    uniqueBy: [{ id: "a", stars: 2 }],
    groupBy: [{ key: "mods", items: ["Atlas.jar", "Boat.jar"] }, { key: "packs", items: ["Clouds.zip"] }],
    indexBy: "Harbour",
    page: { items: ["Cove"], page: 2, size: 2, total: 3, pages: 2, hasPrev: true, hasNext: false },
    toggle: ["harbour"],
    select: [{ id: "garden" }],
    mergeBy: [{ id: "a", count: 2 }, { id: "b", count: 1 }],
    diff: { added: [], removed: [], changed: [{ before: { id: "a", online: false }, after: { id: "a", online: true } }] },
    stats: { count: 2, missing: 1, min: 1024, max: 2048, total: 3072, average: 1536 }
  };
  assert.deepEqual(reference.map(row => row.name).sort(), Object.keys(kit).map(key => "dataKit." + key).sort());
  for (const row of reference) {
    const key = row.name.split(".")[1];
    assert.ok(row.signature.startsWith(row.name + "(") && row.example.includes(row.name));
    assert.ok(row.returns);
    assert.equal(row.permission, null);
    assert.equal(row.gesture, false);
    assert.equal(row.description.length, 3);
    assert.match(row.description[0], /\p{Script=Han}/u);
    assert.match(row.description[1], /\p{Script=Han}/u);
    assert.doesNotMatch(row.description[2], /\p{Script=Han}/u);
    const run = new Function("lumina", '"use strict";\n' + code + "\nreturn (" + row.example + ");");
    for (const locale of ["zh-CN", "zh-TW", "en"]) {
      assert.deepEqual(run(host(locale).lumina), expected[key], row.name);
    }
  }
});
