// Frostmere · Lumina API 1 · MIT
/** @param {LuminaContext} ctx */
function main(ctx) {
  const words = {
    "zh-CN": {
      browse: "探索", settings: "设置", replay: "落雪", launch: "启动游戏", running: "运行中",
      library: "游戏实例", choose: "选择实例", none: "尚未选择", empty: "还没有实例",
      create: "新建实例", import: "导入实例", close: "收起", previous: "上一页", next: "下一页",
      unnamed: "未命名", active: "已选用", art: "月光下的雪松与湖畔木屋"
    },
    "zh-TW": {
      browse: "探索", settings: "設定", replay: "落雪", launch: "啟動遊戲", running: "執行中",
      library: "遊戲實例", choose: "選擇實例", none: "尚未選擇", empty: "還沒有實例",
      create: "新增實例", import: "匯入實例", close: "收合", previous: "上一頁", next: "下一頁",
      unnamed: "未命名", active: "已選用", art: "月光下的雪松與湖畔木屋"
    },
    en: {
      browse: "Browse", settings: "Settings", replay: "Snow", launch: "Play", running: "Running",
      library: "Instances", choose: "Select instance", none: "No selection", empty: "No instances yet",
      create: "New instance", import: "Import instance", close: "Close", previous: "Previous", next: "Next",
      unnamed: "Untitled", active: "Selected", art: "A moonlit lake, pine trees and a timber cabin"
    }
  }[ctx.locale];

  const { event, state } = ctx;
  const all = ctx.instances.list();
  const current = ctx.instances.current();
  const id = current?.id ?? null;
  const empty = !all.length;
  const changed = state.selected !== id;
  const action = event.type === "action" ? event.id : "";
  const perPage = 3;
  const last = Math.max(0, Math.ceil(all.length / perPage) - 1);

  // Resolve a click against the ids on the last page the player saw.
  if (changed || event.type === "open" || empty) state.open = false;
  if (event.type === "open" || action === "replay") state.snow = true;
  if (!changed && (action === "switch" || action === "pick") && !empty) {
    state.open = !state.open;
    state.snow = false;
  }
  if (action === "close" || action === "replay") state.open = false;
  if (changed || !state.open) {
    state.page = Math.floor(all.findIndex(item => item.id === id) / perPage);
  } else if (action === "previous") state.page--;
  else if (action === "next") state.page++;
  if (action === "replay" && !ctx.motion.reduced) state.replay = (state.replay ?? 0) + 1;
  if (action === "browse" || action === "settings" ||
      ((empty || state.open) && (action === "create" || action === "import"))) {
    ctx.navigate(action);
  }
  if (!changed && action === "launch" && current && !current.running) ctx.game.launch();
  if (state.open && /^choose\.[0-2]$/.test(action)) {
    const target = state.visible?.[Number(action.slice(-1))];
    if (target !== id && all.some(item => item.id === target)) {
      ctx.instances.select(target);
      state.open = false;
    }
  }
  state.page = Math.max(0, Math.min(last, state.page ?? 0));
  const visible = all.slice(state.page * perPage, (state.page + 1) * perPage);
  state.visible = state.open ? visible.map(item => item.id) : [];
  state.selected = id;

  // Match the aspect ratio of the host. Cover crops the landscape around the cabin.
  const scale = Math.min(1, 1320 / ctx.window.width, 980 / ctx.window.height);
  const width = Math.max(320, Math.round(ctx.window.width * scale));
  const height = Math.max(200, Math.round(ctx.window.height * scale));
  const narrow = width < 540;
  const short = height < 440;
  const english = ctx.locale === "en";
  const clear = "#00000000";
  const white = "#F7FCFF";
  const ice = "#D3E8FD";
  const margin = narrow || short ? 14 : Math.round(Math.min(width, height) * 0.049);
  const dockW = Math.min(width - margin * 2, Math.max(576, Math.round(width * 0.59)), 744);
  const dockH = narrow || short ? 74 : Math.min(100, Math.round(dockW * 0.15));
  const dockX = Math.round((width - dockW) / 2);
  const dockY = height - dockH - margin;
  const tide = lumina.use("tide");
  const moving = !ctx.motion.reduced && state.snow && !state.open;

  // Reserve room for the ellipsis and remove control characters from local instance names.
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

  function version(item) {
    return [item.mcVersion, !item.loader || item.loader === "Vanilla" ? english ? "Vanilla" : "原版" : item.loader].join("   ·   ");
  }

  // A single, labelled native button covers the whole icon and caption.
  function hit(key, label, x, y, w, h, radius = 10) {
    return scene.button(key, label, x, y, w, h, { color: clear, fill: clear, radius });
  }

  function toolbar() {
    const y = Math.min(margin, 28);
    const stroke = { stroke: white, border: 1.7 };
    const title = english ? "F R O S T M E R E" : ctx.extension.name;
    const compass = [
      scene.circle(10, 10, 9, { ...stroke, fill: clear }),
      scene.polygon([[5.5, 14.5], [8, 8], [14.5, 5.5], [12, 12]], { fill: white })
    ];
    const sliders = [4, 10, 16].map((top, i) => [
      scene.box(1, top - .9, 18, 1.8, { fill: white, radius: .9 }),
      scene.circle(i === 1 ? 13 : 7, top, 2, { ...stroke, fill: "#23364C" })
    ]);
    const snow = Array.from({ length: 6 }, (_, i) => {
      const a = i * Math.PI / 3;
      const x = Math.sin(a), y = Math.cos(a);
      return [
        i % 3 === 0 ? scene.box(9.15, y > 0 ? 10 : 1, 1.7, 9, { fill: white }) :
          scene.line(10, 10, 10 + x * 9, 10 + y * 9, stroke),
        scene.polyline([[10 + x * 7 - y * 2.5, 10 + y * 7 + x * 2.5], [10 + x * 4, 10 + y * 4],
          [10 + x * 7 + y * 2.5, 10 + y * 7 - x * 2.5]], stroke)
      ];
    });
    const w = narrow ? 42 : english ? 103 : 84;
    const controls = [
      ...ctx.motion.reduced ? [] : [{ key: "replay", label: words.replay, icon: snow }],
      { key: "browse", label: words.browse, icon: compass },
      { key: "settings", label: words.settings, icon: sliders }
    ];
    const left = width - margin - w * controls.length;
    return [
      scene.group(margin, y + 1, [
        scene.polygon([[0, 28], [14, 4], [21, 16], [17, 23], [14, 18], [8, 28]], { fill: white }),
        scene.polygon([[15, 28], [25, 11], [35, 28], [28, 28], [25, 23], [22, 28]], { fill: ice }),
        scene.star(29, 5, 4.8, 1.5, 4, { fill: white }),
        scene.box(4, 31.2, 26, 1.6, { fill: ice, radius: .8 }),
        scene.text(title, 46, 0, left - margin - 48, 36, {
          color: white, weight: 700, size: english ? narrow ? 12 : 16 : narrow ? 16 : 19
        })
      ]),
      scene.image("menu", left, y, width - margin - left, 40, { fit: "fill" }),
      controls.map(({ key, label, icon }, index) => {
        const x = left + index * w;
        return [
          index !== 0 && scene.box(x, y + 11, 1, 18, { fill: "#E7F4FF35" }),
          scene.group(x + (narrow ? (w - 20) / 2 : 13), y + 10, icon),
          !narrow && scene.text(label, x + 40, y, w - 43, 40, { color: white, size: 14, weight: 500 }),
          hit(key, label, x, y, w, 40, 19)
        ];
      })
    ];
  }


  function crystal() {
    return [
      scene.polygon([[2, 12], [20, 2], [38, 12], [20, 22]], { fill: "#F6FBFF" }),
      scene.polygon([[2, 14], [19, 24], [19, 42], [2, 32]], { fill: "#8EC1EB" }),
      scene.polygon([[21, 24], [38, 14], [38, 32], [21, 42]], { fill: "#BEE5FF" }),
      scene.polygon([[2, 14], [19, 24], [19, 29], [10, 24], [10, 28], [6, 26], [6, 21], [2, 19]], { fill: "#D0E9FF" }),
      scene.polygon([[21, 24], [38, 14], [38, 20], [32, 23], [32, 27], [26, 31], [26, 26], [21, 29]], { fill: "#EAF8FF" })
    ];
  }

  function dock() {
    const pad = narrow || short ? 10 : 14;
    const playW = narrow ? english && empty ? 121 : 109 : Math.round(dockW * 0.29);
    const playX = dockW - pad - playW;
    const playH = dockH - 2 * pad;
    const primary = empty ? "create" : current ? "launch" : "pick";
    const caption = current?.running ? words.running : primary === "pick" ? words.choose : words[primary];
    const icon = !narrow && primary === "launch" && !current?.running;
    const size = narrow ? empty && english ? 14 : 16 : 21;
    const labelX = narrow ? 18 : 84;
    const available = playX - labelX - (empty ? 12 : narrow ? 30 : 54);
    const name = !current ? empty ? words.empty : words.none : current.name;
    const detail = empty ? words.import : current ? version(current) : words.choose;
    const label = fit(name, available, size);
    const mid = dockH / 2;
    const chevron = playX - (narrow ? 19 : 34);
    const up = state.open ? -1 : 1;
    const radius = Math.round(dockH * 39 / 96);
    const glintW = Math.round(dockW * 0.24);
    return scene.group(dockX, dockY, [
      scene.box(2, 5, dockW - 4, dockH, { fill: "#030B193D", radius }),
      scene.image("glass", 0, 0, dockW, dockH, { fit: "fill" }),
      // Stay on the top rim, clear of both rounded ends and all text.
      moving && tide.glint(scene.image("glint", radius, 0, glintW, narrow ? 4 : 6, { fit: "fill" }),
        dockW - radius * 2 - glintW),
      !narrow && scene.group(25, mid - 22, crystal()),
      scene.text(label, labelX, mid - 26, available, 30, { size, color: white, weight: 650 }),
      scene.text(fit(detail, available, narrow ? 12 : 14), labelX, mid + 4, available, 22,
        { size: narrow ? 12 : 14, weight: 500, color: ice }),
      !empty && scene.polyline([[chevron - 6, mid + 3 * up], [chevron, mid - 3 * up], [chevron + 6, mid + 3 * up]],
        { stroke: white, border: 2 }),
      hit(empty ? "import" : "switch", empty ? words.import : state.open ? words.close : words.choose + " · " + label,
        3, 3, playX - 9, dockH - 6, radius - 3),
      scene.image("button", playX, pad, playW, playH, { fit: "fill" }),
      icon && scene.polygon([[0, 0], [13, 8.5], [0, 17]].map(([u, v]) =>
        [playX + playW / 2 - (english ? 43 : 62) + u, mid - 8.5 + v]), { fill: "#163D60" }),
      scene.button(primary, caption, playX, pad, playW, playH, {
        enabled: !current?.running, size: narrow ? english && primary !== "launch" ? 12 : 15 : 18,
        fill: clear, color: "#113451", weight: 700, radius: Math.round(playH * 28 / 68)
      })
    ]);
  }

  function picker() {
    // When the window is very short, replace the dock so three rows remain usable.
    const modal = height < 404;
    const w = Math.min(dockW, 462);
    const gap = modal ? 6 : 14;
    const limit = modal ? height - 2 * gap : dockY - 2 * gap;
    const bar = Math.min(52, Math.floor(limit / 5));
    const row = Math.min(59, Math.floor((limit - bar * 2) / perPage));
    const h = 2 * bar + visible.length * row;
    const x = modal ? Math.round((width - w) / 2) : dockX;
    const y = modal ? Math.floor((height - h) / 2) : dockY - h - gap;
    const color = ctx.theme === "light" ? "#90B7E01C" : ctx.theme === "oled" ? "#0207139E" : "#05102129";
    const small = { size: narrow ? 12 : 14, fill: clear, color: ice, radius: 6 };
    const footer = h - bar;
    const textW = w - 120;
    const half = Math.floor((w - 20) / 2);
    const panel = scene.group(x, y, [
      scene.image("drawer", 0, 0, w, h, { fit: "fill" }),
      scene.box(10, 9, w - 20, h - 18, { fill: color, radius: 12 }),
      scene.text(words.library, 24, 0, w - 185, bar, { size: 16, weight: 650, color: white }),
      last > 0 && [
        scene.text((state.page + 1) + " / " + (last + 1), w - 176, 0, 58, bar,
          { size: 13, color: ice, align: "center" }),
        ["previous", "next"].map((key, i) => {
          const cx = w - 101 + 34 * i;
          const dir = i === 0 ? -1 : 1;
          const enabled = i === 0 ? state.page > 0 : state.page < last;
          return [
            scene.polyline([[cx - dir * 2, bar / 2 - 5], [cx + dir * 3, bar / 2], [cx - dir * 2, bar / 2 + 5]],
              { stroke: enabled ? white : "#DBEBFE52", border: 1.8 }),
            scene.button(key, words[key], cx - 16, 1, 32, bar - 2, { fill: clear, color: clear, enabled })
          ];
        })
      ],
      scene.line(w - 34, bar / 2 - 5, w - 24, bar / 2 + 5, { stroke: white, border: 1.8 }),
      scene.line(w - 34, bar / 2 + 5, w - 24, bar / 2 - 5, { stroke: white, border: 1.8 }),
      hit("close", words.close, w - 46, 0, 38, bar),
      visible.map((item, i) => {
        const top = bar + row * i;
        const active = item.id === id;
        const title = fit(item.name, textW, 15);
        const split = row > 44;
        return [
          scene.box(12, top + 1, w - 24, row - 3, { radius: 9, fill: active ? "#78B7EF31" : "#DDEFFF08" }),
          scene.text(title, 25, top + (split ? 5 : 0), textW, split ? 23 : row,
            { size: 15, weight: 600, color: white }),
          split && scene.text(fit(version(item), textW, 12), 25, top + 27, textW, row - 29, { size: 12, color: ice }),
          (active || item.running) && scene.text(item.running ? words.running : words.active,
            25 + textW, top, w - textW - 50, row, { size: 12, color: ice, align: "right" }),
          !active && hit("choose." + i, title, 9, top + 1, w - 18, row - 3)
        ];
      }),
      scene.button("create", words.create, 9, footer, half, bar, small),
      scene.box(w / 2, footer + bar * 0.29, 1, bar * 0.42, { fill: "#E4F1FF30" }),
      scene.button("import", words.import, w - half - 9, footer, half, bar, small)
    ]);
    return ctx.motion.reduced ? panel : tide.rise(panel, 8, 185);
  }

  const menu = state.open;
  return ui.scene([
    scene.image("frostmere", 0, 0, width, height, { fit: "cover", alt: words.art }),
    moving && tide.snow(width, height),
    (!menu || height >= 404) && dock(),
    (!menu || height >= 488) && toolbar(),
    menu && picker()
  ], { width, height, background: "#08152B", play: (menu ? "picker." : "snow.") + (state.replay ?? 0) });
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
