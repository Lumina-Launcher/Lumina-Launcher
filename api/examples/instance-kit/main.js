/** @type {LuminaContentKind[]} */
const folders = ["mods", "resourcepacks", "shaderpacks", "worlds"];
const pageSize = 6;

/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { event, form } = ctx;
  const t = (en, cn, tw) => ctx.t({ en, "zh-CN": cn, "zh-TW": tw });
  const names = {
    mods: t("Mods", "模组", "模組"),
    resourcepacks: t("Resource packs", "资源包", "資源包"),
    shaderpacks: t("Shaders", "光影", "光影"),
    worlds: t("Worlds", "存档", "存檔")
  };
  const current = ctx.instances.current();
  const id = current?.id ?? "";
  // A click on the previous instance must never launch or export the next one.
  const reset = event.type === "open" || id !== ctx.state.id;
  if (reset) ctx.state = { id, kind: "mods", query: "", disabled: false, page: 0, listPage: 0 };
  const state = ctx.state;
  const action = !reset && event.type === "action" ? event.id : "";
  if (action === "home") ctx.navigate("home");
  if (action === "instances") state.list = true;
  if (action === "back") state.list = false;
  const layout = design(ctx);
  if (!current || state.list) return instanceList(layout, t, state, action, current, ctx.instances.list());

  if (action === "launch" && !current.running) ctx.game.launch();
  if (action === "overview" || action === "mods") ctx.navigate(action);
  const tab = folders.find(kind => action === "tab." + kind);
  const filter = tab || ["query", "filter", "disabled", "clear"].includes(action);
  if (action === "changes") state.compare = !state.compare;
  if (filter) {
    if (tab) state.kind = tab;
    state.query = action === "clear" ? "" : line(form.query ?? state.query, 255);
    if (action === "disabled") state.disabled = event.value === true;
    if (action === "clear") state.disabled = false;
    state.page = 0;
  }
  const kind = state.kind;
  const rescan = reset || action === "refresh" || event.type === "refresh";
  const paging = action === "prev" || action === "next";

  async function read(folder) {
    try {
      const files = await ctx.content.list(folder);
      state.counts[folder] = { total: files.length, disabled: files.filter(file => !file.enabled).length };
      return files;
    } catch (error) {
      state.counts[folder] = { error: error.code === "too_large" ? "size" : "read" };
      return null;
    }
  }

  // Four folders use all four requests. Reserve part of the 64 KiB state for
  // the current page, filters and counts. Large folders are re-read one at a time.
  let files;
  if (rescan) {
    const previous = state.cache || {};
    state.comparisons = {};
    state.rescanned = !reset;
    state.cache = {};
    state.counts = {};
    state.page = 0;
    let room = 44 * 1024;
    for (const folder of [kind, ...folders.filter(key => key !== kind)]) {
      const items = await read(folder);
      if (folder === kind) files = items;
      if (items) {
        if (previous[folder]) state.comparisons[folder] = compare(previous[folder], items);
        const size = jsonBytes(items);
        if (size <= room) {
          state.cache[folder] = items;
          room -= size;
        }
      }
    }
  } else {
    files = state.cache[kind];
    if (!files && (filter || paging) && !state.counts[kind].error) files = await read(kind);
  }

  const summary = state.counts[kind];
  let matches;
  if (files) {
    const query = state.query.toLowerCase();
    matches = files.filter(file => (!state.disabled || !file.enabled) && file.name.toLowerCase().includes(query));
    state.matches = matches.length;
    state.page = pageIndex(state.page, action, matches.length);
    state.visible = matches.slice(state.page * pageSize, (state.page + 1) * pageSize);
  } else if (summary.error) {
    state.visible = [];
    state.matches = state.page = 0;
  }

  const title = t("Instance check", "实例预检", "實例預檢");
  const subtitle = line(current.name, 200);
  const total = folder => state.counts[folder].total ?? "—";
  const itemStatus = file => !file.enabled ? t("Disabled", "已禁用", "已停用")
    : kind === "worlds" ? t("Saved", "已保存", "已儲存") : t("Enabled", "已启用", "已啟用");
  const size = file => file.bytes == null ? t("Folder", "文件夹", "資料夾") : fileSize(file.bytes);
  const diff = state.comparisons[kind];
  if (!diff) state.compare = false;
  const pageOnly = !state.cache[kind];
  const canExport = state.matches > 0;
  if (action === "export" && canExport && !state.compare) {
    // The button explicitly says "Export page" when the full folder didn't fit.
    const items = pageOnly ? state.visible : matches;
    ctx.files.exportText([
      title + " · " + subtitle,
      [line(current.mcVersion), line(current.loader)].join(" · "),
      folders.map(key => names[key] + " " + total(key)).join(" · "),
      names[kind] + (pageOnly ? " · " + pageNumber(state.page, state.matches) : ""),
      ...items.map(file => [line(file.name), size(file), itemStatus(file)].join("\t"))
    ].join("\n"));
  }

  const { width, height, compact, pad, right, span, sky, body, rowH, footer, ink, muted, positive, amber,
    accent, border, fill, paper, backdrop, tabH, background } = layout;
  const navLink = (label, actionId, x, w) => scene.button(actionId, label, x, sky - 48, w, 34,
    { fill: "#1C2845DB", stroke: "#EDF2FF45", border: 1, color: "#FFFFFF", radius: 8, size: 14, weight: 540 });
  const runLabel = current.running ? t("Running", "运行中", "執行中") : t("Launch", "启动游戏", "啟動遊戲");
  const runW = compact ? 91 : 120;
  const links = compact ? Math.floor((span - runW - 18) / 3) : 104;
  const profile = [line(current.mcVersion), !current.loader || current.loader === "Vanilla" ? t("Vanilla", "原版", "原版") : line(current.loader)].join("    /    ");
  const hero = [
    backdrop(title, subtitle, profile),
    scene.button("launch", runLabel, pad, sky - 48, runW, 34,
      { enabled: !current.running, fill: "#FFD29C", color: "#202640", radius: 8, size: 15, weight: 700 }),
    navLink(t("Overview", "实例概览", "實例總覽"), "overview", pad + runW + 6, links),
    navLink(t("Mods", "管理模组", "管理模組"), "mods", pad + runW + links + 12, links),
    navLink(t("Instances", "实例列表", "實例清單"), "instances", pad + runW + 2 * links + 18, links)
  ];

  // Both views use the same tabs. A rescan compares whole folders, independent of search.
  const selected = folders.indexOf(kind);
  const column = Math.floor(span / folders.length);
  const showDiff = !!state.compare && !!diff;
  const tabs = [
    scene.box(pad, sky + tabH - 1, span, 1, { fill: border }),
    folders.map((key, i) => {
      const name = compact && key === "resourcepacks" ? t("Packs", "资源包", "資源包") : names[key];
      return scene.button("tab." + key, name + "   " + total(key), pad + column * i, sky, column, tabH - 2,
        { fill: background, color: selected === i ? accent : muted, weight: selected === i ? 700 : 500,
          radius: 0, size: compact ? 14 : 16 });
    }),
    scene.box(pad + selected * column + 8, sky + tabH - 3, column - 16, 3, { fill: accent, radius: 1 })
  ];
  const toolY = sky + tabH + 11;
  const queryW = compact ? span - 156 : span - 605;
  const after = compact ? pad : pad + queryW + 160;
  const toolY2 = compact ? toolY + 43 : toolY;
  const button = (id, label, x, y, w, active = false, enabled = true) => scene.button(id, label, x, y, w, 34,
    { fill: active ? accent : fill, color: active ? paper : ink, radius: 8, weight: active ? 650 : 550, size: 14, enabled });
  const controls = [
    !showDiff && [
      scene.input("query", t("File or folder name", "文件或文件夹名称", "檔案或資料夾名稱"), pad, toolY, queryW, 34,
        { color: ink, fill: background, stroke: border, border: 1, radius: 8, size: 14,
          value: reset || filter ? state.query : form.query ?? state.query }),
      button("filter", t("Search", "查找", "搜尋"), pad + queryW + 7, toolY, 75),
      scene.button("clear", t("Clear", "清空", "清除"), pad + queryW + 87, toolY, 64, 34,
        { fill: background, color: muted, radius: 4, size: 14, weight: 500 }),
      scene.toggle("disabled", t("Disabled only", "只看已禁用", "僅看已停用"), state.disabled, after, toolY2, 157, 34,
        { fill: background, stroke: accent, color: ink, size: 14, radius: 4 })
    ],
    showDiff && [
      scene.text(t("Since the previous scan", "与上次扫描相比", "與上次掃描相比"), pad, toolY,
        compact ? 190 : 216, 34, { size: 16, color: ink, weight: 650 }),
      scene.text("+" + diff.added + "     −" + diff.removed + "     " + t("Changed", "变更", "變更") + " " + diff.edited,
        pad + (compact ? 192 : 222), toolY, 198, 34, { color: muted, size: 15, weight: 550 })
    ],
    button("refresh", t("Rescan", "重新扫描", "重新掃描"), right - 237, toolY2, 97),
    button("changes", showDiff ? t("Back to files", "返回文件", "返回檔案") :
      t("Changes", "变动", "變動") + (diff ? "  " + diff.total : "  —"), right - 133, toolY2, 133, showDiff || !!diff?.total, !!diff)
  ];

  function folderMessage() {
    if (summary.error) return summary.error === "size"
      ? t("Too many items in this folder. Reduce the list and rescan.", "目录过大，请减少项目后重新扫描。", "目錄過大，請減少項目後重新掃描。")
      : t("Couldn’t read this folder. Check the instance and rescan.", "读取失败，请检查实例后重新扫描。", "讀取失敗，請檢查實例後重新掃描。");
    if (!state.matches) return summary.total
      ? t("No matches. Clear the filters to see all items.", "没有匹配项。清空筛选即可查看全部。", "沒有符合的項目。清除篩選即可查看全部。")
      : t("This folder is empty.", "此目录为空。", "這個資料夾是空的。");
    return "";
  }
  const message = showDiff ? (diff.total ? "" : t("No changes to names, sizes or enabled states.", "名称、大小和启用状态未变。", "名稱、大小和啟用狀態未變。")) : folderMessage();
  const changeNames = {
    added: t("Added", "新增", "新增"), removed: t("Removed", "移除", "移除"),
    size: t("Size changed", "大小改变", "大小改變"), on: t("Enabled", "已启用", "已啟用"),
    off: t("Disabled", "已停用", "已停用"), both: t("State & size", "状态及大小", "狀態及大小")
  };
  const changes = showDiff && diff.rows.map(([name, code], i) => row(layout, body + rowH * i, name, "", changeNames[code],
    code === "added" || code === "on" ? positive : amber, false));
  const filesShown = !showDiff && state.visible.map((file, i) =>
    row(layout, body + rowH * i, file.name, size(file), itemStatus(file), file.enabled ? positive : amber, file.bytes == null));

  const note = !diff && state.rescanned && !summary.error
    ? t("No previous snapshot for this folder.", "本目录没有可比较的旧清单。", "本目錄沒有可比較的舊清單。")
    : !state.rescanned && !summary.error
      ? t("Rescan to compare changes.", "重新扫描可对比变动。", "重新掃描可比對變動。") : "";
  const caution = t("Compared by name, status and size.", "仅比较名称、启用状态和文件大小。", "僅比對名稱、啟用狀態及檔案大小。");
  const matchesText = state.matches + " / " + total(kind);
  const exportLabel = pageOnly ? t("Export page", "导出本页", "匯出本頁") : t("Export results", "导出结果", "匯出結果");
  const footerContent = showDiff
    ? [scene.text(caution, pad, footer, span - 126, 34, { color: muted, size: 14 }),
       !!diff.total && scene.text(diff.rows.length + " / " + diff.total, right - 120, footer, 120, 34, { color: muted, size: 14, align: "right" })]
    : [button("export", exportLabel, pad, footer, 134, true, canExport),
       scene.text(matchesText, pad + 150, footer, 100, 34, { color: muted, size: 14, weight: 550 }),
       !!note && scene.text(note, compact ? pad : pad + 243, compact ? footer + 35 : footer, compact ? span : span - 492, 32,
         { color: muted, size: 13 }),
       state.matches > pageSize && pager(layout, t, state.page, state.matches)];
  return ui.scene([
    hero, tabs, controls,
    scene.box(pad, body - 1, span, 1, { fill: border }),
    changes, filesShown,
    !!message && scene.text(message, pad, body + 58, span, 54, { color: muted, align: "center", size: 15 }),
    footerContent
  ], { width, height, background });
}

