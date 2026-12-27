// Lumina API 1 · MIT · native scene helpers. Pure JavaScript, no browser runtime.
function createScene(name, reducedMotion = false, form = {}, assets = {}) {
  const styles = ['fill', 'radius', 'stroke', 'border', 'color', 'size', 'weight', 'align', 'frames'];
  const fields = ['kind', 'x', 'y', 'width', 'height', ...styles, 'text', 'id', 'enabled'];
  const poseFields = ['dx', 'dy', 'scale', 'opacity', 'angle'];
  const clear = '#00000000';

  function fail(detail, code = 'invalid_argument') {
    throw Object.assign(new Error(code + ': ' + detail), { code });
  }
  function check(value, allowed, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) fail(label);
    for (const key of Object.keys(value)) if (!allowed.includes(key)) fail(label + '.' + key);
  }
  function number(value, min, max, label, integer = false) {
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
      fail(label + ' (' + min + '–' + max + ')');
    }
    return value;
  }
  function paint(value, opaque = false) {
    if (typeof value !== 'string' || !/^#[a-fA-F0-9]{6}(?:[a-fA-F0-9]{2})?$/.test(value) ||
        (opaque && value.length !== 7)) fail(opaque ? '#RRGGBB' : '#RRGGBB or #RRGGBBAA');
    return value;
  }
  function caption(value, max, required) {
    if (typeof value !== 'string' || (required && !value.trim()) || value.length > max * 2 ||
        [...value].length > max || /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(value)) {
      fail('single-line text up to ' + max + ' characters');
    }
    return value;
  }
  function id(value) {
    if (typeof value !== 'string' || !/^[a-zA-Z][a-zA-Z0-9._:-]{0,63}$/.test(value) ||
        ['constructor', 'prototype', '__proto__'].includes(value)) fail('action or play key', 'invalid_id');
    return value;
  }
  const xCoord = x => number(x, -1920, 1920, 'x');
  const yCoord = y => number(y, -1200, 1200, 'y');
  const time = ms => number(ms, 0, 10000, 'milliseconds', true);
  function pose(value) {
    check(value, poseFields, 'pose');
    const { dx = 0, dy = 0, scale = 1, opacity = 1, angle = 0 } = value;
    return { dx: xCoord(dx), dy: yCoord(dy),
      angle: number(angle, -3600, 3600, 'angle'), scale: number(scale, 0.01, 3, 'scale'), opacity: number(opacity, 0, 1, 'opacity') };
  }
  function frame(at, value = {}) {
    return { at: time(at), ...pose(value) };
  }
  function track(frames) {
    if (!Array.isArray(frames)) fail('frames');
    if (frames.length > 64) fail('64 frames per layer', 'too_large');
    let previous = -1;
    const result = [];
    for (const item of frames) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) fail('frame');
      const { at, ...value } = item;
      const step = frame(at, value);
      if (step.at <= previous) fail('frame times must increase');
      previous = step.at;
      result.push(step);
    }
    return result;
  }
  // Only absolute, bounded geometry. No markup, URL, font or script primitives.
  const arity = { M: 2, L: 2, Q: 4, C: 6, Z: 0 };
  function pathLength(data, width, height) {
    if (typeof data !== "string" || data.length > 12288 || !data.startsWith("M ")) fail("path");
    const tokens = data.split(" ");
    let count = 0, drawing = false, open = false;
    for (let i = 0; i < tokens.length;) {
      const op = tokens[i++];
      if (!Object.hasOwn(arity, op) || (!open && op !== "M")) fail("path command");
      if (++count > 192) fail("192 path commands", "too_large");
      if (op !== "M" && op !== "Z") drawing = true;
      open = op !== "Z";
      for (let j = 0; j < arity[op]; j++) {
        const token = tokens[i++];
        if (!/^\d{1,4}(?:\.\d{1,3})?$/.test(token) || +token > (j % 2 ? height : width)) fail("path coordinates");
      }
    }
    if (!drawing) fail("empty path");
    return count;
  }
  function path(commands, x, y, w, h, opts = {}) {
    if (!Array.isArray(commands)) fail("path commands");
    if (commands.length > 192) fail("192 path commands", "too_large");
    check(opts, ['fill', 'stroke', 'border', 'frames'], 'path');
    const data = commands.map(step => {
      if (!Array.isArray(step) || typeof step[0] !== "string" ||
          !Object.hasOwn(arity, step[0]) || step.length !== arity[step[0]] + 1) fail("path step");
      return [step[0], ...step.slice(1).map((n, i) => {
        const max = i % 2 ? h : w;
        // Round to 1/1000 px, keeping fractional box edges inside the viewbox.
        return Math.min(Math.round(number(n, 0, max, "coordinate") * 1000), Math.floor(max * 1000)) / 1000;
      })].join(" ");
    }).join(" ");
    return layer("path", x, y, w, h, { ...(opts?.fill ? {} : { stroke: "#235D53", border: 2 }), ...opts }, data);
  }
  function pointsPath(points, closed, opts) {
    if (!Array.isArray(points) || points.length < (closed ? 3 : 2) || points.length > (closed ? 191 : 192)) fail("points");
    const coords = points.map(p => {
      if (!Array.isArray(p) || p.length !== 2) fail("point [x,y]");
      return [xCoord(p[0]), yCoord(p[1])];
    });
    const xs = coords.map(p => p[0]), ys = coords.map(p => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    const data = coords.map(([u, v], i) => [i ? "L" : "M", u - x, v - y]);
    if (closed) data.push(["Z"]);
    return path(data, x, y, Math.max(1, Math.max(...xs) - x), Math.max(1, Math.max(...ys) - y), opts);
  }
  const line = (x1, y1, x2, y2, opts) => pointsPath([[x1, y1], [x2, y2]], false, opts);
  const polyline = (points, opts) => pointsPath(points, false, opts);
  const polygon = (points, opts) => pointsPath(points, true, opts);
  function ellipse(cx, cy, rx, ry, opts = {}) {
    number(rx, 0.5, 960, "x radius");
    number(ry, 0.5, 600, "y radius");
    const k = 0.5522847498307936, a = 2 * rx, b = 2 * ry;
    return path([
      ["M", rx, 0], ["C", rx * (1 + k), 0, a, ry * (1 - k), a, ry],
      ["C", a, ry * (1 + k), rx * (1 + k), b, rx, b],
      ["C", rx * (1 - k), b, 0, ry * (1 + k), 0, ry],
      ["C", 0, ry * (1 - k), rx * (1 - k), 0, rx, 0], ["Z"]
    ], xCoord(cx) - rx, yCoord(cy) - ry, a, b, opts);
  }
  function star(cx, cy, outer, inner, points = 5, opts = {}) {
    number(outer, 0.5, 600, "outer radius");
    number(inner, 0, outer, "inner radius");
    number(points, 3, 95, "star points", true);
    return polygon(Array.from({ length: points * 2 }, (_, i) => {
      const a = Math.PI * i / points, r = i % 2 ? inner : outer;
      return [xCoord(cx) + r * Math.sin(a), yCoord(cy) - r * Math.cos(a)];
    }), opts);
  }
  function arc(cx, cy, r, start, sweep, opts = {}) {
    number(r, 0.5, 600, "arc radius");
    number(start, -3600, 3600, "start degrees");
    number(sweep, -360, 360, "sweep degrees");
    if (!sweep) fail("non-zero sweep");
    const n = Math.ceil(Math.abs(sweep) / 5);
    const steps = Array.from({ length: n + 1 }, (_, i) => {
      const theta = (start + sweep * i / n) * Math.PI / 180;
      return [i ? "L" : "M", r * (1 + Math.cos(theta)), r * (1 + Math.sin(theta))];
    });
    return path(steps, xCoord(cx) - r, yCoord(cy) - r, 2 * r, 2 * r, opts);
  }
  function ring(value, cx, cy, r, opts = {}) {
    number(value, 0, 1, "progress");
    check(opts, ["track", "color", "border"], "ring");
    const { track = "#CBDAD9", color = "#235D53", border = 6 } = opts;
    const layers = [ellipse(cx, cy, r, r, { stroke: paint(track), border })];
    paint(color);
    if (value) layers.push(arc(cx, cy, r, -90, value * 360, { stroke: color, border }));
    return layers;
  }
  function progress(value, x, y, w, h, opts = {}) {
    number(value, 0, 1, "progress");
    check(opts, ["track", "color", "radius"], "progress");
    const { track = "#CBDAD9", color = "#235D53", radius = h / 2 } = opts;
    const layers = [box(x, y, w, h, { fill: paint(track), radius })];
    paint(color);
    if (value) layers.push(box(x, y, Math.max(1, w * value), h, { fill: color, radius }));
    return layers;
  }
  function sparkline(values, x, y, w, h, opts) {
    if (!Array.isArray(values) || values.length < 2 || values.length > 192 || !values.every(Number.isFinite)) fail("sparkline data");
    const min = Math.min(...values), max = Math.max(...values);
    const scale = Number.isFinite(max - min) ? 1 : Math.max(Math.abs(min), Math.abs(max));
    const span = max / scale - min / scale;
    const data = values.map((v, i) => [i ? "L" : "M", w * (i / (values.length - 1)),
      min === max ? h / 2 : h * ((max / scale - v / scale) / span)]);
    return path(data, x, y, w, h, opts);
  }

  function validate(layer) {
    const input = layer?.kind === "input", toggle = layer?.kind === "toggle";
    const sprite = layer?.kind === "image", slider = layer?.kind === "slider";
    const controls = input || toggle || slider || layer?.kind === "button";
    const keys = input ? [...fields, "value"] : toggle ? [...fields, "checked"] :
      sprite ? [...fields, "fit", "alt"] : slider ? [...fields, "position", "steps"] : fields;
    check(layer, keys, 'layer');
    if (Object.keys(layer).length !== keys.length || (!controls && !sprite && !['box', 'text', 'path'].includes(layer.kind))) fail('layer');
    if (sprite) {
      if (typeof layer.text !== "string" || !Object.hasOwn(assets, layer.text)) fail("pack assets/<name>.png", "missing_asset");
      if (!["contain", "cover", "fill"].includes(layer.fit)) fail("image fit");
    }
    if (toggle && typeof layer.checked !== "boolean") fail("checked");
    if (layer.kind === "path") pathLength(layer.text, layer.width, layer.height);
    const { kind, align, enabled } = layer;
    if (typeof enabled !== 'boolean' || !['left', 'center', 'right'].includes(align)) fail('enabled or align');
    if (!controls && layer.id !== '') fail('only controls have an id');
    if (kind === 'box' && layer.text !== '') fail('use scene.text for labels');
    return {
      kind, x: xCoord(layer.x), y: yCoord(layer.y),
      width: number(layer.width, 1, 1920, 'width'), height: number(layer.height, 1, 1200, 'height'),
      fill: paint(layer.fill), radius: number(layer.radius, 0, 600, 'radius'),
      stroke: paint(layer.stroke), border: number(layer.border, 0, 12, 'border'),
      text: kind === 'path' ? layer.text : caption(layer.text, 200, controls), color: paint(layer.color),
      ...(input ? { value: caption(layer.value, 1024, false) } : toggle ? { checked: layer.checked } :
        slider ? { position: number(layer.position, 0, 1, "slider position"), steps: number(layer.steps, 1, 10000, "slider steps", true) } :
        sprite ? { fit: layer.fit, alt: caption(layer.alt, 200, false) } : {}),
      size: number(layer.size, 8, 128, 'size'), weight: number(layer.weight, 100, 900, 'weight', true),
      align, id: controls ? id(layer.id) : '', enabled, frames: track(layer.frames)
    };
  }
  function layer(kind, x, y, width, height, opts, text = '', key = '') {
    const button = kind === 'button';
    check(opts, button ? [...styles, 'enabled'] : kind === "input" ? [...styles, "enabled", "value"] :
      kind === "toggle" ? [...styles, "enabled", "checked"] :
      kind === "slider" ? [...styles, "enabled", "position", "steps"] :
      kind === "image" ? [...styles, "fit", "alt"] : styles, 'style');
    return validate({
      kind, x, y, width, height, fill: button ? '#235D53' : kind === 'box' ? '#FFFFFF' : clear,
      radius: button ? 10 : 0, stroke: clear, border: 0,
      text: Number.isFinite(text) ? String(text) : text, color: button ? '#FFFFFF' : '#1D2929',
      size: 16, weight: button ? 600 : 400, align: button ? 'center' : 'left',
      id: key, enabled: true, frames: [], ...opts
    });
  }
  const box = (x, y, w, h, opts = {}) => layer('box', x, y, w, h, opts);
  const text = (value, x, y, w, h, opts = {}) => layer('text', x, y, w, h, opts, value);
  const button = (key, label, x, y, w, h, opts = {}) => layer('button', x, y, w, h, opts, label, id(key));
  function input(key, placeholder, x, y, w, h, opts = {}) {
    id(key);
    if (typeof placeholder !== "string") fail("placeholder");
    check(opts, [...styles, 'enabled', 'value'], 'input');
    const value = Object.hasOwn(form, key) ? form[key] : "";
    return layer("input", x, y, w, h, { value, fill: "#FFFFFF", radius: 8, stroke: "#CBDAD9",
      border: 1, ...opts }, placeholder, key);
  }
  function toggle(key, label, checked, x, y, w, h, opts = {}) {
    if (typeof label !== "string") fail("label");
    check(opts, [...styles, 'enabled'], 'toggle');
    return layer("toggle", x, y, w, h, { fill: "#FFFFFF", radius: 8,
      stroke: "#235D53", ...opts, checked }, label, id(key));
  }
  function slider(key, label, value, x, y, w, h, opts = {}) {
    if (typeof label !== "string") fail("label");
    check(opts, ["enabled", "steps", "stroke", "color", "frames"], "slider");
    const steps = number(opts.steps ?? 100, 1, 10000, "slider steps", true);
    const position = Math.round(number(value, 0, 1, "slider value") * steps) / steps;
    return layer("slider", x, y, w, h, { color: "#235D53", stroke: "#CBDAD9", ...opts, position, steps }, label, id(key));
  }
  function image(name, x, y, w, h, opts = {}) {
    check(opts, ["fit", "alt", "frames"], "image");
    if (typeof name !== "string") fail("asset name");
    return layer("image", x, y, w, h, { fit: "contain", alt: "", ...opts }, name);
  }
  function circle(cx, cy, r, opts = {}) {
    number(r, 0.5, 600, 'circle radius');
    check(opts, styles.filter(key => key !== 'radius'), 'circle');
    return box(xCoord(cx) - r, yCoord(cy) - r, r * 2, r * 2, { ...opts, radius: r });
  }

  // Every operation returns new data. One reusable group can appear in several positions.
  function flatten(layers) {
    const result = [];
    let visits = 0;
    function append(item, depth) {
      if (depth > 32 || ++visits > 4096) fail('layer nesting', 'too_large');
      if (item == null || item === false) return;
      if (Array.isArray(item)) {
        for (const child of item) append(child, depth + 1);
      } else {
        if (result.length >= 192) fail('192 layers', 'too_large');
        result.push(validate(item));
      }
    }
    append(layers, 0);
    return result;
  }
  function group(x, y, layers) {
    xCoord(x);
    yCoord(y);
    return flatten(layers).map(item => ({ ...item, x: xCoord(item.x + x), y: yCoord(item.y + y) }));
  }
  function animate(layers, frames) {
    const keys = track(frames);
    return flatten(layers).map(item => ({ ...item, frames: keys.map(k => ({ ...k })) }));
  }
  function delay(layers, ms) {
    time(ms);
    return flatten(layers).map(item => ({
      ...item, frames: item.frames.map(step => ({ ...step, at: time(ms + step.at) }))
    }));
  }
  function stagger(groups, gap, start = 0) {
    if (!Array.isArray(groups) || groups.length > 4096) fail('stagger groups');
    time(gap);
    time(start);
    const result = [];
    let i = 0;
    for (const item of groups) {
      if (item == null || item === false) continue;
      const items = delay(item, start + i * gap);
      if (!items.length) continue;
      if (result.length + items.length > 192) fail('192 layers', 'too_large');
      result.push(...items);
      i++;
    }
    return result;
  }

  function sample(duration, draw, options = {}) {
    number(duration, 1, 10000, 'duration', true);
    if (typeof draw !== 'function') fail('sample callback');
    check(options, ['delay', 'steps', 'easing'], 'sample');
    const { delay = 0, steps = Math.min(12, duration), easing = 'linear' } = options;
    time(delay);
    time(delay + duration);
    number(steps, 1, Math.min(63, duration), 'steps', true);
    const curves = {
      linear: t => t, in: t => t ** 3, out: t => 1 - (1 - t) ** 3,
      inOut: t => t * t * (3 - 2 * t)
    };
    const ease = typeof easing === 'function' ? easing : Object.hasOwn(curves, easing) ? curves[easing] : null;
    if (typeof ease !== 'function') fail('easing');
    return Array.from({ length: steps + 1 }, (_, i) => {
      const t = number(ease(i / steps), 0, 1, 'eased progress');
      const point = draw(t);
      if (!point) fail('return a pose from sample');
      return frame(delay + Math.round(i * duration / steps), point);
    });
  }
  function tween(from, to, options = {}) {
    check(options, ['duration', 'delay', 'steps', 'easing'], 'tween');
    const a = pose(from), b = pose(to);
    const { duration = 360, easing = 'out', steps = easing === 'linear' ? 1 : Math.min(12, duration), delay = 0 } = options;
    return sample(duration, t => {
      if (t === 0) return a;
      if (t === 1) return b;
      const point = {};
      for (const key of poseFields) point[key] = a[key] + (b[key] - a[key]) * t;
      return point;
    }, { easing, steps, delay });
  }
  function sequence(...tracks) {
    const result = [];
    for (const input of tracks) {
      const next = track(input);
      if (!next.length) continue;
      const last = result.at(-1);
      if (last && poseFields.some(key => last[key] !== next[0][key])) fail('match each adjacent pose');
      if (last && next[0].at === 0) next.shift();
      if (result.length + next.length > 64) fail('64 frames per layer', 'too_large');
      for (const step of next) result.push({ ...step, at: time((last?.at ?? 0) + step.at) });
    }
    return result;
  }

  function rotate(layers, degrees) {
    number(degrees, -3600, 3600, "degrees");
    return flatten(layers).map(item => ({
      ...item, frames: (item.frames.length ? item.frames : [frame(0)]).map(step =>
        ({ ...step, angle: number(step.angle + degrees, -3600, 3600, "angle") }))
    }));
  }
  function reverse(frames) {
    const keys = track(frames);
    if (keys.length <= 1) return keys;
    const sum = keys[0].at + keys.at(-1).at;
    return keys.reverse().map(key => ({ ...key, at: sum - key.at }));
  }
  function repeat(frames, count, alternate = false) {
    const keys = track(frames);
    number(count, 1, 64, "repeat count", true);
    if (typeof alternate !== "boolean" || keys.length < 2 || keys[0].at !== 0) fail("repeat needs a track starting at zero");
    const back = alternate ? reverse(keys) : keys;
    return sequence(...Array.from({ length: count }, (_, i) => i % 2 ? back : keys));
  }
  function retime(frames, duration) {
    const keys = track(frames);
    if (keys.length < 2 || !duration) fail("retime requires at least two keys and positive duration");
    time(duration);
    const start = keys[0].at, span = keys.at(-1).at - start;
    return track(keys.map(step => ({ ...step, at: Math.round((step.at - start) / span * duration) })));
  }
  function at(frames, ms) {
    const keys = track(frames);
    number(ms, 0, 10000, "sample time");
    if (!keys.length) return pose({});
    const next = keys.findIndex(step => step.at >= ms);
    const a = next < 0 ? keys.at(-1) : keys[Math.max(0, next - 1)];
    const b = next < 0 ? a : keys[next];
    const t = a === b ? 0 : (ms - a.at) / (b.at - a.at);
    return Object.fromEntries(poseFields.map(key => [key, t === 1 ? b[key] : a[key] + t * (b[key] - a[key])]));
  }

  function build(layers, options = {}) {
    check(options, ['title', 'width', 'height', 'background', 'play'], 'scene');
    const { title = name, width = 900, height = 540, background = '#F6F5F1', play = 'main' } = options;
    const items = flatten(layers);
    if (!items.length) fail('at least one layer', 'invalid_view');
    const ids = new Set();
    let total = 0, commands = 0, inputs = 0;
    for (const item of items) {
      if (item.kind === 'path') commands += pathLength(item.text, item.width, item.height);
      if (commands > 2048) fail('2048 path commands per scene', 'too_large');
      if (item.kind === "input" && ++inputs > 64) fail('64 inputs', 'too_large');
      if (item.id) {
        if (ids.has(item.id)) fail(item.id, 'duplicate_id');
        ids.add(item.id);
      }
      if (!["box", "path", "image"].includes(item.kind) && item.frames.some(f => f.angle !== 0))
        fail("angle requires a shape or an image");
      total += item.frames.length;
      if (total > 768) fail('768 frames per scene', 'too_large');
      if (reducedMotion && item.frames.length) item.frames = [{ ...item.frames.at(-1), at: 0 }];
    }
    return {
      title: caption(title, 120, true), width: number(width, 320, 1920, 'scene width', true),
      height: number(height, 200, 1200, 'scene height', true),
      background: paint(background, true), play: id(play), layers: items
    };
  }

  const scene = Object.freeze({ box, circle, text, button, input, toggle, slider, image, path, line, polyline, polygon,
    ellipse, star, arc, ring, progress, sparkline, frame, group, animate, delay, stagger, sample, tween, sequence,
    rotate, reverse, repeat, retime, at });
  return { scene, build };
}
