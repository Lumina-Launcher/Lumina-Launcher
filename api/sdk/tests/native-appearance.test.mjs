// MIT · Exercise the same data contract used by the CLI, the preview and host-facing scene helpers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { APPEARANCE_PAGES, ROUTES, PALETTE_KEYS, PART_STATES, PARTS, validateManifest, validatePackage } from '../validate.mjs';
import { COMMANDS, LAYOUT } from '../contract.mjs';
import { layoutItems, materialStyle, wallpaperRect } from '../appearance-preview.mjs';
import { collectionGrid, collectionPage, sourceAt } from '../collection-preview.mjs';
import { scrollPosition } from '../scroll-preview.mjs';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const createScene = new Function(read('scene.js') + '\nreturn createScene;')();
const { createLumina, createSimulator } = new Function(['scene.js', 'runtime.js', 'simulator.js'].map(read).join('\n') +
  '\nreturn { createLumina, createSimulator };')();
const base = { api: 1, id: 'test.glass', version: '1.0.0', author: 'Studio', name: 'Glass' };
const theme = appearance => ({ ...base, permissions: ['appearance'], appearance });
const background = { source: 'user' };
const only = theme({ background });
const scenePackage = { ...base, permissions: ['ui.scene'], contributes: { pages: ['home', 'modSearch'] } };
const bad = (fields, pattern) => assert.throws(() => validateManifest(theme(fields)), pattern);

test('launcher presets distinguish the complete native theme from a scene below the protected bar', () => {
  const sim = createSimulator();
  const sizes = { small: [820, 480], default: [900, 560], desktop: [1080, 680], large: [1400, 900] };
  for (const [preset, [width, height]] of Object.entries(sizes)) {
    for (const permissions of [['ui.scene'], ['ui.webview2'], ['appearance'], []]) {
      const size = createSimulator.viewport(permissions, preset, 360, 640);
      const bar = permissions[0]?.startsWith('ui.') ? 38 : 0;
      assert.deepEqual(size, { width, height, bar, contentHeight: height - bar, scale: 360 / width });
    }
  }
  const fit = (w, h) => createSimulator.viewport(['ui.scene'], 'fit', w, h);
  assert.deepEqual(fit(360, 640), createSimulator.viewport(['ui.scene'], 'default', 360, 640));
  assert.deepEqual(fit(650, 390), { width: 820, height: 480, bar: 38, contentHeight: 442, scale: 650 / 820 });
  assert.deepEqual(fit(1124, 737), { width: 1124, height: 737, bar: 38, contentHeight: 699, scale: 1 });
  assert.deepEqual(sim.input(scenePackage).window, { width: 900, height: 522, scale: 1, custom: false, insetTop: 38 });
  assert.deepEqual(sim.input(only).window, { width: 900, height: 560, scale: 1, custom: false, insetTop: 0 });
  assert.deepEqual(sim.input(scenePackage, { width: 820, height: 442 }).window,
    { width: 820, height: 442, scale: 1, custom: false, insetTop: 38 });
});

test('custom frames use the full window and never imply page replacement', () => {
  const full = { ...scenePackage, contributes: { window: 'custom' } };
  validatePackage({ ...full, main: 'run()' });
  assert.throws(() => validatePackage(full), /main/);
  for (const window of ['default', 'Custom', false, {}, null]) {
    assert.throws(() => validateManifest({ ...full, contributes: { window } }), /window/);
  }
  for (const permissions of [[], ['ui.webview2']]) assert.throws(() => validateManifest({ ...full, permissions }), /ui.scene/);
  const input = createSimulator().input(full);
  assert.deepEqual(input.window, { width: 900, height: 560, scale: 1, custom: true, insetTop: 0 });
  assert.equal(input.app.page, 'community');
  assert.deepEqual(createSimulator.viewport(full.permissions, 'small', 820, 480, true),
    { width: 820, height: 480, contentHeight: 480, scale: 1, bar: 0 });
  assert.equal(createSimulator.viewport(['ui.webview2'], 'small', 820, 480, true).bar, 38);
});