// A changed name appears as one removal and one addition. File contents are never read.
// Keep exact totals and a bounded sample per folder, even with long UTF-8 filenames.
function compare(previous, current) {
  /** @type {string[][]} */
  const rows = [];
  const diff = { added: 0, removed: 0, edited: 0, total: 0, rows };
  const before = new Map(previous.map(file => [file.name, file]));
  let room = 1900;
  function record(name, code) {
    diff.total++;
    if (code === "added") diff.added++;
    else if (code === "removed") diff.removed++;
    else diff.edited++;
    if (diff.rows.length >= pageSize || room <= 0) return;
    const row = [name, code];
    room -= jsonBytes(row) + 1;
    if (room >= 0) diff.rows.push(row);
  }
  for (const file of current) {
    const old = before.get(file.name);
    before.delete(file.name);
    if (!old) record(file.name, "added");
    else if (old.enabled !== file.enabled)
      record(file.name, old.bytes !== file.bytes ? "both" : file.enabled ? "on" : "off");
    else if (old.bytes !== file.bytes) record(file.name, "size");
  }
  for (const name of before.keys()) record(name, "removed");
  return diff;
}

/** @param {LuminaContext} ctx */
function design(ctx) {
  const ratio = ctx.window.width / ctx.window.height, compact = ratio < 1.23;
  const width = compact ? Math.max(480, Math.min(748, Math.round(710 * ratio))) : Math.max(900, Math.min(1280, Math.round(Math.max(560, ctx.window.height) * ratio)));
  const height = Math.max(compact ? 710 : 560, Math.min(compact ? 960 : 820, Math.round(width / ratio)));
  const artwork = Math.round(width * 281 / 1512);
  const sky = compact ? artwork + 58 : Math.min(artwork, Math.round(height * 0.316));
  const pad = compact ? 18 : 32;
  const right = width - pad, span = right - pad;
  const tabH = compact ? 47 : 51;
  const body = sky + tabH + (compact ? 99 : 56);
  const footer = height - (compact ? 75 : 56);
  const rowH = Math.floor((footer - body - 16) / pageSize);
  const light = ctx.theme === "light";
  const ink = light ? "#1F3049" : "#EFF0F7", muted = light ? "#5F6D81" : "#BCC6D8";
  const positive = light ? "#26715F" : "#85D5B7", amber = light ? "#A74C1F" : "#F7B985";
  const accent = light ? "#324C78" : "#FED4A9", paper = light ? "#FFFFFF" : "#202738";
  const background = light ? "#FEFEFF" : ctx.theme === "oled" ? "#000000" : "#111825";
  const fill = light ? "#EDF1F8" : "#252E40", border = light ? "#DFE4EC" : "#303D53";

  function backdrop(title, name, sub) {
    const artH = compact ? artwork : sky;
    const offset = Math.max(0, Math.round((sky - 167) * 0.4));
    return [
      scene.box(0, 0, width, sky, { fill: "#151F39" }),
      scene.image("ridge", 0, 0, width, artH, { fit: "cover", alt: ctx.t({
        en: "Sunrise over a lookout tower", "zh-CN": "日出时的瞭望塔", "zh-TW": "日出時的瞭望塔"
      }) }),
      scene.text(line(title, 140), pad, compact ? 6 : 12 + offset, width * 0.4, 22, { size: 14, color: "#FFDBB6", weight: 600 }),
      scene.text(line(name, 156), pad, compact ? 26 : 36 + offset, width * 0.46, compact ? 31 : 40,
        { color: "#FFFFFF", size: compact ? 24 : 34, weight: 680 }),
      !!sub && scene.text(line(sub, 180), pad, compact ? 58 : 77 + offset, width * 0.48, 23,
        { size: compact ? 14 : 15, color: "#D8E0FF" })
    ];
  }
  return { width, height, compact, pad, right, span, sky, body, rowH, footer, ink, muted, positive, amber, accent, border,
    fill, paper, backdrop, tabH, background };
}

