import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { MOTION, ROUTES } from '../contract.mjs';
import { buildMotion, compileMotion, validateMotion } from '../motion.mjs';
import { createPatch } from '../motion-preview.mjs';

const mesh = patch => ({ id: 'm', kind: 'mesh', source: '@wallpaper', rect: [0, 0, .5, 1],
  grid: [1, 1], durationMs: 1000, channels: { dx: '$t' }, ...patch });
const sprites = patch => ({ id: 's', kind: 'sprites', source: 'atlas', rect: [0, 0, .5, 1],
  count: 2, size: [.25, .25], durationMs: 2000, channels: { x: '$seed' }, ...patch });
const assets = { atlas: { width: 64, height: 32 }, mask: { width: 32, height: 32 } };

test('schema, builder and evaluator use the same vocabulary', () => {
  const { definitions } = JSON.parse(readFileSync(new URL('../motion.schema.json', import.meta.url)));
  const ops = Object.fromEntries(definitions.node.oneOf.flatMap(({ properties: { op, args } }) =>
    (op.enum ?? [op.const]).map(key => [key, args.minItems])));
  assert.deepEqual(ops, MOTION.ops);
  assert.deepEqual(definitions.input.oneOf[2].enum, MOTION.inputs);
  assert.deepEqual(definitions.pages.items.enum, ROUTES);
  assert.equal(definitions.pages.maxItems, ROUTES.length);
  for (const kind of ['mesh', 'sprites']) {
    assert.deepEqual(definitions[kind].properties.channels.propertyNames.enum, MOTION.channels[kind]);
  }
  for (const [key, arity] of Object.entries(ops)) {
    const graph = buildMotion(g => {
      for (const token of MOTION.inputs) assert.equal(g[token.slice(1)], token);
      const expr = key === 'curve' ? g.curve(g.v, [[0, 0], [1, 1]]) : g[key](...[g.u, g.v, g.t].slice(0, arity));
      return [mesh({ channels: { dx: expr } })];
    });
    assert.ok(Number.isFinite(compileMotion(graph).sample('m', 500, { u: .25, v: .75 }).dx), key);
  }
});

test('shared nodes are counted only once per consuming layer and the graph round-trips as plain data', () => {
  const graph = buildMotion(g => {
    const speed = g.curve(g.t, [[0, 0], [1, .25]], 'smooth');
    const shift = g.mul(speed, g.u);
    return [
      mesh({ channels: { dx: shift, dy: shift, opacity: speed } }),
      sprites({ channels: { x: g.add(speed, g.seed), y: g.div(g.index, g.count) }, mask: 'mask' })
    ];
  }, { assets });
  const plan = compileMotion(JSON.parse(JSON.stringify(graph)), { assets });
  assert.deepEqual(plan.budget, { assets: ['atlas', 'mask'], vertices: 6, sprites: 2, area: 1, coverage: .125, work: 20 });
  assert.deepEqual(plan.layers[0].sources, ['$t', '$u']);
  assert.equal(plan.sample('m', 500, { u: 1 }).dx, .125);
  assert.equal(plan.sample('m', 500, { u: .25 }).dy, .03125);
  assert.equal(plan.sample('s', 1000, { index: 1 }).y, .5);
  assert.equal(plan.sample('s', 1000, { index: 1 }).x, .125 + (2 * .61803398875 - 1));
  assert.throws(() => plan.sample('s', 0, { index: 2 }), /index/);
});

test('local time, holds, pointer state and arithmetic behave deterministically at boundaries', () => {
  const plan = compileMotion(buildMotion(g => [
    mesh({ play: 'pingPong', delayMs: 100, channels: { dx: g.curve(g.t, [[0, 0], [.5, 1], [1, 2]], 'hold'),
      dy: g.time, red: g.hover, blue: g.pointerX, green: g.pointerY } }),
    sprites({ play: 'once', sheet: [4, 2], channels: { x: g.fract(-1.25), y: g.div(1, 1e-8),
      angle: g.pow(0, -1), tile: g.mul(g.t, 8), opacity: g.smoothstep(1, 1, 1),
      scale: g.clamp(4, 3, 1), red: g.sqrt(-1), green: g.pow(0, 0), blue: g.noise(-1.25, 2.5) } })
  ]));
  assert.equal(plan.sample('m', 99).dy, 0);
  assert.equal(plan.sample('m', 599).dx, 0);
  assert.equal(plan.sample('m', 600).dx, 1);
  assert.equal(plan.sample('m', 1100).dx, 2);
  assert.equal(plan.sample('m', 1850).dy, .25);
  assert.equal(plan.sample('m', 2100).red, 0);
  assert.equal(plan.sample('m', 2100, { pointerX: .25, pointerY: .4 }).red, 1);
  assert.equal(plan.sample('m', 2100, { pointerX: .75, pointerY: .4 }).red, 0);
  assert.equal(plan.sample('m', 2100, { pointerX: 2 }).blue, 1);
  const pose = plan.sample('s', 2500);
  assert.equal(pose.tile, 7);
  assert.deepEqual([pose.x, pose.y, pose.angle, pose.opacity, pose.scale, pose.red, pose.green], [.75, 0, 0, 1, 2, 0, 1]);
  assert.ok(Math.abs(pose.blue - 0.6985315300724543) < 1e-9);
});

