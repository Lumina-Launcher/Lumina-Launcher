/** @param {LuminaContext} ctx */
function main(ctx) {
  const { event, state } = ctx;
  const paper = lumina.use("paper");
  const id = event.type === "action" ? event.id : "";
  const modes = [
    { id: "fan", label: ctx.t({ en: "Fan", "zh-CN": "展扇", "zh-TW": "展扇" }), color: "#FFC06C" },
    { id: "wave", label: ctx.t({ en: "Wave", "zh-CN": "逐浪", "zh-TW": "逐浪" }), color: "#7DDCDA" },
    { id: "bloom", label: ctx.t({ en: "Bloom", "zh-CN": "绽放", "zh-TW": "綻放" }), color: "#FFAFAC" }
  ];
  const words = {
    "zh-CN": {
      reduce: "减少动效", resume: "恢复动效", system: "系统已减少动效", still: "静态预览",
      motion: "动效", reset: "默认值", duration: "单片时长", gap: "起始间隔",
      replay: "重新播放", stopped: "动效已关闭", total: "总时长"
    },
    "zh-TW": {
      reduce: "減少動效", resume: "恢復動效", system: "系統已減少動效", still: "靜態預覽",
      motion: "動效", reset: "預設值", duration: "單片時長", gap: "起始間隔",
      replay: "重新播放", stopped: "動效已關閉", total: "總時長"
    },
    en: {
      reduce: "Reduce motion", resume: "Resume motion", system: "System motion off", still: "Still preview",
      motion: "Motion", reset: "Defaults", duration: "Strip duration", gap: "Start interval",
      replay: "Replay", stopped: "Playback off", total: "Total duration"
    }
  }[ctx.locale];
  const palette = ["#3895AA", "#4BC5C6", "#A0DFC8", "#F6EDBC", "#FFD28C", "#FFA665", "#F78262", "#E46077", "#B74E7A"];

  // Only explicit edits start a new take. Window and theme changes keep the same play key.
  const select = modes.find(mode => mode.id === id);
  const previous = paper.plan(state);
  if (select) state.preset = select.id;
  if (id === "duration.up") state.duration = previous.duration + 50;
  if (id === "duration.down") state.duration = previous.duration - 50;
  if (id === "gap.up") state.gap = previous.gap + 10;
  if (id === "gap.down") state.gap = previous.gap - 10;
  if (typeof event.value === "number") {
    if (id === "duration") state.duration = 250 + 50 * Math.round(event.value * 27);
    if (id === "gap") state.gap = 10 * Math.round(event.value * 16);
  }
  if (id === "reset") {
    state.duration = 800;
    state.gap = 60;
  }
  if (id === "reduce" && !ctx.motion.reduced) state.reduced = !state.reduced;
  const settings = paper.plan({ ...state, count: palette.length });
  const { duration, gap, reduced, total } = settings;
  state.duration = duration;
  state.gap = gap;
  const edited = duration !== previous.duration || gap !== previous.gap;
  if (!reduced && (select || edited || id === "replay" || id === "reduce")) state.take = (state.take ?? 0) + 1;
  const selected = modes.find(m => m.id === settings.preset) ?? modes[0];

  const compact = ctx.window.width < ctx.window.height * 1.08;
  const width = compact ? 380 : 900, height = compact ? 712 : 486;
  const margin = compact ? 20 : 26;
  const top = compact ? 66 : 80;
  const stageWidth = compact ? 340 : 500;
  const stageHeight = 380 * stageWidth / 500;
  const panelWidth = compact ? 340 : 328;
  const panelY = compact ? 340 : top;
  const panelHeight = height - panelY - margin;
  const dark = ctx.theme !== "light";
  const page = ctx.theme === "oled" ? "#000000" : dark ? "#101B28" : "#F4F5F1";
  const panel = dark ? "#192A39" : "#FFFFFF";
  const ink = dark ? "#EAF4F2" : "#163039";
  const muted = dark ? "#B5CCC9" : "#49656A";
  const soft = dark ? "#223D49" : "#E9F2F1";
  const accent = dark ? "#91E3D7" : "#106860";
  const contrast = dark ? "#123331" : "#FFFFFF";

  function heading() {
    const toggle = ctx.motion.reduced ? words.system : reduced ? words.resume : words.reduce;
    const w = compact ? 150 : 168;
    return scene.group(margin, (top - 36) / 2, [
      [16, 28, 21].map((h, i) => scene.box(11 * i, 32 - h, 8, h,
        { fill: ["#299791", "#F4AD4E", "#DE635E"][i], radius: 4 })),
      scene.text(ctx.extension.name, 42, 0, width - 2 * margin - w - 48, 36,
        { size: compact ? 19 : 25, color: ink, weight: 700 }),
      scene.button("reduce", toggle, width - 2 * margin - w, 0, w, 36, {
        enabled: !ctx.motion.reduced, radius: 18, size: compact ? 13 : 14,
        fill: reduced ? soft : panel, color: reduced ? accent : muted
      })
    ]);
  }

  function controls() {
    const w = panelWidth, pad = 20, inner = w - pad * 2;
    const tabWidth = (inner - 12) / 3;
    /** @param {string} key @param {string} title @param {number} y @param {number} value
     * @param {number} min @param {number} max @param {number} step */
    function adjust(key, title, y, value, min, max, step) {
      const down = value > min, up = value < max;
      return scene.group(pad, y, [
        scene.text(title, 0, 0, inner - 100, 22, { color: muted, size: 14, weight: 600 }),
        scene.text(value + " ms", inner - 100, 0, 100, 22, { color: ink, size: 16, weight: 650, align: "right" }),
        scene.box(0, 28, inner, 40, { fill: soft, radius: 12 }),
        scene.button(key + ".down", "−", 0, 28, 54, 40, {
          fill: soft, color: down ? accent : muted, size: 23, enabled: down, radius: 12
        }),
        scene.slider(key, title, (value - min) / (max - min), 54, 28, inner - 108, 40, {
          steps: (max - min) / step, stroke: dark ? "#496B76" : "#B6D4D1", color: accent
        }),
        scene.button(key + ".up", "+", inner - 54, 28, 54, 40, {
          fill: soft, color: up ? accent : muted, size: 22, enabled: up, radius: 12
        })
      ]);
    }
    return scene.group(width - margin - w, panelY, [
      scene.box(0, 0, w, panelHeight, { fill: panel, radius: 20 }),
      scene.text(words.motion, pad, 13, inner - 100, 32, { color: ink, size: 18, weight: 700 }),
      scene.button("reset", words.reset, w - pad - 88, 13, 88, 32, { fill: panel, color: accent, size: 14 }),
      modes.map((mode, i) => scene.button(mode.id, mode.label, pad + i * (tabWidth + 6), compact ? 50 : 56,
        tabWidth, 40, { fill: mode === selected ? mode.color : soft, color: mode === selected ? "#172C32" : ink, size: 15 })),
      adjust("duration", words.duration, compact ? 104 : 114, duration, 250, 1600, 50),
      adjust("gap", words.gap, compact ? 184 : 202, gap, 0, 160, 10),
      scene.button("replay", reduced ? words.stopped : words.replay, pad, panelHeight - 68, inner, 48, {
        fill: reduced ? soft : accent, color: reduced ? muted : contrast, radius: 13, enabled: !reduced, size: 16
      })
    ]);
  }

  function stage() {
    const w = stageWidth, h = stageHeight, k = w / 500;
    const color = selected.color;
    const art = paperArt(selected.id, palette, k);
    const strips = lumina.call("paper.play", art.groups, { ...settings, origin: art.origin });
    const lineY = h - (compact ? 25 : 32);
    const left = compact ? 116 : 134, right = w - (compact ? 78 : 94);
    const track = right - left;
    return scene.group(margin, top, [
      scene.box(0, 0, w, h, { fill: "#102537", stroke: "#294559", border: 1, radius: 20 }),
      Array.from({ length: 11 }, (_, i) => scene.box((50 + i * 40) * k, 56 * k, 1, 264 * k, { fill: "#B3E2FF0B" })),
      Array.from({ length: 7 }, (_, i) => scene.box(20 * k, (68 + i * 40) * k, 460 * k, 1, { fill: "#B3E2FF0B" })),
      scene.text("0" + (modes.indexOf(selected) + 1), 18, 12, 26, 24, { color, size: 14, weight: 700 }),
      scene.box(46, 24, 21, 1, { fill: "#ABC1D9" }),
      scene.text(selected.label, 77, 12, 100, 24, { color: "#FCFCF9", size: 16, weight: 600 }),
      palette.map((fill, i) => scene.box(w - 115 + i * 11, 19, 7, 11, { fill, radius: 2 })),
      art.guide, strips, art.pin,
      scene.text(reduced ? words.still : words.total, 18, lineY - 12, left - 20, 24, { color: "#C7DBE7", size: 13 }),
      !reduced && [
        scene.box(left, lineY - 1, track, 2, { fill: "#587083" }),
        scene.circle(right, lineY, 4, {
          fill: color, frames: [scene.frame(0, { dx: -track }), scene.frame(total)]
        }),
        scene.text((total / 1000).toFixed(2) + " s", right + 8, lineY - 12, w - right - 24, 24,
          { color, size: 14, weight: 600, align: "right" })
      ]
    ]);
  }

  return ui.scene([heading(), stage(), controls()], {
    width, height, background: page, play: "paper." + (state.take ?? 0)
  });
}

