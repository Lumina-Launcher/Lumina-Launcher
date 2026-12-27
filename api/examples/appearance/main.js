// The native colors and layout live in lumina.json. They need no running script.
/** @param {LuminaContext} ctx */
function main(ctx) {
  const t = (cn, tw, en) => ctx.t({ "zh-CN": cn, "zh-TW": tw, en });
  if (ctx.event.id === "short") ctx.storage.set("short", ctx.event.value === true);
  if (ctx.event.id === "manage") ctx.navigate("community");
  if (ctx.event.id === "home") ctx.navigate("home");
  const short = ctx.storage.get("short", false);
  return ui.page(ctx.extension.name, [
    ui.row(ui.metric(t("实例栏", "實例列", "Instance rail"), t("靠右", "靠右", "Right")),
      ui.metric(t("圆角", "圓角", "Radius"), "12 px"),
      ui.metric(t("动效时长", "動畫時長", "Duration"), "70%")),
    ui.toggle("short", t("精简说明", "精簡說明", "Compact instructions"), short),
    ...(short ? [] : [ui.text(t(
      "在社区扩展中点「应用外观」，再回到原版首页查看变化。选择「还原外观」恢复原有设置。这里的开关只记住你喜欢的说明长度。",
      "在社群擴充功能中按「套用外觀」，再回到原版首頁查看變化。選取「還原外觀」恢復原有設定。這裡的開關只會記住你偏好的說明長度。",
      "In Community extensions, select Apply style. Open the default home page to see the changes. Select Reset style to undo. This switch only saves your preference for shorter help."
    ), "muted")]),
    ui.row(ui.button("manage", t("管理外观", "管理外觀", "Manage style"), "primary"),
      ui.button("home", t("查看原版首页", "查看原版首頁", "Default home")))
  ], { width: 620, motion: short ? "none" : "fade" });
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