test('a rounded viewport edge remains inside and signed angles survive graph packing', () => {
  const graph = buildMotion(g => {
    const neg = g.mul(-1, g.u);
    return [mesh({ rect: [.1, .2, .3, .5], channels: {
      dx: g.atan2(g.min(neg, 0), -1), dy: g.atan2(g.clamp(neg, 1, 0), -1),
      opacity: g.smoothstep(0, 0, g.sin(30 * Math.PI)), red: g.hover
    } })];
  });
  const plan = compileMotion(JSON.parse(JSON.stringify(graph)));
  const edge = plan.sample('m', 0, { pointerX: Math.fround(.4), pointerY: Math.fround(.7) });
  assert.deepEqual([edge.dx, edge.dy, edge.opacity, edge.red], [-Math.PI, Math.PI, 0, 1]);
  assert.equal(plan.sample('m', 0, { pointerX: .40001, pointerY: .7 }).red, 0);
});

test('bad graphs, assets and decode grids point to the exact source field before packing', () => {
  const node = { id: 'wind', op: 'sin', args: ['$time'] };
  const fails = (motion, path, code = 'motion_value') => {
    for (const lang of ['en', 'zh-CN', 'zh-TW']) {
      assert.throws(() => validateMotion(motion, { lang, assets }), e =>
        e.code === code && e.path === 'appearance.motion.' + path && e.message.startsWith(e.path));
    }
  };
  fails({ nodes: [{ ...node, args: ['wind'] }], layers: [mesh()] }, 'nodes[0].args[0]', 'motion_reference');
  fails({ nodes: [node], layers: [mesh()] }, 'nodes[0].id', 'motion_unused');
  fails({ nodes: [node, node], layers: [mesh()] }, 'nodes[1].id');
  fails({ nodes: [{ ...node, op: 'curve', keys: [[0, 0], [0, 1]] }], layers: [mesh()] }, 'nodes[0].keys[1][0]');
  fails({ nodes: [{ ...node, op: 'pow' }], layers: [mesh()] }, 'nodes[0].args');
  fails({ layers: [mesh({ rect: [0, .5, 1, .51] })] }, 'layers[0].rect');
  fails({ layers: [mesh({ channels: { x: 0 } })] }, 'layers[0].channels.x');
  fails({ layers: [mesh({ channels: { dy: Infinity } })] }, 'layers[0].channels.dy');
  fails({ layers: [sprites({ source: '@wallpaper' })] }, 'layers[0].source');
  fails({ layers: [sprites({ mask: 'absent' })] }, 'layers[0].mask', 'motion_asset');
  fails({ layers: [sprites({ sheet: [3, 2] })] }, 'layers[0].sheet', 'motion_asset');
  fails({ layers: [mesh({ pages: ['home', 'home'] })] }, 'layers[0].pages[1]');
  fails({ layers: [mesh({ play: null })] }, 'layers[0].play');
  fails({ layers: [mesh({ video: 'invalid' })] }, 'layers[0].video');
  fails({ layers: [mesh(), mesh()] }, 'layers[1].id');
});

test('a feature cannot hide work in shared expressions or overlapping layers', () => {
  const nodes = Array.from({ length: 32 }, (_, i) => ({ id: 'p' + i, op: 'sin', args: [i ? 'p' + (i - 1) : '$t'] }));
  const heavy = mesh({ grid: [64, 64], channels: { dx: 'p31' } });
  assert.throws(() => validateMotion({ nodes, layers: [heavy] }), /work/);
  const grid = mesh({ grid: [64, 64] });
  assert.throws(() => validateMotion({ layers: [grid, { ...grid, id: 'b' }] }), /vertices/);
  const batch = sprites({ count: 128, rect: [0, 0, .25, .25], size: [.125, .125] });
  assert.equal(validateMotion({ layers: [batch, { ...batch, id: 'b' }] }).sprites, 256);
  assert.throws(() => validateMotion({ layers: [batch, { ...batch, id: 'b' }, { ...batch, id: 'c' }] }), /sprites/);
  assert.throws(() => validateMotion({ layers: [{ ...batch, size: [1, 1] }] }), /coverage/);
  assert.throws(() => validateMotion({ layers: [mesh(), mesh({ id: 'b' }), mesh({ id: 'c' })] }), /area/);
});

