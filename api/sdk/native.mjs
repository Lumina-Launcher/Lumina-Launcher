// Lumina Extension API v1 · MIT · DOM preview for native pages and scenes.
// This renderer accepts data only. It never runs extension code or host effects.
const kinds = ["heading", "text", "badge", "metric", "progress", "button", "input", "toggle", "divider", "spacer"];
const tones = ["normal", "muted", "accent", "success", "warning", "danger"];
const choice = (v, allowed) => allowed.includes(v) ? v : allowed[0];
const number = (v, min, max, fallback = min) => Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
const paint = v => typeof v === "string" && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v) ? v : "transparent";
const text = v => typeof v === "string" ? v : "";
const validId = id => typeof id === "string" && /^[a-zA-Z][a-zA-Z0-9._:-]{0,63}$/.test(id) &&
  !["constructor", "prototype", "__proto__"].includes(id);

export function createNative(root, { action, edit }) {
  const doc = root.ownerDocument;
  root.classList.add("lumina-native");
  let page, scene, observer;
  const composing = new WeakSet();

  function element(tag, token, parent) {
    const node = doc.createElement(tag);
    node.className = "ln-" + token;
    if (parent) parent.append(node);
    return node;
  }

  function reset() {
    observer?.disconnect();
    page?.main.getAnimations().forEach(a => a.cancel());
    scene?.stage.getAnimations({ subtree: true }).forEach(a => a.cancel());
    observer = page = scene = undefined;
    root.replaceChildren();
  }

  function values() {
    return Object.fromEntries(Array.from(root.querySelectorAll('input[type="text"][data-key]'), field =>
      [field.dataset.key, field.value]));
  }

  function clickable(button, id) {
    button.type = "button";
    button.dataset.key = id;
    button.onclick = () => {
      if (button.disabled || !root.contains(button)) return;
      const value = button.getAttribute("role") === "switch" ? button.getAttribute("aria-checked") !== "true" : null;
      action(id, value, values());
    };
  }

  function field(input, id) {
    input.type = "text";
    input.dataset.key = id;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.oncompositionstart = () => composing.add(input);
    input.oninput = () => {
      if (composing.has(input)) return;
      const value = Array.from(input.value.replace(/[\x00-\x1f\x7f-\x9f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/gu, ""))
        .slice(0, 1024).join("");
      if (value !== input.value) input.value = value;
      const retained = edit(values());
      if (retained && typeof retained[id] === "string") input.value = retained[id];
    };
    input.oncompositionend = () => { composing.delete(input); input.oninput(); };
    input.onkeydown = event => {
      if (event.key !== "Enter" || event.isComposing || composing.has(input)) return;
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

  function draw(stage, layer, duration, start, buttons, form, assets) {
    const isButton = layer.kind === "button" || layer.kind === "toggle";
    const isInput = layer.kind === "input", isSlider = layer.kind === "slider";
    const alpha = layer.enabled === false ? 0.55 : 1;
    const node = element(isButton ? "button" : isInput || isSlider ? "input" : "div", "layer", stage);
    Object.assign(node.style, {
      left: number(layer.x, -1920, 1920) + "px", top: number(layer.y, -1200, 1200) + "px",
      width: number(layer.width, 1, 1920) + "px", height: number(layer.height, 1, 1200) + "px",
      backgroundColor: paint(layer.fill), color: paint(layer.color), borderRadius: number(layer.radius, 0, 600) + "px",
      boxShadow: "inset 0 0 0 " + number(layer.border, 0, 12) + "px " + paint(layer.stroke),
      fontSize: number(layer.size, 8, 128) + "px", fontWeight: number(layer.weight, 100, 900),
      opacity: alpha, textAlign: choice(layer.align, ["center", "left", "right"])
    });
    if (layer.kind === "image") {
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
      node.onchange = () => {
        if (root.contains(node) && !node.disabled) action(layer.id, Number(node.value) / steps, values());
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
    } else {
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
    if (isButton || isInput || isSlider) {
      if (!validId(layer.id)) throw new TypeError("invalid_view");
      if (isButton) clickable(node, layer.id);
      node.disabled = true;
      const final = layer.frames.at(-1);
      if (layer.enabled && (final?.opacity ?? 1) > 0) {
        const readyAt = duration ? final?.at ?? 0 : 0;
        buttons.push({ node, readyAt });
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

  function renderScene(data, reduced, form, assets) {
    if (!Array.isArray(data.layers) || !data.layers.length || data.layers.length > 192)
      throw new TypeError("invalid_view");
    let end = 0, count = 0;
    for (const layer of data.layers) {
      if (!Array.isArray(layer.frames) || layer.frames.length > 64 || (count += layer.frames.length) > 768)
        throw new TypeError("invalid_view");
      let previous = -1;
      for (const { at } of layer.frames) {
        if (!Number.isInteger(at) || at <= previous || at > 10000) throw new TypeError("invalid_view");
        previous = at;
      }
      end = Math.max(end, previous);
    }
    const now = doc.timeline.currentTime ?? performance.now();
    const same = scene && scene.play === data.play;
    const start = same ? scene.start : now;
    const duration = reduced || (same && scene.done) || now - start >= end ? 0 : end;
    const focus = same && root.getRootNode().activeElement;
    const key = focus && root.contains(focus) && focus.dataset.key;
    const cursor = key && focus.localName === "input" && focus.type === "text" ? [focus.selectionStart, focus.selectionEnd, focus.selectionDirection] : null;
    reset();
    const backdrop = element("div", "backdrop", root);
    backdrop.style.backgroundColor = paint(data.background);
    const stage = element("div", "stage", backdrop);
    stage.setAttribute("role", "group");
    stage.setAttribute("aria-label", text(data.title));
    const width = number(data.width, 320, 1920);
    const height = number(data.height, 200, 1200);
    stage.style.width = width + "px";
    stage.style.height = height + "px";
    function fit() {
      const scale = Math.min(backdrop.clientWidth / width, backdrop.clientHeight / height);
      stage.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
    }
    observer = new ResizeObserver(fit);
    observer.observe(backdrop);
    fit();

    const buttons = [];
    scene = { play: data.play, stage, start, done: false };
    for (const layer of data.layers) draw(stage, layer, duration, start, buttons, form, assets);
    // A looping illustration must not hold the rest of the UI hostage.
    // Share a clock between controls that settle on the same frame.
    const groups = new Map([[duration, []]]);
    for (const { node, readyAt } of buttons) {
      if (!groups.has(readyAt)) groups.set(readyAt, []);
      groups.get(readyAt).push(node);
    }
    for (const [at, group] of groups) {
      function ready() {
        if (scene?.stage !== stage) return;
        if (at === duration) scene.done = true;
        for (const button of group) button.disabled = false;
        if (key && !stage.contains(doc.activeElement)) {
          const target = group.find(b => b.dataset.key === key);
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
  }

  function render(view, { locale = "en", theme = "light", reducedMotion = false, form = {}, assets = {} } = {}) {
    root.lang = choice(locale, ["en", "zh-CN", "zh-TW"]);
    root.dataset.nativeTheme = choice(theme, ["light", "dark", "oled"]);
    root.dataset.reduced = String(!!reducedMotion);
    if (view.scene) renderScene(view.scene, reducedMotion, form, assets);
    else renderPage(view, form, reducedMotion);
  }

  return { render, reset };
}
