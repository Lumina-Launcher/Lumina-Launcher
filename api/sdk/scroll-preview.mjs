// MIT · Browser approximation of a host-owned mixed-content viewport.
// Scrolling changes only this local transform. The script gets at most a settled
// position, and only after opting in. Coordinates stay in logical scene units.
const clamp = (n, max) => Math.max(0, Math.min(max, n));
const valid = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;

export function scrollPosition(layer, previous) {
  const { width, height, scroll } = layer;
  const { contentWidth, contentHeight, startX, startY, notify } = scroll ?? {};
  const maxX = contentWidth - width, maxY = contentHeight - height;
  if (!valid(width, 24, 1920) || !valid(height, 20, 1200) || !valid(contentWidth, width, 8192)
      || !valid(contentHeight, height, 16384) || !valid(startX, 0, maxX) || !valid(startY, 0, maxY)
      || typeof notify !== "boolean") throw Error("invalid_view");
  const x = previous?.startX === startX ? clamp(previous.x, maxX) : startX;
  const y = previous?.startY === startY ? clamp(previous.y, maxY) : startY;
  return { x, y, maxX, maxY, startX, startY };
}

export function mountScroll(viewport, layer, previous, emit) {
  const doc = viewport.ownerDocument, win = doc.defaultView;
  const { id, scroll, width, height } = layer;
  const { maxX, maxY, startX, startY, ...position } = scrollPosition(layer, previous);
  const handlers = new AbortController();
  const listen = (node, name, handler, options) => node.addEventListener(name, handler, { signal: handlers.signal, ...options });
  function add(token, parent = viewport) {
    const node = doc.createElement("div");
    node.className = "ln-" + token;
    parent.append(node);
    return node;
  }
  viewport.dataset.scroll = id;
  viewport.setAttribute("role", "region");
  viewport.setAttribute("aria-label", layer.alt || id);
  viewport.tabIndex = maxX || maxY ? 0 : -1;
  Object.assign(viewport.style, { left: layer.x + "px", top: layer.y + "px", width: width + "px", height: height + "px" });
  const area = add("area");
  area.dataset.owner = id;
  Object.assign(area.style, { width: scroll.contentWidth + "px", height: scroll.contentHeight + "px" });
  const now = () => win.performance.now();
  let timer, due = 0, drag, ready = false;
  function schedule(deadline = now() + 150) {
    win.clearTimeout(timer);
    due = deadline;
    timer = win.setTimeout(() => {
      due = 0;
      if (!drag && ready && viewport.isConnected && !doc.hidden)
        emit({ type: "scroll", id, x: position.x, y: position.y, maxX, maxY });
    }, Math.max(0, deadline - now()));
  }
  function paint() {
    area.style.transform = "translate(" + -position.x + "px," + -position.y + "px)";
    for (const bar of bars) bar.paint();
  }
  function move(x, y, manual = true) {
    x = clamp(x, maxX);
    y = clamp(y, maxY);
    if (position.x === x && position.y === y) return;
    position.x = x;
    position.y = y;
    paint();
    win.clearTimeout(timer);
    due = 0;
    if (manual && scroll.notify) {
      if (drag) drag.changed = true;
      else schedule();
    }
  }

  // Bars overlay content, so the available width and height stay identical
  // with or without a vertical or horizontal overflow.
  function scrollbar(axis, size, max, other) {
    if (!max) return null;
    const horizontal = axis === "x";
    const track = add("region-track");
    track.dataset.axis = axis;
    track.setAttribute("aria-hidden", "true");
    const length = Math.max(1, size - (other ? 10 : 0));
    const thumb = add("region-thumb", track);
    const fraction = size / (size + max);
    const span = Math.max(Math.min(20, length / 2), length * fraction);
    const travel = length - span;
    const dimension = horizontal ? "width" : "height";
    track.style[dimension] = length + "px";
    thumb.style[dimension] = span + "px";
    const offset = () => position[axis] / max * travel;
    const pointer = event => {
      const box = track.getBoundingClientRect();
      return length * (horizontal ? (event.clientX - box.left) / box.width : (event.clientY - box.top) / box.height);
    };
    const update = event => {
      if (!drag || drag.track !== track || event.pointerId !== drag.pointer || !travel) return;
      const next = max * (pointer(event) - drag.grab) / travel;
      if (horizontal) move(next, position.y);
      else move(position.x, next);
    };
    listen(track, "pointerdown", e => {
      if (drag || !e.isPrimary || e.button !== 0) return;
      e.preventDefault();
      viewport.focus({ preventScroll: true });
      const at = pointer(e) - offset();
      drag = { track, pointer: e.pointerId, changed: !!due, grab: at >= 0 && at <= span ? at : span / 2 };
      win.clearTimeout(timer);
      due = 0;
      track.setPointerCapture(e.pointerId);
      update(e);
    });
    listen(track, "pointermove", update);
    const release = e => {
      if (!drag || drag.track !== track || e.pointerId !== drag.pointer) return;
      const { changed } = drag;
      drag = undefined;
      if (changed && scroll.notify) schedule();
    };
    listen(track, "pointerup", release);
    listen(track, "pointercancel", release);
    listen(track, "lostpointercapture", release);
    return { paint() { thumb.style[horizontal ? "left" : "top"] = offset() + "px"; } };
  }
  const bars = [scrollbar("x", width, maxX, maxY), scrollbar("y", height, maxY, maxX)].filter(Boolean);
  paint();

  listen(viewport, "wheel", e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || !ready || drag) return;
    const child = e.target.closest(".ln-document,.ln-collection");
    const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
    const dy = e.shiftKey ? 0 : e.deltaY;
    if (child && (dy < 0 && child.scrollTop > 0 ||
        dy > 0 && child.scrollTop + child.clientHeight < child.scrollHeight - .5)) return;
    if (!dx && !dy) return;
    e.preventDefault();
    const bounds = viewport.getBoundingClientRect();
    const unit = (size, pixels) => e.deltaMode === 2 ? size : e.deltaMode === 1 ? 16 : size / pixels;
    move(position.x + dx * unit(width, bounds.width), position.y + dy * unit(height, bounds.height));
  }, { passive: false });

  listen(viewport, "pointerdown", e => {
    if (e.button === 0 && e.target === area && (maxX || maxY)) viewport.focus({ preventScroll: true });
  });
  listen(viewport, "keydown", e => {
    if (!ready || drag || e.defaultPrevented || e.altKey || e.metaKey || e.isComposing || e.target !== viewport) return;
    let { x, y } = position;
    if (e.key === "Home" || e.key === "End") {
      const end = e.key === "End";
      if (e.ctrlKey || e.shiftKey || !maxY) x = end ? maxX : 0;
      if (e.ctrlKey || !e.shiftKey) y = end ? maxY : 0;
    } else if (e.ctrlKey) return;
    else if (e.key === "PageUp" || e.key === "PageDown" || e.key === " ") {
      const step = e.key === "PageUp" || (e.key === " " && e.shiftKey) ? -.9 : .9;
      if (maxY) y += step * height;
      else x += step * width;
    } else if (e.key === "ArrowUp") y -= 40;
    else if (e.key === "ArrowDown") y += 40;
    else if (e.key === "ArrowLeft") x -= 40;
    else if (e.key === "ArrowRight") x += 40;
    else return;
    e.preventDefault();
    move(x, y);
  });
  listen(viewport, "focusin", e => {
    if (!ready || !area.contains(e.target) || !e.target.matches(":focus-visible")) return;
    const view = viewport.getBoundingClientRect(), rect = e.target.getBoundingClientRect();
    // When the focused control fills the viewport, keep its current portion
    // visible instead of jumping to the first row of a tall collection.
    const shift = (a, b, low, high) => Math.max(Math.min(a - low, b - high), Math.min(0, Math.max(a - low, b - high)));
    move(position.x + shift(rect.left, rect.right, view.left, view.right) * width / view.width,
      position.y + shift(rect.top, rect.bottom, view.top, view.bottom) * height / view.height, false);
  });
  return {
    area,
    get interacting() { return !!drag; },
    finish() {
      ready = true;
      if (previous?.focused && (maxX || maxY)) viewport.focus({ preventScroll: true });
      if (scroll.notify && previous?.due && previous.startX === startX && previous.startY === startY &&
          position.x === previous.x && position.y === previous.y) schedule(previous.due);
    },
    snapshot: () => ({ ...position, startX, startY, due, focused: doc.activeElement === viewport }),
    destroy() { ready = false; handlers.abort(); win.clearTimeout(timer); }
  };
}