test('custom controls must cover the host actions, stay on the canvas and never overlap', () => {
  const sim = createSimulator();
  const { scene, ui, finish } = createLumina(sim.input({ ...scenePackage, contributes: { window: 'custom' } }), sim.request);
  const item = scene.box(0, 0, 820, 480);
  const move = scene.windowControl('move', 0, 0, 700, 24);
  const close = scene.windowControl('close', 780, 0, 40, 32, { glyph: 'dot' });
  const minimize = scene.windowControl('minimize', 740, 0, 40, 32);
  const frame = [move, minimize, close];
  const draw = controls => ui.scene(item, { width: 820, height: 480, frame: controls });
  assert.deepEqual(draw(frame).scene.frame, frame);
  assert.deepEqual(draw([move, close]).scene.frame, [move, close]);
  assert.throws(() => scene.windowControl('menu', 700, 0, 40, 32));
  assert.throws(() => finish(ui.page('Form', [])), { code: 'invalid_view' });
  assert.throws(() => ui.scene(item), { code: 'invalid_view' });
  assert.throws(() => createScene('Regular').build(item, { frame }), { code: 'invalid_view' });
  for (const bad of [[move], [move, minimize], [minimize, close],
    [move, { ...minimize, x: 699 }, close], [move, minimize, { ...close, x: 781 }],
    [move, minimize, close, { ...close, x: 700 }], [move, minimize, { ...close, id: 'script' }]]) {
    assert.throws(() => draw(bad));
  }
  assert.throws(() => scene.windowControl('move', 0, 0, 80, 24, { fill: '#FF0000' }));
  assert.throws(() => scene.windowControl('close', 0, 0, 23, 32));
});

test('tab navigation checks current grants and stable keys before simulating an action', () => {
  const sim = createSimulator();
  const sdk = (permissions, page, type = 'open') => createLumina(sim.input({ ...base, permissions, main: 'function main(){}' }, {
    page, event: { type, id: 'go', value: null }
  }), sim.request);
  const bare = sdk([], 'mods');
  assert.deepEqual(bare.ctx.navigation.items().map(t => t.id), ['home', 'browse', 'settings', 'extensions']);
  assert.equal(bare.ctx.navigation.items().find(t => t.active).id, 'home');
  assert.throws(() => bare.ctx.navigation.open('home'), { code: 'gesture_required' });
  assert.throws(() => sdk([], 'community', 'action').ctx.navigation.open('create'), { code: 'invalid_argument' });
  const { ctx, ui, finish } = sdk(['extensions.read'], 'community', 'action');
  const tabs = ctx.navigation.items();
  assert.equal(tabs.find(t => t.active).id, 'community.' + base.id);
  assert.ok(tabs.some(t => t.id === 'create' && t.kind === 'official'));
  tabs[0].id = 'unknown';
  assert.equal(ctx.navigation.items()[0].id, 'home');
  ctx.navigation.open('create');
  const effect = finish(ui.page('Native', [])).effect;
  assert.deepEqual(effect, { type: 'tab', id: 'create' });
  assert.equal(sim.apply(effect), 'blueprints');
  sdk([], 'home');
  assert.equal(sim.apply(effect), undefined);
});

test('the collection grid excludes disabled rows and gaps, including after a partial final row', () => {
  const items = Array.from({ length: 5 }, (_, i) => ({ id: String(i), label: 'File ' + i, disabled: i === 2 }));
  const grid = collectionGrid({ items, columns: 2, rowHeight: 40, gap: 8 }, 208);
  assert.equal(grid.height, 136);
  assert.equal(grid.hit(104, 5), -1);
  assert.equal(grid.hit(48, 44), -1);
  assert.equal(grid.hit(135, 110), -1);
  assert.equal(grid.hit(135, 110, true), 4);
  assert.deepEqual(grid.intersect(grid.box({ x: 140, y: 105 }, { x: 10, y: 23 })), [0, 1, 3, 4]);
  assert.deepEqual(grid.intersect(grid.box({ x: 104, y: 8 }, { x: 113, y: 88 })), [1, 3]);
  for (const [from, to] of [[1, 4], [4, 1], [2, 2]]) {
    const expected = items.slice();
    expected.splice(to, 0, ...expected.splice(from, 1));
    assert.deepEqual(items.map((_, slot) => items[sourceAt(slot, from, to)]), expected);
  }
});

test('paged list navigation stays in-column around disabled rows and incomplete final lines', () => {
  const items = Array.from({ length: 14 }, (_, index) => ({ disabled: [5, 8, 10].includes(index) }));
  assert.equal(collectionPage(items, 3, 2, true, 1), 11);
  assert.equal(collectionPage(items, 3, 11, false, 2), 2);
  assert.equal(collectionPage(items, 3, 11, true, 2), 13);
  assert.equal(collectionPage(items, 3, 4, false, 8), 1);
  items[13].disabled = true;
  assert.equal(collectionPage(items, 3, 4, true, 3), 7);
  assert.equal(collectionPage(items, 3, 11, true, 2), 11);
});

