// MIT · Standalone motion helpers for the Lumina SDK. No timers or network.
// Curves and paths return functions of progress t in [0,1]. Create each once per track.
/** @typedef {{x:number, y:number}} CurveKitPoint */
/** @typedef {(progress:number) => number} CurveKitEase */
/** @typedef {(progress:number) => CurveKitPoint} CurveKitPath */
const curveKit = (() => {
  "use strict";
  const tau = Math.PI * 2;
  /** @param {number} value */
  function number(value, low = -1e6, high = 1e6) {
    if (!Number.isFinite(value) || value < low || value > high) throw new RangeError("curveKit: invalid number");
    return value;
  }
  /** @type {CurveKitEase} */
  const unit = value => number(value, 0, 1);
  /** @param {number} value */
  function count(value, max = 256) {
    if (!Number.isInteger(value)) throw new RangeError("curveKit: expected an integer");
    return number(value, 1, max);
  }
  /** @param {CurveKitPoint} p */
  function point(p) {
    if (!p || typeof p !== "object") throw new TypeError("curveKit: expected {x,y}");
    return { x: number(p.x), y: number(p.y) };
  }
  /** @param {number} a @param {number} b @param {number} t */
  const lerp = (a, b, t) => t <= 0.5 ? a + (b - a) * t : b + (a - b) * (1 - t);
  /** @param {CurveKitPoint} a @param {CurveKitPoint} b @param {number} t */
  const between = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
  /** @param {CurveKitEase} fn @returns {CurveKitEase} */
  function check(fn) {
    if (typeof fn !== "function") throw new TypeError("curveKit: expected a curve");
    return t => number(fn(unit(t)));
  }
  /** @param {number} a @param {number} b @param {number} t */
  const bezier = (a, b, t) => t * (3 * (1 - t) * ((1 - t) * a + t * b) + t * t);

  // A rounded product can land on the wrong side of an exact k / n stop.
  /** @param {number} t @param {number} n */
  function interval(t, n) {
    const i = Math.floor(unit(t) * n);
    if (t < i / n) return i - 1;
    return t >= (i + 1) / n ? i + 1 : i;
  }

  /** Interpolate or extrapolate a scalar. Overshoot is allowed.
   * @param {number} from @param {number} to @param {number} t */
  function mix(from, to, t) {
    return lerp(number(from), number(to), number(t, -100, 100));
  }
  /** Interpolate evenly spaced numeric stops. The input is copied.
   * @param {readonly number[]} values @returns {CurveKitEase} */
  function stops(values) {
    if (!Array.isArray(values) || values.length < 2 || values.length > 256) throw new RangeError("curveKit: 2–256 stops");
    const copy = Array.from(values, value => number(value));
    const n = copy.length - 1;
    return t => {
      const i = interval(t, n);
      return i === n || t === i / n ? copy[i] : lerp(copy[i], copy[i + 1], t * n - i);
    };
  }
  /** CSS-style cubic-bezier. X control points stay in [0,1]. Y may overshoot.
   * @param {number} x1 @param {number} y1 @param {number} x2 @param {number} y2
   * @returns {CurveKitEase} */
  function cubicBezier(x1, y1, x2, y2) {
    unit(x1); unit(x2); number(y1, -50, 50); number(y2, -50, 50);
    if (x1 === y1 && x2 === y2) return unit;
    return t => {
      unit(t);
      if (t === 0 || t === 1) return t;
      // Near x1=1, x2=0, even tiny control changes can move the flat midpoint.
      // Compare x - 0.5 directly there. Reflect the tail for precision near 1.
      const centered = x1 > 0.75 && x2 < 0.25 && t > 0.25 && t < 0.75;
      const flip = !centered && t > 0.5;
      const a = flip ? 1 - x2 : x1, b = flip ? 1 - x1 : x2;
      const target = centered ? t - 0.5 : flip ? 1 - t : t;
      let lo = 0, hi = 1;
      for (let i = 0; i < 44; i++) {
        const s = (lo + hi) / 2;
        const x = centered
          ? 4 * (s - 0.5) ** 3 + 3 * s * (1 - s) * ((1 - s) * (a - 1) + s * b)
          : bezier(a, b, s);
        if (x === target) { lo = hi = s; break; }
        if (x < target) lo = s;
        else hi = s;
      }
      const s = (lo + hi) / 2;
      return flip ? 1 - bezier(1 - y2, 1 - y1, s) : bezier(y1, y2, s);
    };
  }
  /** Damped oscillation. Use the result inside a pose, as it may pass 1.
   * @returns {CurveKitEase} */
  function spring(cycles = 1.5, damping = 6) {
    number(cycles, 0.1, 16); number(damping, 0, 60);
    const w = tau * cycles;
    /** @type {CurveKitEase} */
    const raw = t => 1 - Math.exp(-damping * t) * (Math.cos(w * t) + damping / w * Math.sin(w * t));
    const tail = 1 - raw(1);
    return t => {
      unit(t);
      if (t === 0 || t === 1) return t;
      return raw(t) + tail * t * t * (3 - 2 * t);
    };
  }
  /** Exponential deceleration, normalized to end exactly at 1.
   * @returns {CurveKitEase} */
  function decay(rate = 5) {
    number(rate, 0, 60);
    if (rate < Number.EPSILON) return unit;
    const denominator = Math.expm1(-rate);
    return t => Math.expm1(-rate * unit(t)) / denominator;
  }
  /** Piecewise parabolic drop and diminishing rebounds.
   * @returns {CurveKitEase} */
  function bounce(rebounds = 3, retention = 0.5) {
    count(rebounds, 12); number(retention, 0.1, 0.95);
    const spans = Array.from({ length: rebounds }, (_, i) => 2 * retention ** (i + 1));
    const duration = spans.reduce((n, step) => n + step, 1);
    return t => {
      let time = unit(t) * duration;
      if (t === 1) return 1;
      if (time <= 1) return time * time;
      time -= 1;
      for (const span of spans) {
        if (time <= span) return 1 - time * (span - time);
        time -= span;
      }
      return 1;
    };
  }
  /** Hold each step for an equal fraction of the track.
   * @param {number} n @param {"start" | "end"} [side] @returns {CurveKitEase} */
  function steps(n, side = "end") {
    count(n);
    if (side !== "start" && side !== "end") throw new RangeError("curveKit: start or end");
    return t => Math.min(n, interval(t, n) + (side === "start" ? 1 : 0)) / n;
  }
  /** @param {CurveKitEase} curve @returns {CurveKitEase} */
  function reverse(curve) {
    const f = check(curve);
    return t => 1 - f(1 - unit(t));
  }
  /** @param {CurveKitEase} curve @returns {CurveKitEase} */
  function mirror(curve) {
    const f = check(curve);
    return t => f(1 - Math.abs(2 * unit(t) - 1));
  }
  /** @param {CurveKitEase} first @param {CurveKitEase} second @returns {CurveKitEase} */
  function chain(first, second, split = 0.5) {
    const a = check(first), b = check(second);
    number(split, 0.001, 0.999);
    return t => unit(t) < split ? split * a(t / split) : split + (1 - split) * b((t - split) / (1 - split));
  }
  /** A full sine wave returns values between -1 and 1. Phase is in degrees.
   * @returns {CurveKitEase} */
  function wave(cycles = 1, phase = 0) {
    number(cycles, -64, 64); number(phase);
    const turn = (phase % 360) / 360;
    return t => Math.sin(tau * ((cycles * unit(t)) % 1 + turn));
  }
  /** @param {CurveKitPoint} center @param {number} rx @param {number} [ry]
   * @returns {CurveKitPath} */
  function orbit(center, rx, ry = rx, degrees = 360, start = 0) {
    const c = point(center);
    number(rx, 0); number(ry, 0); number(degrees, -23040, 23040); number(start);
    return t => {
      const a = tau * ((start % 360) + (degrees * unit(t)) % 360) / 360;
      return { x: c.x + rx * Math.cos(a), y: c.y + ry * Math.sin(a) };
    };
  }
  /** @param {CurveKitPoint} from @param {CurveKitPoint} control @param {CurveKitPoint} to
   * @returns {CurveKitPath} */
  function quadratic(from, control, to) {
    const a = point(from), b = point(control), c = point(to);
    return t => between(between(a, b, unit(t)), between(b, c, t), t);
  }
  /** @param {CurveKitPoint} from @param {CurveKitPoint} c1 @param {CurveKitPoint} c2 @param {CurveKitPoint} to
   * @returns {CurveKitPath} */
  function cubic(from, c1, c2, to) {
    const a = point(from), b = point(c1), c = point(c2), d = point(to);
    return t => {
      const mid = between(b, c, unit(t));
      return between(between(between(a, b, t), mid, t), between(mid, between(c, d, t), t), t);
    };
  }
  /** Follow a path at constant speed. Duplicate points are ignored.
   * @param {readonly CurveKitPoint[]} points @returns {CurveKitPath} */
  function polyline(points) {
    if (!Array.isArray(points) || points.length < 2 || points.length > 256)
      throw new RangeError("curveKit: 2–256 points");
    const pts = Array.from(points, point);
    /** @type {{a: CurveKitPoint, b: CurveKitPoint, start: number, length: number}[]} */
    const parts = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      if (!length) continue;
      parts.push({ a, b, start: total, length });
      total += length;
    }
    return t => {
      const distance = unit(t) * total;
      if (distance === total) return { ...pts[pts.length - 1] };
      let low = 0, high = parts.length - 1;
      while (low < high) {
        const mid = (low + high) >> 1;
        if (parts[mid + 1].start <= distance) low = mid + 1;
        else high = mid;
      }
      const { a, b, start, length } = parts[low];
      return between(a, b, (distance - start) / length);
    };
  }
  /** Convert absolute path coordinates into offsets from the original layer anchor.
   * @param {CurveKitPath} path @param {CurveKitPoint} [anchor]
   * @returns {(t: number) => {dx: number, dy: number}} */
  function offset(path, anchor) {
    if (typeof path !== "function") throw new TypeError("curveKit: expected a path");
    const origin = point(anchor ?? path(0));
    return t => {
      const p = point(path(unit(t)));
      return { dx: p.x - origin.x, dy: p.y - origin.y };
    };
  }
  return Object.freeze({ mix, stops, cubicBezier, spring, decay, bounce, steps, reverse, mirror, chain, wave,
    orbit, quadratic, cubic, polyline, offset });
})();
lumina.define("kit.curve", () => curveKit);
