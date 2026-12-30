// Lumina Extension API v1 · MIT · Local scene overlays, independent of script actions.
let sequence = 0;
const px = value => Number.parseFloat(value) || 0;
const clamp = (value, max) => Math.max(0, Math.min(value, max));

function side(start, end, extent, size, gap, preferBefore) {
  const before = start, after = extent - end;
  const preferred = preferBefore ? before : after;
  const flip = preferred < size + gap && preferred < Math.max(before, after);
  return preferBefore !== flip ? start - gap - size : end + gap;
}

// Scene geometry stays in logical pixels. Using screen rectangles here would
// apply the preview's scale twice and lose fractional positions on resize.
function place(stage, item) {
  const { anchor, panel, options } = item;
  const { width, height, gap = 6, placement = "auto" } = options;
  const sw = px(stage.style.width), sh = px(stage.style.height);
  const x = px(anchor.style.left), y = px(anchor.style.top);
  const right = x + px(anchor.style.width), bottom = y + px(anchor.style.height);
  const moved = [];
  const horizontal = placement === "left" || placement === "right";
  const left = clamp(horizontal ? side(x, right, sw, width, gap, placement === "left") : x, sw - width);
  const top = clamp(horizontal ? y : side(y, bottom, sh, height, gap, placement === "top"), sh - height);
  if (placement === "inline" && bottom + gap + height <= sh) {
    // Either shift every lower layer in the column, or leave the scene
    // untouched. Adjusting top keeps any animated transforms independent.
    const shift = gap + height;
    for (const node of stage.children) {
      if (node === anchor || !node.classList.contains("ln-layer") || node.classList.contains("ln-panel")) continue;
      const nx = px(node.style.left), ny = px(node.style.top);
      if (ny < bottom || nx >= right || nx + px(node.style.width) <= x) continue;
      if (ny + px(node.style.height) + shift > sh) {
        moved.length = 0;
        break;
      }
      moved.push([node, node.style.top]);
    }
    for (const [node, original] of moved) node.style.top = px(original) + shift + "px";
  }
  panel.style.left = left + "px";
  panel.style.top = top + "px";
  // Keep the small gap traversable even with zero close delay. Place the
  // bridge below real controls, so a button in the gap still receives input.
  if (item.bridge) {
    const gx = horizontal ? Math.min(right, left + width) : Math.max(left, x);
    const gy = horizontal ? Math.max(top, y) : Math.min(bottom, top + height);
    const gw = (horizontal ? Math.max(x, left) : Math.min(right, left + width)) - gx;
    const gh = (horizontal ? Math.min(bottom, top + height) : Math.max(top, y)) - gy;
    item.bridge.hidden = gw <= 0 || gh <= 0;
    Object.assign(item.bridge.style, {
      left: gx + "px", top: gy + "px", width: Math.max(0, gw) + "px", height: Math.max(0, gh) + "px"
    });
  }
  return moved;
}

