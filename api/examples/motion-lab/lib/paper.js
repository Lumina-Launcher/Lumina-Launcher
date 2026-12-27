// Copy this file into another project's lib/ folder. Requires only ui.scene.
// MIT · Copyright (c) 2026 JaredChou · see the license supplied with the examples.
lumina.define("paper", ctx => {
  "use strict";
  /** @typedef {{x:number, y:number}} Point */
  /** @typedef {{preset?:string, duration?:number, gap?:number, count?:number, reduced?:boolean, origin?:Point}} Options */
  /** @typedef {{x:number, y:number, height:number}} Offset */

  /** @param {number|undefined} value @param {number} initial @param {number} min @param {number} max */
  function bounded(value, initial, min, max) {
    return typeof value === "number" && Number.isFinite(value)
      ? Math.max(min, Math.min(max, Math.round(value))) : initial;
  }

  /** @param {number} t */
  const unfold = t => 1 + 2.3 * (t - 1) ** 3 + 1.3 * (t - 1) ** 2;

  // Each curve returns a displacement and uniform scale relative to the final layer.
  /** @type {Record<string, (t:number, point:Offset) => LuminaPose>} */
  const poses = {
    fan(t, p) {
      const open = unfold(t);
      return {
        dx: p.x * (open - 1), dy: -p.y * 0.7 * (1 - t) ** 3,
        scale: 0.28 + 0.72 * open, opacity: Math.min(1, t * 4)
      };
    },
    wave(t, p) {
      const scale = 0.2 + 0.8 * unfold(t);
      const swell = Math.sin(2 * Math.PI * t) * p.height * 0.12 * (1 - t);
      return {
        dx: p.x * (scale - 1), dy: p.y * (scale - 1) - swell,
        scale, opacity: Math.min(1, t * 4)
      };
    },
    bloom(t, p) {
      const petal = 0.12 + 0.88 * unfold(t);
      const arc = -1.65 * (1 - t) ** 2;
      const x = petal * Math.cos(arc), y = petal * Math.sin(arc);
      return {
        dx: p.x * (x - 1) - p.y * y, dy: p.x * y + p.y * (x - 1),
        scale: petal, opacity: Math.min(1, t * 4)
      };
    }
  };

  /** @param {Options} [options] */
  function plan(options = {}) {
    const preset = options.preset && Object.hasOwn(poses, options.preset) ? options.preset : "fan";
    const duration = bounded(options.duration, 800, 250, 1600);
    const gap = bounded(options.gap, 60, 0, 160);
    const count = bounded(options.count, 1, 1, 32);
    const reduced = !!(ctx.motion.reduced || options.reduced);
    return { preset, duration, gap, count, reduced, total: reduced ? 0 : duration + gap * (count - 1) };
  }

  /** @param {LuminaLayer[]} layers */
  function bounds(layers) {
    const left = Math.min(...layers.map(p => p.x));
    const top = Math.min(...layers.map(p => p.y));
    const right = Math.max(...layers.map(p => p.x + p.width));
    const bottom = Math.max(...layers.map(p => p.y + p.height));
    return { x: (left + right) / 2, y: (top + bottom) / 2, bottom, height: bottom - top };
  }

  /** Each group moves together. Pass its final layer or an array of final layers.
   * @param {LuminaLayers[]} groups
   * @param {Options} [options]
   * @returns {LuminaLayer[]}
   */
  function play(groups, options = {}) {
    if (!Array.isArray(groups) || groups.length < 1 || groups.length > 32) {
      throw new RangeError("paper.play expects 1 to 32 groups");
    }
    const { duration, preset, gap, reduced } = plan({ ...options, count: groups.length });
    let count = 0;
    const items = Array.from(groups, group => {
      const layers = scene.animate(group, []);
      count += layers.length;
      if (!layers.length || count > 96) throw new RangeError("paper.play needs nonempty groups and at most 96 layers");
      return layers;
    });
    const all = items.flat();
    if (reduced) return all;

    const origin = options.origin ?? bounds(all);
    if (!Number.isFinite(origin.x) || !Number.isFinite(origin.y)) throw new RangeError("paper.play origin");
    // Sample only once per action. Leave at least 282 frame slots for the rest of the scene.
    const steps = Math.min(12, Math.floor(486 / count) - 1);
    return items.flatMap((group, i) => {
      const box = bounds(group);
      const anchor = preset === "wave" ? { x: box.x, y: box.bottom } : origin;
      return group.map(layer => {
        const point = {
          x: layer.x + layer.width / 2 - anchor.x, y: layer.y + layer.height / 2 - anchor.y,
          height: box.height
        };
        const frames = scene.sample(duration, t => {
          if (t === 1) return {};
          const pose = poses[preset](t, point);
          return {
            dx: Math.round((pose.dx ?? 0) * 100) / 100, dy: Math.round((pose.dy ?? 0) * 100) / 100,
            scale: Math.round((pose.scale ?? 1) * 1000) / 1000, opacity: pose.opacity ?? 1
          };
        }, { steps, delay: i * gap });
        return { ...layer, frames };
      });
    });
  }

  return Object.freeze({ plan, play });
});

lumina.register("paper.play", (groups, options) => lumina.use("paper").play(groups, options));
