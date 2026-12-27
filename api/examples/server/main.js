// Replace servers[0] and origins[0] in lumina.json. Only the manifest chooses where players join.
// GET /news returns JSON. Each text field accepts a string or an object with en, zh-CN and zh-TW.
// {"title":"Harbour","body":"Meet at the docks.","events":[{"title":"Boat race","time":"Sat 14:00 UTC"}]}
/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { event, extension, state } = ctx;
  const t = (en, cn, tw) => ctx.t({ en, "zh-CN": cn, "zh-TW": tw });
  const address = extension.servers[0];
  const origin = extension.origins[0];
  const preview = ctx.app.preview;
  const setupServer = !preview && address === "play.example.com";
  const setupNews = !preview && origin === "https://api.example.com";
  const action = event.type === "action" ? event.id : "";

  // A click requests one action. Refreshes never join a game or change the clipboard.
  if (!setupServer && action === "join") ctx.game.join(address);
  if (!setupServer && action === "copy") ctx.clipboard.write(address);

  // Keep the two sources independent. A closed status port needn't hide the bulletin.
  const key = [address, origin, preview, ctx.locale].join("|");
  if (state.key !== key || ["open", "refresh", "tick"].includes(event.type) || action === "refresh") {
    state.key = key;
    state.status = state.news = null;
    state.statusError = state.newsError = "";
    if (!setupServer) {
      try {
        const status = await ctx.servers.status(address);
        if (!status?.online || !status.players) throw { code: "invalid_response" };
        state.status = status;
      } catch (error) {
        state.statusError = error.code;
      }
    }
    if (!setupNews) {
      try {
        const news = await ctx.net.get(origin + "/news");
        state.news = readNews(ctx.t, news);
      } catch (error) {
        state.newsError = error.code;
      }
    }
  }

  const { status, news } = state;
  /** @type {(LuminaCell | LuminaCell[])[]} */
  const rows = [
    ui.row(ui.span(ui.text(address), 3), status
      ? ui.badge(t("Online", "在线", "在線"), "success")
      : ui.badge(setupServer ? t("Set up", "待配置", "待設定") : t("Unknown", "状态未知", "狀態未知"), "warning")),
    ui.row(
      ui.button("join", t("Join server", "加入服务器", "加入伺服器"), "primary", !setupServer),
      ui.button("copy", t("Copy address", "复制地址", "複製位址"), "secondary", !setupServer),
      ui.button("refresh", t("Refresh", "刷新", "重新整理"))
    )
  ];
  if (status) {
    const { online, max } = status.players;
    const count = online == null ? t("Hidden", "未公开", "未公開") : online + (max == null ? "" : " / " + max);
    rows.push(ui.row(
      ui.metric(t("Players", "在线人数", "線上人數"), count, "accent"),
      ui.metric(t("Latency", "延迟", "延遲"), status.latencyMs + " ms"),
      ui.metric(t("Version", "版本", "版本"), status.version || "—")
    ));
    if (online != null && max > 0) {
      rows.push(ui.progress(t("Server capacity", "席位使用率", "席位使用率"), Math.min(1, online / max),
        online >= max ? "warning" : "accent"));
    }
    if (status.motd) rows.push(ui.text(status.motd, "muted"));
  } else if (setupServer) {
    rows.push(ui.text(t("Set servers[0] in lumina.json to your Java server’s host and optional port.",
      "把 lumina.json 的 servers[0] 换成你的 Java 版服务器地址，可附端口。",
      "將 lumina.json 的 servers[0] 換成你的 Java 版伺服器位址，可附連接埠。"), "warning"));
  } else {
    rows.push(ui.text(state.statusError === "address_denied"
      ? t("Use a public address for the status check.", "请使用公网地址查询状态。", "請使用公網位址查詢狀態。")
      : t("No status reply. Check the host and port, then refresh. You can still try joining.",
        "未收到状态响应。请核对地址和端口后刷新。你仍可尝试加入。",
        "未收到狀態回應。請核對位址和連接埠後重新整理。你仍可嘗試加入。"), "warning"));
  }

  rows.push(ui.divider(), ui.heading(t("News & events", "公告与活动", "公告與活動")));
  if (news) {
    rows.push(ui.text(news.title, "accent"), ui.text(news.body));
    for (const item of news.events) {
      rows.push(ui.row(ui.span(ui.text(item.title), 2), ui.text(item.time, "muted")));
    }
  } else if (setupNews) {
    rows.push(ui.text(t("Set origins[0] in lumina.json to your HTTPS origin. Serve title and body as JSON at /news.",
      "把 lumina.json 的 origins[0] 换成你的 HTTPS 来源，让 /news 返回带 title 和 body 的 JSON。",
      "將 lumina.json 的 origins[0] 換成你的 HTTPS 來源，讓 /news 回傳含 title 和 body 的 JSON。"), "muted"));
  } else {
    rows.push(ui.text(["invalid_response", "invalid_argument"].includes(state.newsError)
      ? t("Check the JSON at /news. Both title and body need text.",
        "请检查 /news 的 JSON。title 和 body 都需要文本。", "請檢查 /news 的 JSON。title 和 body 都需要文字。")
      : t("News unavailable. Check the HTTPS service at /news and refresh.",
        "暂时无法读取公告。请检查 HTTPS 服务的 /news 后刷新。", "暫時無法讀取公告。請檢查 HTTPS 服務的 /news 後重新整理。"), "warning"));
  }
  return ui.page(t("Server lobby", "服务器大厅", "伺服器大廳"), rows, {
    subtitle: preview ? t("Offline preview · Simulated data", "离线预览 · 模拟数据", "離線預覽 · 模擬資料") : "Minecraft Java Edition",
    width: 780, gap: 9, motion: "rise", duration: 180
  });
}

// Keep only display text in page state. Ignore any links, commands or addresses in the response.
function readNews(localize, data) {
  function field(value, limit) {
    const text = localize(value).replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/gu, " ").trim();
    if (!text) throw { code: "invalid_response" };
    const chars = Array.from(text.slice(0, 2 * limit + 2));
    return chars.length > limit ? chars.slice(0, limit - 1).join("") + "…" : text;
  }
  if (!data || !Array.isArray(data.events ?? [])) throw { code: "invalid_response" };
  return {
    title: field(data.title, 120),
    body: field(data.body, 1000),
    events: (data.events ?? []).slice(0, 4).map(item => ({
      title: field(item?.title, 120), time: field(item?.time, 64)
    }))
  };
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
