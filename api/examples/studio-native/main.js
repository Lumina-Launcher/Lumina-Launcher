// Native layers are painted back to front. All coordinates below are logical pixels.
/** @param {LuminaContext} ctx */
function main(ctx) {
  const words = {
    "zh-CN": {
      browse: "探索", settings: "设置", current: "当前实例", launch: "启动游戏",
      running: "运行中", library: "游戏实例", add: "+ 新建", select: "选用",
      active: "已选用", replay: "重播", previous: "上一页", next: "下一页",
      none: "尚未选择", selectHint: "从列表中选用一个实例", empty: "还没有实例",
      createHint: "新建或导入实例即可开始", importHint: "已经有实例了？", import: "导入实例", unnamed: "未命名"
    },
    "zh-TW": {
      browse: "探索", settings: "設定", current: "目前實例", launch: "啟動遊戲",
      running: "執行中", library: "遊戲實例", add: "+ 新增", select: "選用",
      active: "已選用", replay: "重播", previous: "上一頁", next: "下一頁",
      none: "尚未選擇", selectHint: "從清單選用一個實例", empty: "還沒有實例",
      createHint: "新增或匯入實例即可開始", importHint: "已經有實例了？", import: "匯入實例", unnamed: "未命名"
    },
    en: {
      browse: "Browse", settings: "Settings", current: "Current instance", launch: "Play",
      running: "Running", library: "Instances", add: "+ New", select: "Select",
      active: "Active", replay: "Replay", previous: "Previous", next: "Next",
      none: "No selection", selectHint: "Select an instance from the list", empty: "No instances yet",
      createHint: "Create or import one to get started", importHint: "Already have an instance?",
      import: "Import instance", unnamed: "Untitled"
    }
  }[ctx.locale];
  const { event, state } = ctx;
  const all = ctx.instances.list();
  const current = ctx.instances.current();
  const id = current?.id ?? null;
  const perPage = 3;
  const last = Math.max(0, Math.ceil(all.length / perPage) - 1);
  const changed = state.selected !== id;
  const action = event.type === "action" ? event.id : "";

  // An action belongs to the last displayed snapshot. Never select by a new array index.
  if (changed || event.type === "open") {
    state.page = Math.floor(all.findIndex(item => item.id === id) / perPage);
  }
  if (action === "previous") state.page--;
  if (action === "next") state.page++;
  if (action === "replay" && !ctx.motion.reduced) state.replay = (state.replay ?? 0) + 1;
  if (action === "browse" || action === "settings" || action === "create" || action === "import") {
    ctx.navigate(action);
  }
  if (!changed && action === "launch" && current && !current.running) ctx.game.launch();
  if (!changed && /^choose\.[0-2]$/.test(action)) {
    const target = state.visible?.[Number(action.slice(-1))];
    if (target !== id && all.some(item => item.id === target)) ctx.instances.select(target);
  }
  state.page = Math.min(last, Math.max(0, state.page ?? 0));
  const visible = all.slice(state.page * perPage, (state.page + 1) * perPage);
  state.visible = visible.map(item => item.id);
  state.selected = id;

  const compact = ctx.window.width / Math.max(1, ctx.window.height) < 1.08;
  const night = ctx.theme !== "light";
  const colors = night ? {
    paper: ctx.theme === "oled" ? "#000000" : "#10292F", panel: "#19383E", ink: "#F8F0DD",
    quiet: "#B6CBC9", accent: "#93DEC8", contrast: "#12352F", tint: "#254B4E", rule: "#375358"
  } : {
    paper: "#F7F3EA", panel: "#FFFEFA", ink: "#123D41", quiet: "#506D6B",
    accent: "#12665D", contrast: "#FFFFFF", tint: "#E4F2EB", rule: "#DDE6DE"
  };
  const { paper, panel, ink, quiet, accent, contrast, tint, rule } = colors;
  const small = { color: quiet, size: 14, weight: 500 };
  const soft = { fill: tint, color: accent, radius: 11, size: 14 };
  const width = compact ? 380 : 900;
  const height = compact ? 714 : 476;
  const gutter = compact ? 20 : 26;
  const top = compact ? 68 : 80;
  const artWidth = compact ? 340 : 500;
  const artHeight = 238 * artWidth / 500;
  const section = compact ? 112 : 132;
  const listWidth = compact ? artWidth : 328;
  const listTop = compact ? top + artHeight + section + 16 : top;
  const listHeight = height - listTop - gutter;

  // Reserve space for ellipsis even for untrusted names containing line breaks or controls.
  function fit(value, pixels, size) {
    const text = value.replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/gu, " ").trim();
    let shown = "", remaining = pixels / size - 1;
    for (const letter of text) {
      remaining -= /[MWmw]/.test(letter) ? 1.08 : /[a-z0-9 ._-]/.test(letter) ? 0.64 : /[A-Z]/.test(letter) ? 0.8 : 1;
      if (remaining < 0) return shown + "…";
      shown += letter;
    }
    return shown || words.unnamed;
  }

  function header() {
    const w = compact ? 72 : 98;
    return scene.group(gutter, (top - 36) / 2, [
      scene.circle(16, 16, 12, { fill: "#FFA659" }),
      scene.box(0, 16, 32, 14, { fill: paper }),
      scene.box(0, 18, 32, 4, { fill: accent, radius: 2 }),
      scene.box(5, 26, 22, 4, { fill: accent, radius: 2 }),
      scene.text(ctx.extension.name, 43, 0, width - gutter * 2 - w * 2 - 56, 36,
        { size: compact ? 17 : 22, weight: 700, color: ink }),
      scene.button("browse", words.browse, width - gutter * 2 - w * 2 - 6, 0, w, 36,
        { ...soft, fill: paper, color: ink }),
      scene.button("settings", words.settings, width - gutter * 2 - w, 0, w, 36,
        { ...soft, fill: panel, color: ink, border: 1, stroke: rule })
    ]);
  }

  function summary() {
    const buttonWidth = compact ? 102 : 142;
    const labelWidth = artWidth - buttonWidth - 52;
    const size = compact ? 21 : 26;
    return [
      scene.box(0, -15, artWidth, section + 15, { fill: panel, radius: 18 }),
      scene.text(words.current, 20, section / 2 - 42, labelWidth, 20, small),
      scene.text(current ? fit(current.name, labelWidth, size) : all.length ? words.none : words.empty,
        20, section / 2 - 18, labelWidth, 34, { size, weight: 700, color: ink }),
      scene.text(current ? fit([current.mcVersion, current.loader].filter(Boolean).join("  /  "), labelWidth, 14)
        : all.length ? words.selectHint : words.createHint, 20, section / 2 + 20,
        current ? labelWidth : artWidth - 40, 22, small),
      current && scene.button("launch", current.running ? words.running : words.launch,
        artWidth - buttonWidth - 18, section / 2 - 25, buttonWidth, 50,
        { fill: current.running ? tint : accent, color: current.running ? quiet : contrast,
          size: 17, enabled: !current.running, radius: 14 })
    ];
  }

  function library() {
    const w = listWidth;
    const itemHeight = (listHeight - (last > 0 ? 132 : 88)) / perPage;
    return [
      scene.box(0, 0, w, listHeight, { fill: panel, radius: 20 }),
      scene.text(words.library, 20, 16, w - 126, 36, { color: ink, size: 20, weight: 700 }),
      scene.button("create", words.add, w - 98, 16, 80, 36, soft),
      visible.map((item, index) => {
        const active = item.id === id;
        const details = [item.mcVersion, item.running ? words.running : item.loader].filter(Boolean).join("  /  ");
        return scene.group(12, 68 + index * itemHeight, [
          active && scene.box(0, 0, w - 24, itemHeight - 4, { fill: tint, radius: 13 }),
          scene.text(fit(item.name, w - 133, 16), 12, itemHeight / 2 - 24, w - 133, 22,
            { color: ink, size: 16, weight: 600 }),
          scene.text(fit(details, w - 133, 13), 12, itemHeight / 2, w - 133, 20, { ...small, size: 13 }),
          active
            ? scene.text(words.active, w - 106, itemHeight / 2 - 19, 72, 34,
              { size: 14, color: accent, weight: 700, align: "center" })
            : scene.button("choose." + index, words.select, w - 106, itemHeight / 2 - 19, 72, 34,
              { ...soft, fill: panel, stroke: rule, border: 1 })
        ]);
      }),
      !all.length && [
        scene.text(words.importHint, 12, listHeight / 2 - 34, w - 24, 24, { color: ink, align: "center" }),
        scene.button("import", words.import, w / 2 - 84, listHeight / 2 + 6, 168, 40, soft)
      ],
      last > 0 && [
        scene.box(20, listHeight - 59, w - 40, 1, { fill: rule }),
        scene.button("previous", words.previous, 12, listHeight - 47, 98, 34,
          { ...soft, fill: panel, color: state.page > 0 ? accent : quiet, enabled: state.page > 0 }),
        scene.text((state.page + 1) + " / " + (last + 1), 110, listHeight - 47, w - 220, 34,
          { ...small, align: "center" }),
        scene.button("next", words.next, w - 110, listHeight - 47, 98, 34,
          { ...soft, fill: panel, color: state.page < last ? accent : quiet, enabled: state.page < last })
      ]
    ];
  }

  return ui.scene([
    header(),
    scene.group(gutter, top + artHeight, summary()),
    scene.group(gutter, top, [
      cove(artWidth / 500, night),
      !ctx.motion.reduced && scene.button("replay", words.replay, 12, 12, 76, 32,
        { fill: "#153B42E8", color: "#FFFFFF", size: 14, radius: 16 })
    ]),
    scene.group(width - gutter - listWidth, listTop, library())
  ], { width, height, background: paper, play: "rise." + (state.replay ?? 0) });
}

