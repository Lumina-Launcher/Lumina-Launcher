// A blueprint shares material IDs, names and counts, but not stacking rules or the player's inventory.
// Each row starts at 64. A user can switch to 16 or 1 for exceptions, including modded blocks.
const stackSizes = [64, 16, 1];

function packing(count, size, t) {
  const boxes = Math.floor(count / (27 * size));
  const afterBoxes = count % (27 * size);
  const stacks = size === 1 ? 0 : Math.floor(afterBoxes / size);
  const loose = afterBoxes - stacks * size;
  return [
    boxes && boxes + t(" 盒", " 盒", boxes === 1 ? " box" : " boxes"),
    stacks && stacks + t(" 组", " 組", stacks === 1 ? " stack" : " stacks"),
    loose && loose + t(" 个", " 個", loose === 1 ? " item" : " items")
  ].filter(Boolean).join(" · ");
}

function icon(id) {
  if (id === "minecraft:lantern") return "lantern";
  if (id === "minecraft:oak_planks") return "planks";
  if (id === "minecraft:stone_bricks") return "masonry";
  return "cargo";
}

function clean(value, max = 200) {
  const text = String(value).replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/gu, " ");
  return [...text].slice(0, max).join("");
}

// Keep group headers in the export. If the selection is too large, the UI offers a page export.
function report(rows, header, t) {
  const lines = [header];
  let last = "", length = [...header].length;
  for (const row of rows) {
    const item = (last === row.source ? "" : "\n[" + clean(row.source) + "]\n") +
      (row.done ? "[x] " : "[ ] ") + row.count + " × " + clean(row.name, 1024) + " (" + clean(row.id, 1024) + ")" +
      "\t" + t("每组 ", "每組 ", "Stack size ") + row.size + "\t" + packing(row.count, row.size, t);
    length += [...item].length + 1;
    if (length > 65536) return "";
    lines.push(item);
    last = row.source;
  }
  return lines.join("\n");
}

