// Desktop authoring preview only. The launcher renders independently in Rust + Slint.
// One small canvas per visible patch. The underlying image never becomes a frame buffer.
import { compileMotion } from './motion.mjs';

const PIXELS = 256 * 1024;
const clamp = (v, hi = 1) => Math.min(hi, Math.max(0, v));
const fract = v => v - Math.floor(v);
const smooth = v => v * v * (3 - 2 * v);

async function texture(image, signal) {
  await image.decode();
  if (signal.aborted) return null;
  const canvas = document.createElement('canvas');
  const width = canvas.width = image.naturalWidth, height = canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, width, height);
  canvas.width = canvas.height = 0;
  // Interpolate in premultiplied alpha so transparent texels cannot leak their RGB.
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 255) continue;
    const a = data[i + 3] / 255;
    data[i] *= a;
    data[i + 1] *= a;
    data[i + 2] *= a;
  }
  return { data, width, height };
}

// Bilinear in texel-center coordinates. Clip to the selected tile before addressing a sheet.
function read(tex, u, v, result, wrap = false, cols = 1, rows = 1, tile = 0) {
  const { data, width, height } = tex;
  const w = width / cols, h = height / rows;
  const x = wrap ? fract(u) * w - .5 : clamp(u * w - .5, w - 1);
  const y = wrap ? fract(v) * h - .5 : clamp(v * h - .5, h - 1);
  const ix = Math.floor(x), iy = Math.floor(y);
  const x0 = ix < 0 ? w - 1 : ix, y0 = iy < 0 ? h - 1 : iy;
  const x1 = x0 + 1 < w ? x0 + 1 : wrap ? 0 : x0;
  const y1 = y0 + 1 < h ? y0 + 1 : wrap ? 0 : y0;
  const base = (tile % cols) * w + Math.floor(tile / cols) * h * width;
  const a = (base + y0 * width + x0) * 4, b = (base + y0 * width + x1) * 4;
  const c = (base + y1 * width + x0) * 4, d = (base + y1 * width + x1) * 4;
  const dx = x - ix, dy = y - iy;
  const wa = (1 - dx) * (1 - dy), wb = dx * (1 - dy), wc = (1 - dx) * dy, wd = dx * dy;
  for (let k = 0; k < 4; k++) {
    result[k] = data[a + k] * wa + data[b + k] * wb + data[c + k] * wc + data[d + k] * wd;
  }
}

function maskFor(layer, mask, box) {
  if (!layer.feather && !mask) return null;
  const { width, height, u0, v0, du, dv } = box;
  const weights = new Float32Array(width * height), pixel = new Float32Array(4);
  for (let y = 0, i = 0; y < height; y++) {
    const v = v0 + (y + .5) * dv;
    for (let x = 0; x < width; x++, i++) {
      const u = u0 + (x + .5) * du;
      if (mask) read(mask, u, v, pixel);
      const edge = layer.feather ? smooth(clamp(Math.min(u, 1 - u, v, 1 - v) / layer.feather)) : 1;
      weights[i] = mask ? edge * pixel[3] / 255 : edge;
    }
  }
  return weights;
}

function meshPainter(layer, sample, source, box) {
  const [cols, rows] = layer.grid ?? [16, 10];
  const row = (cols + 1) * 6;
  const vertices = new Float32Array(row * (rows + 1));
  const channel = new Float32Array(6), pixel = new Float32Array(4);
  const [left, top, w, h] = layer.source === '@wallpaper' ? layer.rect : [0, 0, 1, 1];
  const { width, height, u0, v0, du, dv } = box;
  const wrap = layer.edge === 'wrap';
  const input = {}, pose = {};
  return (data, time, pointer) => {
    input.pointerX = pointer?.pointerX;
    input.pointerY = pointer?.pointerY;
    let i = 0;
    for (let y = 0; y <= rows; y++) {
      input.v = y / rows;
      for (let x = 0; x <= cols; x++) {
        input.u = x / cols;
        sample(time, input, pose);
        vertices[i++] = pose.dx;
        vertices[i++] = pose.dy;
        vertices[i++] = pose.opacity;
        vertices[i++] = pose.red;
        vertices[i++] = pose.green;
        vertices[i++] = pose.blue;
      }
    }
    for (let y = 0, offset = 0; y < height; y++) {
      const v = v0 + (y + .5) * dv, gy = v * rows;
      const iy = Math.min(Math.floor(gy), rows - 1), ty = gy - iy;
      for (let x = 0; x < width; x++, offset += 4) {
        const u = u0 + (x + .5) * du, gx = u * cols;
        const ix = Math.min(Math.floor(gx), cols - 1), tx = gx - ix;
        const a = iy * row + ix * 6, b = a + row;
        for (let k = 0; k < channel.length; k++) {
          const l = vertices[a + k] * (1 - ty) + vertices[b + k] * ty;
          const r = vertices[a + 6 + k] * (1 - ty) + vertices[b + 6 + k] * ty;
          channel[k] = l * (1 - tx) + r * tx;
        }
        read(source, left + (u + channel[0]) * w, top + (v + channel[1]) * h, pixel, wrap);
        const alpha = pixel[3];
        data[offset + 3] = alpha * channel[2];
        const factor = alpha ? 255 / alpha : 0;
        for (let k = 0; k < 3; k++) data[offset + k] = pixel[k] * channel[k + 3] * factor;
      }
    }
  };
}