/** Construct each paper strip from a small group of native shapes at its final pose.
 * @param {string} preset @param {string[]} palette @param {number} k */
function paperArt(preset, palette, k) {
  const isWave = preset === "wave", isFan = preset === "fan";
  const origin = { x: 250 * k, y: (isFan ? 287 : isWave ? 293 : 188) * k };
  const heights = [98, 154, 193, 172, 113, 74, 95, 140, 162];
  const groups = palette.map((fill, i) => {
    if (isWave) {
      const x = (50 + i * 50) * k;
      const h = heights[i] * k;
      return [
        scene.box(x - 18 * k, origin.y - h, 36 * k, h, { fill, radius: 18 * k }),
        scene.box(x - k, origin.y - h + 15 * k, 2 * k, h * 0.48, { fill: "#FFFFFF94", radius: k }),
        scene.circle(x, origin.y - 15 * k, 5 * k, { fill: "#10253788" })
      ];
    }
    const angle = isFan ? (i - 4) * 17 * Math.PI / 180 : i * Math.PI * 2 / palette.length;
    /** @param {number} distance @param {number} radius @param {string} color */
    const bead = (distance, radius, color) => scene.circle(
      origin.x + Math.sin(angle) * distance * k, origin.y - Math.cos(angle) * distance * k, radius * k, { fill: color }
    );
    return isFan ? [
      bead(33, 20, fill), bead(60, 25, fill), bead(94, 29, fill), bead(135, 33, fill),
      bead(183, 37, fill), bead(193, 7, "#10253780")
    ] : [
      bead(24, 11, fill), bead(44, 17, fill), bead(68, 23, fill),
      bead(94, 28, fill), bead(102, 6, "#10253780")
    ];
  });
  const guide = isWave
    ? scene.box(25 * k, origin.y + 8 * k, 450 * k, 1, { fill: "#CFECFF40" })
    : !isFan && scene.circle(origin.x, origin.y, 130 * k, {
      fill: "#00000000", border: 1, stroke: "#A4C5D832"
    });
  const pin = !isWave && [
    scene.circle(origin.x, origin.y, 22 * k, { fill: "#B47743" }),
    scene.circle(origin.x, origin.y, 19 * k, { fill: "#FFE6AB" }),
    scene.circle(origin.x, origin.y, 8 * k, { fill: "#25384A" })
  ];
  return { origin, groups, guide, pin };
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
