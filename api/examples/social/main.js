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
  // A local rehearsal is isolated from both the preview simulator and live service.
  // Never pass a simulated guest, draft or token to a configured service.
  const setup = !ctx.app.preview && (origin === "https://social.example.com" || server === "play.example.com");
  const local = setup && origin === "https://social.example.com" && server === "play.example.com";
  const view = loungeCanvas(ctx, t);
  const signIn = (error = "") => {
    ctx.state = {};
    return loungeEntrance(view, { setup, local, service, error });
  };
  if (setup && (!local || !state.camp && op !== "rehearse")) {
    if (op === "manage") ctx.navigate("extensions");
    return signIn();
  }
  const endpoint = [ctx.app.preview, origin, server].join("|");
  if ((!local && state.camp) || (state.session && state.endpoint !== endpoint)) return signIn();
  const remote = local ? undefined : ctx.social(origin, state.session);
  const hub = remote ?? rehearsal(state, t, server);
  let warning = "";
  let clearDraft = false;

  // Writes run only on a button click or Enter. A timer only reads a snapshot.
  if (remote && !state.session) {
    if (op !== "guest" && op !== "connect") return signIn();
    try {
      state.session = await remote.connect(form.guest ?? "");
      state.endpoint = endpoint;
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
      // Closing a conversation must never send its draft to a different peer.
      if (state.screen === "chat") keepDraft(state, form.draft);
      state.query = "";
      state.page = 0;
      if (op === "people" || op === "contacts") {
        state.screen = op;
      } else {
        state.screen = "chat";
        state.channel = op === "dm" ? "dm:" + id : op === "room" ? id : "lobby";
        clearDraft = true;
      }
    } else if (op === "filter" || op === "search" || op === "reset") {
      state.query = op === "reset" ? "" : (form.filter ?? "").trim();
      state.page = 0;
    } else if (op === "next" || op === "prev") {
      state.page += op === "next" ? 1 : -1;
    } else if (["request", "accept", "decline", "remove", "block", "unblock"].includes(op)) {
      await hub[op](id);
      if (op === "block" || op === "remove") keepDraft(state, "", "dm:" + id);
      if (op === "request") ctx.toast(t("Friend request sent.", "好友申请已发送。", "已送出好友申請。"));
    } else if (op === "send" || op === "draft") {
      await hub.send(state.channel, form.draft ?? "");
      keepDraft(state, "");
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
      keepDraft(state, "");
      state.screen = "contacts";
      state.channel = "lobby";
      state.page = 0;
      data = await hub.snapshot();
    }
  } catch (error) {
    if (error.code === "session_expired") return signIn(explain(t, error.code));
    return loungeDisconnected(view, explain(t, error.code), currentDraft(ctx, clearDraft));
  }

  // An invitation is data. Recheck the sender and exact approved address on the click.
  const friend = data.friends.find(p => "dm:" + p.id === data.channel);
  if (op === "join") {
    const invite = data.messages.find(m => m.id === id);
    if (friend && invite?.from.id === friend.id && invite.server === server) {
      if (local) ctx.toast(t("Offline demo. No game started.", "离线演示，未启动游戏。", "離線示範，未啟動遊戲。"));
      else ctx.game.join(server);
    } else warning = explain(t, "unavailable");
  }

  // Forget private drafts when the friendship ends, including a remote removal.
  state.drafts = (state.drafts ?? []).filter(({ channel }) =>
    data.rooms.includes(channel) || data.friends.some(p => "dm:" + p.id === channel));
  return loungeContent(view, {
    data, friend, server, service, warning,
    draft: currentDraft(ctx, clearDraft)
  });
}

// Up to six recent conversations. No drafts are written to persistent storage.
function keepDraft(state, text, channel = state.channel) {
  const drafts = (state.drafts ?? []).filter(item => item.channel !== channel);
  if (text) drafts.push({ channel, text });
  state.drafts = drafts.slice(-6);
}

function currentDraft(ctx, switchedOrSent) {
  const saved = ctx.state.drafts?.find(item => item.channel === ctx.state.channel);
  return switchedOrSent ? saved?.text ?? "" : ctx.form.draft ?? saved?.text ?? "";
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
