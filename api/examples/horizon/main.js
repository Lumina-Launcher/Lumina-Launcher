// MIT · Horizon. The launcher handles credentials, confirmations and downloads.
lumina.on("open", (_, ctx) => ctx.router.reset());
lumina.register("enter", () => lumina.use("horizon.spring").enter());

// Paint the sun behind the ridgeline. One Slint path per contour, no per-frame script.
function landscape(w, h) {
  const sun = Math.round(Math.min(w * .072, h * .139));
  const layers = [
    scene.circle(w * .76, h * .23, sun * 1.28, { fill: "#00000000", stroke: "#FFE59865", border: 1 }),
    scene.circle(w * .76, h * .23, sun, { fill: "#FFE598", frames: lumina.call("enter") })
  ];
  for (let i = 0; i < 21; i++) {
    const d = i / 20;
    /** @type {LuminaPathStep[]} */
    const ridge = [
      ["M", w * (.10 + d * .16), h * (.66 + d * .31)],
      ["C", .28*w, (.55 + d*.31)*h, .27*w, (.81 + d*.16)*h, .44*w, (.54 + d*.43)*h],
      ["C", .49*w, (.46 + d*.48)*h, .54*w, (.54 + d*.34)*h, .60*w, (.40 + d*.30)*h],
      ["C", .67*w, (.22 + d*.29)*h, (.71 - d*.05)*w, (.09 + d*.29)*h, (.81 - d*.06)*w, (.25 + d*.37)*h],
      ["C", .91*w, (.33 + d*.49)*h, .91*w, (.52 + d*.45)*h, w - 1, (.50 + d*.46)*h]
    ];
    // Mask the lower part of the sun before drawing the first contour.
    if (i === 0) layers.push(scene.path([...ridge, ["L", w - 1, .82*h], ["L", w*.10, .82*h], ["Z"]],
      0, 0, w, h, { fill: "#203047" }));
    layers.push(scene.path(ridge, 0, 0, w, h, {
      stroke: "#9DECCE" + Math.round(235 - 159*d).toString(16), border: 1.38
    }));
  }
  return layers;
}

