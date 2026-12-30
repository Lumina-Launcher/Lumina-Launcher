// MIT · SDK browser approximation of the Slint collection. No extension code runs here.
// Indices are local to one render. Persist focus by ID and send only stable IDs to the worker.
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
let serial = 0;

export function collectionGrid({ items, columns, rowHeight, gap }, width) {
  const step = rowHeight + gap;
  const cell = Math.max(1, (width + gap) / columns - gap);
  const stride = cell + gap;
  const height = Math.ceil(items.length / columns) * step - gap;
  const left = i => i % columns * stride;
  const top = i => Math.floor(i / columns) * step;
  function hit(x, y, nearest = false) {
    if (nearest) {
      const col = clamp(Math.floor((x + gap / 2) / stride), 0, columns - 1);
      const row = Math.max(0, Math.floor((y + gap / 2) / step));
      return Math.min(items.length - 1, row * columns + col);
    }
    const i = Math.floor(y / step) * columns + Math.floor(x / stride);
    return x < 0 || y < 0 || x >= width || y >= height || x % stride >= cell || y % step >= rowHeight ||
      i >= items.length ? -1 : i;
  }
  function box(a, b) {
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    return { x, y, right: Math.max(a.x, b.x), bottom: Math.max(a.y, b.y) };
  }
  function intersect(rect) {
    const found = [];
    const end = Math.min(items.length, (Math.floor(rect.bottom / step) + 1) * columns);
    for (let i = Math.max(0, Math.floor(rect.y / step) * columns); i < end; i++) {
      if (!items[i].disabled && left(i) <= rect.right && left(i) + cell > rect.x &&
          top(i) <= rect.bottom && top(i) + rowHeight > rect.y) found.push(i);
    }
    return found;
  }
  return { cell, step, height, top, left, hit, box, intersect };
}

// Resolve a visible slot without cloning or sorting the list on each pointer move.
export function sourceAt(slot, from, to) {
  if (slot === to) return from;
  if (from <= slot && slot < to) return slot + 1;
  if (to < slot && slot <= from) return slot - 1;
  return slot;
}

// Page keys keep the current column. The last page can end in a partial row.
export function collectionPage(items, columns, active, down, rowCount) {
  const step = down ? columns : -columns;
  const row = clamp(Math.floor(active / columns) + (down ? 1 : -1) * Math.max(1, rowCount),
    0, Math.ceil(items.length / columns) - 1);
  const target = Math.min(items.length - 1, row * columns + active % columns);
  for (let i = target; items[i]; i += step) if (!items[i].disabled) return i;
  for (let i = target - step; items[i] && (down ? i > active : i < active); i -= step)
    if (!items[i].disabled) return i;
  return active;
}

