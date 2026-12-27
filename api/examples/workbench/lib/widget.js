// Lumina API 1 · Native controls for ui.page and ui.scene. Copy to lib/widget.js.
/*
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

const widgetKit = (() => {
  "use strict";

  /** @typedef {{ id: string, label: LuminaLabel, disabled?: boolean }} WidgetChoice */
  /** @typedef {{ min?: number, max?: number, step?: number }} WidgetBounds */
  /** @typedef {{ x: number, y: number, width: number, height: number }} WidgetArea */
  /** @typedef {[number, number, number, number]} WidgetSlot */

  const find = { en: "Search", "zh-CN": "搜索", "zh-TW": "搜尋" };
  const before = { en: "Previous", "zh-CN": "上一项", "zh-TW": "上一項" };
  const after = { en: "Next", "zh-CN": "下一项", "zh-TW": "下一項" };
  const back = { en: "Previous", "zh-CN": "上一页", "zh-TW": "上一頁" };
  const more = { en: "Next", "zh-CN": "下一页", "zh-TW": "下一頁" };
  const cellKinds = new Set(["heading", "text", "badge", "metric", "progress", "button", "input", "toggle", "divider", "spacer"]);

  /** @param {string} code @param {string} detail @returns {never} */
  function fail(code, detail) {
    throw Object.assign(new Error("widgetKit " + code + " · " + detail), { code });
  }

  /** @param {string} id @param {number} [suffix] */
  function key(id, suffix = 0) {
    if (typeof id !== "string" || id.length + suffix > 64 || !/^[a-zA-Z][a-zA-Z0-9._:-]*$/.test(id) ||
        id === "constructor" || id === "prototype") fail("invalid_id", "use a valid ID with room for its suffix");
    return id;
  }

  /** @param {string} value @param {number} limit @param {boolean} [allowEmpty] */
  function line(value, limit, allowEmpty = false) {
    if (typeof value !== "string" || value.length > 2 * limit || (!allowEmpty && !value.trim()) ||
        [...value].length > limit || /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(value)) {
      fail("invalid_argument", "expected one line of up to " + limit + " characters");
    }
    return value;
  }

  /** @param {LuminaContext} ctx @param {LuminaLabel} value @param {number} [limit] */
  function caption(ctx, value, limit = 120) {
    return line(ctx.t(value), limit);
  }

  /** Validate choices and look up the nearest enabled items without wrapping.
   * @param {LuminaContext} ctx
   * @param {readonly WidgetChoice[]} items
   * @param {string} selectedId
   * @param {boolean} [asTabs]
   */
  function choices(ctx, items, selectedId, asTabs = false) {
    const max = asTabs ? 4 : 256;
    if (!Array.isArray(items) || !items.length || items.length > max) fail("invalid_argument", "expected 1–" + max + " choices");
    key(selectedId);
    const seen = new Set();
    const all = [];
    for (const item of items) {
      if (!item || typeof item !== "object" || Array.isArray(item) ||
          (item.disabled !== undefined && typeof item.disabled !== "boolean")) fail("invalid_argument", "choice");
      const id = key(item.id);
      if (seen.has(id)) fail("duplicate_id", id);
      seen.add(id);
      all.push({ id, label: caption(ctx, item.label, asTabs ? 118 : 120), enabled: !item.disabled });
    }
    const available = all.filter(item => item.enabled);
    if (!available.length) fail("invalid_argument", "provide at least one enabled choice");
    const index = Math.max(0, available.findIndex(item => item.id === selectedId));
    return { all, current: available[index], previous: available[index - 1], next: available[index + 1] };
  }

  /** Render up to four tabs. Brackets identify the active tab without relying on color.
   * @param {LuminaContext} ctx
   * @param {readonly WidgetChoice[]} items
   * @param {string} activeId
   * @returns {LuminaCell[]}
   */
  function tabs(ctx, items, activeId) {
    const { all, current } = choices(ctx, items, activeId, true);
    return ctx.ui.row(...all.map(item => ctx.ui.button(item.id, item === current ? "[" + item.label + "]" : item.label,
      item === current ? "primary" : "secondary", item.enabled)));
  }

  /** Apply one picker action and return the selected ID. Save it once per event before drawing.
   * @param {LuminaContext} ctx
   * @param {string} id
   * @param {readonly WidgetChoice[]} items
   * @param {string} selectedId
   * @returns {string}
   */
  function selection(ctx, id, items, selectedId) {
    key(id, 5);
    const { current, previous, next } = choices(ctx, items, selectedId);
    const action = ctx.event.type === "action" ? ctx.event.id : "";
    if (previous && action === id + ".prev") return previous.id;
    if (next && action === id + ".next") return next.id;
    return current.id;
  }

  /** @typedef {{ label: string, left: string, right: string, canBack: boolean, canNext: boolean }} WidgetNav */

  /** @param {LuminaContext} ctx @param {string} id @param {readonly WidgetChoice[]} items @param {string} selectedId
   * @returns {WidgetNav}
   */
  function pickerState(ctx, id, items, selectedId) {
    key(id, 5);
    const { current, previous, next } = choices(ctx, items, selectedId);
    return { label: current.label, left: ctx.t(before), right: ctx.t(after), canBack: !!previous, canNext: !!next };
  }

  /** @param {LuminaContext} ctx @param {string} id @param {number} page @param {number} pages
   * @returns {WidgetNav}
   */
  function pagerState(ctx, id, page, pages) {
    key(id, 5);
    if (!Number.isSafeInteger(pages) || !Number.isSafeInteger(page) || page < 1 || page > pages) {
      fail("invalid_argument", "expected page 1 through pages");
    }
    return { label: page + " / " + pages, left: ctx.t(back), right: ctx.t(more), canBack: page > 1, canNext: page < pages };
  }

  /** @param {LuminaContext} ctx @param {string} id @param {WidgetNav} nav */
  function navRow(ctx, id, nav) {
    const { ui } = ctx;
    return ui.row(ui.button(id + ".prev", nav.left, "secondary", nav.canBack),
      ui.span(ui.text(nav.label), 2), ui.button(id + ".next", nav.right, "secondary", nav.canNext));
  }

  /** Previous and next enabled choices use id.prev and id.next. Pair with selection().
   * @param {LuminaContext} ctx
   * @param {string} id
   * @param {readonly WidgetChoice[]} items
   * @param {string} selectedId
   * @returns {LuminaCell[]}
   */
  function picker(ctx, id, items, selectedId) {
    return navRow(ctx, id, pickerState(ctx, id, items, selectedId));
  }

  /** One-based pagination. The first and last pages disable their unavailable actions.
   * @param {LuminaContext} ctx
   * @param {string} id
   * @param {number} page
   * @param {number} pages
   * @returns {LuminaCell[]}
   */
  function pager(ctx, id, page, pages) {
    return navRow(ctx, id, pagerState(ctx, id, page, pages));
  }

  /** @param {LuminaContext} ctx @param {string} id @param {string} [value] */
  function draft(ctx, id, value) {
    const saved = Object.hasOwn(ctx.form, id) ? ctx.form[id] : "";
    return line(value === undefined ? saved : value, 1024, true);
  }

  /** Enter sends id and the search button sends id.submit. Read ctx.form[id] in either case.
   * @param {LuminaContext} ctx
   * @param {string} id
   * @param {LuminaLabel} [placeholder]
   * @param {string} [value]
   * @returns {LuminaCell[]}
   */
  function search(ctx, id, placeholder = find, value) {
    key(id, 7);
    const { ui } = ctx;
    return ui.row(ui.span(ui.input(id, caption(ctx, placeholder, 160), draft(ctx, id, value)), 3),
      ui.button(id + ".submit", ctx.t(find), "primary"));
  }

  /** @param {string} id @param {number} value @param {WidgetBounds} options */
  function counter(id, value, options) {
    key(id, 4);
    if (!options || typeof options !== "object" || Array.isArray(options) ||
        Object.keys(options).some(k => !["min", "max", "step"].includes(k))) fail("invalid_argument", "counter options");
    const { min = 0, max = 100, step = 1 } = options;
    if (![min, max, value, step].every(Number.isSafeInteger) || step < 1 || value < min || value > max) {
      fail("invalid_argument", "expected an integer in range and a positive integer step");
    }
    return { step, down: value - step >= min, up: value + step <= max };
  }

  /** Bounded integer counter. Apply id.dec or id.inc to your own state before rendering.
   * @param {LuminaContext} ctx
   * @param {string} id
   * @param {LuminaLabel} label
   * @param {number} value
   * @param {WidgetBounds} [options]
   * @returns {LuminaCell[]}
   */
  function stepper(ctx, id, label, value, options = {}) {
    const { step, down, up } = counter(id, value, options);
    const { ui } = ctx;
    return ui.row(ui.button(id + ".dec", "−" + step, "secondary", down),
      ui.span(ui.metric(caption(ctx, label), value), 2), ui.button(id + ".inc", "+" + step, "secondary", up));
  }

  /** Pair a visible label with a wide text input. Omit value to keep the current draft.
   * @param {LuminaContext} ctx
   * @param {string} id
   * @param {LuminaLabel} label
   * @param {LuminaLabel} [placeholder]
   * @param {string} [value]
   * @returns {LuminaCell[]}
   */
  function field(ctx, id, label, placeholder = label, value) {
    key(id);
    const { ui } = ctx;
    return ui.row(ui.text(caption(ctx, label)), ui.span(ui.input(id, caption(ctx, placeholder, 160), draft(ctx, id, value)), 3));
  }

  /** A visible name and a text badge keep status understandable without relying on color.
   * @param {LuminaContext} ctx
   * @param {LuminaLabel} label
   * @param {LuminaLabel} badge
   * @param {LuminaTone} [tone]
   * @returns {LuminaCell[]}
   */
  function status(ctx, label, badge, tone = "accent") {
    const { ui } = ctx;
    return ui.row(ui.span(ui.text(caption(ctx, label)), 2), ui.badge(caption(ctx, badge), tone));
  }

  /** Build rows for ui.page without padding the last row with dummy controls.
   * @param {readonly LuminaCell[]} cells
   * @param {number} [columns]
   * @returns {LuminaCell[][]}
   */
  function grid(cells, columns = 2) {
    if (!Number.isInteger(columns) || columns < 1 || columns > 4 || !Array.isArray(cells)) {
      fail("invalid_argument", "expected cells and 1–4 columns");
    }
    if (cells.length > 80 * columns) fail("invalid_view", "at most 80 rows");
    const ids = new Set();
    for (const cell of cells) {
      if (!cell || typeof cell !== "object" || !cellKinds.has(cell.kind)) fail("invalid_view", "expected individual cells");
      if (cell.id !== undefined) {
        if (ids.has(key(cell.id))) fail("duplicate_id", cell.id);
        ids.add(cell.id);
      }
    }
    const rows = [];
    for (let i = 0; i < cells.length; i += columns) rows.push(cells.slice(i, i + columns));
    return rows;
  }

  // Scene controls use one native layer apiece, including the background of a label.
  /** @param {LuminaContext} ctx */
  function native(ctx) {
    if (!ctx.scene) fail(ctx.has("ui.scene") ? "unsupported_api" : "permission_denied", "ui.scene");
    return ctx.scene;
  }

  /** @param {LuminaContext} ctx */
  function dark(ctx) {
    return ctx.theme === "dark" || ctx.theme === "oled";
  }

  /** @param {LuminaContext} ctx @param {boolean} [primary] */
  function style(ctx, primary = false) {
    const night = dark(ctx);
    const fill = primary ? (night ? "#76EDD0" : "#075B50") : (night ? "#223236" : "#F0F6F5");
    const color = primary ? (night ? "#05372F" : "#FFFFFF") : (night ? "#EFF8F8" : "#193335");
    return { fill, color, radius: 8, size: 14, weight: primary ? 650 : 550 };
  }

  /** Assign extra space to one flexible slot, or share it equally. Never overlap narrow controls.
   * @param {WidgetArea} area
   * @param {number[]} minimum
   * @param {number} [grow]
   * @param {number} [minHeight]
   * @returns {WidgetSlot[]}
   */
  function slots(area, minimum, grow = -1, minHeight = 36) {
    const gap = 8;
    const required = minimum.reduce((sum, width) => sum + width) + gap * (minimum.length - 1);
    if (!area || typeof area !== "object" || ![area.x, area.y, area.width, area.height].every(Number.isFinite) ||
        Math.abs(area.x) > 1920 || Math.abs(area.y) > 1200 || area.width < required || area.width > 1920 ||
        area.height < minHeight || area.height > 1200) {
      fail("invalid_argument", "expected an area at least " + required + " × " + minHeight + " logical pixels");
    }
    const extra = area.width - required;
    let x = area.x;
    /** @type {WidgetSlot[]} */
    const result = [];
    for (let i = 0; i < minimum.length; i++) {
      const width = minimum[i] + (grow === -1 ? extra / minimum.length : i === grow ? extra : 0);
      if (x > 1920) fail("invalid_argument", "control x exceeds 1920");
      result.push([x, area.y, width, area.height]);
      x += width + gap;
    }
    return result;
  }

  /** Draw a single row of equally sized tabs with a visible current-tab marker.
   * @param {LuminaContext} ctx
   * @param {WidgetArea} area
   * @param {readonly WidgetChoice[]} items
   * @param {string} activeId
   * @returns {LuminaLayer[]}
   */
  function sceneTabs(ctx, area, items, activeId) {
    const scene = native(ctx);
    const { all, current } = choices(ctx, items, activeId, true);
    const cells = slots(area, all.map(() => 56));
    return all.map((item, index) => scene.button(item.id, item === current ? "[" + item.label + "]" : item.label,
      ...cells[index], { ...style(ctx, item === current), enabled: item.enabled }));
  }

  /** @param {LuminaContext} ctx @param {WidgetArea} area @param {string} id @param {WidgetNav} nav */
  function sceneNav(ctx, area, id, nav) {
    const scene = native(ctx);
    const [left, middle, right] = slots(area, [80, 64, 80], 1);
    const base = style(ctx);
    return [
      scene.button(id + ".prev", nav.left, ...left, { ...base, enabled: nav.canBack }),
      scene.text(nav.label, ...middle, { ...base, align: "center", weight: 650 }),
      scene.button(id + ".next", nav.right, ...right, { ...base, enabled: nav.canNext })
    ];
  }

  /** Three layers regardless of how many choices are available. Pair with selection().
   * @param {LuminaContext} ctx
   * @param {WidgetArea} area
   * @param {string} id
   * @param {readonly WidgetChoice[]} items
   * @param {string} selectedId
   * @returns {LuminaLayer[]}
   */
  function scenePicker(ctx, area, id, items, selectedId) {
    return sceneNav(ctx, area, id, pickerState(ctx, id, items, selectedId));
  }

  /** Show one-based page counts and id.prev / id.next buttons.
   * @param {LuminaContext} ctx
   * @param {WidgetArea} area
   * @param {string} id
   * @param {number} page
   * @param {number} pages
   * @returns {LuminaLayer[]}
   */
  function scenePager(ctx, area, id, page, pages) {
    return sceneNav(ctx, area, id, pagerState(ctx, id, page, pages));
  }

  /** @param {LuminaContext} ctx @param {WidgetSlot} slot @param {string} id
   * @param {LuminaLabel} placeholder @param {string} [value]
   */
  function sceneInput(ctx, slot, id, placeholder, value) {
    return native(ctx).input(id, caption(ctx, placeholder, 160), ...slot, {
      ...style(ctx), stroke: dark(ctx) ? "#91ACA8" : "#648480", border: 1, value: draft(ctx, id, value)
    });
  }

  /** A growing native search input and a localized id.submit button.
   * @param {LuminaContext} ctx
   * @param {WidgetArea} area
   * @param {string} id
   * @param {LuminaLabel} [placeholder]
   * @param {string} [value]
   * @returns {LuminaLayer[]}
   */
  function sceneSearch(ctx, area, id, placeholder = find, value) {
    const scene = native(ctx);
    key(id, 7);
    const [input, submit] = slots(area, [88, 80], 0);
    return [sceneInput(ctx, input, id, placeholder, value),
      scene.button(id + ".submit", ctx.t(find), ...submit, style(ctx, true))];
  }

  /** Three layers. Reserve wider buttons for large integer steps.
   * @param {LuminaContext} ctx
   * @param {WidgetArea} area
   * @param {string} id
   * @param {LuminaLabel} label
   * @param {number} value
   * @param {WidgetBounds} [options]
   * @returns {LuminaLayer[]}
   */
  function sceneStepper(ctx, area, id, label, value, options = {}) {
    const scene = native(ctx);
    const { step, down, up } = counter(id, value, options);
    const side = Math.max(48, 24 + String(step).length * 10);
    const [left, middle, right] = slots(area, [side, 112, side], 1);
    const base = style(ctx);
    return [
      scene.button(id + ".dec", "−" + step, ...left, { ...base, enabled: down }),
      scene.text(caption(ctx, label) + "  " + value, ...middle, { ...base, align: "center", weight: 650 }),
      scene.button(id + ".inc", "+" + step, ...right, { ...base, enabled: up })
    ];
  }

  /** A persistent caption and a single-line field with its own draft.
   * @param {LuminaContext} ctx
   * @param {WidgetArea} area
   * @param {string} id
   * @param {LuminaLabel} label
   * @param {LuminaLabel} [placeholder]
   * @param {string} [value]
   * @returns {LuminaLayer[]}
   */
  function sceneField(ctx, area, id, label, placeholder = label, value) {
    const scene = native(ctx);
    key(id);
    const titleWidth = Math.max(88, Math.min(240, (area?.width ?? 0) * 0.3));
    const [title, input] = slots(area, [titleWidth, 120], 1);
    return [scene.text(caption(ctx, label), ...title, { ...style(ctx), align: "center" }),
      sceneInput(ctx, input, id, placeholder, value)];
  }

  // Foreground and background pairs retain contrast on both light and dark surfaces.
  const badges = {
    normal:  ["#18302F", "#E3ECEB", "#EBF3F1", "#263D3B"],
    muted:   ["#424F5C", "#EDF0F4", "#D2DBE6", "#2B3540"],
    accent:  ["#0D476E", "#D9EFFF", "#C6E7FF", "#193C57"],
    success: ["#075840", "#DBF7E9", "#9DF0C7", "#164637"],
    warning: ["#744300", "#FFF0CD", "#FFE0A3", "#55380E"],
    danger:  ["#872940", "#FFE8ED", "#FFD2DB", "#5C2334"]
  };

  /** A single rounded text layer. Include a meaningful status in the label.
   * @param {LuminaContext} ctx
   * @param {WidgetArea} area
   * @param {LuminaLabel} label
   * @param {LuminaTone} [tone]
   * @returns {LuminaLayer}
   */
  function sceneBadge(ctx, area, label, tone = "accent") {
    const scene = native(ctx);
    if (typeof tone !== "string" || !Object.hasOwn(badges, tone)) fail("invalid_argument", "badge tone");
    const [slot] = slots(area, [40], 0, 24);
    const pair = badges[tone], offset = dark(ctx) ? 2 : 0;
    return scene.text(caption(ctx, label), ...slot, {
      color: pair[offset], fill: pair[offset + 1], radius: area.height / 2, weight: 650, size: 14, align: "center"
    });
  }

  return Object.freeze({
    tabs, selection, picker, pager, search, stepper, field, status, grid,
    sceneTabs, scenePicker, scenePager, sceneSearch, sceneStepper, sceneField, sceneBadge
  });
})();
lumina.define("kit.widget", () => widgetKit);