test('native scroll flattens mixed children in content coordinates and clamps only changed extents', () => {
  const { scene, build } = createScene('Scroll');
  const layer = scene.button('end', 'End', 7800, 16000, 112, 36);
  const region = opts => scene.scroll('body', 5, 10, 300, 180, {
    contentWidth: 8192, contentHeight: 16384, layers: [layer], ...opts
  });
  const [anchor, child] = build(scene.group(10, 20, region())).layers;
  assert.deepEqual([anchor.kind, anchor.x, anchor.y, anchor.alt], ['scroll', 15, 30, '']);
  assert.deepEqual(anchor.scroll, { contentWidth: 8192, contentHeight: 16384, startX: 0, startY: 0, notify: false });
  assert.deepEqual([child.owner, child.x, child.y], ['body', 7800, 16000]);
  const previous = { ...scrollPosition(anchor), x: 120, y: 195 };
  assert.deepEqual(scrollPosition(anchor, previous), previous);
  const target = scrollPosition({ ...anchor, scroll: { ...anchor.scroll, startX: 15, contentHeight: 240 } }, previous);
  assert.deepEqual([target.x, target.y, target.maxX, target.maxY], [15, 60, 7892, 60]);
  assert.throws(() => build(layer));
  for (const bad of [{ layers: [] }, { layers: region() }, { contentHeight: 16385 }, { contentWidth: 299 },
    { contentHeight: 250 }, { startX: 8192 }, { notify: 1 }, { fill: '#FFFFFF' }, { layers: [scene.box(-1, 1, 5, 5)] }])
    assert.throws(() => region(bad));
  assert.throws(() => region({ layers: Array(129).fill(scene.box(0, 0, 5, 5)) }), { code: 'too_large' });
  assert.throws(() => build(Array.from({ length: 9 }, (_, i) => scene.scroll('body' + i, 0, 0, 80, 40,
    { contentHeight: 120, layers: scene.box(0, 0, 5, 5) }))), { code: 'too_large' });
});

test('scroll dispatches only bounded read-only events and never grants action privileges', async () => {
  const sim = createSimulator();
  const event = { type: 'scroll', id: 'body', x: 0, y: 250.5, maxX: 0, maxY: 950 };
  const open = (value, pkg = scenePackage) => createLumina(sim.input(pkg, { event: value }), sim.request);
  const sdk = open(event);
  assert.ok(sdk.ctx.app.features.includes('sceneScroll'));
  const messages = [];
  for (const key of ['scroll', 'scroll:body']) sdk.lumina.on(key, payload => {
    assert.ok(Object.isFrozen(payload));
    messages.push(payload);
  });
  const result = await sdk.run(ctx => {
    assert.throws(() => ctx.navigation.open('home'), { code: 'gesture_required' });
    return sdk.ui.scene(sdk.scene.scroll('body', 0, 0, 300, 250, {
      notify: true, contentHeight: 1200, layers: sdk.scene.text('More', 0, 1080, 220, 32)
    }));
  });
  assert.equal(result.effect, null);
  assert.deepEqual(messages, [event, event]);
  for (const bad of [{ x: 1 }, { y: -1 }, { y: 951 }, { maxX: 8193 }, { maxY: 16385 }, { action: 'go' }])
    assert.throws(() => open({ ...event, ...bad }), { code: 'invalid_argument' });
  assert.throws(() => open(event, { ...base, permissions: [] }), { code: 'permission_denied' });
});

test('collection changes preserve hidden selections and slots without granting an action', async () => {
  const sim = createSimulator();
  const event = { type: 'collection', id: 'files', change: 'reorder', item: 'c', selected: ['a'], order: ['c', 'a'] };
  const sdk = createLumina(sim.input(scenePackage, { event }), sim.request);
  const { scene, lumina, ui } = sdk;
  const messages = [];
  for (const key of ['collection', 'collection:files']) lumina.on(key, message => {
    assert.ok(Object.isFrozen(message) && Object.isFrozen(message.selected) && Object.isFrozen(message.order));
    messages.push(message);
  });
  const result = await sdk.run(ctx => {
    assert.throws(() => ctx.navigation.open('home'), { code: 'gesture_required' });
    const ids = scene.mergeOrder(['a', 'hidden', 'c'], ctx.event.order);
    const selected = scene.mergeSelection(['hidden', 'c'], ['a', 'c'], ctx.event.selected);
    assert.deepEqual(ids, ['c', 'hidden', 'a']);
    assert.deepEqual(selected, ['hidden', 'a']);
    return ui.scene(scene.collection('files', ids.map(id => ({ id, label: id })), {
      x: 0, y: 0, width: 240, height: 300, selected, reorder: true
    }));
  });
  assert.deepEqual(messages, [event, event]);
  assert.equal(result.effect, null);
  assert.deepEqual(result.view.scene.layers[0].collection.selected, ['hidden', 'a']);
  assert.throws(() => scene.mergeOrder(['a', 'b'], ['c']));
  assert.throws(() => scene.mergeSelection(['b'], ['a'], ['b']));
});

