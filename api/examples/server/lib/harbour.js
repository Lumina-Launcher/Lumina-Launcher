// Slint draws the controls above a single bundled picture. No frame loop is needed.
function harbourView(ctx, t, { status, news, address, setupServer, setupNews, simulation }) {
  const { state } = ctx;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, Math.round(v)));
  const width = clamp(ctx.window.width, 320, 1920);
  const compact = width < 700;
  const height = clamp(ctx.window.height, compact ? 515 : 420, 1200);
  const pad = clamp(width * .054, 20, 96);
  const hero = clamp(height * (compact ? .59 : .625), compact ? 266 : 238, height - (compact ? 199 : 175));
  const title = t("Server lobby", "服务器大厅", "伺服器大廳");
  const dark = ctx.theme !== "light";
  const background = dark ? "#10212A" : "#F8FAF9";
  const ink = dark ? "#F3FAF8" : "#102C37", muted = dark ? "#ADC1C4" : "#526A72";
  const rule = dark ? "#344952" : "#D5E2E3", teal = dark ? "#82E3D0" : "#006E68";
  const mint = "#9DFFE4", white = "#FFFFFF", clear = "#00000000";
  const layers = [];
  const add = (...items) => layers.push(...items);
  /** @param {"left"|"center"|"right"} [align] */
  const label = (s, x, y, w, h, size, color, weight = 400, align = "left") =>
    scene.text(s, x, y, w, h, { size, color, weight, align });
  const gentle = scene.sample(210, f => ({ dy: 5 * (1 - f), opacity: f }), { steps: 4, easing: "out" });
  const play = Number.isInteger(state.article) && news ? "bulletin" : state.schedule ? "calendar" : "shore";
  const finish = () => ui.scene(layers, { title, width, height, background, play });
  const full = width - 2 * pad;

  // Long posts get a separate reader. A refresh may shrink the page count.
  if (play === "bulletin") {
    const size = compact ? 15 : 17;
    const col = Math.min(full, 760), x = (width - col) / 2;
    const entries = state.agenda && news.events.length ? news.events.map(e => [e.title, e.time]) : [[news.title, news.body]];
    const rows = entries.flatMap(([title, body]) => [
      ...harbourWrap(title, col, 24).map(s => ({ s, heading: true })),
      ...harbourWrap(body, col, size).map(s => ({ s })), { s: "" }
    ]);
    rows.pop();
    const per = Math.max(1, Math.floor((height - 152) / 32));
    const count = Math.ceil(rows.length / per);
    const page = state.article = clamp(state.article, 0, count - 1);
    add(scene.button("back", t("Back to lobby", "返回大厅", "返回大廳"), x, 24, 144, 36,
      { fill: teal, color: background, size: 14, radius: 9 }),
      scene.box(x, 75, col, 1, { fill: rule }));
    rows.slice(page * per, (page + 1) * per).forEach((row, i) => {
      if (row.s) add(label(row.s, x, 84 + i * 32, col, 32, row.heading ? 24 : size, ink, row.heading ? 700 : 400));
    });
    if (count > 1) {
      const nav = { fill: clear, color: teal, stroke: rule, border: 1, size: 14 };
      add(scene.button("newer", t("Previous", "上一页", "上一頁"), x, height - 54, 100, 34, { ...nav, enabled: page > 0 }),
        label((page + 1) + " / " + count, x + 100, height - 54, col - 200, 34, 14, muted, 500, "center"),
        scene.button("older", t("Next", "下一页", "下一頁"), x + col - 100, height - 54, 100, 34,
          { ...nav, enabled: page + 1 < count }));
    }
    return finish();
  }

  // Keep the lighthouse on the right on narrow displays, even under a long server name.
  add(scene.box(0, 0, width, hero, { fill: "#103344" }));
  if (ctx.assets.has("island")) {
    const w = Math.max(width, Math.min(1920, Math.round(hero * 2.37)));
    add(scene.image("island", Math.round((width - w) * (compact ? .71 : .62)), 0, w, hero, {
      fit: "fill", alt: t("Sailboats under a striped lighthouse", "红白灯塔下的帆船", "紅白燈塔下的帆船")
    }));
  }
  if (compact || width / hero < 1.92) add(scene.box(0, 0, width, hero, { fill: "#04223366" }));
  const top = clamp(hero * .084, 16, 46);
  const heroWidth = compact ? full : Math.min(full, Math.max(347, width * .47));
  const dot = status ? mint : "#FFCC83";
  const availability = status ? t("Online", "在线", "在線") : setupServer
    ? t("Set up", "待配置", "待設定") : t("Unknown", "状态未知", "狀態未知");
  const mode = simulation ? t("Offline demo", "离线演示", "離線示範") : "Java Edition";
  const caption = mode + (simulation ? "" : "   ·   " + availability) +
    (status?.version ? "   /   " + (simulation ? "Java " : "") + harbourLine(status.version) : "");
  add(scene.circle(pad + 6, top + 14, 6, { fill: dot + "3D" }),
    scene.circle(pad + 6, top + 14, 3.5, { fill: dot }),
    label(harbourLine(caption), pad + 22, top, heroWidth - 54, 28, 14, white, 600));

  const glass = { fill: "#113442AC", stroke: "#F4FFFF77", border: 1, radius: 13, size: 14, color: white };
  const refresh = width - pad - 38;
  add(scene.button("refresh", t("Refresh", "刷新", "重新整理"), refresh, top - 5, 38, 38,
    { ...glass, color: clear, radius: 19 }),
    scene.path([["M", 18, 7], ["C", 14, 0, 2, 1, 2, 10],
      ["C", 2, 19, 15, 21, 18, 12], ["M", 18, 1], ["L", 18, 7], ["L", 12, 7]],
      refresh + 9, top + 4, 20, 21, { stroke: white, border: 1.7 }));

  const motd = harbourLine(status?.motd || address);
  const [name, ...rest] = motd.split(/\s+·\s+/);
  const titleSize = clamp(hero * (compact ? .137 : .17), 38, compact ? 54 : 67);
  const textY = clamp(hero * .223, top + 33, hero - 172);
  const note = !compact && rest.length ? rest.join(" · ") + "    /    " : "";
  const subtitle = name === address ? "" : harbourLength(note + address) * 17 > heroWidth ? address : note + address;
  const sized = Math.max(24, Math.min(titleSize, Math.floor(heroWidth / Math.max(1, harbourLength(name)))));
  add(scene.animate(label(harbourLine(name), pad - 2, textY, heroWidth, titleSize + 10, sized, white, 700), gentle));
  const infoY = textY + titleSize + 11;
  if (status && subtitle) {
    add(label(harbourLine(subtitle), pad + 1, infoY, heroWidth, 24, compact ? 15 : 17, "#EBFFFF", 500));
  }

  const buttonH = clamp(hero * .147, 38, 54), bottom = hero - top - buttonH;
  const metricY = bottom - clamp(hero * .168, 47, 74);
  if (status) {
    const { online, max } = status.players;
    const count = online == null ? t("Hidden", "未公开", "未公開") : online + (max == null ? "" : " / " + max);
    const players = t("Players", "在线", "在線");
    const countW = clamp(harbourLength(count) * 17 + 5, 53, 136);
    const cap = countW + (ctx.locale === "en" ? 57 : 42);
    add(label(count, pad, metricY, countW, 24, 17, white, 650),
      label(players, pad + countW, metricY + 1, 56, 22, 13, "#D3ECEC"));
    if (online != null && max > 0) {
      add(scene.progress(Math.min(1, online / max), pad, metricY + 29, cap, 3,
        { track: "#FFFFFF48", color: online >= max ? "#FFD884" : mint }));
    }
    const signal = pad + cap + (compact ? 18 : 32);
    for (let i = 0; i < 4; ++i) {
      const h = 5 + i * 4;
      add(scene.box(signal + i * 5, metricY + 21 - h, 3, h,
        { fill: i === 0 || status.latencyMs < [0, 350, 180, 80][i] ? mint : "#FFFFFF48", radius: 1 }));
    }
    add(label(status.latencyMs + " ms", signal + 28, metricY, 102, 24, 16, white, 600));
  } else {
    const why = setupServer ? t("Set servers[0] in lumina.json to your Java host and port.",
      "在 lumina.json 的 servers[0] 填入游戏服务器地址。", "在 lumina.json 的 servers[0] 填入遊戲伺服器位址。") :
      state.statusError === "address_denied"
        ? t("Use a public address for the status check.", "请使用公网地址查询状态。", "請使用公網位址查詢狀態。")
        : t("No status reply. Check the host and port, then refresh.",
          "未收到状态响应。请核对地址和端口后刷新。", "未收到狀態回應。請核對位址和連接埠後重新整理。");
    harbourWrap(why, heroWidth, 14).slice(0, 2).forEach((s, i) => add(label(s, pad, metricY - 2 + i * 20,
      heroWidth, 20, 14, "#FFE5B3", 500)));
  }

  const joinW = clamp(width * .178, 126, 186);
  const copyW = Math.min(174, full - joinW - 11);
  const style = { ...glass, enabled: !setupServer, radius: 12 };
  if (setupServer) add(scene.box(pad, bottom, joinW, buttonH, { fill: "#B6FFE874", radius: 12 }),
    scene.box(pad + joinW + 11, bottom, copyW, buttonH, { fill: "#0B2639B0", radius: 12 }));
  add(scene.button("join", t("Join server", "加入服务器", "加入伺服器"), pad, bottom, joinW, buttonH,
    { ...style, fill: mint, color: "#093737", stroke: "#E6FFF9", size: 16, weight: 700 }),
    scene.button("copy", t("Copy address", "复制地址", "複製位址"), pad + joinW + 11, bottom, copyW, buttonH, style));
  const events = news?.events ?? [];
  const showSetup = setupNews && setupServer;
  const foot = showSetup ? 35 : 0;
  const inner = height - hero - foot;
  const gap = clamp(inner * .137, 12, 54);
  const y = hero + gap;
  const left = compact || !events.length ? full : Math.round(full * .50);
  const offset = compact ? 0 : Math.round(full * .56);
  const section = (name, x, w) => [
    scene.box(x, y + 4, 3, 15, { fill: teal, radius: 1.5 }),
    label(name, x + 12, y, w - 12, 22, 14, teal, 650)
  ];
  if (!compact && events.length) add(scene.box(pad + offset - Math.round(full * .034), y, 1,
    inner - gap * 2, { fill: rule }));
  if (compact && events.length) add(scene.button("schedule", state.schedule ?
    t("Bulletin", "返回公告", "返回公告") : t("Events", "活动日程", "活動日程"),
    width - pad - 110, y - 5, 110, 32, { fill: clear, color: teal, stroke: rule, border: 1, size: 14 }));
  if (!compact || !events.length || !state.schedule) {
    add(section(t("Server news", "服务器公告", "伺服器公告"), pad, left));
    if (news) {
      const headlineSize = clamp(inner * .145, 22, 33);
      const headlineY = y + clamp(inner * .19, 31, 53);
      const banner = label(news.title, pad, headlineY, left, headlineSize + 9, headlineSize, ink, 700);
      const textY = headlineY + headlineSize + 15;
      const lines = harbourWrap(news.body, left, 15);
      const rows = Math.max(1, Math.floor((height - foot - textY - gap / 2) / 23));
      const overflow = lines.length > rows || harbourLength(news.title) * headlineSize > left;
      const available = overflow ? Math.max(0, rows - 2) : rows;
      add(scene.animate(banner, gentle));
      lines.slice(0, available).forEach((s, i) => add(label(s, pad, textY + i * 23, left, 23, 15, muted)));
      if (overflow) add(scene.button("read", t("Read more", "阅读全文", "閱讀全文"), pad,
        Math.min(height - foot - 37, textY + available * 23 + 4), 110, 31,
        { color: teal, fill: clear, stroke: rule, border: 1, size: 14, radius: 8 }));
    } else {
      const warning = setupNews
        ? t("Set origins[0] in lumina.json to your HTTPS site and serve JSON at /news.",
          "把 lumina.json 的 origins[0] 换成你的 HTTPS 来源，让 /news 返回 JSON。",
          "將 lumina.json 的 origins[0] 換成你的 HTTPS 來源，讓 /news 回傳 JSON。")
        : ["invalid_response", "invalid_argument"].includes(state.newsError)
          ? t("Check the JSON at /news. Both title and body need text.",
            "请检查 /news 的 JSON。title 和 body 都需要文本。", "請檢查 /news 的 JSON。title 和 body 都需要文字。")
          : t("News unavailable. Check the HTTPS service at /news and refresh.",
            "暂时无法读取公告。请检查 HTTPS 服务的 /news 后刷新。", "暫時無法讀取公告。請檢查 HTTPS 服務的 /news 後重新整理。");
      harbourWrap(warning, full, 15).forEach((s, i) => add(label(s, pad, y + 40 + i * 23, full, 23, 15, muted)));
    }
  }
  if (events.length && (!compact || state.schedule)) {
    const x = pad + offset, col = full - offset;
    const rowH = clamp((inner - gap * 1.6 - 29) / events.length, 25, 56);
    const dateWidth = clamp(col * .52, 112, 210);
    const overflow = events.some(item => harbourLength(item.title) * 16 > col - dateWidth - 27 ||
      harbourLength(item.time) * 14 > dateWidth);
    const base = y + 29;
    add(section(t("Coming up", "活动日程", "活動日程"), x, col));
    if (overflow) add(scene.button("agenda", t("Details", "详情", "詳情"),
      x + col - (compact ? 183 : 75), y - 5, 70, 32, { fill: clear, color: teal, size: 13 }));
    if (events.length > 1) add(scene.box(x + 5, base + rowH / 2, 1, rowH * (events.length - 1), { fill: rule }));
    events.forEach((item, i) => {
      const cy = base + rowH * (i + .5);
      add(scene.circle(x + 5.5, cy, 5, { fill: i ? background : teal, stroke: teal, border: 1.5 }),
        label(item.title, x + 24, cy - 12, col - dateWidth - 27, 24, rowH > 32 ? 16 : 14, ink, 600),
        label(item.time, x + col - dateWidth, cy - 12, dateWidth, 24, 14, muted, 500, "right"));
    });
  }
  if (showSetup) {
    const setup = t("Connect your service in lumina.json", "接入自己的服务", "連上自己的服務");
    const where = compact ? "lumina.json" : setup + (ctx.locale === "en" ? "" : "   /   lumina.json");
    add(scene.box(pad, height - foot, full, 1, { fill: rule }),
      label(where + "   ·   servers[0]   +   origins[0]", pad, height - foot, full, foot, 12, muted));
  }
  return finish();
}

// Keep all network text within the native single-line and 200-character limits.
function harbourLine(s) {
  return Array.from(s.replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/gu, " "))
    .slice(0, 200).join("");
}

function harbourLength(s) {
  let n = 0;
  for (const c of s) n += /[il.,' ]/.test(c) ? .34 : /[a-z0-9-]/.test(c) ? .6 : /[A-Z]/.test(c) ? .78 : 1.06;
  return n;
}

function harbourWrap(s, width, size) {
  const lines = [];
  let line = "", length = 0;
  for (const word of s.match(/[a-z]+\[\d+\][，。]?|lumina\.json[,.]?|[a-zA-Z0-9._'-]{1,10}[,!?]?|.[，。！？、]?/gu) ?? []) {
    const advance = harbourLength(word) * size;
    if (line && length + advance > width) {
      lines.push(line.trimEnd());
      line = "";
      length = 0;
    }
    if (line || word !== " ") { line += word; length += advance; }
  }
  if (line) lines.push(line);
  return lines;
}