function row(layout, y, name, info, status, color, folder) {
  const { compact, pad, right, span, rowH, border, ink, muted } = layout;
  const x = pad + 5, middle = y + Math.floor(rowH / 2);
  const infoWidth = info ? 100 : 0;
  const end = right - (compact ? 108 : 132);
  const icon = folder
    ? scene.polygon([[x, middle - 6], [x + 6, middle - 6], [x + 8, middle - 3], [x + 16, middle - 3],
        [x + 16, middle + 6], [x, middle + 6]], { fill: "#CF9358" })
    : [scene.polygon([[x + 1, middle - 8], [x + 9, middle - 8], [x + 14, middle - 3], [x + 14, middle + 8],
        [x + 1, middle + 8]], { fill: "#8BA0BC" }),
       scene.polygon([[x + 9, middle - 8], [x + 14, middle - 3], [x + 9, middle - 3]], { fill: "#EDF2FA" }),
       scene.box(x + 4, middle + 2, 7, 1, { fill: "#EDF2FA" })];
  return [
    icon,
    scene.text(line(name, 200), x + 28, y, end - infoWidth - x - 34, rowH, { color: ink, weight: 530, size: compact ? 15 : 16 }),
    !!info && scene.text(line(info, 120), end - infoWidth, y, infoWidth, rowH, { color: muted, align: "right", size: compact ? 14 : 15 }),
    scene.text(status, end + 4, y, right - end - 8, rowH, { color, align: "right", size: compact ? 14 : 15, weight: 500 }),
    scene.box(pad, y + rowH - 1, span, 1, { fill: border })
  ];
}

