// The sample uses the first allowed service and game server in lumina.json.
// Keep the temporary guest session in ctx.state. Never send a game credential.
/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { extension, event, form, state } = ctx;
  const t = (en, cn, tw) => ctx.t({ en, "zh-CN": cn, "zh-TW": tw });
  const origin = extension.origins[0];
  const service = origin.length <= 180 ? origin : origin.slice(0, 80) + "…" + origin.slice(-80);
  const server = extension.servers[0];
  const action = event.type === "action" ? event.id : "";
  const [op, id] = action.split(":");
  if (!ctx.app.preview && (origin === "https://social.example.com" || server === "play.example.com")) {
    if (op === "manage") ctx.navigate("extensions");
    return ui.page(t("Set up your lounge", "设置伙伴大厅", "設定夥伴大廳"), [
      ui.text(t("Replace origins[0] and servers[0] in lumina.json, then repack and install your extension.",
        "请在 lumina.json 中将 origins[0] 和 servers[0] 换成你的服务和游戏地址，然后重新打包安装。",
        "請在 lumina.json 將 origins[0] 和 servers[0] 換成你的服務與遊戲位址，然後重新打包安裝。")),
      ui.text(t("Try the sample in browser preview without running a service.",
        "没有自己的服务时，可以使用浏览器预览体验示例。", "沒有自己的服務時，可以使用瀏覽器預覽體驗範例。"), "muted"),
      ui.button("manage", t("Extensions", "扩展", "擴充套件"))
    ], { width: 620 });
  }
  const hub = ctx.social(origin, state.session);
  let warning = "";
  let clearDraft = false;

  function signIn(message = "") {
    ctx.state = {};
    return ui.page(t("Party lounge", "伙伴大厅", "夥伴大廳"), [
      ui.heading(t("Choose a guest name", "取一个访客昵称", "取一個訪客暱稱")),
      ui.text(t("Your name is visible to everyone here. Use a nickname, never a password.",
        "所有访客都能看到你的昵称。请用化名，别输入密码。", "所有訪客都能看到你的暱稱。請用化名，別輸入密碼。")),
      ui.row(ui.span(ui.input("guest", t("Nickname", "昵称", "暱稱")), 3),
        ui.button("connect", t("Enter", "进入", "進入"), "primary")),
      ...(message ? [ui.text(message, "warning")] : []),
      ui.text(t("Click Leave before switching pages to release your name and erase your guest data. Otherwise it expires after 30 minutes of inactivity.",
        "切换页面前点「退出」可释放昵称并清空访客数据。否则，连续 30 分钟无活动后自动清空。",
        "切換頁面前按「退出」可釋放暱稱並清空訪客資料。否則，連續 30 分鐘未活動後自動清空。"), "muted")
    ], { subtitle: service, width: 620, motion: "rise" });
  }

  // Writes run only on a button click or Enter. A timer only reads a snapshot.
  if (!state.session) {
    if (op !== "guest" && op !== "connect") return signIn();
    try {
      state.session = await hub.connect(form.guest ?? "");
      state.screen = "chat";
      state.channel = "lobby";
    } catch (error) {
      return signIn(explain(t, error.code));
    }
  }
  if (op === "leave") {
    try {
      await hub.leave();
      return signIn();
    } catch {
      return signIn(t("Local session cleared. The guest will expire on the service.",
        "已清空本地会话，服务端访客稍后过期。", "已清空本機工作階段，伺服器上的訪客稍後過期。"));
    }
  }

  try {
    if (["people", "contacts", "rooms", "room", "dm"].includes(op)) {
      state.page = 0;
      if (op === "people" || op === "contacts") {
        state.screen = op;
      } else {
        state.screen = "chat";
        state.channel = op === "dm" ? "dm:" + id : op === "room" ? id : "lobby";
        clearDraft = true;
      }
    } else if (op === "next" || op === "prev") {
      state.page += op === "next" ? 1 : -1;
    } else if (["request", "accept", "decline", "remove", "block", "unblock"].includes(op)) {
      await hub[op](id);
      if (op === "request") ctx.toast(t("Friend request sent.", "好友申请已发送。", "已送出好友申請。"));
    } else if (op === "send" || op === "draft") {
      await hub.send(state.channel, form.draft ?? "");
      clearDraft = true;
      state.page = 0;
    } else if (op === "invite") {
      await hub.invite(id, server);
      state.page = 0;
    }
  } catch (error) {
    if (error.code === "session_expired") return signIn(explain(t, error.code));
    warning = explain(t, error.code);
  }

  let data;
  try {
    try {
      data = await hub.snapshot(state.screen === "chat" ? state.channel : "lobby");
    } catch (error) {
      if (error.code !== "not_friends" && error.code !== "invalid_channel") throw error;
      // A friend may have left or removed the connection while a DM was open.
      warning = explain(t, error.code);
      state.screen = "contacts";
      state.channel = "lobby";
      state.page = 0;
      data = await hub.snapshot();
    }
  } catch (error) {
    if (error.code === "session_expired") return signIn(explain(t, error.code));
    return ui.page(t("Connection interrupted", "连接中断", "連線中斷"), [
      ui.text(explain(t, error.code), "warning"),
      ui.text(t("Check recent messages before sending again.", "重发前请先检查最近的消息。", "重傳前請先檢查最近的訊息。")),
      ui.row(ui.button("retry", t("Retry", "重试", "重試"), "primary"), ui.button("leave", t("Leave", "退出", "退出"))),
      ...(state.screen === "chat" ? [ui.input("draft", t("Draft", "草稿", "草稿"), clearDraft ? "" : undefined)] : [])
    ]);
  }

  // An invitation is data. Recheck the sender and exact approved address on the click.
  const friend = data.friends.find(p => "dm:" + p.id === data.channel);
  if (op === "join") {
    const invite = data.messages.find(m => m.id === id);
    if (friend && invite?.from.id === friend.id && invite.server === server) ctx.game.join(server);
    else warning = explain(t, "unavailable");
  }

  const unseen = data.friends.reduce((n, p) => n + (p.unread ?? 0), data.incoming.length);
  const chats = state.screen === "chat";
  /** @type {(LuminaCell | LuminaCell[])[]} */
  const rows = [ui.row(
    ui.button("rooms", t("Rooms", "聊天室", "聊天室"), chats && !friend ? "primary" : "secondary"),
    ui.button("people", t("Players", "找伙伴", "找夥伴"), state.screen === "people" ? "primary" : "secondary"),
    ui.button("contacts", t("Friends", "好友", "好友") + (unseen ? " · " + unseen : ""),
      state.screen === "contacts" || friend ? "primary" : "secondary"),
    ui.button("leave", t("Leave", "退出", "退出"), "danger")
  )];
  if (warning) rows.push(ui.text(warning, "warning"));
  if (chats) renderChat(t, state, rows, data, friend, server, clearDraft);
  else renderPeople(t, state, rows, data);
  return ui.page(t("Party lounge", "伙伴大厅", "夥伴大廳"), rows, {
    subtitle: data.me.name + "  #" + data.me.id.slice(0, 6) + "   ·   " + service,
    width: 840, gap: 8, motion: "slide"
  });
}

