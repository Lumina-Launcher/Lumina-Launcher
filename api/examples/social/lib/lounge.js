// Shared drawing primitives. All touch targets are native buttons or text inputs.
function loungeCanvas(ctx, t) {
  const clamp = (n, a, b) => Math.min(b, Math.max(a, Math.round(n)));
  const width = clamp(ctx.window.width, 320, 1920);
  const small = width < 700;
  const height = clamp(ctx.window.height, small ? 555 : 440, 1200);
  const dark = ctx.theme === "dark" || ctx.theme === "oled";
  const title = t("Party lounge", "伙伴大厅", "夥伴大廳");
  const demo = t("Offline demo", "离线演示", "離線示範");
  const colors = dark ? {
    paper: "#191B23", panel: "#11131A", ink: "#F7F4F0", hint: "#B1B4C4", edge: "#343746",
    accent: "#FFB37F", hover: "#392D2A", soft: "#262933", danger: "#FFA497"
  } : {
    paper: "#FFFDFA", panel: "#F5F3EF", ink: "#222535", hint: "#626477", edge: "#E5E2DC",
    accent: "#A5441B", hover: "#FDE9D9", soft: "#F2F0ED", danger: "#AA343A"
  };
  const { ink, paper, accent, edge } = colors;
  const layers = [];
  const add = (...items) => layers.push(...items);
  /** @param {"left"|"center"|"right"} [align] */
  const text = (s, x, y, w, h, size = 15, color = ink, weight = 400, align = "left") =>
    add(scene.text(s, x, y, w, h, { size, color, weight, align }));
  const box = (x, y, w, h, fill = edge, radius = 0) => add(scene.box(x, y, w, h, { fill, radius }));
  const styles = {
    primary: { fill: accent, color: paper },
    soft: { fill: colors.hover, color: accent },
    plain: { fill: "#00000000", color: ink },
    line: { fill: "#00000000", color: ink, stroke: edge, border: 1 },
    caution: { fill: "#00000000", color: colors.danger }
  };
  const button = (key, s, x, y, w, h, kind = "plain", size = 14, extra = {}) =>
    add(scene.button(key, s, x, y, w, h, { size, radius: 9, ...styles[kind], ...extra }));
  const field = (key, s, x, y, w, h, value) => add(scene.input(key, s, x, y, w, h, {
    fill: paper, color: ink, stroke: dark ? "#5A5B6B" : "#D4D0C8", size: 15, radius: 9,
    ...(value !== undefined ? { value } : {})
  }));
  function camp(x, y, w, h) {
    box(x, y, w, h, "#212743");
    if (ctx.assets.has("camp")) add(scene.image("camp", x, y, w, h,
      { fit: "cover", alt: t("Lanterns at a lakeside camp", "湖畔营地的灯火", "湖畔營地的燈火") }));
  }
  const finish = (play, heading = title) => ui.scene(layers,
    { title: heading, width, height, play, background: paper });
  return { width, height, small, title, demo, ctx, t, colors, clamp,
    add, box, text, button, field, camp, finish };
}

