// Lumina · MIT. Authoring and local diagnostics only. The launcher consumes the data directly.
import { MOTION, ROUTES, validAssetKey } from './contract.mjs';

const { inputs, ops, channels, limits } = MOTION;
const fields = ['id', 'kind', 'source', 'rect', 'durationMs', 'fps', 'play', 'delayMs', 'pages', 'mask', 'feather', 'channels'];
const own = Object.hasOwn;
const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
const validId = value => typeof value === 'string' && /^[a-zA-Z][a-zA-Z0-9_]{0,31}$/.test(value) &&
  !['constructor', 'prototype', '__proto__'].includes(value);
const root = 'appearance.motion';

// Check dependencies and costs once, using only the graph reachable from each layer.
// A shared expression contributes once per sample, even when several outputs use it.
function analyze(motion, { lang = 'en', assets } = {}) {
  const t = (en, cn, tw) => lang === 'zh-CN' ? cn : lang === 'zh-TW' ? tw : en;
  function check(valid, path, hint, code = 'motion_value') {
    if (!valid) throw Object.assign(new Error(path + ' · ' + hint), { code, path });
  }
  function keys(value, path, allowed) {
    check(value !== null && typeof value === 'object' && !Array.isArray(value), path,
      t('Expected an object', '需要对象', '需要物件'));
    for (const key of Object.keys(value)) {
      check(allowed.includes(key), path + '.' + key.slice(0, 64), t('Unknown field', '未知字段', '未知欄位'));
    }
  }
  function list(value, path, min, max = min) {
    check(Array.isArray(value) && value.length >= min && value.length <= max, path,
      t('Array length', '数组长度', '陣列長度') + ' ' + (min === max ? min : min + '–' + max));
  }
  function range(value, path, low = -65536, high = 65536, integer = false) {
    check((integer ? Number.isInteger(value) : Number.isFinite(value)) && value >= low && value <= high,
      path, (integer ? t('Integer', '整数', '整數') + ' ' : '') + low + '…' + high);
  }
  function option(obj, key, path, choices) {
    if (own(obj, key)) check(choices.includes(obj[key]), path + '.' + key, choices.join(' | '));
  }
  function dimensions(pair, path, low, high, integer) {
    list(pair, path, 2);
    for (let i = 0; i < 2; i++) range(pair[i], path + '[' + i + ']', low, high, integer);
  }
  function id(key, path, ids) {
    check(validId(key), path + '.id', '[A-Za-z][A-Za-z0-9_]{0,31}');
    check(!ids.has(key), path + '.id', t('Duplicate ID', '标识重复', '識別碼重複') + ' · ' + key);
  }
  const dependencies = new Map(), layerIds = new Set(), files = new Set(), used = new Set();
  function reference(input, path, refs) {
    if (typeof input === 'number') return range(input, path);
    if (inputs.includes(input)) { refs.add(input); return; }
    check(dependencies.has(input), path,
      t('Expected a constant, built-in input or earlier node', '需要常数、内置输入或前面已定义的节点',
        '需要常數、內建輸入或前面已定義的節點') + (typeof input === 'string' ? ' · ' + input.slice(0, 40) : ''), 'motion_reference');
    refs.add(input);
    for (const dep of dependencies.get(input)) refs.add(dep);
  }
  function asset(key, path) {
    check(validAssetKey(key), path, 'assets/<name>.png');
    if (assets !== undefined) check(assets != null && own(assets, key), path,
      t('Missing PNG', '缺少 PNG', '缺少 PNG') + ' · assets/' + key + '.png', 'motion_asset');
    files.add(key);
  }

  keys(motion, root, ['nodes', 'layers']);
  if (own(motion, 'nodes')) list(motion.nodes, root + '.nodes', 1, limits.nodes);
  const { nodes = [], layers } = motion;
  list(layers, root + '.layers', 1, limits.layers);
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i], path = root + '.nodes[' + i + ']';
    keys(node, path, node?.op === 'curve' ? ['id', 'op', 'args', 'keys', 'ease'] : ['id', 'op', 'args']);
    id(node.id, path, dependencies);
    const { op, args } = node;
    check(typeof op === 'string' && own(ops, op), path + '.op', Object.keys(ops).join(' | '));
    list(args, path + '.args', ops[op]);
    const refs = new Set();
    for (let j = 0; j < args.length; j++) reference(args[j], path + '.args[' + j + ']', refs);
    if (op === 'curve') {
      option(node, 'ease', path, ['linear', 'smooth', 'hold']);
      list(node.keys, path + '.keys', 2, 32);
      for (let j = 0; j < node.keys.length; j++) {
        const point = path + '.keys[' + j + ']';
        dimensions(node.keys[j], point, -65536, 65536, false);
        check(!j || node.keys[j][0] > node.keys[j - 1][0], point + '[0]',
          t('Key positions must increase', '关键点位置必须严格递增', '關鍵點位置必須嚴格遞增'));
      }
    }
    dependencies.set(node.id, refs);
  }

  const budget = { vertices: 0, work: 0, sprites: 0, area: 0, coverage: 0 };
  const graphs = [];
  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i], path = root + '.layers[' + i + ']', mesh = layer?.kind === 'mesh';
    keys(layer, path, fields.concat(mesh ? ['grid', 'edge'] : ['count', 'size', 'sheet']));
    id(layer.id, path, layerIds);
    layerIds.add(layer.id);
    check(mesh || layer.kind === 'sprites', path + '.kind', 'mesh | sprites');
    if (!mesh || layer.source !== '@wallpaper') asset(layer.source, path + '.source');
    if (own(layer, 'mask')) asset(layer.mask, path + '.mask');
    const { rect } = layer;
    list(rect, path + '.rect', 4);
    for (let j = 0; j < 4; j++) range(rect[j], path + '.rect[' + j + ']', j < 2 ? 0 : .001, 1);
    check(rect[0] + rect[2] <= 1.000001 && rect[1] + rect[3] <= 1.000001, path + '.rect',
      t('Keep the rectangle inside the wallpaper', '矩形不能超出壁纸', '矩形不可超出桌布'));
    budget.area += rect[2] * rect[3];
    range(layer.durationMs, path + '.durationMs', 200, 600000, true);
    if (own(layer, 'fps')) range(layer.fps, path + '.fps', 1, 60, true);
    if (own(layer, 'delayMs')) range(layer.delayMs, path + '.delayMs', 0, 600000, true);
    if (own(layer, 'feather')) range(layer.feather, path + '.feather', 0, .5);
    option(layer, 'play', path, ['loop', 'once', 'pingPong']);
    if (own(layer, 'pages')) {
      list(layer.pages, path + '.pages', 1, ROUTES.length);
      for (let j = 0; j < layer.pages.length; j++) {
        const route = layer.pages[j];
        check(ROUTES.includes(route) && layer.pages.indexOf(route) === j, path + '.pages[' + j + ']',
          t('Choose a unique page', '选择不重复的页面', '選擇不重複的頁面') + ' · ' + ROUTES.join(' | '));
      }
    }
    let samples;
    if (mesh) {
      option(layer, 'edge', path, ['clamp', 'wrap']);
      if (own(layer, 'grid')) dimensions(layer.grid, path + '.grid', 1, 64, true);
      const [x, y] = layer.grid ?? [16, 10];
      samples = (x + 1) * (y + 1);
    } else {
      if (own(layer, 'count')) range(layer.count, path + '.count', 1, 128, true);
      samples = layer.count ?? 1;
      dimensions(layer.size, path + '.size', .001, 1, false);
      if (own(layer, 'sheet')) {
        dimensions(layer.sheet, path + '.sheet', 1, 32, true);
        const [cols, rows] = layer.sheet;
        check(cols * rows <= 256, path + '.sheet', 'columns × rows ≤ 256');
        if (assets !== undefined) {
          const file = assets[layer.source];
          check(file?.width % cols === 0 && file?.height % rows === 0, path + '.sheet',
            t('Grid must divide the PNG exactly', '图集必须能被网格整除', '圖集必須能被網格整除') + ' · ' + layer.source,
            'motion_asset');
        }
      }
      budget.sprites += samples;
      budget.coverage += samples * layer.size[0] * layer.size[1];
    }

    const refs = new Set();
    keys(layer.channels, path + '.channels', channels[layer.kind]);
    const outputs = Object.entries(layer.channels);
    check(outputs.length, path + '.channels', t('Choose at least one channel', '至少选择一个通道', '至少選擇一個通道'));
    for (const [key, value] of outputs) reference(value, path + '.channels.' + key, refs);
    const local = nodes.filter(node => refs.has(node.id));
    for (const node of local) used.add(node.id);
    graphs.push({ nodes: local, sources: inputs.filter(key => refs.has(key)) });
    budget.vertices += samples;
    budget.work += samples * (local.length + 1);
    for (const [key, amount] of Object.entries(budget)) {
      if (amount <= limits[key] + 1e-6) continue;
      const field = { vertices: mesh ? 'grid' : 'count', work: 'channels', area: 'rect', coverage: 'size', sprites: 'count' }[key];
      check(false, own(layer, field) ? path + '.' + field : path,
        t('Total cost', '总预算', '總預算') + ' · ' + key + ' ' + Number(amount.toFixed(6)) + ' > ' + limits[key], 'motion_budget');
    }
  }
  for (let i = 0; i < nodes.length; i++) check(used.has(nodes[i].id), root + '.nodes[' + i + '].id',
    t('Unused node', '未使用的节点', '未使用的節點') + ' · ' + nodes[i].id, 'motion_unused');
  return { budget: { ...budget, assets: [...files] }, graphs };
}

