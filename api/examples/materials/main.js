// The launcher shares the current materials only on a direct visit from that sheet.
/** @param {LuminaContext} ctx */
function main(ctx) {
  const t = (cn, tw, en) => ctx.t({ "zh-CN": cn, "zh-TW": tw, en });
  const items = ctx.blueprints.materials();
  if (!items.length) {
    if (ctx.event.id === "blueprints") ctx.navigate("blueprints");
    return ui.page(ctx.extension.name, [
      ui.text(t("打开蓝图的材料清单，再从顶部导航进入本页。切换实例会清空共享数据。",
        "開啟藍圖的材料清單，再從頂端導覽列進入本頁。切換實例會清除共用資料。",
        "Open a blueprint’s material list, then select this page from the top bar. Changing instances clears the shared list.")),
      ui.button("blueprints", t("打开蓝图", "開啟藍圖", "Open blueprints"), "primary")
    ]);
  }
  const groups = new Map();
  const rows = [];
  const lines = [];
  for (const item of items) {
    const namespace = item.id.split(":")[0];
    if (!groups.has(namespace)) groups.set(namespace, []);
    groups.get(namespace).push(item);
  }
  let total = 0;
  for (const [source, list] of groups) {
    const count = list.reduce((sum, item) => sum + item.count, 0);
    total += count;
    rows.push(ui.metric(source.slice(0, 90), count));
    lines.push("[" + source + "]", ...list.map(item => item.count + " × " + item.name + " (" + item.id + ")"), "");
  }
  const report = lines.join("\n");
  const fits = [...report].length <= 65536;
  if (fits && ctx.event.id === "save") ctx.files.exportText(report);
  const pages = Math.ceil(rows.length / 12);
  if (ctx.event.id === "next") ctx.state.index++;
  if (ctx.event.id === "back") ctx.state.index--;
  const page = ctx.state.index = Math.max(0, Math.min(pages - 1, ctx.state.index || 0));
  return ui.page(ctx.extension.name, [
    ui.row(ui.metric(t("方块总数", "方塊總數", "Blocks"), total, "accent"),
      ui.metric(t("种类", "種類", "Block types"), items.length)),
    ...rows.slice(page * 12, page * 12 + 12),
    ...(pages > 1 ? [ui.row(ui.button("back", "←", "secondary", page > 0),
      ui.badge((page + 1) + " / " + pages), ui.button("next", "→", "secondary", page < pages - 1))] : []),
    ui.button("save", fits ? t("导出文本", "匯出文字", "Export text")
      : t("清单超过导出上限", "清單超過匯出上限", "Too large to export"), "primary", fits)
  ], { width: 620 });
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
