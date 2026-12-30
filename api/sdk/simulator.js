// Lumina Extension API v1 · MIT. Offline fixtures for the browser and CLI.
// Keep one simulator per preview. All effects are virtual, including game joins.
function createSimulator(fixtures) {
  "use strict";
  // @contract FEATURES
  const FEATURES = ["nativeAppearance","sceneBackdrop","hostImages","instanceDetails","nativeActions","pageOverrides","wallpaperMotion","gamePreferences","modToggle","nativeShortcuts","instanceRail","sceneGestures","nativeViews","officialExtensions","modMetadata","nativeParts","spriteSheets","portableRail","pageProviders","scenePopovers","motionGraph","independentBindings","sceneCollections","customWindow","navigationItems","changeEvents","contentPages","modBatch","libraryMount","extensionEntries","sceneWallpaper","minecraftVersions","loaderVersions","gameInstall","contentInstall","catalogSources","catalogPages","pageSheets","catalogDetails","catalogArtwork","sceneDocuments","gameControl","worldLaunch","instanceOrder","localModDetails","modVersions","modActions","accountSlots","instanceProfiles","requestResults","documentSections","modIdentification","officialActions","settingsPatch","javaRuntimes","networkDiagnostics","memoryPlanning","catalogFilters","installedProjects","modPageMetadata","targetInstances","taskMetrics","modFileLocation","packWorkflows","nativeLayout","sceneScroll"];
  // @contract OBSERVABLE
  const OBSERVABLE = ["theme","navigation","tasks","settings","instances","mods","extensions","accounts","requests","packs"];
  const copy = value => JSON.parse(JSON.stringify(value));
  const ok = value => ({ ok: true, value: copy(value) });
  const fail = error => ({ ok: false, error });
  const invalid = () => fail("invalid_argument");
  const settings = {
    theme: "system", locale: "system", adaptive: true, rememberSize: true, minimizeToTray: false,
    fullscreen: false, windowWidth: 854, windowHeight: 480, menuBlur: 5, panoramaPercent: 100,
    distortionPercent: 100, fovEffectPercent: 100, damageTiltPercent: 100, fov: 70, hideLightning: false,
    wallpaperFps: 30, instanceRailCentered: false, accessibilityEnabled: true, gameSystemLanguage: true,
    monochromeLogo: true, disableNarratorHotkey: true, showSplash: false, skipOnboarding: true,
    toggleSprint: false, toggleSneak: false, mouseSide: 0,
    verboseLogs: false, defaultIsolation: "all", gameWindowTitle: "", visibility: "keep", priority: "normal",
    maxMemoryMb: 0, optimizeMemory: false, encryptedDns: false, backgroundHealthMonitor: false, downloadStrategy: "auto"
  };
  // Keep read-only health and runtime state out of the writable settings table.
  const networkState = { checking: false, probing: false, reportReady: false, routeCount: null, rateMiBs: null, outcome: "idle" };
  const javaState = { busy: false, scanning: false, cancelling: false, major: null, percent: null };
  const runtimes = [], systemJobs = new Map(), selectedJava = new Map();
  addRuntime(17, "Eclipse Temurin", "17.0.11");
  addRuntime(21, "Mojang", "21.0.3");
  const created = [], loaders = new Map(), additions = new Map(), jobs = new Map();
  const running = new Set(["garden"]), starts = new Map();
  const profiles = new Map(), copiedFrom = new Map();
  const icons = Object.freeze(("grass dirt stone cobblestone oak_planks sand snow copper amethyst redstone gold command " +
    "lantern basalt creeper zombie skeleton spider enderman pig cow sheep fabric anvil neoforge quilt").split(" ").map(key => "mc:" + key));
  const slots = [1, 2, 3].map(n => ({ id: "acct-" + String(n).repeat(32), current: n === 1, reauth: n === 3 }));
  let decision = null, decisionPage, sequence = 0, actionId;
  let instanceOrder;
  let nextJob = 0;
  let packs;
  const packWorkspace = () => packs ??= createPackWorkspace();
  const server = "play.example.com";
  // Validated local fixtures stay in this closure. Only the reply to a permitted request
  // crosses into the extension's worker. Public example previews supply no fixtures.
  const statusReplies = new Map((fixtures?.status ?? []).map(row => [row.address, row.reply]));
  const httpReplies = new Map((fixtures?.http ?? []).map(row => [row.method.toLowerCase() + " " + row.url, row.reply]));
  const socialOrigin = fixtures?.social?.origin ?? "https://social.example.com";
  const lobbyServer = fixtures?.social?.server ?? server;
  const cancelled = new Set();
  let locale, extension, selected = "harbour", guest, visit = 0;
  let tabs = [], entries = [], pages = [];
  const has = permission => !!extension?.permissions.includes(permission);
  const t = (en, cn, tw) => locale === "zh-CN" ? cn : locale === "zh-TW" ? tw : en;
  const localized = label => typeof label === "string" ? label : label?.[locale] ?? label?.en ?? label?.["zh-CN"] ?? label?.["zh-TW"];
  const grants = { tasks: "tasks.read", settings: "settings.read", instances: "instances.read",
    mods: "content.read", extensions: "extensions.read", accounts: "accounts.show" };
  let observed = new Set();
  const changed = new Set();
  // Replace subscriptions only after a successful render. A signal has no payload
  // and is never retained for a topic an extension has stopped observing.
  function watch(topics) {
    if (!Array.isArray(topics) || topics.length > OBSERVABLE.length || new Set(topics).size !== topics.length ||
        topics.some(key => !OBSERVABLE.includes(key))) throw Error("invalid_argument");
    if (topics.some(key => key === "packs" ? !has("packs.import") && !has("packs.export") :
      grants[key] && !has(grants[key]))) throw Error("permission_denied");
    observed = new Set(topics);
    for (const key of changed) if (!observed.has(key)) changed.delete(key);
  }
  function notify(...topics) {
    for (const key of topics) if (observed.has(key)) changed.add(key);
    return changed.size > 0;
  }
  function takeChanges() {
    if (!changed.size) return;
    const topics = OBSERVABLE.filter(topic => changed.has(topic));
    changed.clear();
    return { type: "change", topics };
  }

  // Request acceptance can precede task completion. A signed-in identity, file name or
  // backend exception must never become part of a script-visible result.
  function recordResult(action, effect, outcome) {
    const { error: code } = outcome;
    const kind = effect?.request?.kind;
    const operation = effect?.type === "pack" && ["pick", "import", "discard", "export", "cancelExport"].includes(kind)
      ? "pack" + kind[0].toUpperCase() + kind.slice(1) :
      effect?.type === "instance" ? kind === "duplicate" ? "duplicate" : "configure" :
      effect?.type === "account" && kind === "select" ? "selectAccount" :
      effect?.type === "localMod" && ["pin", "trash", "restore", "update", "install", "identify", "reveal"].includes(kind) ? "localMod" :
      ["launch", "join", "copy", "setting", "cancel", "mod", "install", "gameplay", "system", "official"].includes(effect?.type) ? effect.type : null;
    if (!operation || typeof action !== "string" || !/^[a-zA-Z][a-zA-Z0-9._:-]{0,63}$/.test(action) ||
        ["constructor", "prototype"].includes(action)) return null;
    const known = ["invalid_argument", "not_found", "no_instance", "permission_denied", "instance_busy", "incompatible_version",
      "source_unavailable", "mod_pinned", "already_installed", "no_update", "read_error", "too_large", "network_error",
      "server_denied", "expired_request", "changed_package", "rate_limited", "invalid_name", "name_taken", "timeout",
      "invalid_response", "install_failed", "export_failed"];
    decision = { sequence: ++sequence, action, operation, status: outcome.ok ? "accepted" : "failed",
      code: outcome.ok ? null : known.includes(code) ? code : "unavailable" };
    notify("requests");
    return copy(decision);
  }

  function instances() {
    const rows = [
      { id: "harbour", name: t("Harbour", "海港", "海港"), mcVersion: "1.21.1", loader: "Fabric" },
      { id: "garden", name: t("Tea garden", "茶园", "茶園"), mcVersion: "1.20.1", loader: "Forge" },
      { id: "vanilla", name: t("New world", "新世界", "新世界"), mcVersion: "1.21.4", loader: "" },
      ...created
    ].map(item => ({ ...item, name: profiles.get(item.id)?.name ?? item.name,
      running: running.has(item.id), loader: loaders.get(item.id)?.name ?? item.loader }));
    if (instanceOrder) rows.sort((a, b) => (instanceOrder.get(a.id) ?? rows.length) - (instanceOrder.get(b.id) ?? rows.length));
    return rows;
  }

  function initialDetails(current) {
    if (current === "vanilla" || created.some(item => item.id === current))
      return { lastPlayed: null, notes: "", homeMessage: "", loaderVersion: loaders.get(current)?.version ?? null };
    if (current === "garden") return {
      lastPlayed: "2026-04-21T12:18:00Z", notes: t("Survival", "生存", "生存"), homeMessage: "", loaderVersion: loaders.get(current)?.version ?? "47.3.0"
    };
    return {
      lastPlayed: "2026-04-19T08:30:00Z", notes: t("Creative", "创造", "創造"),
      homeMessage: t("Continue building the docks", "继续建造码头", "繼續建造碼頭"), loaderVersion: loaders.get(current)?.version ?? "0.16.10"
    };
  }
  function details(current) {
    const base = initialDetails(current), edits = profiles.get(current);
    return { ...base, notes: edits?.notes ?? base.notes, homeMessage: edits?.homeMessage ?? base.homeMessage };
  }
  function iconKey(id) {
    return profiles.get(id)?.icon ?? ({ harbour: "mc:grass", garden: "mc:oak_planks" })[id] ?? null;
  }
  function memory(current) {
    const overrides = profiles.get(current);
    const version = instances().find(row => row.id === current)?.mcVersion;
    const requiredJava = version === "1.20.1" ? 17 : version === "b1.7.3" ? 8 : 21;
    const configured = overrides?.maxMemoryMb ?? settings.maxMemoryMb;
    const recommendedMb = 4096;
    return { totalMb: 16384, availableMb: 8192, mb: configured || recommendedMb, recommendedMb,
      automatic: configured === 0, overridden: overrides?.maxMemoryMb !== undefined,
      mods: modFolder(current).filter(mod => mod.enabled).length, lod: false, requiredJava,
      javaId: selectedJava.get(current) ?? null, cores: 8 };
  }
  function profile(current) {
    const row = instances().find(instance => instance.id === current);
    const { notes, homeMessage, lastPlayed } = details(current);
    const maxMemoryMb = memory(current).mb;
    return { id: current, name: row.name, mcVersion: row.mcVersion, loader: row.loader, icon: iconKey(current),
      favorite: false, notes, homeMessage, createdAt: "2026-01-18T11:15:00Z", lastPlayed,
      playtimeSeconds: lastPlayed ? 9540 : 0, lockMemory: false, gc: "auto",
      windowWidth: settings.windowWidth, windowHeight: settings.windowHeight, fullscreen: settings.fullscreen,
      priority: settings.priority, isolated: true, hasServer: false, ...profiles.get(current),
      minMemoryMb: Math.min(profiles.get(current)?.minMemoryMb ?? 512, maxMemoryMb), maxMemoryMb,
      autoJava: !selectedJava.has(current) };
  }

  // The preview has no download engine. Each virtual job changes only this
  // simulator, and the developer chooses when to finish it in the Events pane.
  function installing(id) {
    for (const { plan, task } of jobs.values())
      if (task.status === "running" && plan.instanceId === id) return true;
    return false;
  }
  function busy(id) { return starts.has(id) || installing(id); }
  const folderFor = type => ({ mod: "mods", shader: "shaderpacks", resourcepack: "resourcepacks" })[type];
  const filenameFor = (type, file) => file.id + (type === "mod" ? ".jar" : ".zip");
  function compatible(target, type, file) {
    return file.gameVersions.includes(target.mcVersion) &&
      (type !== "mod" || !!target.loader && file.loaders.includes(target.loader.toLowerCase()));
  }
  function prepareInstall(effect) {
    const request = effect?.request;
    if (effect?.type !== "install" || !request || typeof request !== "object" || Array.isArray(request) ||
        Object.keys(effect).some(key => key !== "type" && key !== "request")) return invalid();
    const { kind, loader, name, source, projectId, fileId, instanceId, type, dependencies } = request;
    if (!["create", "loader", "content", "modpack"].includes(kind)) return invalid();
    const keys = {
      create: ["name", "mcVersion", "loader", "loaderVersion"], loader: ["loader", "version"],
      content: ["source", "projectId", "fileId", "instanceId", "type", "dependencies"], modpack: ["source", "projectId", "fileId"]
    };
    if (Object.keys(request).some(key => key !== "kind" && !keys[kind].includes(key))) return invalid();
    const game = kind === "create" || kind === "loader";
    if (!has(game ? "game.install" : "content.install") || !has(game ? "versions.read" : "catalog.read") ||
        ((kind === "loader" || kind === "content") && !has("instances.read"))) return fail("permission_denied");
    const plan = { kind, owner: extension.id, label: extension.name };
    if (kind === "modpack" && has("packs.import")) {
      if (packWorkspace().busy()) return fail("instance_busy");
      plan.draft = true;
    }
    let target;
    if (kind === "loader" || kind === "content") {
      target = instances().find(item => item.id === (kind === "loader" ? selected : instanceId));
      if (!target) return fail("no_instance");
      if (target.running || busy(target.id)) return fail("instance_busy");
      Object.assign(plan, { instanceId: target.id, name: target.name, mcVersion: target.mcVersion, currentLoader: target.loader });
      if (target.loader) plan.currentLoaderVersion = loaders.get(target.id)?.version ?? (target.id === "harbour" ? "0.16.10" : null);
    }
    if (game) {
      if (kind === "create") {
        if (typeof name !== "string" || !name.trim() || name.trim() !== name || [...name].length > 64 ||
            /[\p{Cc}\p{Cs}\p{Bidi_Control}\u2028\u2029]/u.test(name) ||
            Object.hasOwn(request, "loader") !== Object.hasOwn(request, "loaderVersion")) return invalid();
        if (instances().some(i => i.name.toLowerCase() === name.toLowerCase()) ||
            [...jobs.values()].some(j => j.task.status === "running" && j.plan.kind === "create" &&
              j.plan.name.toLowerCase() === name.toLowerCase())) return fail("instance_busy");
        Object.assign(plan, { name, mcVersion: request.mcVersion });
      }
      if (!games.some(item => item.id === plan.mcVersion)) return fail("not_found");
      if (kind === "loader" || Object.hasOwn(request, "loader")) {
        if (typeof loader !== "string" || !Object.hasOwn(families, loader)) return invalid();
        const version = kind === "create" ? request.loaderVersion : request.version;
        if ((target?.loader && target.loader.toLowerCase() !== loader) ||
            !loaderRows(plan.mcVersion, loader).some(item => item.version === version)) return fail("incompatible_version");
        Object.assign(plan, { loader: families[loader], loaderVersion: version });
      }
    } else {
      const result = resolveFile(source, projectId, fileId);
      if (!result.ok) return result;
      const { project, file } = result.value;
      if (kind === "content" && (!["mod", "shader", "resourcepack"].includes(type) ||
          typeof dependencies !== "boolean" || (type !== "mod" && dependencies))) return invalid();
      if (project.type !== (kind === "content" ? type : "modpack") || (target && !compatible(target, type, file)))
        return fail("incompatible_version");
      if (target && installedFile(target.id, type, file.id)) return fail("already_installed");
      Object.assign(plan, { source, projectId: project.id, fileId: file.id, type: project.type, title: project.title,
        version: file.version, filename: filenameFor(project.type, file), bytes: file.bytes });
      if (type === "mod") plan.dependencies = dependencies;
    }
    return ok(plan);
  }
  function queueJob(plan) {
    if (jobs.size >= 64) {
      const done = [...jobs].find(([, job]) => job.task.status === "completed");
      if (!done) return fail("instance_busy");
      jobs.delete(done[0]);
    }
    const id = "preview-" + ++nextJob;
    const title = [plan.title, plan.version, plan.name, plan.mcVersion, plan.loader, plan.loaderVersion].filter(Boolean).join(" · ");
    const task = { id, title, status: "running", percent: 0, speed: "", size: plan.bytes ? plan.bytes + " B" : "",
      downloaded: "", done: 0, total: plan.bytes ?? null, unit: "bytes", speedBps: null, fraction: plan.bytes ? 0 : null };
    jobs.set(id, { task, plan });
    if (plan.draft) packWorkspace().download(id);
    notify("tasks");
    return ok(task);
  }
  function pendingInstalls() {
    return copy(Array.from(jobs.values(), job => job.task).filter(item => item.status === "running"));
  }
  function finishInstall(id, complete) {
    const job = jobs.get(id);
    if (job?.task.status !== "running" || typeof complete !== "boolean") return invalid();
    const { task, plan } = job;
    if (plan.draft) packs?.finishDownload(id, complete, plan);
    if (!complete) jobs.delete(id);
    else {
      task.status = "completed";
      task.percent = 100;
      task.done = task.total;
      task.fraction = 1;
      if (plan.kind === "create" || plan.kind === "loader") {
        const target = plan.instanceId ?? id;
        if (plan.kind === "create") created.push({ id, name: plan.name, mcVersion: plan.mcVersion, loader: "" });
        if (plan.loader) loaders.set(target, { name: plan.loader, version: plan.loaderVersion });
        notify("instances");
      } else if (plan.kind === "update" || plan.kind === "install" || plan.type === "mod") {
        const mods = modFolder(plan.instanceId);
        const item = installedMod(plan.filename, plan.bytes, plan.projectId, plan.fileId, plan.version, plan.title);
        if (plan.previous) {
          const index = mods.findIndex(entry => entry.name === plan.previous);
          mods.splice(index, 1, item);
        } else mods.push(item);
        notify("mods");
      } else if (plan.kind === "content") {
        const key = plan.instanceId + ":" + folderFor(plan.type);
        if (!additions.has(key)) additions.set(key, new Map());
        additions.get(key).set(plan.fileId, { name: plan.filename, bytes: plan.bytes });
      }
    }
    notify("tasks");
    if (plan.draft) return ok({ kind: "draft" });
    return ok(complete && plan.previous && plan.instanceId === selected
      ? { kind: plan.kind, previous: plan.previous, filename: plan.filename } : { kind: plan.kind });
  }

  function official() {
    return [
      ["blueprints", t("Create blueprints", "机械动力蓝图", "機械動力藍圖"), true],
      ["studio", t("Rendering and export", "渲染与导出", "渲染與匯出"), true],
      ["light", t("Light shaders", "轻量光影", "輕量光影"), true],
      ["trace", t("Ray tracing", "光追渲染", "光追渲染"), false],
      ["openrr", "OpenRR", false], ["dlssrr", "DLSS RR", false],
      ["wardrobe", t("Skins and capes", "皮肤与披风", "外觀與披風"), true],
      ["terrain", t("Terrain editor", "地形编辑器", "地形編輯器"), false]
    ].map(([id, name, installed]) => ({ id, name, installed }));
  }

  function tasks() {
    return [
      ...(packs?.tasks() ?? []),
      ...Array.from(jobs.values(), job => job.task),
      { id: "packs", title: t("Harbour textures", "海港材质", "海港材質"), status: "running", percent: 62, speed: "4.8 MiB/s", size: "120 MiB",
        downloaded: "74.4 MiB", done: 78014054, total: 125829120, speedBps: 5033165, unit: "bytes", fraction: 0.62 },
      { id: "index", title: t("Checking files", "校验文件", "驗證檔案"), status: "running", percent: null, speed: "", size: "",
        downloaded: "42", done: 42, total: null, speedBps: null, unit: "items", fraction: null },
      { id: "assets", title: t("Game assets", "游戏资源", "遊戲資源"), status: "completed", percent: 100, speed: "", size: "36 MiB",
        downloaded: "36 MiB", done: 37748736, total: 37748736, speedBps: null, unit: "bytes", fraction: 1 },
      { id: "clouds", title: t("Cloud shaders", "云海光影", "雲海光影"), status: "failed", percent: 13, speed: "", size: "8 MiB",
        downloaded: "1 MiB", done: 1048576, total: 8388608, speedBps: null, unit: "bytes", fraction: 0.125 }
    ].filter(task => !cancelled.has(task.id));
  }

  function navigation(page, showTab) {
    const result = [];
    const active = ["overview", "instanceSettings", "mods", "modSearch", "export"].includes(page) ? "home" :
      page === "accounts" ? "settings" : page === "wardrobe" ? "extensions" : page;
    function add(id, label, kind = "core", route = id, folded = false) {
      result.push({ id, label, kind, route, folded, active: active === route });
    }
    add("home", t("Home", "首页", "首頁"));
    add("browse", t("Downloads", "下载", "下載"));
    add("settings", t("Settings", "设置", "設定"));
    if (has("extensions.read")) {
      for (const tool of official()) {
        if (!tool.installed || !["blueprints", "terrain"].includes(tool.id)) continue;
        add(tool.id === "blueprints" ? "create" : tool.id, tool.name, "official", tool.id);
      }
      if (showTab) add("community." + extension.id, extension.name, "community", "community", true);
    }
    add("extensions", t("Extensions", "扩展", "擴充套件"));
    tabs = result;
    return result.map(({ route, ...item }) => item);
  }

  function input(pkg, options = {}) {
    const { id, version, name, permissions = [], origins = [], servers = [], contributes } = pkg.manifest ?? pkg;
    // Explicit fixture dimensions already denote the area returned by ctx.window.
    const custom = permissions.includes("ui.scene") && contributes?.window === "custom";
    const viewport = createSimulator.viewport(permissions, "default", undefined, undefined, custom);
    const { state = {}, form = {}, storage = {}, event = { type: "open" },
      width = viewport.width, height = viewport.contentHeight, reducedMotion = false } = options;
    locale = options.locale ?? (settings.locale === "zh-CN" ? "zh-CN" : "en");
    const theme = options.theme ?? (settings.theme === "system" ? "light" : settings.theme);
    const nextPage = options.page ?? "community";
    actionId = event.type === "action" ? event.id : undefined;
    const ownerChanged = !extension || extension.id !== id || extension.version !== version ||
      extension.permissions.length !== permissions.length || permissions.some(key => !has(key));
    if (ownerChanged) {
      watch([]);
      sequence = 0;
    }
    if (ownerChanged || decisionPage !== nextPage) {
      packs?.clear();
      decision = null;
    }
    if (options.decision !== undefined) decision = copy(options.decision);
    decisionPage = nextPage;
    if (extension?.id !== id || extension?.version !== version ||
        !permissions.includes("network") || !origins.includes(socialOrigin)) guest = undefined;
    extension = copy({ id, version, permissions, origins, servers, name: localized(name) ?? id });
    pages = has("ui.scene") ? [...(contributes?.pages ?? [])] : [];
    // Other extensions can be supplied as mock metadata only. Never evaluate
    // another package or use the launcher's real installation directory.
    const others = has("extensions.read") ? (options.enabledExtensions ?? []).filter(item => item.id !== id) : [];
    entries = [{ id, name, contributes }, ...others].flatMap(owner =>
      (owner.contributes?.entries ?? []).map(entry => ({
        extension: owner.id, name: localized(owner.name) ?? owner.id, id: entry.id, title: localized(entry.title)
      })));
    let visibleEvent = event;
    if (event.type === "entry" && Object.hasOwn(event, "instanceId") &&
        (!has("instances.read") || !contributes?.layout?.rows?.["instance.menu"]?.includes("entry:" + event.id) ||
          !instances().some(row => row.id === event.instanceId))) {
      const { instanceId, ...plain } = event;
      visibleEvent = plain;
    }
    if (guest && ["refresh", "tick"].includes(event.type)) guest.refresh();
    const assets = Object.fromEntries(Object.keys(has("ui.scene") ? pkg.assets ?? {} : {}).sort().map(name => {
      const bytes = Uint8Array.from(atob(pkg.assets[name].slice(0,32)), c => c.charCodeAt(0));
      const header = new DataView(bytes.buffer);
      return [name, { width: header.getUint32(16), height: header.getUint32(20) }];
    }));
    return copy({
      assets,
      app: { api: 1, version: "preview", preview: true, page: nextPage,
        features: FEATURES },
      locale, theme, extension,
      limits: { perEvent: 12, rawPerEvent: 4, stateBytes: 65536, storageBytes: 65536 },
      window: { width, height, scale: 1, custom, insetTop: viewport.bar }, reducedMotion,
      navigation: navigation(nextPage, createSimulator.hasTab(pkg)), entries, canGoBack: options.canGoBack === true,
      accounts: has("accounts.show") ? slots : [], decision,
      project: has("catalog.read") && options.page === "contentDetail"
        ? projectRef(options.project ?? { source: "modrinth", id: "mapDemo", type: "mod" }) : null,
      localMod: canReadLocal() && ["localMod", "modVersions"].includes(options.page) ? pageMod(options.localMod) : null,
      launchState: has("instances.read") ? gameState(selected) : null,
      instanceStates: has("instances.read") ? Object.fromEntries(instances().map(({ id }) => [id, gameState(id)])) : {},
      instances: has("instances.read") ? instances() : [], current: has("instances.read") ? selected : "",
      details: has("instances.read") && has("instances.details") ? details(selected) : null,
      official: has("extensions.read") ? official() : [],
      tasks: has("tasks.read") ? tasks() : [],
      settings: has("settings.read") ? { ...settings, proxyMode: "system", curseforgeAvailable: false,
        java: javaState, network: networkState } : {},
      materials: has("blueprints.read") ? [
        { id: "minecraft:oak_planks", name: t("Oak planks", "橡木木板", "橡木材"), count: 132 },
        { id: "minecraft:stone_bricks", name: t("Stone bricks", "石砖", "石磚"), count: 64 },
        { id: "minecraft:lantern", name: t("Lantern", "灯笼", "燈籠"), count: 8 }
      ] : [],
      state, form, event: visibleEvent, storage: has("storage") ? storage : {}
    });
  }

  // Mutable local files live in the simulator only. Listing, details, file
  // status, virtual installations and the recycle bin share a single record.
  const modFolders = new Map([
    ["harbour", [
      { ...installedMod("Atlas.jar", 405102), match: "mapDemo" },
      installedMod("Boats.jar", 65366),
      { ...installedMod("Fabric-API.jar", 2537511), pinned: true },
      installedMod("Garden-Tools.jar", 684130, "gardenDemo", null),
      installedMod("Harbour-Map.jar", 1901432, "mapDemo", null),
      installedMod("Island.jar", 921367),
      installedMod("Lantern-Trails.jar.disabled", 60112, "trailsDemo", "trailsDemo-0"),
      { ...installedMod("Winds.jar", 8040), cold: true }
    ]],
    ["garden", [installedMod("Garden-Tools.jar", 533810, "gardenDemo", "gardenDemo-1")]]
  ]);
  const trashed = new Map();
  function modFolder(id, folders = modFolders) {
    if (!folders.has(id)) folders.set(id, []);
    return folders.get(id);
  }
  function installedMod(name, bytes, projectId, fileId, version = "1.0.0", title) {
    title ??= name.replace(/\.jar(?:\.disabled)?$/i, "").replaceAll("-", " ");
    // The bundled 1.21.1 fixtures offer a newer build for the three
    // pre-installed projects. Newly installed files retain their verified IDs.
    const updateAvailable = !!projectId && (!fileId || fileId === "trailsDemo-0");
    return { name, enabled: !name.endsWith(".disabled"), bytes, title, version, projectId, fileId, pinned: false, updateAvailable };
  }
  function idForLatest(projectId) { return projectId + "-2"; }
  function installedFile(instance, type, id) {
    return type === "mod" ? modFolder(instance).find(item => item.fileId === id) :
      additions.get(instance + ":" + folderFor(type))?.get(id);
  }
  function asFile({ name, enabled, bytes }) { return { name, enabled, bytes }; }
  function modSummary(item) {
    const { title, version, pinned, updateAvailable } = item;
    return { ...asFile(item), title, version, pinned, updateAvailable: !pinned && updateAvailable };
  }
  function localMetadata(item) {
    const id = item.projectId, summary = modSummary(item);
    return { ...summary, modId: item.title.replaceAll(" ", "_").toLowerCase(),
      updateVersion: summary.updateAvailable ? "1.1.0" : null,
      updateFileId: summary.updateAvailable ? idForLatest(id) : null,
      project: id ? { source: "modrinth", id, fileId: item.fileId ?? null } : null,
      icon: id === "mapDemo" ? "art-" + "1".repeat(32) : null };
  }
  function modPage(page, current) {
    if (!page || !validPage(page, 64)) return invalid();
    const files = modFolder(current);
    if (files.length > 16384) return fail("too_large");
    const term = page.query.trim().toLowerCase();
    const names = { mapDemo: ["海港地图", "海港地圖"], gardenDemo: ["花园工具", "花園工具"], trailsDemo: ["灯笼小径", "燈籠小徑"] };
    const matches = files.map(localMetadata).filter(item => !term ||
      [item.name, item.title, item.modId, item.project ? "Harbour Club" : "", ...(names[item.project?.id] ?? [])]
        .some(s => s.toLowerCase().includes(term)));
    return createSimulator.contentPage(matches, { ...page, query: "" });
  }
  const canReadLocal = () => has("instances.read") && has("content.read");
  function pageMod(name) {
    const files = modFolder(selected);
    if (name !== undefined) return files.find(row => row.name === name)?.name ?? null;
    return (files.find(row => row.projectId === "mapDemo") ?? files[0])?.name ?? null;
  }
  function worlds(current) {
    const version = instances().find(row => row.id === current)?.mcVersion;
    const source = created.findIndex(row => row.id === current);
    const items = content("worlds", current).value.map(({ name }, index) =>
      ({ id: "world-" + (source >= 0 ? (source * 2 + index + 4).toString(16).padStart(32, "0") :
        String(current === "garden" ? 3 : index + 1).repeat(32)), name }));
    return { supported: ["1.21.4", "24w44a", "1.21.1", "1.20.1"].includes(version), items };
  }
  function readLocal(req, current) {
    if (!canReadLocal() || req.method === "modVersions" && !has("catalog.read")) return fail("permission_denied");
    const count = Object.keys(req).length;
    if (req.method === "worlds") return count === 1 ? ok(worlds(current)) : invalid();
    if (req.method === "modPage") return count === 2 ? modPage(req.page, current) : invalid();
    if (req.method === "trashPage") {
      if (count !== 2 || !req.page || !validPage(req.page, 256)) return invalid();
      return createSimulator.contentPage(modFolder(current, trashed).map(asFile), req.page);
    }
    if (req.method === "modVersions" ? count !== 5 || !validPage(req, 64) : count !== 2) return invalid();
    const item = modFolder(current).find(row => row.name === req.name);
    if (!item) return fail("not_found");
    const id = item.projectId;
    if (req.method === "modVersions") {
      if (!id) return fail("not_found");
      const instance = instances().find(row => row.id === current);
      const { query, offset, limit } = req;
      if (!instance.loader) return fail("incompatible_version");
      return catalog({ kind: "versions", id, query, offset, limit,
        gameVersion: instance.mcVersion, loader: instance.loader.toLowerCase() }, "modrinth");
    }
    const project = id ? catalog({ kind: "project", id }, "modrinth").value : null;
    return ok({ ...localMetadata(item), authors: project?.author ?? "", description: project?.summary ?? "" });
  }
  function gameState(id) {
    return starts.get(id)?.state ?? (running.has(id) ? "running" : "idle");
  }
  function pendingStarts() { return copy([...starts.values()]); }
  function finishStart(id, complete) {
    const job = starts.get(id);
    if (!job || typeof complete !== "boolean") return invalid();
    starts.delete(id);
    if (complete && job.state === "starting") running.add(id);
    notify("instances");
    return ok({ kind: job.state === "starting" ? job.kind : "cancelStart" });
  }
  function prepareGameplay(request, plan) {
    const current = plan.instanceId;
    const { kind, id, before } = request;
    if (kind === "move") {
      if (!has("instances.reorder")) return fail("permission_denied");
      if (Object.keys(request).length !== 3 || id === before || typeof id !== "string" ||
          before !== null && typeof before !== "string") return invalid();
      const rows = instances(), source = rows.find(row => row.id === id), target = rows.find(row => row.id === before);
      if (!source || (before !== null && !target)) return fail("no_instance");
      return ok({ ...plan, instanceId: id, name: source.name, before, beforeName: target?.name ?? null });
    }
    if (!["playWorld", "cancelStart", "stop"].includes(kind) || Object.keys(request).length !== (kind === "playWorld" ? 2 : 1))
      return invalid();
    if (kind === "playWorld") {
      if (!has("game.launch") || !has("content.read")) return fail("permission_denied");
      if (gameState(current) !== "idle" || busy(current)) return fail("instance_busy");
      const list = worlds(current);
      if (!list.supported) return fail("incompatible_version");
      const world = list.items.find(item => item.id === id);
      if (!world) return fail("not_found");
      return ok({ ...plan, world: world.name, worldId: id });
    }
    if (!has("game.control")) return fail("permission_denied");
    return gameState(current) === (kind === "cancelStart" ? "starting" : "running") ? ok(plan) : fail("instance_busy");
  }
  const fileBase = name => name.replace(/\.disabled$/i, "").toLowerCase();
  function availableName(name, bin) {
    const names = new Set(bin.map(item => fileBase(item.name)));
    let result = name;
    for (let i = 2; names.has(fileBase(result)); i++) result = name.replace(/(\.jar(?:\.disabled)?)$/i, "-" + i + "$1");
    return result;
  }
  function cleanText(value, max, multiline = false) {
    if (typeof value !== "string" || [...value].length > max) return false;
    return !/[\p{Cc}\p{Cs}\p{Bidi_Control}\u2028\u2029]/u.test(multiline ? value.replace(/[\r\n]/g, "") : value);
  }
  function validName(value) {
    return cleanText(value, 64) && value.length > 0 && value === value.trim();
  }
  function validProfileField(key, value) {
    switch (key) {
      case "name": return validName(value);
      case "icon": return icons.includes(value);
      case "favorite": case "lockMemory": case "fullscreen": case "isolated": return typeof value === "boolean";
      case "notes": return cleanText(value, 1024, true);
      case "homeMessage": return cleanText(value, 128);
      case "minMemoryMb": case "maxMemoryMb":
        return Number.isInteger(value) && value >= 512 && value <= 32768 && value % 256 === 0;
      case "windowWidth": case "windowHeight":
        return Number.isInteger(value) && value >= (key === "windowWidth" ? 320 : 240) && value <= 16384;
      case "priority": return ["low", "normal", "high"].includes(value);
      case "gc": return ["auto", "g1", "zgc", "shenandoah", "parallel", "serial"].includes(value);
      default: return false;
    }
  }
  function prepareInstance(request, plan) {
    const current = plan.instanceId;
    if (!has("instances.details") || !has("instances.write")) return fail("permission_denied");
    if (Object.keys(request).length !== 2) return invalid();
    const { kind, name, patch } = request;
    if (installing(current) || kind === "duplicate" && gameState(current) !== "idle") return fail("instance_busy");
    if (kind === "duplicate") return validName(name) ? ok({ ...plan, newName: name }) : invalid();
    if (kind === "setJava") {
      if (!has("settings.read")) return fail("permission_denied");
      const { id } = request;
      if (id !== null && (typeof id !== "string" || !/^java-[0-9a-f]{16}$/.test(id))) return invalid();
      if (id !== null && !runtimes.some(runtime => runtime.id === id)) return fail("not_found");
      return ok({ ...plan, id, before: selectedJava.get(current) ?? null });
    }
    if (kind === "setMemoryMode") {
      if (!["auto", "inherit"].includes(request.mode)) return invalid();
      return ok({ ...plan, mode: request.mode, before: profiles.get(current)?.maxMemoryMb ?? null });
    }
    if (kind !== "configure" || !patch || typeof patch !== "object" || Array.isArray(patch) || !Object.keys(patch).length ||
        !Object.entries(patch).every(([key, value]) => validProfileField(key, value))) return invalid();
    const before = profile(current);
    if (("minMemoryMb" in patch || "maxMemoryMb" in patch) &&
        (patch.minMemoryMb ?? profiles.get(current)?.minMemoryMb ?? 512) > (patch.maxMemoryMb ?? before.maxMemoryMb)) return invalid();
    return ok({ ...plan, patch, before: Object.fromEntries(Object.keys(patch).map(key => [key, before[key]])) });
  }
  function duplicateInstance(name, current) {
    const id = "preview-" + ++nextJob;
    const { mcVersion, loader, icon, favorite, notes, homeMessage, minMemoryMb,
      lockMemory, windowWidth, windowHeight, fullscreen, priority, gc } = profile(current);
    created.push({ id, name, mcVersion, loader });
    profiles.set(id, { icon, favorite, notes, homeMessage, minMemoryMb, maxMemoryMb: profiles.get(current)?.maxMemoryMb, lockMemory,
      windowWidth, windowHeight, fullscreen, priority, gc, createdAt: new Date().toISOString() });
    copiedFrom.set(id, copiedFrom.get(current) ?? current);
    if (loader) loaders.set(id, { name: loader, version: details(current).loaderVersion });
    modFolders.set(id, copy(modFolder(current)));
    for (const kind of ["shaderpacks", "resourcepacks"]) {
      const data = additions.get(current + ":" + kind);
      if (data) additions.set(id + ":" + kind, new Map(copy([...data])));
    }
  }
  function prepareAccount(request) {
    const { kind, id } = request;
    if (!has("accounts.show") || kind === "select" && !has("accounts.select")) return fail("permission_denied");
    if (kind === "add" && Object.keys(request).length === 1) return ok({ native: "accounts" });
    if (!["wardrobe", "select"].includes(kind) || Object.keys(request).length !== 2) return invalid();
    const index = slots.findIndex(slot => slot.id === id);
    if (index < 0) return fail("not_found");
    if (kind === "wardrobe") return ok({ native: "wardrobe" });
    if (slots[index].current || slots[index].reauth) return invalid();
    return ok({ kind: "selectAccount", owner: extension.id, label: extension.name, index, id,
      from: slots.find(slot => slot.current)?.id });
  }
  // All discovery and diagnostics are deterministic simulations. A developer
  // completes them in Events. Neither preview nor CLI inspects the machine.
  function addRuntime(major, brand, version) {
    const id = "java-" + (runtimes.length + 1).toString(16).padStart(16, "0");
    runtimes.push({ id, major, version, brand, bits: 64, jre: brand === "Mojang" });
  }
  function providers(major) {
    if (![8, 11, 16, 17, 21, 25].includes(major)) return [];
    const choices = major <= 11 ? ["Eclipse Temurin", "Mojang", "Azul Zulu"] : ["Mojang", "Eclipse Temurin", "Azul Zulu"];
    return choices.filter(vendor => !(major === 11 && vendor === "Mojang" || major === 16 && vendor === "Eclipse Temurin"))
      .map((vendor, i) => ({ vendor, recommended: i === 0, installed: runtimes.some(j => j.major === major && j.brand === vendor) }));
  }
  function prepareSystem(request) {
    const { kind, major, vendor } = request;
    if (Object.keys(request).length !== (kind === "javaInstall" ? 3 : 1)) return invalid();
    if (kind === "openDataFolder" || kind === "resetSize")
      return has(kind === "openDataFolder" ? "data.openFolder" : "settings.write") ? ok({ kind }) : fail("permission_denied");
    if (["checkNetwork", "probeRoutes", "saveReport"].includes(kind)) {
      if (!has("settings.read") || !has("settings.write")) return fail("permission_denied");
      if (networkState.checking || networkState.probing) return fail("instance_busy");
      if (kind === "probeRoutes" && settings.downloadStrategy !== "auto" || kind === "saveReport" && !networkState.reportReady)
        return fail("unavailable");
      return ok({ kind });
    }
    if (!["javaScan", "javaInstall", "javaCancel", "javaImport"].includes(kind)) return invalid();
    if (!has("settings.read") || !has("java.manage")) return fail("permission_denied");
    if (kind === "javaCancel" && javaState.cancelling) return fail("instance_busy");
    if (kind === "javaCancel")
      return systemJobs.has("javaInstall") ? ok({ kind, id: systemJobs.get("javaInstall").id }) : fail("not_found");
    if (javaState.scanning || javaState.busy) return fail("instance_busy");
    if (kind === "javaInstall") {
      const provider = providers(major).find(row => row.vendor === vendor);
      if (!provider) return invalid();
      if (provider.installed) return fail("already_installed");
      return ok({ kind, major, vendor });
    }
    return ok({ kind });
  }
  function commitSystem(plan) {
    const { kind } = plan;
    if (["resetSize", "saveReport", "openDataFolder"].includes(kind)) return ok({ kind });
    if (kind === "javaCancel") {
      javaState.cancelling = true;
      notify("settings");
      return ok({ kind, pending: true });
    }
    const job = { ...plan, id: "system-" + ++nextJob };
    systemJobs.set(kind, job);
    if (kind === "checkNetwork") networkState.checking = true;
    else if (kind === "probeRoutes") networkState.probing = true;
    else if (kind === "javaScan") javaState.scanning = true;
    else { javaState.busy = true; javaState.major = plan.major ?? null; }
    notify("settings");
    return ok({ ...job, pending: true });
  }
  function pendingSystems() {
    return Array.from(systemJobs.values(), job => ({ ...job, system: true,
      cancelling: job.kind === "javaInstall" && javaState.cancelling }));
  }
  function finishSystem(id, complete) {
    const job = [...systemJobs.values()].find(row => row.id === id);
    if (!job || typeof complete !== "boolean") return invalid();
    const { kind, major, vendor } = job;
    systemJobs.delete(kind);
    if (kind === "checkNetwork") {
      networkState.checking = false;
      networkState.reportReady = true;
      networkState.outcome = complete ? "ok" : "failed";
    } else if (kind === "probeRoutes") {
      networkState.probing = false;
      networkState.routeCount = complete ? 3 : null;
      networkState.rateMiBs = complete ? 12.4 : null;
    } else {
      if (javaState.cancelling) complete = false;
      if (complete && kind === "javaInstall") addRuntime(major, vendor, major + ".0.1");
      if (complete && kind === "javaImport" && !runtimes.some(row => row.major === 11 && row.brand === "Azul Zulu"))
        addRuntime(11, "Azul Zulu", "11.0.22");
      Object.assign(javaState, { busy: false, scanning: false, cancelling: false, major: null, percent: null });
    }
    notify("settings");
    return ok({ kind, complete });
  }
  // Allocate a pack workspace only when the preview uses this capability. Handles
  // and the temporary checklist never cross the owner or page boundary.
  function createPackWorkspace() {
    const work = new Map(), exports = new Map();
    const prefix = Math.random().toString(16).slice(2, 14).padStart(12, "0");
    let generation = 0, serial = 0, draft = { status: "idle" };
    const handle = kind => kind + "-" + prefix + (++serial).toString(16).padStart(20, "0");
    const importing = () => ["picking", "downloading", "importing"].includes(draft.status);
    const clear = () => {
      generation++;
      exports.clear();
      if (draft.status === "picking") work.delete(draft.job);
      if (draft.status === "downloading" && jobs.delete(draft.job)) notify("tasks");
      draft = { status: "idle" };
    };
    function setDraft(status, job, pack) {
      draft = { status, job, pack };
      notify("packs");
    }
    function ready(title = "Quiet Islands", version = "1.21.1") {
      setDraft("ready", undefined, { id: handle("pack"), format: "mrpack", name: title,
        mcVersion: version, loader: "fabric", loaderVersion: "0.16.10", fileCount: 2, overrideCount: 1 });
    }
    function finishDownload(id, complete, plan) {
      if (draft.status !== "downloading" || draft.job !== id) return;
      if (complete) ready(plan.title, plan.fileId === "islandDemo-1" ? "1.20.1" : "1.21.1");
      else setDraft("cancelled");
    }

    // Synthetic directory labels only. Retain IDs for unchanged entries so
    // paging and editing can share a selection while stale IDs still fail.
    function tree(instanceId) {
      let state = exports.get(instanceId);
      if (!state) {
        state = { rows: new Map(), handles: new Map(), status: "idle", report: null, code: null };
        exports.set(instanceId, state);
      }
      const rows = new Map(), handles = new Map(), defaults = new Set(), selected = new Set();
      function add(parent, name, directory, checked, mod) {
        const key = (parent ?? "") + (directory ? ":" : "#") + name;
        const id = state.handles.get(key) ?? handle("item");
        const placed = state.rows.has(id) ? state.selected.has(id) : parent ? selected.has(parent) : checked;
        if (placed) selected.add(id);
        if (checked) defaults.add(id);
        rows.set(id, { id, name, parent, directory, mod });
        handles.set(key, id);
        return id;
      }
      const config = add(null, "config", true, true);
      add(config, "graphics.toml", false, true);
      const mods = add(null, "mods", true, true);
      for (const file of modFolder(instanceId)) add(mods, file.name, false, true, file);
      for (const [folder, kind] of [["resourcepacks", "resourcepacks"], ["saves", "worlds"], ["shaderpacks", "shaderpacks"]]) {
        const checked = kind !== "worlds";
        const id = add(null, folder, true, checked);
        for (const file of content(kind, instanceId).value) {
          const group = file.bytes === null;
          const child = add(id, file.name, group, checked);
          if (group) add(child, kind === "worlds" ? "level.dat" : "pack.mcmeta", false, checked);
        }
      }
      add(null, "options.txt", false, false);
      if (state.rows.size !== rows.size || [...rows.keys()].some(id => !state.rows.has(id))) state.undo = null;
      Object.assign(state, { rows, handles, defaults, selected });
      return state;
    }
    function inside(rows, row, ancestor) {
      while (row.parent) {
        if (row.parent === ancestor) return true;
        row = rows.get(row.parent);
      }
      return false;
    }
    function entries(instanceId, req) {
      const { offset, limit, folder = null, edit } = req;
      if (Object.keys(req).some(key => !["method", "offset", "limit", "folder", "edit"].includes(key)) ||
          !Number.isInteger(offset) || offset < 0 || offset > 65535 || !Number.isInteger(limit) || limit < 1 || limit > 128 ||
          folder !== null && (typeof folder !== "string" || !/^item-[0-9a-f]{32}$/.test(folder))) return invalid();
      const state = tree(instanceId);
      const rows = [...state.rows.values()];
      const parent = state.rows.get(folder);
      if (folder && !parent?.directory) return fail("not_found");
      if (edit !== undefined) {
        const kind = edit?.kind;
        if (!["set", "undo", "reset"].includes(kind) || Object.keys(edit).length !== (kind === "set" ? 3 : 1)) return invalid();
        if (kind === "undo") {
          if (state.undo) state.selected = state.undo;
          state.undo = null;
        } else {
          const next = new Set(kind === "reset" ? state.defaults : state.selected);
          if (kind === "set") {
            const { ids, checked } = edit;
            if (typeof checked !== "boolean" || !Array.isArray(ids) || !ids.length || ids.length > 256 ||
                new Set(ids).size !== ids.length || ids.some(id => typeof id !== "string" || !/^item-[0-9a-f]{32}$/.test(id))) return invalid();
            if (!ids.every(id => state.rows.has(id))) return fail("not_found");
            for (const id of ids) for (const row of rows)
              if (row.id === id || inside(state.rows, row, id)) {
                if (checked) next.add(row.id);
                else next.delete(row.id);
              }
          }
          state.undo = state.selected;
          state.selected = next;
        }
      }
      const checked = row => state.selected.has(row.id);
      const children = rows.filter(row => row.parent === folder).sort((a, b) =>
        Number(b.directory) - Number(a.directory) || a.name.toLowerCase().localeCompare(b.name.toLowerCase(), "en"));
      const page = slice(children, offset, limit);
      page.items = page.items.map(row => ({
        id: row.id, name: row.name, directory: row.directory, checked: checked(row),
        mixed: row.directory && rows.some(child => checked(child) !== checked(row) && inside(state.rows, child, row.id))
      }));
      return ok({ ...page, folder, parent: parent?.parent ?? null, name: parent?.name ?? "", canUndo: !!state.undo,
        status: state.status, code: state.code, report: state.report });
    }
    function selection(state, format) {
      const report = { files: 0, references: 0, bundledMods: 0, skipped: 0 };
      for (const id of state.selected) {
        const row = state.rows.get(id);
        if (row.directory) continue;
        const resource = /\.(?:zip|jar)(?:\.disabled)?$/i.test(row.name);
        if (format === "curseforge" && resource) return { code: "source_unavailable" };
        if (format === "modrinth" && resource) {
          if (row.mod?.projectId || row.mod?.match) report.references++;
          else if (!row.mod?.enabled) { report.skipped++; continue; }
          else report.bundledMods++;
        }
        report.files++;
      }
      return report.files ? { report } : { code: "export_failed" };
    }
    function prepare(effect, instanceId) {
      const request = effect.request;
      if (!request || typeof request !== "object" || Array.isArray(request) || Object.keys(effect).length !== 2) return invalid();
      const { kind, id, name, pinMods, format } = request;
      const fields = Object.keys(request);
      if (kind === "export" || kind === "cancelExport") {
        if (!has("packs.export") || !has("instances.read")) return fail("permission_denied");
        if (fields.length !== (kind === "export" ? 2 : 1)) return invalid();
        const state = exports.get(instanceId);
        if (kind === "cancelExport")
          return state?.job ? ok({ kind, instanceId, job: state.job }) : fail("not_found");
        if (state?.job || installing(instanceId)) return fail("instance_busy");
        if (!["modrinth", "curseforge", "prism", "files"].includes(format)) return invalid();
        const data = tree(instanceId);
        return ok({ kind, instanceId, format, selected: [...data.selected] });
      }
      if (!has("packs.import")) return fail("permission_denied");
      if (kind === "discard" && fields.length === 1) return ok({ kind, job: draft.job, id: draft.pack?.id });
      if (kind === "pick" && fields.length === 1) return importing() ? fail("instance_busy") : ok({ kind });
      if (kind !== "import" || fields.some(k => !["kind", "id", "name", "pinMods"].includes(k)) ||
          typeof id !== "string" || !/^pack-[0-9a-f]{32}$/.test(id) || typeof pinMods !== "boolean" ||
          name !== undefined && !validName(name)) return invalid();
      if (draft.status !== "ready" || id !== draft.pack.id) return fail("not_found");
      return ok({ kind, id, name: name ?? draft.pack.name, pinMods });
    }
    function commit(plan) {
      const { kind, instanceId, format } = plan;
      if (kind === "discard") {
        if (draft.status === "downloading") jobs.delete(draft.job);
        work.delete(draft.job);
        if (["downloading", "importing"].includes(draft.status)) notify("tasks");
        setDraft(importing() ? "cancelled" : "idle");
        return ok({ kind });
      }
      if (kind === "cancelExport") return finish(plan.job, false);
      const id = "preview-" + ++nextJob;
      const job = { id, kind, generation, instanceId, format };
      if (kind === "export") {
        const state = exports.get(instanceId);
        job.result = selection(state, format);
        Object.assign(state, { job: id, status: "saving", report: null, code: null });
        notify("packs");
      } else if (kind === "import") {
        job.pack = draft.pack;
        job.name = plan.name;
        job.pinMods = plan.pinMods;
        setDraft("importing", id);
        notify("tasks");
      } else setDraft("picking", id);
      work.set(id, job);
      return ok({ kind, id, pending: true });
    }
    function finish(id, complete) {
      const job = work.get(id);
      if (!job || typeof complete !== "boolean") return invalid();
      const { kind, pack, instanceId } = job;
      const active = job.generation === generation;
      work.delete(id);
      if (kind === "export") {
        if (active) {
          const state = exports.get(instanceId);
          const { report, code } = complete ? job.result : {};
          Object.assign(state, { job: null, status: !complete ? "cancelled" : code ? "failed" : "completed",
            report: report ?? null, code: code ?? null });
          notify("packs");
        }
      } else if (kind === "import") {
        if (complete) {
          const loader = families[pack.loader] ?? "";
          created.push({ id, name: job.name, mcVersion: pack.mcVersion, loader });
          if (loader) loaders.set(id, { name: loader, version: pack.loaderVersion });
          const build = pack.mcVersion === "1.20.1" ? "1" : "2";
          modFolders.set(id, ["mapDemo", "gardenDemo"].map((project, i) => ({
            ...installedMod(project + "-" + build + ".jar", (i + 2) * 123456, project, project + "-" + build,
              build === "1" ? "1.0.0" : "1.1.0", i ? "Garden Tools" : "Harbour Map"), pinned: job.pinMods
          })));
          notify("instances");
        }
        if (active) setDraft(complete ? "completed" : "cancelled");
        notify("tasks");
      } else if (active && complete) ready();
      else if (active) setDraft("cancelled");
      return ok({ kind, failed: !!(complete && job.result?.code) });
    }
    return {
      prepare, commit, entries, clear, finishDownload, finish, busy: importing,
      download: id => setDraft("downloading", id),
      preview: () => ok({ status: draft.status, code: null, pack: draft.pack ?? null }),
      pending: () => [...work.values()].map(({ id, kind, format }) => ({ id, kind, format, pack: true })),
      tasks: () => [...work.values()].filter(job => job.kind === "import").map(job => ({ id: job.id, title: job.name,
        status: "running", percent: 0, speed: "", size: "", downloaded: "", done: 0, total: job.pack.fileCount,
        unit: "items", speedBps: null, fraction: 0 })),
      cancelTask: id => work.get(id)?.kind === "import" && finish(id, false).ok
    };
  }

  function prepareStandard(effect, current) {
    const { type, key, value, id } = effect;
    const grant = { setting: "settings.write", launch: "game.launch", join: "game.join", cancel: "tasks.cancel" }[type];
    if (!has(grant)) return fail("permission_denied");
    const plan = { owner: extension.id, label: extension.name, kind: type };
    if (type === "setting") {
      const patch = key === "patch" ? value : { [key]: value };
      if (Object.keys(effect).length !== 3 || typeof key !== "string" || !patch || typeof patch !== "object" ||
          Array.isArray(patch) || !Object.keys(patch).length ||
          !Object.entries(patch).every(([field, next]) => validSetting(field, next))) return invalid();
      return ok({ ...plan, key, value,
        oldValue: key === "patch" ? Object.fromEntries(Object.keys(patch).map(field => [field, settings[field]])) : settings[key] });
    }
    if (type === "cancel") {
      const task = tasks().find(entry => entry.id === id && entry.status === "running");
      return task ? ok({ ...plan, task: task.title, id }) : fail("not_found");
    }
    if (running.has(current) || busy(current)) return fail("instance_busy");
    if (type === "join" && !extension.servers.includes(effect.address)) return fail("server_denied");
    const instance = instances().find(row => row.id === current);
    return ok({ ...plan, instanceId: current, name: instance.name, address: effect.address });
  }
  // Offline fixture for a provider match. No hashes or file bytes cross the
  // script boundary. Unknown files remain unbound instead of guessing by name.
  function prepareIdentification(request, plan) {
    const current = plan.instanceId;
    if (!has("content.read") || !has("catalog.read") || !has("mods.identify")) return fail("permission_denied");
    const { source, name } = request;
    if (Object.keys(request).length !== 3 || typeof name !== "string" ||
        !["modrinth", "curseforge"].includes(source)) return invalid();
    const item = modFolder(current).find(row => row.name === name);
    if (!item) return fail("not_found");
    if (installing(current)) return fail("instance_busy");
    if (source === "curseforge") return fail("source_unavailable");
    if (item.projectId && item.fileId) return ok({ ...plan, previous: name, bound: true });
    const id = item.match ?? item.projectId;
    if (!id) return fail("not_found");
    const result = resolveFile(source, id, idForLatest(id));
    if (!result.ok) return result;
    const { project, file } = result.value;
    return ok({ ...plan, previous: name, projectId: project.id, fileId: file.id, version: file.version });
  }
  function prepareLocal(effect, current) {
    if (["setting", "cancel", "launch", "join"].includes(effect?.type)) return prepareStandard(effect, current);
    if (effect?.type === "official") {
      if (!has("extensions.read")) return fail("permission_denied");
      if (Object.keys(effect).length !== 2 || !["blueprints", "wardrobe", "terrain"].includes(effect.id)) return invalid();
      return pages.includes(effect.id) || official().some(item => item.id === effect.id && item.installed)
        ? ok({ page: effect.id }) : fail("unavailable");
    }
    const request = effect?.request;
    if (!request || typeof request !== "object" || Array.isArray(request) || Object.keys(effect).length !== 2) return invalid();
    if (effect.type === "account") return prepareAccount(request);
    if (effect.type === "system") return prepareSystem(request);
    if (!has("instances.read")) return fail("permission_denied");
    const target = instances().find(row => row.id === current);
    if (!target) return fail("no_instance");
    const { kind, name } = request;
    const plan = { kind, owner: extension.id, label: extension.name, instanceId: current, name: target.name };
    if (effect.type === "instance") return prepareInstance(request, plan);
    if (effect.type === "gameplay") return prepareGameplay(request, plan);
    if (effect.type === "localMod" && kind === "identify") return prepareIdentification(request, plan);
    if (effect.type === "localMod" && kind === "reveal") {
      if (!has("instances.openFolder") || !has("content.read")) return fail("permission_denied");
      if (Object.keys(request).length !== 2 || typeof name !== "string") return invalid();
      return modFolder(current).some(item => item.name === name) ? ok({ ...plan, previous: name }) : fail("not_found");
    }
    const open = kind === "open" || kind === "versions";
    const change = kind === "update" || kind === "install";
    if (effect.type !== "localMod" || !(open || change || ["pin", "trash", "restore"].includes(kind)) ||
        Object.keys(request).length !== (kind === "pin" || kind === "install" ? 3 : 2) ||
        kind === "pin" && typeof request.pinned !== "boolean" ||
        kind === "install" && typeof request.fileId !== "string" || typeof name !== "string") return invalid();
    if (!has("content.read") || !open && !has("mods.manage") ||
        change && (!has("catalog.read") || !has("content.install"))) return fail("permission_denied");
    const bin = modFolder(current, trashed);
    const item = (kind === "restore" ? bin : modFolder(current)).find(row => row.name === name);
    if (!item) return fail("not_found");
    if (open) return ok({ page: kind === "open" ? "localMod" : "modVersions", name });
    if (busy(current) || kind !== "pin" && target.running) return fail("instance_busy");
    plan.previous = item.name;
    if (kind === "pin") plan.pinned = request.pinned;
    if (kind === "trash") plan.binName = availableName(name, bin);
    if (kind === "restore" && modFolder(current).some(row => fileBase(row.name) === fileBase(name))) return fail("already_installed");
    if (change) {
      if (item.pinned) return fail("mod_pinned");
      if (!item.projectId) return fail("not_found");
      if (kind === "update" && !item.updateAvailable) return fail("no_update");
      const result = resolveFile("modrinth", item.projectId, kind === "update" ? idForLatest(item.projectId) : request.fileId);
      if (!result.ok) return result;
      const { project, file } = result.value;
      if (!compatible(target, "mod", file)) return fail("incompatible_version");
      if (installedFile(current, "mod", file.id)) return fail("already_installed");
      Object.assign(plan, { source: project.source, projectId: project.id, fileId: file.id, version: file.version,
        title: project.title, filename: filenameFor("mod", file) + (item.enabled ? "" : ".disabled"), bytes: file.bytes });
    }
    return ok(plan);
  }
  function commitLocal(effect, plan) {
    if (plan.page || plan.native) return ok(plan);
    if (effect.type === "system") return commitSystem(plan);
    const { kind, instanceId, previous } = plan;
    if (kind === "reveal") return ok({ kind });
    if (kind === "update" || kind === "install") return queueJob(plan);
    if (kind === "selectAccount") {
      for (const slot of slots) slot.current = slot.id === plan.id;
      notify("accounts");
      return ok({ kind });
    }
    if (kind === "setting" || kind === "cancel") {
      applyContext(effect);
      return ok({ kind });
    }
    if (kind === "identify") {
      if (!plan.bound) {
        const item = modFolder(instanceId).find(row => row.name === previous);
        Object.assign(item, { projectId: plan.projectId, fileId: plan.fileId, version: plan.version, updateAvailable: false });
        notify("mods");
      }
      return ok({ kind });
    }
    if (kind === "configure") {
      profiles.set(instanceId, { ...profiles.get(instanceId), ...plan.patch });
    } else if (kind === "setMemoryMode") {
      const next = { ...profiles.get(instanceId) };
      if (plan.mode === "auto") next.maxMemoryMb = 0;
      else delete next.maxMemoryMb;
      profiles.set(instanceId, next);
    } else if (kind === "setJava") {
      if (plan.id === null) selectedJava.delete(instanceId);
      else selectedJava.set(instanceId, plan.id);
    } else if (kind === "duplicate") {
      duplicateInstance(plan.newName, instanceId);
    } else if (kind === "move") {
      const order = instances().map(row => row.id).filter(id => id !== instanceId);
      order.splice(plan.before === null ? order.length : order.indexOf(plan.before), 0, instanceId);
      instanceOrder = new Map(order.map((id, i) => [id, i]));
    } else if (["playWorld", "launch", "join"].includes(kind)) {
      starts.set(instanceId, { id: instanceId, kind, title: [plan.name, plan.world].filter(Boolean).join(" · "), state: "starting" });
    } else if (kind === "cancelStart") {
      starts.get(instanceId).state = "cancelling";
    } else if (kind === "stop") {
      running.delete(instanceId);
    } else {
      const bin = modFolder(instanceId, trashed), mods = modFolder(instanceId);
      const source = kind === "restore" ? bin : mods;
      const index = source.findIndex(row => row.name === previous);
      if (kind === "pin") source[index].pinned = plan.pinned;
      else {
        const [item] = source.splice(index, 1);
        if (kind === "trash") item.name = plan.binName;
        (kind === "restore" ? mods : bin).push(item);
      }
      notify("mods");
      return ok({ kind });
    }
    notify("instances");
    return ok({ kind });
  }

  // Resolve every file before changing any member of a batch.
  function prepareMods(effect, current) {
    if (!has("mods.toggle") || !has("content.read")) return fail("permission_denied");
    const actor = instances().find(item => item.id === current);
    if (!actor) return fail("no_instance");
    if (actor.running || busy(current)) return fail("instance_busy");
    if (typeof effect.enabled !== "boolean" || !Array.isArray(effect.names) ||
        !effect.names.length || effect.names.length > 64) return invalid();
    const available = new Set(content("mods", current).value.map(item => item.name));
    const seen = new Set();
    let bytes = 0;
    for (const name of effect.names) {
      if (!available.has(name)) return fail("not_found");
      const key = fileBase(name);
      bytes += new TextEncoder().encode(name).length;
      if (seen.has(key) || bytes > 8192) return invalid();
      seen.add(key);
    }
    return ok({ id: current, names: effect.names, enabled: effect.enabled });
  }

  function preflight(effect, target) {
    if (target !== undefined) {
      if (!has("instances.read")) return fail("permission_denied");
      if (typeof target !== "string" || !target) return invalid();
      if (!instances().some(row => row.id === target)) return fail("no_instance");
      if (!["section", "folder", "launch", "join", "instance", "gameplay", "localMod", "mod", "pack"].includes(effect?.type) ||
          effect.type === "pack" && !["export", "cancelExport"].includes(effect.request?.kind) ||
          effect.type === "gameplay" && effect.request?.kind === "move" ||
          effect.type === "localMod" && ["open", "versions"].includes(effect.request?.kind)) return invalid();
    }
    switch (effect?.type) {
      case "pack": return packWorkspace().prepare(effect, target ?? selected);
      case "section":
        if (!has("instances.select") || !has("instances.read")) return fail("permission_denied");
        if (!target || Object.keys(effect).length !== 2 ||
            !["overview", "instanceSettings", "mods", "modSearch", "export", "changeLoader"].includes(effect.section)) return invalid();
        return ok({ instanceId: target, page: effect.section });
      case "folder":
        if (!has("instances.openFolder") || !has("instances.read")) return fail("permission_denied");
        if (Object.keys(effect).length !== 2 ||
            !["root", "screenshots", "shaderpacks", "resourcepacks", "mods", "config", "saves", "logs"].includes(effect.kind)) return invalid();
        return ok({ kind: effect.kind, instanceId: target ?? selected });
      case "mod": return prepareMods(effect, target ?? selected);
      case "install": return prepareInstall(effect);
      case "copy":
        if (!has("clipboard.write")) return fail("permission_denied");
        return typeof effect.text === "string" && [...effect.text].length <= 8192 ? ok({ kind: "copy" }) : invalid();
      default: return prepareLocal(effect, target ?? selected);
    }
  }
  function execute(effect, snapshot, target) {
    const check = preflight(effect, target);
    if (!check.ok) return check;
    const plan = check.value;
    if (snapshot !== undefined && JSON.stringify(plan) !== JSON.stringify(snapshot)) return fail("expired_request");
    if (effect.type === "install") return queueJob(plan);
    if (effect.type === "pack") return packWorkspace().commit(plan);
    if (effect.type === "copy" || effect.type === "folder") return check;
    if (effect.type === "section") {
      const changed = applyContext({ type: "select", id: plan.instanceId });
      return ok({ page: plan.page, changed: !!changed });
    }
    if (effect.type !== "mod") return commitLocal(effect, plan);
    for (const name of plan.names) {
      const base = name.replace(/\.disabled$/i, "");
      if ((base === name) === plan.enabled) continue;
      const item = modFolder(plan.id).find(row => row.name === name);
      item.enabled = plan.enabled;
      item.name = plan.enabled ? base : base + ".disabled";
      notify("mods");
    }
    return ok({ kind: "mod" });
  }
  function apply(effect, snapshot, target) {
    const action = actionId;
    actionId = undefined;
    if (target === undefined && !["launch", "join", "copy", "setting", "cancel", "mod", "install", "gameplay",
        "localMod", "instance", "account", "system", "official", "section", "folder", "pack"].includes(effect?.type)) return applyContext(effect);
    if (!action) return fail("gesture_required");
    const outcome = execute(effect, snapshot, target);
    recordResult(action, effect, outcome);
    return outcome;
  }
  // A native launch button uses its own trusted click, never a script action.
  function launchButton() { return execute({ type: "launch" }); }

  function validSetting(key, value) {
    if (!Object.hasOwn(settings, key)) return false;
    if (typeof settings[key] === "boolean") return typeof value === "boolean";
    if (key === "theme") return ["light", "dark", "oled", "system"].includes(value);
    if (key === "locale") return ["zh-CN", "en-US", "system"].includes(value);
    if (key === "gameWindowTitle") return cleanText(value, 128);
    if (key === "defaultIsolation") return ["all", "modded", "snapshot", "modded_snapshot", "off"].includes(value);
    if (key === "visibility") return ["keep", "hide_reopen", "hide_close", "minimize"].includes(value);
    if (key === "downloadStrategy") return ["auto", "official", "bmclapi"].includes(value);
    if (key === "priority") return validProfileField(key, value);
    if (!Number.isInteger(value)) return false;
    switch (key) {
      case "windowWidth": case "windowHeight": return validProfileField(key, value);
      case "maxMemoryMb": return value === 0 || validProfileField(key, value);
      case "menuBlur": return value >= 0 && value <= 10;
      case "wallpaperFps": return [0, 12, 15, 24, 30, 45, 60].includes(value);
      case "mouseSide": return value >= 0 && value <= 2;
      case "panoramaPercent": case "distortionPercent": case "fovEffectPercent": case "damageTiltPercent":
        return value >= 0 && value <= 100 && value % 10 === 0;
      case "fov": return value >= 30 && value <= 110;
      default: return false;
    }
  }
  function selectNative(id) {
    if (selected === id || !instances().some(item => item.id === id)) return false;
    selected = id;
    decision = null;
    notify("instances", "mods");
    return true;
  }
  // For the rendered launcher preview only. The worker receives input(), which filters grants.
  function nativeLayout(language, pkg) {
    locale = language;
    return { instances: instances(), selected, tab: createSimulator.hasTab(pkg),
      official: official().filter(row => row.installed).map(row => row.id) };
  }
  // Called by the preview after a successful run. Never execute an OS action.
  function applyContext(effect) {
    if (!effect) return;
    const { type, id, key, value } = effect;
    if (type === "tab") return tabs.find(tab => tab.id === id)?.route;
    if (type === "project" || type === "projectLink") {
      if (!has("catalog.read")) return fail("permission_denied");
      if (effect.source === "curseforge") return fail("source_unavailable");
      const ref = projectRef({ id, source: effect.source, type: effect.kind });
      if (!ref) return fail("not_found");
      if (type === "project") return ok(ref);
      const { target, fileId } = effect;
      if (!["project", "wiki", "changelog"].includes(target) ||
          (target === "changelog") !== Object.hasOwn(effect, "fileId")) return invalid();
      if (target === "wiki" && !hasWiki(ref.id)) return fail("not_found");
      if (target === "changelog" && !resolveFile(ref.source, ref.id, fileId).ok) return fail("not_found");
      return ok(target);
    }
    if (type === "entry") {
      if (!entries.some(item => item.extension === effect.extension && item.id === id)) return;
      return effect.extension === extension.id ? { type: "entry", id } : null;
    }
    if (type === "select" && has("instances.select")) return selectNative(id);
    if (type === "cancel" && has("tasks.cancel") && tasks().some(i => i.id === id && i.status === "running")) {
      const job = jobs.get(id);
      if (job?.plan.draft) packs?.finishDownload(id, false, job.plan);
      if (!jobs.delete(id) && !packs?.cancelTask(id)) cancelled.add(id);
      notify("tasks");
    }
    if (type === "setting") {
      // apply() validates all values before committing the first one.
      for (const [field, next] of Object.entries(key === "patch" ? value : { [key]: value })) {
        const normalized = field === "fov" && next >= 66 && next <= 74 ? 70 : next;
        if (settings[field] === normalized) continue;
        settings[field] = normalized;
        notify("settings");
        if (field === "theme") notify("theme");
        if (field === "locale") notify("navigation", "instances", "extensions");
      }
    }
  }

  function content(kind, current) {
    const file = (name, bytes = null) => ({ name, enabled: !name.endsWith(".disabled"), bytes });
    if (kind === "mods") return ok(modFolder(current).map(asFile));
    if (!["resourcepacks", "shaderpacks", "worlds"].includes(kind)) return invalid();
    const origin = copiedFrom.get(current) ?? current;
    const files = origin === "garden" ? {
      resourcepacks: [file("Bamboo")],
      shaderpacks: [], worlds: [file("Tea garden")]
    }[kind] : origin === "harbour" ? {
      resourcepacks: [file("Harbour.zip", 1048576), file("Painted signs")],
      shaderpacks: [file("Clouds"), file("Night.zip.disabled", 433815)],
      worlds: [file("Harbour"), file("Tea garden")]
    }[kind] : [];
    const installed = additions.get(current + ":" + kind);
    if (installed) for (const { name, bytes } of installed.values()) files.push(file(name, bytes));
    return ok(files);
  }

  // The optional observer receives only a fixed tag, never a URL, body or response.
  function request(req, observe) {
    // A scoped read uses its explicit ID through the whole call. It never
    // changes the selection or silently falls back to a different instance.
    let current = selected;
    if (req && Object.hasOwn(req, "instanceId") && !["fileStatus", "installed"].includes(req.method)) {
      if (!["instanceProfile", "instanceMemory", "worlds", "content", "mods", "modPage", "localMod", "modVersions", "trashPage", "packEntries"]
          .includes(req.method)) return invalid();
      if (!has("instances.read")) return fail("permission_denied");
      const { instanceId, ...args } = req;
      if (typeof instanceId !== "string" || !instanceId) return invalid();
      if (!instances().some(row => row.id === instanceId)) return fail("no_instance");
      req = args;
      current = instanceId;
    }
    switch (req?.method) {
      case "packPreview":
        if (!has("packs.import")) return fail("permission_denied");
        return Object.keys(req).length === 1 ? packWorkspace().preview() : invalid();
      case "packEntries":
        if (!has("packs.export") || !has("instances.read")) return fail("permission_denied");
        return packWorkspace().entries(current, req);
      case "javaList":
      case "javaChoices": {
        if (!has("settings.read")) return fail("permission_denied");
        if (req.method === "javaList") return Object.keys(req).length === 1 ? ok(runtimes) : invalid();
        const rows = providers(req.major);
        return Object.keys(req).length === 2 && rows.length ? ok(rows) : invalid();
      }
      case "instanceIcons":
      case "instanceMemory":
      case "instanceProfile":
        if (!has("instances.read") || req.method !== "instanceIcons" && !has("instances.details")) return fail("permission_denied");
        if (Object.keys(req).length !== 1) return invalid();
        if (req.method === "instanceMemory") return ok(memory(current));
        return ok(req.method === "instanceIcons" ? icons : profile(current));
      case "worlds":
      case "modPage":
      case "localMod":
      case "modVersions":
      case "trashPage":
        return readLocal(req, current);
      case "content":
      case "mods": {
        if (!has("content.read")) return fail("permission_denied");
        const mods = req.method === "mods";
        if (Object.keys(req).some(key => !["method", "page"].includes(key) && (mods || key !== "kind")) ||
            Object.hasOwn(req, "page") && (!req.page || ["offset", "limit", "query"].some(key => !Object.hasOwn(req.page, key))))
          return invalid();
        // One cold entry exercises the filename-only fallback without a rescan.
        if (mods) return createSimulator.contentPage(modFolder(current).map(item => item.cold ? asFile(item) : modSummary(item)), req.page);
        const listed = content(req.kind, current);
        return listed.ok ? createSimulator.contentPage(listed.value, req.page) : listed;
      }
      case "minecraft":
      case "loaders":
        return has("versions.read") ? versions(req) : fail("permission_denied");
      case "sources":
        if (!has("catalog.read")) return fail("permission_denied");
        return Object.keys(req).length === 1 ? ok(["modrinth"]) : invalid();
      case "catalog":
        if (!has("catalog.read")) return fail("permission_denied");
        if (Object.keys(req).some(key => !["method", "source", "query"].includes(key))) return invalid();
        return catalog(req.query, req.source);
      case "installed":
        return installed(req);
      case "detail":
      case "file":
      case "changelog":
      case "fileStatus":
        return projectInfo(req);
      case "status":
        if (!has("servers.status")) return fail("permission_denied");
        if (!extension.servers.includes(req.address)) return fail("server_denied");
        if (statusReplies.has(req.address)) {
          observe?.("custom");
          return copy(statusReplies.get(req.address));
        }
        if (req.address !== server) {
          if (fixtures) observe?.("unmatched");
          return fail("network_error");
        }
        return ok({ address: server, online: true, players: { online: 7, max: 24 }, version: "1.21.1",
          protocol: 767, motd: t("Harbour · Welcome aboard!", "海港 · 欢迎登船！", "海港 · 歡迎登船！"), latencyMs: 34 });
      case "get":
      case "post": return has("network") ? network(req, observe) : fail("permission_denied");
      default: return invalid();
    }
  }

  function network({ method, url, body }, observe) {
    if (typeof url !== "string" || url.length > 2048 || /[\s\\#\p{Cc}]/u.test(url)) return fail("invalid_url");
    let target;
    try { target = new URL(url); } catch { return fail("invalid_url"); }
    if (/(^|\.)curseforge\.com\.?$/.test(target.hostname)) return fail("origin_denied");
    if (target.href.length > 2048 || target.protocol !== "https:" || target.port === "0" ||
        !url.startsWith(target.origin) || !["", "/", "?"].includes(url.charAt(target.origin.length)))
      return fail("invalid_url");
    if (!extension.origins.includes(target.origin)) return fail("origin_denied");
    if (method === "post") {
      if (body === undefined) return invalid();
      try {
        if (new TextEncoder().encode(JSON.stringify(body)).length > 32768) return fail("too_large");
      } catch { return invalid(); }
    }
    // Match the original string, including the exact query. Never inspect a POST body
    // to select a mock response. The real permission and body checks still run first.
    const reply = httpReplies.get(method + " " + url);
    if (reply) {
      observe?.("custom");
      return copy(reply);
    }
    if (method === "post" && target.origin === socialOrigin && target.pathname.startsWith("/v1/") &&
        (!fixtures || (url === socialOrigin + target.pathname && socialFields.has(target.pathname.slice(4))))) {
      if (fixtures?.social) observe?.("custom");
      return ok(social(target.pathname.slice(4), body));
    }
    if (method === "get" && target.origin === "https://api.example.com" && target.pathname === "/news" &&
        (!fixtures || url === target.origin + "/news")) {
      return ok({
        title: t("Harbour weekend", "海港周末", "海港週末"),
        body: t("Meet at the docks. Boats are ready.", "码头集合，赛艇已就位。", "碼頭集合，賽艇已就位。"),
        events: [{ title: t("Boat race", "赛艇", "賽艇"), time: t("Sat 14:00 UTC", "周六 14:00 UTC", "週六 14:00 UTC") },
          { title: t("Lighthouse build", "共建灯塔", "共建燈塔"), time: t("Sun 10:00 UTC", "周日 10:00 UTC", "週日 10:00 UTC") }]
      });
    }
    if (fixtures) observe?.("unmatched");
    return fail("network_error");
  }

  function slice(items, offset, limit) {
    const end = offset + limit;
    return { items: items.slice(offset, end), total: items.length, offset, next: end < items.length ? end : null };
  }
  function validPage({ query, offset, limit }, max) {
    return typeof query === "string" && [...query.trim()].length <= 80 && !/[\p{Cc}\p{Cs}\p{Bidi_Control}\u2028\u2029]/u.test(query.trim()) &&
      Number.isInteger(offset) && offset >= 0 && offset <= 16384 && Number.isInteger(limit) && limit > 0 && limit <= max;
  }
  function validGame(value) {
    return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._+ -]{0,127}$/.test(value) &&
      !value.includes("..") && !/[. ]$/.test(value);
  }
  // Offline fixtures only. Never treat these sample versions as a live manifest.
  const games = [
    ["1.21.4", "release", "2024-12-03"], ["24w44a", "snapshot", "2024-10-30"],
    ["1.21.1", "release", "2024-08-08"], ["24w14potato", "fools", "2024-04-01"],
    ["1.20.1", "release", "2023-06-12"], ["b1.7.3", "history", "2011-07-08"]
  ].map(([id, channel, date]) => ({ id, channel, releasedAt: date + "T12:00:00Z" }));
  const families = { fabric: "Fabric", quilt: "Quilt", forge: "Forge", neoforge: "NeoForge" };
  function loaderRows(mc, family) {
    if (!games.some(item => item.id === mc && item.channel === "release")) return [];
    const list = {
      fabric: ["0.16.11", "0.16.10", "0.16.9-beta.1"],
      quilt: ["0.28.0", "0.27.1-beta.1"],
      forge: { "1.21.4": ["54.0.15"], "1.21.1": ["52.0.32", "52.0.20"], "1.20.1": ["47.3.0"] }[mc],
      neoforge: { "1.21.4": ["21.4.10-beta"], "1.21.1": ["21.1.172", "21.1.150"] }[mc]
    }[family] ?? [];
    return list.map(version => ({ version, stable: !version.includes("-beta") }));
  }
  function versions(req) {
    const mc = req.method === "minecraft";
    const allowed = ["method", "query", "offset", "limit", ...(mc ? ["channel"] : ["loader", "mcVersion", "stable"])];
    if (Object.keys(req).some(key => !allowed.includes(key)) || !validPage(req, 128)) return invalid();
    const { channel, loader, stable, mcVersion, offset, limit } = req;
    const term = req.query.trim().toLowerCase();
    if (mc) {
      if (channel !== undefined && !["release", "snapshot", "history", "fools"].includes(channel)) return invalid();
      const matches = games.filter(item => (!channel || item.channel === channel) && item.id.toLowerCase().includes(term));
      return ok({ ...slice(matches, offset, limit), latest: { release: games[0].id, snapshot: games[1].id }, stale: false });
    }
    if (typeof loader !== "string" || !Object.hasOwn(families, loader) ||
        (stable !== undefined && typeof stable !== "boolean") || !validGame(mcVersion)) return invalid();
    if (!games.some(item => item.id === mcVersion)) return fail("not_found");
    const rows = loaderRows(mcVersion, loader);
    const matches = rows.filter(item => (stable === undefined || item.stable === stable) && item.version.toLowerCase().includes(term));
    return ok({ ...slice(matches, offset, limit), stale: false, unsupported: !rows.length });
  }

  // Small, fictional Modrinth fixtures. Use the same project IDs for search,
  // details and version history so links and filters work across preview pages.
  function catalog(query, source) {
    if (!["modrinth", "curseforge"].includes(source)) return invalid();
    const allowed = {
      search: ["text", "type", "gameVersion", "loader", "gameVersions", "loaders", "categories", "sort", "offset", "limit"],
      project: ["id"], files: ["id", "gameVersion", "loader"], categories: ["type"],
      versions: ["id", "gameVersion", "loader", "query", "offset", "limit"]
    };
    if (typeof query?.kind !== "string" || !Object.hasOwn(allowed, query.kind) ||
        Object.keys(query).some(k => k !== "kind" && !allowed[query.kind].includes(k))) return invalid();
    const { kind, id, text, type = "mod", categories = [], sort = "relevance", limit = 10, offset = 0,
      gameVersion, loader } = query;
    const matches = (s, re) => typeof s === "string" && re.test(s);
    const validLoader = value => matches(value, /^[a-z0-9][a-z0-9_-]{0,31}$/) &&
      (source !== "curseforge" || Object.hasOwn(families, value));
    const group = (single, list, limit, valid) => list === undefined || single === undefined &&
      Array.isArray(list) && list.length > 0 && list.length <= limit && Array.from(list).every(valid);
    if (!["mod", "modpack", "resourcepack", "shader"].includes(type) ||
        (gameVersion !== undefined && !validGame(gameVersion)) ||
        (loader !== undefined && !validLoader(loader)) ||
        !group(gameVersion, query.gameVersions, 12, validGame) || !group(loader, query.loaders, 8, validLoader)) return invalid();
    const versions = query.gameVersions ?? (gameVersion ? [gameVersion] : []);
    const requestedLoaders = query.loaders ?? (loader ? [loader] : []);
    if (kind === "versions" && !validPage(query, 64)) return invalid();
    if (["project", "files", "versions"].includes(kind) &&
        (!matches(id, /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,95}$/) || id.includes(".."))) return invalid();
    if (kind === "search" && (typeof text !== "string" || [...text].length > 96 ||
        /[\p{Cc}\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/u.test(text) ||
        !Number.isInteger(offset) || offset < 0 || offset > 10000 ||
        !Number.isInteger(limit) || limit < 1 || limit > 20 ||
        !["relevance", "downloads", "follows", "newest", "updated"].includes(sort) ||
        !Array.isArray(categories) || categories.length > 8 || new Set(categories).size !== categories.length ||
        !categories.every(v => matches(v, /^[a-z0-9][a-z0-9._+-]{0,47}$/)))) return invalid();
    if (source === "curseforge") {
      if (kind === "search" && offset + limit > 10000 ||
          id !== undefined && (!/^[1-9][0-9]{0,19}$/.test(id) || id.length === 20 && id > "18446744073709551615"))
        return invalid();
      return fail("source_unavailable");
    }

    function project(id, type, title, summary, categories, loaders, downloads, follows, month) {
      const slug = title.toLowerCase().replaceAll(" ", "-");
      const updatedAt = "2026-0" + month + "-15T12:00:00Z";
      const item = { source: "modrinth", id, slug, type, title, icon: id === "mapDemo" ? "art-" + "1".repeat(32) : null,
        summary, categories, downloads, updatedAt,
        author: "Harbour Club", clientSide: "required", serverSide: type === "modpack" ? "required" : "optional" };
      const files = ["1.21.1", "1.20.1"].map((game, index) => ({
        source, id: id + "-" + (2 - index), projectId: id, name: title + " · " + game, version: index ? "1.0.0" : "1.1.0",
        releaseType: "release", loaders, gameVersions: [game], bytes: (month + 2 - index) * 123456,
        downloads: Math.floor(downloads / (index ? 4 : 2)), publishedAt: index ? "2025-07-01T12:00:00Z" : updatedAt
      }));
      if (id === "trailsDemo") files.push({ ...files[1], id: "trailsDemo-0", name: "Lantern Trails · 1.21.1 · 1.0.0",
        gameVersions: ["1.21.1"], bytes: 60112 });
      return { item, follows, files: files.filter(f => (!requestedLoaders.length || requestedLoaders.some(v => f.loaders.includes(v))) &&
        (!versions.length || versions.some(v => f.gameVersions.includes(v)))) };
    }
    const all = [
      project("mapDemo", "mod", "Harbour Map", t("Mark docks and trails.", "标记码头和小径。", "標記碼頭和小徑。"),
        ["utility", "adventure"], ["fabric"], 24318, 940, 3),
      project("gardenDemo", "mod", "Garden Tools", t("Plant rows of crops.", "成排种植作物。", "成排種植作物。"),
        ["utility", "equipment"], ["fabric", "forge"], 78331, 810, 5),
      project("trailsDemo", "mod", "Lantern Trails", t("Light your route.", "照亮小路。", "照亮小路。"),
        ["decoration", "adventure"], ["fabric"], 8294, 380, 6),
      project("islandDemo", "modpack", "Quiet Islands", t("An island survival pack.", "海岛生存整合包。", "海島生存整合包。"),
        ["adventure"], ["fabric"], 3282, 430, 4),
      project("paintDemo", "resourcepack", "Painted Signs", t("Hand-painted signs.", "手绘告示牌。", "手繪告示牌。"),
        ["16x"], ["minecraft"], 5211, 410, 2),
      project("skyDemo", "shader", "Clouds", t("Soft afternoon light.", "柔和的午后光线。", "柔和的午後光線。"),
        ["realistic"], ["iris"], 4170, 210, 1)
    ];
    if (kind === "project" || kind === "files" || kind === "versions") {
      const match = all.find(p => p.item.id === id || p.item.slug === id.toLowerCase());
      if (!match) return fail("not_found");
      if (kind === "project") return ok(match.item);
      if (kind === "files") return match.files.length > 32 ? fail("too_large") : ok(match.files);
      const term = query.query.trim().toLowerCase();
      const matches = match.files.filter(item => [item.version, item.name].some(value => value.toLowerCase().includes(term)));
      return ok(slice(matches, offset, limit));
    }
    const pool = all.filter(p => p.item.type === type);
    if (kind === "categories") return ok([...new Set(pool.flatMap(p => p.item.categories))].sort());
    const term = text.trim().toLowerCase();
    const hits = pool.filter(({ item, files }) => files.length && (!categories.length || categories.some(c => item.categories.includes(c))) &&
      [item.id, item.title, item.slug, item.summary, item.author].some(v => v.toLowerCase().includes(term)));
    if (sort === "downloads" || (!term && sort === "relevance")) hits.sort((a, b) => b.item.downloads - a.item.downloads);
    if (sort === "follows") hits.sort((a, b) => b.follows - a.follows);
    if (sort === "newest" || sort === "updated") hits.sort((a, b) => b.item.updatedAt.localeCompare(a.item.updatedAt));
    return ok({ items: hits.slice(offset, offset + limit).map(p => p.item), total: hits.length, offset, limit });
  }

  function resolveFile(source, projectId, fileId) {
    const project = catalog({ kind: "project", id: projectId }, source);
    if (!project.ok) return project;
    const files = catalog({ kind: "files", id: project.value.id }, source);
    if (!files.ok) return files;
    const file = files.value.find(item => item.id === fileId);
    return file ? ok({ project: project.value, file }) : fail("not_found");
  }

  function projectRef({ source, id, type }) {
    const item = catalog({ kind: "project", id }, source);
    return item.ok && item.value.type === type ? { source, id: item.value.id, type } : null;
  }
  function modBindings(instanceId) {
    const byId = new Map();
    for (const file of modFolder(instanceId)) {
      if (!file.projectId) continue;
      const old = byId.get(file.projectId);
      if (!old || (old.enabled !== file.enabled ? file.enabled : file.name < old.name)) byId.set(file.projectId, file);
    }
    return byId;
  }
  // One local pass per batch. Only an existing host binding counts here.
  // A provider being unavailable online does not invalidate local receipts.
  function installed({ projects, instanceId, ...rest }) {
    if (!has("catalog.read") || !canReadLocal()) return fail("permission_denied");
    if (Object.keys(rest).length !== 1 || !Array.isArray(projects) || !projects.length || projects.length > 64 ||
        !Array.from(projects).every(ref => typeof ref?.id === "string" && Object.keys(ref).length === 2 &&
          (ref.source === "modrinth" ? /^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/.test(ref.id) && !ref.id.includes("..") :
            ref.source === "curseforge" && /^[1-9][0-9]{0,19}$/.test(ref.id) &&
            (ref.id.length < 20 || ref.id <= "18446744073709551615")))) return invalid();
    if (!instances().some(row => row.id === instanceId)) return fail("no_instance");
    const byId = modBindings(instanceId);
    return ok(projects.map(ref => {
      const file = ref.source === "modrinth" && byId.get(ref.id);
      return file ? { filename: file.name, enabled: file.enabled, fileId: file.fileId ?? null } : null;
    }));
  }
  const hasWiki = id => id === "mapDemo";
  function projectInfo({ method, source, id, fileId, contentType, instanceId, ...rest }) {
    if (!has("catalog.read") || (method === "fileStatus" && (!has("content.read") || !has("instances.read"))))
      return fail("permission_denied");
    if (Object.keys(rest).length || (method === "detail") !== (fileId === undefined) ||
        (method !== "fileStatus" && (contentType !== undefined || instanceId !== undefined))) return invalid();
    if (method === "detail") {
      const result = catalog({ kind: "project", id }, source);
      if (!result.ok) return result;
      const item = result.value;
      const parts = [item.title, item.summary, t(
        "Sample project details for the offline preview.", "本地预览的模拟项目详情。", "本機預覽的模擬專案詳情。")];
      let body = "";
      const blocks = parts.map((text, i) => {
        if (i) body += "\n\n";
        const start = body.length;
        body += text;
        return { ...(i ? { kind: "paragraph" } : { kind: "heading", level: 1 }), start, end: body.length };
      });
      return ok({ ...item, body, blocks,
        license: "MIT", gallery: item.icon ? [{ title: item.title, description: item.summary, art: "art-" + "2".repeat(32) }] : [],
        hasWiki: hasWiki(item.id) });
    }
    const result = resolveFile(source, id, fileId);
    if (!result.ok) return result;
    const { project, file } = result.value;
    if (method === "file") {
      const dependencies = project.id === "mapDemo" ? [{ source, projectId: "gardenDemo", fileId: null,
        kind: "optional", title: "Garden Tools", icon: null }] : [];
      return ok({ ...file, filename: filenameFor(project.type, file), dependencies });
    }
    if (method === "changelog")
      return ok(file.name + " · " + file.version + "\n\n" + t("Preview release notes.", "模拟更新说明。", "模擬更新說明。"));
    if (!["mod", "resourcepack", "shader"].includes(contentType) || project.type !== contentType) return invalid();
    const target = instances().find(item => item.id === instanceId);
    if (!target) return fail("no_instance");
    const exact = installedFile(target.id, contentType, file.id);
    const match = exact ?? (contentType === "mod" ? modBindings(target.id).get(project.id) ??
      modFolder(target.id).find(row => fileBase(row.name) === fileBase(filenameFor(contentType, file))) : null);
    return ok({ compatible: compatible(target, contentType, file), installed: !!match, filename: match?.name ?? null,
      installedFileId: match?.projectId === project.id ? match.fileId ?? null : null, exact: !!exact,
      enabled: match ? match.enabled ?? true : null, busy: target.running || busy(target.id) });
  }

  // One guest and a handful of fictional players. This is a UI fixture, not
  // authentication. For two real clients use the separate social-service example.
  const peers = [
    { id: "pip", name: "Pip", online: true }, { id: "fern", name: "Fern", online: true },
    { id: "reed", name: "Reed", online: false }, { id: "mica", name: "Mica", online: true },
    { id: "cove", name: "Cove", online: false }
  ];
  const relations = ["request", "accept", "decline", "remove", "block", "unblock"];
  const socialFields = new Map([
    ["connect", ["name"]], ["leave", ["session"]], ["snapshot", ["session", "channel"]],
    ["send", ["session", "channel", "text"]], ["invite", ["session", "id", "server"]],
    ...relations.map(method => [method, ["session", "id"]])
  ]);
  const done = (data = null) => ({ ok: true, data });
  function social(method, body) {
    const fields = socialFields.get(method);
    if (!fields || !body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length !== fields.length ||
        !fields.every(key => typeof body[key] === "string")) return fail("invalid_request");
    if (guest && Date.now() - guest.seen >= 30 * 60000) guest = undefined;
    if (method === "connect") {
      const name = body.name.normalize("NFKC").trim().replace(/ +/g, " ");
      if (!/^[\p{L}\p{N}][\p{L}\p{N} _-]{0,19}$/u.test(name)) return fail("invalid_name");
      if (peers.some(p => p.name.toLowerCase() === name.toLowerCase())) return fail("name_taken");
      guest = lounge(name, ++visit);
      return done(guest.session);
    }
    if (!guest || body.session !== guest.session) return fail("session_expired");
    if (method === "leave") { guest = undefined; return done(); }
    guest.seen = Date.now();
    return guest.dispatch(method, body);
  }

  function lounge(name, number) {
    const me = { id: "guest" + number, name, online: true };
    const rooms = ["lobby", "survival"];
    const groups = new Map([["pip", "friends"], ["fern", "incoming"], ["reed", "incoming"]]);
    const unread = new Set(["pip"]);
    const now = Date.now();
    let sequence = 0;
    const threads = new Map([
      ["lobby", [{ id: "hello", from: peers[1], at: now - 120000,
        text: t("Who's joining the boat race?", "有谁参加赛艇？", "有誰參加賽艇？") }]],
      ["survival", [{ id: "dock", from: peers[0], at: now - 60000,
        text: t("Meet at the docks!", "码头集合！", "碼頭集合！") }]],
      ["dm:pip", [{ id: "welcome", from: peers[0], at: now, text: "", server: lobbyServer }]]
    ]);
    const list = group => peers.filter(p => groups.get(p.id) === group);

    function relation(method, id) {
      if (!peers.some(p => p.id === id)) return fail("unavailable");
      const group = groups.get(id);
      if (method === "unblock") {
        if (group === "blocked") groups.delete(id);
      } else if (method === "block" || (method === "remove" && group !== "blocked")) {
        threads.delete("dm:" + id);
        unread.delete(id);
        if (method === "block") groups.set(id, "blocked");
        else groups.delete(id);
      } else if (group === "blocked") return fail("unavailable");
      else if (method === "request") {
        if (group === "friends" || group === "incoming") return fail("invalid_request");
        groups.set(id, "outgoing");
      } else if (group !== "incoming") return fail("invalid_request");
      else if (method === "accept") groups.set(id, "friends");
      else groups.delete(id);
      return done();
    }

    function dispatch(method, body) {
      if (relations.includes(method)) return relation(method, body.id);
      const channel = method === "invite" ? "dm:" + body.id : body.channel;
      if (typeof channel !== "string") return fail("invalid_request");
      if (channel.startsWith("dm:")) {
        if (groups.get(channel.slice(3)) !== "friends") return fail("not_friends");
      } else if (!rooms.includes(channel)) return fail("invalid_channel");
      const messages = threads.get(channel) ?? [];
      const visible = p => groups.get(p.id) !== "blocked";
      if (method === "snapshot") {
        if (channel.startsWith("dm:")) unread.delete(channel.slice(3));
        return done({ me, channel, rooms, messages: messages.filter(m => visible(m.from)), people: peers.filter(visible),
          friends: list("friends").map(p => ({ ...p, unread: Number(unread.has(p.id)) })),
          incoming: list("incoming"), outgoing: list("outgoing"), blocked: list("blocked").map(p => ({ ...p, online: false })) });
      }
      const message = { id: "m" + ++sequence, from: me, at: Date.now(), text: "" };
      if (method === "invite") {
        if (body.server !== lobbyServer) return fail("invalid_server");
        message.server = lobbyServer;
      } else {
        const text = typeof body.text === "string" ? body.text.trim() : "";
        const plain = text.replace(/[\u200c\u200d]/g, "");
        if (!plain.trim() || [...text].length > 240 || /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(plain))
          return fail("invalid_message");
        message.text = text;
      }
      threads.set(channel, [...messages, message].slice(-24));
      return done();
    }

    return { session: "offline-guest-" + number, seen: now, dispatch,
      refresh() {
        // Online fixtures accept on the next refresh. Away players stay pending.
        for (const p of list("outgoing")) if (p.online) groups.set(p.id, "friends");
      }
    };
  }

  return { input, request, apply, preflight, launchButton, nativeLayout, selectNative,
    pendingInstalls, finishInstall, pendingStarts, finishStart,
    pendingPacks: () => packs?.pending() ?? [], finishPack: (id, complete) => packs?.finish(id, complete) ?? invalid(),
    pendingSystems, finishSystem, watch, notify, takeChanges, lastResult: () => copy(decision), icons, iconKey };
}

createSimulator.hasTab = pkg => {
  const { contributes = {} } = pkg.manifest ?? pkg;
  return !!pkg.main && (contributes.tab ?? !(contributes.entries || contributes.pages || contributes.bindings || contributes.layout));
};
// The scan cap applies before matching and ordering. A filtered result never
// pretends to be the whole directory when the scan itself was incomplete.
createSimulator.contentPage = (entries, page) => {
  const invalid = () => ({ ok: false, error: "invalid_argument" });
  const truncated = entries.length > 16384;
  if (page === undefined && (truncated || entries.length > 1024)) return { ok: false, error: "too_large" };
  if (page !== undefined && (!page || typeof page !== "object" || Array.isArray(page) ||
      Object.keys(page).some(key => !["offset", "limit", "query", "enabled"].includes(key)))) return invalid();
  const { offset = 0, limit = 64, query = "", enabled } = page ?? {};
  if (!Number.isInteger(offset) || offset < 0 || offset > 16384 || !Number.isInteger(limit) || limit < 1 || limit > 256 ||
      typeof query !== "string" || [...query.trim()].length > 80 || /[\p{Cc}\p{Cs}\p{Bidi_Control}\u2028\u2029]/u.test(query.trim()) ||
      (enabled !== undefined && typeof enabled !== "boolean")) return invalid();
  const term = query.trim().toLowerCase();
  // The host sorts UTF-8 filenames by scalar value. JS string comparison uses
  // UTF-16 code units and would move supplementary characters before U+E000.
  function compare(a, b) {
    for (let i = 0; i < a.length && i < b.length;) {
      const cp = a.codePointAt(i), diff = cp - b.codePointAt(i);
      if (diff) return diff;
      i += cp > 0xffff ? 2 : 1;
    }
    return a.length - b.length;
  }
  const matches = entries.slice(0, 16384).filter(item => enabled === undefined || item.enabled === enabled)
    .map(item => ({ item, lower: item.name.toLowerCase() })).filter(({ lower }) => lower.includes(term));
  matches.sort((a, b) => compare(a.lower, b.lower) || compare(a.item.name, b.item.name));
  const total = matches.length;
  const items = matches.slice(offset, page === undefined ? total : offset + limit).map(({ item }) => ({ ...item }));
  const next = offset + items.length < total ? offset + items.length : null;
  return { ok: true, value: page === undefined ? items : { items, total, offset, next, truncated } };
};

// Slint main.slint uses 900 × 560 by default and 820 × 480 at minimum.
// Match session::viewport. Browser zoom must never change logical coordinates.
createSimulator.viewport = (permissions = [], preset = "default", availableWidth, availableHeight, custom = false) => {
  // @contract WINDOW
  const WINDOW = {"min":[820,480],"initial":[900,560],"max":[1400,900],"title":38};
  const w = Math.max(1, Math.floor(availableWidth ?? WINDOW.initial[0]));
  const h = Math.max(1, Math.floor(availableHeight ?? WINDOW.initial[1]));
  let [width, height] = WINDOW.initial;
  if (preset === "small") [width, height] = WINDOW.min;
  if (preset === "desktop") [width, height] = [1080, 680];
  if (preset === "large") [width, height] = WINDOW.max;
  if (preset === "fit" && w > h) {
    width = Math.min(WINDOW.max[0], Math.max(WINDOW.min[0], w));
    height = Math.min(WINDOW.max[1], Math.max(WINDOW.min[1], h));
  }
  const bar = (permissions.includes("ui.scene") && !custom) || permissions.includes("ui.webview2") ? WINDOW.title : 0;
  return { width, height, bar, contentHeight: height - bar, scale: Math.min(1, w / width, h / height) };
};