function cove(k, night) {
  const tide = lumina.use("tide");
  const box = (x, y, w, h, fill, radius = 0) =>
    scene.box(x * k, y * k, w * k, h * k, { fill, radius: radius * k });
  const disc = (x, y, r, fill) => scene.circle(x * k, y * k, r * k, { fill });
  const sky = night ? "#314A6C" : "#FFD1A0";
  const sun = night ? "#F4F4CE" : "#FFF5B2";
  const light = night ? "#DBF6F286" : "#FFF7DCB8";
  const hills = night ? "#365E77" : "#A3BBB1";
  const woods = night ? "#1F475B" : "#508983";
  const sea = night ? "#1D415D" : "#4FA5A2";
  const deep = night ? "#14344E" : "#31898D";
  const dark = "#123740", coral = "#E65F44", white = "#FFF3D8";
  const cloud = (x, y) => [box(x, y, 56, 6, light, 3), box(x + 20, y - 7, 26, 10, light, 5)];
  return [
    box(0, 0, 500, 180, sky, 18),
    box(0, 82, 500, 80, night ? "#586383" : "#FFBE91"),
    box(0, 111, 500, 42, night ? "#9D8393" : "#FFB386"),
    tide.rise([
      disc(202, 84, 68, sun + "30"), disc(202, 84, 54, sun + "43"), disc(202, 84, 40, sun)
    ], 32 * k),
    tide.drift([cloud(94, 73), cloud(275, 35), cloud(426, 58)], 18 * k),
    // Overlapping hills are masked by the sea, so no clipping or images are needed.
    disc(106, 145, 48, hills), disc(150, 151, 37, hills), disc(297, 172, 62, hills),
    disc(353, 159, 64, hills), disc(434, 147, 56, hills),
    box(0, 85, 57, 62, woods), disc(57, 142, 57, woods), disc(87, 152, 42, woods),
    box(444, 81, 56, 70, woods), disc(444, 137, 56, woods),
    box(0, 135, 500, 103, sea), box(0, 164, 500, 74, deep),
    box(0, 204, 500, 34, night ? "#112D45" : "#24737C"),
    tide.shimmer([
      box(164, 141, 77, 5, sun, 3), box(178, 151, 47, 4, sun, 2),
      box(152, 161, 56, 5, sun, 3), box(216, 161, 19, 5, sun, 3),
      box(184, 176, 45, 4, sun, 2), box(162, 190, 32, 4, sun, 2),
      box(190, 212, 18, 4, sun, 2)
    ]),
    box(28, 157, 60, 3, light, 2), box(285, 182, 49, 3, light, 2),
    box(345, 195, 118, 4, light, 2), box(278, 219, 72, 3, light, 2),
    // Beacon, balcony and light keeper's cottage.
    box(382, 36, 3, 32, dark), disc(383.5, 36, 3.5, coral),
    box(369, 51, 29, 27, dark, 10), box(374, 59, 19, 16, "#FFDB72"),
    box(382, 59, 3, 16, dark), box(366, 77, 35, 61, white),
    box(366, 92, 35, 13, coral), box(366, 119, 35, 13, coral), box(392, 77, 9, 58, "#572B2B20"),
    box(360, 73, 47, 7, dark, 2), box(380, 108, 6, 8, dark, 2),
    box(417, 110, 37, 28, white), box(413, 103, 45, 10, coral, 3),
    box(443, 94, 7, 13, coral), box(423, 117, 7, 9, dark, 2), box(436, 117, 7, 15, dark, 2),
    disc(347, 138, 17, woods), disc(322, 147, 10, dark), disc(410, 134, 13, woods),
    disc(464, 143, 19, dark), box(312, 132, 167, 28, dark, 14),
    box(298, 148, 202, 17, dark, 8), box(329, 171, 143, 5, "#102F417D", 3),
    tide.sail([
      box(38, 200, 86, 4, light, 2), box(67, 183, 72, 15, dark, 8),
      box(64, 181, 78, 6, coral, 3), box(91, 162, 30, 19, white, 3),
      box(112, 151, 4, 20, dark), box(112, 151, 15, 7, coral),
      box(87, 161, 38, 5, coral, 2), box(98, 170, 6, 7, dark, 1), box(109, 170, 6, 7, dark, 1)
    ], 34 * k)
  ];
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