function pageOf(t, state, rows, items) {
  const pages = Math.max(1, Math.ceil(items.length / 8));
  state.page = Math.max(0, Math.min(state.page ?? 0, pages - 1));
  if (pages > 1) rows.push(ui.row(
    ui.button("prev", t("Previous", "上一页", "上一頁"), "secondary", state.page > 0),
    ui.badge((state.page + 1) + " / " + pages),
    ui.button("next", t("Next", "下一页", "下一頁"), "secondary", state.page + 1 < pages)
  ));
  return items.slice(state.page * 8, state.page * 8 + 8);
}

function renderChat(t, state, rows, data, friend, server, clearDraft) {
  if (friend) {
    rows.push(ui.row(ui.span(ui.heading(friend.name + "  #" + friend.id.slice(0, 6)), 2),
      ui.button("invite:" + friend.id, t("Invite to play", "邀请联机", "邀請連線"))));
  } else {
    const label = room => room === "lobby" ? t("Lobby", "大厅", "大廳") :
      room === "survival" ? t("Survival", "生存", "生存") : room;
    rows.push(ui.row(...data.rooms.map(room =>
      ui.button("room:" + room, label(room), data.channel === room ? "primary" : "secondary"))));
  }
  const hint = friend ? t("Direct message", "发送私信", "傳送私訊") : t("Visible in this room", "全房间可见", "全房間可見");
  rows.push(ui.row(ui.span(ui.input("draft", hint, clearDraft ? "" : undefined), 3),
    ui.button("send", t("Send", "发送", "傳送"), "primary")));
  if (!data.messages.length) rows.push(ui.text(t("No messages yet.", "暂时没有消息。", "目前沒有訊息。"), "muted"));
  for (const msg of pageOf(t, state, rows, data.messages.slice().reverse())) {
    const time = new Date(msg.at).toISOString().slice(11, 16) + " UTC";
    const prefix = time + "  ·  " + msg.from.name + "  #" + msg.from.id.slice(0, 6) + "  ";
    if (!msg.server) rows.push(ui.text(prefix + msg.text));
    else if (friend && msg.from.id === friend.id && msg.server === server) {
      rows.push(ui.row(ui.span(ui.text(prefix + server), 3),
        ui.button("join:" + msg.id, t("Join", "加入", "加入"), "primary")));
    } else {
      rows.push(ui.text(prefix + t("Invitation", "联机邀请", "連線邀請") + " · " + msg.server, "muted"));
    }
  }
}

