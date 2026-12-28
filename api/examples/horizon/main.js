// MIT · Emberfall. All host calls stay here. Drawing and motion live in lib/.
lumina.on("open", (_, ctx) => ctx.router.reset());
lumina.register("enter", distance => lumina.use("horizon.spring").enter(distance));

/** @param {LuminaContext} ctx */
async function main(ctx) {
  const { router, state, event } = ctx;
  const t = (cn, tw, en) => ctx.t({ "zh-CN": cn, "zh-TW": tw, en });
  const english = ctx.locale === "en";
  const labels = {
    library: t("实例库", "實例庫", "Instances"),
    find: t("资源", "資源", "Browse"),
    jobs: t("任务", "工作", "Tasks"),
    prefs: t("设置", "設定", "Settings")
  };
  const kinds = {
    mod: t("模组", "模組", "Mods"), modpack: t("整合包", "模組包", "Modpacks"),
    resourcepack: t("资源包", "資源包", "Resources"), shader: t("光影", "光影", "Shaders")
  };
  const themes = {
    system: t("跟随系统", "跟隨系統", "System"), light: t("浅色", "淺色", "Light"),
    dark: t("深色", "深色", "Dark"), oled: "OLED"
  };
  const selected = ctx.instances.current();
  const all = ctx.instances.list();
  const id = event.id || "";
  const choice = state.cards?.[id];
  if (id === "home") router.reset();
  if (id === "back" && !router.back()) router.reset();
  if (id === "view") state.scenery = !state.scenery;
  if (Object.hasOwn(labels, id) && id !== router.current()) router.go(id);
  if (id.startsWith("pick.") && choice && ctx.instances.get(choice)) {
    if (choice !== selected?.id) ctx.instances.select(choice);
    router.reset();
  }
  if (id === "launch" && selected && selected.id === state.current && !selected.running) ctx.game.launch();
  if (id === "new" || id === "create") ctx.navigate("create");
  if (id === "import") ctx.navigate("import");
  if (id === "manage" && selected) ctx.navigate("overview");
  if (id === "mods" && selected) ctx.navigate("mods");
  if (id === "settings") ctx.navigate("settings");
  if (id === "tasks") ctx.navigate("tasks");
  if (id.startsWith("cancel.") && choice && ctx.tasks.get(choice)?.status === "running") ctx.tasks.cancel(choice);
  if (id.startsWith("palette.")) {
    const key = id.slice(8);
    if (key === "dark" || key === "light" || key === "oled" || key === "system") ctx.settings.setTheme(key);
  }
  if (typeof event.value === "boolean") {
    if (id === "adaptive") ctx.settings.setAdaptive(event.value);
    if (id === "remember") ctx.settings.setRememberSize(event.value);
    if (id === "tray") ctx.settings.setMinimizeToTray(event.value);
  }
  const page = router.current();
  if (page !== "home") state.scenery = false;
  state.cards = {};
  if (!Object.hasOwn(kinds, state.kind)) state.kind = "mod";
  if (page === "find") {
    const category = id.slice(5);
    if (id.startsWith("kind.") && Object.hasOwn(kinds, category) && state.kind !== category) {
      state.kind = category;
      state.hits = null;
      state.error = "";
    }
    if (id.startsWith("project.") && choice && state.hits?.some(item => item.id === choice))
      ctx.catalog.open(choice, state.kind);
    // A tab change, a resize and an animation produce no catalog traffic.
    const step = id === "more" ? 1 : id === "less" ? -1 : 0;
    const resume = !!state.hits && (step !== 0 || event.type === "refresh");
    if (id === "search" || id === "query" || resume) {
      const query = (resume ? state.query : ctx.form.query ?? state.query ?? "").trim();
      const offset = resume ? Math.max(0, Math.min(10000, state.offset + step*4)) : 0;
      state.query = query;
      if ([...query].length > 96) state.error = "invalid_argument";
      else try {
        const data = await ctx.catalog.search(query, { type: state.kind, limit: 4, offset, sort: query ? "relevance" : "downloads" });
        state.hits = data.items.map(({ id, title, summary, downloads }) => ({ id, title, summary, downloads }));
        state.total = data.total;
        state.offset = data.offset;
        state.error = "";
      } catch (error) { state.error = error.code || "network_error"; }
    }
  }

  const { icon, breeze } = lumina.use("ember.ink");
  const ratio = ctx.window.width / Math.max(1, ctx.window.height);
  const narrow = ratio < 1.16 || ctx.window.width < 630 && ratio < 1.35;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
  const W = Math.round(narrow ? clamp(Math.max(458, ratio*674), 458, 880)
    : clamp(Math.max(838, ratio*562, Math.min(1350, ctx.window.width)), 838, 1920));
  const H = Math.round(clamp(W / ratio, narrow ? 660 : 552, 1200));
  const compact = W < 630;
  const clear = "#00000000", white = "#FFFCF8", peach = "#FFE2AE", muted = "#E0D6DA";
  const accent = "#FFC389", ink = "#391A21", line = "#FFF1D930";
  const dark = "#170F23";
  const clean = value => [...String(value).replace(/[\x00-\x1f\x7f-\x9f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/gu, " ")]
    .slice(0, 199).join("").trim();
  /** @param {"left"|"center"|"right"} [align] */
  const caption = (text, x, y, w, h, size = 16, color = white, weight = 500, align = "left") =>
    scene.text(clean(text), x, y, w, h, { color, size, weight, align });
  const button = (key, text, x, y, w, h, options = {}) =>
    scene.button(key, text, x, y, w, h, { color: white, size: 15, fill: "#FFFFFF12", radius: 14, ...options });
  const hit = (key, text, x, y, w, h, radius, enabled = true) =>
    button(key, text, x, y, w, h, { fill: clear, color: clear, radius, enabled });
  const mainButton = { fill: peach, color: ink, weight: 660 };
  const active = ctx.tasks.summary().running;
  const running = t("运行中", "執行中", "Running");
  const create = t("新建实例", "新增實例", "New instance");
  const load = t("导入", "匯入", "Import");
  const version = ins => [ins.mcVersion, !ins.loader || ins.loader === "Vanilla" ? t("原版", "原版", "Vanilla") : ins.loader].join("    /    ");
  const unit = word => [...word].reduce((sum, c) => sum + (c.codePointAt(0) > 255 ? 1 : /[MW]/.test(c) ? .96 : .59), 0);
  const screen = page === "home";
  const outer = Math.round(compact ? 24 : clamp(W*.0444,34,72));
  const top = Math.round(compact ? 23 : clamp(H*.0525,26,50));
  const menuW = compact ? 184 : english ? 356 : 308;
  const menuX = W-outer-menuW;
  const slot = (menuW-12)/3;

  function menu() {
    const back = t("返回", "返回", "Back");
    const brand = screen ? ctx.extension.name : back;
    const links = ["find","jobs","prefs"].map((key,i) => {
      const cx = menuX+6+slot*(i+.5);
      const span = compact ? 0 : Math.ceil(unit(labels[key])*15);
      const on = page === key;
      const color = on ? peach : white;
      return [
        on && scene.box(cx-slot/2+1,top+6,slot-2,38,{ fill:"#FFFFFF1D", radius:19 }),
        i && !on && page !== (i === 1 ? "find" : "jobs") ? scene.box(cx-slot/2,top+16,1,18,{fill:line}) : null,
        icon(key, cx-(compact ? 0 : span/2+4),top+25,20,color),
        !compact && caption(labels[key],cx+14-span/2,top,span+9,50,15,color,600),
        key === "jobs" && active > 0 && scene.circle(cx+(compact ? 11 : span/2+19),top+15,3.1,{fill:"#FFB677"}),
        hit(key,labels[key],cx-slot/2,top+4,slot,42,21)
      ];
    });
    return [
      screen ? [
        icon("gate",outer+18,top+26,38,white),
        scene.circle(outer+18,top+31,3.9,{fill:"#FFC27E"})
      ] : icon("back",outer+13,top+25,24,white),
      caption(brand,outer+(screen ? 46 : 34),top,menuX-outer-55,50,screen ? 22 : 16,white,screen ? 690 : 540),
      !screen && hit("back",back,outer-9,top+2,120,46,21),
      scene.image("menu",menuX,top,menuW,50,{fit:"fill"}),
      links
    ];
  }

  function home() {
    const x = Math.round(compact ? 32 : W*.0593);
    const y = Math.round(H-(compact ? 66 : clamp(H*.122,60,100))-64);
    const w = compact ? W-2*x : Math.max(385,Math.min(W*.47,670));
    const primary = selected ? "launch" : all.length ? "library" : "new";
    const label = selected?.running ? running : selected ? t("启动游戏","啟動遊戲","Play") :
      all.length ? t("选择实例","選擇實例","Select instance") : create;
    const more = primary === "launch" ? t("切换实例","切換實例","Switch") : load;
    const title = selected ? clean(selected.name) || "Minecraft" : t("开始冒险","開始冒險","Get started");
    const info = selected ? version(selected) : t("从实例库选择或导入整合包","從實例庫選擇或匯入模組包","Choose an instance or import a pack");
    const font = Math.floor(clamp((w-12)/unit(title),32,compact ? 57 : 66));
    const px = Math.min(200, Math.floor((w-15)*.56)), sx = x+px+16, sw = Math.min(162,w-px-16);
    const lensX = W-outer-54, lensY = compact ? top+72 : H-outer-54;
    const toggle = state.scenery ? t("显示控件","顯示控制項","Show controls") : t("欣赏风景","欣賞風景","Hide controls");
    const view = [
      scene.image("lens",lensX,lensY,54,54,{fit:"fill"}),
      icon("frame",lensX+27,lensY+27,23,white),
      hit("view",toggle,lensX,lensY,54,54,27)
    ];
    if (state.scenery) return view;
    state.current = selected?.id ?? "";
    const play = [
      scene.box(x+4,y+6,px-8,63,{radius:27,fill:"#19071740"}),
      scene.image("play",x,y,px,64,{fit:"fill"}),
      selected?.running && scene.box(x+3,y+3,px-6,58,{fill:"#4A282343",radius:25}),
      !selected?.running && selected && icon("play", x+px/2-(english ? 32 : 53),y+32,23,ink),
      caption(label,x+(selected && !selected.running ? 23 : 0),y,px-(selected && !selected.running ? 17 : 0),64,
        english && !selected ? 17 : 20,ink,700,"center"),
      hit(primary,label,x,y,px,64,27,!selected?.running),
      scene.image("switch",sx,y,sw,64,{fit:"fill"}),
      icon(selected ? "layers" : "jobs",sx+sw/2-(english ? 35 : 43),y+32,21,white),
      caption(more,sx+21,y,sw-14,64,17,white,620,"center"),
      hit(selected ? "library" : "import",more,sx,y,sw,64,27)
    ];
    return [
      scene.animate([
        caption(title,x-3,y-64-font-10,w,font+18,font,white,700),
        icon("cube",x+11,y-39,22,peach),
        caption(info,x+34,y-56,w-34,34,18,"#FFF0DE",540)
      ],lumina.call("enter",15)),
      scene.animate(play,lumina.call("enter",10)), view
    ];
  }

  // The pane stays close to its contents even when the library is nearly empty.
  const pad = compact ? 21 : 32;
  const header = compact ? 80 : 84;
  const footer = 74;
  const items = page === "library" ? all.length : page === "jobs" ? ctx.tasks.list().length : 0;
  const maxW = page === "find" ? 890 : page === "prefs" ? 698 : 762;
  const span = Math.min(maxW,W-(compact ? 36 : 96));
  const left = Math.round((W-span)/2);
  const width = span-pad*2;
  const availableH = H-top-76-(compact ? 20 : 30);
  const idealH = page === "find" ? (width < 658 ? 596 : 468) : page === "prefs" ? 466 :
    header+Math.max(2,items)*80+(page === "library" ? footer : 0)+33;
  const room = Math.min(availableH,idealH);
  const paneY = top+76+Math.round((availableH-room)*.4);
  const prev = t("上一页","上一頁","Previous");
  const next = t("下一页","下一頁","Next");
  function paging(index, count, y = room-56) {
    return count > 1 ? [
      button("less",prev,0,y,104,38,{enabled:index>0}),
      caption((index+1)+"   /   "+count,105,y,width-210,38,15,muted,500,"center"),
      button("more",next,width-104,y,104,38,{enabled:index+1<count})
    ] : [];
  }
  function list(key, items, reserve = 0) {
    const available = room-header-28-reserve;
    const size = Math.min(8, Math.max(2,Math.floor((available-(items.length*71 > available ? 52 : 0))/71)));
    const count = Math.ceil(items.length/size);
    const change = id === "more" ? 1 : id === "less" ? -1 : 0;
    const index = state[key] = clamp((state[key] || 0)+change,0,Math.max(0,count-1));
    const height = Math.min(84,Math.floor((available-(count>1 ? 52 : 0))/Math.max(2,Math.min(size,items.length))));
    return { items:items.slice(index*size,(index+1)*size),height,footer:paging(index,count,room-reserve-63) };
  }
  const heading = (label, side = false) => [
    caption(label,0,14,width-(side ? 140 : 0),51,compact ? 25 : 29,white,650),
    scene.box(0,header-12,width,1,{fill:line})
  ];
  function library() {
    const data = list("libraryPage",all,footer);
    const rows = data.items.map((item,i) => {
      const on = item.id === selected?.id;
      const key = "pick."+i;
      const label = clean(item.name) || "Minecraft";
      state.cards[key] = item.id;
      const row = data.height-6, center = row/2;
      return scene.group(0,header+i*data.height,[
        scene.box(0,0,width,row,{ fill:on ? "#FFCEA92C" : "#FFFFFF0B", radius:16 }),
        icon("cube",29,center,25,on ? accent : muted),
        caption(label,56,center-26,width-105,28,17,on ? peach : white,620),
        caption([version(item),item.running ? running : ""].filter(Boolean).join("   ·   "),56,center+1,width-105,23,14,muted),
        icon(on ? "yes" : "next",width-27,center,20,on ? accent : white),
        hit(key,label,0,0,width,row,16)
      ]);
    });
    const gap = 10, size = (width-2*gap)/3;
    const actions = [
      ["manage",t("实例概览","實例概覽","Overview")], ["mods",t("管理模组","管理模組","Mods")], ["import",load]
    ];
    return [
      heading(labels.library,true), button("create",create,width-135,20,135,40,mainButton),
      rows.length ? rows : caption(t("还没有实例","尚無實例","No instances yet"),0,header,width,60,18,muted),
      data.footer,
      actions.map(([key,label],i) => button(key,label,i*(size+gap),room-footer,size,46,{enabled:key==="import" || !!selected}))
    ];
  }

  function find() {
    const hint = t("搜索 Modrinth，留空看热门","搜尋 Modrinth，留空看熱門","Name or blank for popular");
    const query = ctx.form.query ?? state.query ?? "";
    const gap = 4, size = (width-gap*3)/4;
    const cols = width < 658 && room >= 495 ? 1 : 2;
    const start = header+116;
    const row = Math.floor((room-start-((state.total || 0)>4 ? 68 : 26))/(4/cols));
    const colW = (width-12*(cols-1))/cols;
    const count = Math.min(2501,Math.ceil((state.total || 0)/4));
    const message = state.error === "invalid_argument" ? t("关键词最多 96 个字符","關鍵字最多 96 個字元","Use at most 96 characters") :
      state.error ? t("搜索未完成","搜尋未完成","Search failed")+" · "+state.error :
      state.hits ? t("没有匹配的项目","找不到符合的專案","No matches") :
        t("点击搜索查看热门项目","按搜尋查看熱門專案","Search to see popular projects");
    const rows = state.hits?.map((item,i) => {
      const key = "project."+i;
      const title = clean(item.title) || "Modrinth";
      state.cards[key] = item.id;
      const hh = Math.min(row-7,100);
      const stat = item.downloads > 9999 ? (item.downloads/1000).toFixed(0)+"k" : String(item.downloads);
      return scene.group((i%cols)*(colW+12),start+Math.floor(i/cols)*row,[
        scene.box(0,0,colW,hh,{fill:"#FFFEFA12",radius:14}),
        caption(title,15,hh/2-24,colW-119,26,17,white,630),
        icon("jobs",colW-75,hh/2-10,15,accent),
        caption(stat,colW-64,hh/2-21,60,22,14,accent),
        caption(item.summary,15,hh/2+2,colW-30,23,14,muted),
        hit(key,title,0,0,colW,hh,14)
      ]);
    });
    return [
      heading("Modrinth"),
      Object.entries(kinds).map(([key,label],i) => button("kind."+key,label,i*(size+gap),header,size,40,
        {fill:state.kind===key ? "#FFFFFF23" : clear,color:state.kind===key ? peach : muted, size:compact && english ? 13 : 15})),
      scene.input("query",hint,0,header+52,width-106,46,{value:query,color:white,fill:"#0C08166B",radius:14,stroke:line,border:1,size:compact ? 14 : 16}),
      button("search",t("搜索","搜尋","Search"),width-96,header+52,96,46,mainButton),
      !state.error && rows?.length ? [rows,paging(Math.floor(state.offset/4),count)]
        : [icon("find",width/2,start+36,36,accent),caption(message,0,start+64,width,32,16,muted,500,"center")]
    ];
  }
  function jobs() {
    const data = list("jobsPage",ctx.tasks.list());
    const rows = data.items.map((task,i) => {
      const key = "cancel."+i;
      const status = task.status === "running" ? task.speed || running :
        task.status === "failed" ? t("失败","失敗","Failed") : t("已完成","已完成","Completed");
      state.cards[key] = task.id;
      const details = [status,task.size,task.percent === null ? "" : task.percent+"%"].filter(Boolean).join("    ·    ");
      const w = width-106;
      return scene.group(0,header+i*data.height,[
        caption(task.title,0,0,w,28,17,white,640),
        caption(details,0,29,w,21,14,muted),
        task.percent !== null && scene.progress(task.percent/100,0,54,w,4,{track:line,color:accent}),
        task.status === "running" && button(key,t("取消","取消","Cancel"),width-86,7,86,42)
      ]);
    });
    return [
      heading(labels.jobs,true),
      button("tasks",t("任务中心","工作中心","Task center"),width-136,20,136,40),
      rows.length ? rows : caption(t("暂无任务","沒有工作","No tasks"),0,header,width,50,17,muted),
      data.footer
    ];
  }
  function prefs() {
    const settings = ctx.settings.get();
    const size = (width-3*8)/4;
    const help = t("修改启动器偏好时需要确认。","修改啟動器偏好時需要確認。","Confirm preference changes in Lumina.");
    return [
      heading(labels.prefs,true),
      button("settings",t("全部设置","全部設定","All settings"),width-132,20,132,40),
      caption(t("启动器主题","啟動器佈景主題","Launcher theme"),0,header+4,width,27,16,muted),
      Object.entries(themes).map(([key,label],i) =>
        button("palette."+key,label,(size+8)*i,header+34,size,46,key===settings.theme ? mainButton : {})),
      [
        { key:"adaptive", text:t("自适应布局","自適應配置","Adaptive layout"), on:settings.adaptive },
        { key:"remember", text:t("记住窗口大小","記住視窗大小","Remember window size"), on:settings.rememberSize },
        { key:"tray", text:t("最小化到托盘","最小化到系統匣","Minimize to tray"), on:settings.minimizeToTray }
      ].map(({ key, text, on }, i) => scene.toggle(key,text,on,0,header+95+i*51,width,45,
        { fill:"#FFFFFF12",color:white,stroke:"#BE613D",radius:14 })),
      caption(help,0,room-76,width,24,14,muted),
      caption(t("管理 → 还原首页可退出枫渡。","管理 → 還原首頁可離開楓渡。","In Manage, choose Reset home to exit."),0,room-51,width,24,14,muted)
    ];
  }

  const art = t("夕阳映照枫林、水门和远处的楼阁","夕陽映照楓林、水門和遠處的樓閣","A gate, maples and a hilltop pagoda at sunset");
  return ui.scene([
    scene.image("dusk",0,0,W,H,{fit:"cover",alt:art}),
    screen ? breeze(W,H) : scene.box(0,0,W,H,{fill:"#150D22A6"}),
    narrow && screen && !state.scenery && scene.box(0,0,W,H,{fill:"#24132536"}),
    !state.scenery && menu(),
    screen ? home() : [
      scene.image("frost",left,paneY,span,room,{fit:"fill"}),
      scene.group(left+pad,paneY,router.render({ library,find,jobs,prefs }))
    ]
  ], {width:W,height:H,background:dark,play:state.scenery ? "view" : page});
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