test('scene and collection limits apply to normalized and grouped lists', () => {
  const { build, scene } = createScene('Rows');
  const rows = Array.from({ length: 2048 }, (_, i) => ({ id: String(i), label: 'Item ' + i }));
  const list = (id, items = rows, options) => scene.collection(id, items, { x: 0, y: 0, width: 320, height: 400, ...options });
  const left = list('left'), right = list('right'), one = list('one', rows.slice(0, 1));
  assert.equal(build([left, scene.group(320, 0, [right])]).layers[1].collection.items.length, 2048);
  assert.throws(() => build([left, right, one]), { code: 'too_large' });
  assert.throws(() => list('excess', [...rows, { id: 'extra', label: 'Extra' }]), { code: 'too_large' });
  assert.throws(() => build(Array.from({ length: 9 }, (_, i) => list('l' + i, rows.slice(0, 1)))), { code: 'too_large' });
  assert.throws(() => list('duplicate', [rows[0], rows[0]]), { code: 'duplicate_id' });
  assert.throws(() => list('blocked', [{ ...rows[0], disabled: true }], { selected: ['0'] }));
  assert.throws(() => list('none', [rows[0]], { selection: 'none', selected: ['0'] }));
  assert.throws(() => build(list('excess', rows.map(row => ({ ...row, label: '雪'.repeat(160) })))), { code: 'too_large' });
});

test('tool entries are local to each scripted package and independent of scene routes', () => {
  const title = { 'zh-CN': '工具', 'zh-TW': '工具', en: 'Tools' };
  const item = { id: 'kit_1', title };
  const entries = [item, { id: 'other-tool', title: 'Shared' }];
  const bindings = { account: { context: 'entry:kit_1' } };
  const source = { ...base, permissions: [], contributes: { entries, bindings } };
  const project = { ...source, main: 'function main() {}' };
  validateManifest(source);
  validatePackage(project);
  validatePackage({ ...project, permissions: ['ui.webview2'], styles: 'body{}' });
  validatePackage({ ...project, contributes: { entries: Array.from({ length: 8 }, (_, index) =>
    ({ id: 'k'.repeat(31) + index, title: '海'.repeat(36) })) } });
  assert.throws(() => validatePackage(source), /entries/);
  for (const invalid of [null, {}, [], [null], [item, { ...item, title: 'Another' }], Array(9).fill(item),
    [{ ...item, extra: true }], [{ ...item, title: { en: 'partial' } }], [{ ...item, title: '海'.repeat(37) }],
    ...['', 'X', '0x', 'a.b', 'tool:1', 'a'.repeat(33)].map(id => [{ ...item, id }])]) {
    assert.throws(() => validateManifest({ ...source, contributes: { entries: invalid } }), /entries/);
  }
  assert.throws(() => validateManifest({ ...source, contributes: { bindings } }), /bindings/);
  assert.throws(() => validatePackage({ ...project, contributes: { entries: entries.slice(1), bindings } }), /bindings/);
  const { properties, definitions } = JSON.parse(read('manifest.schema.json'));
  const shape = properties.contributes.properties.entries;
  assert.deepEqual([shape.minItems, shape.maxItems, shape.items.additionalProperties], [1, 8, false]);
  assert.equal(shape.items.properties.id.pattern, '^[a-z][a-z0-9_-]{0,31}$');
  assert.deepEqual(definitions.bindingAction.oneOf[0].enum, [...ROUTES.filter(page => !['contentDetail', 'localMod', 'modVersions'].includes(page)), 'self', ...COMMANDS]);
  assert.equal(definitions.bindingAction.oneOf[1].pattern, '^entry:[a-z][a-z0-9_-]{0,31}$');
});

test('source schema and validators expose the same targets, states and palette keys', () => {
  const { properties, definitions } = JSON.parse(read('manifest.schema.json'));
  const fields = properties.appearance.properties;
  assert.deepEqual(properties.contributes.properties.pages.items.enum, ROUTES);
  assert.deepEqual(fields.pages.propertyNames.enum, APPEARANCE_PAGES);
  assert.deepEqual(definitions.parts.propertyNames.enum, PARTS);
  assert.deepEqual(definitions.parts.additionalProperties.propertyNames.enum, PART_STATES);
  assert.deepEqual(definitions.palette.additionalProperties.propertyNames.enum, PALETTE_KEYS);
  validatePackage(only);
  for (const extra of [{ main: '' }, { main: ' ' }, { main: null }, { main: undefined },
    { refreshMs: 3000 }, { permissions: ['appearance', 'instances.read'] }]) {
    assert.throws(() => validatePackage({ ...only, ...extra }));
  }
  for (const badStyle of [{ only: true }, { only: 1, background }, { palette: { dark: {} } },
    { pages: { home: { palette: { dark: { fg: '#123' } } } } }, { background: { ...background, zoom: 3.1 } },
    { background: { ...background, path: '/local' } }, { parts: { hero: {} } }, { pages: { home: { background } } },
    { only: true, bindings: { account: { context: 'self' } } }, { bindings: { logo: { activate: 'home' } } },
    { bindings: { launch: {} } }, { instanceRail: { wheel: 'all' } }]) bad(badStyle, /appearance/);
  validateManifest(theme({ instanceRail: { wheel: 'auto' } }));
});

