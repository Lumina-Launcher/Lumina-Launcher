// MIT · Motion Desk. All three previews share the same entrance track.
/** @param {LuminaContext} ctx */
function main(ctx) {
  const labels = {
    "zh-CN": {
      modes: ["实例", "菜单", "通知"], directions: ["上移", "向右", "向左"],
      curves: ["减速", "缓入缓出", "回弹"], timing: "动效参数", direction: "入场方向", easing: "速度曲线",
      duration: "单项时长", gap: "起始间隔", reset: "重置", play: "回放", reduce: "减少动效",
      instances: ["雪杉高地", "赤砂峡谷", "樱川神社"], menu: ["编辑实例", "管理模组", "打开文件夹"],
      notices: ["存档备份完成", "资源包已更新", "模组安装完成"], seek: "查看时间点", copy: "复制代码",
      replace: "将 groups 换成自己的图层组。"
    },
    "zh-TW": {
      modes: ["實例", "選單", "通知"], directions: ["上移", "向右", "向左"],
      curves: ["減速", "緩入緩出", "回彈"], timing: "動態設定", direction: "入場方向", easing: "速度曲線",
      duration: "單項時長", gap: "開始間隔", reset: "重設", play: "重播", reduce: "減少動態效果",
      instances: ["雪杉高地", "赤砂峽谷", "櫻川神社"], menu: ["編輯實例", "管理模組", "開啟資料夾"],
      notices: ["存檔備份完成", "資源包已更新", "模組安裝完成"], seek: "查看時間點", copy: "複製程式碼",
      replace: "將 groups 換成自己的圖層群組。"
    },
    en: {
      modes: ["Instances", "Menu", "Notices"], directions: ["Up", "Right", "Left"],
      curves: ["Ease out", "Smooth", "Spring"], timing: "Motion", direction: "Direction", easing: "Easing",
      duration: "Duration", gap: "Stagger", reset: "Reset", play: "Replay", reduce: "Reduce motion",
      instances: ["Pine Ridge", "Red Mesa", "Sakura Vale"], menu: ["Edit instance", "Manage mods", "Open folder"],
      notices: ["World backed up", "Resource pack updated", "Mods installed"], seek: "Inspect time", copy: "Copy code",
      replace: "Replace groups with your own layers."
    }
  }[ctx.locale];
  const { event, state } = ctx;
  const id = event.type === "action" ? event.id : "";
  if (event.type === "open" || state.mode == null) Object.assign(state, { mode: 0, take: 0, quiet: false });
  if (event.type === "open" || id === "reset" || state.duration == null) {
    Object.assign(state, { direction: state.mode, curve: 0, duration: 560, gap: 100, position: null });
  }
  const edit = /^(mode|direction|curve)\.([0-2])$/.exec(id);
  if (edit) {
    state[edit[1]] = Number(edit[2]);
    if (edit[1] === "mode") state.direction = state.mode;
  }
  if (typeof event.value === "number") {
    if (id === "duration") state.duration = 250 + 10 * Math.round(event.value * 135);
    if (id === "gap") state.gap = 5 * Math.round(event.value * 32);
    if (id === "seek") state.position = event.value;
  }
  if (id === "reduce" && !ctx.motion.reduced) state.quiet = Boolean(event.value);
  if (edit || ["replay", "reset", "duration", "gap", "reduce"].includes(id)) {
    state.position = null;
    state.take = (state.take + 1) % 100000;
  }
  const { mode, direction, curve, position } = state;
  const quiet = ctx.motion.reduced || state.quiet;
  const { duration, gap } = lumina.use("paper").plan(state);
  const total = duration + 2 * gap;
  const current = Math.round((position ?? 1) * total);
  const paused = position !== null || quiet;

  const sources = ["alpine", "mesa", "grove"];
  const versions = ["Fabric 1.21.4", "NeoForge 1.21.1", "Vanilla 1.21.8"];
  const names = [labels.instances, labels.menu, labels.notices][mode];
  const offsets = [[0, 42], [-54, 0], [54, 0]];
  const [dx, dy] = offsets[direction];
  // Remaining distance to the final pose. Spring travels just past zero and comes back.
  /** @type {Array<{fn: (t:number) => number, source:string}>} */
  const curves = [
    { fn: t => (1 - t) ** 3, source: "(1 - t) ** 3" },
    { fn: t => 1 - t * t * (3 - 2 * t), source: "1 - t * t * (3 - 2 * t)" },
    { fn: t => (1 - t) ** 2 * (1 - 3 * t), source: "(1 - t) ** 2 * (1 - 3 * t)" }
  ];
  const track = paused && current === total ? [] : scene.sample(duration, t => {
    const k = curves[curve].fn(t);
    const move = dx ? { dx: dx * k } : { dy: dy * k };
    return { ...move, opacity: Math.min(1, t * 2.5) };
  }, { steps: 12 });

  /** @param {LuminaLayers[]} groups */
  function entrance(groups) {
    return groups.map((group, i) => {
      if (!paused) return scene.delay(scene.animate(group, track), i * gap);
      if (current === total) return group;
      const pose = scene.at(track, Math.max(0, current - gap * i));
      return scene.animate(group, [scene.frame(0, pose)]);
    });
  }

  // The exported main.js needs only ui.scene. Its three groups exercise the actual curve.
  // Generate only from built-in strings and bounded numbers. Never evaluate generated code.
  function code() {
    const move = dx ? "dx: " + dx : "dy: " + dy;
    const tiles = mode === 0;
    const size = tiles ? 134 : 44;
    const group = tiles ? [
      "    return scene.group(28 + 182 * i, 22, [",
      "      scene.group(18, 0, icon(i)),",
      "      scene.text(name, 0, 141, 170, 30, { size: 18, weight: 650, align: 'center' }),",
      "      scene.text(versions[i], 0, 171, 170, 24, { size: 14, color: '#5E687A', align: 'center' })",
      "    ]);"
    ] : [
      "    return scene.group(30, 23 + i * 66, [",
      "      scene.box(0, 0, 340, 60, { fill: '#FFFFFF', radius: 12 }),",
      "      scene.group(12, 8, icon(i)),",
      "      scene.text(name, 72, 0, 252, 60, { weight: 600, size: 17 })",
      "    ]);"
    ];
    return [
      "// Lumina · Motion Desk · MIT · ui.scene",
      "function enter(ctx, groups) {",
      "  if (ctx.motion.reduced) return groups;",
      "  const frames = scene.sample(" + duration + ", t => {",
      "    const k = " + curves[curve].source + ";",
      "    return { " + move + " * k, opacity: Math.min(1, t * 2.5) };",
      "  }, { steps: 12 });",
      "  return scene.stagger(groups.map(g => scene.animate(g, frames)), " + gap + ");",
      "}",
      "",
      "function main(ctx) {",
      "  const names = " + JSON.stringify(names) + ";",
      ...(tiles ? ["  const versions = " + JSON.stringify(versions) + ";"] : []),
      "  const assets = " + JSON.stringify(sources) + ";",
      "  const colors = ['#448D91', '#D77837', '#BD5E8D'];",
      "  function icon(i) {",
      "    const size = " + size + ";",
      "    if (ctx.assets.has(assets[i])) return scene.image(assets[i], 0, 0, size, size);",
      "    const u = size / 8;",
      "    return [",
      "      scene.polygon([[0, 2*u], [4*u, 0], [8*u, 2*u], [8*u, 6*u], [4*u, 8*u], [0, 6*u]], { fill: colors[i] }),",
      "      scene.polygon([[0, 2*u], [4*u, 0], [8*u, 2*u], [4*u, 4*u]], { fill: '#FFFFFF55' }),",
      "      scene.polygon([[4*u, 4*u], [8*u, 2*u], [8*u, 6*u], [4*u, 8*u]], { fill: '#15254345' })",
      "    ];",
      "  }",
      "  // " + labels.replace,
      "  const groups = names.map((name, i) => {",
      ...group,
      "  });",
      "  return ui.scene(enter(ctx, groups), { width: " + (tiles ? 590 : 400) + ", height: 240, background: '#EFF2F6' });",
      "}",
      ""
    ].join("\n");
  }
  if (id === "copy") ctx.clipboard.write(code());

  const dark = ctx.theme !== "light";
  const base = ctx.theme === "oled" ? "#000000" : dark ? "#14171F" : "#F1F3F6";
  const paper = dark ? "#1D202A" : "#FFFFFF";
  const ink = dark ? "#F5F7FA" : "#182132";
  const muted = dark ? "#B1B8C7" : "#5E687A";
  const edge = dark ? "#353B49" : "#D8DFE7";
  const field = dark ? "#282D39" : "#EFF2F6";
  const accent = dark ? "#ADBFFF" : "#3156CD";
  const soft = dark ? "#323D60" : "#E3EAFF";
  const barColors = dark ? ["#7BC3C8", "#FFA867", "#E993C2"] : ["#358189", "#CB672D", "#B65682"];
  const transparent = "#00000000";
  const ratio = ctx.window.width / ctx.window.height;
  const small = ratio < 1.28;
  const width = small ? 440 : 1040;
  const height = Math.min(small ? 856 : 730, Math.max(small ? 746 : 574, Math.round(width / ratio)));
  const stage = small ? width : 710;
  const pad = small ? 20 : 34;
  const split = small ? height - 319 : height;
  const top = small ? 72 : 92;
  const timeline = split - (small ? 149 : 184);
  const space = timeline - top;
  const mid = top + space / 2;
  const center = /** @type {const} */ ("center");
  const right = /** @type {const} */ ("right");

  /** @param {string} category @param {string[]} names @param {number} selected
   * @param {number} x @param {number} y @param {number} w @param {number} h */
  function segments(category, names, selected, x, y, w, h) {
    const span = (w - 8) / names.length;
    return [
      scene.box(x, y, w, h, { fill: dark ? "#282E39" : "#E4E8EE", radius: 13 }),
      names.map((name, i) => scene.button(category + "." + i, name, x + 4 + i * span, y + 4, span, h - 8, {
        fill: i === selected ? paper : transparent, color: i === selected ? ink : muted,
        radius: 10, size: small ? 13 : 15, weight: i === selected ? 650 : 500
      }))
    ];
  }

  function heading() {
    const y = small ? 36 : 46;
    const w = small ? (ctx.locale === "en" ? 244 : 216) : 325;
    return [
      [0, 1, 2].map(i => scene.box(pad + i * 4, y - 10 + i * 8, 18, 5, { radius: 2, fill: accent })),
      scene.text(ctx.extension.name, pad + 35, y - 19, small ? 121 : 234, 38, {
        color: ink, size: small ? 17 : 23, weight: 680
      }),
      segments("mode", labels.modes, mode, stage - pad - w, y - 22, w, 44)
    ];
  }

  function instances() {
    const span = (stage - 2 * pad) / 3;
    const size = Math.min(span - 8, space - (small ? 66 : 80));
    const y = mid - (size + (small ? 50 : 59)) / 2;
    return entrance(sources.map((name, i) => {
      const x = pad + span * (i + 0.5);
      return [
        scene.ellipse(x, y + size * 0.89, Math.round(size * 0.28), Math.round(size * 0.046), { fill: dark ? "#06091673" : "#B8C6D442" }),
        scene.image(name, x - size / 2, y, size, size, { alt: names[i] }),
        scene.text(names[i], x - span / 2, y + size + 6, span, 26, {
          color: ink, weight: 650, size: small ? 15 : 19, align: center
        }),
        scene.text(versions[i], x - span / 2, y + size + 32, span, 20, {
          color: muted, size: small ? 12 : 14, align: center
        })
      ];
    }));
  }

  function menu() {
    const size = Math.min(small ? 153 : 237, space - 48);
    const x = stage * 0.5;
    const y = mid - (small ? 81 : 97);
    const row = small ? 54 : 65;
    const w = small ? 190 : 257;
    const left = x - size * 0.66;
    /** @type {LuminaPathStep[][]} */
    const icons = [
      [["M", 2, 14], ["L", 14, 2], ["L", 18, 6], ["L", 6, 18], ["L", 2, 18], ["Z"], ["M", 11, 5], ["L", 15, 9]],
      [["M", 2, 5], ["L", 10, 1], ["L", 18, 5], ["L", 18, 15], ["L", 10, 19], ["L", 2, 15], ["Z"],
        ["M", 2, 5], ["L", 10, 9], ["L", 18, 5], ["M", 10, 9], ["L", 10, 19]],
      [["M", 1, 4], ["L", 7, 4], ["L", 9, 6], ["L", 19, 6], ["L", 19, 17], ["L", 1, 17], ["Z"],
        ["M", 1, 9], ["L", 19, 9]]
    ];
    return [
      scene.image("grove", left - size / 2, mid - size / 2 - 13, size, size, { alt: labels.instances[2] }),
      scene.text(labels.instances[2], left - 76, mid + size / 2 - 7, 152, 34,
        { color: ink, size: small ? 15 : 18, weight: 650, align: center }),
      scene.box(x, y - 5, w, 3 * row + 10, { fill: paper, stroke: edge, border: 1, radius: 17 }),
      entrance(names.map((name, i) => [
        scene.path(icons[i], x + 18, y + (i + 0.5) * row - 10, 20, 20, { stroke: accent, border: 1.8 }),
        scene.text(name, x + 53, y + i * row, w - 60, row, { color: ink, size: small ? 15 : 17, weight: 550 }),
        i < 2 && scene.box(x + 51, y + (i + 1) * row, w - 70, 1, { fill: edge })
      ]))
    ];
  }

  function notices() {
    const row = Math.min(small ? 63 : 84, (space - 16) / 3);
    const w = small ? 326 : 401;
    return entrance(names.map((name, i) => {
      const x = (stage - w) / 2, y = mid + (i - 1.5) * row;
      return [
        scene.box(x, y + 3, w, row - 6, { fill: paper, radius: 16, stroke: edge, border: 1 }),
        scene.image(sources[i], x + 9, y + 8, row - 16, row - 16, { alt: labels.instances[i] }),
        scene.text(name, x + row + 6, y + row / 2 - 22, w - row - 47, 24, { size: small ? 15 : 17, color: ink, weight: 620 }),
        scene.text(labels.instances[i], x + row + 6, y + row / 2 + 1, w - row - 47, 20, { size: 13, color: muted }),
        scene.polyline([[x + w - 34, y + row / 2], [x + w - 29, y + row / 2 + 5],
          [x + w - 20, y + row / 2 - 5]], { stroke: barColors[0], border: 2 })
      ];
    }));
  }

  function preview() {
    const w = stage - 2 * pad;
    const h = space - 10;
    const l = 12;
    const guides = scene.path([
      ["M", 0, l], ["L", 0, 0], ["L", l, 0], ["M", w - l, 0], ["L", w, 0], ["L", w, l],
      ["M", 0, h - l], ["L", 0, h], ["L", l, h], ["M", w - l, h], ["L", w, h], ["L", w, h - l]
    ], pad, top + 2, w, h, { stroke: dark ? "#485162" : "#BAC4D1", border: 1.5 });
    return [guides, [instances, menu, notices][mode]()];
  }
  function sequence() {
    const x = pad + 35, y = timeline + (small ? 61 : 72);
    const w = stage - x - pad;
    const pitch = small ? 14 : 18;
    const buttonY = timeline + (small ? 5 : 10);
    const buttonWidth = small ? 98 : 112;
    const move = !paused ? [scene.frame(0), scene.frame(total, { dx: w })] : [];
    const mutedBar = dark ? "#2F3746" : "#DFE5EC";
    return [
      scene.button("replay", "    " + labels.play, pad, buttonY, buttonWidth, 40,
        { fill: ink, color: base, radius: 12, enabled: !quiet, size: 15, weight: 600 }),
      !quiet && scene.polygon([[pad + 19, buttonY + 14], [pad + 19, buttonY + 26], [pad + 28, buttonY + 20]], { fill: base }),
      scene.text((position === null ? "" : current + " / ") + total + " ms", pad + buttonWidth + 14, buttonY, 168, 40,
        { color: ink, weight: 600, size: small ? 13 : 16 }),
      scene.toggle("reduce", labels.reduce, quiet, stage - pad - (small ? 155 : 175), buttonY, small ? 155 : 175, 40, {
        fill: transparent, color: muted, size: small ? 13 : 15, weight: 500,
        border: 0, stroke: accent, enabled: !ctx.motion.reduced
      }),
      barColors.map((fill, i) => [
        scene.text("0" + (i + 1), pad, y + i * pitch - 5, 25, 18, { size: 12, weight: 600, color: muted }),
        scene.box(x, y + pitch * i, w, 8, { fill: mutedBar, radius: 4 }),
        scene.box(x + w * i * gap / total, y + pitch * i, w * duration / total, 8, { fill, radius: 4 })
      ]),
      scene.box(x - 1 + (paused ? current / total * w : 0), y - 7, 2, pitch * 2 + 22, { fill: ink, frames: move }),
      scene.slider("seek", labels.seek, current / total, x - 8, y + pitch * 2 + 15, w + 16, 36,
        { color: accent, stroke: edge, steps: total })
    ];
  }

  function inspector() {
    const x = small ? pad : stage + 28;
    const y = small ? split : 0;
    const w = width - 2 * (small ? pad : 28) - (small ? 0 : stage);
    const h = height - y;
    const space = (w - 16) / 3;
    const top = y + (small ? 16 : 23);
    const graphY = y + (small ? 74 : 196 + Math.max(0, h - 574) * 0.16);
    const graphH = small ? 72 : 86;
    const fieldY = y + (small ? 168 : 322 + Math.max(0, h - 574) * 0.42);
    const fieldW = small ? (w - 26) / 2 : w;
    const title = { color: ink, size: small ? 14 : 15, weight: 600 };
    /** @param {number} i */
    function curveButton(i) {
      const left = x + i * (space + 8);
      const selected = i === curve;
      const color = selected ? accent : muted;
      const graphWidth = small ? 53 : 42;
      const graphHeight = small ? 22 : 24;
      const start = Math.round(left + (space - graphWidth) / 2);
      const baseline = Math.round(graphY) + (small ? 33 : 44);
      /** @type {LuminaPoint[]} */
      const points = Array.from({ length: 19 }, (_, j) => [
        start + graphWidth * (j / 18), Math.round((baseline - graphHeight * (1 - curves[i].fn(j / 18))) * 100) / 100
      ]);
      return [
        scene.text(labels.curves[i], left, graphY + graphH - 36, space, 36,
          { align: center, color, size: 14, weight: 600 }),
        scene.polyline(points, { stroke: color, border: 2.5 }),
        scene.button("curve." + i, labels.curves[i], left, graphY, space, graphH,
          { fill: transparent, color: transparent, size: 13, radius: 12 })
      ];
    }
    /** @param {number} i */
    function parameter(i) {
      const left = x + (small && i ? fieldW + 26 : 0);
      const row = fieldY + (!small && i ? 81 + (h - 574) * 0.25 : 0);
      const id = i ? "gap" : "duration";
      const label = labels[id];
      const value = i ? gap : duration;
      return [
        scene.text(label, left, row, fieldW - 86, 28, title),
        scene.text(value + " ms", left + fieldW - 88, row, 88, 28, { ...title, color: accent, align: right }),
        scene.slider(id, label, i ? gap / 160 : (duration - 250) / 1350, left - 5, row + 28, fieldW + 10, 36, {
          color: accent, stroke: edge, steps: i ? 32 : 135
        })
      ];
    }
    return [
      scene.box(small ? 0 : stage, y, small ? width : width - stage, h, { fill: paper }),
      !small && scene.text(labels.timing, x, top, w - 105, 40, { ...title, size: 21, weight: 670 }),
      !small && scene.text(labels.direction, x, top + 56, w, 30, title),
      segments("direction", labels.directions, direction, x, small ? top : top + 91, small ? w - 89 : w, 44),
      scene.button("reset", labels.reset, x + w - 72, top, 72, 40,
        { fill: field, radius: 11, color: muted, weight: 550, size: 14 }),
      !small && scene.text(labels.easing, x, graphY - 39, w, 30, title),
      curves.map((_, i) => scene.box(x + i * (space + 8), graphY, space, graphH, {
        fill: i === curve ? soft : field, stroke: i === curve ? accent : transparent, border: 1, radius: 12
      })),
      curves.map((_, i) => curveButton(i)),
      parameter(0), parameter(1),
      scene.button("copy", "     " + labels.copy, x, height - (small ? 71 : 79), w, 50, {
        fill: "#3358D4", color: "#FFFFFF", size: 17, radius: 14, weight: 620
      }),
      scene.path([["M", 6, 2], ["L", 0, 8], ["L", 6, 14], ["M", 16, 2], ["L", 22, 8], ["L", 16, 14],
        ["M", 13, 0], ["L", 9, 16]], x + w / 2 - (ctx.locale === "zh-CN" ? 55 : 63),
        height - (small ? 54 : 62), 22, 16, { stroke: "#FFFFFF", border: 2 })
    ];
  }

  return ui.scene([heading(), preview(), sequence(), inspector()], {
    width, height, background: base, play: paused ? "still" : "take." + state.take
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