export function mountCollection(node, layer, { restore, reduced, scale, locale, emit, visible }) {
  const data = layer.collection;
  const { items, columns, rowHeight, selection, reorder, duration, gap } = data;
  const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
  if (!Array.isArray(items) || !int(items.length, 1, 2048) || !int(columns, 1, 8) || !int(rowHeight, 28, 128) ||
      !int(gap, 0, 24) || !int(duration, 0, 500) || !["none", "single", "multiple"].includes(selection) ||
      typeof reorder !== "boolean" || !Array.isArray(data.selected)) throw Error("invalid_view");
  const ids = new Map();
  items.forEach(({ id, label }, i) => {
    if (typeof id !== "string" || !id || id.length > 192 || ids.has(id) ||
        typeof label !== "string" || !label || label.length > 320) throw Error("invalid_view");
    ids.set(id, i);
  });
  const enabled = i => !!items[i] && !items[i].disabled;
  const selected = new Set(data.selected.map(id => ids.get(id)));
  if (selected.size !== data.selected.length || [...selected].some(i => !enabled(i)) ||
      (selection === "single" && selected.size > 1) || (selection === "none" && selected.size)) throw Error("invalid_view");
  const multiple = selection === "multiple";
  const all = () => items.flatMap((_, i) => enabled(i) ? [i] : []);
  const idAt = i => items[i]?.id ?? "";
  const remembered = id => enabled(ids.get(id)) ? ids.get(id) : undefined;
  let active = remembered(restore?.focus) ?? (selected.size ? Math.min(...selected) : items.findIndex((_, i) => enabled(i)));
  let anchor = remembered(restore?.anchor) ?? active;
  let lastClick = restore?.click;
  let rapid = restore?.rapid, activate = restore?.activate;
  const doc = node.ownerDocument;
  const win = doc.defaultView;
  const prefix = "ln-list-" + (++serial) + "-";
  const rows = new Map();
  const controller = new AbortController();
  const listen = (target, type, fn) => target.addEventListener(type, fn, { signal: controller.signal });
  const ms = reduced ? 0 : Math.round(duration * clamp(scale ?? 1, 0, 2));
  const labels = locale === "zh-CN" ? ["列表", "拖动排序"] : locale === "zh-TW" ? ["清單", "拖曳排序"] : ["List", "Drag to reorder"];
  function child(parent, token, text) {
    const el = doc.createElement("div");
    el.className = "ln-" + token;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  }
  node.classList.add("ln-collection");
  node.dataset.key = layer.id;
  node.setAttribute("role", "listbox");
  node.setAttribute("aria-label", labels[0] + " · " + layer.id);
  node.setAttribute("aria-multiselectable", String(multiple));
  node.setAttribute("aria-disabled", "true");
  node.tabIndex = -1;
  const table = child(node, "list-table");
  const marquee = child(table, "marquee");
  marquee.hidden = true;
  marquee.setAttribute("aria-hidden", "true");
  let grid, drag, pending, scrollFrame, ready = false, destroyed = false;
  const available = () => ready && visible() && !pending && !destroyed;

  function makeRow(i) {
    const item = items[i];
    const row = child(table, "list-row");
    row.id = prefix + i;
    row.dataset.index = String(i);
    row.setAttribute("role", "option");
    row.setAttribute("aria-posinset", String(i + 1));
    row.setAttribute("aria-setsize", String(items.length));
    row.setAttribute("aria-disabled", String(!!item.disabled));
    row.style.height = rowHeight + "px";
    if (typeof item.accent === "string" && /^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(item.accent)) {
      row.style.setProperty("--ln-item", item.accent);
      row.classList.add("ln-tinted");
    }
    const copy = child(row, "list-copy");
    child(copy, "list-name", item.label);
    if (rowHeight >= 42 && item.detail) child(copy, "list-detail", item.detail);
    if (item.badge) child(row, "list-badge", item.badge);
    if (selection !== "none") child(row, "list-check", "✓").setAttribute("aria-hidden", "true");
    if (reorder && enabled(i)) {
      const handle = child(row, "grip");
      handle.setAttribute("aria-hidden", "true");
      handle.title = labels[1];
    }
    rows.set(i, row);
    return row;
  }

  function paint() {
    if (destroyed || !grid) return;
    const draft = drag?.moved ? drag : pending;
    const move = draft?.grip ? draft : null;
    const set = draft?.set ?? selected;
    const first = Math.max(0, Math.floor(node.scrollTop / grid.step) - 1) * columns;
    const end = Math.min(items.length, (Math.ceil((node.scrollTop + node.clientHeight) / grid.step) + 1) * columns);
    const keep = new Set();
    function place(slot, i) {
      keep.add(i);
      const existing = rows.get(i);
      const row = existing || makeRow(i);
      const ghost = !!drag && drag === move && i === move.from;
      const x = grid.left(slot), y = grid.top(slot);
      row.style.transitionDuration = existing && !ghost ? ms + "ms" : "0ms";
      row.style.transform = "translate(" + (ghost ? drag.x : x) + "px," + (ghost ? drag.y : y) + "px)";
      row.style.width = grid.cell + "px";
      row.classList.toggle("ln-dragged", ghost);
      row.classList.toggle("ln-focused", i === active);
      if (selection !== "none") row.setAttribute("aria-selected", String(set.has(i)));
    }
    for (let slot = first; slot < end; slot++) place(slot, move ? sourceAt(slot, move.from, move.to) : slot);
    if (move && drag && !keep.has(move.from)) place(move.to, move.from);
    for (const [i, row] of rows) if (!keep.has(i)) { row.remove(); rows.delete(i); }
    if (rows.has(active)) node.setAttribute("aria-activedescendant", prefix + active);
    else node.removeAttribute("aria-activedescendant");
    const rect = draft?.rect;
    marquee.hidden = !rect;
    if (rect) Object.assign(marquee.style, {
      left: rect.x + "px", top: rect.y + "px", width: (rect.right - rect.x) + "px", height: (rect.bottom - rect.y) + "px"
    });
  }
  function fit() {
    if (!node.clientWidth || destroyed) return;
    // Vertical overflow can reduce the width available for the last column.
    table.style.height = collectionGrid(data, node.clientWidth).height + "px";
    grid = collectionGrid(data, node.clientWidth);
    table.classList.toggle("ln-narrow", grid.cell < 182);
    table.classList.toggle("ln-tiny", grid.cell < 100);
    if (restore) { node.scrollTop = restore.scroll; restore = null; }
    paint();
  }
  const resize = new ResizeObserver(fit);
  resize.observe(node);
  fit();
  listen(node, "scroll", paint);

  function range(a, b) {
    const indices = [];
    for (let i = Math.max(0, Math.min(a, b)); i <= Math.max(a, b); i++) if (enabled(i)) indices.push(i);
    return indices;
  }
  function select(indices, ctrl, shift) {
    if (!multiple && ctrl && selected.has(indices[0])) return new Set();
    const set = new Set(multiple && ctrl ? selected : []);
    for (const i of indices) {
      if (ctrl && !shift && set.has(i)) set.delete(i);
      else set.add(i);
    }
    return set;
  }
  function dispatch(change, i, set = selected, to = -1) {
    if (!available()) return;
    const grip = change === "reorder";
    if (grip && (to === i || to < 0)) { paint(); return; }
    pending = { grip, from: i, to, set, change };
    paint();
    const order = grip ? items.map((_, slot) => idAt(sourceAt(slot, i, to))) : [];
    const event = { type: "collection", id: layer.id, change, item: idAt(i),
      selected: grip ? data.selected.slice() : [...set].sort((a, b) => a - b).map(idAt), order };
    if (emit(event) === false) { pending = null; paint(); }
  }
  function target(change, i) {
    if (!enabled(i)) return;
    active = i;
    if (selection !== "none" && !selected.has(i)) {
      anchor = i;
      dispatch(change, i, new Set([i]));
    } else dispatch(change, i);
  }
  function pick(i, ctrl, shift) {
    if (selection === "none" || (i >= 0 && !enabled(i))) return;
    if (i >= 0 && (!shift || !multiple || anchor < 0)) anchor = i;
    const ids = i < 0 ? [] : multiple && shift ? range(anchor, i) : [i];
    dispatch("select", i, select(ids, ctrl, shift));
  }
  function point(e) {
    const box = node.getBoundingClientRect();
    return { x: (e.clientX - box.left) * layer.width / box.width, y: (e.clientY - box.top) * layer.height / box.height };
  }
  function update() {
    if (!drag?.moved) return;
    const b = { x: clamp(drag.point.x, 0, node.clientWidth), y: clamp(drag.point.y, 0, node.clientHeight) + node.scrollTop };
    drag.to = grid.hit(b.x, b.y, true);
    if (drag.grip) {
      drag.x = clamp(b.x - drag.dx, 0, node.clientWidth - grid.cell);
      drag.y = clamp(b.y - drag.dy, 0, grid.height - rowHeight);
    } else {
      drag.rect = grid.box(drag.start, b);
      const indices = columns === 1 && drag.from >= 0 ? range(drag.from, drag.to) : grid.intersect(drag.rect);
      drag.set = select(indices, drag.ctrl, drag.shift);
    }
    paint();
  }
  function speed() {
    const h = node.clientHeight, edge = Math.min(28, h / 4), y = drag.point.y;
    return clamp(y < edge ? y - edge : y > h - edge ? y - h + edge : 0, -32, 32);
  }
  function autoscroll() {
    scrollFrame = undefined;
    if (!drag?.moved || !available()) return;
    const top = node.scrollTop;
    node.scrollTop += Math.round(speed() * .65);
    if (node.scrollTop === top) return;
    update();
    scrollFrame = win.requestAnimationFrame(autoscroll);
  }
  function release() {
    const current = drag;
    drag = undefined;
    delete node.dataset.dragging;
    if (scrollFrame != null) win.cancelAnimationFrame(scrollFrame);
    scrollFrame = undefined;
    if (current && node.hasPointerCapture(current.pointer)) node.releasePointerCapture(current.pointer);
    return current;
  }
  function cancel() {
    rapid = null;
    if (!drag) return;
    active = release().focus;
    paint();
  }
  // The second press may precede the worker's response to the first one.
  // Recheck the stable ID against the next render before delivering activation.
  function second(i, at) {
    return i >= 0 && lastClick?.id === idAt(i) && win.performance.now() - lastClick.time < 400 &&
      Math.hypot(at.x - lastClick.x, at.y - lastClick.y) < 8;
  }
  listen(win, "pointerup", e => {
    if (!rapid || rapid.pointer !== e.pointerId) return;
    const entry = rapid;
    rapid = null;
    const i = remembered(entry.id);
    if (i == null || !visible() || !second(i, point(e))) return;
    lastClick = null;
    if (pending) activate = entry.id;
    else target("activate", i);
  });
  listen(node, "pointerdown", e => {
    if (!ready || !visible() || !grid || drag || !e.isPrimary || ![0, 2].includes(e.button)) return;
    const at = point(e);
    if (at.x >= node.clientWidth || at.y >= node.clientHeight) return;
    const start = { x: at.x, y: at.y + node.scrollTop };
    // While a cancelled drag settles, use the row the pointer actually hit.
    const hit = e.target.closest(".ln-list-row");
    const from = hit ? Number(hit.dataset.index) : grid.hit(start.x, start.y);
    if (from >= 0 && !enabled(from)) return;
    if (pending) {
      if (pending.change === "select" && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && second(from, at)) {
        rapid = { id: idAt(from), pointer: e.pointerId };
        e.preventDefault();
      }
      return;
    }
    const rect = hit?.getBoundingClientRect();
    const dx = rect ? (e.clientX - rect.left) * grid.cell / rect.width : start.x - grid.left(from);
    const dy = rect ? (e.clientY - rect.top) * rowHeight / rect.height : start.y - grid.top(from);
    const grip = e.button === 0 && from >= 0 && reorder && dx >= grid.cell - 24;
    e.preventDefault();
    node.focus({ preventScroll: true });
    node.setPointerCapture(e.pointerId);
    drag = { pointer: e.pointerId, from, grip, start, dx, dy, focus: active, at, point: at,
      right: e.button === 2, ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey };
    if (from >= 0) active = from;
    node.dataset.dragging = "true";
    paint();
  });
  function track(e) {
    if (!drag || drag.pointer !== e.pointerId || drag.right || (!drag.grip && !multiple)) return;
    drag.point = point(e);
    if (Math.hypot(drag.point.x - drag.at.x, drag.point.y - drag.at.y) >= 4) drag.moved = true;
    if (!drag.moved) return;
    update();
    if (speed() && scrollFrame == null) scrollFrame = win.requestAnimationFrame(autoscroll);
  }
  listen(node, "pointermove", track);
  listen(node, "pointerup", e => {
    if (!drag || drag.pointer !== e.pointerId) return;
    track(e);
    const d = release(), i = d.from;
    if (!available()) { paint(); return; }
    if (d.right) { target("context", i); return; }
    if (d.moved) {
      lastClick = null;
      if (d.grip) dispatch("reorder", i, selected, d.to);
      else {
        if (i >= 0) anchor = i;
        if (enabled(d.to)) active = d.to;
        dispatch("select", i, d.set);
      }
      return;
    }
    if (d.grip) { paint(); return; }
    const now = win.performance.now();
    if (!d.ctrl && !d.shift && second(i, d.at)) {
      lastClick = null;
      target("activate", i);
    } else {
      lastClick = i >= 0 && !d.ctrl && !d.shift ? { id: idAt(i), time: now, ...d.at } : null;
      pick(i, d.ctrl, d.shift);
    }
  });
  listen(node, "contextmenu", e => e.preventDefault());
  listen(node, "pointercancel", cancel);
  listen(node, "lostpointercapture", cancel);
  listen(win, "blur", cancel);
  function reveal(i) {
    const y = grid.top(i);
    if (y < node.scrollTop) node.scrollTop = y;
    if (y + rowHeight > node.scrollTop + node.clientHeight) node.scrollTop = y + rowHeight - node.clientHeight;
  }
  listen(node, "keydown", e => {
    if (!available() || !grid || e.isComposing || e.altKey) return;
    if (drag) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancel(); }
      return;
    }
    const delta = { ArrowUp: -columns, ArrowDown: columns, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const ctrl = e.ctrlKey || e.metaKey;
    const edge = e.key === "Home" || e.key === "End", paged = e.key === "PageUp" || e.key === "PageDown";
    if (delta || edge || paged) {
      e.preventDefault();
      if (active < 0) return;
      if (delta && ctrl && e.shiftKey && reorder) {
        const to = clamp(active + delta, 0, items.length - 1);
        if (!e.repeat && active !== to) { reveal(to); dispatch("reorder", active, selected, to); }
        return;
      }
      let next;
      if (paged) next = collectionPage(items, columns, active, e.key === "PageDown", Math.floor(node.clientHeight / grid.step));
      else {
        const step = edge ? (e.key === "Home" ? 1 : -1) : delta;
        next = edge ? (step > 0 ? 0 : items.length - 1) : active + step;
        while (next >= 0 && next < items.length && !enabled(next)) next += step;
      }
      if (!enabled(next) || next === active) return;
      if (anchor < 0) anchor = active;
      if (!e.shiftKey) anchor = next;
      active = next;
      reveal(active);
      if (e.shiftKey && multiple) pick(active, ctrl, true);
      else paint();
    } else if (ctrl && e.key.toLowerCase() === "a" && multiple) {
      e.preventDefault();
      if (!e.repeat) dispatch("select", -1, new Set(all()));
    } else if (enabled(active) && [" ", "Enter", "ContextMenu", "F10"].includes(e.key)) {
      if (e.key === "F10" && !e.shiftKey) return;
      e.preventDefault();
      if (e.repeat) return;
      if (e.key === " ") pick(active, ctrl || (multiple && !e.shiftKey), e.shiftKey);
      else target(e.key === "Enter" ? "activate" : "context", active);
    }
  });
  return {
    get interacting() { return !!drag; },
    snapshot: () => ({ scroll: node.scrollTop, focus: idAt(active), anchor: idAt(anchor), click: lastClick, rapid, activate }),
    enable() {
      ready = true;
      node.tabIndex = 0;
      node.setAttribute("aria-disabled", "false");
      if (activate) queueMicrotask(() => {
        const i = remembered(activate);
        activate = null;
        if (available() && i != null) target("activate", i);
      });
    },
    reject() { if (pending) { pending = lastClick = rapid = activate = null; paint(); } },
    destroy() { destroyed = true; release(); controller.abort(); resize.disconnect(); rows.clear(); }
  };
}