function spritePainter(layer, sample, source, box) {
  const [cols, rows] = layer.sheet ?? [1, 1];
  const { width, height, u0, v0, du, dv } = box;
  const rasterW = Math.fround(layer.size[0]) / du, rasterH = Math.fround(layer.size[1]) / dv;
  const dst = new Float32Array(width * height * 4), pixel = new Float32Array(4);
  const input = {}, pose = {};
  return (data, time, pointer) => {
    dst.fill(0);
    input.pointerX = pointer?.pointerX;
    input.pointerY = pointer?.pointerY;
    for (let index = 0; index < (layer.count ?? 1); index++) {
      input.index = index;
      sample(time, input, pose);
      const scale = Math.fround(pose.scale);
      if (!pose.opacity || !scale) continue;
      const { tile, opacity, red, green, blue } = pose;
      // Rotate in raster pixels. Half-pixel support keeps a subpixel
      // particle visible when its center passes between four texels.
      const x = (Math.fround(pose.x) - u0) / du, y = (Math.fround(pose.y) - v0) / dv;
      const angle = Math.fround(pose.angle);
      const w = scale * rasterW, h = scale * rasterH;
      const ex = .5 * (w + 1), ey = .5 * (h + 1);
      const capX = Math.min(1, w), capY = Math.min(1, h);
      const sin = Math.sin(angle), cos = Math.cos(angle);
      const rx = Math.abs(cos) * ex + Math.abs(sin) * ey;
      const ry = Math.abs(sin) * ex + Math.abs(cos) * ey;
      const xmin = Math.max(0, Math.floor(x - rx)), xmax = Math.min(width, Math.ceil(x + rx));
      const ymin = Math.max(0, Math.floor(y - ry)), ymax = Math.min(height, Math.ceil(y + ry));
      if (xmin >= xmax || ymin >= ymax) continue;
      // Intersect each scanline with the rotated quad. Thin, tilted sprites
      // should not visit the much larger area of their bounding boxes.
      const ux = cos, vx = -sin, origin = .5 - x;
      const invW = 1 / w, invH = 1 / h;
      for (let py = ymin; py < ymax; py++) {
        const dy = py + .5 - y;
        const ua = ux * origin + sin * dy, va = vx * origin + cos * dy;
        let start = xmin, end = xmax;
        if (ux) {
          start = Math.max(start, Math.floor(((ux > 0 ? -ex : ex) - ua) / ux));
          end = Math.min(end, Math.ceil(((ux > 0 ? ex : -ex) - ua) / ux) + 1);
        }
        if (vx) {
          start = Math.max(start, Math.floor(((vx > 0 ? -ey : ey) - va) / vx));
          end = Math.min(end, Math.ceil(((vx > 0 ? ey : -ey) - va) / vx) + 1);
        }
        for (let px = start; px < end; px++) {
          const u = ua + ux * px, v = va + vx * px;
          const a = Math.min(capX, ex - Math.abs(u)), b = Math.min(capY, ey - Math.abs(v));
          if (a <= 0 || b <= 0) continue;
          const coverage = opacity * a * b;
          read(source, .5 + u * invW, .5 + v * invH, pixel, false, cols, rows, tile);
          const i = (py * width + px) * 4;
          const alpha = pixel[3] * coverage, keep = 1 - alpha / 255;
          dst[i] = Math.min(alpha, pixel[0] * red * coverage) + dst[i] * keep;
          dst[i + 1] = Math.min(alpha, pixel[1] * green * coverage) + dst[i + 1] * keep;
          dst[i + 2] = Math.min(alpha, pixel[2] * blue * coverage) + dst[i + 2] * keep;
          dst[i + 3] = alpha + dst[i + 3] * keep;
        }
      }
    }
    for (let i = 0; i < dst.length; i += 4) {
      const a = dst[i + 3], factor = a ? 255 / a : 0;
      data[i] = dst[i] * factor;
      data[i + 1] = dst[i + 1] * factor;
      data[i + 2] = dst[i + 2] * factor;
      data[i + 3] = a;
    }
  };
}