/** @param {LuminaContext} ctx */
function main(ctx) {
  const t = (cn, tw, en) => ctx.t({ "zh-CN": cn, "zh-TW": tw, en });
  const items = ctx.blueprints.materials();
  const action = ctx.event.type === "action" ? ctx.event.id : "";
  const design = notebook(ctx);
  if (!items.length) {
    ctx.state = {};
    if (action === "blueprints") ctx.navigate("blueprints");
    return introduction(design, t, ctx.extension.name);
  }

  // One digit per row covers three stack sizes and a checkmark. This state lasts only for this visit.
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const reset = ctx.event.type === "open" || ctx.state.total !== total || ctx.state.marks?.length !== items.length;
  if (reset) ctx.state = { total, marks: "0".repeat(items.length), page: 0, source: 0, query: "", pending: false };
  const state = ctx.state;
  const mark = /^(done|stack)\.(\d+)$/.exec(action);
  if (!reset && mark) {
    const row = state.visible[Number(mark[2])];
    if (row && items[row.index]?.id === row.id && items[row.index].count === row.count) {
      const old = Number(state.marks[row.index]);
      const sizeIndex = old % 3;
      const next = mark[1] === "done" ? sizeIndex + (ctx.event.value ? 3 : 0) : old - sizeIndex + (sizeIndex + 1) % 3;
      state.marks = state.marks.slice(0, row.index) + next + state.marks.slice(row.index + 1);
    }
  }

  const groups = new Map();
  let done = 0, slots = 0;
  for (const [index, item] of items.entries()) {
    const source = item.id.split(":")[0];
    if (!groups.has(source)) groups.set(source, []);
    const mark = Number(state.marks[index]);
    const ready = mark >= 3;
    const size = stackSizes[mark % 3];
    if (ready) done++;
    else slots += Math.ceil(item.count / size);
    groups.get(source).push({ ...item, index, source, size, done: ready });
  }
  const sources = ["", ...groups.keys()];
  if (action === "source.prev" || action === "source.next") {
    state.source = (state.source + (action === "source.prev" ? -1 : 1) + sources.length) % sources.length;
    state.page = 0;
  }
  if (action === "pending") {
    state.pending = ctx.event.value === true;
    state.page = 0;
  }
  if (action === "query" || action === "search") {
    state.query = (ctx.form.query || "").trim();
    state.page = 0;
  }
  const source = sources[state.source];
  const all = source ? groups.get(source) : [...groups.values()].flat();
  const query = state.query.toLowerCase();
  const results = all.filter(row => (!state.pending || !row.done) && (!query ||
    row.name.toLowerCase().includes(query) || row.id.toLowerCase().includes(query)));
  const pageSize = design.pageSize;
  const pages = Math.max(1, Math.ceil(results.length / pageSize));
  if (action === "next") state.page++;
  if (action === "back") state.page--;
  const page = state.page = Math.min(pages - 1, Math.max(0, state.page));
  const visible = results.slice(page * pageSize, (page + 1) * pageSize);
  state.visible = visible.map(({ id, count, index }) => ({ id, count, index }));

  const boxNote = t("每个潜影盒按 27 格估算。点击每组数量，可切换 64、16 或 1。",
    "每個界伏盒以 27 格估算。按每組數量，可切換 64、16 或 1。",
    "27 slots per shulker box. Click a stack size to cycle 64, 16 and 1.");
  const header = ctx.extension.name + "  ·  " + results.reduce((sum, row) => sum + row.count, 0) +
    t(" 个方块", " 個方塊", " blocks") + "\n" + boxNote;
  const text = report(results, header, t);
  const save = text ? t("导出清单", "匯出清單", "Export list") : t("导出本页", "匯出本頁", "Export page");
  if (!reset && action === "save" && results.length) {
    ctx.files.exportText(text || report(visible, ctx.extension.name + "  ·  " + (page + 1) + " / " + pages + "\n" + boxNote, t));
  }

  const { width, height, compact, pad, span, right, banner, body, footer, ink, muted, accent, leaf, paper, rule, chip, card } = design;
  // Different materials cannot share a slot. Count slots before combining them into boxes.
  const boxes = Math.ceil(slots / 27);
  const last = slots ? ((slots - 1) % 27) + 1 : 0;
  const mixed = slots ? t("待备 ", "待備 ", "Need ") + slots + t(" 格", " 格", slots === 1 ? " slot" : " slots") +
    "   ·   " + boxes + t(" 盒", " 盒", boxes === 1 ? " box" : " boxes") : t("全部备齐", "全部備齊", "Everything packed");
  const itemCount = total + t(" 个方块", " 個方塊", " blocks");
  const progress = done + " / " + items.length + t(" 种已备齐", " 種已備齊", " types packed");
  const ratio = done / items.length;
  const imageW = compact ? 136 : 206;
  const contentX = compact ? pad : pad + imageW;
  const offset = Math.floor((banner - 148) / 2);
  const runX = compact ? pad : right - 200;
  const gridX = Math.round((contentX + 206 + runX - 170) / 2);
  const grid = !compact && [
    scene.box(gridX - 8, 27 + offset, 176, 68, { fill: "#0E3029", stroke: "#497261", border: 1, radius: 8 }),
    Array.from({ length: 27 }, (_, i) => scene.box(gridX + (i % 9) * 18, 35 + offset + Math.floor(i / 9) * 18, 15, 15,
      { fill: i < last ? "#FFC776" : "#345A4E", radius: 2 })),
    scene.text(t("最后一盒 ", "最後一盒 ", "Last box ") + last + " / 27", gridX - 12, 98 + offset, 184, 24,
      { color: "#D2E3CD", size: 13, weight: 520, align: "center" })
  ];
  const brand = [
    scene.box(0, 0, width, banner, { fill: "#174338" }),
    scene.image("crate", compact ? width - 163 : pad - 6, 3, imageW, compact ? 149 : banner - 4,
      { alt: t("物资箱与灯笼", "物資箱與燈籠", "Supply chest and lantern") }),
    scene.text(ctx.extension.name, contentX, compact ? 8 : 17 + offset, compact ? 266 : gridX - contentX - 10, 43,
      { size: compact ? 27 : 30, color: "#FFF6DE", weight: 660 }),
    scene.text(itemCount, contentX, compact ? 49 : 63 + offset, 222, 25, { size: 16, color: "#D7EACC", weight: 520 }),
    scene.text(mixed, contentX, compact ? 74 : 93 + offset, compact ? 265 : gridX - contentX - 12, 24,
      { size: 15, color: "#FFD69A", weight: 550 }),
    grid,
    scene.text(progress, runX, compact ? 100 : 36 + offset, compact ? 240 : 200, 26,
      { size: 15, color: "#FFF7DB", weight: 600, align: compact ? "left" : "right" }),
    scene.progress(ratio, runX, compact ? 131 : 74 + offset, compact ? 236 : 200, 7, { track: "#466A59", color: "#FFCE7D", radius: 4 }),
    !compact && scene.text(t("勾选进度仅保留到离开本页", "勾選進度僅保留至離開本頁", "Checks reset on exit"),
      right - 216, 89 + offset, 216, 25, { size: 13, color: "#C1D8C7", align: "right" })
  ];

  const helper = (id, label, x, y, w, enabled = true) => scene.button(id, label, x, y, w, 36,
    { enabled, fill: chip, color: ink, radius: 7, size: 14, weight: 550 });
  const sourceName = groups.size === 1 ? sources[1] : source || t("全部来源", "全部來源", "All sources");
  const sourceCount = all.reduce((sum, item) => sum + item.count, 0);
  const toolY = banner + 17;
  const sourceY = compact ? toolY + 46 : toolY;
  const toggler = 158;
  const groupW = compact ? span - toggler - 6 : Math.min(320, span * 0.39);
  const inputX = compact ? pad : pad + groupW + 10;
  const inputW = compact ? span - 87 : right - inputX - 263;
  const tools = [
    groups.size > 1 && [
      helper("source.prev", "‹", pad, sourceY, 35),
      helper("source.next", "›", pad + groupW - 35, sourceY, 35)
    ],
    scene.text(clean(sourceName + (source || groups.size === 1 ? "   ·   " + sourceCount : "   ·   " + groups.size)),
      pad + (groups.size > 1 ? 40 : 2), sourceY, groupW - (groups.size > 1 ? 80 : 4), 36,
      { color: ink, size: 15, weight: 600, align: groups.size > 1 ? "center" : "left" }),
    scene.input("query", t("按名称或 ID 查找", "依名稱或 ID 尋找", "Name or block ID"), inputX, toolY, inputW, 36,
      { color: ink, fill: card, stroke: rule, border: 1, radius: 7, size: 14, value: ctx.form.query ?? state.query }),
    helper("search", t("查找", "搜尋", "Search"), inputX + inputW + 7, toolY, 80),
    scene.toggle("pending", t("只看未齐", "只看未齊", "Still needed"), state.pending, right - toggler, sourceY, toggler, 36,
      { color: accent, fill: paper, stroke: leaf, size: 15, weight: 550 })
  ];

  const line = body - 31;
  const doneX = right - 120;
  const packX = doneX - (compact ? 0 : Math.min(260, span * 0.25));
  const stackX = compact ? doneX - 81 : packX - 102;
  const countX = stackX - (compact ? 94 : 116);
  const label = (text, x, w) => scene.text(text, x, line, w, 30, { size: 13, color: muted, weight: 500 });
  const columns = [
    label(t("材料", "材料", "Material"), pad + 3, 140),
    scene.text(t("所需数量", "所需數量", "Quantity"), countX, line, 80, 30,
      { color: muted, size: 13, align: "right" }),
    scene.text(t("每组", "每組", "Per stack"), stackX, line, 68, 30, { color: muted, size: 13, align: "center" }),
    !compact && label(t("估算装箱", "預估裝箱", "Packing estimate"), packX, 183),
    label(t("收集进度", "收集進度", "Collection"), doneX + 8, 112),
    scene.box(pad, body - 1, span, 1, { fill: rule })
  ];
  const rowH = Math.floor((footer - 17 - body) / Math.max(visible.length, 3));
  const entries = visible.map((row, i) => {
    const y = body + rowH * i;
    const mid = y + Math.floor(rowH / 2);
    const titleX = pad + (compact ? 45 : 68);
    const size = compact ? 37 : Math.min(55, rowH - 12);
    const pack = packing(row.count, row.size, t);
    const toggle = row.done ? t("已备齐", "已備齊", "Ready") : t("未备齐", "未備齊", "Needed");
    const nameY = compact ? mid - 29 : mid - 25;
    return [
      row.done && scene.box(pad, y + 1, span, rowH - 2, { fill: leaf + "10" }),
      scene.image(icon(row.id), pad + 1, mid - Math.floor(size / 2), size, size, { alt: clean(row.name) }),
      scene.text(clean(row.name), titleX, nameY, countX - titleX + 4, 26,
        { size: compact ? 15 : 17, color: row.done ? muted : ink, weight: 600 }),
      !compact && scene.text(clean(row.id), titleX, mid, countX - titleX + 8, 21, { size: 13, color: muted }),
      scene.text(row.count, countX - 2, compact ? nameY : mid - 17, 82, 32,
        { color: ink, size: 18, weight: 600, align: "right" }),
      scene.button("stack." + i, String(row.size) + "  ↻", stackX, compact ? mid - 30 : mid - 16, 68, 32,
        { fill: chip, color: accent, size: 15, radius: 6, weight: 600 }),
      scene.text(pack, compact ? titleX : packX, compact ? mid + 4 : mid - 15, compact ? doneX - titleX : doneX - packX, 30,
        { color: compact ? muted : ink, size: 15 }),
      scene.toggle("done." + i, toggle, row.done, doneX, mid - 18, 120, 36,
        { fill: paper, stroke: leaf, color: row.done ? accent : muted, size: 14, weight: 550 }),
      scene.box(pad, y + rowH - 1, span, 1, { fill: rule })
    ];
  });

  const empty = !results.length && scene.text(
    state.pending && all.every(item => item.done)
      ? t("这批材料已备齐。", "這批材料已備齊。", "All supplies in this group are packed.")
      : t("没有匹配的材料。", "沒有符合的材料。", "No matching materials."),
    pad, body + 64, span, 44, { color: muted, align: "center", size: 17 });
  const foot = [
    scene.text(boxNote, pad, footer, compact ? span : span - 155, 24, { size: 13, color: muted }),
    compact && scene.text(t("离开本页会清除勾选，请先导出。", "離開本頁會清除勾選，請先匯出。", "Export before leaving. Checks reset when you leave."),
      pad, footer + 23, span, 24, { size: 13, color: muted }),
    scene.button("save", save, right - 148, compact ? footer + 57 : footer + 10, 148, 40,
      { color: "#FFF4DB", fill: "#20634C", enabled: !!results.length, radius: 8, size: 15, weight: 620 }),
    pages > 1 && [
      helper("back", t("上页", "上頁", "Previous"), pad, footer + (compact ? 58 : 32), 85, page > 0),
      scene.text((page + 1) + " / " + pages, pad + 88, footer + (compact ? 58 : 32), 90, 36,
        { color: muted, align: "center", size: 14 }),
      helper("next", t("下页", "下頁", "Next"), pad + 181, footer + (compact ? 58 : 32), 85, page + 1 < pages)
    ],
    pages === 1 && scene.text(results.length + " / " + items.length + t(" 种材料", " 種材料", " material types"),
      pad, footer + (compact ? 57 : 29), 240, 36, { size: 14, color: accent, weight: 550 })
  ];
  return ui.scene([brand, tools, columns, entries, empty, foot], { width, height, background: paper });
}

