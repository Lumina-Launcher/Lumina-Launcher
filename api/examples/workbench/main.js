// The content API provides filenames, enabled status and sizes, not mod IDs.
// Group only recognizable suffixes. Similar names are a cue to inspect the files.
function family(name) {
  const base = name.toLowerCase().replace(/\.jar(?:\.disabled)?$/, "");
  const stem = base.replace(/ ?\(\d+\)$/, "").replace(/[-_ +]v?\d+\.\d+.*$/, "");
  return stem || base;
}

function line(value) {
  return String(value).replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/gu, " ");
}

function splitName(name, width) {
  // Keep long CJK and Latin filenames readable in the detail view.
  const rows = [""];
  let used = 0;
  for (const ch of line(name)) {
    const advance = /[^\x00-\x7f]/.test(ch) ? 19 : /[WM@]/.test(ch) ? 15 : 11;
    if (used + advance > width) { rows.push(""); used = 0; }
    rows[rows.length - 1] += ch;
    used += advance;
  }
  return rows;
}

/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { state, event, form } = ctx;
  const t = (cn, tw, en) => ctx.t({ "zh-CN": cn, "zh-TW": tw, en });
  const current = ctx.instances.current();
  const tabs = [
    { id: "all", label: t("全部", "全部", "All") },
    { id: "on", label: t("已启用", "已啟用", "Enabled") },
    { id: "off", label: t("已停用", "已停用", "Disabled") },
    { id: "similar", label: t("近似文件名", "相似檔名", "Similar names") }
  ];
  const changed = state.instance !== (current?.id ?? "");
  const action = event.id || "";
  const tab = tabs.find(item => item.id === action);
  const submit = action === "q" || action === "q.submit";
  if (changed || tab || submit || action === "sort" || action === "clear") state.page = 1;
  if (tab) state.tab = tab.id;
  state.instance = current?.id ?? "";
  state.tab ||= "all";
  if (action === "sort") state.bySize = !state.bySize;
  // Keep edits separate from the applied query until Enter or Search.
  if (submit || action === "clear") state.query = action === "clear" ? "" : (form.q || "").trim();
  if (action === "browse") ctx.navigate(current ? "mods" : "home");
  if (action === "list.next") state.page++;
  if (action === "list.prev") state.page--;
  if (event.type === "action") state.replay = (state.replay || 0) + 1;

  /** @type {LuminaContent[]} */
  let mods = [];
  let message = "";
  if (!current) message = t("先在首页选择一个实例。", "請先在首頁選擇實例。", "Select an instance on Home first.");
  else {
    try {
      mods = await ctx.content.list("mods");
    } catch (error) {
      message = error?.code === "too_large"
        ? t("超过 1024 项，请打开模组页。", "超過 1024 項，請開啟模組頁。", "More than 1,024 items. Open Mods to see the list.")
        : t("读取失败，请刷新后重试。", "讀取失敗，請重新整理。", "Could not read this list. Refresh to retry.");
    }
    if (!message && !mods.length)
      message = t("这个实例还没有模组。", "此實例尚無模組。", "No mods in this instance.");
  }

  const groups = new Map();
  for (const mod of mods) {
    const key = family(mod.name);
    groups.set(key, (groups.get(key) || 0) + 1);
  }
  const related = mod => groups.get(family(mod.name)) > 1;
  const words = (state.query || "").toLowerCase().split(/\s+/).filter(Boolean);
  const results = mods.filter(mod => {
    const allowed = state.tab === "similar" ? related(mod) : state.tab === "all" || mod.enabled === (state.tab === "on");
    const name = mod.name.toLowerCase();
    return allowed && words.every(word => name.includes(word));
  });
  results.sort((a, b) => {
    if (state.bySize && a.bytes !== b.bytes) return (b.bytes ?? -1) - (a.bytes ?? -1);
    const left = a.name.toLowerCase(), right = b.name.toLowerCase();
    return left < right ? -1 : left > right ? 1 : 0;
  });
  if (!message && !results.length) message = !state.query && state.tab === "similar"
    ? t("未找到近似文件名。", "未找到相似檔名。", "No similar filenames found.")
    : t("没有匹配项，换个关键词或筛选条件。", "沒有符合項目，請更換關鍵字或篩選條件。", "No matches. Try another name or filter.");
  const pages = Math.max(1, Math.ceil(results.length / 5));
  const page = state.page = Math.max(1, Math.min(pages, state.page || 1));
  const visible = results.slice((page - 1) * 5, page * 5);

  // Resolve a row against the last displayed names, not a possibly reordered directory.
  if (action.startsWith("inspect.") && !changed) state.detail = state.names?.[Number(action.slice(8))] ?? "";
  if (changed || action === "close" || tab || submit || action === "sort" || action === "clear") state.detail = "";
  const detail = state.detail && visible.find(mod => mod.name === state.detail);
  if (!detail) state.detail = "";
  state.names = visible.map(mod => mod.name);
  const on = mods.filter(mod => mod.enabled).length;
  const peak = Math.max(1, ...mods.map(mod => mod.bytes ?? 0));
  const sizeOf = mod => mod.bytes == null ? "—" : ctx.format.bytes(mod.bytes);

  const ratio = ctx.window.width / ctx.window.height;
  const compact = ratio < 1.24;
  const width = compact ? Math.max(480, Math.min(752, Math.round(680 * ratio)))
    : Math.max(900, Math.min(1250, Math.round(Math.max(560, ctx.window.height) * ratio)));
  const height = Math.max(compact ? 680 : 560, Math.min(compact ? 960 : 830, Math.round(width / ratio)));
  const light = ctx.theme === "light";
  const background = light ? "#FCFBF7" : ctx.theme === "oled" ? "#000000" : "#191D21";
  const ink = light ? "#202C36" : "#F6F5EC", muted = light ? "#5F696F" : "#B6B8B6";
  const accent = light ? "#92500D" : "#FFBD62", gold = "#FFBC5C";
  const rule = light ? "#DCDFDC" : "#373C40", paper = light ? "#FFFFFF" : "#242A2F";
  const rail = compact ? width : Math.round(width * 0.298);
  const banner = compact ? 145 : height;
  const left = compact ? 22 : rail + 30, right = width - (compact ? 22 : 30), span = right - left;
  const top = compact ? banner + 18 : 34;
  const bottom = height - (compact ? 60 : 74);
  const area = (x, y, width, height = 40) => ({ x, y, width, height });
  const active = [current?.mcVersion, current?.loader].filter(Boolean).join("  /  ");
  const nav = current ? t("打开模组页", "開啟模組頁", "Open Mods") : t("前往首页", "前往首頁", "Home");
  const caption = (value, x, y, w, h, size = 14, color = muted, weight = 500) =>
    scene.text([...line(value)].slice(0, 200).join(""), x, y, w, h, { size, color, weight });

  const plate = [
    scene.box(0, 0, rail, banner, { fill: "#17212B" }),
    scene.box(25, 27, 16, 3, { fill: gold }),
    caption(current?.name || "Minecraft", 50, 16, rail - (compact ? 200 : 70), 25, 15, "#FFD599", 600),
    caption(ctx.extension.name, 24, 42, rail - (compact ? 180 : 38), 36, compact ? 23 : 27, "#FFFDF4", 680),
    !!active && caption(active, 26, compact ? 77 : 83, rail - (compact ? 178 : 44), 22, 15, "#C3CDD4"),
    scene.image("gear", compact ? width - 151 : 10, compact ? 0 : 109, compact ? 145 : rail - 20,
      compact ? 145 : height - 271, { alt: t("黄铜齿轮", "黃銅齒輪", "Brass gear assembly") }),
    !compact && [
      scene.box(24, height - 143, rail - 48, 1, { fill: "#3F4B55" }),
      caption(on + "  " + tabs[1].label, 24, height - 132, rail / 2 - 22, 30, 15, "#E4EFEF", 600),
      scene.text((mods.length - on) + "  " + tabs[2].label, rail / 2 - 4, height - 132, rail / 2 - 20, 30,
        { size: 15, color: "#CED2D6", align: "right" }),
      scene.progress(on / Math.max(1, mods.length), 24, height - 96, rail - 48, 4, { track: "#53616E", color: gold })
    ],
    scene.button("browse", nav + "  ↗", compact ? 23 : 24, compact ? 104 : height - 74,
      compact ? 143 : rail - 48, compact ? 32 : 42, { fill: gold, color: "#252017", radius: 9, size: 16, weight: 600 })
  ];

  // Reuse widgetKit's interaction contract and replace only the presentation.
  const placeholder = t("输入名称或版本号", "輸入名稱或版本號", "Name or version");
  const [field, search] = widgetKit.sceneSearch(ctx, area(left, top, span - 140, 42), "q", placeholder,
    action === "clear" ? "" : form.q ?? state.query ?? "");
  const toolbar = [
    { ...field, radius: 9, fill: paper, stroke: light ? "#C8C9C0" : "#535B62", color: ink, size: 15, weight: 450 },
    { ...search, radius: 9, size: 15, weight: 530, fill: light ? "#232F39" : gold, color: light ? paper : "#201C14" },
    scene.button("sort", state.bySize ? t("大小 ↓", "大小 ↓", "Size ↓") : t("名称 ↑", "名稱 ↑", "Name ↑"),
      right - 128, top, 128, 42, { stroke: rule, border: 1, radius: 9, fill: background, color: ink, size: 14 }),
    scene.box(left, top + 105, span, 1, { fill: rule }),
    tabs.map(({ id, label }, i) => {
      const x = left + i * (compact ? 95 : 103);
      const w = i === 3 ? 133 : compact ? 92 : 99;
      const selected = state.tab === id;
      return [
        scene.button(id, label, x, top + 57, w, 45, { color: selected ? ink : muted, size: 15,
          weight: selected ? 640 : 480, fill: background, radius: 0 }),
        selected && scene.box(x + 11, top + 103, w - 22, 3, { fill: gold })
      ];
    }),
    !!state.query && !compact && scene.button("clear", t("清空", "清除", "Clear"), right - 84, top + 60, 84, 38,
      { fill: background, color: accent, size: 14, radius: 4 })
  ];
  const head = top + 116;
  const body = head + 39;
  const rowH = Math.floor((bottom - body - 32) / 5);
  const statusX = right - 94, sizeX = statusX - 108;
  const fileX = left + (compact ? 28 : 39);
  const fileEnd = sizeX - (compact ? 0 : 83);
  const noteY = bottom - 34;
  const hint = t("仅按文件名分组，请核对版本。", "僅依檔名分組，請核對版本。", "Grouped by name only. Check versions before making changes.");
  const count = results.length + " / " + mods.length + t(" 个模组", " 個模組", " mods");
  const pager = widgetKit.scenePager(ctx, area(right - 250, bottom, 250), "list", page, pages)
    .map(item => ({ ...item, radius: 9, color: item.enabled ? ink : muted,
      fill: item.kind === "text" ? background : paper, stroke: item.kind === "text" ? background : rule, border: 1 }));

  const rows = [];
  if (visible.length && !detail) {
    const enter = timelineKit.overlay([
      timelineKit.lane("opacity", [[0, 0], [150, 1]]),
      timelineKit.lane("dy", [[0, 9], [90, 2], [185, 0]])
    ]);
    const tracks = timelineKit.cascade(enter, visible.length, 34);
    for (const [i, mod] of visible.entries()) {
      const y = body + i * rowH;
      const layers = [
        scene.box(left, y + rowH - 1, span, 1, { fill: rule }),
        caption(String((page - 1) * 5 + i + 1).padStart(2, "0"), left + 1, y, fileX - left, rowH, 13),
        scene.button("inspect." + i, [...line(mod.name)].slice(0, 200).join(""), fileX - 8, y + 2, fileEnd - fileX + 8, rowH - 4,
          { align: "left", size: compact ? 14 : 17, weight: 540, color: ink, fill: background, radius: 5 }),
        scene.text(sizeOf(mod), sizeX, y, 89, rowH, { align: "right", size: 15, color: muted }),
        scene.circle(statusX + 15, y + rowH / 2, 4, { fill: mod.enabled ? light ? "#258067" : "#63CAAC" : light ? "#9B9B93" : "#969BA2" }),
        caption(tabs[mod.enabled ? 1 : 2].label, statusX + 27, y, 67, rowH, 14, mod.enabled ? light ? "#276454" : "#99DCC9" : muted)
      ];
      if (!compact && mod.bytes !== null) {
        layers.push(...scene.progress(mod.bytes / peak, sizeX - 70, y + Math.floor(rowH / 2) - 2, 64, 5,
          { color: light ? "#D69342" : gold, track: rule }));
      }
      rows.push(timelineKit.apply(layers, layers.map(() => tracks[i]), ctx.motion.reduced));
    }
  }

  const list = [
    caption("#", left + 2, head, 20, 34, 13),
    caption(t("文件名", "檔名", "File name"), fileX, head, fileEnd - fileX, 34, 13),
    scene.text(t("文件大小", "檔案大小", "File size"), sizeX, head, 89, 34, { size: 13, color: muted, align: "right" }),
    caption(t("状态", "狀態", "Status"), statusX + 27, head, 67, 34, 13),
    rows,
    !!message && scene.text(message, left, body + 54, span, 54, { color: muted, align: "center", size: 15 }),
    state.tab === "similar" && !!results.length && caption(hint, left, noteY, span, 34, 13, accent),
    compact && !!state.query
      ? scene.button("clear", t("清空", "清除", "Clear") + "  ·  " + count, left, bottom, span - 256, 40,
          { color: accent, fill: background, align: "left", size: 14 })
      : caption(count, left + 1, bottom, span - 256, 40, 15, muted, 600),
    pager
  ];
  // Show the closest filenames first. When none match, compare the largest other files.
  function inspect(file) {
    const lines = splitName(file.name, span);
    const lineH = Math.min(26, Math.floor((noteY - body - 4) / lines.length));
    const nextY = body + lines.length * lineH + 7;
    const total = mods.reduce((sum, mod) => sum + (mod.bytes ?? 0), 0);
    const share = file.bytes !== null && total > 0 ? file.bytes / total : null;
    const showSize = share !== null && noteY - nextY >= 58;
    const top = showSize ? nextY + 64 : nextY;
    const same = related(file);
    const title = same ? t("近似文件名", "相似檔名", "Similar filenames")
      : t("其他较大的模组文件", "其他較大的模組檔案", "Other large mod files");
    const peers = mods.filter(item => item !== file && (same ? family(item.name) === family(file.name) : item.bytes !== null))
      .sort((a, b) => (b.bytes ?? -1) - (a.bytes ?? -1));
    const n = Math.max(0, Math.min(4, peers.length, Math.floor((noteY - top - 34) / 39)));
    return [
      caption(t("完整文件名", "完整檔名", "Full filename"), left, head, span - 225, 36, 14, accent, 650),
      scene.text([sizeOf(file), tabs[file.enabled ? 1 : 2].label].join("   ·   "), right - 225, head, 225, 36,
        { align: "right", size: 15, color: muted }),
      lines.map((row, i) => caption(row, left, body + i * lineH, span, lineH, 17, ink, 550)),
      showSize && [
        caption(t("已统计的模组大小", "已統計的模組大小", "Known mod size") + "   " + ctx.format.bytes(total),
          left, nextY, span - 172, 29, 14),
        scene.text(t("此文件 ", "此檔案 ", "This file ") + (100 * share).toFixed(1) + "%", right - 172, nextY, 172, 29,
          { size: 14, color: accent, align: "right", weight: 600 }),
        scene.progress(share, left, nextY + 34, span, 5, { color: gold, track: rule })
      ],
      n > 0 && caption(title, left, top, span, 30, 14, muted, 550),
      peers.slice(0, n).map((item, i) => {
        const y = top + 34 + i * 39;
        return [
          scene.box(left, y, span, 1, { fill: rule }),
          caption(item.name, left, y, span - 207, 39, 15, ink),
          scene.text(sizeOf(item), sizeX, y, 89, 39, { color: muted, size: 14, align: "right" }),
          caption(tabs[item.enabled ? 1 : 2].label, statusX + 20, y, 74, 39, 14)
        ];
      }),
      same && caption(hint, left, noteY, span, 34, 13, accent),
      scene.button("close", t("返回列表", "返回清單", "Back to list"), left, bottom, 150, 40,
        { color: ink, fill: paper, stroke: rule, border: 1, radius: 9, size: 14 })
    ];
  }
  return ui.scene([plate, toolbar, detail ? inspect(detail) : list], { width, height, background, play: "rows" + (state.replay || 0) });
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