export function validateMotion(motion, options) {
  return analyze(motion, options).budget;
}

// Runs only when an author calls it. No evaluation of scripts or paths during package checks.
export function buildMotion(describe, options) {
  const nodes = [], graph = Object.fromEntries(inputs.map(name => [name.slice(1), name]));
  function register(op, args, curve) {
    const id = 'n' + nodes.length;
    nodes.push({ id, op, args, ...curve });
    return id;
  }
  for (const op of Object.keys(ops)) graph[op] = (...args) => register(op, args);
  graph.curve = (input, keys, ease) => register('curve', [input], ease === undefined ? { keys } : { keys, ease });
  const layers = describe(Object.freeze(graph));
  const motion = nodes.length ? { nodes, layers } : { layers };
  validateMotion(motion, options);
  return motion;
}

const fract = x => x - Math.floor(x);
const smooth = x => x * x * (3 - 2 * x);
const mix = (a, b, t) => a + (b - a) * t;
const bound = x => Number.isFinite(x) ? clamp(x, -65536, 65536) : 0;

function hash(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}

const apply = {
  sin: Math.sin, cos: Math.cos, abs: Math.abs, floor: Math.floor, fract,
  sqrt: x => Math.sqrt(Math.max(0, x)),
  add: (a, b) => a + b, sub: (a, b) => a - b, mul: (a, b) => a * b,
  div: (a, b) => Math.abs(b) < 1e-6 ? 0 : a / b,
  min: (a, b) => Math.min(a, b), max: (a, b) => Math.max(a, b),
  pow: (a, b) => Math.pow(Math.max(a, 0), b), atan2: Math.atan2, noise, mix,
  clamp: (x, lo, hi) => lo <= hi ? clamp(x, lo, hi) : clamp(x, hi, lo),
  smoothstep: (a, b, x) => a === b ? Number(x >= b) : smooth(clamp((x - a) / (b - a), 0, 1))
};