/** @param {LuminaContext} ctx */
function notebook(ctx) {
  const ratio = ctx.window.width / ctx.window.height;
  const compact = ratio < 1.22;
  const width = compact ? Math.max(500, Math.min(752, Math.round(752 * ratio))) : Math.max(900, Math.min(1220, Math.round(Math.max(560, ctx.window.height) * ratio)));
  const height = Math.max(compact ? 752 : 560, Math.min(compact ? 960 : 810, Math.round(width / ratio)));
  const pad = compact ? 20 : 32;
  const banner = compact ? 157 : Math.max(148, Math.min(172, Math.round(height * 0.25)));
  const body = banner + (compact ? 145 : 105);
  const footer = height - (compact ? 118 : 92);
  const pageSize = Math.max(3, Math.floor((footer - body - 17) / (compact ? 84 : 65)));
  const light = ctx.theme === "light";
  return {
    width, height, compact, pad, span: width - pad * 2, right: width - pad, banner, body, footer, pageSize,
    ink: light ? "#28382E" : "#F4F2E3", muted: light ? "#636C62" : "#B9C3B7",
    accent: light ? "#1A684C" : "#ACDBAC", leaf: light ? "#2B805F" : "#81D49B",
    paper: light ? "#FCFBF3" : ctx.theme === "oled" ? "#000000" : "#151F1C",
    card: light ? "#FFFEFC" : "#1F2C26", rule: light ? "#D6DBCC" : "#36483F",
    chip: light ? "#E6EEE0" : "#293930"
  };
}

