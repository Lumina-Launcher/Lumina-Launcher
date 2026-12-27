// MIT · Edit these labels, save, then try the buttons in the preview.
/** @param {LuminaContext} ctx */
function main(ctx) {
  const { event, state, t } = ctx;
  state.count ??= 0;
  if (event.id === "add") state.count++;
  if (event.id === "reset") state.count = 0;

  return ui.page(ctx.extension.name, [
    ui.metric(t({ "zh-CN": "点击次数", "zh-TW": "點擊次數", en: "Clicks" }), state.count, "accent"),
    ui.row(
      ui.button("add", "+ 1", "primary"),
      ui.button("reset", t({ "zh-CN": "清零", "zh-TW": "歸零", en: "Reset" }))
    )
  ], { width: 440, motion: "rise" });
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
