// MIT · Emberfall. All host calls stay here. Drawing and motion live in lib/.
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
  const addMods = t("添加模组", "新增模組", "Add mods");
  const installed = t("已装模组", "已裝模組", "Installed mods");
  const noInstance = t("先选择一个实例", "請先選取實例", "Select an instance first");

  // Host routes and local tabs have independent histories. Resizing must keep the active tab.
  const entry = ctx.app.page;
  const entering = event.type === "open" || state.entry !== entry;
  if (entering) {
    state.entry = entry;
    state.scenery = false;
    state.cards = {};
    state.gameTab = false;
    router.reset(entry === "settings" ? "prefs" : entry === "mods" || entry === "modSearch" ? entry : "home");
  }
  const id = event.type === "action" && !entering ? event.id : "";
  const choice = state.cards?.[id];
  if (id === "home") router.reset();
  if (id === "back" && !router.back()) {
    if (entry === "modSearch" && selected) ctx.navigate("mods");
    else if (entry !== "community" && entry !== "home") ctx.navigate("home");
    else router.reset();
  }
  if (id === "view") state.scenery = !state.scenery;
  if (Object.hasOwn(labels, id) && id !== router.current()) router.go(id);
  if (id.startsWith("pick.") && choice && ctx.instances.get(choice)) {
    if (choice !== selected?.id) ctx.instances.select(choice);
    if (entry === "mods" || entry === "modSearch") router.reset(entry);
    else router.reset();
  }
  // A popup targets the instance from the last rendered row, even after a reorder.
  if (id.startsWith("overview.") && choice && choice === selected?.id) ctx.navigate("overview");
  if (id.startsWith("pin.") && choice && ctx.instances.get(choice)) {
    if (ctx.storage.get("pinned") === choice) ctx.storage.delete("pinned");
    else ctx.storage.set("pinned", choice);
    state.libraryPage = 0;
  }
  if (id === "launch" && selected && selected.id === state.current && !selected.running) ctx.game.launch();
  if (id === "new" || id === "create") ctx.navigate("create");
  if (id === "import") ctx.navigate("import");
  if (id === "manage" && selected) ctx.navigate("overview");
  if (id === "mods" && selected) ctx.navigate("mods");
  if (id === "addMods" && selected) ctx.navigate("modSearch");
  if (id === "tasks") ctx.navigate("tasks");
  if (id.startsWith("cancel.") && choice && ctx.tasks.get(choice)?.status === "running") ctx.tasks.cancel(choice);

  const page = router.current();
  if (page === "prefs") ctx.observe("settings");
  if (page === "mods") ctx.observe("instances", "mods");
  if (page === "jobs") ctx.observe("tasks");
  if (page === "prefs") {
    if (id === "gameTab" || id === "launcherTab") state.gameTab = id === "gameTab";
    if (id.startsWith("palette.")) {
      const key = id.slice(8);
      if (key === "dark" || key === "light" || key === "oled" || key === "system") ctx.settings.setTheme(key);
    }
    if (typeof event.value === "boolean") {
      if (id === "adaptive") ctx.settings.setAdaptive(event.value);
      if (id === "remember") ctx.settings.setRememberSize(event.value);
      if (id === "tray") ctx.settings.setMinimizeToTray(event.value);
      if (id === "fullscreen") ctx.settings.setFullscreen(event.value);
      if (id === "lightning") ctx.settings.setHideLightning(event.value);
    }
    if (typeof event.value === "number") {
      if (id === "fov") ctx.settings.setFov(30 + Math.round(event.value * 80));
      if (id === "blur") ctx.settings.setMenuBlur(Math.round(event.value * 10));
    }
  }

  if (page !== "home") state.scenery = false;
  state.cards = {};
  const scoped = page === "modSearch";
  const inputId = scoped ? "modQuery" : "query";
  const versionKey = selected ? JSON.stringify([selected.id, selected.mcVersion, selected.loader]) : "";
  if (scoped && state.compatible?.instance !== versionKey)
    state.compatible = { instance: versionKey, kind: "mod" };
  const search = scoped ? state.compatible : state;
  if (!Object.hasOwn(kinds, search.kind)) search.kind = "mod";

  // Search only on submit, explicit paging or refresh. The instance route adds compatible filters.
  const filters = {};
  if (scoped && selected) {
    if (/^[a-zA-Z0-9][a-zA-Z0-9._+-]{0,63}$/.test(selected.mcVersion))
      filters.gameVersion = selected.mcVersion;
    const loader = selected.loader.toLowerCase().replace(/neo[\s_-]+forge/, "neoforge")
      .match(/\b(neoforge|forge|fabric|quilt|liteloader|rift)\b/)?.[1];
    if (loader) filters.loader = loader;
  }
  if (page === "find" || scoped && selected) {
    const category = id.slice(5);
    if (!scoped && id.startsWith("kind.") && Object.hasOwn(kinds, category) && search.kind !== category) {
      search.kind = category;
      search.hits = null;
      search.error = "";
    }
    if (id.startsWith("project.") && choice && search.hits?.some(item => item.id === choice))
      ctx.catalog.open(choice, search.kind);
    const step = id === "more" ? 1 : id === "less" ? -1 : 0;
    const resume = !!search.hits && (step !== 0 || event.type === "refresh");
    if (id === "search" || id === inputId || resume) {
      const query = (resume ? search.query : ctx.form[inputId] ?? search.query ?? "").trim();
      const offset = resume ? Math.max(0, Math.min(10000, search.offset + step*4)) : 0;
      search.query = query;
      if ([...query].length > 96) search.error = "invalid_argument";
      else try {
        const data = await ctx.catalog.search(query, {
          type: search.kind, ...filters, limit: 4, offset, sort: query ? "relevance" : "downloads"
        });
        search.hits = data.items.map(({ id, title, summary, downloads }) => ({ id, title, summary, downloads }));
        search.total = data.total;
        search.offset = data.offset;
        search.error = "";
      } catch (error) { search.error = error.code || "network_error"; }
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
  // The original home artwork is fixed. Only the resizable content pane needs live glass.
  const soft = {
    fill: "#FFF0DE13", stroke: "#FFF1DF45", border: 1,
    backdrop: { kind: "liquid", tint: "#461E331A", range: 6, refraction: .86, highlight: .42, blur: 3, follow: true }
  };
  const glyph = (item, x, y, size) =>
    scene.instanceIcon(item.id, x-size/2, y-size/2, size, size, { alt: clean(item.name) || "Minecraft" });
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
  const maxW = page === "find" || scoped ? 890 : page === "mods" ? 824 : page === "prefs" ? 698 : 762;
  const span = Math.min(maxW,W-(compact ? 36 : 96));
  const left = Math.round((W-span)/2);
  const width = span-pad*2;
  const availableH = H-top-76-(compact ? 20 : 30);
  const idealH = page === "find" || scoped ? (width < 658 ? 596 : 486) : page === "mods" ? 554 : page === "prefs" ? 480 :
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
    const pinned = ctx.storage.get("pinned", "");
    const first = pinned && all.find(item => item.id === pinned);
    const ordered = first ? [first, ...all.filter(item => item !== first)] : all;
    const data = list("libraryPage",ordered,footer);

    // Position the trigger in the row. Everything inside uses panel-local coordinates.
    function actionsFor(item, i, center, label, on, fixed) {
      const go = (on ? "overview." : "pick.more.") + i, pin = "pin." + i;
      state.cards[go] = state.cards[pin] = item.id;
      const action = on ? t("实例概览","實例概覽","Overview") : t("切换到此实例","切換到此實例","Switch instance");
      const order = fixed ? t("取消置顶","取消置頂","Unpin") : t("置顶实例","置頂實例","Pin to top");
      const name = t("实例操作","實例操作","Instance actions");
      const x = width-28, y = center;
      const option = (key, symbol, text, top) => [
        icon(symbol,27,top+20,18,peach),
        caption(text,48,top,129,40,15,white,560),
        hit(key,text,7,top,174,40,12)
      ];
      return [
        scene.circle(x,y,18,{fill:on ? "#FFE4C017" : "#FFF9EE0D"}),
        [-7,0,7].map(dx => scene.circle(x+dx,y,1.85,{fill:on ? peach : white})),
        scene.popover("actions."+state.libraryPage+"."+i+(fixed?".p":""),x-21,y-21,42,42,{
          alt:clean(name+" · "+label), trigger:"hover", placement:compact ? "bottom" : "left", gap:6,
          width:188, height:98, radius:18, fill:"#251724F5", stroke:"#FFEBCF50", border:1,
          layers:[
            option(go,on?"cube":"next",action,6),
            scene.box(18,48,152,1,{fill:line}),
            option(pin,"pin",order,52)
          ]
        })
      ];
    }

    const rows = data.items.map((item,i) => {
      const on = item.id === selected?.id;
      const fixed = item.id === pinned;
      const key = "pick."+i;
      const label = clean(item.name) || "Minecraft";
      state.cards[key] = item.id;
      const row = data.height-6, center = row/2;
      const copyWidth = width-147;
      return scene.group(0,header+i*data.height,[
        scene.box(0,0,width,row,{ fill:on ? "#FFCEA92C" : "#FFFFFF0B", radius:16 }),
        glyph(item,29,center,28),
        fixed && icon("pin",64,center-12,15,peach),
        caption(label,fixed ? 78 : 56,center-26,copyWidth-(fixed?22:0),28,17,on ? peach : white,620),
        caption([version(item),item.running ? running : ""].filter(Boolean).join("   ·   "),56,center+1,copyWidth,23,14,muted),
        on && icon("yes",width-70,center,20,accent),
        hit(key,label,0,0,width-52,row,16),
        actionsFor(item,i,center,label,on,fixed)
      ]);
    });
    const gap = 10, size = (width-2*gap)/3;
    const actions = [
      ["manage",t("实例概览","實例概覽","Overview")], ["mods",t("管理模组","管理模組","Mods")], ["import",load]
    ];
    // This is the launcher’s account control. Visible only in the instance switcher.
    // Its anchored menu and context binding follow the badge, without an action ID.
    const titleW = Math.ceil(unit(labels.library) * (compact ? 25 : 29)) + 18;
    const iconOnly = ctx.window.width < 900;
    const badgeW = iconOnly ? 44 : Math.min(216, width-titleW-155);
    const account = t("账号菜单","帳號選單","Account menu");
    return [
      heading(labels.library,true),
      scene.account(titleW,18,badgeW,44,{
        content:iconOnly ? "icon" : "auto", alt:account, color:white, size:15, weight:580,
        radius:22, stroke:"#FFE9CB46", border:1, fill:"#FFEED511",
        backdrop:{kind:"liquid",tint:"#4C23333A",blur:2.4,range:6,
          refraction:1.05,highlight:.58,shadow:.14,protection:.52,follow:true}
      }),
      button("create",create,width-135,20,135,40,mainButton),
      rows.length ? rows : caption(t("还没有实例","尚無實例","No instances yet"),0,header,width,60,18,muted),
      data.footer,
      actions.map(([key,label],i) => button(key,label,i*(size+gap),room-footer,size,46,{enabled:key==="import" || !!selected}))
    ];
  }

  // Cache the visible rows across resizes and refresh after changes to the selected instance or its mods.
  const modSize = clamp(Math.floor((room-194)/68), 2, 6);
  if (page === "mods" && selected) {
    const same = state.modList?.instance === versionKey;
    if (!same) state.modList = { instance: versionKey, query: "", index: 0, rows: [] };
    const list = state.modList;
    const filter = id === "modFilter" || id === "filter";
    const step = id === "more" ? 1 : id === "less" ? -1 : 0;
    const enabled = event.value;
    const toggle = same && id.startsWith("change.") && typeof enabled === "boolean" &&
      !selected.running && choice;
    if (filter) {
      list.query = [...(ctx.form.modFilter ?? "").trim()].slice(0, 96).join("");
      list.index = 0;
    }
    if (entering || state.previous !== page || !same || filter || step || toggle ||
        list.pending || list.size !== modSize || event.type === "refresh" || event.type === "change" || id === "retry") {
      list.pending = false;
      list.size = modSize;
      try {
        /** @type {LuminaMod[]} */
        const files = await ctx.mods.list();
        if (toggle && typeof enabled === "boolean") {
          const file = files.find(m => m.name === choice);
          if (file && file.enabled !== enabled && /\.jar(?:\.disabled)?$/i.test(file.name)) {
            ctx.mods.setEnabled(file.name, enabled);
            list.pending = true;
          }
        }
        const needle = list.query.toLowerCase();
        const matches = files.filter(m => !needle ||
          [m.title, m.name].some(value => value?.toLowerCase().includes(needle)));
        list.total = files.length;
        list.matches = matches.length;
        list.count = Math.ceil(matches.length/modSize);
        list.index = clamp(list.index+step, 0, Math.max(0,list.count-1));
        list.rows = matches.slice(list.index*modSize, (list.index+1)*modSize).map(item => ({
          name:item.name, enabled:item.enabled, bytes:item.bytes, title:clean(item.title ?? ""),
          version:clean(item.version ?? ""), pinned:!!item.pinned, update:!!item.updateAvailable
        }));
        list.error = "";
      } catch (error) {
        list.rows = [];
        list.error = error.code || "read_error";
      }
    }
  }
  state.previous = page;

  function emptyInstance(title) {
    return [
      heading(title), caption(noInstance,0,header+46,width,45,20,white,600,"center"),
      button("library",labels.library,width/2-88,header+112,176,48,mainButton)
    ];
  }
  function mods() {
    if (!selected) return emptyInstance(installed);
    const data = state.modList;
    const actionW = compact ? 106 : 126;
    const title = compact ? kinds.mod : installed;
    const head = [
      caption(title,0,14,width-actionW-10,51,compact ? 23 : 28,white,650),
      button("addMods",addMods,width-actionW,20,actionW,40,mainButton),
      scene.box(0,header-12,width,1,{fill:line})
    ];
    if (data.error) return [
      head,
      caption(t("未能读取模组","無法讀取模組","Could not read mods")+" · "+data.error,
        0,header+40,width,42,17,peach,600,"center"),
      button("retry",t("再试一次","再試一次","Try again"),width/2-80,header+104,160,44,soft)
    ];
    const blocked = !!selected.running;
    const name = clean(selected.name) || "Minecraft";
    const count = data.query ? data.matches+" / "+data.total : String(data.total);
    const filterW = Math.min(270, width*.4);
    const label = t("筛选模组","篩選模組","Filter mods");
    const total = count + t(" 个模组"," 個模組",data.total === 1 ? " mod" : " mods");
    const info = [selected.running ? running : total, !compact && selected.mcVersion, !compact && selected.loader].filter(Boolean).join("   ·   ");
    const pitch = clamp(Math.floor((room-195)/modSize),68,81);
    const rows = data.rows.map((item,i) => {
      const key = "change."+i;
      state.cards[key] = item.name;
      const name = item.title || item.name.replace(/\.jar(?:\.disabled)?$/i,"");
      const enabled = item.enabled;
      const color = enabled ? peach : muted;
      const details = [
        item.version && (item.version.startsWith("v") ? item.version : "v"+item.version),
        item.bytes !== null && ctx.format.bytes(item.bytes),
        item.pinned && t("已固定","已釘選","Pinned"),
        item.update && t("有更新","可更新","Update available")
      ].filter(Boolean).join("   ·   ") || item.name;
      const available = width-(compact ? 155 : 198);
      const status = enabled ? t(compact?"开":"已启用",compact?"開":"已啟用","On") : t(compact?"关":"已停用",compact?"關":"已停用","Off");
      return scene.group(0,142+i*pitch+Math.round((pitch-68)/2),[
        scene.box(0,0,width,61,{fill:enabled ? "#FFECDC13" : "#11082443",radius:15}),
        scene.box(12,12,37,37,{fill:enabled ? "#FFAE5E1D" : "#FFFFFF0D",radius:11}),
        icon(item.update ? "jobs" : item.pinned ? "pin" : "layers",30.5,30.5,21,item.update ? "#FFAC76" : color),
        caption(name,61,5,available,26,16,enabled ? white : muted,620),
        caption(details,61,31,available,22,13,muted),
        scene.toggle(key,status,enabled,width-(compact ? 91 : 129),10,compact ? 83 : 119,41,
          {fill:clear,color,stroke:"#BF6136",radius:13,size:14,
           enabled:!blocked && /\.jar(?:\.disabled)?$/i.test(item.name)})
      ]);
    });
    return [
      head, glyph(selected,18,header+20,30),
      caption(name,42,header-1,width-filterW-136,23,15,white,620),
      caption(info,42,header+22,width-filterW-136,20,13,muted),
      scene.input("modFilter",label,width-filterW-82,header,filterW,42,
        {value:ctx.form.modFilter ?? data.query,fill:"#120D216B",color:white,stroke:line,border:1,radius:13,size:14}),
      button("filter",t("筛选","篩選","Filter"),width-74,header,74,42,soft),
      rows.length ? rows : caption(data.query
        ? t("没有匹配的模组","沒有符合的模組","No matching mods")
        : t("当前实例尚无模组","目前實例尚無模組","No mods in this instance"),
        0,header+102,width,44,18,muted,540,"center"),
      paging(data.index,data.count)
    ];
  }

  function find() {
    if (scoped && !selected) return emptyInstance(addMods);
    const hint = t("搜索 Modrinth，留空看热门","搜尋 Modrinth，留空看熱門","Name or blank for popular");
    const query = ctx.form[inputId] ?? search.query ?? "";
    const gap = 4, size = (width-gap*3)/4;
    const cols = width < 658 && room >= 495 ? 1 : 2;
    const start = header+116;
    const row = Math.floor((room-start-((search.total || 0)>4 ? 68 : 26))/(4/cols));
    const colW = (width-12*(cols-1))/cols;
    const count = Math.min(2501,Math.ceil((search.total || 0)/4));
    const message = search.error === "invalid_argument" ? t("关键词最多 96 个字符","關鍵字最多 96 個字元","Use at most 96 characters") :
      search.error ? t("搜索未完成","搜尋未完成","Search failed")+" · "+search.error :
      search.hits ? t("没有匹配的项目","找不到符合的專案","No matches") :
        t("点击搜索查看热门项目","按搜尋查看熱門專案","Search to see popular projects");
    const rows = search.hits?.map((item,i) => {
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
      scoped && selected ? [
        heading(addMods),
        glyph(selected,18,header+19,32),
        caption(clean(selected.name) || "Minecraft",46,header-2,width-50,23,16,white,620),
        caption(["Modrinth",filters.gameVersion,filters.loader].filter(Boolean).join("   ·   "),
          46,header+21,width-50,20,14,peach)
      ] : heading("Modrinth"),
      !scoped && Object.entries(kinds).map(([key,label],i) => button("kind."+key,label,i*(size+gap),header,size,40,
        {fill:search.kind===key ? "#FFFFFF23" : clear,color:search.kind===key ? peach : muted, size:compact && english ? 13 : 15})),
      scene.input(inputId,hint,0,header+52,width-106,46,{value:query,color:white,fill:"#0C08166B",radius:14,stroke:line,border:1,size:compact ? 14 : 16}),
      button("search",t("搜索","搜尋","Search"),width-96,header+52,96,46,mainButton),
      !search.error && rows?.length ? [rows,paging(Math.floor(search.offset/4),count)]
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
    const game = state.gameTab;
    const toggle = (key, label, checked, y) => scene.toggle(key,label,checked,0,y,width,43,
      { fill:"#FFFFFF12",color:white,stroke:"#BE613D",radius:14 });
    const head = [
      heading(labels.prefs),
      [
        button("launcherTab",t("启动器","啟動器","Launcher"),0,header,(width-8)/2,38,!game ? mainButton : soft),
        button("gameTab",t("游戏画面","遊戲畫面","Game visuals"),(width+8)/2,header,(width-8)/2,38,game ? mainButton : soft)
      ]
    ];
    if (game) {
      const slider = (key, label, value, start, steps, y) => [
        caption(label,0,y,compact ? 100 : 155,40,15,white,550),
        scene.slider(key,label,(value-start)/steps,compact ? 105 : 163,y,
          width-(compact ? 161 : 221),40,{steps,stroke:accent,color:white}),
        caption(String(value),width-49,y,47,40,16,peach,650,"right")
      ];
      return [
        head,
        toggle("fullscreen",t("全屏游戏","全螢幕遊戲","Fullscreen"),!!settings.fullscreen,header+53),
        toggle("lightning",t("隐藏闪电闪光","隱藏閃電閃光","Hide lightning flashes"),!!settings.hideLightning,header+103),
        slider("fov",t("视野","視野","Field of view"),settings.fov,30,80,header+158),
        slider("blur",t("菜单模糊","選單模糊","Menu blur"),settings.menuBlur,0,10,header+207),
        caption(t("游戏画面预设适用于首次启动的实例。","遊戲畫面預設適用於首次啟動的實例。","Game presets apply on first launch."),0,room-47,width,26,14,muted)
      ];
    }
    const base = header + 51;
    return [
      head,
      Object.entries(themes).map(([key,label],i) =>
        button("palette."+key,label,(size+8)*i,base,size,42,
          { ...(key===settings.theme ? mainButton : {}), size:compact ? 13 : 15 })),
      toggle("adaptive",t("自适应布局","自適應配置","Adaptive layout"),settings.adaptive,base+64),
      toggle("remember",t("记住窗口大小","記住視窗大小","Remember window size"),settings.rememberSize,base+113),
      toggle("tray",t("最小化到托盘","最小化到系統匣","Minimize to tray"),settings.minimizeToTray,base+162),
      caption(t("选择「跟随系统」可自动切换深浅色。","選取「跟隨系統」可自動切換淺色與深色。","System follows your device’s light or dark appearance."),0,room-47,width,26,14,muted)
    ];
  }

  const art = t("夕阳映照枫林、水门和远处的楼阁","夕陽映照楓林、水門和遠處的樓閣","A gate, maples and a hilltop pagoda at sunset");
  return ui.scene([
    scene.image("dusk",0,0,W,H,{fit:"cover",alt:art}),
    screen ? breeze(W,H) : scene.box(0,0,W,H,{fill:"#150D226C"}),
    narrow && screen && !state.scenery && scene.box(0,0,W,H,{fill:"#24132536"}),
    !state.scenery && menu(),
    screen ? home() : [
      scene.box(left,paneY,span,room,{
        radius:28, fill:"#2212261A", stroke:"#FFE7D11B", border:1,
        backdrop:{kind:"liquid",tint:"#2313274D",blur:7.5,range:9,refraction:1.14,highlight:.66,shadow:.28,protection:.64}
      }),
      scene.group(left+pad,paneY,router.render({ library, find, jobs, prefs, mods, modSearch:find }))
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