function curve(node) {
  const keys = node.keys.map(pair => pair.slice()), ease = node.ease;
  return x => {
    if (x <= keys[0][0]) return keys[0][1];
    if (x >= keys.at(-1)[0]) return keys.at(-1)[1];
    let low = 0, high = keys.length - 1;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (keys[mid][0] <= x) low = mid;
      else high = mid;
    }
    const a = keys[low], b = keys[high];
    const t = (x - a[0]) / (b[0] - a[0]);
    return ease === 'hold' ? a[1] : mix(a[1], b[1], ease === 'smooth' ? smooth(t) : t);
  };
}

// Resolve inputs once. The same short program serves all vertices in a mesh or
// all particles in a batch. Host rendering has its own independent native evaluator.
function sampler(layer, { nodes, sources }) {
  const mesh = layer.kind === 'mesh';
  const { count = 1, durationMs, play = 'loop', delayMs = 0, sheet = [1, 1] } = layer;
  const slots = new Map(inputs.map((key, index) => [key, index]));
  const input = Object.fromEntries(inputs.map((name, i) => [name.slice(1), i]));
  const initial = inputs.map(() => 0);
  initial[input.count] = count;
  initial[input.seed] = .61803398875;
  // Class 0 is compile-time constant, 1 changes per frame, 2 per point.
  const rate = inputs.map(key => {
    if (key === '$count') return 0;
    if (key === '$u' || key === '$v') return mesh ? 2 : 0;
    if (key === '$seed' || key === '$index') return count > 1 ? 2 : 0;
    return 1;
  });
  function slot(arg) {
    if (typeof arg === 'string') return slots.get(arg);
    // A literal -0 becomes 0 in the JSON package. Computed signed zeros
    // still matter to operators such as atan2.
    if (!slots.has(arg)) { rate.push(0); slots.set(arg, initial.push(arg === 0 ? 0 : arg) - 1); }
    return slots.get(arg);
  }
  const uniforms = [], varying = [];
  for (const node of nodes) {
    const args = node.args.map(slot);
    const [a, b = a, c = a] = args;
    const out = initial.push(0) - 1;
    slots.set(node.id, out);
    const fn = node.op === 'curve' ? curve(node) : apply[node.op];
    rate[out] = Math.max(rate[a], rate[b], rate[c]);
    if (rate[out] === 0) initial[out] = bound(fn(initial[a], initial[b], initial[c]));
    else (rate[out] === 1 ? uniforms : varying).push({ fn, out, a, b, c });
  }
  const outputs = Object.entries(layer.channels).map(([name, value]) => [name, slot(value)]);
  const values = Float64Array.from(initial);
  const tiles = sheet[0] * sheet[1];
  const [left, top, w, h] = layer.rect;
  const [x0, y0, x1, y1] = [left, top, left + w, top + h].map(Math.fround);
  function run(steps) {
    for (let i = 0; i < steps.length; i++) {
      const { fn, out, a, b, c } = steps[i];
      values[out] = bound(fn(values[a], values[b], values[c]));
    }
  }
  let last = NaN, lastX, lastY;
  function sample(ms, point = {}, result = {}) {
    if (!Number.isFinite(ms)) throw new RangeError('ms');
    if (ms !== last || point.pointerX !== lastX || point.pointerY !== lastY) {
      last = ms;
      lastX = point.pointerX;
      lastY = point.pointerY;
      const x = Number.isFinite(lastX) ? clamp(lastX, 0, 1) : .5;
      const y = Number.isFinite(lastY) ? clamp(lastY, 0, 1) : .5;
      // Match the inclusive Slint hit test in viewport precision. Keep
      // full precision in the expression registers themselves.
      const px = Math.fround(x), py = Math.fround(y);
      const hover = Number(Number.isFinite(lastX) && Number.isFinite(lastY) &&
        px >= x0 && py >= y0 && px <= x1 && py <= y1);
      const elapsed = Math.max(0, ms - delayMs);
      const local = play === 'once' ? Math.min(elapsed, durationMs)
        : play === 'pingPong' ? durationMs - Math.abs(elapsed % (2 * durationMs) - durationMs)
        : elapsed % durationMs;
      values[input.t] = local / durationMs;
      values[input.time] = local * .001;
      values[input.pointerX] = x;
      values[input.pointerY] = y;
      values[input.hover] = hover;
      run(uniforms);
    }
    if (mesh) {
      values[input.u] = Number.isFinite(point.u) ? clamp(point.u, 0, 1) : 0;
      values[input.v] = Number.isFinite(point.v) ? clamp(point.v, 0, 1) : 0;
    } else {
      const index = point.index ?? 0;
      if (!Number.isInteger(index) || index < 0 || index >= count) throw new RangeError('index');
      values[input.index] = index;
      values[input.seed] = fract((index + 1) * .61803398875);
    }
    run(varying);
    result.opacity = result.red = result.green = result.blue = 1;
    if (mesh) result.dx = result.dy = 0;
    else {
      result.x = result.y = .5;
      result.angle = result.tile = 0;
      result.scale = 1;
    }
    for (const [name, slot] of outputs) result[name] = values[slot];
    result.opacity = clamp(result.opacity, 0, 1);
    result.red = clamp(result.red, 0, 4);
    result.green = clamp(result.green, 0, 4);
    result.blue = clamp(result.blue, 0, 4);
    if (!mesh) {
      result.scale = clamp(result.scale, 0, 2);
      result.tile = clamp(Math.floor(result.tile), 0, tiles - 1);
    }
    return result;
  }
  return { id: layer.id, kind: layer.kind, sources, sample };
}

export function compileMotion(motion, options) {
  const { budget, graphs } = analyze(motion, options);
  const layers = motion.layers.map((layer, i) => sampler(layer, graphs[i]));
  const byId = new Map(layers.map(layer => [layer.id, layer]));
  return {
    budget, layers,
    sample(id, ms, point) {
      const layer = byId.get(id);
      if (!layer) throw new RangeError(root + '.layers · ' + String(id).slice(0, 32));
      return layer.sample(ms, point);
    }
  };
}