function pixels(layer, source, mask, patch = {}) {
  const plan = compileMotion({ layers: [layer] });
  const box = { width: 2, height: 1, u0: 0, v0: 0, du: .5, dv: 1, patchW: 2, patchH: 1, ...patch };
  const data = new Uint8ClampedArray(box.width * box.height * 4);
  createPatch(layer, plan.layers[0].sample, source, mask, box)(data, 0, {});
  return [...data];
}

test('the preview samples the complete wallpaper, wraps across texel centers and keeps the mask fixed', () => {
  const source = { width: 4, height: 1, data: [10, 20, 30, 40].flatMap(r => [r, 0, 0, 255]) };
  const patch = mesh({ rect: [.25, 0, .5, 1], channels: { dx: 1 } });
  const red = data => [data[0], data[4]];
  assert.deepEqual(red(pixels(patch, source)), [40, 40]);
  patch.edge = 'wrap';
  assert.deepEqual(red(pixels(patch, source)), [40, 10]);
  patch.channels.dx = .75;
  assert.deepEqual(red(pixels(patch, source)), [35, 25]);
  patch.feather = .5;
  const mask = { width: 2, height: 1, data: [0, 0, 0, 255, 0, 0, 0, 0] };
  const data = pixels(patch, source, mask);
  assert.deepEqual([data[3], data[7]], [128, 0]);
});

test('clockwise atlas rotation in a rectangular patch never samples neighboring tiles', () => {
  const atlas = { width: 4, height: 1, data: [0, 0, 255, 255, 0, 0, 255, 255, 255, 0, 0, 255, 0, 255, 0, 255] };
  const patch = sprites({ count: 1, size: [.5, .5], sheet: [2, 1], channels: { tile: 1.25, x: .375, angle: Math.PI / 2 } });
  const data = pixels(patch, atlas, null, { width: 4, height: 2, patchW: 4, patchH: 2, du: .25, dv: .5 });
  assert.deepEqual(data.slice(4, 8), [255, 0, 0, 255]);
  assert.deepEqual(data.slice(20, 24), [0, 255, 0, 255]);
  assert.equal(data.filter((v, i) => i % 4 === 3 && v > 0).length, 2);
});

test('a subpixel particle retains its area between pixels and releases a departed pointer', () => {
  const layer = sprites({ count: 1, size: [.125, .125], channels: { opacity: '$hover' } });
  const source = { width: 1, height: 1, data: [255, 255, 255, 255] };
  const box = { width: 4, height: 4, u0: 0, v0: 0, du: .25, dv: .25, patchW: 4, patchH: 4 };
  const sample = compileMotion({ layers: [layer] }).layers[0].sample;
  const draw = createPatch(layer, sample, source, null, box), data = new Uint8ClampedArray(64);
  const alpha = () => data.filter((_, i) => i % 4 === 3).reduce((sum, a) => sum + a, 0);
  draw(data, 0, { pointerX: .25, pointerY: .5 });
  assert.equal(alpha(), 64); // A 0.5 × 0.5 px square covers 0.25 px² in total.
  draw(data, 0, {});
  assert.equal(alpha(), 0);
});

const require = createRequire(import.meta.url);
let ts;
try { ts = require('typescript'); }
catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
test('NodeNext resolves the typed authoring import, operator arities and output channels', {
  skip: ts ? false : 'Optional local TypeScript compiler'
}, () => {
  const code = [
    'import { buildMotion, compileMotion, validateMotion } from "../motion.mjs";',
    'const motion = buildMotion(g => [{ id: "m", kind: "mesh", source: "@wallpaper", rect: [0,0,1,1],',
    '  durationMs: 1000, pages: ["home"], channels: { dx: g.mul(g.u, g.sin(g.t)) } }]);',
    'const plan = compileMotion(motion);',
    'const delta: number = plan.sample("m", 125, { v: .5 }).dx;',
    'const usage: number = validateMotion(motion).work;',
    '// @ts-expect-error mesh outputs have no sprite index',
    'plan.sample("m",0).tile;',
    '// @ts-expect-error layer IDs are preserved',
    'plan.sample("unknown",0);',
    'buildMotion(g => {',
    '  // @ts-expect-error incorrect arity',
    '  g.add(1);',
    '  return motion.layers;',
    '});'
  ].join('\n');
  const virtual = join(import.meta.dirname, 'motion-check.mts');
  const options = { strict: true, noEmit: true, module: ts.ModuleKind.NodeNext, target: ts.ScriptTarget.ES2022,
    lib: ['lib.es2022.d.ts'], types: [] };
  const host = ts.createCompilerHost(options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (file, ...args) => resolve(file) === virtual
    ? ts.createSourceFile(file, code, ts.ScriptTarget.ES2022, true)
    : original(file, ...args);
  const program = ts.createProgram([virtual], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnostics(diagnostics, host));
});