test('layout-only packages use known native controls, distinct per-group tools and one ordered wildcard', () => {
  const pkg = layout => ({ ...base, permissions: [], contributes: { layout } });
  const layout = { hide: ['home.camera', 'home.folder'], rows: {
    'home.tools': ['home.mods', '*', 'home.overview', 'page:mods'], 'account.menu': ['page:wardrobe']
  } };
  validatePackage(pkg(layout));
  assert.deepEqual(layoutItems(layout, 'home.tools'),
    ['home.mods', 'home.shaderpacks', 'home.resourcepacks', 'home.overview', 'page:mods']);
  assert.deepEqual(layoutItems(layout, 'account.menu'), ['page:wardrobe']);
  assert.deepEqual(layoutItems(layout, 'instance.menu'), LAYOUT.rows['instance.menu']);
  const schema = JSON.parse(read('manifest.schema.json')).properties.contributes.properties;
  assert.deepEqual(schema.layout.properties.hide.items.enum, LAYOUT.hide);
  assert.deepEqual(Object.keys(schema.layout.properties.rows.properties), Object.keys(LAYOUT.rows));
  assert.equal(schema.tab.type, 'boolean');
  validatePackage(pkg({ hide: LAYOUT.hide, rows: Object.fromEntries(Object.entries(LAYOUT.rows)
    .map(([group, items]) => [group, [...items, '*']])) }));
  for (const bad of [null, {}, { hide: [] }, { hide: ['title.close'] }, { hide: ['rail', 'rail'] },
    { rows: null }, { rows: {} }, { rows: { unknown: ['*'] } }, { rows: { 'home.tools': [] } },
    ...[['*', '*'], ['home.mods', 'home.mods'], ['account.manage'], ['entry:foreign'], ['page:contentDetail'],
      LAYOUT.pages.slice(0, 13).map(page => 'page:' + page)].map(items => ({ rows: { 'home.tools': items } }))])
    assert.throws(() => validatePackage(pkg(bad)), /layout/);
  for (const tab of [false, true, null, 1, 'yes'])
    assert.throws(() => validatePackage({ ...pkg(layout), contributes: { layout, tab } }), /tab/);
});

test('main tab is opt-in for layout, entries, bindings and replacement pages; instance entry context stays scoped', () => {
  const main = 'function main(){}';
  const sim = createSimulator();
  const pkg = { ...base, main, permissions: ['extensions.read', 'instances.read', 'ui.scene'] };
  const entries = [{ id: 'inspect', title: 'Inspect' }];
  const layout = { rows: { 'instance.menu': ['entry:inspect', '*'] } };
  const hasTab = contributes => {
    const sample = { ...pkg, ...(contributes && { contributes }) };
    validatePackage(sample);
    return sim.input(sample).navigation.some(row => row.id === 'community.' + base.id);
  };
  assert.ok(hasTab());
  assert.ok(hasTab({ window: 'custom' }));
  assert.equal(hasTab({ tab: false }), false);
  for (const contributes of [{ entries }, { pages: ['home'] }, { bindings: { account: { context: 'self' } } },
    { layout: { hide: ['home.current'] } }, { entries, layout }]) {
    assert.equal(hasTab(contributes), false);
    assert.ok(hasTab({ ...contributes, tab: true }));
  }
  for (const tab of [null, '', 0, 1]) assert.throws(() => hasTab({ tab }), /tab/);
  const open = (instanceId, permissions = pkg.permissions, contributes = { entries, layout }) => {
    const input = sim.input({ ...pkg, permissions, contributes }, { event: { type: 'entry', id: 'inspect', instanceId } });
    return createLumina(input, sim.request).ctx;
  };
  const ctx = open('garden');
  assert.deepEqual(ctx.event, { type: 'entry', id: 'inspect', instanceId: 'garden' });
  assert.equal(ctx.instances.current().id, 'harbour');
  for (const other of [open('missing'), open('garden', []), open('garden', pkg.permissions, { entries })])
    assert.deepEqual(other.event, { type: 'entry', id: 'inspect' });
});

test('a binding can be applied without a script, an appearance or data permissions', () => {
  const bindings = { account: { context: 'settings' }, instance: { activate: 'mods' } };
  const declaration = { ...base, permissions: [], contributes: { bindings } };
  validatePackage(declaration);
  validatePackage({ ...only, contributes: { bindings } });
  const self = { bindings: { account: { context: 'self' } } };
  validatePackage({ ...only, permissions: ['appearance', 'ui.webview2'], contributes: self, main: 'run()', styles: 'body{}' });
  assert.throws(() => validatePackage({ ...declaration, contributes: self }), /self/);
  assert.throws(() => validatePackage({ ...base, permissions: [] }), /main/);
  assert.throws(() => validatePackage({ ...declaration, permissions: ['instances.read'] }), /permissions/);
  assert.throws(() => validatePackage({ ...declaration, refreshMs: 3000 }), /refreshMs/);
  for (const invalid of [null, {}, { launch: {} }, { logo: { activate: 'home' } }, { account: null },
    { home: { context: 'tasks' } }, { account: { context: 'missing' } }]) {
    assert.throws(() => validateManifest({ ...declaration, contributes: { bindings: invalid } }), /bindings/);
  }
  for (const contributes of [null, {}, { extra: [] }, { pages: null }]) {
    assert.throws(() => validateManifest({ ...declaration, contributes }), /contributes/);
  }
});