function renderPeople(t, state, rows, data) {
  const people = state.screen === "people";
  const contacts = ["incoming", "friends", "outgoing", "blocked"].flatMap(
    group => data[group].map(peer => ({ peer, group })));
  const known = new Set(contacts.map(item => item.peer.id));
  const items = people ? data.people.filter(p => !known.has(p.id)).map(peer => ({ peer })) : contacts;
  if (!items.length) rows.push(ui.text(people ?
    t("No new guests. Ask a friend to join the same service.", "暂无新访客。请让伙伴进入同一服务。",
      "暫無新訪客。請讓夥伴進入同一服務。") :
    t("Open Players to add someone.", "去「找伙伴」添加好友。", "到「找夥伴」新增好友。"), "muted"));
  for (const { peer, group } of pageOf(t, state, rows, items)) {
    const button = (op, title, variant) => ui.button(op + ":" + peer.id, title, variant);
    const name = peer.name + "  #" + peer.id.slice(0, 6);
    const status = peer.online ? t("Online", "在线", "在線") : t("Away", "离开", "離開");
    const line = [ui.span(ui.text(name + (group === "blocked" ? "" : " · " + status)), 2)];
    if (group === "incoming") {
      line.push(button("accept", t("Accept", "同意", "同意"), "primary"), button("decline", t("Decline", "拒绝", "拒絕")));
    } else if (group === "friends") {
      line.push(button("dm", t("Message", "私信", "私訊") + (peer.unread ? " · " + peer.unread : ""), "primary"),
        button("remove", t("Unfriend", "删除好友", "刪除好友")));
    } else if (group === "outgoing") line.push(button("remove", t("Cancel request", "撤回申请", "撤回申請")));
    else if (group === "blocked") line.push(button("unblock", t("Unblock", "取消屏蔽", "解除封鎖")));
    else line.push(button("request", t("Add friend", "加好友", "加好友"), "primary"));
    if (group !== "blocked") line.push(button("block", t("Block", "屏蔽", "封鎖"), "danger"));
    rows.push(ui.row(...line));
  }
}

function explain(t, code) {
  const messages = {
    invalid_name: t("Use 1–20 letters, numbers, spaces, - or _. Start with a letter or number.",
      "昵称限 1–20 个文字、数字、空格、- 或 _，以文字或数字开头。", "暱稱限 1–20 個文字、數字、空格、- 或 _，以文字或數字開頭。"),
    name_taken: t("This name is in use. Choose another.", "昵称已被占用，请换一个。", "暱稱已有人使用，請換一個。"),
    session_expired: t("Session expired. Enter again.", "会话已过期，请重新进入。", "工作階段已過期，請重新進入。"),
    invalid_message: t("Send 1–240 plain characters on one line.", "请输入 1–240 个单行纯文本字符。", "請輸入 1–240 個單行純文字字元。"),
    rate_limited: t("Too many actions. Wait a minute.", "操作频繁，请等一分钟。", "操作頻繁，請稍候一分鐘。"),
    full: t("This service is full.", "访客已满。", "訪客已滿。"),
    not_friends: t("This chat is no longer available.", "这段私信已不可用。", "這段私訊已無法使用。"),
    invalid_channel: t("This room is unavailable.", "该房间已不可用。", "這個聊天室已無法使用。"),
    invalid_response: t("Unexpected reply. Check the service version.", "响应格式有误，请检查服务版本。", "回應格式有誤，請檢查服務版本。"),
    unavailable: t("Guest or invitation unavailable.", "访客或邀请已失效。", "訪客或邀請已失效。"),
    invalid_server: t("Check the allowed game server.", "请检查允许的游戏服务器。", "請檢查允許的遊戲伺服器。"),
    invalid_request: t("This action is no longer available.", "这项操作已不可用。", "這項操作已無法使用。")
  };
  return messages[code] ?? t("Check your service URL and connection.", "请检查服务地址和网络。", "請檢查服務網址和網路。");
}

/*!
MIT License

Copyright (c) 2026 JaredChou

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
