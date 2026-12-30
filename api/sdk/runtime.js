// Lumina Extension API v1 · MIT. This exact adapter also ships in Lumina.
// The native host independently checks all data, requests and effects.
function createLumina(input, transport) {
  "use strict";
  const { form, state, storage, locale } = input;
  let event = input.event;
  // Keep the original grants separate from mutable script state and previews.
  const extension = Object.freeze({
    ...input.extension,
    permissions: Object.freeze([...(input.extension.permissions ?? [])]),
    origins: Object.freeze([...(input.extension.origins ?? [])]),
    servers: Object.freeze([...(input.extension.servers ?? [])])
  });
  const limits = Object.freeze({ perEvent: 12, rawPerEvent: 4, stateBytes: 65536, storageBytes: 65536, ...input.limits });
  // Only the original action grants a single native effect. A scene gesture
  // can update state but cannot turn itself into a privileged click.
  const eventType = event?.type, eventId = event?.id;
  const app = Object.freeze({ ...input.app, features: Object.freeze([...(input.app?.features ?? [])]) });
  const permissions = new Set(extension.permissions);
  const has = permission => permissions.has(permission);
  const custom = has("ui.scene") && input.window?.custom === true;
  const insetTop = !custom && (has("ui.scene") || has("ui.webview2")) ? 38 : 0;
  const viewport = Object.freeze(Object.defineProperty({
    width: input.window?.width ?? 900, height: input.window?.height ?? 560 - insetTop,
    scale: input.window?.scale ?? 1, insetTop, custom
  }, "resetSize", { value: () => system("resetSize") }));
  const tabs = (input.navigation ?? []).filter(item => {
    if (item.kind === "core") return ["home", "browse", "settings", "extensions"].includes(item.id);
    if (!has("extensions.read")) return false;
    return item.kind === "official" ? ["create", "terrain"].includes(item.id)
      : item.kind === "community" && typeof item.id === "string" && item.id.startsWith("community.");
  }).map(({ id, label, active, folded, kind }) => ({ id, label, active, folded, kind }));
  const validExtension = key => typeof key === "string" && key.length <= 64 &&
    /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)+$/.test(key) &&
    !/^(?:lumina[.-]|org\.lumina\.|(?:con|prn|aux|nul|com[1-9]|lpt[1-9])\.)/.test(key);
  const validEntry = key => typeof key === "string" && /^[a-z][a-z0-9_-]{0,31}$/.test(key);
  const entries = Object.freeze((input.entries ?? []).filter(item =>
    (item.extension === extension.id || has("extensions.read")) && validExtension(item.extension) && validEntry(item.id)
  ).map(({ extension, name, id, title }) => Object.freeze({ extension, name, id, title })));
  const hasEntry = (owner, id) => entries.some(entry => entry.extension === owner && entry.id === id);
  function fail(code, detail = "") {
    throw Object.assign(new Error(detail ? code + ": " + detail : code), { code });
  }
  function requirePermission(permission) {
    if (!has(permission)) fail("permission_denied", permission);
  }
  // One registry per wire operation. New actions have to opt in explicitly,
  // including host dialogs that require only a genuine user interaction.
  const localRead = ["instances.read", "content.read"];
  const modManage = [...localRead, "mods.manage"];
  const modInstall = [...modManage, "catalog.read", "content.install"];
  const localPage = page => page === "localMod" || page === "modVersions";
  let rowIndex;
  const currentInstance = (id = input.current) => rowIndex
    ? rowIndex.get(id) : input.instances?.find(item => item.id && item.id === id);
  const gameState = (id = input.current) => {
    if (!currentInstance(id)) return null;
    const scoped = input.instanceStates && Object.hasOwn(input.instanceStates, id) ? input.instanceStates[id] : null;
    return scoped ?? (id === input.current ? input.launchState ?? null : null);
  };
  const accounts = has("accounts.show") ? (input.accounts ?? []).map(({ id, current, reauth }) =>
    Object.freeze({ id, current, reauth })) : [];
  const accountId = id => typeof id === "string" && /^acct-[0-9a-f]{32}$/.test(id)
    ? id : fail("invalid_argument", "account handle");
  const requestGrants = {
    get: ["network"], post: ["network"], status: ["servers.status"],
    catalog: ["catalog.read"], sources: ["catalog.read"], minecraft: ["versions.read"], loaders: ["versions.read"],
    detail: ["catalog.read"], file: ["catalog.read"], changelog: ["catalog.read"],
    fileStatus: ["catalog.read", "content.read", "instances.read"],
    installed: ["catalog.read", "content.read", "instances.read"], modPage: localRead,
    packPreview: ["packs.import"], packEntries: ["instances.read", "packs.export"],
    worlds: localRead, localMod: localRead, trashPage: localRead, modVersions: [...localRead, "catalog.read"],
    instanceProfile: ["instances.read", "instances.details"], instanceIcons: ["instances.read"],
    instanceMemory: ["instances.read", "instances.details"], javaList: ["settings.read"], javaChoices: ["settings.read"],
    content: ["content.read"], mods: ["content.read"]
  };
  const actionGrants = {
    launch: ["game.launch"], join: ["game.join"], select: ["instances.select"],
    folder: ["instances.read", "instances.openFolder"], mod: ["content.read", "mods.toggle"],
    cancel: ["tasks.cancel"], setting: ["settings.write"], project: ["catalog.read"], install: [],
    projectLink: ["catalog.read"], back: [], gameplay: [], localMod: [],
    instance: ["instances.read", "instances.details", "instances.write"], account: ["accounts.show"],
    official: ["extensions.read"], system: [], section: ["instances.read", "instances.select"], pack: [],
    copy: ["clipboard.write"], export: ["files.export"], navigate: [], original: [], dialog: [], tab: [], entry: []
  };
  const installGrants = {
    create: ["versions.read", "game.install"],
    loader: ["versions.read", "game.install", "instances.read"],
    content: ["catalog.read", "content.install", "instances.read"],
    modpack: ["catalog.read", "content.install"]
  };
  const gameGrants = {
    playWorld: [...localRead, "game.launch"], move: ["instances.read", "instances.reorder"],
    cancelStart: ["instances.read", "game.control"], stop: ["instances.read", "game.control"]
  };
  const modGrants = {
    open: localRead, versions: localRead, pin: modManage, trash: modManage, restore: modManage,
    identify: [...localRead, "catalog.read", "mods.identify"],
    reveal: [...localRead, "instances.openFolder"],
    update: modInstall, install: modInstall
  };
  const manageJava = ["settings.read", "java.manage"];
  const packGrants = {
    pick: requestGrants.packPreview, import: requestGrants.packPreview, discard: requestGrants.packPreview,
    export: requestGrants.packEntries, cancelExport: requestGrants.packEntries
  };
  const diagnostics = ["settings.read", "settings.write"];
  const systemGrants = {
    javaScan: manageJava, javaInstall: manageJava, javaCancel: manageJava, javaImport: manageJava,
    checkNetwork: diagnostics, probeRoutes: diagnostics, saveReport: diagnostics,
    openDataFolder: ["data.openFolder"], resetSize: ["settings.write"]
  };
  function authorize(table, operation) {
    if (!Object.hasOwn(table, operation)) fail("unsupported_api");
    for (const permission of table[operation]) requirePermission(permission);
  }
  if (has("ui.scene") && has("ui.webview2")) fail("invalid_permissions");
  // @contract OBSERVABLE
  const OBSERVABLE = ["theme","navigation","tasks","settings","instances","mods","extensions","accounts","requests","packs"];
  let watching;
  function checkTopic(topic) {
    if (!OBSERVABLE.includes(topic)) fail("invalid_argument", "topic");
    switch (topic) {
      case "theme": case "navigation": case "requests": return;
      case "packs": if (has("packs.import")) return; return requirePermission("packs.export");
      case "accounts": return requirePermission("accounts.show");
      case "tasks": case "settings": case "instances": case "extensions":
        return requirePermission(topic + ".read");
      case "mods": return requirePermission("content.read");
      default: fail("invalid_argument", "topic");
    }
  }
  if (eventType === "change") {
    const { topics } = event;
    if (!Array.isArray(topics) || !topics.length || topics.length > OBSERVABLE.length ||
        new Set(topics).size !== topics.length) fail("invalid_argument", "topics");
    for (const topic of topics) checkTopic(topic);
    Object.freeze(topics);
    Object.freeze(event);
  }
  if (eventType === "entry") {
    if (!hasEntry(extension.id, eventId)) fail("not_found", "entry");
    if (Object.keys(event).some(k => !["type", "id", "instanceId"].includes(k))) fail("invalid_argument", "entry");
    const { instanceId } = event;
    const visible = has("instances.read") && typeof instanceId === "string" && instanceId &&
      input.instances?.filter(row => row.id === instanceId).length === 1;
    event = Object.freeze({ type: "entry", id: eventId, ...(visible ? { instanceId } : {}) });
  }
  if (eventType === "gesture" || eventType === "collection" || eventType === "scroll") {
    requirePermission("ui.scene");
    if (eventType === "collection") {
      Object.freeze(event.selected);
      Object.freeze(event.order);
    } else if (eventType === "scroll") {
      id(eventId);
      const { x, y, maxX, maxY } = event;
      if (![x, y, maxX, maxY].every(Number.isFinite) || x < 0 || y < 0 ||
          x > maxX || y > maxY || maxX > 8192 || maxY > 16384 ||
          Object.keys(event).some(k => !["type", "id", "x", "y", "maxX", "maxY"].includes(k)))
        fail("invalid_argument", "scroll");
    }
    Object.freeze(event);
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
  const native = has("ui.scene") && typeof createScene === "function"
    ? createScene(extension.name, !!input.reducedMotion, form, input.assets,
      has("instances.read") ? input.instances : undefined, permissions, custom, accounts)
    : null;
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
  let effect = null, effectTarget;
  let toast = "";
  function action(value, scope) {
    authorize(actionGrants, value.type);
    if (value.type === "install") authorize(installGrants, value.request.kind);
    if (value.type === "gameplay") authorize(gameGrants, value.request.kind);
    if (value.type === "localMod") authorize(modGrants, value.request.kind);
    if (value.type === "system") authorize(systemGrants, value.request.kind);
    if (value.type === "pack") authorize(packGrants, value.request.kind);
    if (value.type === "instance" && value.request.kind === "setJava") requirePermission("settings.read");
    if (value.type === "account" && value.request.kind === "select") requirePermission("accounts.select");
    if (value.type === "original" && localPage(value.target)) authorize(requestGrants, "localMod");
    if (value.type === "original" && value.target === "contentDetail") requirePermission("catalog.read");
    if (value.type === "entry" && value.extension !== extension.id) requirePermission("extensions.read");
    if (eventType !== "action") fail("gesture_required");
    if (effect) fail("effect_limit");
    if (value.type === "account" && value.request.kind !== "add" &&
        !accounts.some(slot => slot.id === value.request.id)) fail("not_found", "account");
    if (value.type === "instance") {
      const instance = currentInstance(scope);
      if (!instance) fail("no_instance");
      if (value.request.kind === "duplicate" && (instance.running || (gameState(scope) ?? "idle") !== "idle"))
        fail("instance_busy");
    }
    if (value.type === "back" && input.canGoBack !== true) fail("invalid_argument", "no parent page");
    if (value.type === "original" && value.target === "contentDetail" && (app.page !== "contentDetail" || !input.project))
      fail("invalid_argument", "use ctx.catalog.open()");
    if (value.type === "original" && localPage(value.target) &&
        (value.target !== app.page || !input.localMod || !currentInstance()))
      fail("invalid_argument", "use ctx.mods.open() or ctx.mods.openVersions()");
    if (value.type === "gameplay") {
      const { kind, id, before } = value.request;
      if (kind === "move") {
        if (id === before) fail("invalid_argument", "before");
        const exists = target => input.instances?.some(item => item.id === target);
        if (!exists(id) || before !== null && !exists(before)) fail("no_instance");
      } else {
        if (!currentInstance(scope)) fail("no_instance");
        const state = { playWorld: "idle", cancelStart: "starting", stop: "running" };
        if (gameState(scope) !== state[kind]) fail("instance_busy");
      }
    }
    if (value.type === "localMod") {
      const instance = currentInstance(scope);
      if (!instance) fail("no_instance");
      if (instance.running && ["trash", "restore", "update", "install"].includes(value.request.kind)) fail("instance_busy");
    }
    if (value.type === "tab" && !tabs.some(tab => tab.id === value.id)) fail("invalid_argument", "navigation id");
    if (value.type === "entry" && !hasEntry(value.extension, value.id)) fail("not_found", "entry");
    if (value.type === "join") server(value.address);
    if ((value.type === "folder" || scope !== undefined) && !currentInstance(scope)) fail("no_instance");
    if (value.type === "pack" && ["export", "cancelExport"].includes(value.request.kind) && !currentInstance(scope))
      fail("no_instance");
    if (value.type === "install" && ["loader", "content"].includes(value.request.kind)) {
      const target = value.request.kind === "loader" ? input.current : value.request.instanceId;
      const instance = input.instances?.find(item => item.id === target);
      if (!instance) fail("no_instance");
      if (instance.running) fail("instance_busy");
      if (value.request.kind === "loader" && instance.loader &&
          !["vanilla", value.request.loader].includes(instance.loader.toLowerCase())) fail("incompatible_version");
    }
    effect = value;
    effectTarget = scope;
  }
  // Public code can add commands and libraries to this extension, never to the host.
  // Each event receives a fresh registry, including all files bundled from lib/.
  const factories = new Map(), instances = new Map(), loading = new Set(), commands = new Map(), handlers = new Map();
  let mounts, started = false, inCallback = 0;
  function invoke(fn, ...args) {
    inCallback++;
    try { return fn(...args); }
    finally { inCallback--; }
  }
  function register(map, key, fn) {
    id(key);
    if (typeof fn !== "function" || map.has(key) || map.size >= 128) fail("invalid_registration", key);
    map.set(key, fn);
  }
  const lumina = Object.freeze({
    define(key, factory) { register(factories, key, factory); },
    // A library can register event handlers before the first dispatch even
    // when its dependencies occur later in the combined source.
    mount(...keys) {
      if (started || inCallback || loading.size || !keys.length) fail("invalid_registration", "mount");
      const next = new Set(mounts);
      for (const key of keys) {
        next.add(id(key));
        if (next.size > 128) fail("invalid_registration", "mount");
      }
      mounts = next;
    },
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
      return invoke(commands.get(key), ...args);
    },
    commands() { return [...commands.keys()]; },
    on(type, fn) {
      if (typeof type === "string" && type.length > 64 && /^(action|gesture|collection):/.test(type))
        id(type.slice(type.indexOf(":") + 1));
      else id(type);
      if (typeof fn !== "function" || handlers.size >= 128) fail("invalid_registration");
      const set = handlers.get(type) ?? new Set();
      if (set.size >= 32) fail("invalid_registration");
      set.add(fn);
      handlers.set(type, set);
      return () => set.delete(fn);
    },
    async emit(type, payload) {
      for (const fn of [...(handlers.get(type) || [])]) await invoke(fn, payload, ctx);
    }
  });

  let calls = 0, rawCalls = 0;
  async function request(method, args) {
    authorize(requestGrants, method);
    if (++calls > limits.perEvent) fail("request_limit");
    if (["get", "post", "status"].includes(method) && ++rawCalls > limits.rawPerEvent) fail("request_limit");
    if (method === "status") server(args.address);
    if (["worlds", "localMod", "modVersions", "modPage", "trashPage", "instanceProfile", "instanceMemory", "packEntries"].includes(method) && !currentInstance(args.instanceId)) fail("no_instance");
    if ((method === "fileStatus" || method === "installed") && !input.instances?.some(item => item.id === args.instanceId)) fail("no_instance");
    const reply = await transport({ method, ...args });
    if (!reply.ok) {
      if (reply.error === "too_large" && (method === "mods" || method === "content"))
        fail("too_large", args.page ? "reduce page limit" : "use ctx." + method + ".page()");
      if (reply.error === "too_large" && method === "catalog" && args.query.kind === "files")
        fail("too_large", "use ctx.catalog.versions()");
      if (reply.error === "too_large" && method === "catalog" && args.query.kind === "versions")
        fail("too_large", "filter by gameVersion or loader, or reduce the page limit");
      fail(reply.error || "network_error");
    }
    return reply.value;
  }
  function server(address) {
    if (!extension.servers.includes(address)) fail("server_denied");
    return address;
  }
  const net = Object.freeze({
    get: url => request("get", { url }),
    post: (url, body) => request("post", { url, body })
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
  // @contract ROUTES
  const ROUTES = ["home","overview","instanceSettings","mods","modSearch","export","browse","settings","accounts","extensions","blueprints","wardrobe","terrain","contentDetail","createInstance","changeLoader","taskCenter","importModpack","localMod","modVersions"];
  // @contract DIALOGS
  const DIALOGS = ["createInstance","importModpack","changeLoader","tasks","community"];
  const navigate = [...ROUTES.filter(route => route !== "contentDetail" && !localPage(route)), "tasks", "create", "import", "community"];
  const provider = (source = "modrinth") => choice(source, ["modrinth", "curseforge"], "source");
  const projectType = type => choice(type, ["mod", "modpack", "resourcepack", "shader"], "type");
  const loaderKind = value => choice(value, ["fabric", "quilt", "forge", "neoforge"], "loader");
  function projectId(source, value) {
    if (typeof value !== "string" || (source === "curseforge"
      ? !/^[1-9][0-9]{0,19}$/.test(value) || value.length === 20 && value > "18446744073709551615"
      : !/^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/.test(value) || value.includes("..")))
      fail("invalid_argument", "project or file ID");
    return value;
  }
  function versionId(value, game = false) {
    const pattern = game ? /^[A-Za-z0-9][A-Za-z0-9._+ -]{0,127}$/ : /^[A-Za-z0-9][A-Za-z0-9._+~-]{0,127}$/;
    if (typeof value !== "string" || !pattern.test(value) || value.includes("..") || /[. ]$/.test(value))
      fail("invalid_argument", game ? "mcVersion" : "loader version");
    return value;
  }
  function optionsOnly(options, keys) {
    if (!isObject(options) || Object.keys(options).some(k => !keys.includes(k))) fail("invalid_argument", "options");
  }
  function line(value, max, key, empty = true) {
    if (typeof value !== "string") fail("invalid_argument", key);
    const normalized = string(value.trim(), max, key, empty);
    if (/[\n\r\t\u2028\u2029\ud800-\udfff]/u.test(normalized)) fail("invalid_argument", key);
    return normalized;
  }
  function pageFilters(options, max, size) {
    const { offset = 0, limit = size, query = "" } = options;
    return { query: line(query, 80, "query"), offset: integer(offset, 0, 16384, "offset"),
      limit: integer(limit, 1, max, "limit") };
  }
  async function catalog({ source, ...query }) {
    source = provider(source);
    if (query.kind === "search" || query.kind === "files" || query.kind === "versions") {
      const validate = (field, value) => {
        if (field === "gameVersion") return versionId(value, true);
        if (source === "curseforge") return loaderKind(value);
        if (typeof value !== "string" || !/^[a-z0-9][a-z0-9_-]{0,31}$/.test(value)) fail("invalid_argument", field);
        return value;
      };
      for (const [field, max] of [["gameVersion", 12], ["loader", 8]]) {
        if (query[field] !== undefined) validate(field, query[field]);
        const key = field + "s", group = query[key];
        if (group === undefined) continue;
        if (query.kind !== "search" || query[field] !== undefined || !Array.isArray(group) ||
            group.length < 1 || group.length > max) fail("invalid_argument", key);
        query[key] = [...new Set(Array.from(group, item => validate(field, item)))].sort();
      }
    }
    return request("catalog", { source, query });
  }
  function filePair(options) {
    const source = provider(options.source);
    return { source, projectId: projectId(source, options.projectId), fileId: projectId(source, options.fileId) };
  }
  function fileQuery(id, fileId, source) {
    return { source: provider(source), id: projectId(source, id), fileId: projectId(source, fileId) };
  }
  const system = (kind, args) => action({ type: "system", request: { kind, ...args } });
  const javaMajor = value => choice(value, [8, 11, 16, 17, 21, 25], "major");
  const bool = value => typeof value === "boolean" ? value : fail("invalid_argument", "boolean");
  function settingValue(key, value) {
    switch (key) {
      case "theme": return choice(value, ["light", "dark", "oled", "system"], key);
      case "locale": return choice(value, ["zh-CN", "en-US", "system"], key);
      case "adaptive": case "rememberSize": case "minimizeToTray": case "instanceRailCentered":
      case "accessibilityEnabled": case "gameSystemLanguage": case "monochromeLogo":
      case "disableNarratorHotkey": case "showSplash": case "skipOnboarding":
      case "toggleSprint": case "toggleSneak": case "fullscreen": case "hideLightning":
      case "verboseLogs": case "optimizeMemory": case "encryptedDns": case "backgroundHealthMonitor": return bool(value);
      case "wallpaperFps": return choice(value, [0, 12, 15, 24, 30, 45, 60], key);
      case "mouseSide": return integer(value, 0, 2, key);
      case "windowWidth": case "windowHeight": return integer(value, key === "windowWidth" ? 320 : 240, 16384, key);
      case "menuBlur": return integer(value, 0, 10, key);
      case "panoramaPercent": case "distortionPercent": case "fovEffectPercent": case "damageTiltPercent":
        if (integer(value, 0, 100, key) % 10) fail("invalid_argument", key);
        return value;
      case "fov":
        integer(value, 30, 110, key);
        return value >= 66 && value <= 74 ? 70 : value;
      case "defaultIsolation": return choice(value, ["all", "modded", "snapshot", "modded_snapshot", "off"], key);
      case "gameWindowTitle":
        string(value, 128, key);
        if (/[\r\n\t\u2028\u2029\ud800-\udfff]/u.test(value)) fail("invalid_argument", key);
        return value;
      case "visibility": return choice(value, ["keep", "hide_reopen", "hide_close", "minimize"], key);
      case "priority": return choice(value, ["high", "normal", "low"], key);
      case "maxMemoryMb":
        if (value !== 0 && integer(value, 512, 32768, key) % 256) fail("invalid_argument", key);
        return value;
      case "downloadStrategy": return choice(value, ["auto", "official", "bmclapi"], key);
      default: fail("invalid_argument", "setting");
    }
  }
  const setting = (key, value) => action({ type: "setting", key, value: settingValue(key, value) });
  function instanceName(value) {
    if (typeof value !== "string" || /[\n\r\t\u2028\u2029]/.test(value)) fail("invalid_argument", "name");
    return line(value, 64, "name", false);
  }
  function instancePatch(options) {
    if (!isObject(options) || !Object.keys(options).length) fail("invalid_argument", "empty patch");
    const patch = {};
    for (const [key, value] of Object.entries(options)) {
      switch (key) {
        case "name": patch.name = instanceName(value); break;
        case "icon":
          if (typeof value !== "string" || !/^mc:[a-z0-9_]{1,64}$/.test(value)) fail("invalid_argument", key);
          patch.icon = value;
          break;
        case "favorite": case "lockMemory": case "fullscreen": case "isolated": patch[key] = bool(value); break;
        case "homeMessage": case "notes":
          patch[key] = string(value, key === "notes" ? 1024 : 128, key);
          if (/[\t\u2028\u2029\ud800-\udfff]/u.test(value) || key === "homeMessage" && /[\r\n]/.test(value))
            fail("invalid_argument", key);
          break;
        case "minMemoryMb": case "maxMemoryMb":
          if (integer(value, 512, 32768, key) % 256) fail("invalid_argument", key);
          patch[key] = value;
          break;
        case "windowWidth": case "windowHeight":
          patch[key] = integer(value, key === "windowWidth" ? 320 : 240, 16384, key);
          break;
        case "gc": patch.gc = choice(value, ["auto", "g1", "zgc", "shenandoah", "parallel", "serial"], key); break;
        case "priority": patch.priority = choice(value, ["low", "normal", "high"], key); break;
        default: fail("invalid_argument", key);
      }
    }
    if (patch.minMemoryMb > patch.maxMemoryMb) fail("invalid_argument", "memory range");
    return patch;
  }
  const contentKind = kind => choice(kind, ["mods", "resourcepacks", "shaderpacks", "worlds"], "kind");
  function contentPage(options = {}) {
    if (!isObject(options) || Object.keys(options).some(k => !["offset", "limit", "query", "enabled"].includes(k)))
      fail("invalid_argument", "page options");
    const { enabled } = options;
    return { ...pageFilters(options, 256, 64), ...(enabled === undefined ? {} : { enabled: bool(enabled) }) };
  }
  function modName(name) {
    string(name, 255, "mod", false);
    if (/^\.|[\n\r\t<>:"/\\|?*\u2028\u2029\ud800-\udfff]/u.test(name) || !/\.jar(?:\.disabled)?$/i.test(name) ||
        /^(?:aux|nul|con|prn|clock\$|conin\$|conout\$|(?:com|lpt)[1-9¹²³]) *\./i.test(name))
      fail("invalid_argument", "mod");
    return name;
  }
  function exportChecklist(query, submit) {
    const itemId = id => typeof id === "string" && /^item-[0-9a-f]{32}$/.test(id) ? id : fail("invalid_argument", "item");
    function readEntries(options = {}, edit) {
      optionsOnly(options, ["folder", "offset", "limit"]);
      const { folder, offset = 0, limit = 64 } = options;
      return query("packEntries", {
        offset: integer(offset, 0, 65535, "offset"), limit: integer(limit, 1, 128, "limit"),
        ...(folder == null ? {} : { folder: itemId(folder) }), ...(edit ? { edit } : {})
      });
    }
    return {
      async entries(options) { return readEntries(options); },
      async select(idOrIds, checked, options) {
        const raw = Array.isArray(idOrIds) ? idOrIds : [idOrIds];
        if (raw.length < 1 || raw.length > 256) fail("invalid_argument", "item count");
        const ids = Array.from(raw, itemId);
        if (new Set(ids).size !== ids.length) fail("invalid_argument", "duplicate item");
        return readEntries(options, { kind: "set", ids, checked: bool(checked) });
      },
      async undo(options) { return readEntries(options, { kind: "undo" }); },
      async reset(options) { return readEntries(options, { kind: "reset" }); },
      export(format) {
        submit({ type: "pack", request: { kind: "export", format: choice(format, ["modrinth", "curseforge", "prism", "files"], "format") } });
      },
      cancelExport() { submit({ type: "pack", request: { kind: "cancelExport" } }); }
    };
  }
  // Bind methods to an immutable ID. Only allocate a handle's nested APIs
  // when used. Concurrent queries never change the selected instance.
  function instanceScope(instanceId) {
    const query = (method, args) => request(method, instanceId === undefined ? args : { ...args, instanceId });
    const submit = value => action(value, instanceId);
    const modAction = (kind, name, options) => submit({ type: "localMod", request: { kind, name: modName(name), ...options } });
    let packs, mods, game, content;
    return {
      profile() { return query("instanceProfile", {}); },
      memory() { return query("instanceMemory", {}); },
      setJava(id) {
        if (id !== null && (typeof id !== "string" || !/^java-[a-f0-9]{16}$/.test(id))) fail("invalid_argument", "java id");
        submit({ type: "instance", request: { kind: "setJava", id } });
      },
      setMemoryMode(mode) {
        submit({ type: "instance", request: { kind: "setMemoryMode", mode: choice(mode, ["auto", "inherit"], "mode") } });
      },
      configure(options) { submit({ type: "instance", request: { kind: "configure", patch: instancePatch(options) } }); },
      duplicate(name) { submit({ type: "instance", request: { kind: "duplicate", name: instanceName(name) } }); },
      openFolder(kind) {
        submit({ type: "folder", kind: choice(kind, ["root", "screenshots", "shaderpacks", "resourcepacks", "mods", "config", "saves", "logs"], "folder") });
      },
      get packs() { return packs ??= exportChecklist(query, submit); },
      get mods() { return mods ??= {
        list() { return query("mods", {}); },
        page(options = {}) {
          if (!isObject(options)) fail("invalid_argument", "page options");
          const { metadata = false, ...filters } = options;
          const page = contentPage(filters);
          if (!bool(metadata)) return query("mods", { page });
          if (page.limit > 64) fail("invalid_argument", "limit");
          return query("modPage", { page });
        },
        async detail(name) { return query("localMod", { name: modName(name) }); },
        async versions(name, options = {}) {
          optionsOnly(options, ["query", "offset", "limit"]);
          return query("modVersions", { name: modName(name), ...pageFilters(options, 64, 20) });
        },
        async trashPage(options) { return query("trashPage", { page: contentPage(options) }); },
        reveal(name) { modAction("reveal", name); },
        setPinned(name, pinned) { modAction("pin", name, { pinned: bool(pinned) }); },
        trash(name) { modAction("trash", name); },
        restore(name) { modAction("restore", name); },
        identify(name, source = "modrinth") { modAction("identify", name, { source: provider(source) }); },
        update(name) { modAction("update", name); },
        installVersion(name, fileId) {
          // The host determines the installed source, then checks its exact ID grammar.
          modAction("install", name, { fileId: projectId(undefined, fileId) });
        },
        setEnabled(nameOrNames, enabled) {
          submit({ type: "mod", names: modNames(nameOrNames), enabled: bool(enabled) });
        }
      }; },
      get content() { return content ??= {
        list: (kind = "mods") => query("content", { kind: contentKind(kind) }),
        page: (kind, options) => query("content", { kind: contentKind(kind), page: contentPage(options) })
      }; },
      get game() { return game ??= {
        state() {
          requirePermission("instances.read");
          return gameState(instanceId);
        },
        worlds() { return query("worlds", {}); },
        playWorld(id) {
          if (typeof id !== "string" || !/^world-[0-9a-f]{32}$/.test(id)) fail("invalid_argument", "world");
          submit({ type: "gameplay", request: { kind: "playWorld", id } });
        },
        cancelStart() { submit({ type: "gameplay", request: { kind: "cancelStart" } }); },
        stop() { submit({ type: "gameplay", request: { kind: "stop" } }); },
        launch() { submit({ type: "launch" }); },
        join(address) { submit({ type: "join", address }); }
      }; },
    };
  }
  const { mods, content, game, packs, ...instanceMethods } = instanceScope();
  function modNames(value) {
    const input = Array.isArray(value) ? value : [value];
    if (!input.length || input.length > 64) fail("invalid_argument", "mod count");
    const names = [], seen = new Set();
    let bytes = 0;
    for (const name of input) {
      modName(name);
      const base = name.toLowerCase().replace(/\.disabled$/, "");
      if (seen.has(base)) fail("invalid_argument", "duplicate mod");
      seen.add(base);
      for (const ch of name) {
        const cp = ch.codePointAt(0);
        bytes += cp < 128 ? 1 : cp < 2048 ? 2 : cp < 65536 ? 3 : 4;
      }
      if (bytes > 8192) fail("invalid_argument", "mod names exceed 8192 bytes");
      names.push(name);
    }
    return names;
  }
  const ctx = {
    window: viewport,
    observe(...topics) {
      for (const topic of topics) checkTopic(topic);
      for (const topic of topics) (watching ??= new Set()).add(topic);
    },
    navigation: {
      canGoBack() { return input.canGoBack === true; },
      back() { action({ type: "back" }); },
      items() { return tabs.map(item => ({ ...item })); },
      open(id) { action({ type: "tab", id }); },
      entries() { return entries; },
      openEntry(extension, id) {
        if (!validExtension(extension) || !validEntry(id)) fail("invalid_argument", "entry");
        action({ type: "entry", extension, id });
      }
    },
    limits,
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
      list() { requirePermission("tasks.read"); return input.tasks.map(item => ({ ...item })); },
      get(key) { return this.list().find(task => task.id === key) ?? null; },
      active() { return this.list().filter(task => task.status === "running"); },
      summary() {
        const list = this.list();
        const sum = (total, n) => Number.isSafeInteger(n) && n > 0 ? Math.min(Number.MAX_SAFE_INTEGER, total + n) : total;
        let active = 0, completed = 0, failed = 0, downloadedBytes = 0, totalBytes = 0, speedBps = 0, bytes = false;
        for (const task of list) {
          if (task.status === "failed") failed++;
          if (task.status === "completed") completed++;
          if (task.status !== "running") continue;
          active++;
          if (task.unit !== "bytes") continue;
          bytes = true;
          downloadedBytes = sum(downloadedBytes, task.done);
          speedBps = sum(speedBps, task.speedBps);
          if (!Number.isSafeInteger(task.total) || task.total < 0) totalBytes = null;
          else if (totalBytes !== null) totalBytes = sum(totalBytes, task.total);
        }
        return { total: list.length, running: active, active, failed, completed, downloadedBytes,
          totalBytes: bytes ? totalBytes : null, speedBps };
      },
      cancel(key) { action({ type: "cancel", id: string(key, 96, "task", false) }); }
    },
    settings: {
      get() {
        requirePermission("settings.read");
        const settings = { ...input.settings };
        if (settings.java) settings.java = { ...settings.java };
        if (settings.network) settings.network = { ...settings.network };
        return settings;
      },
      set(key, value) { setting(key, value); },
      patch(values) {
        if (!isObject(values) || !Object.keys(values).length) fail("invalid_argument", "empty settings patch");
        const patch = {};
        for (const [key, value] of Object.entries(values)) patch[key] = settingValue(key, value);
        action({ type: "setting", key: "patch", value: patch });
      },
      setTheme(value) { setting("theme", value); },
      setLocale(value) { setting("locale", value); },
      setAdaptive(value) { setting("adaptive", value); },
      setRememberSize(value) { setting("rememberSize", value); },
      setMinimizeToTray(value) { setting("minimizeToTray", value); },
      setWallpaperFps(value) { setting("wallpaperFps", value); },
      setInstanceRailCentered(value) { setting("instanceRailCentered", value); },
      setAccessibilityEnabled(value) { setting("accessibilityEnabled", value); },
      setGameSystemLanguage(value) { setting("gameSystemLanguage", value); },
      setMonochromeLogo(value) { setting("monochromeLogo", value); },
      setDisableNarratorHotkey(value) { setting("disableNarratorHotkey", value); },
      setShowSplash(value) { setting("showSplash", value); },
      setSkipOnboarding(value) { setting("skipOnboarding", value); },
      setToggleSprint(value) { setting("toggleSprint", value); },
      setToggleSneak(value) { setting("toggleSneak", value); },
      setMouseSide(value) { setting("mouseSide", value); },
      setFullscreen(value) { setting("fullscreen", value); },
      setWindowWidth(value) { setting("windowWidth", value); },
      setWindowHeight(value) { setting("windowHeight", value); },
      setMenuBlur(value) { setting("menuBlur", value); },
      setPanoramaPercent(value) { setting("panoramaPercent", value); },
      setDistortionPercent(value) { setting("distortionPercent", value); },
      setFovEffectPercent(value) { setting("fovEffectPercent", value); },
      setDamageTiltPercent(value) { setting("damageTiltPercent", value); },
      setFov(value) { setting("fov", value); },
      setHideLightning(value) { setting("hideLightning", value); },
      setVerboseLogs(value) { setting("verboseLogs", value); },
      setDefaultIsolation(value) { setting("defaultIsolation", value); },
      setGameWindowTitle(value) { setting("gameWindowTitle", value); },
      setVisibility(value) { setting("visibility", value); },
      setPriority(value) { setting("priority", value); },
      setMaxMemoryMb(value) { setting("maxMemoryMb", value); },
      setOptimizeMemory(value) { setting("optimizeMemory", value); },
      setEncryptedDns(value) { setting("encryptedDns", value); },
      setBackgroundHealthMonitor(value) { setting("backgroundHealthMonitor", value); },
      setDownloadStrategy(value) { setting("downloadStrategy", value); },
      openDataFolder() { system("openDataFolder"); }
    },
    java: {
      list() { return request("javaList", {}); },
      async choices(major) { return request("javaChoices", { major: javaMajor(major) }); },
      scan() { system("javaScan"); },
      install(major, vendor) {
        system("javaInstall", { major: javaMajor(major), vendor: choice(vendor, ["Mojang", "Eclipse Temurin", "Azul Zulu"], "vendor") });
      },
      cancel() { system("javaCancel"); },
      import() { system("javaImport"); }
    },
    network: {
      check() { system("checkNetwork"); },
      probeRoutes() { system("probeRoutes"); },
      saveReport() { system("saveReport"); }
    },
    versions: {
      async minecraft(options = {}) {
        optionsOnly(options, ["query", "channel", "offset", "limit"]);
        const filters = pageFilters(options, 128, 40);
        if (options.channel !== undefined)
          filters.channel = choice(options.channel, ["release", "snapshot", "history", "fools"], "channel");
        return request("minecraft", filters);
      },
      async loaders(mcVersion, loader, options = {}) {
        optionsOnly(options, ["query", "stable", "offset", "limit"]);
        const filters = pageFilters(options, 128, 40);
        if (options.stable !== undefined) filters.stable = bool(options.stable);
        return request("loaders", { mcVersion: versionId(mcVersion, true), loader: loaderKind(loader), ...filters });
      }
    },
    install: {
      create(options) {
        optionsOnly(options, ["name", "mcVersion", "loader", "loaderVersion"]);
        const request = { kind: "create", name: line(options.name, 64, "name", false),
          mcVersion: versionId(options.mcVersion, true) };
        if (options.loader !== undefined || options.loaderVersion !== undefined) {
          request.loader = loaderKind(options.loader);
          request.loaderVersion = versionId(options.loaderVersion);
        }
        action({ type: "install", request });
      },
      loader(loader, version) {
        action({ type: "install", request: { kind: "loader", loader: loaderKind(loader), version: versionId(version) } });
      },
      content(options) {
        optionsOnly(options, ["source", "projectId", "fileId", "instanceId", "type", "dependencies"]);
        const type = choice(options.type, ["mod", "shader", "resourcepack"], "type");
        if (type !== "mod" && options.dependencies !== undefined) fail("invalid_argument", "dependencies");
        const dependencies = options.dependencies === undefined ? type === "mod" : bool(options.dependencies);
        action({ type: "install", request: { kind: "content", ...filePair(options), type,
          instanceId: string(options.instanceId, 255, "instance", false), dependencies } });
      },
      modpack(options) {
        optionsOnly(options, ["source", "projectId", "fileId"]);
        action({ type: "install", request: { kind: "modpack", ...filePair(options) } });
      }
    },
    catalog: {
      current() {
        requirePermission("catalog.read");
        if (app.page !== "contentDetail" || !input.project) return null;
        const { source, id, type } = input.project;
        return Object.freeze({ source, id, type });
      },
      async detail(id, source) {
        return request("detail", { source: provider(source), id: projectId(source, id) });
      },
      async file(id, fileId, source) { return request("file", fileQuery(id, fileId, source)); },
      async changelog(id, fileId, source) { return request("changelog", fileQuery(id, fileId, source)); },
      async status(id, fileId, options) {
        optionsOnly(options, ["source", "type", "instanceId"]);
        const contentType = choice(options.type, ["mod", "resourcepack", "shader"], "type");
        return request("fileStatus", { ...fileQuery(id, fileId, options.source), contentType,
          instanceId: string(options.instanceId, 255, "instance", false) });
      },
      async installed(projects, instanceId) {
        if (!Array.isArray(projects) || !projects.length || projects.length > 64) fail("invalid_argument", "projects");
        const refs = Array.from(projects, item => {
          if (!isObject(item) || item.source === undefined) fail("invalid_argument", "project");
          const source = provider(item.source);
          return { source, id: projectId(source, item.id) };
        });
        return request("installed", { projects: refs, instanceId: string(instanceId, 255, "instance", false) });
      },
      openLink(id, target, options = {}) {
        optionsOnly(options, ["source", "type", "fileId"]);
        const { source = "modrinth", type = "mod", fileId } = options;
        const link = { type: "projectLink", source: provider(source), id: projectId(source, id),
          kind: projectType(type), target: choice(target, ["project", "wiki", "changelog"], "target") };
        if (target === "changelog") link.fileId = projectId(source, fileId);
        else if (fileId !== undefined) fail("invalid_argument", "fileId");
        action(link);
      },
      sources() { return request("sources", {}); },
      search(text, filters = {}) { return catalog({ ...filters, kind: "search", text }); },
      project(id, source) { return catalog({ kind: "project", id, source }); },
      files(id, filters = {}) { return catalog({ ...filters, kind: "files", id }); },
      async versions(id, options = {}) {
        optionsOnly(options, ["source", "gameVersion", "loader", "query", "offset", "limit"]);
        return catalog({ ...options, ...pageFilters(options, 64, 20), kind: "versions", id });
      },
      categories(type = "mod", source) { return catalog({ kind: "categories", type, source }); },
      open(id, kind = "mod", source = "modrinth") {
        action({ type: "project", source: provider(source), id: projectId(source, id), kind: projectType(kind) });
      }
    },
    assets: {
      list() {
        requirePermission("ui.scene");
        return Object.entries(input.assets ?? {}).map(([name, size]) => ({ name, ...size }));
      },
      has(name) { requirePermission("ui.scene"); return own(input.assets ?? {}, id(name)); },
      get(name) { return this.has(name) ? { name, ...input.assets[name] } : null; }
    },
    ui, event, form, state, locale, extension, theme: input.theme, app, t: localized, has,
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
    requests: {
      last() {
        if (!input.decision) return null;
        const { sequence, action, operation, status, code } = input.decision;
        return Object.freeze({ sequence, action, operation, status, code });
      }
    },
    accounts: {
      list() { requirePermission("accounts.show"); return accounts.map(slot => ({ ...slot })); },
      current() {
        requirePermission("accounts.show");
        const slot = accounts.find(item => item.current);
        return slot ? { ...slot } : null;
      },
      add() { action({ type: "account", request: { kind: "add" } }); },
      select(id) { action({ type: "account", request: { kind: "select", id: accountId(id) } }); },
      wardrobe(id) { action({ type: "account", request: { kind: "wardrobe", id: accountId(id) } }); }
    },
    instances: {
      ...instanceMethods,
      icons() { return request("instanceIcons", {}); },
      at(id) {
        requirePermission("instances.read");
        // A list of handles needs one index per event, not a scan per row.
        if (!rowIndex) {
          rowIndex = new Map();
          for (const row of input.instances) if (row.id) rowIndex.set(row.id, rowIndex.has(row.id) ? null : row);
        }
        const row = rowIndex.get(id);
        if (typeof id !== "string" || !row) fail("no_instance");
        return Object.freeze(Object.assign(instanceScope(id), {
          id,
          info() { return { ...row }; },
          open(section) {
            const pages = ["overview", "instanceSettings", "mods", "modSearch", "export", "changeLoader"];
            action({ type: "section", section: choice(section, pages, "section") }, id);
          }
        }));
      },
      current() {
        requirePermission("instances.read");
        const current = input.instances.find(x => x.id === input.current) ?? null;
        if (!current) return null;
        return has("instances.details") && input.details ? { ...current, ...input.details } : { ...current };
      },
      list() { requirePermission("instances.read"); return input.instances.map(item => ({ ...item })); },
      get(id) {
        requirePermission("instances.read");
        const item = input.instances.find(x => x.id === id);
        return item ? { ...item } : null;
      },
      running() { requirePermission("instances.read"); return input.instances.filter(x => x.running).map(item => ({ ...item })); },
      select(id) { action({ type: "select", id: string(id, 255, "instance", false) }); },
      move(id, before) {
        action({ type: "gameplay", request: { kind: "move", id: string(id, 255, "instance", false),
          before: before === null ? null : string(before, 255, "before", false) } });
      },
    },
    mods: {
      ...mods,
      current() {
        authorize(requestGrants, "localMod");
        return localPage(app.page) && currentInstance() ? input.localMod ?? null : null;
      },
      open(name) { action({ type: "localMod", request: { kind: "open", name: modName(name) } }); },
      openVersions(name) { action({ type: "localMod", request: { kind: "versions", name: modName(name) } }); }
    },
    packs: {
      ...packs,
      pick() { action({ type: "pack", request: { kind: "pick" } }); },
      preview() { return request("packPreview", {}); },
      import(id, options = {}) {
        optionsOnly(options, ["name", "pinMods"]);
        if (typeof id !== "string" || !/^pack-[0-9a-f]{32}$/.test(id)) fail("invalid_argument", "pack");
        const { name, pinMods = true } = options;
        action({ type: "pack", request: { kind: "import", id, pinMods: bool(pinMods),
          ...(name === undefined ? {} : { name: instanceName(name) }) } });
      },
      discard() { action({ type: "pack", request: { kind: "discard" } }); }
    },
    content,
    blueprints: { materials() { requirePermission("blueprints.read"); return input.materials; } },
    servers: { status: address => request("status", { address }) },
    net,
    social(origin, session) {
      requirePermission("network");
      if (!extension.origins.includes(origin)) fail("origin_denied");
      return createSocial(net, origin, session);
    },
    game,
    clipboard: { write(value) { action({ type: "copy", text: string(value, 8192, "clipboard", false) }); } },
    files: { exportText(value) { action({ type: "export", text: string(value, 65536, "export", false) }); } },
    native: {
      open(page) { action({ type: "original", target: choice(page, ROUTES, "page") }); },
      dialog(kind) {
        action({ type: "dialog", kind: choice(kind, DIALOGS, "dialog") });
      }
    },
    extensions: {
      open(id) { action({ type: "official", id: choice(id, ["blueprints", "wardrobe", "terrain"], "id") }); },
      official() {
        requirePermission("extensions.read");
        return (input.official ?? []).map(item => ({ ...item }));
      }
    },
    navigate(target) {
      action({ type: "navigate", target: choice(target, navigate, "target") });
    },
    toast(message) {
      if (toast) fail("effect_limit");
      if (eventType !== "action") fail("gesture_required");
      toast = string(message, 200, "toast", false);
    }
  };
  return { ctx, ui, html: designs?.html, scene: native?.scene, lumina,
    async run(main) {
      started = true;
      if (mounts) for (const key of mounts) lumina.use(key);
      await lumina.emit(eventType, event);
      if (eventType === "change") {
        for (const topic of event.topics) await lumina.emit("change:" + topic, event);
      }
      if (eventType === "action" || eventType === "gesture" || eventType === "collection" ||
          eventType === "scroll" || eventType === "entry")
        await lumina.emit(eventType + ":" + eventId, event);
      return this.finish(await main(ctx));
    },
    finish(view) {
    if (!isObject(view) || !Array.isArray(view.rows)) fail("invalid_view", "return ui.page(...)");
    if (!isObject(ctx.state)) fail("invalid_state");
    if (custom && !view.scene?.frame) fail("invalid_view", "custom windows require a scene with a frame");
    if (styles.length && !view.screen) fail("invalid_view", "CSS needs ui.webview2");
    if (view.screen) view.css = styles.join("\n");
    return { view, state: ctx.state, storage, effect, toast, watch: watching ? [...watching] : [],
      ...(effectTarget === undefined ? {} : { target: effectTarget }) };
  }};
}