test('page replacement is separate from native per-page styles and explicit read permissions', () => {
  validateManifest(scenePackage);
  for (const pages of [[], ['home', 'home'], ['tasks'], ['community'], ['other']]) {
    assert.throws(() => validateManifest({ ...scenePackage, contributes: { pages } }), /pages/);
  }
  assert.throws(() => validateManifest({ ...scenePackage, pages: ['home'] }), /pages/);
  assert.throws(() => validateManifest({ ...base, permissions: ['ui.scene', 'ui.webview2'] }), /ui.webview2/);
  assert.throws(() => validatePackage({ ...only, permissions: ['appearance', 'ui.scene'], contributes: scenePackage.contributes }), /pages/);
  for (const permissions of [[], ['ui.webview2']]) {
    assert.throws(() => validateManifest({ ...scenePackage, permissions }), /pages/);
  }
  for (const permission of ['instances.openFolder', 'instances.details', 'mods.toggle']) {
    const required = permission === 'mods.toggle' ? 'content.read' : 'instances.read';
    assert.throws(() => validateManifest({ ...base, permissions: [permission] }), new RegExp(required));
    validateManifest({ ...base, permissions: [permission, required] });
  }
  validateManifest({ ...base, permissions: ['extensions.read'] });
});

test('motion assets occupy bounded fractions of the mapped wallpaper', () => {
  const layer = { id: 'foam', kind: 'sprites', source: 'foam', rect: [0, 0, .5, .4], durationMs: 500,
    size: [.5, .5], channels: { opacity: '$t' } };
  const withLayers = (...layers) => theme({ background, motion: { layers } });
  validateManifest(withLayers(layer));
  assert.throws(() => validatePackage(withLayers(layer)), /foam/);
  bad({ motion: { layers: [layer] } }, /background/);
  bad({ background, motionLayers: [layer] }, /motionLayers/);
  for (const patch of [{ rect: [.6, 0, .5, .5] }, { durationMs: 199 }, { source: '../logo' }, { channels: {} }]) {
    assert.throws(() => validateManifest(withLayers({ ...layer, ...patch })), /motion/);
  }
  assert.deepEqual(wallpaperRect(800, 600, 1000, 500, { alignX: .25 }), { x: -100, y: 0, width: 1200, height: 600 });
  assert.deepEqual(wallpaperRect(800, 600, 1000, 500, { fit: 'contain', alignY: 1 }), { x: 0, y: 200, width: 800, height: 400 });
});

test('one material contract governs native states, boxes and buttons', () => {
  const { scene, build } = createScene('glass');
  const box = backdrop => scene.box(0, 0, 50, 20, { backdrop });
  const backdrop = { kind: 'liquid', radius: 9.5, tint: '#CCCCCC18', blur: .75, follow: false };
  const value = { material: backdrop, parts: { hero: { selected: { blur: .5 }, pressed: { blur: 0 } } },
    pages: { home: { parts: { hero: { pressed: { highlight: .45 } } } } } };
  validateManifest(theme(value));
  const style = materialStyle(value, 'home', 'hero', false, { pressed: true, selected: true });
  assert.equal(style.blur, 0);
  assert.equal(style.highlight, .45);
  assert.equal(style.tint, backdrop.tint);
  const page = { ...value, pages: { home: { material: { blur: 5 } } } };
  assert.equal(materialStyle(page, 'home', 'hero', true, { pressed: true }).blur, 5);
  const tile = box(backdrop);
  assert.equal(tile.fill, '#00000000');
  assert.equal(tile.radius, 9.5);
  const play = scene.button('play', 'Play', 0, 0, 120, 42, { backdrop, radius: 0 });
  assert.equal(play.radius, 0);
  assert.equal(play.fill, '#00000000');
  build([Array(23).fill(tile), play]);
  assert.throws(() => build(Array(25).fill(tile)), { code: 'too_large' });
  assert.throws(() => scene.text('X', 0, 0, 1, 1, { backdrop }));
  for (const material of [null, {}, { kind: 'glass' }, { tint: '#aaa' }, { follow: 0 }, { blur: null }, { blur: 33 },
    { shadow: -1 }, { refraction: 2.1 }, { range: 65 }, { radius: 65 }, { shader: 'foo' }]) {
    bad({ material }, /material/);
    assert.throws(() => box(material), { code: 'invalid_argument' });
  }
});

