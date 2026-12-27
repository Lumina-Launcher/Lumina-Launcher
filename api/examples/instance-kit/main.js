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
  if (!current || state.list) return instanceList(t, state, action, current, ctx.instances.list());

  if (action === "launch" && !current.running) ctx.game.launch();
  if (action === "overview" || action === "mods") ctx.navigate(action);
  const tab = folders.find(kind => action === "tab." + kind);
  const filter = tab || ["query", "filter", "disabled", "clear"].includes(action);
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
    state.cache = {};
    state.counts = {};
    state.page = 0;
    let room = 44 * 1024;
    for (const folder of [kind, ...folders.filter(key => key !== kind)]) {
      const items = await read(folder);
      if (folder === kind) files = items;
      if (items) {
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
  const pageOnly = !state.cache[kind];
  const canExport = state.matches > 0;
  if (action === "export" && canExport) {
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

  /** @type {(LuminaCell | LuminaCell[])[]} */
  const rows = [
    ui.row(
      ui.metric(t("Version", "游戏版本", "遊戲版本"), line(current.mcVersion, 96)),
      ui.metric(t("Loader", "加载器", "載入器"), line(current.loader, 96) || t("Vanilla", "原版", "原版")),
      ui.metric(t("Disabled here", "当前分类已禁用", "目前分類已停用"), summary.disabled ?? "—", summary.disabled ? "warning" : "normal")
    ),
    ui.row(
      ui.button("launch", current.running ? t("Running", "运行中", "執行中") : t("Launch", "启动游戏", "啟動遊戲"), "primary", !current.running),
      ui.button("overview", t("Overview", "实例概览", "實例總覽")),
      ui.button("mods", t("Manage mods", "管理模组", "管理模組")),
      ui.button("instances", t("Instances", "实例列表", "實例清單"))
    ),
    ui.divider(),
    ui.row(...folders.map(key => ui.button("tab." + key, names[key] + " · " + total(key), key === kind ? "primary" : "secondary"))),
    ui.row(ui.span(ui.input("query", t("File or folder name", "文件或文件夹名称", "檔案或資料夾名稱"), state.query), 3),
      ui.button("filter", t("Search", "查找", "搜尋")), ui.button("clear", t("Clear", "清空", "清除"))),
    ui.row(
      ui.toggle("disabled", t("Disabled only", "只看已禁用", "僅看已停用"), state.disabled),
      ui.button("refresh", t("Rescan", "重新扫描", "重新掃描")),
      ui.button("export", pageOnly ? t("Export page", "导出本页", "匯出本頁") : t("Export results", "导出结果", "匯出結果"), "secondary", canExport)
    )
  ];
  if (summary.error) {
    rows.push(ui.text(summary.error === "size"
      ? t("Too many items in this folder. Reduce the list and rescan.", "此目录的清单过大，请减少项目后重新扫描。", "此目錄的清單過大，請減少項目後重新掃描。")
      : t("Couldn’t read this folder. Check the instance and rescan.", "无法读取此目录，请检查实例后重新扫描。", "無法讀取此目錄，請檢查實例後重新掃描。"), "warning"));
  } else if (!state.matches) {
    rows.push(ui.text(summary.total
      ? t("No matches. Clear the filters to see all items.", "没有匹配项。清空筛选即可查看全部。", "沒有符合的項目。清除篩選即可查看全部。")
      : t("This folder is empty.", "此目录为空。", "這個資料夾是空的。"), "muted"));
  } else {
    rows.push(ui.text(names[kind] + " · " + state.matches + " / " + summary.total, "muted"));
    for (const file of state.visible) {
      rows.push(ui.row(ui.span(ui.text(line(file.name)), 4), ui.text(size(file), "muted"),
        ui.badge(itemStatus(file), file.enabled ? "success" : "warning")));
    }
    if (state.matches > pageSize) rows.push(pager(t, state.page, state.matches));
  }
  return ui.page(title, rows, { subtitle, width: 880, gap: 8, motion: "slide", duration: 150 });
}

function instanceList(t, state, action, current, instances) {
  state.listPage = pageIndex(state.listPage, action, instances.length);
  /** @type {(LuminaCell | LuminaCell[])[]} */
  const rows = [ui.text(t("Choose an instance on Home, then reopen this checklist.",
    "请在首页选择实例，再打开预检清单。", "請在首頁選擇實例，再開啟預檢清單。"), "muted")];
  const from = state.listPage * pageSize;
  for (const item of instances.slice(from, from + pageSize)) {
    const active = item.id === current?.id;
    rows.push(ui.row(ui.span(ui.text(line(item.name)), 2), ui.text(line(item.mcVersion), "muted"),
      ui.badge(active ? t("Current", "当前", "目前") : item.running ? t("Running", "运行中", "執行中") : t("Idle", "未启动", "未啟動"),
        active ? "accent" : "muted")));
  }
  if (!instances.length) rows.push(ui.text(t("No instances yet.", "还没有实例。", "還沒有實例。")));
  if (instances.length > pageSize) rows.push(pager(t, state.listPage, instances.length));
  if (current) rows.push(ui.button("back", t("Back to checklist", "返回清单", "返回清單")));
  rows.push(ui.button("home", t("Go to Home", "前往首页", "前往首頁"), "primary"));
  return ui.page(t("Instances", "实例列表", "實例清單"), rows, { width: 760, motion: "fade" });
}

function pageIndex(page, action, count) {
  const step = action === "next" ? 1 : action === "prev" ? -1 : 0;
  return Math.max(0, Math.min(page + step, Math.ceil(count / pageSize) - 1));
}

function pageNumber(page, count) {
  return (page + 1) + " / " + Math.ceil(count / pageSize);
}

function pager(t, page, count) {
  return ui.row(
    ui.button("prev", t("Previous", "上一页", "上一頁"), "secondary", page > 0),
    ui.badge(pageNumber(page, count)),
    ui.button("next", t("Next", "下一页", "下一頁"), "secondary", (page + 1) * pageSize < count)
  );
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
