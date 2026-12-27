// Lumina Extension API v1 · MIT. This exact adapter also ships in Lumina.
// The native host independently checks all data, requests and effects.
function createLumina(input, transport) {
  "use strict";
  const { event, form, state, storage, locale, extension } = input;
  const permissions = new Set(extension.permissions);
  const has = permission => permissions.has(permission);
  function fail(code, detail = "") {
    throw Object.assign(new Error(detail ? code + ": " + detail : code), { code });
  }
  function requirePermission(permission) {
    if (!has(permission)) fail("permission_denied", permission);
  }
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const isObject = x => x && typeof x === "object" && !Array.isArray(x);
  function string(value, length, label, empty = true) {
    if (typeof value !== "string" || (!empty && !value.trim()) || [...value].length > length ||
        /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(value))
      fail("invalid_argument", label);
    return value;
  }
  function integer(value, min, max, name) {
    if (!Number.isInteger(value) || value < min || value > max) fail("invalid_argument", name);
    return value;
  }
  function choice(value, options, name) {
    if (!options.includes(value)) fail("invalid_argument", name);
    return value;
  }
  function id(value) {
    if (typeof value !== "string" || !/^[a-zA-Z][a-zA-Z0-9._:-]{0,63}$/.test(value) ||
        ["constructor", "prototype", "__proto__"].includes(value)) fail("invalid_id", String(value).slice(0, 64));
    return value;
  }
  function text(value, limit = 2048) {
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return string(value, limit, "text");
  }
  function localized(value) {
    if (typeof value === "string") return value;
    const result = value?.[locale] ?? value?.en ?? value?.["zh-CN"] ?? value?.["zh-TW"];
    if (typeof result !== "string") fail("invalid_argument", "translation");
    return result;
  }
  const tone = value => choice(value, ["normal", "muted", "accent", "success", "warning", "danger"], "tone");
  const cell = (kind, fields = {}) => ({ kind, ...fields });
  const designs = has("ui.webview2") && typeof createDesigns === "function" ? createDesigns(extension.name) : null;
  const native = has("ui.scene") && typeof createScene === "function" ? createScene(extension.name, !!input.reducedMotion, form, input.assets) : null;
  const ui = Object.freeze({
    scene(layers, options = {}) {
      requirePermission("ui.scene");
      if (!native) fail("unsupported_api");
      const scene = native.build(layers, options);
      return { ...ui.page(scene.title, [], { motion: "none" }), scene };
    },
    webview2(markup, options = {}) {
      requirePermission("ui.webview2");
      if (!designs) fail("unsupported_api");
      const screen = designs.screen(markup, options);
      return { ...ui.page(screen.title, [], { motion: "none" }), screen };
    },
    heading: label => cell("heading", { label: text(label, 160) }),
    text: (label, color = "normal") => cell("text", { label: text(label), tone: tone(color) }),
    badge: (label, color = "accent") => cell("badge", { label: text(label, 120), tone: tone(color) }),
    metric: (label, value, color = "normal") => cell("metric", { label: text(label, 120), value: text(value, 160), tone: tone(color) }),
    progress(label, value, color = "accent") {
      if (!Number.isFinite(value) || value < 0 || value > 1) fail("invalid_argument", "progress");
      return cell("progress", { label: text(label, 120), progress: value, tone: tone(color) });
    },
    button(key, label, variant = "secondary", enabled = true) {
      if (typeof enabled !== "boolean") fail("invalid_argument", "enabled");
      return cell("button", { id: id(key), label: text(label, 120), enabled,
        variant: choice(variant, ["primary", "secondary", "danger"], "variant") });
    },
    input(key, placeholder, value) {
      id(key);
      if (value === undefined) value = own(form, key) ? form[key] : "";
      return cell("input", { id: key, label: text(placeholder, 160), value: string(value, 1024, "input") });
    },
    toggle(key, label, checked) {
      if (typeof checked !== "boolean") fail("invalid_argument", "checked");
      return cell("toggle", { id: id(key), label: text(label, 120), checked });
    },
    divider: () => cell("divider"),
    spacer: () => cell("spacer"),
    span: (item, weight) => ({ ...item, weight: integer(weight, 1, 4, "weight") }),
    row: (...cells) => cells,
    page(title, items, options = {}) {
      if (!Array.isArray(items) || items.length > 80) fail("invalid_view", "up to 80 rows");
      const known = ["subtitle", "width", "gap", "motion", "duration", "align"];
      for (const key of Object.keys(options)) if (!known.includes(key)) fail("invalid_view", key);
      const { subtitle = "", width = 800, gap = 10, motion = "fade", duration = 180, align = "center" } = options;
      const seen = new Set();
      const rows = items.map((row, index) => {
        const cells = Array.isArray(row) ? row : [row];
        if (cells.length < 1 || cells.length > 4) fail("invalid_view", "row " + (index + 1));
        for (const item of cells) {
          if (!isObject(item) || !["heading", "text", "badge", "metric", "progress", "button", "input",
            "toggle", "divider", "spacer"].includes(item.kind)) fail("invalid_view", "row " + (index + 1));
          if (item.id) {
            if (seen.has(item.id)) fail("duplicate_id", item.id);
            seen.add(item.id);
          }
        }
        return cells;
      });
      return { title: string(title, 120, "title", false), subtitle: text(subtitle, 240), rows,
        width: integer(width, 320, 1200, "width"), gap: integer(gap, 0, 32, "gap"),
        motion: choice(motion, ["fade", "slide", "rise", "none"], "motion"),
        duration: integer(duration, 0, 800, "duration"), align: choice(align, ["left", "center", "right"], "align") };
    }
  });
  let effect = null;
  let toast = "";
  function action(value, permission) {
    if (permission) requirePermission(permission);
    if (event.type !== "action") fail("gesture_required");
    if (effect) fail("effect_limit");
    effect = value;
  }
  // Public code can add commands and libraries to this extension, never to the host.
  // Each event receives a fresh registry, including all files bundled from lib/.
  const factories = new Map(), instances = new Map(), loading = new Set(), commands = new Map(), handlers = new Map();
  function register(map, key, fn) {
    id(key);
    if (typeof fn !== "function" || map.has(key) || map.size >= 128) fail("invalid_registration", key);
    map.set(key, fn);
  }
  const lumina = Object.freeze({
    define(key, factory) { register(factories, key, factory); },
    use(key) {
      if (instances.has(key)) return instances.get(key);
      if (!factories.has(key)) fail("missing_library", key);
      if (loading.has(key)) fail("circular_library", key);
      loading.add(key);
      try {
        const api = factories.get(key)(ctx, lumina);
        if (!api || typeof api.then === "function") fail("invalid_registration", key);
        instances.set(key, api);
        return api;
      } finally { loading.delete(key); }
    },
    libraries() { return [...factories.keys()]; },
    register(key, fn) { register(commands, key, fn); },
    call(key, ...args) {
      if (!commands.has(key)) fail("unknown_command", key);
      return commands.get(key)(...args);
    },
    commands() { return [...commands.keys()]; },
    on(type, fn) {
      id(type);
      if (typeof fn !== "function" || handlers.size >= 128) fail("invalid_registration");
      const set = handlers.get(type) ?? new Set();
      if (set.size >= 32) fail("invalid_registration");
      set.add(fn);
      handlers.set(type, set);
      return () => set.delete(fn);
    },
    async emit(type, payload) {
      for (const fn of [...(handlers.get(type) || [])]) await fn(payload, ctx);
    }
  });

  let calls = 0;
  async function request(method, args, permission) {
    requirePermission(permission);
    if (++calls > 4) fail("request_limit");
    const reply = await transport({ method, ...args });
    if (!reply.ok) fail(reply.error || "network_error");
    return reply.value;
  }
  function server(address) {
    if (!extension.servers.includes(address)) fail("server_denied");
    return address;
  }
  const net = Object.freeze({
    get: url => request("get", { url }, "network"),
    post: (url, body) => request("post", { url, body }, "network")
  });
  const styles = [];
  function css(source) {
    requirePermission("ui.webview2");
    styles.push(string(source, 98304, "CSS"));
  }
  function declarations(properties) {
    if (!isObject(properties)) fail("invalid_argument", "CSS properties");
    return Object.entries(properties).map(([key, value]) => {
      const prop = key.startsWith("--") ? key : key.replace(/[A-Z]/g, c => "-" + c.toLowerCase());
      if (!/^[a-zA-Z-][a-zA-Z0-9-]*$/.test(prop) || /[{};]/.test(String(value))) fail("invalid_argument", prop);
      return prop + ":" + String(value) + ";";
    }).join("");
  }
  function route(replace, key, params) {
    id(key);
    if (!isObject(params)) fail("invalid_argument", "params");
    const history = ctx.state.$routes ?? [];
    if (replace) history.pop();
    ctx.state.$routes = [...history, { key, params }].slice(-32);
  }
  const navigate = ["home", "browse", "settings", "extensions", "blueprints", "overview", "mods",
    "accounts", "tasks", "create", "import", "export", "instanceSettings", "community"];
  const catalog = query => request("catalog", { query }, "catalog.read");
  const setting = (key, value) => action({ type: "setting", key, value }, "settings.write");
  const bool = value => typeof value === "boolean" ? value : fail("invalid_argument", "boolean");
  const ctx = {
    window: input.window ?? { width: 900, height: 560, scale: 1 },
    limits: input.limits ?? { perEvent: 4, stateBytes: 65536, storageBytes: 65536 },
    html: designs?.html, scene: native?.scene,
    router: {
      current() { return ctx.state.$routes?.at(-1)?.key ?? "home"; },
      params() { return ctx.state.$routes?.at(-1)?.params ?? {}; },
      go(key, params = {}) {
        if (!ctx.state.$routes) route(false, "home", {});
        route(false, key, params);
      },
      replace(key, params = {}) { route(true, key, params); },
      back() {
        if (!this.canGoBack()) return false;
        ctx.state.$routes.pop();
        return true;
      },
      canGoBack() { return (ctx.state.$routes?.length ?? 0) > 1; },
      reset(key = "home", params = {}) { ctx.state.$routes = []; route(false, key, params); },
      render(pages) {
        const key = this.current();
        if (!own(pages, key) || typeof pages[key] !== "function") fail("unknown_route", key);
        return pages[key](ctx, this.params());
      }
    },
    styles: {
      add: css,
      rule(selector, properties) { css(selector + "{" + declarations(properties) + "}"); },
      variables(values) {
        this.rule(":root", Object.fromEntries(Object.entries(values).map(([k,v]) => ["--" + k.replace(/^--/, ""), v])));
      },
      media(condition, rules) { css("@media " + condition + "{" + rules + "}"); }
    },
    motion: {
      reduced: !!input.reducedMotion,
      keyframes(name, frames) {
        if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(name) || !Array.isArray(frames) || frames.length < 2 || frames.length > 120)
          fail("invalid_argument", "keyframes");
        const steps = frames.map((frame, i) => {
          const { offset = i / (frames.length - 1), ...rest } = frame;
          if (!Number.isFinite(offset) || offset < 0 || offset > 1) fail("invalid_argument", "offset");
          return (offset * 100).toFixed(3) + "%{" + declarations(rest) + "}";
        });
        css("@keyframes " + name + "{" + steps.join("") + "}");
        return name;
      },
      animate(selector, name, options = {}) {
        const { duration = 240, delay = 0, easing = "ease-out", iterations = 1, fill = "both", direction = "normal" } = options;
        integer(duration, 0, 60000, "duration");
        integer(delay, 0, 60000, "delay");
        if (iterations !== "infinite") integer(iterations, 1, 10000, "iterations");
        const animation = [name, duration + "ms", easing, delay + "ms", iterations, direction, fill].join(" ");
        ctx.styles.rule(selector, { animation: this.reduced ? "none" : animation });
      },
      stagger(selector, name, count, gap = 50, options = {}) {
        integer(count, 1, 64, "count"); integer(gap, 0, 1000, "gap");
        for (let i = 0; i < count; i++)
          this.animate(selector + ":nth-child(" + (i + 1) + ")", name, { ...options, delay: (options.delay ?? 0) + i * gap });
      },
      transition(selector, properties, duration = 180, easing = "ease") {
        integer(duration, 0, 60000, "duration");
        ctx.styles.rule(selector, { transition: this.reduced ? "none" : properties.map(prop => prop + " " + duration + "ms " + easing).join(",") });
      },
      sequence(selector, steps) {
        let elapsed = 0;
        const animations = steps.map(({ name, duration = 240, easing = "ease-out" }) => {
          integer(duration, 0, 60000, "duration");
          const css = name + " " + duration + "ms " + easing + " " + elapsed + "ms forwards";
          elapsed += duration;
          return css;
        });
        ctx.styles.rule(selector, { animation: this.reduced ? "none" : animations.join(",") });
        return elapsed;
      }
    },
    format: {
      bytes(n) {
        if (!Number.isFinite(n) || n < 0) fail("invalid_argument", "bytes");
        const k = Math.min(4, Math.max(0, Math.floor(Math.log2(n || 1) / 10)));
        return Number((n / 1024 ** k).toFixed(1)) + " " + ["B", "KiB", "MiB", "GiB", "TiB"][k];
      },
      duration(seconds) {
        if (!Number.isFinite(seconds) || seconds < 0) fail("invalid_argument", "duration");
        return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, Math.floor(seconds) % 60]
          .map(x => String(x).padStart(2, "0")).join(":");
      },
      percent(value, digits = 0) {
        if (!Number.isFinite(value)) fail("invalid_argument", "percent");
        return (100 * value).toFixed(integer(digits, 0, 4, "digits")) + "%";
      },
      server(address) {
        server(address);
        const parts = /^(\[[^\]]+\]|[^:]+)(?::(\d+))?$/.exec(address);
        return { host: parts[1].replace(/^\[|\]$/g, ""), port: Number(parts[2] || 25565) };
      }
    },
    tasks: {
      list() { requirePermission("tasks.read"); return input.tasks.slice(); },
      get(key) { return this.list().find(task => task.id === key) ?? null; },
      active() { return this.list().filter(task => task.status === "running"); },
      summary() {
        const list = this.list();
        return { total: list.length, running: list.filter(t => t.status === "running").length,
          failed: list.filter(t => t.status === "failed").length, completed: list.filter(t => t.status === "completed").length };
      },
      cancel(key) { action({ type: "cancel", id: string(key, 96, "task", false) }, "tasks.cancel"); }
    },
    settings: {
      get() { requirePermission("settings.read"); return { ...input.settings }; },
      setTheme(value) { setting("theme", choice(value, ["light", "dark", "oled", "system"], "theme")); },
      setLocale(value) { setting("locale", choice(value, ["zh-CN", "en-US", "system"], "locale")); },
      setAdaptive(value) { setting("adaptive", bool(value)); },
      setRememberSize(value) { setting("rememberSize", bool(value)); },
      setMinimizeToTray(value) { setting("minimizeToTray", bool(value)); }
    },
    catalog: {
      search(text, filters = {}) { return catalog({ ...filters, kind: "search", text }); },
      project(id) { return catalog({ kind: "project", id }); },
      files(id, filters = {}) { return catalog({ ...filters, kind: "files", id }); },
      categories(type = "mod") { return catalog({ kind: "categories", type }); },
      open(id, kind = "mod") { action({ type: "project", id, kind: choice(kind, ["mod", "modpack", "resourcepack", "shader"], "type") }, "catalog.read"); }
    },
    assets: {
      list() {
        requirePermission("ui.scene");
        return Object.entries(input.assets ?? {}).map(([name, size]) => ({ name, ...size }));
      },
      has(name) { requirePermission("ui.scene"); return own(input.assets ?? {}, id(name)); },
      get(name) { return this.has(name) ? { name, ...input.assets[name] } : null; }
    },
    ui, event, form, state, locale, extension, theme: input.theme, app: input.app, t: localized, has,
    storage: {
      get(key, fallback) { requirePermission("storage"); return own(storage, id(key)) ? storage[key] : fallback; },
      set(key, value) {
        requirePermission("storage");
        if (value === undefined) fail("invalid_argument", "storage value");
        storage[id(key)] = value;
      },
      has(key) { requirePermission("storage"); return own(storage, id(key)); },
      update(key, fn, fallback) {
        const value = fn(this.get(key, fallback));
        this.set(key, value);
        return value;
      },
      delete(key) { requirePermission("storage"); return delete storage[id(key)]; },
      keys() { requirePermission("storage"); return Object.keys(storage); },
      clear() { requirePermission("storage"); for (const key of Object.keys(storage)) delete storage[key]; }
    },
    instances: {
      current() { requirePermission("instances.read"); return input.instances.find(x => x.id === input.current) ?? null; },
      list() { requirePermission("instances.read"); return input.instances.slice(); },
      get(id) { return this.list().find(x => x.id === id) ?? null; },
      running() { return this.list().filter(x => x.running); },
      select(id) { action({ type: "select", id: string(id, 255, "instance", false) }, "instances.select"); }
    },
    content: {
      list: (kind = "mods") => request("content", {
        kind: choice(kind, ["mods", "resourcepacks", "shaderpacks", "worlds"], "kind")
      }, "content.read")
    },
    blueprints: { materials() { requirePermission("blueprints.read"); return input.materials; } },
    servers: { status: address => request("status", { address: server(address) }, "servers.status") },
    net,
    social(origin, session) {
      requirePermission("network");
      if (!extension.origins.includes(origin)) fail("origin_denied");
      return createSocial(net, origin, session);
    },
    game: {
      launch() { action({ type: "launch" }, "game.launch"); },
      join(address) { action({ type: "join", address: server(address) }, "game.join"); }
    },
    clipboard: { write(value) { action({ type: "copy", text: string(value, 8192, "clipboard", false) }, "clipboard.write"); } },
    files: { exportText(value) { action({ type: "export", text: string(value, 65536, "export", false) }, "files.export"); } },
    navigate(target) {
      action({ type: "navigate", target: choice(target, navigate, "target") });
    },
    toast(message) {
      if (toast) fail("effect_limit");
      if (event.type !== "action") fail("gesture_required");
      toast = string(message, 200, "toast", false);
    }
  };
  return { ctx, ui, html: designs?.html, scene: native?.scene, lumina,
    async run(main) {
      await lumina.emit(event.type, event);
      if (event.type === "action") await lumina.emit("action:" + event.id, event);
      return this.finish(await main(ctx));
    },
    finish(view) {
    if (!isObject(view) || !Array.isArray(view.rows)) fail("invalid_view", "return ui.page(...)");
    if (!isObject(ctx.state)) fail("invalid_state");
    if (styles.length && !view.screen) fail("invalid_view", "CSS needs ui.webview2");
    if (view.screen) view.css = styles.join("\n");
    return { view, state: ctx.state, storage, effect, toast };
  }};
}