// Original eight-pixel portraits. Group each colour into one path so a crowd stays within the scene budget.
function portrait(view, person, x, y, size, status = false) {
  let seed = 15;
  for (const ch of person.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const colors = [
    ["#B7C8ED", "#39435F", "#DFAC85", "#FFF5DE", "#20273B"],
    ["#ADDFD6", "#317669", "#F3BF89", "#FFF4DA", "#213535"],
    ["#EBD5C7", "#9D4926", "#F5BB8A", "#FFF6D8", "#502F32"],
    ["#DEC6E2", "#4B334C", "#AF6E56", "#FFEFDA", "#2B1D36"],
    ["#FFD6A4", "#CD782A", "#FFE0AB", "#FFF8E8", "#472F2A"],
    ["#D3D4FE", "#644588", "#DFAE92", "#FFEDDA", "#322944"],
    ["#FFC6AB", "#644230", "#E9B295", "#FFFFFB", "#361F32"]
  ][seed % 7];
  const step = size / 8;
  const block = (x, y, w, h) => [["M", x, y], ["L", x + w, y], ["L", x + w, y + h], ["L", x, y + h], ["Z"]];
  const paint = (tone, path) => {
    const scaled = path.map(([kind, ...p]) => [kind, ...p.map(value => value * step)]);
    view.add(scene.path(scaled, x, y, size, size, { fill: colors[tone] }));
  };
  view.box(x, y, size, size, colors[0], size / 5);
  paint(2, [...block(1, 2, 6, 4), ...block(2, 6, 4, 1)]);
  const bang = 1 + (seed >>> 3) % 5;
  paint(1, [...block(2, .5, 4, 1), ...block(1, 1.5, 6, 1.5), ...block(bang, 3, 2, 1),
    ...block(1, 7, 6, 1), ...block(1, 6, 1, 1), ...block(6, 6, 1, 1)]);
  paint(3, [...block(1, 4, 1, 1), ...block(6, 4, 1, 1), ...block(3, 7, 2, 1)]);
  paint(4, [...block(2, 4, 1, 1), ...block(5, 4, 1, 1)]);
  if (status) view.add(scene.circle(x + size - 2, y + size - 2, 5,
    { fill: person.online ? "#2FAC79" : "#999CA9", stroke: view.colors.paper, border: 1.5 }));
}

function loungeWrap(text, width, size) {
  const rows = [];
  let current = "", advance = 0;
  for (const token of text.match(/[a-z]+\[\d+\][，。]?|lumina\.json[,.]?|[a-zA-Z0-9_'-]{1,11}[,.!?]?|.[，。！？、]?/gu) ?? []) {
    let n = 0;
    for (const ch of token) n += /[ltif.,' ]/.test(ch) ? .4 : /[a-z0-9]/.test(ch) ? .65 : /[A-Z]/.test(ch) ? .78 : 1.07;
    if (current && (advance + n * size > width || (current + token).length > 200)) {
      rows.push(current.trimEnd());
      current = "";
      advance = 0;
    }
    if (current || token !== " ") { current += token; advance += n * size; }
  }
  if (current) rows.push(current);
  return rows;
}

function loungeEntrance(view, { setup, local, service, error }) {
  const { width, height, small, title, t, add, text, button, field, camp, colors, ctx, clamp } = view;
  const { ink, hint, accent, danger } = colors;
  const left = small ? 0 : Math.round(width * .485);
  const banner = small ? clamp(height * .33, 135, height - 407) : height;
  const imageWidth = left || width;
  camp(0, 0, imageWidth, banner);
  const pad = small ? 22 : clamp(left * .086, 28, 72);
  const caption = t("Campfire", "篝火营地", "營火營地");
  const line = t("Tea by the lake. Friends by the fire.", "湖边有灯，篝火旁有老朋友。", "湖邊有燈，營火旁有老朋友。");
  const tone = "#FFE0B7";
  if (small) view.box(0, 0, imageWidth, banner, "#09152E55");
  const rise = scene.sample(250, f => ({ opacity: f, dy: 6 * (1 - f) }), { easing: "out", steps: 5 });
  add(scene.animate(scene.text(caption, pad, banner - (small ? 65 : pad + 94), imageWidth - 2 * pad, small ? 46 : 66,
    { weight: 700, color: "#FFFFFF", size: small ? 29 : clamp(width * .043, 34, 61) }), rise));
  if (!small) text(line, pad, banner - pad - 23, imageWidth - 2 * pad, 26, 15, tone, 500);

  const col = Math.min(width - left - 2 * (small ? 24 : 37), 394);
  const x = left + Math.round((width - left - col) / 2);
  const body = small ? height - banner : height;
  const loose = body >= 558;
  const start = (small ? banner : 0) + Math.max(14, Math.round((body - (loose ? 380 : 348)) / 2));
  const h = loose ? 48 : 42;
  const section = setup ? t("Set up your lounge", "设置伙伴大厅", "設定夥伴大廳") : title;
  const heading = setup && !local ? section : title;
  text(heading, x, start, col, 51, loose ? 34 : 28, ink, 720);
  const badge = setup ? local ? view.demo : t("Configuration needed", "尚未配置", "尚未設定") :
    (ctx.app.preview ? view.demo + "   /   " : "") + service;
  text(badge, x, start + 53, col, 23, 13, accent, 600);
  const para = (s, y, size = 14, color = hint) => {
    const rows = loungeWrap(s, col, size);
    rows.forEach((line, i) => text(line, x, y + i * 21, col, 21, size, color));
    return y + rows.length * 21;
  };
  const top = start + (loose ? 111 : 93);
  if (setup) {
    if (local) {
      const end = para(t("Explore as Summer. Nothing leaves this device.",
        "以「夏川」的身份逛逛营地。消息和邀请仅在本机模拟。", "以「夏川」的身分逛逛營地。訊息和邀請只在本機模擬。"), top);
      button("rehearse", t("Try offline", "离线体验", "離線體驗"), x, Math.max(top + 66, end + 13), col, h, "primary", 16);
    }
    const y = top + (local ? 144 : 5);
    const next = para(t("To go live, edit origins[0] and servers[0] in lumina.json. Repack and install the extension.",
      "接入自己的服务时，替换 lumina.json 内的 origins[0] 和 servers[0]，再重新打包安装。",
      "連上自己的服務時，替換 lumina.json 內的 origins[0] 和 servers[0]，再重新打包安裝。"), y);
    button("manage", t("Extensions", "扩展", "擴充套件"), x, next + 10, col, 35, "line");
  } else {
    text(t("Guest name", "访客昵称", "訪客暱稱"), x, top, col, 21, 15, ink, 600);
    field("guest", t("Nickname", "昵称", "暱稱"), x, top + 29, col, h);
    const y = top + 36 + h;
    const next = para(error || t("Everyone can see your name. Never type a password.",
      "昵称对所有访客可见，请勿输入密码。", "暱稱對所有訪客可見，請勿輸入密碼。"), y, 13, error ? danger : hint);
    const dest = Math.max(next + 13, y + 53);
    button("connect", t("Enter", "进入", "進入"), x, dest, col, h, "primary", 16);
    para(t("Leave to clear your data and release this name. Guests expire after 30 minutes of inactivity.",
      "点「退出」可释放昵称并清空访客数据。连续 30 分钟未活动也会自动清空。",
      "按「退出」可釋放暱稱並清空訪客資料。連續 30 分鐘未活動也會自動清空。"),
      dest + h + (loose ? 27 : 15), 13);
  }
  return view.finish("entrance", section);
}

function loungeDisconnected(view, error, draft) {
  const { width, height, ctx, t, colors, text, button, field } = view;
  const title = t("Connection interrupted", "连接中断", "連線中斷");
  const col = Math.min(width - 44, 450), x = (width - col) / 2;
  let y = (height - 288) / 2;
  text(title, x, y, col, 42, width < 400 ? 22 : 27, colors.ink, 700);
  y += 55;
  for (const s of [error, t("Check recent messages before sending again.",
    "重发前请先检查最近的消息。", "重傳前請先檢查最近的訊息。")]) {
    for (const line of loungeWrap(s, col, 15)) { text(line, x, y, col, 25, 15, colors.hint); y += 25; }
  }
  y += 24;
  if (ctx.state.screen === "chat") {
    field("draft", t("Draft", "草稿", "草稿"), x, y, col, 43, draft);
    y += 57;
  }
  button("retry", t("Retry", "重试", "重試"), x, y, col / 2 - 6, 42, "primary");
  button("leave", t("Leave", "退出", "退出"), x + col / 2 + 6, y, col / 2 - 6, 42, "line");
  return view.finish("disconnected", title);
}

function loungeGlyph(view, id, x, y, stroke) {
  const shapes = {
    rooms: [["M", 3, 3], ["L", 17, 3], ["L", 17, 14], ["L", 9, 14], ["L", 4, 18], ["L", 4, 14],
      ["L", 2, 14], ["L", 2, 3], ["Z"], ["M", 6, 8], ["L", 14, 8]],
    people: [["M", 12, 5], ["C", 12, 10, 4, 10, 4, 5], ["C", 4, 0, 12, 0, 12, 5], ["Z"],
      ["M", 1, 18], ["C", 1, 10, 12, 9, 13, 15], ["M", 16, 7], ["L", 16, 13], ["M", 13, 10], ["L", 19, 10]],
    contacts: [["M", 9, 5], ["C", 9, 10, 2, 10, 2, 5], ["C", 2, 1, 9, 1, 9, 5], ["Z"],
      ["M", 1, 18], ["C", 1, 10, 12, 10, 12, 18], ["M", 12, 2], ["C", 17, 2, 17, 9, 13, 9],
      ["M", 14, 12], ["Q", 19, 12, 19, 18]]
  };
  view.add(scene.path(shapes[id], x, y, 20, 20, { stroke, border: 1.6 }));
}

function roomName(t, room) {
  return room === "lobby" ? t("Lobby", "大厅", "大廳") :
    room === "survival" ? t("Survival", "生存", "生存") : room;
}

function loungeContent(view, { data, friend, server, service, warning, draft }) {
  const { width, height, t, ctx, clamp, small, colors, text, button, box, camp } = view;
  const { ink, panel, hint, accent, paper } = colors;
  const state = ctx.state, chat = state.screen === "chat";
  const unseen = data.friends.reduce((n, p) => n + (p.unread ?? 0), data.incoming.length);
  const sidebar = small ? 0 : clamp(width * .245, 204, 290);
  const pad = small ? 16 : clamp((width - sidebar) * .052, 24, 52);
  const x = sidebar + pad, col = width - sidebar - 2 * pad;
  const local = Boolean(state.camp || ctx.app.preview);
  const badge = local ? view.demo : service;
  const nav = [
    ["rooms", t("Rooms", "聊天室", "聊天室"), chat && !friend],
    ["people", t("Players", "找伙伴", "找夥伴"), state.screen === "people"],
    ["contacts", t("Friends", "好友", "好友"), state.screen === "contacts" || friend]
  ];
  const leave = t("Leave", "退出", "退出");
  const audience = t("Everyone in this room can read messages", "消息对房间内的所有人可见", "訊息對聊天室內所有人可見");
  const privateChat = t("Direct message", "私信", "私訊");
  const name = chat ? friend?.name ?? roomName(t, data.channel) : nav[state.screen === "people" ? 1 : 2][1];
  const room = (channel, left, top, w, h) => {
    const selected = chat && channel === data.channel;
    const label = (small ? "" : "#    ") + roomName(t, channel);
    button("room:" + channel, label, left, top, w, h, selected ? "soft" : "plain", 14,
      { align: small ? "center" : "left", weight: selected ? 650 : 500 });
  };

  if (small) {
    const w = Math.floor((width - 76) / 3);
    nav.forEach(([id, s, selected], i) => button(id, s, 6 + w * i, 7, w, 34, selected ? "soft" : "plain", 13));
    button("leave", leave, 6 + w * 3, 7, 63, 34, "caution", 13);
    box(0, 47, width, 1);
  } else {
    box(0, 0, sidebar, height, panel);
    box(sidebar - 1, 0, 1, height);
    const gutter = 15, w = sidebar - 2 * gutter;
    const top = height < 500 ? 61 : 84;
    const row = height < 500 ? 36 : 42;
    const footer = height - 80;
    text(view.title, 24, 16, sidebar - 48, 31, 21, ink, 700);
    if (height >= 500) text(badge, 24, 47, sidebar - 48, 20, 12, accent, 600);
    nav.forEach(([id, s, selected], i) => {
      const y = top + row * i;
      const color = selected ? accent : ink;
      // The transparent label gives the icon row an accessible button name.
      button(id, s, gutter, y, w, row - 3, selected ? "soft" : "plain", 14, { color: "#00000000" });
      loungeGlyph(view, id, gutter + 12, y + (row - 23) / 2, color);
      text(s, gutter + 45, y, w - 90, row - 3, 15, color, selected ? 650 : 500);
      if (id === "contacts" && unseen) {
        box(sidebar - 55, y + (row - 25) / 2, 32, 22, accent, 11);
        text(unseen > 99 ? "99+" : String(unseen), sidebar - 55, y, 32, row - 3, 12, paper, 700, "center");
      }
    });
    let at = top + 3 * row + 14;
    box(24, at, sidebar - 48, 1);
    at += 12;
    if (footer - at >= data.rooms.length * 32 + 34) {
      text(t("Channels", "公共频道", "公共頻道"), 25, at, w - 15, 22, 13, hint, 600);
      at += 28;
    }
    const rowH = clamp((footer - at) / data.rooms.length, 29, 36);
    data.rooms.forEach((channel, i) => room(channel, gutter, at + rowH * i, w, rowH - 2));
    at += rowH * data.rooms.length + 15;
    const peers = data.friends.slice(0, Math.floor(Math.max(0, footer - at - 31) / 40));
    if (peers.length && state.screen !== "contacts") {
      text(t("Direct messages", "私信", "私訊"), 25, at, w - 18, 22, 13, hint, 600);
      at += 27;
      peers.slice(0, 3).forEach((p, i) => {
        const y = at + i * 40;
        button("dm:" + p.id, p.name, gutter, y, w, 38, p.id === friend?.id ? "soft" : "plain",
          14, { color: "#00000000" });
        portrait(view, p, gutter + 9, y + 7, 24, true);
        text(p.name, gutter + 46, y, w - 72, 38, 15, ink, 550);
        if (p.unread) view.add(scene.circle(sidebar - 40, y + 19, 4, { fill: accent }));
      });
    }
    box(24, footer, sidebar - 48, 1);
    portrait(view, data.me, 21, footer + 22, 36, true);
    text(data.me.name, 68, footer + 18, sidebar - 134, 22, 14, ink, 650);
    text("#" + data.me.id.slice(0, 6), 68, footer + 40, sidebar - 134, 20, 12, hint, 500);
    button("leave", leave, sidebar - 69, footer + 21, 62, 35, "caution", 13);
  }

  let top = small ? 48 : 0;
  if (chat && !friend) {
    const h = small ? 107 : clamp(height * .252, 108, 216);
    camp(sidebar, top, width - sidebar, h);
    box(sidebar, top, width - sidebar, h, "#0B11299E");
    const context = (small || height < 500) && local ? badge + "    /    " : "";
    const info = context + (small ? t("Public room", "全房间可见", "全房間可見") : audience);
    text("#  " + name, x, top + h - (small ? 84 : 93), col, 42, small ? 26 : 31, "#FFFFFF", 700);
    text(info, x + 1, top + h - (small ? 40 : 46), col, 22, 14, "#F9EBDD", 500);
    if (!small && width >= 870) {
      const online = [data.me, ...data.people.filter(p => p.online)];
      const shown = online.slice(0, 4);
      const start = x + col - 36 - (shown.length - 1) * 26;
      shown.forEach((peer, i) => {
        const u = start + 26 * i;
        box(u, top + h - 88, 36, 36, "#14223C", 9);
        portrait(view, peer, u + 2, top + h - 86, 32);
      });
      text(online.length + t(" online", " 人在线", " 人在線"), x + col - 137, top + h - 46,
        137, 22, 14, "#FFF5E7", 550, "right");
    }
    top += h;
    if (small) {
      const w = col / data.rooms.length;
      data.rooms.forEach((ch, i) => room(ch, x + w * i, top + 7, w - 2, 32));
      top += 46;
    }
  } else {
    const h = small ? 83 : 93;
    const w = friend ? 131 : 0;
    const offset = friend && !small ? 58 : 0;
    if (offset) portrait(view, friend, x, top + 24, 44, true);
    text(name, x + offset, top + 15, col - w - offset, 35, small ? 20 : 24, ink, 700);
    const about = friend ? privateChat + "    /    #" + friend.id.slice(0, 6) : state.screen === "people" ?
      t("Guests you haven’t added", "还未添加的访客", "還沒新增的訪客") :
      t("Requests, friends and blocked guests", "好友申请、好友与已屏蔽的访客", "好友申請、好友與已封鎖的訪客");
    text(((small || height < 500) && local ? badge + "   /   " : "") + about, x + offset, top + 50,
      col - offset, 22, 13, hint, 500);
    if (friend) button("invite:" + friend.id, t("Invite to play", "邀请联机", "邀請連線"),
      x + col - 126, top + (small ? 12 : 19), 126, 37, "soft");
    top += h;
    box(x, top - 1, col, 1);
  }
  if (warning) {
    const lines = loungeWrap(warning, col, 13);
    top += 6;
    for (const line of lines) { text(line, x, top, col, 20, 13, colors.danger, 600); top += 20; }
  }
  const area = { x, col, top, bottom: height - (small ? 14 : 21) };
  if (chat) loungeChat(view, area, data, friend, server, draft);
  else loungeDirectory(view, area, data);
  return view.finish("camp." + (chat ? data.channel : state.screen));
}

function loungePager(view, area, pages, y, chat = false) {
  const { ctx, clamp, text, button, t } = view;
  const { x, col } = area;
  const page = ctx.state.page = clamp(ctx.state.page || 0, 0, pages - 1);
  if (pages > 1) {
    const first = chat ? t("Older", "更早", "更早") : t("Previous", "上一页", "上一頁");
    const last = chat ? t("Newer", "更新", "更新") : t("Next", "下一页", "下一頁");
    button(chat ? "next" : "prev", first, x, y, 93, 31, "line", 13,
      { enabled: chat ? page + 1 < pages : page > 0 });
    text((chat ? pages - page : page + 1) + " / " + pages,
      x + 93, y, col - 186, 31, 14, view.colors.hint, 500, "center");
    button(chat ? "prev" : "next", last, x + col - 93, y, 93, 31, "line", 13,
      { enabled: chat ? page > 0 : page + 1 < pages });
  }
  return page;
}

// The most recent page stays at index zero. Split a long message across pages
// only when it cannot fit even by itself. Preserve chronological order.
function loungePages(messages, height, width, friend, server, t) {
  const onePage = height - 42;
  const maxLines = Math.max(1, Math.floor((onePage - 50) / 22));
  const entries = [];
  for (const msg of messages) {
    const join = friend && msg.server === server && msg.from.id === friend.id;
    const available = width - (join ? 89 : 0);
    const lines = msg.server ? [t("Invitation", "联机邀请", "連線邀請"),
      ...loungeWrap(msg.server, available, 15)] : loungeWrap(msg.text, available, 15);
    if (!lines.length) lines.push("");
    for (let i = 0; i < lines.length; i += maxLines) {
      const part = lines.slice(i, i + maxLines);
      entries.push({ msg, lines: part, join: join && i + maxLines >= lines.length, h: 50 + 22 * part.length });
    }
  }
  /** @type {(typeof entries)[]} */
  const pages = [[]];
  const capacity = entries.reduce((n, item) => n + item.h, 0) <= height ? height : onePage;
  let free = capacity;
  for (const item of entries.reverse()) {
    if (item.h > free || pages[pages.length - 1].length >= 8) {
      pages.push([]);
      free = onePage;
    }
    pages[pages.length - 1].unshift(item);
    free -= item.h;
  }
  return pages;
}

function loungeChat(view, area, data, friend, server, draft) {
  const { x, top, col, bottom } = area;
  const { t, colors, small, text, field, button } = view;
  const { hint, accent, ink } = colors;
  const compose = bottom - 44;
  const hintText = friend ? t("Direct message", "发送私信", "傳送私訊") :
    t("Message", "发送到", "傳送到") + "  # " + roomName(t, data.channel);
  const w = small ? 73 : 92;
  field("draft", hintText, x, compose, col - w - 10, 44, draft);
  button("send", t("Send", "发送", "傳送"), x + col - w, compose, w, 44, "primary", 15);
  if (!data.messages.length) {
    text(t("No messages yet.", "暂时没有消息。", "目前沒有訊息。"),
      x, top + (compose - top) / 2 - 14, col, 28, 16, hint, 500, "center");
    return;
  }
  const start = top + (small ? 12 : 19);
  const offset = small ? 43 : 54;
  const bodyWidth = col - offset;
  const pages = loungePages(data.messages, compose - start - 8, bodyWidth, friend, server, t);
  const page = loungePager(view, area, pages.length, start, true);
  let y = start + (pages.length > 1 ? 42 : 0);
  for (const { msg, lines, h, join } of pages[page]) {
    const name = msg.from.name + (msg.from.id === data.me.id ? t("  (you)", "  (我)", "  (我)") : "");
    const time = new Date(msg.at).toISOString().slice(11, 16) + " UTC";
    const suffix = small ? time : "#" + msg.from.id.slice(0, 6) + "    /    " + time;
    const measure = Array.from(name).reduce((n, ch) => n + (/[a-z0-9 ]/.test(ch) ? 9 : 16), 0);
    const nameW = Math.min(bodyWidth - (small ? 83 : 158), 16 + measure);
    if (msg.server) view.box(x - 7, y - 4, col + 14, h - 14, colors.hover, 10);
    portrait(view, msg.from, x, y + 3, small ? 32 : 40);
    text(name, x + offset, y, nameW, 23, 15, msg.from.id === data.me.id ? accent : ink, 650);
    text(suffix, x + offset + nameW, y, bodyWidth - nameW, 23, 12, hint, 500);
    lines.forEach((line, i) => text(line, x + offset, y + 27 + i * 22, bodyWidth - (join ? 89 : 0), 22,
      15, msg.server && !i ? accent : ink, msg.server && !i ? 600 : 400));
    if (join) button("join:" + msg.id, t("Join", "加入", "加入"), x + col - 77,
      y + Math.max(20, h - 65), 77, 32, "primary");
    y += h;
  }
}

function loungeDirectory(view, area, data) {
  const { x, top, col, bottom } = area;
  const { t, text, field, button, box, colors, ctx, clamp } = view;
  const { state } = ctx;
  const people = state.screen === "people";
  const contacts = ["incoming", "friends", "outgoing", "blocked"].flatMap(group =>
    data[group].map(peer => ({ peer, group })));
  const known = new Set(contacts.map(item => item.peer.id));
  const list = people ? data.people.filter(p => !known.has(p.id)).map(peer => ({ peer, group: "new" })) : contacts;
  const q = (state.query ?? "").toLowerCase();
  const match = list.filter(({ peer }) => (peer.name + " #" + peer.id).toLowerCase().includes(q));
  const search = list.length > 4 || q;
  let y = top + 9;
  if (search) {
    const w = q ? 141 : 78;
    field("filter", t("Name or ID", "昵称或 ID", "暱稱或 ID"), x, y, col - w, 36,
      ["reset", "contacts", "people"].includes(ctx.event.id) ? "" : undefined);
    button("search", t("Find", "查找", "查詢"), x + col - w + 7, y, 70, 36, "soft", 14);
    if (q) button("reset", t("Clear", "清空", "清空"), x + col - 61, y, 61, 36, "plain", 13);
    y += 43;
  }
  if (!match.length) {
    const s = q ? t("No matches.", "没有匹配的访客。", "找不到符合的訪客。") : people ?
      t("No new guests. Ask a friend to join the same service.", "暂无新访客。请让伙伴进入同一服务。",
        "暫無新訪客。請讓夥伴進入同一服務。") :
      t("Open Players to add someone.", "去「找伙伴」添加好友。", "到「找夥伴」新增好友。");
    loungeWrap(s, col, 15).forEach((line, i) => text(line, x, y + 45 + i * 24,
      col, 24, 15, colors.hint, 500, "center"));
    return;
  }
  const twoLines = col < 485;
  const min = twoLines ? 99 : 64;
  const needPages = match.length * min > bottom - y || match.length > 8;
  const per = clamp(Math.floor((bottom - y - (needPages ? 42 : 0)) / min), 1, 8);
  const pages = Math.ceil(match.length / per);
  const page = loungePager(view, area, pages, bottom - 31);
  const h = clamp((bottom - y - (pages > 1 ? 42 : 0)) / per, min, twoLines ? 111 : 84);
  const rows = match.slice(page * per, page * per + per);
  rows.forEach(({ peer, group }, i) => {
    const actions = [];
    const action = (id, label, kind = "line", w = 92) => actions.push({ id, label, kind, w });
    if (group === "incoming") {
      action("accept", t("Accept", "同意", "同意"), "primary");
      action("decline", t("Decline", "拒绝", "拒絕"));
    } else if (group === "friends") {
      action("dm", t("Message", "私信", "私訊"), "soft");
      action("remove", t("Unfriend", "删除好友", "刪除好友"));
    } else if (group === "outgoing") action("remove", t("Cancel request", "撤回申请", "撤回申請"), "line", 129);
    else if (group === "blocked") action("unblock", t("Unblock", "取消屏蔽", "解除封鎖"), "line", 104);
    else action("request", t("Add friend", "加好友", "加好友"), "soft", 109);
    if (group !== "blocked") action("block", t("Block", "屏蔽", "封鎖"), "caution", 67);
    const used = actions.reduce((n, item) => n + item.w + 6, -6);
    const actionX = x + col - used;
    const icon = twoLines ? 32 : 40;
    const cy = y + (twoLines ? 28 : h / 2);
    const labelX = x + icon + 13;
    const labelWidth = (twoLines ? x + col : actionX - 8) - labelX;
    const detail = group === "blocked" ? t("Blocked", "已屏蔽", "已封鎖") :
      group === "incoming" ? t("Friend request", "好友申请", "好友申請") :
      group === "outgoing" ? t("Pending", "待确认", "待確認") :
      peer.online ? t("Online", "在线", "在線") : t("Away", "离开", "離開");
    portrait(view, peer, x, cy - icon / 2, icon, group !== "blocked");
    text(peer.name + (peer.unread ? "  ·  " + peer.unread : ""), labelX, cy - 21, labelWidth, 22, 15, colors.ink, 650);
    text(detail + "   /   #" + peer.id.slice(0, 6), labelX, cy + 3, labelWidth, 20, 12, colors.hint, 500);
    let bx = actionX;
    for (const { id, label, kind, w } of actions) {
      button(id + ":" + peer.id, label, bx, twoLines ? cy + 26 : cy - 17, w, 34, kind, 13);
      bx += w + 6;
    }
    y += h;
    if (i < rows.length - 1) box(x, y, col, 1);
  });
}
