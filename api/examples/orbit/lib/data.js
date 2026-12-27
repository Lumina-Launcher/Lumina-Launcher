// MIT · Lumina · Copy this file into lib/ for local, non-mutating list helpers.
const dataKit = (() => {
  "use strict";
  /** @typedef {string | number | boolean} Key */
  /** @typedef {Key | null | undefined} Field */
  const maxRows = 16384;
  const maxText = 1048576;

  /** @param {unknown} items @param {number} [limit] */
  function checkList(items, limit = maxRows) {
    if (!Array.isArray(items)) throw new TypeError("dataKit expects an array");
    if (items.length > limit) throw new RangeError("dataKit list exceeds " + limit + " rows");
  }

  /** @param {unknown} fn */
  function callback(fn) {
    if (typeof fn !== "function") throw new TypeError("dataKit expects a callback");
  }

  /** @template K @param {K} value @returns {K} */
  function checked(value) {
    if (typeof value !== "string" && typeof value !== "boolean" && !Number.isFinite(value)) {
      throw new TypeError("dataKit keys must be strings, booleans or finite numbers");
    }
    return value;
  }

  // No locale database is required. Fold full-width ASCII before lowercasing.
  /** @param {string} value */
  function fold(value) {
    return value.replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).toLowerCase();
  }

  // Bound temporary strings before allocating normalized copies.
  function reader() {
    let remaining = maxText;
    /** @param {unknown} value */
    return function read(value) {
      if (value == null) return "";
      const label = String(checked(value));
      remaining -= label.length;
      if (remaining < 0) throw new RangeError("dataKit text exceeds " + maxText + " UTF-16 units");
      return fold(label);
    };
  }

  /**
   * Match every whitespace-separated term in any chosen field.
   * @template T
   * @param {readonly T[]} items
   * @param {string} text
   * @param {(item: T) => Field | readonly Field[]} [pick] Select fields for object rows.
   * @returns {T[]}
   */
  function search(items, text, pick) {
    checkList(items);
    if (pick !== undefined) callback(pick);
    if (typeof text !== "string") throw new TypeError("dataKit.search expects text");
    if (text.length > 2048) throw new RangeError("dataKit.search query exceeds 2048 UTF-16 units");
    const terms = [...new Set(fold(text).trim().split(/\s+/).filter(Boolean))];
    if (terms.length > 32) throw new RangeError("dataKit.search accepts up to 32 distinct terms");
    if (!terms.length) return items.slice();
    const read = reader();
    return items.filter(item => {
      const fields = pick ? pick(item) : item;
      if (Array.isArray(fields) && fields.length > 64) throw new RangeError("dataKit.search accepts up to 64 fields");
      const line = Array.isArray(fields) ? fields.map(read).join("\n") : read(fields);
      return terms.every(term => line.includes(term));
    });
  }

  /**
   * Stable sort with one key lookup per row. Missing keys always come last.
   * @template T
   * @param {readonly T[]} items
   * @param {(item: T) => Field} key
   * @param {"asc" | "desc"} [direction]
   * @returns {T[]}
   */
  function sortBy(items, key, direction = "asc") {
    checkList(items);
    callback(key);
    if (direction !== "asc" && direction !== "desc") throw new TypeError("dataKit.sortBy expects asc or desc");
    const sign = direction === "asc" ? 1 : -1;
    const read = reader();
    const rows = items.map(item => {
      const value = key(item);
      return { item, value: typeof value === "string" ? read(value) : value == null ? null : checked(value) };
    });
    rows.sort(({ value: a }, { value: b }) => {
      if (a === b) return 0;
      if (a === null || b === null) return a === null ? 1 : -1;
      if (typeof a !== typeof b) return typeof a < typeof b ? -sign : sign;
      return a < b ? -sign : sign;
    });
    return rows.map(row => row.item);
  }

  /**
   * Keep only the first row for each key.
   * @template T
   * @param {readonly T[]} items
   * @param {(item: T) => Key} key
   * @returns {T[]}
   */
  function uniqueBy(items, key) {
    checkList(items);
    callback(key);
    /** @type {Set<Key>} */
    const seen = new Set();
    return items.filter(item => {
      const id = checked(key(item));
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }

  /**
   * Return groups in order of first appearance, preserving row order.
   * @template T
   * @template {Key} K
   * @param {readonly T[]} items
   * @param {(item: T) => K} key
   * @returns {{ key: K, items: T[] }[]}
   */
  function groupBy(items, key) {
    checkList(items);
    callback(key);
    /** @type {Map<K, {key: K, items: T[]}>} */
    const groups = new Map();
    for (const item of items) {
      const id = checked(key(item));
      let group = groups.get(id);
      if (!group) {
        group = { key: id, items: [] };
        groups.set(id, group);
      }
      group.items.push(item);
    }
    return [...groups.values()];
  }

  /**
   * Build a temporary lookup table. Duplicate keys would lose data, so reject them.
   * @template T
   * @template {Key} K
   * @param {readonly T[]} items
   * @param {(item: T) => K} key
   * @returns {Map<K, T>}
   */
  function indexBy(items, key) {
    checkList(items);
    callback(key);
    /** @type {Map<K, T>} */
    const byId = new Map();
    for (const item of items) {
      const id = checked(key(item));
      if (byId.has(id)) throw new RangeError("dataKit expects unique keys");
      byId.set(id, item);
    }
    return byId;
  }

  /**
   * One-based page, clamped to existing pages. An empty list has one empty page.
   * Only copy the requested slice, even if the source exceeds maxRows.
   * @template T
   * @param {readonly T[]} items
   * @param {number} [page]
   * @param {number} [size]
   * @returns {{items: T[], page: number, size: number, total: number, pages: number, hasPrev: boolean, hasNext: boolean}}
   */
  function page(items, page = 1, size = 10) {
    if (!Array.isArray(items)) throw new TypeError("dataKit.page expects an array");
    if (!Number.isSafeInteger(page) || !Number.isSafeInteger(size) || size < 1 || size > maxRows)
      throw new RangeError("dataKit.page expects an integer page and a size from 1 to " + maxRows);
    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / size));
    page = Math.max(1, Math.min(page, pages));
    const start = (page - 1) * size;
    return { items: items.slice(start, start + size), page, size, total, pages, hasPrev: page > 1, hasNext: page < pages };
  }

  /** @template {Key} K @param {readonly K[]} keys */
  function selection(keys) {
    checkList(keys);
    /** @type {Set<K>} */
    const ids = new Set();
    for (const key of keys) ids.add(checked(key));
    return ids;
  }

  /**
   * Return a new selection with the ID added or removed.
   * @template {Key} K
   * @param {readonly K[]} keys
   * @param {K} id
   * @returns {K[]}
   */
  function toggle(keys, id) {
    const ids = selection(keys);
    if (!ids.delete(checked(id))) {
      if (ids.size >= maxRows) throw new RangeError("dataKit selection is full");
      ids.add(id);
    }
    return [...ids];
  }

  /**
   * Keep selected rows in source order. Stale IDs are ignored.
   * @template T
   * @template {Key} K
   * @param {readonly T[]} items
   * @param {readonly K[]} keys
   * @param {(item: T) => K} key
   * @returns {T[]}
   */
  function select(items, keys, key) {
    checkList(items);
    callback(key);
    const selected = selection(keys);
    return items.filter(item => selected.has(checked(key(item))));
  }

  /**
   * Replace whole matching rows in place in the result, then append new rows.
   * @template T
   * @param {readonly T[]} items
   * @param {readonly T[]} updates
   * @param {(item: T) => Key} key
   * @returns {T[]}
   */
  function mergeBy(items, updates, key) {
    checkList(updates);
    const merged = indexBy(items, key);
    for (const [id, item] of indexBy(updates, key)) {
      merged.set(id, item);
      if (merged.size > maxRows) throw new RangeError("dataKit merged list exceeds " + maxRows + " rows");
    }
    return [...merged.values()];
  }

  // Default comparison for flat JSON rows. Nested values use reference identity.
  /** @param {unknown} a @param {unknown} b */
  function shallow(a, b) {
    if (Object.is(a, b)) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
    if (Array.isArray(a) || Array.isArray(b)) {
      if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    } else if (Object.prototype.toString.call(a) !== "[object Object]" ||
               Object.prototype.toString.call(b) !== "[object Object]") return false;
    const left = /** @type {Record<string, unknown>} */ (a);
    const right = /** @type {Record<string, unknown>} */ (b);
    const fields = Object.keys(left);
    return fields.length === Object.keys(right).length &&
      fields.every(field => Object.hasOwn(right, field) && Object.is(left[field], right[field]));
  }

  /**
   * Compare two snapshots by unique ID, ignoring changes in list order.
   * @template T
   * @param {readonly T[]} before
   * @param {readonly T[]} after
   * @param {(item: T) => Key} key
   * @param {(before: T, after: T) => boolean} [same] Supply a comparison for nested data.
   * @returns {{added: T[], removed: T[], changed: {before: T, after: T}[]}}
   */
  function diff(before, after, key, same = shallow) {
    checkList(after);
    callback(same);
    const old = indexBy(before, key);
    const next = indexBy(after, key);
    const added = [], removed = [], changed = [];
    for (const [id, item] of next) {
      if (!old.has(id)) added.push(item);
      else {
        const previous = /** @type {T} */ (old.get(id));
        if (!same(previous, item)) changed.push({ before: previous, after: item });
      }
    }
    for (const [id, item] of old) if (!next.has(id)) removed.push(item);
    return { added, removed, changed };
  }

  /**
   * Count missing values separately, using one pass and constant extra memory.
   * @template T
   * @param {readonly T[]} items
   * @param {(item: T) => number | null | undefined} [pick]
   * @returns {{count: number, missing: number, min: number | null, max: number | null, total: number, average: number | null}}
   */
  function stats(items, pick) {
    checkList(items, 1048576);
    if (pick !== undefined) callback(pick);
    let count = 0, missing = 0, min = Infinity, max = -Infinity, total = 0, correction = 0;
    for (const item of items) {
      const value = pick ? pick(item) : item;
      if (value == null) { missing++; continue; }
      if (typeof value !== "number" || !Number.isFinite(value))
        throw new TypeError("dataKit.stats expects finite numbers or missing values");
      count++;
      min = Math.min(min, value);
      max = Math.max(max, value);
      // Compensate for rounding when the operands differ greatly in magnitude.
      const sum = total + value;
      correction += Math.abs(total) >= Math.abs(value) ? (total - sum) + value : (value - sum) + total;
      total = sum;
    }
    total += correction;
    if (!Number.isFinite(total)) throw new RangeError("dataKit.stats total exceeds numeric range");
    return { count, missing, min: count ? min : null, max: count ? max : null, total, average: count ? total / count : null };
  }

  return Object.freeze({ search, sortBy, uniqueBy, groupBy, indexBy, page, toggle, select, mergeBy, diff, stats });
})();

lumina.define("kit.data", () => dataKit);
