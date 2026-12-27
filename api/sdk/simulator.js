// Lumina Extension API v1 · MIT. Offline fixtures for the browser and CLI.
// Keep one simulator per preview. All effects are virtual, including game joins.
function createSimulator(fixtures) {
  "use strict";
  const copy = value => JSON.parse(JSON.stringify(value));
  const ok = value => ({ ok: true, value: copy(value) });
  const fail = error => ({ ok: false, error });
  const invalid = () => fail("invalid_argument");
  const settings = { theme: "system", locale: "system", adaptive: true, rememberSize: true, minimizeToTray: false };
  const server = "play.example.com";
  // Validated local fixtures stay in this closure. Only the reply to a permitted request
  // crosses into the extension's worker. Public example previews supply no fixtures.
  const statusReplies = new Map((fixtures?.status ?? []).map(row => [row.address, row.reply]));
  const httpReplies = new Map((fixtures?.http ?? []).map(row => [row.method.toLowerCase() + " " + row.url, row.reply]));
  const socialOrigin = fixtures?.social?.origin ?? "https://social.example.com";
  const lobbyServer = fixtures?.social?.server ?? server;
  const cancelled = new Set();
  let locale, extension, current = "harbour", guest, visit = 0;
  const has = permission => !!extension?.permissions.includes(permission);
  const t = (en, cn, tw) => locale === "zh-CN" ? cn : locale === "zh-TW" ? tw : en;

  function instances() {
    return [
      { id: "harbour", name: t("Harbour", "海港", "海港"), mcVersion: "1.21.1", loader: "Fabric", running: false },
      { id: "garden", name: t("Tea garden", "茶园", "茶園"), mcVersion: "1.20.1", loader: "Forge", running: true },
      { id: "vanilla", name: t("New world", "新世界", "新世界"), mcVersion: "1.21.4", loader: "", running: false }
    ];
  }

  function tasks() {
    return [
      { id: "packs", title: t("Harbour textures", "海港材质", "海港材質"), status: "running", percent: 62, speed: "4.8 MiB/s", size: "120 MiB" },
      { id: "index", title: t("Checking files", "校验文件", "驗證檔案"), status: "running", percent: null, speed: "", size: "" },
      { id: "assets", title: t("Game assets", "游戏资源", "遊戲資源"), status: "completed", percent: 100, speed: "", size: "36 MiB" },
      { id: "clouds", title: t("Cloud shaders", "云海光影", "雲海光影"), status: "failed", percent: 13, speed: "", size: "8 MiB" }
    ].filter(task => !cancelled.has(task.id));
  }

  function input(pkg, options = {}) {
    const { id, version, name, permissions = [], origins = [], servers = [] } = pkg.manifest ?? pkg;
    const { state = {}, form = {}, storage = {}, event = { type: "open" },
      width = 900, height = 560, reducedMotion = false } = options;
    locale = options.locale ?? (settings.locale === "zh-CN" ? "zh-CN" : "en");
    const theme = options.theme ?? (settings.theme === "system" ? "light" : settings.theme);
    if (extension?.id !== id || extension?.version !== version ||
        !permissions.includes("network") || !origins.includes(socialOrigin)) guest = undefined;
    extension = copy({ id, version, permissions, origins, servers,
      name: typeof name === "string" ? name : name?.[locale] ?? name?.en ?? name?.["zh-CN"] ?? name?.["zh-TW"] ?? id });
    if (guest && ["refresh", "tick"].includes(event.type)) guest.refresh();
    const assets = Object.fromEntries(Object.keys(pkg.assets ?? {}).sort().map(name => {
      const bytes = Uint8Array.from(atob(pkg.assets[name].slice(0,32)), c => c.charCodeAt(0));
      const header = new DataView(bytes.buffer);
      return [name, { width: header.getUint32(16), height: header.getUint32(20) }];
    }));
    return copy({
      assets,
      app: { api: 1, version: "preview", preview: true }, locale, theme, extension,
      window: { width, height, scale: 1 }, reducedMotion,
      instances: has("instances.read") ? instances() : [], current: has("instances.read") ? current : "",
      tasks: has("tasks.read") ? tasks() : [], settings: has("settings.read") ? settings : {},
      materials: has("blueprints.read") ? [
        { id: "minecraft:oak_planks", name: t("Oak planks", "橡木木板", "橡木材"), count: 132 },
        { id: "minecraft:stone_bricks", name: t("Stone bricks", "石砖", "石磚"), count: 64 },
        { id: "minecraft:lantern", name: t("Lantern", "灯笼", "燈籠"), count: 8 }
      ] : [],
      state, form, event, storage: has("storage") ? storage : {}
    });
  }

  // Called by the preview after a successful run. Never execute an OS action.
  function apply(effect) {
    if (!effect) return;
    const { type, id, key, value } = effect;
    if (type === "select" && has("instances.select") && instances().some(i => i.id === id)) current = id;
    if (type === "cancel" && has("tasks.cancel") && tasks().some(i => i.id === id && i.status === "running"))
      cancelled.add(id);
    if (type === "setting" && has("settings.write")) {
      if (key === "theme" && ["light", "dark", "oled", "system"].includes(value)) settings.theme = value;
      if (key === "locale" && ["zh-CN", "en-US", "system"].includes(value)) settings.locale = value;
      if (["adaptive", "rememberSize", "minimizeToTray"].includes(key) && typeof value === "boolean")
        settings[key] = value;
    }
  }

  function content(kind) {
    const file = (name, bytes = null) => ({ name, enabled: !name.endsWith(".disabled"), bytes });
    if (!["mods", "resourcepacks", "shaderpacks", "worlds"].includes(kind)) return invalid();
    if (current === "vanilla") return ok([]);
    if (current === "garden") return ok({
      mods: [file("Garden-Tools.jar", 533810)], resourcepacks: [file("Bamboo")],
      shaderpacks: [], worlds: [file("Tea garden")]
    }[kind]);
    return ok({
      mods: [file("Atlas.jar", 405102), file("Boats.jar", 65366), file("Fabric-API.jar", 2537511),
        file("Garden-Tools.jar", 684130), file("Harbour-Map.jar", 1901432), file("Island.jar", 921367),
        file("Lantern-Trails.jar.disabled", 60112), file("Winds.jar", 8040)],
      resourcepacks: [file("Harbour.zip", 1048576), file("Painted signs")],
      shaderpacks: [file("Clouds"), file("Night.zip.disabled", 433815)],
      worlds: [file("Harbour"), file("Tea garden")]
    }[kind]);
  }

  // The optional observer receives only a fixed tag, never a URL, body or response.
  function request(req, observe) {
    switch (req?.method) {
      case "content": return has("content.read") ? content(req.kind) : fail("permission_denied");
      case "catalog": return has("catalog.read") ? catalog(req.query) : fail("permission_denied");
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

  // Small, fictional Modrinth fixtures. Use the same project IDs for search,
  // details and version history so links and filters work across preview pages.
  function catalog(query) {
    const allowed = {
      search: ["text", "type", "gameVersion", "loader", "categories", "sort", "offset", "limit"],
      project: ["id"], files: ["id", "gameVersion", "loader"], categories: ["type"]
    };
    if (typeof query?.kind !== "string" || !Object.hasOwn(allowed, query.kind) ||
        Object.keys(query).some(k => k !== "kind" && !allowed[query.kind].includes(k))) return invalid();
    const { kind, id, text, type = "mod", categories = [], sort = "relevance", limit = 10, offset = 0,
      gameVersion, loader } = query;
    const matches = (s, re) => typeof s === "string" && re.test(s);
    if (!["mod", "modpack", "resourcepack", "shader"].includes(type) ||
        (gameVersion !== undefined && !matches(gameVersion, /^[a-zA-Z0-9][a-zA-Z0-9._+-]{0,63}$/)) ||
        (loader !== undefined && !matches(loader, /^[a-z0-9][a-z0-9_-]{0,31}$/))) return invalid();
    if (["project", "files"].includes(kind) &&
        (!matches(id, /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,95}$/) || id.includes(".."))) return invalid();
    if (kind === "search" && (typeof text !== "string" || [...text].length > 96 ||
        /[\p{Cc}\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/u.test(text) ||
        !Number.isInteger(offset) || offset < 0 || offset > 10000 ||
        !Number.isInteger(limit) || limit < 1 || limit > 20 ||
        !["relevance", "downloads", "follows", "newest", "updated"].includes(sort) ||
        !Array.isArray(categories) || categories.length > 8 || new Set(categories).size !== categories.length ||
        !categories.every(v => matches(v, /^[a-z0-9][a-z0-9._+-]{0,47}$/)))) return invalid();

    function project(id, type, title, summary, categories, loaders, downloads, follows, month) {
      const slug = title.toLowerCase().replaceAll(" ", "-");
      const updatedAt = "2026-0" + month + "-15T12:00:00Z";
      const item = { source: "modrinth", id, slug, type, title, summary, categories, downloads, updatedAt,
        author: "Harbour Club", clientSide: "required", serverSide: type === "modpack" ? "required" : "optional" };
      const files = ["1.21.1", "1.20.1"].map((game, index) => ({
        id: id + "-" + (2 - index), projectId: id, name: title + " · " + game, version: index ? "1.0.0" : "1.1.0",
        releaseType: "release", loaders, gameVersions: [game], bytes: (month + 2 - index) * 123456,
        downloads: Math.floor(downloads / (index ? 4 : 2)), publishedAt: index ? "2025-07-01T12:00:00Z" : updatedAt
      }));
      return { item, follows, files: files.filter(f => (!loader || f.loaders.includes(loader)) &&
        (!gameVersion || f.gameVersions.includes(gameVersion))) };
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
    if (kind === "project" || kind === "files") {
      const match = all.find(p => p.item.id === id || p.item.slug === id.toLowerCase());
      return match ? ok(kind === "project" ? match.item : match.files) : fail("not_found");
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

  return { input, request, apply };
}