// The caller owns the RGBA output and may reuse it. Texture inputs are premultiplied bytes.
export function createPatch(layer, sample, source, mask, box) {
  const weights = maskFor(layer, mask, box);
  const paint = (layer.kind === 'mesh' ? meshPainter : spritePainter)(layer, sample, source, box);
  return (data, time, pointer) => {
    paint(data, time, pointer);
    if (weights) for (let i = 0; i < weights.length; i++) data[i * 4 + 3] *= weights[i];
  };
}

function geometry(frame, root, layer) {
  const [x, y, w, h] = layer.rect;
  const patchW = frame.width * w, patchH = frame.height * h;
  const left = frame.left + frame.width * x, top = frame.top + frame.height * y;
  const x0 = Math.max(root.left, left), x1 = Math.min(root.right, left + patchW);
  const y0 = Math.max(root.top, top), y1 = Math.min(root.bottom, top + patchH);
  if (x1 - x0 < .5 || y1 - y0 < .5) return null;
  return {
    patchW, patchH,
    left: (x0 - frame.left) / frame.width, top: (y0 - frame.top) / frame.height,
    u0: (x0 - left) / patchW, v0: (y0 - top) / patchH, w: x1 - x0, h: y1 - y0
  };
}

function resize(state, textures, frame, scale) {
  const { canvas, layer, box } = state;
  state.dirty = true;
  state.render = null;
  canvas.hidden = !box;
  if (!box) { canvas.width = canvas.height = 0; return; }
  const { w, h, patchW, patchH, left, top } = box;
  if (layer.kind === 'sprites') {
    // Bound even a stack of overlapping, magnified sprites. For tiny particles
    // use their actual coverage rather than reserving an entire plane per copy.
    const [sw, sh] = layer.size;
    const overlap = (layer.count ?? 1) * Math.min(1, 4 * sw * sh * patchW * patchH / (w * h));
    scale = Math.min(scale, Math.sqrt(1048576 / (w * h * overlap)));
  }
  const width = canvas.width = box.width = Math.max(1, Math.floor(scale * w));
  const height = canvas.height = box.height = Math.max(1, Math.floor(scale * h));
  box.du = w / (width * patchW);
  box.dv = h / (height * patchH);
  Object.assign(canvas.style, {
    position: 'absolute', left: left * 100 + '%', top: top * 100 + '%',
    width: w / frame.width * 100 + '%', height: h / frame.height * 100 + '%'
  });
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  const paint = createPatch(layer, state.sample, textures.get(layer.source), textures.get(layer.mask), box);
  state.render = (time, pointer) => {
    paint(image.data, time, pointer);
    ctx.putImageData(image, 0, 0);
  };
}

const idle = { disconnect() {} };