test('host image layers expose no account payload and icons require a known instance', () => {
  const { scene, build } = createScene('glass');
  const account = scene.account(0, 0, 110, 32, { alt: 'Account' });
  assert.equal(account.text, '');
  assert.throws(() => build(scene.rotate(account, 1)), { code: 'invalid_argument' });
  assert.throws(() => scene.instanceIcon('id', 0, 0, 32, 32), { code: 'permission_denied' });
  const id = '🌊'.repeat(255);
  const sdk = createScene('glass', false, {}, {}, [{ id }]);
  assert.equal(sdk.scene.instanceIcon(id, 0, 0, 32, 32).text, id);
  assert.throws(() => sdk.scene.instanceIcon('other', 0, 0, 32, 32));
  assert.throws(() => sdk.scene.instanceIcon(id, 0, 0, 32, 32, { fit: 'cover' }));
});

test('portable controls retain native ownership after moving into a nested group', () => {
  const simulator = createSimulator();
  const sdk = (...permissions) => createLumina(simulator.input({ ...base, permissions: ['ui.scene', ...permissions] }), simulator.request);
  const { scene, ui, ctx } = sdk();
  assert.ok(ctx.app.features.includes('nativeParts'));
  const account = scene.account(12, 6, 210, 40, { content: 'label', radius: 20, backdrop: { kind: 'liquid' } });
  const custom = scene.part('account', 0, 0, 36, 36, { content: 'custom', alt: 'Profile' });
  const display = scene.part('logo', 0, 0, 30, 30, { content: 'icon', enabled: false });
  const layers = ui.scene(scene.group(40, 80, [account, custom, display])).scene.layers;
  assert.deepEqual(layers.map(l => [l.kind, l.part, l.text, l.id, l.enabled]), [
    ['account', undefined, '', '', true], ['part', 'account', '', '', true], ['part', 'logo', '', '', false]
  ]);
  assert.deepEqual([layers[0].x, layers[0].y, layers[0].radius], [52, 86, 20]);
  for (const opts of [{ content: 'custom' }, { content: 'custom', alt: ' ' }, { content: '' }, { part: 'instance' },
    { instanceId: 'harbour' }, { id: 'action' }, { triggers: ['click'] }]) {
    assert.throws(() => scene.account(0, 0, 42, 42, opts), { code: 'invalid_argument' });
  }
  assert.throws(() => ui.scene({ ...account, id: 'play' }));
  assert.throws(() => ui.scene(scene.rotate(custom, 1)));
  assert.throws(() => ui.scene([Array(32).fill(custom), account]), { code: 'too_large' });
  assert.throws(() => ui.scene([Array(24).fill(account), scene.box(0, 0, 10, 10, { backdrop: { blur: 3 } })]), { code: 'too_large' });
  assert.throws(() => scene.part('launch', 0, 0, 120, 40), { code: 'permission_denied' });
  assert.throws(() => scene.part('version', 0, 0, 120, 40), { code: 'permission_denied' });
  const instance = agent => agent.scene.part('instance', 0, 0, 40, 40, { instanceId: 'harbour' });
  assert.throws(() => instance(sdk('instances.read')), { code: 'permission_denied' });
  assert.throws(() => instance(sdk('instances.select')), { code: 'permission_denied' });
  const full = sdk('instances.read', 'instances.select', 'game.launch');
  const view = full.ui.scene([instance(full), ...['version', 'launch', 'statusBar'].map(target => full.scene.part(target, 0, 0, 80, 40))]);
  assert.equal(view.scene.layers[0].text, 'harbour');
  assert.equal(full.finish(view).effect, null);
});

test('a portable instance rail and camera use their native permissions and never emit script action IDs', () => {
  const sim = createSimulator();
  const sdk = (...permissions) => createLumina(sim.input({ ...base, permissions: ['ui.scene', ...permissions] }), sim.request);
  const camera = app => app.scene.part('camera', 0, 0, 44, 44);
  const rail = app => app.scene.rail(12, 22, 280);
  for (const app of [sdk(), sdk('instances.read'), sdk('instances.select', 'instances.openFolder')]) {
    assert.throws(() => camera(app), { code: 'permission_denied' });
    assert.throws(() => rail(app), { code: 'permission_denied' });
  }
  const app = sdk('instances.read', 'instances.select', 'instances.openFolder');
  const { ui, scene, ctx } = app;
  for (const feature of ['portableRail', 'pageProviders', 'spriteSheets', 'scenePopovers'])
    assert.ok(ctx.app.features.includes(feature));
  const bar = rail(app);
  const view = ui.scene([scene.group(8, 2, bar), camera(app)]);
  assert.deepEqual(view.scene.layers.map(l => [l.id, l.part, l.x, l.y, l.width, l.height]), [
    ['', 'rail', 20, 24, 52, 280], ['', 'camera', 0, 0, 44, 44]
  ]);
  assert.throws(() => ui.scene([bar, bar]), { code: 'too_large' });
  assert.throws(() => ui.scene([bar, Array(32).fill(camera(app))]), { code: 'too_large' });
  assert.throws(() => scene.part('rail', 0, 0, 52, 220));
  assert.throws(() => scene.rail(0, 0, 159));
  assert.throws(() => scene.rail(0, 0, 200, { enabled: false }));
  for (const extra of [{ width: 51 }, { enabled: false }, { content: 'auto' }, { radius: 1 },
    { alt: 'label' }, { backdrop: { blur: 2 } }, { id: 'open' }, { frames: [scene.frame(20)] }])
    assert.throws(() => ui.scene({ ...bar, ...extra }), { code: 'invalid_argument' });
  assert.equal(app.finish(view).effect, null);
});