/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { router, state, event } = ctx;
  const t = (cn, tw, en) => ctx.t({ "zh-CN": cn, "zh-TW": tw, en });
  const labels = {
    home: t("启动", "啟動", "Play"), find: t("找模组", "找模組", "Find mods"),
    jobs: t("任务", "工作", "Tasks"), prefs: t("偏好", "偏好", "Preferences")
  };
  const all = ctx.instances.list();
  const selected = ctx.instances.current();
  const id = event.id || "";
  const previous = router.current();
  if (Object.hasOwn(labels, id) && id !== previous) router.go(id);
  if (id === "back") router.back();
  // Each slot resolves to the original opaque ID even after a list reorders.
  const choice = state.cards?.[id];
  if (id.startsWith("pick.") && choice && ctx.instances.get(choice)) ctx.instances.select(choice);
  if (id === "launch" && selected?.id === state.current && selected && !selected.running) ctx.game.launch();
  if (id === "new" || id === "create") ctx.navigate("create");
  if (id === "import") ctx.navigate("import");
  if (id === "manage") ctx.navigate("overview");
  if (id === "mods") ctx.navigate("mods");
  if (id === "settings") ctx.navigate("settings");
  if (id === "tasks") ctx.navigate("tasks");
  if (id.startsWith("cancel.") && choice && ctx.tasks.get(choice)?.status === "running") ctx.tasks.cancel(choice);
  if (id.startsWith("project.") && choice && state.hits?.some(item => item.id === choice)) ctx.catalog.open(choice);
  if (id.startsWith("palette.")) {
    const key = id.slice(8);
    if (key === "dark" || key === "light" || key === "oled" || key === "system") ctx.settings.setTheme(key);
  }
  if (id === "adaptive" && typeof event.value === "boolean") ctx.settings.setAdaptive(event.value);
  const page = router.current();
  state.cards = {};
  if (page === "find" && (id === "search" || id === "query" || (event.type === "refresh" && state.hits))) {
    const query = (ctx.form.query ?? state.query ?? "").trim();
    if ([...query].length <= 96) {
      state.query = query;
      try {
        const result = await ctx.catalog.search(query, { limit: 6, sort: query ? "relevance" : "downloads" });
        state.hits = result.items.map(({ id, title, summary, downloads }) => ({ id, title, summary, downloads }));
        state.error = "";
      } catch (error) { state.error = error.code || "network_error"; }
    } else state.error = "invalid_argument";
  }

  // Keep content legible in tall previews and arrange the real desktop in two columns.
  const ratio = ctx.window.width / Math.max(1, ctx.window.height);
  const stack = ratio < 1.24;
  const W = stack ? 560 : Math.round(Math.min(1500, Math.max(870, ctx.window.width, ratio * 530)));
  const H = stack ? Math.min(1200, Math.max(858, Math.round(W / ratio))) :
    Math.min(900, Math.max(530, Math.round(W / ratio)));
  const gap = stack ? 20 : Math.round(W * .04), top = stack ? 124 : 106;
  const width = W - 2 * gap, height = H - top - gap;
  const dark = ctx.theme !== "light";
  const bg = dark ? ctx.theme === "oled" ? "#000000" : "#101B28" : "#F4F5F3";
  const panel = dark ? "#18283A" : "#FFFFFF", edge = dark ? "#30405B" : "#D9E2E6";
  const ink = dark ? "#EFF8FF" : "#1C2C45", muted = dark ? "#A8BBD3" : "#56657D";
  const accent = dark ? "#97E5CA" : "#086F5B", pale = dark ? "#234947" : "#E3F6ED";
  const clear = "#00000000";
  const running = t("正在运行", "執行中", "Running");
  const create = t("新建实例", "新增實例", "New instance");
  const version = instance => instance.mcVersion + "  ·  " + (instance.loader || "Vanilla");
  const tidy = v => [...String(v).replace(/[\x00-\x1f\x7f-\x9f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/gu, " ")].slice(0, 199).join("");
  const text = (label, x, y, w, h, size = 16, color = ink, weight = 500) =>
    scene.text(tidy(label), x, y, w, h, { size, color, weight });
  const box = (x, y, w, h) => scene.box(x, y, w, h, { fill: panel, radius: 16, stroke: edge, border: 1 });
  const button = (key, label, x, y, w, h, style = {}) =>
    scene.button(key, label, x, y, w, h, { fill: panel, color: ink, stroke: edge, border: 1, radius: 12, size: 15, ...style });
  const quiet = { fill: clear, border: 0, color: accent };
  const primary = { fill: accent, color: dark ? "#14293A" : "#FFFFFF", border: 0 };

  function pagination(index, total, y, w) {
    return total > 1 ? [
      button("less", "←", 20, y, 60, 34, { enabled: index > 0 }),
      scene.text((index + 1) + " / " + total, 80, y, w - 160, 34, { align: "center", color: muted, size: 14 }),
      button("more", "→", w - 80, y, 60, 34, { enabled: index + 1 < total })
    ] : [];
  }
  function offset(key, total) {
    const change = id === "more" ? 1 : id === "less" ? -1 : 0;
    return state[key] = Math.max(0, Math.min(total - 1, (state[key] || 0) + change));
  }
  function home() {
    const left = stack ? width : Math.round(width * .59), right = stack ? width : width - left - 24;
    const artH = stack ? 236 : Math.min(382, Math.round(height * .69));
    const libraryH = stack ? height - artH - 96 : height;
    const title = selected ? selected.name : t("从这里开始", "從這裡開始", "Start here");
    const info = selected ? version(selected) : t("新建或导入整合包", "新增或匯入整合包", "Create or import a pack");
    const size = Math.max(3, Math.min(6, Math.floor((libraryH - 120) / 60)));
    if (state.current !== selected?.id || size !== state.size) {
      state.index = Math.floor(all.findIndex(i => i.id === selected?.id) / size);
    }
    state.current = selected?.id;
    state.size = size;
    const pages = Math.ceil(all.length / size), index = offset("index", pages);
    const row = Math.min(76, Math.floor((libraryH - (pages > 1 ? 120 : 76)) / size));
    const cards = all.slice(index * size, (index + 1) * size).map((item, i) => {
      const current = item.id === selected?.id;
      const key = "pick." + i;
      state.cards[key] = item.id;
      const y = 66 + i * row, cy = y + (row - 5) / 2;
      return [
        button(key, tidy(item.name).trim() || "Minecraft", 14, y, right - 28, row - 5,
          { enabled: !current, fill: current ? pale : clear, color: clear, border: 0 }),
        scene.box(26, cy - 18, 36, 36, { fill: current ? "#AEECD6" : "#FFE7AB", radius: 10 }),
        scene.path([["M",1,6],["L",10,1],["L",19,6],["L",19,16],["L",10,21],["L",1,16],["Z"],
          ["M",1,6],["L",10,11],["L",19,6],["M",10,11],["L",10,21]], 34, cy - 11, 20, 22,
          { stroke: current ? "#096751" : "#915B13", border: 1.7 }),
        text(item.name, 74, cy - 22, right - 132, 24, 16, current ? accent : ink, 640),
        text((item.running ? running + "  ·  " : "") + version(item), 74, cy + 1, right - 132, 21, 13, muted),
        current ? scene.polyline([[right-46,cy],[right-41,cy+5],[right-31,cy-7]], { stroke: accent, border: 2 })
          : scene.polyline([[right-43,cy-6],[right-37,cy],[right-43,cy+6]], { stroke: muted, border: 1.8 })
      ];
    });
    const panelH = pages > 1 ? libraryH : Math.min(libraryH, 84 + row * Math.max(1, cards.length));
    const library = [box(0, 0, right, panelH),
      text(t("实例库", "實例庫", "Library"), 24, 13, right - 166, 44, 21, ink, 700),
      button("create", "＋ " + create, right - 152, 15, 142, 40, quiet),
      cards.length ? cards : text(t("还没有实例", "尚無實例", "No instances yet"), 24, 76, right - 48, 34, 15, muted),
      pagination(index, pages, libraryH - 48, right)];
    const act = ctx.tasks.active()[0];
    const sw = (left - 20) / 3, sy = artH + 16;
    return [
      scene.box(0, 0, left, artH, { fill: "#203047", radius: 17 }),
      landscape(left, artH),
      text(t("当前实例", "目前實例", "Selected instance"), 32, artH * .13, left * .54, 24, 14, "#B8F5DF", 650),
      text(title, 30, artH * .24, left * .53, 55, Math.min(43, left * .087), "#FFFFFF", 750),
      text(info, 32, artH * .24 + 53, left * .51, 27, 15, "#DEE8FC"),
      button(selected ? "launch" : "new", selected?.running ? running : selected ? t("启动游戏", "啟動遊戲", "Launch game") : create,
        32, artH - 78, 178, 48, { fill: "#B8F6DF", color: "#14312F", size: 17, enabled: !selected?.running, border: 0 }),
      selected && !selected.running && scene.polygon([[47,artH - 61],[47,artH - 47],[58,artH - 54]], { stroke: "#14312F", border: 1.8 }),
      button("manage", t("实例概览", "實例概覽", "Overview"), 0, sy, sw, 54, { enabled: !!selected }),
      button("mods", t("管理模组", "管理模組", "Manage mods"), sw + 10, sy, sw, 54, { enabled: !!selected }),
      button("import", t("导入", "匯入", "Import"), 2*sw + 20, sy, sw, 54),
      !stack && act && height - sy > 111 ? [
        text(act.title, 5, sy + 68, left - 132, 25, 14),
        text(act.speed || running, left - 124, sy + 68, 120, 25, 13, muted),
        act.percent === null ? null : scene.progress(act.percent / 100, 5, sy + 101, left - 10, 5, { color: accent, track: edge })
      ] : null,
      scene.group(stack ? 0 : left + 24, stack ? artH + 96 : 0, library)
    ];
  }

  function find() {
    const hint = t("输入模组名", "輸入模組名稱", "Mod name");
    const query = ctx.form.query ?? state.query ?? "";
    const empty = t("输入关键词后搜索，留空查看热门模组。", "輸入關鍵字後搜尋，留空查看熱門模組。",
      "Search by name or leave blank for popular mods.");
    const cols = stack ? 1 : 2;
    const w = (width - 48 - (cols - 1) * 12) / cols;
    const row = Math.floor((height - 150) / (6 / cols));
    const results = state.hits?.map((item, i) => {
      const key = "project." + i;
      state.cards[key] = item.id;
      const x = 24 + (i % cols) * (w + 12), y = 132 + Math.floor(i / cols) * row;
      return [
        button(key, tidy(item.title).trim() || "Modrinth", x, y, w, row - 10, { color: clear, fill: bg, border: 0 }),
        text(item.title, x + 18, y + 9, w - 146, 30, 17, ink, 650),
        text("↓ " + item.downloads, x + w - 115, y + 9, 106, 30, 13, accent),
        text(item.summary, x + 18, y + 36, w - 36, 25, 14, muted)
      ];
    });
    const message = state.error ? t("搜索未完成", "未完成搜尋", "Search failed") + " · " + state.error :
      !state.hits ? empty : t("未找到相关模组", "找不到相關模組", "No matches");
    return [
      box(0, 0, width, height), text(labels.find + "     /     Modrinth", 24, 15, width - 48, 38, 21, ink, 660),
      scene.input("query", hint, 24, 65, width - 182, 46, { value: query, color: ink, fill: bg, stroke: edge }),
      button("search", t("搜索", "搜尋", "Search"), width - 144, 65, 120, 46, primary),
      results?.length && !state.error ? results : text(message, 24, 140, width - 48, 40, 16, muted)
    ];
  }

  function jobs() {
    const tasks = ctx.tasks.list();
    const perPage = Math.max(3, Math.floor((height - 146) / 74));
    const pages = Math.ceil(tasks.length / perPage), first = offset("jobs", pages);
    const cards = tasks.slice(first * perPage, (first + 1) * perPage).map((task, i) => {
      const key = "cancel." + i;
      state.cards[key] = task.id;
      const y = 76 + i * 74;
      const status = task.status === "completed" ? t("已完成", "已完成", "Finished") :
        task.status === "failed" ? t("失败", "失敗", "Failed") : task.speed || running;
      return [
        text(task.title, 24, y, width - 325, 34, 16, ink, 650),
        text(status, width - 289, y, 155, 34, 14, muted),
        task.percent === null ? null : scene.progress(task.percent / 100, 24, y + 40, width - 166, 6, { color: accent, track: edge }),
        task.status === "running" ? button(key, t("取消", "取消", "Cancel"), width - 114, y, 90, 40) : null
      ];
    });
    return [box(0, 0, width, height), text(labels.jobs, 24, 15, width - 220, 40, 21, ink, 660),
      button("tasks", t("任务中心", "工作中心", "Task center"), width - 180, 16, 156, 40, quiet),
      cards.length ? cards : text(t("暂无任务", "沒有工作", "No tasks"), 24, 78, width - 48, 40, 16, muted),
      pagination(first, pages, height - 55, width)];
  }

  function prefs() {
    const settings = ctx.settings.get();
    const choices = { system: t("跟随系统", "跟隨系統", "System"), light: t("浅色", "淺色", "Light"),
      dark: t("深色", "深色", "Dark"), oled: "OLED" };
    const size = (width - 84) / 4;
    return [
      box(0, 0, width, height), text(labels.prefs, 24, 14, width - 214, 40, 21, ink, 660),
      button("settings", t("全部设置", "全部設定", "All settings"), width - 174, 14, 150, 40, quiet),
      text(t("主题", "佈景主題", "Theme"), 24, 78, width - 48, 30, 15, muted),
      Object.entries(choices).map(([key, label], i) => button("palette." + key, label, 24 + i * (size + 12),
        120, size, 54, settings.theme === key ? primary : {})),
      scene.toggle("adaptive", t("自适应布局", "自適應配置", "Adaptive layout"), settings.adaptive,
        24, 200, width - 48, 54, { fill: bg, color: ink, stroke: accent }),
      text(t("更改偏好需要在启动器中确认。", "變更偏好需要在啟動器中確認。", "Confirm preference changes in Lumina."),
        24, 282, width - 48, 26, 15, muted),
      text(t("在「管理」中点「还原首页」可保留外观。", "在「管理」中按「還原首頁」可保留外觀。", "In Manage, choose Reset home to keep your style."),
        24, 310, width - 48, 26, 15, muted)
    ];
  }

  const nav = stack ? 0 : Math.round((W - 460) / 2);
  const row = stack ? 58 : 17;
  const tabs = Object.entries(labels).map(([key, label], i) =>
    button(key, label, nav + 8 + i * (stack ? 137 : 115), row, stack ? 128 : 108, 40,
      { color: page === key ? accent : muted, fill: page === key ? pale : clear, radius: 20, border: 0 }));
  return ui.scene([
    scene.box(0, 0, W, stack ? 108 : 74, { fill: panel }),
    scene.line(0, stack ? 108 : 74, W, stack ? 108 : 74, { stroke: edge, border: 1 }),
    scene.polygon([[gap, 47], [gap + 10, 27], [gap + 17, 39], [gap + 24, 26], [gap + 34, 47]], { stroke: accent, border: 3 }),
    text(ctx.extension.name, gap + 46, 17, 142, 40, 21, ink, 700),
    tabs,
    button("back", "←  " + t("返回", "返回", "Back"), W - gap - 90, 17, 90, 40, { ...quiet, color: muted, enabled: router.canGoBack() }),
    scene.group(gap, top, router.render({ home, find, jobs, prefs }))
  ], { width: W, height: H, background: bg, play: page });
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
