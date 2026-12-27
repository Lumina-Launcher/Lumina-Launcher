// MIT · Orbit. Pack lib/*.js before this file. The four kits work independently.
/** @param {LuminaContext} ctx */
function main(ctx) {
  const words = {
    "zh-CN": {
      length: "轨迹长度", peak: "峰值速度", inspect: "选择时间点查看画面", frame: "定格",
      edit: "动效编辑", reset: "重置", path: "轨迹", pace: "节奏", tint: "配色", duration: "时长",
      paths: ["椭圆", "圆环", "八字"], curves: ["线性", "缓入缓出", "减速"], colors: ["薄荷", "琥珀", "鸢尾"],
      reduce: "减少动效", on: "已开启", off: "已关闭", system: "系统已开启", replay: "重播", still: "静态预览"
    },
    "zh-TW": {
      length: "軌跡長度", peak: "峰值速度", inspect: "選擇時間點查看畫面", frame: "定格",
      edit: "動效編輯", reset: "重設", path: "軌跡", pace: "節奏", tint: "配色", duration: "時長",
      paths: ["橢圓", "圓環", "八字"], curves: ["線性", "緩入緩出", "減速"], colors: ["薄荷", "琥珀", "鳶尾"],
      reduce: "減少動效", on: "已開啟", off: "已關閉", system: "系統已開啟", replay: "重播", still: "靜態預覽"
    },
    en: {
      length: "Path length", peak: "Peak speed", inspect: "Inspect a frame", frame: "Frame",
      edit: "Motion editor", reset: "Reset", path: "Path", pace: "Timing", tint: "Palette", duration: "Duration",
      paths: ["Ellipse", "Ring", "Figure 8"], curves: ["Linear", "Smooth", "Coast"], colors: ["Mint", "Amber", "Iris"],
      reduce: "Reduce motion", on: "On", off: "Off", system: "System on", replay: "Replay", still: "Still preview"
    }
  }[ctx.locale];

  // Keep only editor settings between events. The host plays one track without JS timers.
  const { state, event } = ctx;
  const id = event.type === "action" ? event.id : "";
  const defaults = { path: 0, pace: 0, tint: 0, duration: 4000, frame: null };
  if (state.duration == null || event.type === "open" || id === "reset") Object.assign(state, defaults);
  const choice = /^(path|pace|tint)\.([0-2])$/.exec(id);
  if (choice) state[choice[1]] = Number(choice[2]);
  if (/^seek\.[0-4]$/.test(id)) state.frame = Number(id.slice(-1));
  if (id === "shorter") state.duration = Math.max(1500, state.duration - 500);
  if (id === "longer") state.duration = Math.min(8000, state.duration + 500);
  if (id === "reduce" && !ctx.motion.reduced) state.quiet = !state.quiet;
  const reduced = ctx.motion.reduced || !!state.quiet;
  if (!reduced && (id === "replay" || id === "reduce")) state.frame = null;
  const still = reduced || state.frame != null;
  const time = (state.frame ?? 4) / 4;
  if (!still && (event.type === "open" || choice || ["shorter", "longer", "reset", "replay", "reduce"].includes(id))) {
    state.take = ((state.take ?? 0) + 1) % 1000000;
  }

  const compact = ctx.window.width < 1.2 * ctx.window.height;
  const width = compact ? 420 : 900;
  const height = compact ? 764 : 520;
  const stage = compact ? 420 : 560;
  const scale = compact ? 0.67 : 1;
  const cx = stage / 2, cy = compact ? 166 : 230;
  const space = "#08111F", panel = "#111E31", ink = "#F1F6FF", muted = "#ABBCD2";
  const field = "#1C2D44", line = "#304158";
  const accents = ["#79E7D1", "#FFC278", "#C9B2FF"];
  const accent = accents[state.tint];
  const active = { fill: accent, color: colorKit.foreground(accent, [space, ink]) };
  const label = { color: muted, size: 14, weight: 500 };
  const key = { fill: field, color: ink, size: 15, radius: 10, weight: 600 };
  const { duration } = state;

  // All paths are centered on (0, 0). The same function drives the dots, the comet and the readout.
  const ellipse = curveKit.orbit({ x: 0, y: 0 }, 222, 106, 360, -17);
  const ring = curveKit.orbit({ x: 0, y: 0 }, 136, 136, 360, -45);
  const loopX = curveKit.wave(1, 45), loopY = curveKit.wave(2, -90);
  const tilt = -Math.PI / 9;
  /** @param {number} t */
  function path(t) {
    if (state.path === 2) return { dx: 201 * scale * loopX(t), dy: 105 * scale * loopY(t) };
    if (state.path === 1) {
      const { x, y } = ring(t);
      return { dx: x * scale, dy: y * scale };
    }
    const { x, y } = ellipse(t);
    return { dx: scale * (x * Math.cos(tilt) - y * Math.sin(tilt)),
      dy: scale * (x * Math.sin(tilt) + y * Math.cos(tilt)) };
  }
  /** @type {(t: number) => number} */
  const pace = state.pace === 1 ? curveKit.cubicBezier(0.42, 0, 0.58, 1)
    : state.pace === 2 ? curveKit.decay(2.4) : t => t;
  const steps = 56;
  // The head and nine tail dots share the same curve samples.
  const phases = Array.from({ length: steps + 1 }, (_, i) => pace(i / steps));
  /** @param {number} t @param {number} lag */
  function position(t, lag) {
    const phase = phases[Math.round(t * steps)] - lag;
    return path(phase < 0 ? phase + 1 : phase);
  }
  const track = scene.sample(duration, t => position(t, 0), { steps });
  const distances = track.slice(1).map(({ dx, dy }, i) => Math.hypot(dx - track[i].dx, dy - track[i].dy));
  const length = dataKit.stats(distances).total;
  const speeds = distances.map((d, i) => d * 1000 / (track[i + 1].at - track[i].at));
  const peak = dataKit.stats(speeds).max ?? 0;

  /** @param {number} x @param {number} y @param {number} radius @param {string} base */
  function star(x, y, radius, base) {
    const r = radius * scale;
    return [
      ...[2.24, 1.7, 1.35, 1.13].map((n, i) => scene.circle(x, y, r * n, { fill: colorKit.alpha(base, 0.04 + i * 0.022) })),
      scene.circle(x, y, r, { fill: colorKit.mix(base, "#B34437", 0.42) }),
      scene.circle(x - r * 0.1, y - r * 0.13, r * 0.83, { fill: base }),
      scene.circle(x - r * 0.25, y - r * 0.29, r * 0.6, { fill: colorKit.mix(base, "#FFFFFF", 0.45) })
    ];
  }

  function sky() {
    const stars = Array.from({ length: 26 }, (_, i) => {
      const x = (19 + (i * 193) % 520) * stage / 560;
      const y = cy + ((i * 97) % 304 - 152) * scale;
      return scene.circle(x, y, i % 5 ? 1 : 1.65, { fill: i % 3 ? "#647C9C" : "#C4DAF7" });
    });
    const flares = [[-204, -103], [201, 94], [-46, 138]].map(([dx, dy]) =>
      scene.group(cx + dx * scale, cy + dy * scale, [
        scene.box(-0.8, -6, 1.6, 12, { fill: "#BBD7FC", radius: 1 }),
        scene.box(-4, -0.8, 8, 1.6, { fill: "#BBD7FC", radius: 1 })
      ]));
    const rings = [77, 158].map(r => scene.circle(cx, cy, r * scale,
      { fill: "#00000000", border: 1, stroke: "#192A40" }));
    const guide = Array.from({ length: 64 }, (_, i) => {
      const { dx, dy } = path(i / 64);
      return scene.circle(cx + dx, cy + dy, i % 8 ? 1.65 : 2.75, { fill: colorKit.alpha(accent, i % 8 ? 0.53 : 0.87) });
    });
    const suns = state.path === 2
      ? [star(cx - 115 * scale, cy, 23, "#FFB873"), star(cx + 115 * scale, cy, 18, "#8EDBFF")]
      : star(cx, cy, 36, "#FFB873");
    return [rings, stars, flares, suns, guide];
  }

  // A fixed phase gap keeps the luminous tail visible when inspecting a still pose.
  function comet() {
    const colors = colorKit.scale([accent, colorKit.mix(space, accent, 0.28)], 9);
    const tail = colors.map((fill, i) => {
      /** @param {number} t */
      const follow = t => position(t, (i + 1) * 0.009);
      const { dx, dy } = still ? follow(time) : { dx: 0, dy: 0 };
      const frames = still ? [] : scene.sample(duration, follow, { steps });
      return scene.circle(cx + dx, cy + dy, scale * (7 - i * 0.68), { fill, frames });
    }).reverse();
    const { dx, dy } = still ? track[time * steps] : { dx: 0, dy: 0 };
    const frames = still ? [] : track;
    return [tail,
      scene.circle(cx + dx, cy + dy, 23 * scale, { fill: colorKit.alpha(accent, 0.15), frames }),
      scene.circle(cx + dx, cy + dy, 12 * scale, { fill: accent, frames }),
      scene.circle(cx + dx, cy + dy, 7 * scale, { fill: "#FFFFFF", frames })
    ];
  }

  function header() {
    const data = [[words.length, Math.round(length) + " px"], [words.peak, Math.round(peak) + " px/s"]];
    return [
      scene.circle(35, 33, 13, { fill: space, border: 2, stroke: accent }),
      scene.circle(35, 33, 4, { fill: accent }),
      scene.circle(45, 24, 4, { fill: ink }),
      scene.text(ctx.extension.name, 60, 12, 120, 42, { color: ink, size: 25, weight: 700 }),
      data.map(([title, value], i) => {
        const x = stage - 248 + i * 114;
        return [
          scene.text(title, x, 10, 110, 20, { ...label, align: "right", size: 13 }),
          scene.text(value, x, 30, 110, 26, { color: ink, size: 16, weight: 600, align: "right" })
        ];
      })
    ];
  }

  function timeline() {
    const y = compact ? 278 : 417;
    const row = layoutKit.grid(layoutKit.rect(20, y + 41, stage - 40, 38), 5, 1, 7);
    const x = row[0].x + row[0].width / 2;
    const span = row[4].x - row[0].x;
    const frames = still ? [] : scene.tween({ dx: 0 }, { dx: span }, { duration, easing: "linear" });
    return [
      scene.text(words.inspect, 20, y, 236, 22, label),
      still && scene.text(words.frame + "  " + time * 100 + "%", stage - 140, y, 120, 22,
        { color: accent, size: 14, weight: 600, align: "right" }),
      scene.box(x, y + 29, span, 2, { fill: line }),
      scene.circle(x + (still ? span * time : 0), y + 30, 4, { fill: accent, frames }),
      row.map((rect, i) => scene.button("seek." + i, (duration * i / 4000) + " s",
        ...layoutKit.args(rect), { ...key, size: 14, ...(still && time === i / 4 ? active : {}) }))
    ];
  }

  function editor() {
    const w = compact ? width : width - stage;
    const pad = compact ? 20 : 24;
    const inside = w - 2 * pad;
    const top = compact ? 374 : 0;
    const h = height - top;
    /** @param {string} name @param {string} title @param {string[]} choices @param {number} i */
    function picker(name, title, choices, i) {
      const y = compact ? 63 + i * 52 : 67 + i * 78;
      const row = compact ? layoutKit.rect(pad + 80, y, inside - 80, 40) : layoutKit.rect(pad, y + 26, inside, 40);
      const slots = layoutKit.grid(row, 3, 1, 6);
      return [
        scene.text(title, pad, y, compact ? 76 : inside, compact ? 40 : 22, label),
        choices.map((text, j) => {
          const selected = state[name] === j;
          const style = name === "tint" ? { color: accents[j] } : {};
          return scene.button(name + "." + j, text, ...layoutKit.args(slots[j]),
            { ...key, ...style, ...(selected ? active : {}) });
        })
      ];
    }
    const y = compact ? 216 : 310;
    const right = w - pad;
    const change = layoutKit.columns(layoutKit.rect(right - 174, y, 174, 40), [1, 2, 1], 7);
    return scene.group(compact ? 0 : stage, top, [
      scene.box(0, 0, w, h, { fill: panel }),
      scene.text(words.edit, pad, compact ? 10 : 16, inside - 82, 42, { color: ink, size: 21, weight: 700 }),
      scene.button("reset", words.reset, right - 76, compact ? 12 : 18, 76, 38, { ...key, color: muted, size: 14 }),
      picker("path", words.path, words.paths, 0),
      picker("pace", words.pace, words.curves, 1),
      picker("tint", words.tint, words.colors, 2),
      scene.text(words.duration, pad, y, inside - 182, 40, label),
      scene.button("shorter", "−", ...layoutKit.args(change[0]), { ...key, size: 20, enabled: duration > 1500 }),
      scene.text((duration / 1000).toFixed(1) + " s", ...layoutKit.args(change[1]),
        { color: ink, size: 17, align: "center", weight: 600 }),
      scene.button("longer", "+", ...layoutKit.args(change[2]), { ...key, size: 20, enabled: duration < 8000 }),
      scene.text(words.reduce, pad, y + 55, inside - 120, 40, label),
      scene.button("reduce", ctx.motion.reduced ? words.system : reduced ? words.on : words.off,
        right - 112, y + 55, 112, 40, { ...key, ...(reduced ? active : {}), enabled: !ctx.motion.reduced }),
      !compact && scene.box(pad, h - 88, inside, 1, { fill: line }),
      scene.button("replay", reduced ? words.still : words.replay, pad, h - (compact ? 63 : 72), inside, 48,
        { ...key, ...(reduced ? {} : active), size: 17, weight: 700, enabled: !reduced })
    ]);
  }

  return ui.scene([sky(), comet(), header(), timeline(), editor()], {
    width, height, background: space, play: still ? "still" : "take." + (state.take ?? 0)
  });
}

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