test('popover anchors move with groups, while panel children keep their own coordinates and control IDs', () => {
  const { build, scene } = createScene('Demo', false, {}, {}, [], new Set(['instances.select', 'instances.openFolder']));
  const camera = scene.part('camera', 12, 8, 44, 42);
  const button = scene.button('go', 'Go', 58, 8, 96, 42);
  const panel = (extra = {}, id = 'tools') => scene.popover(id, 12, 20, 160, 52, {
    alt: 'Tools', width: 166, height: 58, layers: [camera, button], ...extra
  });
  const [anchor, photo, go] = build(scene.group(40, 22, scene.group(18, 6, panel()))).layers;
  assert.deepEqual(anchor.popover, { width: 166, height: 58, trigger: 'hover', placement: 'auto', gap: 6,
    openDelay: 160, closeDelay: 240 });
  assert.deepEqual([anchor.x, anchor.y, anchor.fill, anchor.stroke, anchor.radius, anchor.border],
    [70, 48, '#132436F5', '#FFFFFF36', 12, 1]);
  assert.deepEqual([photo.owner, photo.x, photo.y, go.owner, go.id, go.x, go.y], ['tools', 12, 8, 'tools', 'go', 58, 8]);
  assert.equal(button.owner, undefined);
  assert.equal(build(panel({ trigger: 'click', placement: 'inline' })).layers[0].popover.placement, 'inline');
  assert.equal(build(panel({ trigger: 'context', placement: 'right' })).layers[0].popover.closeDelay, 240);
  const tile = scene.box(0, 0, 20, 20);
  for (const extra of [{ alt: '  ' }, { layers: [] }, { layers: [panel()] }, { layers: scene.rail(0, 0, 160) },
    { layers: scene.box(-1, 0, 5, 5) }, { height: 49 }, { width: 153 }, { width: 1025 }, { placement: 'leftRight' },
    { trigger: 'enter' }, { openDelay: 1501 }, { closeDelay: .5 }, { gap: 25 }, { layers: [go] }]) {
    assert.throws(() => panel(extra), { code: 'invalid_argument' });
  }
  for (const invalid of [[anchor], [go], [anchor, photo, tile, go], [{ ...anchor, size: 22 }, go],
    [{ ...anchor, frames: [scene.frame(20)] }, go], [anchor, { ...go, owner: 'elsewhere' }]]) {
    assert.throws(() => build(invalid), { code: 'invalid_argument' });
  }
  assert.throws(() => build(panel({ width: 921 })), { code: 'invalid_argument' });
  assert.throws(() => build([panel(), button]), { code: 'duplicate_id' });
  assert.throws(() => panel({ layers: Array(33).fill(tile) }), { code: 'too_large' });
  assert.throws(() => build(Array.from({ length: 13 }, (_, i) => panel({ layers: [tile] }, 'tools' + i))), { code: 'too_large' });
});

test('transparent zones require explicit triggers, an accessible name and a unique control ID', () => {
  const { scene, build } = createScene('glass');
  const zone = (id, triggers = ['drag', 'key'], alt = 'Pan') => scene.zone(id, 0, 0, 64, 64, { triggers, alt });
  const item = zone('map');
  assert.equal(item.fill, '#00000000');
  assert.equal(item.text, '');
  assert.throws(() => build([item, scene.button('map', 'Map', 0, 0, 64, 64)]), { code: 'duplicate_id' });
  assert.throws(() => build(scene.rotate(item, 1)), { code: 'invalid_argument' });
  assert.throws(() => zone('map', ['key'], ' '));
  for (const triggers of [[], ['drag', 'drag'], ['click', 'double'], ['move'], ['action']]) {
    assert.throws(() => zone('map', triggers), { code: 'invalid_argument' });
  }
  const zones = Array.from({ length: 33 }, (_, i) => zone('area' + i));
  assert.throws(() => build(zones), { code: 'too_large' });
  build(zones.slice(0, 32));
});
