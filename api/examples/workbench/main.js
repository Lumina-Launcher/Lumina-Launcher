/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { state, event, form } = ctx;
  const t = (cn, tw, en) => ctx.t({ "zh-CN": cn, "zh-TW": tw, en });
  const current = ctx.instances.current();
  const tabs = [
    { id: "all", label: t("全部", "全部", "All") },
    { id: "on", label: t("已启用", "已啟用", "Enabled") },
    { id: "off", label: t("已停用", "已停用", "Disabled") }
  ];
  const tab = tabs.find(item => item.id === event.id);
  const submit = event.id === "q" || event.id === "q.submit";
  if (tab || submit || state.instance !== current?.id) state.page = 1;
  if (tab) state.tab = tab.id;
  state.instance = current?.id ?? "";
  state.tab ||= "all";
  // Keep the draft in the input while paging through previous search results.
  if (submit) state.query = (form.q || "").trim().toLowerCase();
  if (event.id === "browse") ctx.navigate(current ? "mods" : "home");
  if (event.id === "list.next") state.page++;
  if (event.id === "list.prev") state.page--;
  if (tab || submit || event.id?.startsWith("list.")) state.replay = (state.replay || 0) + 1;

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
  const results = mods.filter(mod => (state.tab === "all" || mod.enabled === (state.tab === "on"))
    && mod.name.toLowerCase().includes(state.query || ""));
  if (!message && !results.length)
    message = t("没有匹配项，试试其他关键词或筛选条件。", "沒有符合項目，試試其他關鍵字或篩選條件。", "No matches. Try another name or filter.");
  const pages = Math.max(1, Math.ceil(results.length / 5));
  const page = state.page = Math.max(1, Math.min(pages, state.page || 1));
  const visible = results.slice((page - 1) * 5, page * 5);

  const compact = ctx.window.width < 1.32 * ctx.window.height;
  const width = compact ? 520 : 856;
  const top = compact ? 205 : 146;
  const height = top + 370;
  const light = ctx.theme === "light";
  const background = light ? "#E7EFED" : ctx.theme === "oled" ? "#000000" : "#101C1D";
  const paper = light ? "#FFFFFF" : "#19292B";
  const ink = light ? "#133735" : "#F1F8F5";
  const muted = light ? "#466662" : "#A3C2BE";
  const accent = light ? "#075B50" : "#76EDD0";
  const left = 20, right = width - left;
  const area = (x, y, width, height = 40) => ({ x, y, width, height });
  const widgets = widgetKit;

  // Give every layer in a row the same track. Slint plays the result without polling.
  const rows = [];
  if (visible.length) {
    const enter = timelineKit.overlay([
      timelineKit.lane("opacity", [[0, 0], [150, 1]]),
      timelineKit.lane("dy", [[0, 12], [90, 3], [200, 0]])
    ]);
    const tracks = timelineKit.cascade(enter, visible.length, 34);
    for (const [i, mod] of visible.entries()) {
      const y = top + i * 58;
      const layers = [
        scene.box(left, y, width - 40, 51, { fill: paper, radius: 10 }),
        scene.text(String((page - 1) * 5 + i + 1).padStart(2, "0"), 26, y, 52, 51,
          { color: muted, size: 14, align: "center" }),
        scene.text([...mod.name].slice(0, 195).join(""), 82, y, right - 302, 51,
          { color: ink, weight: 600, size: 15 }),
        scene.text(mod.bytes == null ? "—" : ctx.format.bytes(mod.bytes), right - 222, y, 102, 51,
          { color: muted, size: 14, align: "right" }),
        widgets.sceneBadge(ctx, area(right - 104, y + 11, 92, 29), tabs[mod.enabled ? 1 : 2].label,
          mod.enabled ? "success" : "muted")
      ];
      rows.push(timelineKit.apply(layers, layers.map(() => tracks[i]), ctx.motion.reduced));
    }
  }

  return ui.scene([
    scene.box(left, 20, 5, 50, { fill: accent, radius: 2 }),
    scene.text(ctx.extension.name, 38, 11, right - 178, 41, { size: 25, weight: 700, color: ink }),
    scene.text([...(current?.name || "Minecraft")].slice(0, 195).join(""), 38, 48, right - 178, 26,
      { size: 14, color: muted }),
    scene.button("browse", current ? t("打开模组页", "開啟模組頁", "Open Mods") : t("前往首页", "前往首頁", "Home"),
      right - 130, 23, 130, 42, { color: accent, fill: paper, size: 15, weight: 650, radius: 9 }),
    widgets.sceneTabs(ctx, area(left, 88, compact ? width - 40 : 372), tabs, state.tab),
    widgets.sceneSearch(ctx, compact ? area(left, 146, width - 40) : area(410, 88, width - 430),
      "q", t("搜索文件名", "搜尋檔名", "Search filenames")),
    rows,
    !!message && scene.text(message, left, top + 98, width - 40, 60, { color: muted, align: "center", size: 16 }),
    scene.text(results.length + " / " + mods.length + t(" 个模组", " 個模組", " mods"),
      left + 6, top + 302, width - 326, 40, { color: muted, size: 15 }),
    widgets.scenePager(ctx, area(right - 260, top + 302, 260), "list", page, pages)
  ], { width, height, background, play: "rows" + (state.replay || 0) });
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