export function createPopovers(stage, { restore, reducedMotion } = {}) {
  const doc = stage.ownerDocument;
  const root = stage.closest(".lumina-native") ?? stage;
  const controller = new AbortController();
  const entries = new Map();
  const listen = (node, type, fn, capture = false) =>
    node.addEventListener(type, fn, { capture, signal: controller.signal });
  const focus = node => node?.focus({ preventScroll: true });
  const inMenu = node => root.querySelector(".ln-part-menu")?.contains(node);
  const inside = (item, node) => item.anchor.contains(node) || item.panel.contains(node);
  let current, pending, closeTimer, openTimer, motion, pressed, returning = false;

  function cancelOpen() {
    clearTimeout(openTimer);
    pending = undefined;
  }

  function close(returnFocus = false) {
    clearTimeout(closeTimer);
    if (!current) return;
    const { anchor, panel, bridge, moved } = current;
    current = undefined;
    pressed = undefined;
    motion?.cancel();
    motion = undefined;
    panel.hidden = true;
    if (bridge) bridge.hidden = true;
    anchor.setAttribute("aria-expanded", "false");
    for (const [node, top] of moved) node.style.top = top;
    if (returnFocus && stage.contains(anchor)) {
      returning = true;
      focus(anchor);
      returning = false;
    }
  }

  function show(item, restoreOpen = false) {
    cancelOpen();
    if ((!restoreOpen && item.anchor.disabled) || item.disabled || !stage.contains(item.anchor)) return;
    clearTimeout(closeTimer);
    if (current === item) return;
    close();
    current = item;
    item.moved = place(stage, item);
    item.anchor.setAttribute("aria-expanded", "true");
    item.panel.hidden = false;
    if (!reducedMotion && !restoreOpen)
      motion = item.panel.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 100, easing: "ease-out" });
  }

  function activate(item, keyboard, last = false) {
    show(item);
    if (keyboard && current === item) {
      const controls = item.panel.querySelectorAll("button:enabled, input:enabled, .ln-collection[tabindex='0']");
      focus(controls[last ? controls.length - 1 : 0] ?? item.panel);
    }
  }

  function hover(item, node) {
    listen(node, "pointerenter", event => {
      if (event.pointerType === "touch" || item.anchor.disabled || root.querySelector(".ln-part-menu")) return;
      cancelOpen();
      if (current === item) clearTimeout(closeTimer);
      else if (node === item.anchor) {
        pending = item;
        openTimer = setTimeout(() => show(item), item.options.openDelay ?? 160);
      }
    });
    listen(node, "pointerleave", event => {
      if (event.pointerType === "touch") return;
      if (pending === item) cancelOpen();
      if (current !== item || inside(item, event.relatedTarget) || item.bridge?.contains(event.relatedTarget)) return;
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => {
        const active = stage.getRootNode().activeElement;
        const editing = item.panel.contains(active) && active.matches("input, :focus-visible");
        if (current === item && !editing && !item.anchor.matches(":focus-visible") && !inMenu(active))
          close();
      }, item.options.closeDelay ?? 240);
    });
  }

  function add(anchor, panel, layer) {
    const options = layer.popover;
    const trigger = options.trigger ?? "hover";
    const item = { id: layer.id, anchor, panel, options, disabled: layer.enabled === false };
    entries.set(layer.id, item);
    panel.hidden = true;
    panel.id = "ln-panel-" + ++sequence;
    panel.tabIndex = -1;
    panel.setAttribute("role", "group");
    panel.setAttribute("aria-label", layer.alt);
    anchor.type = "button";
    anchor.setAttribute("aria-controls", panel.id);
    anchor.setAttribute("aria-expanded", "false");
    if (trigger === "hover") {
      hover(item, anchor);
      hover(item, panel);
      if ((options.gap ?? 6) > 0) {
        const bridge = item.bridge = doc.createElement("div");
        bridge.hidden = true;
        bridge.style.position = "absolute";
        bridge.setAttribute("aria-hidden", "true");
        stage.prepend(bridge);
        hover(item, bridge);
      }
      listen(anchor, "focus", () => {
        if (!returning && anchor.matches(":focus-visible")) show(item);
      });
    }
    listen(anchor, "click", event => {
      if (trigger === "context" && event.detail) return;
      if (trigger === "click" && current === item) return close();
      activate(item, event.detail === 0);
    });
    if (trigger === "context") listen(anchor, "contextmenu", event => {
      event.preventDefault();
      activate(item, anchor.matches(":focus-visible"));
    });
    listen(anchor, "keydown", event => {
      if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      if (!event.repeat) activate(item, true, event.key === "ArrowUp");
    });
  }

  function finish() {
    if (!entries.size) return;
    const saved = entries.get(restore);
    if (saved) show(saved, true);
    function outside(event) {
      const target = event.composedPath()[0];
      cancelOpen();
      if (!current) return;
      // Keep a shifted control under the pointer until its click target is
      // resolved. Restoring it on pointerdown could silently eat that click.
      if (event.type === "pointerdown") pressed = current.moved.find(([node]) => node.contains(target))?.[0];
      if ((event.type === "pointerdown" || event.type === "focusin") && pressed?.contains(target)) return;
      if (inside(current, target)) return;
      // Account and launch menus are siblings of the stage. Keep the parent
      // panel alive while its own host menu holds focus.
      if (inMenu(target) && current.panel.querySelector('[aria-expanded="true"]')) return;
      close();
    }
    listen(doc, "pointerdown", outside, true);
    listen(doc, "focusin", outside, true);
    listen(doc, "click", outside, true);
    listen(doc, "contextmenu", outside, true);
    listen(doc, "keydown", event => {
      if (event.key !== "Escape" || event.isComposing || (!current && !pending) || inMenu(event.composedPath()[0])) return;
      if (event.composedPath()[0]?.dataset?.dragging === "true") return;
      event.preventDefault();
      event.stopPropagation();
      cancelOpen();
      close(true);
    }, true);
  }

  function destroy() {
    controller.abort();
    cancelOpen();
    close();
    for (const { bridge } of entries.values()) bridge?.remove();
    entries.clear();
  }

  return { add, finish, get openId() { return current?.id; }, destroy };
}