export function mountMotion(frame, image, pkg, { page, reduced, error } = {}) {
  const { motion, motionScale = 1 } = pkg.appearance ?? {};
  if (!motion || reduced || !motionScale || !motion.layers.some(layer => !layer.pages || layer.pages.includes(page))) return idle;
  const root = frame.parentElement, compiled = compileMotion(motion);
  const states = [];
  for (const [i, layer] of motion.layers.entries()) {
    if (layer.pages && !layer.pages.includes(page)) continue;
    const { sources, sample } = compiled.layers[i];
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.hidden = true;
    frame.append(canvas);
    states.push({
      layer, canvas, sample, dirty: true, lastMs: -Infinity, pausedMs: 0,
      step: 1000 / (layer.fps ?? 24),
      timed: sources.includes('$t') || sources.includes('$time'),
      interactive: sources.some(name => name === '$pointerX' || name === '$pointerY' || name === '$hover')
    });
  }

  const textures = new Map(), events = new AbortController();
  const { signal } = events;
  let ready = false, visible = true, active = false, timer, lastBounds;
  let elapsed = 0, started = 0, pointer = {};
  // Slint stores its duration multiplier as f32. Rounding once here
  // avoids an entire tile or hold step of drift at exact key boundaries.
  const durationScale = Math.fround(Math.max(.1, motionScale));
  const time = now => elapsed + (active ? now - started : 0);

  // One wake-up for all visible layers. Nothing runs while the tab is hidden,
  // after the last one-shot finishes, or while a pointer-only graph is idle.
  function tick() {
    clearTimeout(timer);
    if (!ready || !active || signal.aborted) return;
    const clock = time(performance.now());
    let next = Infinity;
    for (const s of states) {
      if (!s.render) continue;
      const at = clock - s.pausedMs;
      const { durationMs, play, delayMs = 0 } = s.layer;
      const start = delayMs * durationScale, end = (durationMs + delayMs) * durationScale;
      const running = s.timed && (play !== 'once' || s.lastMs < end);
      const due = running && at >= start && (at >= s.lastMs + s.step || (play === 'once' && at >= end));
      if (s.dirty || due || (s.pending && at >= s.lastMs + s.step)) {
        s.render(at / durationScale, pointer);
        s.lastMs = at;
        s.pending = s.dirty = false;
      }
      if (s.pending) next = Math.min(next, s.pausedMs + s.lastMs + s.step);
      if (running && (play !== 'once' || s.lastMs < end)) {
        const dueAt = Math.min(Math.max(start, s.lastMs + s.step), play === 'once' ? end : Infinity);
        next = Math.min(next, s.pausedMs + dueAt);
      }
    }
    if (Number.isFinite(next)) timer = setTimeout(tick, Math.max(1, Math.ceil(next - time(performance.now()))));
  }
  function sync() {
    const on = ready && visible && !document.hidden && document.hasFocus();
    if (on === active) return;
    const now = performance.now();
    elapsed = time(now);
    started = now;
    active = on;
    if (!on && pointer.pointerX !== undefined) {
      pointer = {};
      for (const state of states) if (state.interactive) state.pending = true;
    }
    tick();
  }
  function layout() {
    if (!ready || signal.aborted) return;
    const frameBox = frame.getBoundingClientRect(), rootBox = root.getBoundingClientRect();
    const bounds = [frameBox.left - rootBox.left, frameBox.top - rootBox.top,
      frameBox.width, frameBox.height, rootBox.width, rootBox.height, window.devicePixelRatio];
    if (lastBounds && bounds.every((x, i) => x === lastBounds[i])) return;
    lastBounds = bounds;
    const at = time(performance.now());
    let pixels = 0;
    for (const state of states) {
      const box = state.box = geometry(frameBox, rootBox, state.layer);
      // A fully clipped track pauses independently of its visible siblings.
      if (!box) {
        state.hiddenAt ??= at;
      } else {
        if (state.hiddenAt !== undefined) {
          state.pausedMs += at - state.hiddenAt;
          state.hiddenAt = undefined;
        }
        pixels += box.w * box.h;
      }
    }
    const scale = Math.min(window.devicePixelRatio || 1, Math.sqrt(PIXELS / Math.max(1, pixels)));
    for (const state of states) resize(state, textures, frameBox, scale);
    tick();
  }
  function move(event) {
    if (!active) return;
    let due = false;
    const box = frame.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width, y = (event.clientY - box.top) / box.height;
    const inside = event.type !== 'pointerleave' && x >= 0 && x <= 1 && y >= 0 && y <= 1;
    const pointerX = inside ? x : undefined, pointerY = inside ? y : undefined;
    if (pointerX === pointer.pointerX && pointerY === pointer.pointerY) return;
    pointer = { pointerX, pointerY };
    for (const s of states) {
      if (!s.render || !s.interactive || s.pending) continue;
      due = s.pending = true;
    }
    if (due) tick();
  }
  const sizing = new ResizeObserver(layout);
  const observer = new IntersectionObserver(entries => {
    visible = entries.at(-1).isIntersecting;
    sync();
  });
  function disconnect() {
    if (signal.aborted) return;
    events.abort();
    clearTimeout(timer);
    sizing.disconnect();
    observer.disconnect();
    for (const s of states) s.canvas.remove();
    states.length = 0;
    textures.clear();
  }

  async function prepare() {
    const names = new Set();
    for (const { layer } of states) {
      names.add(layer.source);
      if (layer.mask) names.add(layer.mask);
    }
    for (const name of names) {
      if (signal.aborted) return;
      const src = name === '@wallpaper' ? image : new Image();
      if (src !== image) src.src = 'data:image/png;base64,' + pkg.assets[name];
      const pixels = await texture(src, signal);
      if (signal.aborted) return;
      textures.set(name, pixels);
    }
    sizing.observe(frame);
    sizing.observe(root);
    observer.observe(root);
    document.addEventListener('visibilitychange', sync, { signal });
    window.addEventListener('focus', sync, { signal });
    window.addEventListener('blur', sync, { signal });
    if (states.some(s => s.interactive)) {
      root.addEventListener('pointermove', move, { signal });
      root.addEventListener('pointerleave', move, { signal });
    }
    ready = true;
    sync();
    layout();
  }
  prepare().catch(() => {
    if (signal.aborted) return;
    disconnect();
    error?.();
  });
  return { disconnect };
}
