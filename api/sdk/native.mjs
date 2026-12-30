// Lumina Extension API v1 · MIT · DOM preview for native pages and scenes.
// This renderer accepts data only. It never runs extension code or host effects.
import { createMaterials, createRail, hostImage, materialStyle, previewAccountNames, routeLabel, wallpaper } from "./appearance-preview.mjs";
import { createPopovers } from "./popover-preview.mjs";
import { mountCollection } from "./collection-preview.mjs";
import { mountScroll } from "./scroll-preview.mjs";
const kinds = ["heading", "text", "badge", "metric", "progress", "button", "input", "toggle", "divider", "spacer"];
const tones = ["normal", "muted", "accent", "success", "warning", "danger"];
const choice = (v, allowed) => allowed.includes(v) ? v : allowed[0];
const number = (v, min, max, fallback = min) => Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
const paint = v => typeof v === "string" && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v) ? v : "transparent";
const text = v => typeof v === "string" ? v : "";
const validId = id => typeof id === "string" && /^[a-zA-Z][a-zA-Z0-9._:-]{0,63}$/.test(id) &&
  !["constructor", "prototype", "__proto__"].includes(id);

export function createNative(root, { action, edit, gesture, collection, scroll, nativePart, windowControl }) {
  const doc = root.ownerDocument;
  root.classList.add("lumina-native");
  let page, scene, observer, materials, closeMenu, lastPick, wall;
  const composing = new WeakSet();
  const wheelTimes = new Map();

  function element(tag, token, parent) {
    const node = doc.createElement(tag);
    node.className = "ln-" + token;
    if (parent) parent.append(node);
    return node;
  }

  function reset(keepWall = false) {
    closeMenu?.();
    scene?.collections.forEach(list => list.destroy());
    scene?.regions.forEach(region => region.destroy());
    scene?.popovers?.destroy();
    scene?.rail?.destroy();
    observer?.disconnect();
    if (wall && !keepWall) {
      wall.playback?.disconnect();
      wall = undefined;
    }
    materials?.disconnect();
    materials = undefined;
    page?.main.getAnimations().forEach(a => a.cancel());
    scene?.stage.getAnimations({ subtree: true }).forEach(a => a.cancel());
    observer = page = scene = undefined;
    root.replaceChildren();
  }

  function values() {
    return Object.fromEntries(Array.from(root.querySelectorAll('input[type="text"][data-key]'), field =>
      [field.dataset.key, field.value]));
  }

  function visible(node) {
    const owner = node.dataset.owner;
    return root.contains(node) && (!owner || scene?.popovers?.openId === owner || scene?.regions.has(owner));
  }
  // Read geometry only on the actual user action, never on an animation frame.
  function actionable(event, node) {
    if (!event.isTrusted || doc.hidden || node.disabled || !visible(node)) return false;
    if (node.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) === false) return false;
    const bounds = root.getBoundingClientRect(), box = node.getBoundingClientRect();
    const region = node.closest(".ln-viewport")?.getBoundingClientRect();
    if (region && (box.right <= region.left || box.left >= region.right ||
        box.bottom <= region.top || box.top >= region.bottom)) return false;
    return box.width > 0 && box.height > 0 && box.right > bounds.left && box.left < bounds.right &&
      box.bottom > bounds.top && box.top < bounds.bottom;
  }

  function clickable(button, id) {
    button.type = "button";
    button.dataset.key = id;
    button.onclick = event => {
      if (!actionable(event, button)) return;
      const value = button.getAttribute("role") === "switch" ? button.getAttribute("aria-checked") !== "true" : null;
      action(id, value, values());
    };
  }

  // Native menus are anchored to the layer after scene scaling. Their actions
  // stay in the preview and never become script callbacks or privileged events.
  function menu(anchor, title, choices) {
    closeMenu?.();
    const popup = element("div", "part-menu", root);
    popup.setAttribute("role", "menu");
    popup.setAttribute("aria-label", title);
    anchor.setAttribute("aria-expanded", "true");
    element("strong", "part-title", popup).textContent = title;
    const outside = e => { if (!popup.contains(e.target)) closeMenu?.(); };
    closeMenu = (focus = false) => {
      doc.removeEventListener("pointerdown", outside, true);
      anchor.setAttribute("aria-expanded", "false");
      popup.remove();
      if (focus && root.contains(anchor)) anchor.focus({ preventScroll: true });
      closeMenu = undefined;
    };
    for (const choice of choices) {
      const button = element("button", "part-choice", popup);
      button.type = "button";
      button.setAttribute("role", "menuitem");
      button.textContent = routeLabel(choice, root.lang);
      button.onclick = event => {
        if (!actionable(event, button)) return;
        closeMenu?.(true);
        nativePart(choice);
      };
    }
    const base = root.getBoundingClientRect(), rect = anchor.getBoundingClientRect();
    // The entire simulated window can be scaled to fit a small browser.
    const scale = base.width / root.clientWidth || 1;
    const bottom = (rect.bottom - base.top) / scale + 6;
    const above = (rect.top - base.top) / scale - popup.offsetHeight - 6;
    const top = bottom + popup.offsetHeight > root.clientHeight ? above : bottom;
    popup.style.top = Math.max(0, Math.min(root.clientHeight - popup.offsetHeight, top)) + "px";
    popup.style.left = Math.max(0, Math.min(root.clientWidth - popup.offsetWidth, (rect.left - base.left) / scale)) + "px";
    popup.onkeydown = e => {
      if (e.key === "Escape") { e.stopPropagation(); closeMenu?.(true); }
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        const buttons = [...popup.querySelectorAll("button")];
        const next = buttons.indexOf(doc.activeElement) + (e.key === "ArrowDown" ? 1 : -1);
        e.preventDefault();
        buttons[(next + buttons.length) % buttons.length].focus();
      }
    };
    popup.onfocusout = e => { if (e.relatedTarget && !popup.contains(e.relatedTarget)) closeMenu?.(); };
    doc.addEventListener("pointerdown", outside, true);
    popup.querySelector("button").focus({ preventScroll: true });
  }

  function hosted(node, layer) {
    const target = layer.kind === "account" ? "account" : layer.part;
    const mode = layer.content ?? "auto";
    const t = key => routeLabel(key, root.lang);
    const { instances = [], current, bindings, permissions = [] } = scene.host;
    const item = instances.find(row => row.id === (target === "instance" ? layer.text : current));
    if (!["account", "instance", "logo", "launch", "version", "statusBar", "camera"].includes(target) || layer.id ||
        !["auto", "label", "icon", "custom"].includes(mode) || (mode === "custom" && !text(layer.alt).trim())) throw Error("invalid_view");
    if ((target === "instance" && (!item || !permissions.includes("instances.select"))) ||
        (["instance", "version", "camera"].includes(target) && !permissions.includes("instances.read")) ||
        (target === "camera" && !permissions.includes("instances.openFolder")) ||
        (target === "launch" && !permissions.includes("game.launch"))) throw Error("permission_denied");
    const account = Math.max(0, scene.host.accounts?.findIndex(slot => slot.current) ?? 0);
    const label = { account: previewAccountNames[account], instance: item?.name, logo: "Lumina", launch: t("launch"), camera: t("camera"),
      version: item ? [item.mcVersion, item.loader].filter(Boolean).join(" · ") : "—", statusBar: "Lumina · API 1" }[target];
    const portrait = target === "account" || target === "instance";
    const h = number(layer.height, 1, 1200), w = number(layer.width, 1, 1920);
    const side = Math.min(h, w);
    const size = Math.max(1, side - (layer.backdrop || layer.border > 0 ? 8 : 0));
    const autoIcon = mode === "auto" && (portrait || target === "camera");
    const showName = autoIcon && w >= 1.4 * h && w > side + 6;
    node.dataset.part = target;
    node.classList.add("ln-part");
    if (portrait && (mode === "icon" || mode === "auto")) {
      hostImage(node, { kind: target, width: size, height: size, alt: label, icon: scene.host.iconKey?.(item?.id) },
        target === "account" ? account : Math.max(0, instances.indexOf(item)));
    } else if (mode === "icon" || autoIcon) {
      const image = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      image.setAttribute("viewBox", "0 0 24 24");
      image.setAttribute("class", "lg-icon");
      image.setAttribute("width", size);
      image.setAttribute("height", size);
      image.setAttribute("aria-hidden", "true");
      const path = doc.createElementNS(image.namespaceURI, "path");
      path.setAttribute("d", {
        camera: "M3 6H7L9 3H15L17 6H21V20H3Z M16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13",
        logo: "M2 19L10 4L15 13L18 8L23 19Z", launch: "M6 3L21 12L6 21Z",
        statusBar: "M4 4H20V8H4Z M4 10H20V14H4Z M4 16H20V20H4Z", version: "M4 4H19L22 12L19 20H4L1 12Z"
      }[target]);
      if (target === "camera") {
        path.setAttribute("transform", "translate(3.84 3.84) scale(.68)");
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", "currentColor");
        path.setAttribute("stroke-width", 1.5);
      } else {
        path.setAttribute("transform", "translate(4.32 4.32) scale(.64)");
        path.setAttribute("fill", "currentColor");
      }
      image.append(path);
      node.append(image);
    }
    if (mode === "label" || (mode === "auto" && !autoIcon) || showName) {
      const caption = element("span", "caption", node);
      caption.textContent = label;
      if (showName) {
        const inset = (side - size) / 2;
        node.style.justifyContent = "start";
        node.style.paddingLeft = inset + "px";
        caption.style.paddingInline = (inset + 6) + "px 4px";
      }
    }
    node.setAttribute("aria-label", text(layer.alt) || label);
    if (!layer.enabled) return;
    node.type = "button";
    if (target === "instance") node.setAttribute("aria-pressed", String(item.id === current));
    if (target === "account") node.setAttribute("aria-haspopup", "menu");
    function invoke(trigger) {
      if (!visible(node) || node.disabled) return;
      const override = bindings?.[target]?.[trigger];
      if (override === "toggleRail" && scene.rail) return scene.rail.toggle();
      if (override && override !== "default") return nativePart(override);
      if (trigger === "primary") {
        if (target === "account") menu(node, label, ["accounts"]);
        if (target === "instance") nativePart("select", item.id);
        if (target === "logo") nativePart("size");
        if (target === "statusBar") nativePart("tasks");
        if (target === "camera") nativePart("camera");
        if (target === "launch") nativePart("launch");
      } else if (trigger === "context") {
        if (target === "instance") menu(node, label, ["overview", "mods", "instanceSettings"]);
        if (target === "launch") nativePart("worlds");
      } else if (trigger === "activate" && target === "instance") nativePart("overview");
    }
    node.onclick = e => {
      if (!actionable(e, node)) return;
      if (target === "instance" && e.detail) {
        const now = performance.now();
        const double = lastPick?.id === item.id && now - lastPick.at < 420;
        lastPick = double ? null : { id: item.id, at: now };
        if (double) return invoke("activate");
      }
      invoke("primary");
    };
    node.ondblclick = e => { if (target === "version" && actionable(e, node)) invoke("activate"); };
    node.oncontextmenu = e => { e.preventDefault(); if (actionable(e, node)) invoke("context"); };
    node.onauxclick = e => { if (e.button === 1 && actionable(e, node)) { e.preventDefault(); invoke("middle"); } };
  }

  // Zones deliver bounded gesture data only. They never call action() and do
  // not forward text, pointer motion, modifier keys or coordinates outside a zone.
  function hitArea(node, layer) {
    if (!Array.isArray(layer.triggers) || !text(layer.alt).trim()) throw new TypeError("invalid_view");
    const has = key => layer.triggers.includes(key);
    const active = () => !node.disabled && visible(node);
    const unit = n => Math.min(1, Math.max(0, n));
    const position = e => {
      const r = node.getBoundingClientRect();
      return { x: unit((e.clientX - r.left) / r.width), y: unit((e.clientY - r.top) / r.height) };
    };
    function emit(trigger, point, dx = 0, dy = 0, key = "") {
      if (!active() || !has(trigger)) return;
      gesture({ type: "gesture", id: layer.id, trigger, ...point, dx, dy, key });
    }
    node.type = "button";
    node.dataset.key = layer.id;
    node.setAttribute("aria-label", layer.alt);
    node.classList.add("ln-zone");
    let start, dragged = false;
    if (has("context")) node.oncontextmenu = event => event.preventDefault();
    node.onpointerdown = e => {
      if (!active() || !e.isPrimary || ![0, 2].includes(e.button)) return;
      dragged = false;
      start = { ...position(e), pointer: e.pointerId, button: e.button };
      if (e.button === 0 && has("drag")) node.setPointerCapture(e.pointerId);
    };
    node.onpointercancel = () => { start = undefined; };
    node.onpointerup = e => {
      const origin = start;
      start = undefined;
      if (!origin || e.pointerId !== origin.pointer || e.button !== origin.button) return;
      const point = position(e);
      if (e.button === 2) { emit("context", point); return; }
      if (has("drag") && (point.x !== origin.x || point.y !== origin.y)) {
        dragged = true;
        emit("drag", point, point.x - origin.x, point.y - origin.y);
      }
    };
    node.onclick = e => {
      if (e.detail === 0) {
        if (has("click") || has("double")) emit(has("click") ? "click" : "double", { x: .5, y: .5 });
        else emit("key", { x: .5, y: .5 }, 0, 0, "Enter");
      } else if (!dragged && e.button === 0) {
        if (has("click")) emit("click", position(e));
        else if (e.detail === 2) emit("double", position(e));
      }
    };
    if (has("wheel")) node.addEventListener("wheel", e => {
      if (!active() || e.ctrlKey || (!e.deltaX && !e.deltaY)) return;
      e.preventDefault();
      const now = performance.now();
      if (now - (wheelTimes.get(layer.id) ?? -Infinity) < 120) return;
      wheelTimes.set(layer.id, now);
      emit("wheel", position(e), Math.sign(e.deltaX), Math.sign(e.deltaY));
    }, { passive: false });
    if (has("key")) node.onkeydown = e => {
      if (!active() || e.altKey || e.ctrlKey || e.shiftKey || e.metaKey || e.isComposing) return;
      const key = e.key === " " ? "Space" : e.key;
      if (!["Enter", "Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(key)) return;
      e.preventDefault();
      if (!e.repeat) emit("key", { x: .5, y: .5 }, 0, 0, key);
    };
  }

  function field(input, id) {
    input.type = "text";
    input.dataset.key = id;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.oncompositionstart = () => composing.add(input);
    input.oninput = () => {
      if (composing.has(input) || input.disabled || !visible(input)) return;
      const value = Array.from(input.value.replace(/[\x00-\x1f\x7f-\x9f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/gu, ""))
        .slice(0, 1024).join("");
      if (value !== input.value) input.value = value;
      const retained = edit(values());
      if (retained && typeof retained[id] === "string") input.value = retained[id];
    };
    input.oncompositionend = () => { composing.delete(input); input.oninput(); };
    input.onkeydown = event => {
      if (event.key !== "Enter" || event.isComposing || composing.has(input) || !actionable(event, input)) return;
      event.preventDefault();
      if (!event.repeat) action(id, input.value, values());
    };
  }

  function makeCell(kind, id) {
    const tag = { heading: "h2", button: "button", toggle: "button", input: "input", divider: "hr" }[kind] ?? "div";
    const node = element(tag, kind);
    node.dataset.kind = kind;
    if (kind === "button" || kind === "toggle") {
      clickable(node, id);
      if (kind === "toggle") {
        node.setAttribute("role", "switch");
        element("span", "label", node);
        element("span", "track", node).setAttribute("aria-hidden", "true");
      }
    } else if (kind === "input") field(node, id);
    else if (kind === "metric" || kind === "progress") {
      element("span", "label", node);
      if (kind === "metric") element("strong", "value", node);
      else {
        node.setAttribute("role", "progressbar");
        element("span", "bar", element("span", "rail", node));
      }
    } else if (kind === "spacer") node.setAttribute("aria-hidden", "true");
    return node;
  }

  function updateCell(row, index, item, form) {
    const { kind, id } = item;
    const control = ["input", "button", "toggle"].includes(kind);
    if (!kinds.includes(kind) || (control && !validId(id))) throw new TypeError("invalid_view");
    // Reuse controls in place. Polling must not destroy an active IME session.
    let node = row.children[index];
    if (node?.dataset.kind !== kind || (control && node.dataset.key !== id)) {
      const next = makeCell(kind, id);
      if (node) node.replaceWith(next);
      else row.append(next);
      node = next;
    }
    const label = text(item.label);
    node.dataset.tone = choice(item.tone, tones);
    if (kind === "input") {
      node.placeholder = label;
      node.setAttribute("aria-label", label);
      const value = text(Object.hasOwn(form, id) ? form[id] : item.value);
      if (!composing.has(node) && node.value !== value) node.value = value;
    } else if (kind === "toggle") {
      node.firstChild.textContent = label;
      node.setAttribute("aria-checked", String(item.checked === true));
    } else if (kind === "button") {
      node.dataset.variant = choice(item.variant, ["secondary", "primary", "danger"]);
      node.disabled = item.enabled === false;
      node.textContent = label;
    } else if (kind === "metric") {
      node.firstChild.textContent = label;
      node.lastChild.textContent = text(item.value);
      node.lastChild.title = text(item.value);
    } else if (kind === "progress") {
      const percent = number(item.progress, 0, 1) * 100;
      node.setAttribute("aria-label", label);
      node.setAttribute("aria-valuenow", String(percent));
      node.firstChild.textContent = label;
      node.lastChild.firstChild.style.width = percent + "%";
    } else node.textContent = label;
  }

  function renderPage(view, form, reduced) {
    if (!Array.isArray(view.rows) || view.rows.length > 80) throw new TypeError("invalid_view");
    if (!page) {
      reset();
      const scroll = element("div", "scroll", root);
      const main = element("article", "page", scroll);
      page = { scroll, main, title: element("h1", "title", main),
        subtitle: element("p", "subtitle", main), rows: element("div", "rows", main) };
    }
    const { scroll, main, title, subtitle, rows } = page;
    const changed = text(view.title) !== title.textContent;
    const top = changed ? 0 : scroll.scrollTop;
    const focus = root.getRootNode().activeElement;
    const key = main.contains(focus) && focus?.dataset.key;
    const cursor = key && focus.localName === "input" && focus.type === "text" ?
      [focus.selectionStart, focus.selectionEnd, focus.selectionDirection] : null;

    title.textContent = text(view.title);
    subtitle.textContent = text(view.subtitle);
    subtitle.hidden = !subtitle.textContent;
    main.dataset.align = choice(view.align, ["center", "left", "right"]);
    main.style.maxWidth = number(view.width, 320, 1200, 800) + "px";
    main.style.setProperty("--ln-gap", number(view.gap, 0, 32, 10) + "px");
    view.rows.forEach((items, index) => {
      if (!Array.isArray(items) || items.length < 1 || items.length > 4) throw new TypeError("invalid_view");
      const row = rows.children[index] ?? element("div", "row", rows);
      row.dataset.count = String(items.length);
      row.style.setProperty("--ln-columns", items.map(item =>
        "minmax(0, " + number(item.weight, 1, 4) + "fr)").join(" "));
      items.forEach((item, i) => updateCell(row, i, item, form));
      while (row.childElementCount > items.length) row.lastChild.remove();
    });
    while (rows.childElementCount > view.rows.length) rows.lastChild.remove();

    if (key) {
      const next = Array.from(main.querySelectorAll("[data-key]")).find(node => node.dataset.key === key);
      if (next && next !== focus) next.focus({ preventScroll: true });
      if (cursor && next?.localName === "input" && !composing.has(next)) next.setSelectionRange(...cursor);
    }
    scroll.scrollTop = top;
    if (changed || reduced) main.getAnimations().forEach(a => a.cancel());
    if (changed && !reduced && ["fade", "slide", "rise"].includes(view.motion)) {
      const from = view.motion === "slide" ? "translateX(16px)" : view.motion === "rise" ? "translateY(12px)" : "none";
      main.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }],
        { duration: number(view.duration, 0, 800, 180), easing: "ease-out" });
    }
  }

  function pose(frame, alpha) {
    const x = number(frame.dx, -1920, 1920, 0);
    const y = number(frame.dy, -1200, 1200, 0);
    const scale = number(frame.scale, 0.01, 3, 1);
    return { transform: "translate(" + x + "px, " + y + "px) rotate(" + number(frame.angle, -3600, 3600, 0) + "deg) scale(" + scale + ")",
      opacity: alpha * number(frame.opacity, 0, 1, 1) };
  }

  function draw(stage, layer, duration, start, buttons, form, assets, savedLists) {
    const isButton = layer.kind === "button" || layer.kind === "toggle";
    const zone = layer.kind === "zone";
    const list = layer.kind === "collection";
    const part = layer.kind === "part" || layer.kind === "account";
    const interactive = isButton || zone || (part && layer.enabled);
    const isInput = layer.kind === "input", isSlider = layer.kind === "slider";
    const alpha = layer.enabled === false ? 0.55 : 1;
    const node = element(interactive ? "button" : isInput || isSlider ? "input" : "div", "layer", stage);
    if (layer.owner) node.dataset.owner = layer.owner;
    Object.assign(node.style, {
      left: number(layer.x, -1920, layer.owner ? 8192 : 1920) + "px",
      top: number(layer.y, -1200, layer.owner ? 16384 : 1200) + "px",
      width: number(layer.width, 1, 1920) + "px", height: number(layer.height, 1, 1200) + "px",
      backgroundColor: paint(layer.fill), color: paint(layer.color), borderRadius: number(layer.radius, 0, 600) + "px",
      boxShadow: "inset 0 0 0 " + number(layer.border, 0, 12) + "px " + paint(layer.stroke),
      fontSize: number(layer.size, 8, 128) + "px", fontWeight: number(layer.weight, 100, 900),
      opacity: alpha, textAlign: choice(layer.align, ["center", "left", "right"])
    });
    if (zone) hitArea(node, layer);
    if (part) hosted(node, layer);
    if (list) {
      if (!validId(layer.id) || scene.collections.has(layer.id) || layer.backdrop || layer.frames.some(f => f.angle))
        throw Error("invalid_view");
      const host = scene.host;
      const control = mountCollection(node, layer, {
        restore: savedLists?.get(layer.id), reduced: root.dataset.reduced === "true",
        scale: host.appearance?.motionScale, locale: root.lang,
        emit: collection, visible: () => visible(node)
      });
      scene.collections.set(layer.id, control);
    }
    if (layer.backdrop && (part || ["box", "button"].includes(layer.kind))) {
      const dark = root.dataset.nativeTheme !== "light";
      const model = { material: { ...layer.backdrop, radius: number(layer.radius, 0, 600) } };
      materials.attach(node, state => materialStyle(model, "community", "button", dark, state),
        { fill: layer.fill, ink: layer.color, stroke: node.style.boxShadow });
      node.style.backgroundColor = "transparent";
      node.style.boxShadow = "none";
    }
    if (layer.kind === "art") {
      // A public preview has no host artwork cache. Keep the fallback beneath
      // this translucent placeholder visible and never resolve a handle as a URL.
      node.classList.add("ln-art");
      if (layer.alt) {
        node.setAttribute("role", "img");
        node.setAttribute("aria-label", text(layer.alt));
      } else node.setAttribute("aria-hidden", "true");
    } else if (layer.kind === "document") {
      node.classList.add("ln-document");
      node.tabIndex = 0;
      node.dataset.document = layer.id;
      node.setAttribute("role", "document");
      node.textContent = layer.text;
      const previous = scene.documents.get(layer.id);
      if (previous?.textContent === layer.text) node.scrollTop = previous.scrollTop;
      scene.documents.set(layer.id, node);
    } else if (layer.kind === "accountSlot") {
      const index = scene.host.accounts.findIndex(slot => slot.id === layer.text);
      const name = previewAccountNames[index];
      node.setAttribute("aria-label", text(layer.alt) || name);
      if (layer.content !== "name") {
        const size = Math.min(layer.width, layer.height);
        hostImage(node, { kind: "account", width: size, height: size, alt: text(layer.alt) || name }, index);
      }
      if (layer.content === "avatar") {
        node.setAttribute("role", "img");
        node.style.justifyContent = "center";
      } else {
        if (layer.content === "full") node.style.gap = "6px";
        element("span", "caption", node).textContent = name;
      }
    } else if (layer.kind === "instanceIcon" || layer.kind === "minecraftIcon") {
      const size = { width: number(layer.width, 1, 1920), height: number(layer.height, 1, 1200) };
      const index = [...text(layer.text)].reduce((value, c) => value + c.codePointAt(0), 0);
      const icon = layer.kind === "minecraftIcon" ? layer.text : scene.host.iconKey?.(layer.text);
      node.style.justifyContent = "center";
      hostImage(node, { ...layer, ...size, alt: text(layer.alt), icon }, index);
    } else if (layer.kind === "image") {
      if (!Object.hasOwn(assets, layer.text) || !/^[a-z][a-z0-9_-]{0,47}$/.test(layer.text)) throw new TypeError("missing_asset");
      const img = element("img", "asset", node);
      img.src = "data:image/png;base64," + assets[layer.text];
      img.alt = text(layer.alt);
      img.style.width = img.style.height = "100%";
      img.style.objectFit = choice(layer.fit, ["contain", "cover", "fill"]);
    } else if (isSlider) {
      const steps = number(layer.steps, 1, 10000);
      node.type = "range";
      node.min = "0";
      node.max = String(steps);
      node.step = "1";
      node.value = String(Math.round(number(layer.position, 0, 1) * steps));
      node.dataset.key = layer.id;
      node.setAttribute("aria-label", text(layer.text));
      node.style.accentColor = paint(layer.color);
      node.onchange = event => {
        if (actionable(event, node)) action(layer.id, Number(node.value) / steps, values());
      };
    } else if (layer.kind === "path") {
      const data = text(layer.text);
      if (data.length > 12288 || !/^M [MLCQZ.0-9 ]+$/.test(data)) throw new TypeError("invalid_view");
      const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      const path = doc.createElementNS(svg.namespaceURI, "path");
      svg.setAttribute("width", "100%");
      svg.setAttribute("height", "100%");
      svg.setAttribute("viewBox", "0 0 " + number(layer.width, 1, 1920) + " " + number(layer.height, 1, 1200));
      svg.style.overflow = node.style.overflow = "visible";
      node.style.boxShadow = "none";
      node.style.backgroundColor = "transparent";
      node.setAttribute("aria-hidden", "true");
      path.setAttribute("d", data);
      path.setAttribute("fill", paint(layer.fill));
      path.setAttribute("stroke", paint(layer.stroke));
      path.setAttribute("stroke-width", String(number(layer.border, 0, 12)));
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      svg.append(path);
      node.append(svg);
    } else if (layer.kind === "box") node.setAttribute("aria-hidden", "true");
    else if (isInput) {
      field(node, layer.id);
      node.setAttribute("aria-label", text(layer.text));
      node.placeholder = text(layer.text);
      node.value = text(Object.hasOwn(form, layer.id) ? form[layer.id] : layer.value);
    } else if (!zone && !part && !list) {
      element("span", "caption", node).textContent = text(layer.text);
      if (layer.kind === "toggle") {
        node.setAttribute("role", "switch");
        node.setAttribute("aria-checked", String(layer.checked === true));
        const track = element("span", "track", node);
        track.setAttribute("aria-hidden", "true");
        track.style.backgroundColor = layer.checked ? paint(layer.stroke) : "currentColor";
        if (!layer.checked) track.style.opacity = "0.4";
      }
    }
    if (interactive || isInput || isSlider || list) {
      if (!part && !validId(layer.id)) throw new TypeError("invalid_view");
      if (isButton) clickable(node, layer.id);
      if (!list) node.disabled = true;
      const final = layer.frames.at(-1);
      if (layer.enabled && (final?.opacity ?? 1) > 0) {
        const readyAt = duration ? final?.at ?? 0 : 0;
        buttons.push({ node, readyAt, enable: list ? scene.collections.get(layer.id).enable : null });
      }
    }

    const frames = layer.frames;
    if (!frames.length) return;
    Object.assign(node.style, pose(frames.at(-1), alpha));
    if (!duration || frames.length === 1) return;
    // All layers share the same clock. Duplicate endpoint poses hold their
    // values before the first key and after the last, including delayed tracks.
    const keys = frames.map(frame => ({ ...pose(frame, alpha), offset: frame.at / duration }));
    if (keys[0].offset > 0) keys.unshift({ ...keys[0], offset: 0 });
    if (keys.at(-1).offset < 1) keys.push({ ...keys.at(-1), offset: 1 });
    node.animate(keys, { duration, easing: "linear", fill: "backwards" }).startTime = start;
  }

  function drawPanel(stage, layer) {
    const { popover } = layer;
    if (!popover || !validId(layer.id) || layer.owner || !text(layer.alt).trim()) throw Error("invalid_view");
    const anchor = element("button", "layer", stage);
    anchor.classList.add("ln-popover");
    anchor.type = "button";
    anchor.dataset.key = layer.id;
    anchor.setAttribute("aria-label", layer.alt);
    Object.assign(anchor.style, {
      left: number(layer.x, -1920, 1920) + "px", top: number(layer.y, -1200, 1200) + "px",
      width: number(layer.width, 1, 1920) + "px", height: number(layer.height, 1, 1200) + "px"
    });
    const panel = element("div", "panel", stage);
    panel.dataset.owner = layer.id;
    Object.assign(panel.style, {
      width: number(popover.width, 24, 1024) + "px", height: number(popover.height, 20, 800) + "px",
      backgroundColor: paint(layer.fill), borderRadius: number(layer.radius, 0, 600) + "px",
      boxShadow: "inset 0 0 0 " + number(layer.border, 0, 12) + "px " + paint(layer.stroke) + ", 0 10px 32px #04162A30"
    });
    scene.popovers.add(anchor, panel, layer);
    return panel;
  }

  function portableRail(backdrop, layer, width, height, opened) {
    const { permissions = [], instances = [], current, appearance = {}, bindings, page } = scene.host;
    if (!permissions.includes("instances.read") || !permissions.includes("instances.select")) throw Error("permission_denied");
    if (layer.owner || layer.width !== 52 || layer.height < 160 || layer.frames.length || !layer.enabled) throw Error("invalid_view");
    const holder = element("div", "rail-host", backdrop);
    const dark = root.dataset.nativeTheme !== "light";
    const styled = appearance.material || appearance.parts || appearance.pages?.[page]?.parts;
    return createRail(holder, {
      items: instances, selected: instances.findIndex(row => row.id === current),
      appearance, bindings, locale: root.lang, opened, portable: true,
      surface: styled ? (node, part) => materials.attach(node, state => materialStyle(appearance, page, part, dark, state)) : null,
      action: (target, index) => nativePart(target, instances[index]?.id),
      layout(rail, expanded) {
        // Only the anchor and height scale. The native rail always uses its own widths.
        const scale = Math.min(backdrop.clientWidth / width, backdrop.clientHeight / height);
        const sw = width * scale, sh = height * scale;
        const x = number(layer.x * scale, 0, Math.max(0, sw - 52));
        const anchorHeight = Math.min(sh, layer.height * scale);
        const y = number(layer.y * scale, 0, sh - anchorHeight);
        const right = x + 26 > sw / 2;
        const w = expanded ? 264 : 52, h = expanded ? Math.max(160, anchorHeight) : anchorHeight;
        // An unusually narrow canvas may leave gutters. The drawer uses
        // those if needed, but never leaves the space below the host bar.
        const left = (backdrop.clientWidth - sw) / 2 + x + (right ? 52 - w : 0);
        const top = (backdrop.clientHeight - sh) / 2 + y;
        holder.dataset.rail = right ? "right" : "left";
        Object.assign(rail.style, {
          left: number(left, 0, backdrop.clientWidth - w) + "px", top: number(top, 0, backdrop.clientHeight - h) + "px",
          width: w + "px", height: h + "px"
        });
      }
    });
  }

  // Draw a separate top plane. A frame button can never be a script action.
  function windowPlane(backdrop, frame, width, height) {
    const plane = element("div", "stage", backdrop);
    plane.classList.add("ln-frame");
    plane.style.width = width + "px";
    plane.style.height = height + "px";
    const paths = {
      close: "M4 4L14 14M4 14L14 4", minimize: "M3 9H15",
      move: "M3 9H15M9 3V15"
    };
    const seen = new Set(), regions = [];
    for (const control of frame) {
      const { role, x, y, width: w, height: h, glyph } = control;
      const move = role === "move";
      if (!Object.hasOwn(paths, role) || (!move && seen.has(role)) || ![x,y,w,h].every(Number.isFinite) ||
          x < 0 || y < 0 || x + w > width + .0001 || y + h > height + .0001 ||
          (move ? w < 48 || h < 16 : w < 24 || h < 24 || w > 128 || h > 128) ||
          !["system", "dot", "none"].includes(glyph) || !Number.isFinite(control.radius) ||
          control.radius < 0 || control.radius > 128 || Object.keys(control).length !== 11 ||
          [control.fill, control.color, control.hover, control.pressed].some(c =>
            paint(c) === "transparent" || move && (c.length !== 9 || !c.endsWith("00"))) ||
          move && glyph !== "none" || regions.some(r => x + w > r.x + .0001 && r.x + r.width > x + .0001 &&
            y + h > r.y + .0001 && r.y + r.height > y + .0001)) throw Error("invalid_frame");
      seen.add(role);
      regions.push(control);
      const node = element(move ? "div" : "button", "window-control", plane);
      node.dataset.role = role;
      node.title = routeLabel("window_" + role, root.lang);
      Object.assign(node.style, {
        left: x + "px", top: y + "px", width: w + "px", height: h + "px",
        borderRadius: number(control.radius, 0, 128) + "px", color: paint(control.color)
      });
      if (move) {
        node.onpointerdown = event => { if (event.button === 0) windowControl(role); };
        continue;
      }
      node.type = "button";
      node.setAttribute("aria-label", node.title);
      node.style.setProperty("--ln-frame-fill", paint(control.fill));
      node.style.setProperty("--ln-frame-hover", paint(control.hover));
      node.style.setProperty("--ln-frame-pressed", paint(control.pressed));
      node.onclick = () => windowControl(role);
      if (glyph === "dot") element("span", "window-dot", node);
      if (glyph !== "system") continue;
      const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 18 18");
      svg.setAttribute("width", "18");
      svg.setAttribute("height", "18");
      svg.setAttribute("aria-hidden", "true");
      const path = doc.createElementNS(svg.namespaceURI, "path");
      path.setAttribute("d", paths[role]);
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.4");
      path.setAttribute("stroke-linecap", "round");
      svg.append(path);
      node.append(svg);
    }
    if (!seen.has("move") || !seen.has("close")) throw Error("invalid_frame");
    return plane;
  }

  function renderScene(data, reduced, form, assets, host) {
    if (!Array.isArray(data.layers) || !data.layers.length || data.layers.length > 192)
      throw new TypeError("invalid_view");
    if (host.custom ? !Array.isArray(data.frame) || data.frame.length < 2 || data.frame.length > 8 :
      Object.hasOwn(data, "frame")) throw new TypeError("invalid_frame");
    let end = 0, count = 0, glass = 0, parts = 0, popovers = 0, railLayer, lists = 0, items = 0;
    const zones = new Set(), art = new Set(), documents = new Set(), regions = new Set();
    let region, children = 0;
    for (const layer of data.layers) {
      if (region && !layer.owner) {
        if (!children) throw Error("invalid_view");
        region = undefined;
      }
      if (region) {
        if (++children > 128) throw Error("too_large");
        if (layer.owner !== region.id || ["scroll", "popover"].includes(layer.kind) || layer.part === "rail" ||
            !(layer.x >= 0 && layer.y >= 0 && layer.x + layer.width <= region.scroll.contentWidth + .0001 &&
              layer.y + layer.height <= region.scroll.contentHeight + .0001)) throw Error("invalid_view");
      }
      if (layer.kind === "scroll") {
        if (!validId(layer.id) || regions.has(layer.id) || layer.owner || layer.frames?.length || layer.backdrop ||
            !layer.scroll || layer.width > data.width || layer.height > data.height) throw Error("invalid_view");
        if (regions.add(layer.id).size > 8) throw Error("too_large");
        region = layer;
        children = 0;
      }
      if (layer.kind === "accountSlot") {
        if (!host.permissions?.includes("accounts.show")) throw new TypeError("permission_denied");
        if (!host.accounts?.some(slot => slot.id === layer.text)) throw new TypeError("not_found");
        if (!["avatar", "name", "full"].includes(layer.content)) throw new TypeError("invalid_view");
      }
      if (layer.kind === "minecraftIcon" && !host.icons?.includes(layer.text)) throw new TypeError("invalid_argument");
      if (layer.kind === "art") {
        if (!host.permissions?.includes("catalog.read")) throw new TypeError("permission_denied");
        if (typeof layer.text !== "string" || !/^art-[0-9a-f]{32}$/.test(layer.text)) throw new TypeError("invalid_view");
        if (art.add(layer.text).size > 32) throw new TypeError("too_large");
      }
      if (layer.kind === "document") {
        if (!validId(layer.id) || documents.has(layer.id) || layer.frames?.length || layer.backdrop ||
            typeof layer.text !== "string" || !Number.isFinite(layer.size) || layer.size < 9 || layer.size > 48)
          throw new TypeError("invalid_view");
        if (documents.add(layer.id).size > 8 || new TextEncoder().encode(layer.text).length > 32768)
          throw new TypeError("too_large");
      }
      if (layer.kind === "collection") {
        if (!Array.isArray(layer.collection?.items)) throw Error("invalid_view");
        if (++lists > 8 || (items += layer.collection.items.length) > 4096) throw Error("too_large");
      }
      if (layer.kind === "popover" && ++popovers > 12) throw Error("too_large");
      if (layer.kind === "part" && layer.part === "rail") {
        if (railLayer) throw Error("too_large");
        railLayer = layer;
      }
      if (layer.backdrop && ++glass > 24) throw new TypeError("too_large");
      if ((layer.kind === "part" || layer.kind === "account") && ++parts > 32) throw new TypeError("too_large");
      if (layer.kind === "zone" && zones.add(layer.id).size > 32) throw new TypeError("too_large");
      if (!Array.isArray(layer.frames) || layer.frames.length > 64 || (count += layer.frames.length) > 768)
        throw new TypeError("invalid_view");
      let previous = -1;
      for (const { at } of layer.frames) {
        if (!Number.isInteger(at) || at <= previous || at > 10000) throw new TypeError("invalid_view");
        previous = at;
      }
      end = Math.max(end, previous);
    }
    if (region && !children) throw Error("invalid_view");
    const now = doc.timeline.currentTime ?? performance.now();
    const samePage = scene && scene.host.page === host.page && scene.host.projectKey === host.projectKey;
    const same = samePage && scene.play === data.play;
    const savedRegions = samePage && regions.size ? new Map([...scene.regions].map(([id, item]) => [id, item.snapshot()])) : null;
    const restore = same ? scene.popovers?.openId : undefined;
    const savedLists = same && lists ? new Map([...scene.collections].map(([id, list]) => [id, list.snapshot()])) : null;
    const savedDocs = same && documents.size ? new Map([...scene.documents].filter(([id]) => documents.has(id))
      .map(([id, node]) => [id, { textContent: node.textContent, scrollTop: node.scrollTop }])) : new Map();
    const expanded = same && scene.rail?.expanded && host.appearance?.instanceRail?.collapse !== "pick";
    for (const key of wheelTimes.keys()) if (!same || !zones.has(key)) wheelTimes.delete(key);
    const start = same ? scene.start : now;
    const duration = reduced || (same && scene.done) || now - start >= end ? 0 : end;
    const focus = same && root.getRootNode().activeElement;
    const key = focus && root.contains(focus) && focus.dataset.key;
    const cursor = key && focus.localName === "input" && focus.type === "text" ? [focus.selectionStart, focus.selectionEnd, focus.selectionDirection] : null;
    // Keep wallpaper animation time and decoded images across ordinary script
    // renders. A page, wallpaper or motion preference change starts a new view.
    const source = data.wallpaper === true && (host.localWallpaper || host.wallpaper);
    const sameWall = source && wall && wall.source === source && wall.page === host.page &&
      wall.reduced === reduced && wall.appearance === host.appearance && wall.local === !!host.localWallpaper;
    reset(sameWall);
    const backdrop = element("div", "backdrop", root);
    backdrop.style.backgroundColor = paint(data.background);
    if (source) {
      if (wall) backdrop.append(wall.node);
      else {
        const node = element("div", "wallpaper", backdrop);
        const appearance = host.appearance?.background ? host.appearance : { background: { source: "user" } };
        const playback = wallpaper(node, host.localWallpaper, { appearance, assets, wallpaper: host.wallpaper },
          reduced, host.wallpaperError, host.page);
        wall = { source, page: host.page, reduced, local: !!host.localWallpaper, appearance: host.appearance, node, playback };
      }
    }
    const stage = element("div", "stage", backdrop);
    if (glass || railLayer) materials = createMaterials(stage, { theme: root.dataset.nativeTheme, reducedMotion: reduced });
    stage.setAttribute("role", "group");
    stage.setAttribute("aria-label", text(data.title));
    const width = number(data.width, 320, 1920);
    const height = number(data.height, 200, 1200);
    const plane = host.custom ? windowPlane(backdrop, data.frame, width, height) : null;
    stage.style.width = width + "px";
    stage.style.height = height + "px";
    function fit() {
      const scale = Math.min(backdrop.clientWidth / width, backdrop.clientHeight / height);
      stage.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
      if (plane) plane.style.transform = stage.style.transform;
      scene?.rail?.fit();
    }
    observer = new ResizeObserver(fit);
    observer.observe(backdrop);
    fit();

    const buttons = [];
    scene = { play: data.play, stage, start, done: false, host, collections: new Map(), documents: savedDocs, regions: new Map() };
    if (popovers) scene.popovers = createPopovers(stage, { restore, reducedMotion: reduced });
    let panel;
    for (const layer of data.layers) {
      if (layer.kind === "scroll") {
        const control = mountScroll(element("div", "viewport", stage), layer, savedRegions?.get(layer.id), scroll);
        scene.regions.set(layer.id, control);
        panel = control.area;
        continue;
      }
      if (layer.kind === "popover") {
        panel = drawPanel(stage, layer);
        continue;
      }
      if (!layer.owner) panel = undefined;
      else if (panel?.dataset.owner !== layer.owner) throw Error("invalid_view");
      if (layer !== railLayer) draw(panel ?? stage, layer, duration, start, buttons, form, assets, savedLists);
    }
    scene.popovers?.finish();
    if (railLayer) scene.rail = portableRail(backdrop, railLayer, width, height, expanded);
    // A looping illustration must not hold the rest of the UI hostage.
    // Share a clock between controls that settle on the same frame.
    const groups = new Map([[duration, []]]);
    for (const button of buttons) {
      const { readyAt } = button;
      if (!groups.has(readyAt)) groups.set(readyAt, []);
      groups.get(readyAt).push(button);
    }
    for (const [at, group] of groups) {
      function ready() {
        if (scene?.stage !== stage) return;
        if (at === duration) scene.done = true;
        for (const { node, enable } of group) {
          if (enable) enable();
          else node.disabled = false;
        }
        if (key && !stage.contains(doc.activeElement)) {
          const target = group.find(b => b.node.dataset.key === key)?.node;
          target?.focus({ preventScroll: true });
          if (target?.localName === "input" && target.type === "text" && cursor) target.setSelectionRange(...cursor);
        }
      }
      if (at <= now - start) ready();
      else {
        const clock = stage.animate([], at);
        clock.onfinish = ready;
        clock.startTime = start;
      }
    }
    scene.regions.forEach(region => region.finish());
  }

  function render(view, { locale = "en", theme = "light", reducedMotion = false, form = {}, assets = {}, host = {} } = {}) {
    if (host.custom && !view.scene) throw new TypeError("invalid_frame");
    root.lang = choice(locale, ["en", "zh-CN", "zh-TW"]);
    root.dataset.nativeTheme = choice(theme, ["light", "dark", "oled"]);
    root.dataset.reduced = String(!!reducedMotion);
    if (view.scene) renderScene(view.scene, reducedMotion, form, assets, host);
    else renderPage(view, form, reducedMotion);
  }

  const interacting = () => !!scene && ([...scene.collections.values()].some(list => list.interacting) ||
    [...scene.regions.values()].some(region => region.interacting));
  const reject = () => scene?.collections.forEach(list => list.reject());
  return { render, reset, interacting, reject };
}
