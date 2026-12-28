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

  // The unmodified desktop example has no transport. A partially configured
  // package never mixes demo data into the other source's live response.
  const demo = setupServer && setupNews;
  const local = demo ? harbourSample(t) : {};
  if (action === "read" || action === "agenda") {
    state.article = 0;
    state.agenda = action === "agenda";
  }
  if (action === "back" || (!local.news && !state.news)) {
    delete state.article;
    delete state.agenda;
  }
  if (action === "older" || action === "newer") state.article += action === "older" ? 1 : -1;
  if (action === "schedule") state.schedule = !state.schedule;
  return harbourView(ctx, t, {
    status: local.status ?? state.status, news: local.news ?? state.news, address,
    setupServer, setupNews, simulation: demo || preview
  });
}

function harbourSample(t) {
  return {
    status: {
      motd: t("Harbour · Welcome aboard!", "海港 · 欢迎登船！", "海港 · 歡迎登船！"),
      players: { online: 7, max: 24 }, version: "1.21.1", latencyMs: 34
    },
    news: {
      title: t("Harbour weekend", "海港周末", "海港週末"),
      body: t("Meet at the docks. Pick a boat, sail past the lighthouse and loop back to the pier.",
        "在码头选一艘船，绕过灯塔，再沿着浮标回到栈桥。", "在碼頭選一艘船，繞過燈塔，再沿著浮標回到棧橋。"),
      events: [
        { title: t("Boat race", "赛艇", "賽艇"), time: t("Sat 14:00 UTC", "周六 14:00 UTC", "週六 14:00 UTC") },
        { title: t("Lighthouse build", "共建灯塔", "共建燈塔"), time: t("Sun 10:00 UTC", "周日 10:00 UTC", "週日 10:00 UTC") }
      ]
    }
  };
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
