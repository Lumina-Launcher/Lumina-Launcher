// Lumina API 1 · MIT · Copy this file into lib/ to use layoutKit or lumina.use("kit.layout").
const layoutKit = (() => {
  "use strict";

  /** @typedef {{x: number, y: number, width: number, height: number}} LayoutRect */
  const limit = 192;
  const extent = 1_000_000;
  const smallest = 0.000001;

  /**
   * @param {number} value
   * @param {string} name
   * @param {number} [min]
   * @param {number} [max]
   */
  function check(value, name, min = -extent, max = extent) {
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new RangeError("layoutKit " + name + " must be between " + min + " and " + max);
    }
    return value;
  }

  /** @param {number} n */
  function count(n) {
    if (!Number.isInteger(n)) throw new RangeError("layoutKit expects an integer count");
    return check(n, "count", 1, limit);
  }

  /** @param {number} n */
  const size = n => check(n, "size", smallest);
  /** @param {number} n */
  const space = n => check(n, "spacing", 0);

  /** Make a rectangle in logical pixels, measured from the top left.
   * @param {number} x
   * @param {number} y
   * @param {number} width
   * @param {number} height
   * @returns {LayoutRect}
   */
  function rect(x, y, width, height) {
    return { x: check(x, "x"), y: check(y, "y"), width: size(width), height: size(height) };
  }

  /** @param {LayoutRect} input */
  function read(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw new TypeError("layoutKit expects a rectangle");
    }
    return rect(input.x, input.y, input.width, input.height);
  }

  /** Validate native layer bounds and spread into scene.box(...layoutKit.args(r), style).
   * @param {LayoutRect} area
   * @returns {[number, number, number, number]}
   */
  function args(area) {
    const { x, y, width, height } = read(area);
    return [check(x, "x", -1920, 1920), check(y, "y", -1200, 1200),
      check(width, "width", 1, 1920), check(height, "height", 1, 1200)];
  }

  /** Apply equal left/right and top/bottom padding. Both dimensions must remain positive.
   * @param {LayoutRect} area
   * @param {number} horizontal
   * @param {number} [vertical]
   */
  function inset(area, horizontal, vertical = horizontal) {
    const { x, y, width, height } = read(area);
    space(horizontal);
    space(vertical);
    return rect(x + horizontal, y + vertical, width - 2 * horizontal, height - 2 * vertical);
  }

  /** Translate a rectangle without changing the original.
   * @param {LayoutRect} area
   * @param {number} dx
   * @param {number} dy
   */
  function move(area, dx, dy) {
    const { x, y, width, height } = read(area);
    return rect(x + check(dx, "dx"), y + check(dy, "dy"), width, height);
  }

  // Preserve integer pixels at division boundaries without rounding fractional layouts.
  /** @param {number} value @param {number} span */
  function pixel(value, span) {
    const nearest = Math.round(value);
    return Math.abs(value - nearest) <= Number.EPSILON * limit * 2 * span ? nearest : value;
  }

  /**
   * @param {LayoutRect} area
   * @param {readonly number[]} weights
   * @param {number} gap
   * @param {boolean} across
   */
  function divide(area, weights, gap, across) {
    if (!Array.isArray(weights)) throw new TypeError("layoutKit expects a weight array");
    const length = count(weights.length);
    const { x, y, width, height } = read(area);
    const available = size((across ? width : height) - (length - 1) * space(gap));
    // Normalize before adding, so even very large, proportional weights are safe.
    const parts = [];
    let peak = 0;
    for (let i = 0; i < length; i++) {
      const value = weights[i];
      if (!Number.isFinite(value) || value <= 0) throw new RangeError("layoutKit expects positive weights");
      parts.push(value);
      peak = Math.max(peak, value);
    }
    let total = 0;
    for (let i = 0; i < length; i++) total += (parts[i] /= peak);

    // Derive cuts from the original extent rather than rounding every child's width.
    let used = 0, start = 0;
    return parts.map((part, i) => {
      used += part;
      const end = pixel(i + 1 === length ? available : available * used / total, available);
      const offset = start + i * gap;
      const span = pixel(end - start, available);
      const result = across
        ? rect(x + offset, y, span, height)
        : rect(x, y + offset, width, span);
      start = end;
      return result;
    });
  }

  /** Split left to right. Gaps are reserved before distributing width by weight.
   * @param {LayoutRect} area
   * @param {readonly number[]} weights
   * @param {number} [gap]
   */
  function columns(area, weights, gap = 0) {
    return divide(area, weights, gap, true);
  }

  /** Split top to bottom. Gaps are reserved before distributing height by weight.
   * @param {LayoutRect} area
   * @param {readonly number[]} weights
   * @param {number} [gap]
   */
  function rows(area, weights, gap = 0) {
    return divide(area, weights, gap, false);
  }

  /** Return equal cells in row-major order, up to 192 cells.
   * @param {LayoutRect} area
   * @param {number} columnCount
   * @param {number} rowCount
   * @param {number} [gap]
   */
  function grid(area, columnCount, rowCount, gap = 0) {
    count(count(columnCount) * count(rowCount));
    const box = read(area);
    const across = columns(box, Array(columnCount).fill(1), gap);
    const down = rows(box, Array(rowCount).fill(1), gap);
    return down.flatMap(row => across.map(col => rect(col.x, row.y, col.width, row.height)));
  }

  // Avoid an extra line when a row of decimal widths exactly fits mathematically.
  /** @param {number} value @param {number} bound */
  const exceeds = (value, bound) => value - bound > Number.EPSILON * limit * 2 * bound;

  /** Lay out fixed-width items in order and wrap to another line when needed.
   * @param {LayoutRect} area
   * @param {readonly number[]} widths
   * @param {number} height
   * @param {number} [gap]
   * @returns {LayoutRect[]}
   */
  function wrap(area, widths, height, gap = 0) {
    const box = read(area);
    size(height);
    space(gap);
    if (!Array.isArray(widths)) throw new TypeError("layoutKit expects a width array");
    const length = widths.length;
    if (length > limit) throw new RangeError("layoutKit allows up to 192 items");
    const result = [];
    let x = 0, y = 0;
    for (let i = 0; i < length; i++) {
      const width = size(widths[i]);
      if (exceeds(width, box.width)) throw new RangeError("layoutKit item is wider than its container");
      if (exceeds(x + width, box.width)) {
        y += height + gap;
        x = 0;
      }
      if (exceeds(y + height, box.height)) throw new RangeError("layoutKit rows exceed container height");
      result.push(rect(box.x + x, box.y + y, width, height));
      x += width + gap;
    }
    return result;
  }

  /** Position a smaller rectangle inside a container. Both axes default to center.
   * @param {LayoutRect} area
   * @param {number} width
   * @param {number} height
   * @param {"left"|"center"|"right"} [horizontal]
   * @param {"top"|"center"|"bottom"} [vertical]
   */
  function align(area, width, height, horizontal = "center", vertical = "center") {
    const box = read(area);
    if (exceeds(size(width), box.width) || exceeds(size(height), box.height)) {
      throw new RangeError("layoutKit item does not fit inside its container");
    }
    const h = ["left", "center", "right"].indexOf(horizontal);
    const v = ["top", "center", "bottom"].indexOf(vertical);
    if (h < 0 || v < 0) throw new RangeError("layoutKit invalid alignment");
    return rect(box.x + (box.width - width) * h / 2, box.y + (box.height - height) * v / 2, width, height);
  }

  /** Preserve aspect ratio and center the result. Cover may extend beyond the container.
   * @param {LayoutRect} area
   * @param {number} sourceWidth
   * @param {number} sourceHeight
   * @param {"contain"|"cover"} [mode]
   */
  function fit(area, sourceWidth, sourceHeight, mode = "contain") {
    const box = read(area);
    size(sourceWidth);
    size(sourceHeight);
    if (mode !== "contain" && mode !== "cover") throw new RangeError("layoutKit expects contain or cover");
    const constrainWidth = (box.width * sourceHeight <= box.height * sourceWidth) === (mode === "contain");
    const width = constrainWidth ? box.width : box.height * sourceWidth / sourceHeight;
    const height = constrainWidth ? box.width * sourceHeight / sourceWidth : box.height;
    return rect(box.x + (box.width - width) / 2, box.y + (box.height - height) / 2, width, height);
  }

  /** Test a point, excluding the right and bottom edges to avoid overlapping adjacent targets.
   * @param {LayoutRect} area
   * @param {number} x
   * @param {number} y
   */
  function hit(area, x, y) {
    const box = read(area);
    check(x, "x");
    check(y, "y");
    return x >= box.x && x < box.x + box.width && y >= box.y && y < box.y + box.height;
  }

  /** Find the shared area. Touching edges have no area.
   * @param {LayoutRect} a
   * @param {LayoutRect} b
   * @returns {LayoutRect | null}
   */
  function intersection(a, b) {
    const first = read(a), second = read(b);
    const x = Math.max(first.x, second.x), y = Math.max(first.y, second.y);
    const width = Math.min(first.width - (x - first.x), second.width - (x - second.x));
    const height = Math.min(first.height - (y - first.y), second.height - (y - second.y));
    return width < smallest || height < smallest ? null : rect(x, y, width, height);
  }

  /** Fit as many columns as possible. Very narrow windows still get one column.
   * @param {number} width
   * @param {number} minWidth
   * @param {number} [gap]
   * @param {number} [max]
   */
  function autoColumns(width, minWidth, gap = 0, max = 12) {
    size(width);
    size(minWidth);
    space(gap);
    count(max);
    const ideal = (width + gap) / (minWidth + gap);
    return Math.max(1, Math.min(max, Math.floor(ideal + Number.EPSILON * ideal * 4)));
  }

  return Object.freeze({ rect, args, inset, move, columns, rows, grid, wrap, align, fit, hit, intersection, autoColumns });
})();
lumina.define("kit.layout", () => layoutKit);
