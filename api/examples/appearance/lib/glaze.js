// MIT · The paper, six ceramic samples and two lake scenes are local PNGs.
function glazeInk(hex) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? "#000000" : "#FFFFFF";
}

/**
 * @param {LuminaContext} ctx
 * @param {typeof celadon} style
 * @param {Record<string, string>} errors
 * @param {string} json
 */
function glazeStudio(ctx, style, errors, json) {
  const { state, window, motion } = ctx;
  const t = (cn, tw, en) => ctx.t({ "zh-CN": cn, "zh-TW": tw, en });
  const ratio = window.width / window.height;
  const tall = ratio < 1.06;
  const w = tall ? Math.max(416, Math.min(824, Math.round(ratio * 855)))
    : Math.max(880, Math.min(1916, Math.round(ratio * 600)));
  // Give the landscape enough height on square windows and stack the editor on narrow ones.
  const extra = tall ? Math.max(0, Math.round((w - 506) / 3)) : Math.max(0, Math.round(w / ratio) - 600);
  const h = (tall ? 835 : 600) + extra;
  const space = part => Math.round(extra * part);
  const pad = Math.max(Math.round((tall ? 0.045 : 0.042) * w), (w - 1136) / 2);
  const gap = tall ? 0 : Math.min(74, Math.round(w * 0.06));
  const stage = tall ? w - 2 * pad : Math.round((w - 2 * pad - gap) * 0.555);
  const controls = tall ? stage : w - 2 * pad - gap - stage;
  const shade = ctx.theme !== "light";
  const ink = shade ? "#F4EDDE" : "#273F3C", muted = shade ? "#C0C4BB" : "#606B60";
  const tone = shade ? "#9EDCC3" : "#18594F", quiet = shade ? "#424B46" : "#E7E0D1";
  const stroke = shade ? "#62716D" : "#D1C7B6", paper = shade ? "#243633" : "#FFFBF1";
  const red = shade ? "#FFB9A4" : "#A13A22", clear = "#00000000";
  const key = { fill: tone, color: shade ? "#172F28" : "#FFFFFF", radius: 9, size: 15, weight: 600 };
  const ghost = { fill: clear, color: tone, stroke, border: 1, radius: 9, size: 15, weight: 600 };
  const invalid = !!Object.keys(errors).length;
  const note = (text, x, y, width, size = 14, color = muted) =>
    scene.text(text, x, y, width, 26, { color, size, weight: 500 });
  const head = (text, x, y, width) =>
    scene.text(text, x, y, width, 32, { color: ink, size: 18, weight: 650 });

  function segment(id, options, selected, x, y, width, height, colors = [quiet, paper, ink, muted]) {
    const [base, active, on, off] = colors;
    const item = (width - 6) / options.length;
    return [
      scene.box(x, y, width, height, { fill: base, radius: 10 }),
      options.map(([value, label], i) => scene.button(id + value, label, x + 3 + item * i, y + 3, item, height - 6, {
        fill: selected === value ? active : clear, color: selected === value ? on : off,
        radius: 7, size: 14, weight: selected === value ? 650 : 500
      }))
    ];
  }

  // A launcher sketch. Its only action replays a transition, never a game launch.
  function preview(width, height) {
    const { dark } = state;
    const accent = dark ? style.accentDark : style.accentLight;
    const textOnAccent = glazeInk(accent);
    const body = dark ? "#202A2F" : "#FFFDF7", rail = dark ? "#303F45" : "#EFEEE7";
    const foreground = dark ? "#F3F0E8" : "#273432", hint = dark ? "#C9D0CE" : "#525C59";
    const edge = dark ? "#374749" : "#E0D7C8";
    const { radius, railSide, motionScale } = style;
    const gutter = tall ? 11 : 15, railW = tall ? 44 : 51;
    const railX = railSide === "left" ? gutter : width - railW - gutter;
    const x = railSide === "left" ? 2 * gutter + railW : gutter;
    const mainW = width - railW - 3 * gutter;
    const top = tall ? 45 : 53, picture = height - top - (tall ? 55 : 69);
    const btnW = 138, btnH = tall ? 34 : 41, btnY = top + picture + (tall ? 10 : 14);
    const btnX = x + (mainW - btnW) * ({ left: 0, center: 0.5, right: 1 }[style.homeAlign]);
    const animate = !motion.reduced && motionScale > 0;
    const frames = animate ? scene.tween({ dy: 10, opacity: 0.3 }, {},
      { duration: Math.round(500 * motionScale), easing: "out" }) : [];
    const replay = t("重播动效", "重播動效", "Replay motion");
    const still = t("静态预览", "靜態預覽", "Static preview");
    return [
      scene.box(1, 5, width, height, { fill: "#3D2E1612", radius }),
      scene.box(0, 0, width, height, { fill: body, stroke: edge, border: 1, radius }),
      scene.box(gutter + 1, top / 2 - 7, 14, 14, { fill: accent, radius: Math.min(4, radius) }),
      scene.text("Lumina", gutter + 24, 0, 84, top, { size: 16, weight: 700, color: foreground }),
      scene.text(t("预览", "預覽", "Preview"), gutter + 96, 0, 81, top, { size: 13, weight: 500, color: hint }),
      segment("", [["light", t("浅色", "淺色", "Light")], ["dark", t("深色", "深色", "Dark")]],
        dark ? "dark" : "light", width - gutter - 136, (top - 32) / 2, 136, 32, [rail, body, foreground, hint]),
      scene.image(dark ? "night" : "lake", x, top, mainW, picture, { fit: "cover",
        alt: t("远山、湖水和楼阁", "遠山、湖水與樓閣", "A lakeside pagoda among mountains") }),
      scene.box(railX, top, railW, height - top - gutter, { fill: rail, radius: Math.min(radius, 11) }),
      [accent, dark ? "#88644A" : "#DFA985", dark ? "#51647D" : "#9EB2BC"].map((fill, i) => {
        const d = railW - 14, a = railX + 7, b = top + 8 + i * (d + 8);
        const pale = i ? "#FFF9E8" : textOnAccent;
        return [
          scene.box(a, b, d, d, { fill, radius: Math.min(radius, 9) }),
          i === 0 && scene.polygon([[a + d * 0.19, b + d * 0.7], [a + d * 0.43, b + d * 0.29],
            [a + d * 0.58, b + d * 0.55], [a + d * 0.69, b + d * 0.4], [a + d * 0.84, b + d * 0.7]], { fill: pale }),
          i === 1 && scene.star(a + d / 2, b + d / 2, d * 0.3, d * 0.13, 8, { fill: pale }),
          i === 2 && [scene.circle(a + d * 0.49, b + d * 0.5, d * 0.26, { fill: pale }),
            scene.circle(a + d * 0.59, b + d * 0.42, d * 0.23, { fill })]
        ];
      }),
      animate ? scene.button("replay", replay, btnX, btnY, btnW, btnH,
        { radius, fill: accent, color: textOnAccent, size: 15, weight: 650, frames })
        : [scene.box(btnX, btnY, btnW, btnH, { fill: accent, radius }),
          scene.text(still, btnX, btnY, btnW, btnH, { color: textOnAccent, size: 15, weight: 650, align: "center" })]
    ];
  }

  function palette(width) {
    const slot = width / glazes.length;
    const selected = glazes.findIndex(g => style.accentLight === g[0] && style.accentDark === g[1]);
    const offset = tall ? 0 : 39;
    return [
      !tall && head(t("釉色样本", "釉色樣本", "Glazes"), 0, 0, 150),
      !tall && scene.text(selected < 0 ? t("自定义色", "自訂色", "Custom colors")
        : t("选一对明暗色", "挑選一組明暗色", "Pick a light and dark pair"), 145, 4, width - 145, 26,
        { color: muted, size: 14, align: "right" }),
      scene.image("glazes", 0, offset, width, slot, { fit: "fill",
        alt: t("六色陶瓷釉片", "六色陶瓷釉片", "Six ceramic glaze samples") }),
      glazes.map((entry, i) => {
        const label = t(entry[2], entry[3], entry[4]), active = i === selected;
        return [
          scene.text(label, slot * i, offset + slot, slot, 24, {
            align: "center", color: active ? tone : ink, size: 14, weight: active ? 700 : 500 }),
          active && scene.box(slot * (i + 0.5) - 15, offset + slot + 26, 30, 3, { fill: tone, radius: 2 }),
          scene.button("glaze." + i, label, i * slot, offset, slot, slot + 28,
            { fill: clear, color: clear, size: 12, radius: 8 })
        ];
      })
    ];
  }

  function declaration(width, height) {
    const step = tall ? 23 : 27;
    const instructions = [
      t("1   把 JSON 放进 lumina.json 的 appearance 字段。", "1   將 JSON 放入 lumina.json 的 appearance 欄位。",
        "1   Set lumina.json → appearance to this object."),
      t("2   在 permissions 数组加入「appearance」。", "2   在 permissions 陣列加入「appearance」。",
        "2   Add “appearance” to permissions."),
      t("3   重新打包、安装，再到管理页应用外观。", "3   重新封裝、安裝，再到管理頁套用外觀。",
        "3   Repack, install, then apply in Manage.")
    ];
    return [
      scene.box(0, 0, width, height, { fill: "#233A37", radius: 13 }),
      scene.text("appearance", 22, 5, width - 44, 34, { color: "#ABD6BB", size: 15, weight: 600 }),
      json.split("\n").map((line, i) => scene.text(line.trim(), i === 0 || line === "}" ? 22 : 45,
        39 + i * (height - 56) / 8, width - 60, (height - 56) / 8, { color: "#F9F2DC", size: 15 })),
      !tall && head(t("应用这份草稿", "套用這份草稿", "Use this draft"), 0, height + 24, width),
      instructions.map((line, i) => note(line, 0, height + (tall ? 14 : 64) + step * i, width, tall ? 14 : 15, ink))
    ];
  }

  function editor(width) {
    const gutter = 14, half = (width - gutter) / 2;
    const label = t("浅色强调色", "淺色強調色", "Light accent");
    const night = t("深色强调色", "深色強調色", "Dark accent");
    const colorsY = tall ? 36 : 52 + space(0.08);
    function field(id, name, x) {
      const error = Object.hasOwn(errors, id);
      return [
        scene.box(x, colorsY + 5, 16, 16, { fill: style[id], radius: 5, stroke: "#00000019", border: 1 }),
        note(name, x + 23, colorsY, half - 23, 14, ink),
        scene.input(id, name + " #RRGGBB", x, colorsY + 30, half, 40, { fill: paper, color: error ? red : ink,
          value: errors[id] ?? style[id], radius: 8, stroke: error ? red : stroke, border: error ? 2 : 1, size: 16 })
      ];
    }
    function range(id, name, y, value, steps, readout) {
      const inset = tall ? 86 : 0;
      return [
        note(name, 0, y, tall ? 88 : width - 78, 15, ink),
        scene.text(readout, width - 62, y, 62, 26, { color: tone, align: "right", size: 15, weight: 650 }),
        scene.slider(id, name, value, inset, y + (tall ? 0 : 26), width - inset - (tall ? 68 : 0), 26,
          { steps, color: tone, stroke })
      ];
    }
    const left = ["left", t("左", "左", "Left")], right = ["right", t("右", "右", "Right")];
    const start = tall ? 102 : Math.max(113, width * 0.32);
    const railY = tall ? 218 : 293 + space(0.34);
    const homeY = tall ? 266 : 351 + space(0.45);
    const bottom = tall ? 322 : 424 + space(0.57);
    return [
      head(t("调整外观", "調整外觀", "Appearance"), 0, 0, width - 87),
      scene.button("reset", t("重置", "重設", "Reset"), width - 75, 0, 75, 32,
        { ...ghost, size: 14, radius: 8 }),
      field("accentLight", label, 0), field("accentDark", night, half + gutter),
      !invalid && note(t("编辑色值后按回车预览。", "編輯色碼後按 Enter 預覽。", "Press Enter to preview an edited color."),
        0, colorsY + 72, width, 13),
      invalid && note(t("请输入六位十六进制色值，例如 #11685B。", "請輸入六位十六進位色碼，例如 #11685B。",
        "Use six hex digits, for example #11685B."), 0, colorsY + 69, width, 13, red),
      range("radius", t("圆角", "圓角", "Radius"), tall ? 136 : 153 + space(0.14), style.radius / 20, 20, style.radius + " px"),
      range("motionScale", t("动效时长", "動效長度", "Duration"), tall ? 176 : 220 + space(0.24),
        style.motionScale / 2, 40, Math.round(style.motionScale * 100) + "%"),
      note(t("实例栏", "實例列", "Instance rail"), 0, railY + 7, start, 15, ink),
      segment("rail.", [left, right], style.railSide, start, railY, width - start, 40),
      note(t("首页对齐", "首頁對齊", "Alignment"), 0, homeY + 7, start, 15, ink),
      segment("home.", [left, ["center", t("居中", "置中", "Center")], right], style.homeAlign,
        start, homeY, width - start, 40),
      scene.button("view", state.code ? t("返回预览", "返回預覽", "Preview") : t("查看声明", "檢視宣告", "View JSON"),
        0, bottom, half, 44, { ...ghost, enabled: !invalid }),
      scene.button("copy", t("复制声明", "複製宣告", "Copy JSON"), half + gutter, bottom, half, 44, { ...key, enabled: !invalid }),
      note(t("草稿需重新打包安装，再到管理页应用。", "草稿須重新封裝安裝，再到管理頁套用。",
        "Repack and install your draft before applying it."), 0, bottom + 50, width, 13)
    ];
  }

  const top = tall ? 72 : 91 + space(0.21);
  const pictureH = tall ? 233 + extra : 295 + space(0.16);
  const panelX = tall ? pad : pad + stage + gap;
  const panelY = tall ? 420 + extra : top;
  const samplesW = tall ? Math.min(stage, 396) : stage;
  const managerW = tall ? 92 : 120;
  const titleY = tall ? 17 : 23 + space(0.07);
  return ui.scene([
    scene.image("paper", -2, -2, w + 4, h + 4, { fit: "fill" }),
    shade && scene.box(-2, -2, w + 4, h + 4, { fill: "#0C211FF0" }),
    scene.box(pad, titleY, 34, 34, { fill: "#A5462E", radius: 7 }),
    scene.group(pad, titleY, [
      scene.box(11, 6, 12, 2, { fill: "#FFF1DD", radius: 1 }),
      scene.path([["M", 6, 0], ["L", 14, 0], ["Q", 14, 4, 18, 6], ["C", 20, 9, 19, 13, 15, 17],
        ["L", 5, 17], ["C", 1, 13, 0, 9, 2, 6], ["Q", 6, 4, 6, 0], ["Z"]], 7, 9, 20, 17, { fill: "#FFF1DD" }),
      scene.box(13, 18, 8, 2, { fill: "#A5462E", radius: 1 })
    ]),
    scene.text(ctx.extension.name, pad + 46, titleY - 4, 219, 42, { color: ink, size: 24, weight: 700 }),
    !tall && scene.text(t("本地草稿", "本機草稿", "Local draft"), w - pad - managerW - 144,
      titleY, 120, 34, { color: muted, align: "right", size: 14 }),
    scene.button("manage", t("扩展管理", "擴充管理", "Manage"), w - pad - managerW,
      titleY - 1, managerW, 36, ghost),
    scene.box(pad, tall ? 61 : 73 + space(0.14), w - 2 * pad, 1, { fill: stroke }),
    !tall && scene.box(panelX - gap / 2, top, 1, 505 + space(0.57), { fill: stroke }),
    scene.group(pad, top, state.code ? declaration(stage, pictureH) : preview(stage, pictureH)),
    !state.code && scene.group(pad + (stage - samplesW) / 2, top + pictureH + (tall ? 8 : 28 + space(0.31)), palette(samplesW)),
    scene.group(panelX, panelY, editor(controls))
  ], { width: w, height: h, background: shade ? "#192E2C" : "#F3EDE2", play: "glaze." + (state.take ?? 0) });
}