function instanceList(layout, t, state, action, current, instances) {
  const { width, height, compact, sky, pad, right, span, rowH, body, footer, background, backdrop, accent, muted } = layout;
  state.listPage = pageIndex(state.listPage, action, instances.length);
  const from = state.listPage * pageSize;
  const title = t("Instances", "实例列表", "實例清單");
  const hint = t("Choose an instance on Home, then reopen this checklist.",
    "请在首页选择实例，再打开预检清单。", "請在首頁選擇實例，再開啟預檢清單。");
  const listY = sky + 73;
  const entries = instances.slice(from, from + pageSize).map((item, i) => {
    const active = item.id === current?.id;
    const status = active ? t("Current", "当前", "目前") : item.running ? t("Running", "运行中", "執行中") : t("Idle", "未启动", "未啟動");
    return row(layout, listY + i * rowH, item.name, item.mcVersion, status, active ? accent : muted, true);
  });
  return ui.scene([
    backdrop(t("Instance check", "实例预检", "實例預檢"), title, ""),
    scene.button("home", t("Go to Home", "前往首页", "前往首頁"), pad, sky - 48, 134, 34,
      { fill: "#FFD29C", color: "#202640", radius: 8, size: 15 }),
    !!current && scene.button("back", t("Back to checklist", "返回清单", "返回清單"), pad + 146, sky - 48, 180, 34,
      { fill: "#1C2845DB", stroke: "#EDF2FF45", border: 1, color: "#FFFFFF", radius: 8, size: 15 }),
    scene.text(hint, pad, sky + 10, span, 48, { color: muted, size: 15 }),
    entries,
    !instances.length && scene.text(t("No instances yet.", "还没有实例。", "還沒有實例。"), pad, body, span, 42,
      { color: muted, align: "center", size: 17 }),
    instances.length > pageSize && pager(layout, t, state.listPage, instances.length)
  ], { title, width, height, background });
}

