// MIT · Standalone sRGB helpers for Lumina themes and scenes.
// Hex strings use #RRGGBB or #RRGGBBAA. Alpha is opacity, from 0 to 1.
const colorKit = (() => {
  "use strict";

  /** @param {string} detail @returns {never} */
  function invalid(detail) {
    throw Object.assign(new RangeError("colorKit: " + detail), { code: "invalid_argument" });
  }
  /** @param {number} n @param {number} [max] */
  function channel(n, max = 1) {
    if (!Number.isFinite(n) || n < 0 || n > max) invalid("expected a number in 0–" + max);
    return n;
  }
  /** @param {number} h */
  function hue(h) {
    if (!Number.isFinite(h)) invalid("expected a finite angle");
    const degrees = h % 360;
    return degrees < 0 ? degrees + 360 : degrees;
  }
  /** @param {number} n */
  function byte(n) {
    return Math.round(n).toString(16).padStart(2, "0").toUpperCase();
  }
  /** @param {number} r @param {number} g @param {number} b @param {number} a */
  function encode(r, g, b, a) {
    const opacity = byte(255 * a);
    return "#" + byte(r) + byte(g) + byte(b) + (opacity === "FF" ? "" : opacity);
  }

  // Computed channels can land a few ulps below a half byte. Allow for progress
  // multiplied by up to 64 stops and 255 channel levels. Direct RGB inputs are unadjusted.
  /** @param {number} n */
  function rounded(n) {
    return Math.round(n + Number.EPSILON * 64 * 255);
  }

  /** Round sRGB channels to bytes. Fully opaque colors use six digits.
   * @param {number} r Red, 0–255
   * @param {number} g Green, 0–255
   * @param {number} b Blue, 0–255
   * @param {number} [a=1] Opacity, 0–1
   */
  function rgb(r, g, b, a = 1) {
    return encode(channel(r, 255), channel(g, 255), channel(b, 255), channel(a));
  }

  /** Decode sRGB bytes and a normalized opacity.
   * @param {string} hex
   */
  function toRgb(hex) {
    if (typeof hex !== "string" || !/^#[a-fA-F0-9]{6}(?:[a-fA-F0-9]{2})?$/.test(hex)) {
      invalid("expected #RRGGBB or #RRGGBBAA");
    }
    const n = parseInt(hex.slice(1, 7), 16);
    return { r: n >> 16, g: (n >> 8) & 255, b: n & 255, a: hex.length === 9 ? parseInt(hex.slice(7), 16) / 255 : 1 };
  }

  /** Convert HSL to sRGB. Hue wraps around the color wheel.
   * @param {number} h Hue in degrees
   * @param {number} s Saturation, 0–1
   * @param {number} l Lightness, 0–1
   * @param {number} [a=1] Opacity, 0–1
   */
  function hsl(h, s, l, a = 1) {
    const sector = hue(h) / 30;
    const amplitude = channel(s) * Math.min(channel(l), 1 - l);
    /** @param {number} offset */
    function component(offset) {
      const k = (offset + sector) % 12;
      return rounded(255 * (l - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    }
    return encode(component(0), component(8), component(4), channel(a));
  }

  /** Return hue in degrees and saturation, lightness and opacity in 0–1.
   * @param {string} hex
   */
  function toHsl(hex) {
    const { r, g, b, a } = toRgb(hex);
    const high = Math.max(r, g, b);
    const low = Math.min(r, g, b);
    const delta = high - low;
    const l = (high + low) / 510;
    if (!delta) return { h: 0, s: 0, l, a };
    const sector = high === r ? (g - b) / delta : high === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
    return { h: hue(sector * 60), s: delta / (255 - Math.abs(high + low - 255)), l, a };
  }

  /** Replace the opacity, preserving RGB even for a fully transparent color.
   * @param {string} hex
   * @param {number} a Opacity, 0–1
   */
  function alpha(hex, a) {
    const { r, g, b } = toRgb(hex);
    return encode(r, g, b, channel(a));
  }

  /** Rotate hue without changing HSL saturation, lightness or opacity.
   * @param {string} hex
   * @param {number} degrees
   */
  function rotate(hex, degrees) {
    const { h, s, l, a } = toHsl(hex);
    return hsl(h + hue(degrees), s, l, a);
  }

  /** @param {ReturnType<typeof toRgb>} color */
  function format({ r, g, b, a }) {
    return encode(r, g, b, a);
  }

  // A transparent stop cannot tint a visible one. Preserve hidden RGB at both ends.
  /** @param {ReturnType<typeof toRgb>} left @param {ReturnType<typeof toRgb>} right
   * @param {number} wl @param {number} wr @param {number} fallback
   */
  function blend(left, right, wl, wr, fallback) {
    const total = wl + wr;
    /** @param {number} x @param {number} y */
    function combine(x, y) {
      return rounded(total ? (x * wl + y * wr) / total : x + (y - x) * fallback);
    }
    return { r: combine(left.r, right.r), g: combine(left.g, right.g), b: combine(left.b, right.b),
      a: rounded(total * 255) / 255 };
  }
  /** @param {ReturnType<typeof toRgb>} from @param {ReturnType<typeof toRgb>} to @param {number} t */
  function interpolate(from, to, t) {
    return format(blend(from, to, from.a * (1 - t), to.a * t, t));
  }
  /** @param {ReturnType<typeof toRgb>} front @param {ReturnType<typeof toRgb>} back */
  function composite(front, back) {
    return blend(front, back, front.a, back.a * (1 - front.a), 1);
  }

  /** Mix two colors using premultiplied sRGB.
   * @param {string} from
   * @param {string} to
   * @param {number} [t=0.5] Progress, 0–1
   */
  function mix(from, to, t = 0.5) {
    return interpolate(toRgb(from), toRgb(to), channel(t));
  }

  /** Composite foreground over background. Both can be translucent.
   * @param {string} foreground
   * @param {string} background
   */
  function over(foreground, background) {
    return format(composite(toRgb(foreground), toRgb(background)));
  }

  /** @param {readonly string[]} values @param {number} min */
  function palette(values, min) {
    if (!Array.isArray(values) || values.length < min || values.length > 64) invalid("expected " + min + "–64 colors");
    return Array.from(values, toRgb);
  }
  /** @param {ReturnType<typeof toRgb>[]} stops @param {number} t */
  function sample(stops, t) {
    const position = t * (stops.length - 1);
    // Sampling i / (n - 1) must retain an exact transparent stop's hidden RGB.
    const nearest = Math.round(position);
    if (Math.abs(position - nearest) <= Number.EPSILON * stops.length) return format(stops[nearest]);
    const i = Math.floor(position);
    return interpolate(stops[i], stops[i + 1], position - i);
  }

  /** Sample a gradient with evenly spaced stops.
   * @param {readonly string[]} stops 2–64 colors
   * @param {number} t Progress, 0–1
   */
  function gradient(stops, t) {
    return sample(palette(stops, 2), channel(t));
  }

  /** Sample evenly spaced colors, including both endpoints.
   * @param {readonly string[]} stops 2–64 colors
   * @param {number} count Integer from 2 to 256
   */
  function scale(stops, count) {
    if (!Number.isInteger(count) || count < 2 || count > 256) invalid("expected 2–256 steps");
    const colors = palette(stops, 2);
    return Array.from({ length: count }, (_, i) => sample(colors, i / (count - 1)));
  }

  /** @param {number} n */
  function linear(n) {
    const x = n / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  }

  /** @param {ReturnType<typeof toRgb>} color */
  function relative({ r, g, b, a }) {
    if (a !== 1) invalid("expected an opaque color");
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  }

  /** Compute relative luminance for one opaque sRGB color.
   * @param {string} hex
   */
  function luminance(hex) {
    return relative(toRgb(hex));
  }

  /** @param {string} background */
  function scorer(background) {
    const base = toRgb(background);
    const back = relative(base);
    /** @param {ReturnType<typeof toRgb>} color */
    return function score(color) {
      const front = relative(composite(color, base));
      return (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05);
    };
  }

  /** Compare the composited foreground and an opaque, uniform background.
   * @param {string} foreground
   * @param {string} background
   */
  function contrast(foreground, background) {
    return scorer(background)(toRgb(foreground));
  }

  /** Pick the first candidate with the highest contrast on an opaque background.
   * @param {string} background
   * @param {readonly string[]} [candidates] 1–64 colors, defaults to black and white
   */
  function foreground(background, candidates = ["#000000", "#FFFFFF"]) {
    const score = scorer(background);
    let best = "";
    let highest = 0;
    for (const color of palette(candidates, 1)) {
      const ratio = score(color);
      if (ratio > highest) {
        highest = ratio;
        best = format(color);
      }
    }
    return best;
  }

  return Object.freeze({ rgb, toRgb, hsl, toHsl, alpha, rotate, mix, over, gradient, scale, luminance, contrast, foreground });
})();

lumina.define("kit.color", () => colorKit);