function introduction(design, t, title) {
  const { width, height, compact, pad, span, paper, ink, muted } = design;
  const x = compact ? pad : Math.round(width * 0.48);
  const y = compact ? Math.round(height * 0.5) : Math.round(height / 2) - 94;
  const w = compact ? span : width - pad - x;
  return ui.scene([
    scene.image("crate", compact ? pad : 20, compact ? 16 : 20, compact ? span : x - 60, compact ? y - 24 : height - 40,
      { alt: t("物资箱与灯笼", "物資箱與燈籠", "Supply chest and lantern") }),
    scene.text(title, x, y, w, 48, { color: ink, size: 32, weight: 700 }),
    scene.text(t("先在蓝图中打开材料清单。", "請在藍圖中開啟材料清單。", "Open a blueprint’s materials first."),
      x, y + 62, w, 28, { color: muted, size: 17 }),
    scene.text(t("再从顶部导航进入备料清单。", "再從頂端導覽列進入備料清單。", "Then choose Build supplies from the top bar."),
      x, y + 92, w, 28, { color: muted, size: 17 }),
    scene.button("blueprints", t("打开蓝图", "開啟藍圖", "Open blueprints"), x, y + 150, 188, 44,
      { color: "#FFF4DB", fill: "#20634C", radius: 8, size: 16 })
  ], { width, height, background: paper });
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
