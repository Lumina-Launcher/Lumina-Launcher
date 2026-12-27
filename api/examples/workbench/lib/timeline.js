// Lumina API 1 · MIT. Compose finite tracks before handing them to the native scene.
// Each time is an integer in milliseconds. All methods return independent data.
/** @typedef {readonly (LuminaPose & {at: number})[]} TimelineKitTrack */
/** @typedef {keyof LuminaPose} TimelineKitProperty */
/** @typedef {"forward" | "reverse" | "center" | "edges"} TimelineKitOrder */
const timelineKit = (() => {
  "use strict";
  /** @type {readonly TimelineKitProperty[]} */
  const props = ["dx", "dy", "angle", "scale", "opacity"];
  /** @param {number} n @param {number} lo @param {number} hi @param {string} label */
  function finite(n, lo, hi, label) {
    if (!Number.isFinite(n) || n < lo || n > hi)
      throw new RangeError("timelineKit: " + label + " outside " + lo + "–" + hi);
    return n;
  }
  /** @param {number} n @param {number} lo @param {number} hi @param {string} label */
  function integer(n, lo, hi, label) {
    if (!Number.isInteger(n)) throw new RangeError("timelineKit: integer required for " + label);
    return finite(n, lo, hi, label);
  }
  /** @param {number} n */
  const time = n => integer(n, 0, 10000, "time (ms)");
  /** @param {number} n */
  const budget = n => integer(n, 1, 64, "frames per layer");
  /** @param {unknown} values @param {number} max @param {string} label */
  function list(values, max, label) {
    if (!Array.isArray(values)) throw new TypeError("timelineKit: expected an array of " + label);
    integer(values.length, 1, max, label);
  }
  /** @param {unknown} value @param {boolean} frame */
  function fields(value, frame) {
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new TypeError("timelineKit: expected a " + (frame ? "frame" : "tolerance object"));
    for (const key of Object.keys(value)) {
      if (!(frame && key === "at") && !props.some(p => p === key))
        throw new TypeError("timelineKit: unknown property " + key);
    }
  }
  /** @param {number} at @param {LuminaPose} pose @returns {LuminaFrame} */
  function frame(at, { dx = 0, dy = 0, angle = 0, scale = 1, opacity = 1 }) {
    return {
      at: time(at), dx: finite(dx, -1920, 1920, "dx"), dy: finite(dy, -1200, 1200, "dy"),
      angle: finite(angle, -3600, 3600, "angle"), scale: finite(scale, 0.01, 3, "scale"),
      opacity: finite(opacity, 0, 1, "opacity")
    };
  }
  /** @param {TimelineKitTrack} frames @returns {LuminaFrame[]} */
  function track(frames) {
    list(frames, 64, "frames per layer");
    const result = [];
    let prev = -1;
    for (let i = 0; i < frames.length; i++) {
      const value = frames[i];
      fields(value, true);
      const key = frame(value.at, value);
      if (key.at <= prev) throw new RangeError("timelineKit: frame times must increase");
      result.push(key);
      prev = key.at;
    }
    return result;
  }
  /** @param {LuminaFrame} a @param {LuminaFrame} b @param {number} weight @param {number} at */
  function mix(a, b, weight, at) {
    const result = { ...a, at };
    for (const p of props) {
      result[p] = weight <= 0.5
        ? a[p] + (b[p] - a[p]) * weight
        : b[p] + (a[p] - b[p]) * (1 - weight);
    }
    return result;
  }
  // The source time can be fractional while baking an easing curve.
  /** @param {LuminaFrame[]} keys @param {number} ms @param {number} [at] */
  function read(keys, ms, at = ms) {
    const end = keys.length - 1;
    if (ms <= keys[0].at) return { ...keys[0], at };
    if (ms >= keys[end].at) return { ...keys[end], at };
    let low = 0, high = end;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (keys[mid].at <= ms) low = mid;
      else high = mid;
    }
    const a = keys[low], b = keys[high];
    return mix(a, b, (ms - a.at) / (b.at - a.at), at);
  }
  /** @param {LuminaFrame[][]} tracks */
  function union(tracks) {
    /** @type {Set<number>} */
    const times = new Set();
    for (const keys of tracks) for (const key of keys) {
      times.add(key.at);
      budget(times.size);
    }
    return [...times].sort((a, b) => a - b);
  }

  /** Make a single-property track from [milliseconds, value] pairs.
   * @param {TimelineKitProperty} property
   * @param {readonly (readonly [number, number])[]} points
   * @returns {LuminaFrame[]} */
  function lane(property, points) {
    if (!props.includes(property)) throw new TypeError("timelineKit: unknown property");
    list(points, 64, "points");
    const keys = [];
    for (let i = 0; i < points.length; i++) {
      const pair = points[i];
      if (!Array.isArray(pair) || pair.length !== 2)
        throw new TypeError("timelineKit: expected [milliseconds, value]");
      if (!Number.isFinite(pair[1])) throw new RangeError("timelineKit: expected a finite value");
      keys.push({ at: pair[0], [property]: pair[1] });
    }
    return track(keys);
  }

  /** Add translations and angles, multiply scale and opacity. Sample overlapping
   * products more closely when a midpoint differs from linear playback by over 0.001.
   * @param {readonly TimelineKitTrack[]} tracks
   * @returns {LuminaFrame[]} */
  function overlay(tracks) {
    list(tracks, 16, "tracks");
    /** @type {LuminaFrame[][]} */
    const sources = [];
    for (let i = 0; i < tracks.length; i++) sources.push(track(tracks[i]));
    const times = union(sources);
    /** @param {number} at */
    function combine(at) {
      const pose = frame(at, {});
      for (const keys of sources) {
        const sample = read(keys, at);
        pose.dx += sample.dx;
        pose.dy += sample.dy;
        pose.angle += sample.angle;
        pose.scale *= sample.scale;
        pose.opacity *= sample.opacity;
      }
      return frame(at, pose);
    }
    /** @type {LuminaFrame[]} */
    const result = [combine(times[0])];
    /** @param {LuminaFrame} a @param {LuminaFrame} b */
    function append(a, b) {
      if (b.at - a.at > 1) {
        const at = (a.at + b.at) >> 1;
        const middle = combine(at);
        const linear = mix(a, b, (at - a.at) / (b.at - a.at), at);
        if (Math.abs(linear.scale - middle.scale) > 0.001 || Math.abs(linear.opacity - middle.opacity) > 0.001) {
          append(a, middle);
          append(middle, b);
          return;
        }
      }
      budget(result.length + 1);
      result.push(b);
    }
    for (let i = 1; i < times.length; i++) append(result[result.length - 1], combine(times[i]));
    return result;
  }

  /** Use a constant weight to mix two tracks on their shared absolute time axis.
   * @param {TimelineKitTrack} first @param {TimelineKitTrack} second
   * @param {number} weight @returns {LuminaFrame[]} */
  function blend(first, second, weight) {
    finite(weight, 0, 1, "weight");
    const a = track(first), b = track(second);
    return union([a, b]).map(at => mix(read(a, at), read(b, at), weight, at));
  }

  /** Extract an inclusive time window and rebase it to zero. Hold outside the source.
   * @param {TimelineKitTrack} frames @param {number} start @param {number} end
   * @returns {LuminaFrame[]} */
  function slice(frames, start, end) {
    const keys = track(frames);
    if (time(end) <= time(start)) throw new RangeError("timelineKit: end must follow start");
    const inner = keys.filter(k => k.at > start && k.at < end);
    budget(inner.length + 2);
    return [read(keys, start, 0), ...inner.map(k => ({ ...k, at: k.at - start })), read(keys, end, end - start)];
  }

  /** Insert a pause without dropping the original motion after it.
   * @param {TimelineKitTrack} frames @param {number} at @param {number} duration
   * @returns {LuminaFrame[]} */
  function hold(frames, at, duration) {
    const keys = track(frames), end = keys[keys.length - 1].at;
    integer(at, keys[0].at, end, "pause time (ms)");
    integer(duration, 1, 10000, "pause length (ms)");
    time(end + duration);
    const pose = read(keys, at);
    const before = keys.filter(k => k.at < at);
    const after = keys.filter(k => k.at > at);
    budget(before.length + after.length + 2);
    return [...before, pose, { ...pose, at: at + duration }, ...after.map(k => ({ ...k, at: k.at + duration }))];
  }

  /** Connect different endpoint poses with a linear transition lasting gap ms.
   * @param {TimelineKitTrack} first @param {TimelineKitTrack} second
   * @param {number} gap @returns {LuminaFrame[]} */
  function bridge(first, second, gap) {
    const a = track(first), b = track(second);
    budget(a.length + b.length);
    const offset = a[a.length - 1].at + integer(gap, 1, 10000, "gap (ms)") - b[0].at;
    return a.concat(b.map(k => ({ ...k, at: time(k.at + offset) })));
  }

  /** Bake custom progress across a whole track, including all its changes of direction.
   * @param {TimelineKitTrack} frames @param {(progress: number) => number} easing
   * @param {number} [steps] @returns {LuminaFrame[]} */
  function warp(frames, easing, steps) {
    const keys = track(frames), start = keys[0].at, span = keys[keys.length - 1].at - start;
    if (!span) throw new RangeError("timelineKit: easing needs at least two frames");
    if (typeof easing !== "function") throw new TypeError("timelineKit: expected an easing function");
    const n = integer(steps === undefined ? Math.min(12, span) : steps, 1, Math.min(63, span), "steps");
    const result = [];
    for (let i = 0; i <= n; i++) {
      const dt = Math.round(i * span / n);
      const progress = finite(easing(dt / span), 0, 1, "eased progress");
      result.push(read(keys, start + span * progress, start + dt));
    }
    return result;
  }

  /** Resample at explicit absolute timestamps. A single timestamp makes a still.
   * @param {TimelineKitTrack} frames @param {readonly number[]} times
   * @returns {LuminaFrame[]} */
  function sampleAt(frames, times) {
    const keys = track(frames);
    list(times, 64, "sample times");
    const result = [];
    for (let i = 0; i < times.length; i++) {
      const at = time(times[i]);
      if (i && at <= times[i - 1]) throw new RangeError("timelineKit: sample times must increase");
      result.push(read(keys, at));
    }
    return result;
  }

  /** Preserve both endpoints and bound the per-property linear interpolation
   * error at every source frame. Omitted tolerances are exactly zero.
   * @param {TimelineKitTrack} frames @param {LuminaPose} [tolerance]
   * @returns {LuminaFrame[]} */
  function simplify(frames, tolerance = {}) {
    const keys = track(frames);
    fields(tolerance, false);
    const limits = { dx: 0, dy: 0, scale: 0, opacity: 0, angle: 0 };
    for (const p of props) {
      const value = tolerance[p];
      if (value !== undefined) limits[p] = finite(value, 0, Number.MAX_VALUE, "tolerance." + p);
    }
    // Split at the largest relative error. Input size bounds recursion to 64.
    /** @param {number} left @param {number} right */
    function reduce(left, right) {
      const a = keys[left], b = keys[right];
      let split = -1, largest = 0;
      for (let i = left + 1; i < right; i++) {
        const k = keys[i];
        const linear = mix(a, b, (k.at - a.at) / (b.at - a.at), k.at);
        for (const p of props) {
          const delta = Math.abs(k[p] - linear[p]);
          if (delta <= limits[p]) continue;
          const score = limits[p] ? delta / limits[p] : Infinity;
          if (score > largest) { largest = score; split = i; }
        }
      }
      if (split >= 0) {
        reduce(left, split);
        reduce(split, right);
      } else result.push(b);
    }
    const result = [keys[0]];
    if (keys.length > 1) reduce(0, keys.length - 1);
    return result;
  }

  /** Move the rotation and scale pivot relative to the layer center. Subdivide
   * turns to at most 15 degrees per segment to approximate the anchor between keys.
   * @param {TimelineKitTrack} frames @param {number} x @param {number} y
   * @returns {LuminaFrame[]} */
  function pivot(frames, x, y) {
    const keys = track(frames);
    finite(x, -1920, 1920, "pivot x");
    finite(y, -1200, 1200, "pivot y");
    if (x === 0 && y === 0) return keys;
    /** @param {LuminaFrame} key */
    function compensate(key) {
      const degrees = key.angle % 360;
      const radians = degrees * Math.PI / 180;
      const c = degrees % 90 ? Math.cos(radians) : Math.round(Math.cos(radians));
      const s = degrees % 90 ? Math.sin(radians) : Math.round(Math.sin(radians));
      return frame(key.at, {
        ...key,
        dx: key.dx + (x - key.scale * (x * c - y * s)),
        dy: key.dy + (y - key.scale * (x * s + y * c))
      });
    }
    const result = [compensate(keys[0])];
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i], duration = b.at - a.at;
      const delta = Math.abs(b.angle - a.angle);
      if (delta > 15 * duration) throw new RangeError("timelineKit: too little time for pivot samples");
      const step = delta > 15 ? Math.floor(15 * duration / delta) : duration;
      const segments = Math.ceil(duration / step);
      budget(result.length + segments);
      for (let j = 1; j <= segments; j++) {
        const elapsed = Math.round(j * duration / segments);
        result.push(compensate(mix(a, b, elapsed / duration, a.at + elapsed)));
      }
    }
    return result;
  }

  /** Make independent tracks in layer order. Symmetric orders start tied pairs together.
   * @param {TimelineKitTrack} frames @param {number} count @param {number} gap
   * @param {TimelineKitOrder} [order] @returns {LuminaFrame[][]} */
  function cascade(frames, count, gap, order = "forward") {
    const keys = track(frames);
    integer(count, 1, 192, "layers");
    time(gap);
    if (!["forward", "reverse", "center", "edges"].includes(order))
      throw new TypeError("timelineKit: expected forward, reverse, center or edges");
    integer(keys.length * count, 1, 768, "frames per scene");
    return Array.from({ length: count }, (_, i) => {
      const edge = Math.min(i, count - 1 - i);
      const rank = order === "edges" ? edge : order === "center" ? Math.floor((count - 1) / 2) - edge
        : order === "reverse" ? count - 1 - i : i;
      return keys.map(key => ({ ...key, at: time(key.at + rank * gap) }));
    });
  }

  /** Overlay one track on each flattened native layer. Pass ctx.motion.reduced
   * to keep just the final pose at time zero. Requires the ui.scene permission.
   * @param {LuminaLayers} layers @param {readonly TimelineKitTrack[]} tracks
   * @param {boolean} [reduced] @returns {LuminaLayer[]} */
  function apply(layers, tracks, reduced = false) {
    if (typeof scene === "undefined" || !scene) {
      throw Object.assign(new Error("timelineKit: ui.scene permission required"), { code: "permission_denied" });
    }
    if (typeof reduced !== "boolean") throw new TypeError("timelineKit: reduced must be a boolean");
    list(tracks, 192, "layer tracks");
    const flat = scene.group(0, 0, layers);
    if (flat.length !== tracks.length) throw new RangeError("timelineKit: provide one track per layer");
    let total = 0;
    return flat.map((layer, i) => {
      const keys = layer.frames.length ? overlay([layer.frames, tracks[i]]) : track(tracks[i]);
      if (!["box", "path", "image"].includes(layer.kind) && keys.some(k => k.angle !== 0))
        throw new RangeError("timelineKit: only shapes and images can rotate");
      const frames = reduced ? [{ ...keys[keys.length - 1], at: 0 }] : keys;
      total += frames.length;
      integer(total, 1, 768, "frames per scene");
      return { ...layer, frames };
    });
  }

  return Object.freeze({ lane, overlay, blend, slice, hold, bridge, warp, sampleAt, simplify, pivot, cascade, apply });
})();
lumina.define("kit.timeline", () => timelineKit);

/*!
MIT License

Copyright (c) 2026 JaredChou

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