function pager(layout, t, page, count) {
  const { compact, right, footer, fill, ink, muted } = layout;
  const w = compact ? 79 : 90;
  const style = { fill, color: ink, radius: 8, size: 14, weight: 550 };
  return [
    scene.button("prev", t("Previous", "上一页", "上一頁"), right - 2 * w - 68, footer, w, 34, { ...style, enabled: page > 0 }),
    scene.text(pageNumber(page, count), right - w - 68, footer, 68, 34, { color: muted, size: 14, align: "center" }),
    scene.button("next", t("Next", "下一页", "下一頁"), right - w, footer, w, 34, { ...style, enabled: (page + 1) * pageSize < count })
  ];
}

function pageIndex(page, action, count) {
  const step = action === "next" ? 1 : action === "prev" ? -1 : 0;
  return Math.max(0, Math.min(page + step, Math.ceil(count / pageSize) - 1));
}

function pageNumber(page, count) {
  return (page + 1) + " / " + Math.ceil(count / pageSize);
}

function fileSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KiB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MiB";
}

function line(value, max = 255) {
  const text = String(value ?? "").replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/gu, " ");
  return Array.from(text.trim()).slice(0, max).join("");
}

// QuickJS has no browser TextEncoder. Account for UTF-8 names, including emoji.
function jsonBytes(value) {
  let size = 0;
  for (const ch of JSON.stringify(value)) {
    const n = ch.codePointAt(0) ?? 0;
    size += n <= 127 ? 1 : n <= 2047 ? 2 : n <= 65535 ? 3 : 4;
    if (size > 44 * 1024) break;
  }
  return size;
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
