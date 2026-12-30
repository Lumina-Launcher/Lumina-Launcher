// Lumina API 1 · MIT. Approximate native materials in an isolated developer preview.
// The Slint host owns the actual layout, gesture routing, sampling and accessibility.
import { CONTRACT, PART_STATES } from "./contract.mjs";
import { mountMotion } from "./motion-preview.mjs";

const ns = "http://www.w3.org/2000/svg";
const clamp = (n, max, fallback) => Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : fallback;
const color = (v, fallback) => typeof v === "string" && /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(v) ? v : fallback;
const svg = (parent, tag, attributes) => {
  const el = parent.ownerDocument.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  parent.append(el);
  return el;
};
const add = (parent, tag, name, text) => {
  const el = parent.ownerDocument.createElement(tag);
  el.className = name;
  if (text != null) el.textContent = text;
  parent.append(el);
  return el;
};

export function wallpaperRect(width, height, imageWidth, imageHeight, { fit = "cover", alignX = .5, alignY = .5, zoom = 1 }) {
  const ratio = (fit === "contain" ? Math.min : Math.max)(width / imageWidth, height / imageHeight);
  const w = zoom * (fit === "fill" ? width : imageWidth * ratio);
  const h = zoom * (fit === "fill" ? height : imageHeight * ratio);
  return { x: (width - w) * alignX, y: (height - h) * alignY, width: w, height: h };
}

export function materialStyle(appearance, page, name, dark, state = {}) {
  const bar = ["titleBar", "statusBar", "rail"].includes(name);
  const large = bar || name === "panel" || name === "card";
  const hero = name === "hero", line = name === "divider", primary = name === "primaryButton";
  const corner = appearance.radius ?? 12;
  const style = {};
  // Resolve the complete global cascade first, then the active page cascade.
  for (const source of [appearance, appearance.pages?.[page]]) {
    if (!source) continue;
    Object.assign(style, source.material);
    for (const key of PART_STATES) {
      if (key === "normal" || state[key]) Object.assign(style, source.parts?.[name]?.[key]);
    }
  }
  const kind = style.kind ?? (large ? "frosted" : line ? "clear" : "liquid");
  const liquid = kind === "liquid";
  const tone = (day, night) => dark ? night : day;
  const base = primary ? tone("#DA4804CA", "#FF9A45D5") : line ? tone("#FFFFFF6D", "#D7F5FF42")
    : hero ? tone("#E4F6FF15", "#06152B31") : name === "panel" ? tone("#EEFAFFC5", "#091928C8")
    : name === "card" ? tone("#F1FAFFAA", "#0C2035B6") : large ? tone("#F4FBFF64", "#0C1B328A")
    : kind === "clear" ? tone("#E5F8FF0D", "#0B172820") : tone("#E6FAFF55", "#132F4859");
  return {
    kind, blur: kind === "frosted" ? 10 : !liquid ? 0 : hero ? .7 : 2.8, range: hero ? 10 : large ? 4 : 5,
    refraction: liquid ? .95 : 0, shadow: hero ? .24 : line || large ? 0 : .12,
    highlight: line || kind === "solid" ? 0 : state.hover || state.selected ? .9 : large ? .32 : .67,
    protection: primary ? 0 : .75, follow: liquid && !large,
    radius: bar || line ? 0 : name === "account" ? 18 : name === "version" ? 10
      : primary || name === "button" || name === "input" ? corner * 2 / 3 : corner,
    tint: kind === "solid" ? base.slice(0, 7) : base, ...style
  };
}

// Red and green encode the normal of a rounded rectangle. The flat center
// stays neutral. This generates an offset map, never a copy of the backdrop.
function lensMap(doc, width, height, radius, range) {
  const canvas = doc.createElement("canvas");
  const scale = Math.min(1, 768 / width, 512 / height);
  const w = canvas.width = Math.ceil(width * scale);
  const h = canvas.height = Math.ceil(height * scale);
  const ctx = canvas.getContext("2d");
  const data = ctx.createImageData(w, h);
  const r = Math.min(radius, width / 2, height / 2);
  for (let row = 0, i = 0; row < h; row++) {
    const y = ((row + .5) / h - .5) * height;
    const dy = Math.abs(y) - height / 2 + r;
    for (let col = 0; col < w; col++, i += 4) {
      const x = ((col + .5) / w - .5) * width;
      const dx = Math.abs(x) - width / 2 + r;
      const a = Math.max(dx, 0), b = Math.max(dy, 0);
      const length = Math.sqrt(a * a + b * b);
      const depth = r - length - Math.min(0, Math.max(dx, dy));
      const gain = 127 * Math.max(0, 1 - Math.max(depth, 0) / range) ** 2;
      data.data[i] = 128 - gain * Math.sign(x) * (length ? a / length : Number(dx >= dy));
      data.data[i + 1] = 128 - gain * Math.sign(y) * (length ? b / length : Number(dy > dx));
      data.data[i + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  return canvas.toDataURL();
}

let nextLens = 0;
export function createMaterials(root, { theme, reducedMotion }) {
  const dark = theme !== "light";
  let defs, observer;
  const lenses = new WeakMap();
  function update(node) {
    const lens = lenses.get(node);
    const { kind, radius, range, refraction } = lens;
    const w = node.offsetWidth, h = node.offsetHeight;
    const size = Math.min(range, w / 2, h / 2);
    if (kind !== "liquid" || !refraction || size < 1) {
      node.style.removeProperty("--lg-lens");
      return;
    }
    if (!lens.filter) {
      defs ??= svg(root, "svg", { width: 0, height: 0, class: "lg-defs", "aria-hidden": "true" });
      lens.id = "lumina-lens-" + ++nextLens;
      lens.filter = svg(defs, "filter", { id: lens.id, x: 0, y: 0, width: "100%", height: "100%",
        "color-interpolation-filters": "sRGB" });
      lens.map = svg(lens.filter, "feImage", { result: "normals", preserveAspectRatio: "none" });
      lens.offset = svg(lens.filter, "feDisplacementMap", { in: "SourceGraphic", in2: "normals", xChannelSelector: "R", yChannelSelector: "G" });
    }
    const signature = [w, h, radius, size].join(":");
    if (signature !== lens.signature) {
      // Percentage lengths can resolve against the hidden SVG viewport. An
      // empty map would shift the entire card instead of refracting the rim.
      lens.map.setAttribute("width", w);
      lens.map.setAttribute("height", h);
      lens.map.setAttribute("href", lensMap(node.ownerDocument, w, h, radius, size));
      lens.signature = signature;
    }
    lens.offset.setAttribute("scale", Math.min(size, 18) * refraction * 2);
    node.style.setProperty("--lg-lens", "url(#" + lens.id + ")");
  }

  function attach(node, resolve, { stroke, fill, ink } = {}) {
    const state = {};
    const lens = {};
    lenses.set(node, lens);
    node.classList.add("lg-material");
    if (stroke) node.style.setProperty("--lg-border", stroke);
    if (fill) node.style.setProperty("--lg-fill", color(fill, "transparent"));
    function paint() {
      state.selected = node.getAttribute("aria-pressed") === "true" || node.classList.contains("lg-expanded");
      state.disabled = node.disabled;
      const style = resolve(state);
      const kind = style.kind;
      const base = color(style.tint, "#00000000");
      const alpha = (base.length === 9 ? parseInt(base.slice(7), 16) : 255) + (state.disabled ? 48 : state.pressed ? 13 : 0);
      const tint = base.slice(0, 7) + Math.min(255, alpha).toString(16).padStart(2, "0");
      const radius = clamp(style.radius, 600, 0);
      const blur = kind === "solid" ? 0 : clamp(style.blur, 32, 0);
      const shadow = clamp(style.shadow, 1, 0);
      const highlight = clamp(style.highlight, 1, 0);
      const protection = clamp(style.protection, 1, 0);
      const hex = color(ink, dark ? "#FFFFFF" : "#16212E");
      const lightInk = parseInt(hex.slice(1, 3), 16) + 2 * parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16) > 512;
      const glow = lightInk ? "7 19 35" : "249 252 255";
      const css = node.style;
      css.setProperty("--lg-tint", tint);
      css.setProperty("--lg-blur", blur + "px");
      css.setProperty("--lg-gleam", String(highlight));
      css.setProperty("--lg-shade", String(shadow));
      css.setProperty("--lg-guard", "rgb(" + glow + " / " + (protection * .78) + ")");
      css.setProperty("--lg-light", String(reducedMotion ? 0 : state.pressed ? .025 : state.hover ? .11 : 0));
      css.borderRadius = radius + "px";
      lens.follow = !reducedMotion && style.follow === true;
      Object.assign(lens, { kind, radius, range: clamp(style.range, 64, 0), refraction: clamp(style.refraction, 2, 0) });
      update(node);
    }
    for (const [event, key, value] of [["pointerenter", "hover", true], ["pointerdown", "pressed", true],
      ["pointerup", "pressed", false], ["focusin", "focus", true], ["focusout", "focus", false]]) {
      node.addEventListener(event, () => { state[key] = value; paint(); });
    }
    node.addEventListener("pointerleave", () => { state.pressed = state.hover = false; paint(); });
    node.addEventListener("pointercancel", () => { state.pressed = false; paint(); });
    node.addEventListener("pointermove", event => {
      if (!lens.follow) return;
      const rect = node.getBoundingClientRect();
      node.style.setProperty("--lg-x", (event.clientX - rect.left) / rect.width * 100 + "%");
      node.style.setProperty("--lg-y", (event.clientY - rect.top) / rect.height * 100 + "%");
    });
    observer ??= new ResizeObserver(entries => entries.forEach(entry => update(entry.target)));
    observer.observe(node);
    paint();
    return paint;
  }
  return { attach, disconnect: () => { observer?.disconnect(); defs?.remove(); } };
}

// Neutral stand-ins, with no account data or file access.
// These labels and placeholder portraits stay in the preview renderer. The
// extension worker only receives opaque slot IDs and two state flags.
export const previewAccountNames = Object.freeze(["Alex", "Kai", "Mira"]);
const portraits = [
  ["#B9D3D6", "#526581", "#F2B98D", "#823F29"],
  ["#DAD0F4", "#424358", "#B67851", "#302526"],
  ["#BEDEAF", "#426F5B", "#EAB391", "#A25132"]
];
// The Slint icon atlas is not shipped with the standalone SDK.
const cubeColors = {
  grass: ["#91D477", "#88624C", "#674733"], dirt: ["#BD8867", "#845944", "#6C4832"],
  stone: ["#D0D2D3", "#9C9FA8", "#787D83"], cobblestone: ["#BDBFC0", "#7C7F7A", "#60645F"],
  oak_planks: ["#E9CF92", "#C0975C", "#89603C"], sand: ["#FDE8A7", "#D9C578", "#B1965A"],
  snow: ["#F9FFFF", "#C2D8EE", "#A8BDDE"], copper: ["#FFA377", "#CA6947", "#955334"],
  amethyst: ["#E2B1FA", "#9D6CB8", "#5D4E96"], redstone: ["#EE4343", "#BF2525", "#8A1717"],
  gold: ["#FFF49A", "#F7C535", "#DEA12D"], command: ["#FFCF8A", "#DB9066", "#BC6943"],
  lantern: ["#FFD362", "#F19D27", "#DD581A"], basalt: ["#887F8B", "#62585E", "#4A4958"],
  creeper: ["#7CC369", "#55A14B", "#438143"], zombie: ["#9DB17A", "#61894D", "#456634"],
  skeleton: ["#E4E2E4", "#BFBEBE", "#9C9B99"], spider: ["#70695E", "#544C39", "#3D3428"],
  enderman: ["#493F5D", "#30293D", "#211D2B"], pig: ["#FCB5C4", "#E9879B", "#D6788C"],
  cow: ["#E8DED1", "#8A614B", "#4F372B"], sheep: ["#FAF9F5", "#D5C4BA", "#AEA79F"],
  fabric: ["#F2D6BA", "#B28B73", "#745644"], anvil: ["#8D9199", "#62626D", "#444750"],
  neoforge: ["#FFC789", "#E18B46", "#964424"], quilt: ["#CDA8E4", "#967FC0", "#7751AB"]
};
export function hostImage(node, layer, index = 0) {
  const account = layer.kind === "account";
  const size = Math.min(layer.width, layer.height);
  const icon = svg(node, "svg", { viewBox: "0 0 32 32", width: size, height: size, "aria-hidden": "true", class: "lg-icon" });
  const path = (d, fill) => svg(icon, "path", { d, fill });
  if (account) {
    const [sky, shirt, face, hair] = portraits[index % portraits.length];
    svg(icon, "rect", { width: 32, height: 32, rx: 7, fill: sky });
    path("M8 26V12H24V26H28V32H4V26Z", shirt);
    path("M8 6H24V23H19V26H13V23H8Z", face);
    path("M5 5H9V2H23V5H27V23H23V11H17V8H13V11H9V23H5Z", hair);
    path("M10 14H14V17H10ZM18 14H22V17H18Z", "#2D4444");
    if (layer.width > layer.height) add(node, "span", "lg-account-name", previewAccountNames[index % portraits.length]);
  } else {
    const palette = layer.icon?.slice(3);
    const [top, left, right] = Object.hasOwn(cubeColors, palette) ? cubeColors[palette] : [["#91D477", "#88624C", "#674733"], ["#F7D29A", "#D28F4B", "#9A562F"],
      ["#C3E9FF", "#5F94B3", "#345E87"], ["#E2B1FA", "#9D6CB8", "#5D4E96"]][index % 4];
    path("M16 1L30 8L16 15L2 8Z", top);
    path("M2 8L16 15V31L2 24Z", left);
    path("M16 15L30 8V24L16 31Z", right);
    path("M2 8L16 15V21L12 19V17L7 14.5V17L2 14Z", top);
    path("M16 15L30 8V13L25 15.5V18L20 20.5V17.5L16 19.5Z", left);
  }
  if (layer.alt) node.setAttribute("aria-label", layer.alt);
  if (!layer.alt && node.classList.contains("ln-layer") && (!account || layer.width <= layer.height))
    node.setAttribute("aria-hidden", "true");
}

const words = {
  ...CONTRACT.pages,
  window_move: ["移动窗口", "移動視窗", "Move window"],
  window_close: ["关闭窗口", "關閉視窗", "Close window"], window_minimize: ["最小化", "最小化", "Minimize"],
  manage: ["实例管理", "實例管理", "Instance"], detail: ["详情", "詳細資訊", "Details"],
  tasks: ["任务", "工作", "Tasks"], community: ["扩展页", "擴充功能頁", "Extension tab"],
  create: ["新建实例", "新增實例", "New instance"], import: ["导入", "匯入", "Import"],
  current: ["当前实例", "目前實例", "Current instance"], last: ["上次游玩", "上次遊玩", "Last played"],
  launch: ["启动游戏", "啟動遊戲", "Launch game"], root: ["打开目录", "開啟目錄", "Folder"],
  shaders: ["光影包", "光影套件", "Shaders"], packs: ["资源包", "資源包", "Resource packs"],
  camera: ["截图", "螢幕截圖", "Screenshots"], sample: ["模拟数据", "模擬資料", "Sample data"],
  rail: ["实例栏", "實例列", "Instances"], manager: ["扩展管理", "擴充功能管理", "Extension manager"],
  instances: ["实例", "實例", "Instances"], demoAccount: ["模拟账户", "模擬帳戶", "Demo"],
  centerList: ["实例垂直居中", "實例垂直置中", "Center instances vertically"],
  topList: ["实例从顶部排列", "實例從頂部排列", "Align instances to top"],
  select: ["选择实例", "選擇實例", "Select instance"], worlds: ["选择存档", "選擇存檔", "Choose world"],
  remove: ["删除", "刪除", "Remove"], folder: ["文件夹", "資料夾", "Folder"],
  more: ["更多实例", "更多實例", "More instances"], removePreview: ["仅模拟删除", "僅模擬刪除", "Simulate removal"],
  size: ["恢复窗口大小", "還原視窗大小", "Reset window size"], toggleRail: ["展开或收起实例栏", "展開或收合實例列", "Toggle instances"],
  cancel: ["取消", "取消", "Cancel"], self: ["本扩展", "本擴充功能", "This extension"],
  search: ["搜索", "搜尋", "Search"], close: ["返回", "返回", "Back"],
  coast: ["白石海岸", "白石海岸", "Chalk Coast"], ridge: ["秋日山谷", "秋日山谷", "Autumn Vale"],
  glacier: ["雪原", "雪原", "Glacier"], grove: ["紫藤林", "紫藤林", "Wisteria Grove"],
  memo: ["生存 · 海岸线建设", "生存 · 海岸線建設", "Survival · Coastal builds"],
  new: ["创造 · 建筑测试", "創造 · 建築測試", "Creative · Building tests"],
  simulated: ["已模拟", "已模擬", "Simulated"], invalid: ["无法解码 PNG", "無法解碼 PNG", "Cannot decode PNG"]
};
Object.assign(words, {
  emptyHome: ["首页 · 无实例", "首頁 · 無實例", "Home · No instances"],
  emptyTitle: ["还没有实例", "還沒有實例", "No instances yet"],
  emptyDescription: ["新建实例或导入整合包。", "新增實例或匯入整合包。", "Create an instance or import a modpack."],
  duplicate: ["复制", "複製", "Duplicate"], edit: ["编辑", "編輯", "Edit"],
  accountManage: ["管理账户", "管理帳戶", "Manage accounts"],
  modsRefresh: ["刷新", "重新整理", "Refresh"], selectAll: ["全选", "全選", "Select all"],
  sort: ["排序", "排序", "Sort"], filters: ["筛选", "篩選", "Filters"],
  modsBrowse: ["下载 Mod", "下載模組", "Browse mods"],
  settingsSubtitle: ["窗口、网络和 Java", "視窗、網路和 Java", "Window, network and Java"],
  saved: ["已保存", "已儲存", "Saved"], diagnostics: ["网络诊断", "網路診斷", "Diagnostics"],
  probe: ["测试线路", "測試線路", "Test routes"], report: ["保存报告", "儲存報告", "Save report"],
  javaDownload: ["下载 Java", "下載 Java", "Download Java"], javaImport: ["导入 Java", "匯入 Java", "Import Java"],
  javaRemove: ["移除 Java", "移除 Java", "Remove Java"]
});
export const routeLabel = (route, locale) => words[route]?.[locale === "zh-CN" ? 0 : locale === "zh-TW" ? 1 : 2] ?? route;
// Explicit native names reserve their positions on either side of the wildcard.
export function layoutItems(layout, group) {
  const defaults = CONTRACT.layout.rows[group];
  const order = layout?.rows?.[group] ?? ["*"];
  return order.flatMap(key => key === "*" ? defaults.filter(name => !order.includes(name)) : [key])
    .filter(key => !layout?.hide?.includes(key));
}
const instances = [
  ["coast", "1.21.1", "Fabric 0.16.14", "18:24"], ["ridge", "1.20.1", "Forge 47.3.0", "14:40"],
  ["glacier", "1.21.4", "NeoForge 21.4.5", "12:36"], ["grove", "1.21.5", "Vanilla", "08:16"]
];

// A fictional lightkeeper's lantern for the sampler. No account or game
// artwork is loaded from the launcher, even when a real wallpaper is used.
function sampleIcon(node, size, index) {
  if (index) return hostImage(node, { kind: "instanceIcon", width: size, height: size }, index);
  const mark = svg(node, "svg", { class: "lg-icon", width: size, height: size, viewBox: "0 0 24 24",
    "shape-rendering": "crispEdges", "aria-hidden": "true" });
  for (const [fill, d] of [
    ["#253244", "M10 1H14V2H15V6H13V7H11V6H9V2H10ZM11 3V5H13V3Z M7 8H10V6H14V8H17V10H19V12H18V20H19V22H17V23H7V22H5V20H6V12H5V10H7Z"],
    ["#67788B", "M10 1H13V2H10ZM9 3H10V5H9ZM7 8H13V9H7ZM5 10H12V11H5ZM5 20H10V21H5Z"],
    ["#AC582D", "M7 11H17V21H7Z"],
    ["#FB9034", "M8 12H16V20H8Z"],
    ["#FFCE66", "M8 13H15V19H8Z"],
    ["#FFF4B5", "M10 13H14V18H10Z"],
    ["#FFFFFF", "M10 14H12V17H10Z"],
    ["#613F34", "M7 11H8V18H7ZM16 11H17V20H16ZM8 20H16V21H8Z"]
  ]) svg(mark, "path", { fill, d, "fill-rule": "evenodd" });
}

export function wallpaper(root, localWallpaper, pkg, reduced, error, page) {
  const { background, motion } = pkg.appearance ?? {};
  const source = localWallpaper || pkg.wallpaper;
  if (!source || !background) return;
  const frame = add(root, "div", "lg-wall");
  const image = add(frame, "img", "lg-paper");
  image.onerror = () => {
    if (!root.isConnected || !root.contains(image)) return;
    image.hidden = true;
    error();
  };
  image.alt = "";
  image.src = "data:image/png;base64," + source;
  const fit = () => {
    if (!image.naturalWidth || !image.naturalHeight) return;
    const rect = wallpaperRect(root.clientWidth, root.clientHeight, image.naturalWidth, image.naturalHeight, background);
    Object.assign(frame.style, { left: rect.x + "px", top: rect.y + "px", width: rect.width + "px", height: rect.height + "px" });
  };
  const observer = new ResizeObserver(fit);
  observer.observe(root);
  image.onload = fit;
  fit();
  // Package decorations are aligned to one picture. Never place those
  // highlights on a replacement wallpaper chosen by the user.
  if (!motion || (localWallpaper && background.source === "package")) return observer;
  const playback = mountMotion(frame, image, pkg, { reduced, error, page });
  return { disconnect() { observer.disconnect(); playback.disconnect(); } };
}

// The scene rail and native theme sampler share the same mock interactions.
// Opening the list and revealing a row's quick tools are separate gestures.
let railSequence = 0;
export function createRail(root, { items, selected, locale, appearance = {}, bindings, surface, action, opened = false, layout, portable = false, arrangement }) {
  const t = key => routeLabel(key, locale);
  const config = appearance.instanceRail ?? {};
  const rail = add(root, "aside", "lg-rail");
  rail.setAttribute("aria-label", t("rail"));
  const paintRail = surface?.(rail, "rail");
  const listeners = new AbortController();
  let timer, trayTimer, pickTimer, expanded = false, centered = false, active = null;
  const rows = [];
  function button(parent, name, label, click, caption) {
    const node = add(parent, "button", name, caption);
    node.type = "button";
    node.setAttribute("aria-label", label);
    node.title = label;
    node.onclick = click;
    return node;
  }
  const shield = button(root, "lg-shield", t("close"), () => expand(false));
  const head = add(rail, "div", "lg-rail-head");
  const toggle = button(head, "lg-rail-toggle", t("toggleRail"), () => expand(!expanded));
  const cue = add(toggle, "span", "lg-rail-cue");
  const arrow = svg(cue, "svg", { viewBox: "0 0 16 16", width: 16, height: 16, "aria-hidden": "true" });
  svg(arrow, "path", { d: "M3 4L7 8L3 12 M8 4L12 8L8 12", stroke: "currentColor", fill: "none",
    "stroke-width": 1.4, "stroke-linecap": "round", "stroke-linejoin": "round" });
  surface?.(cue, "button");
  add(toggle, "strong", "lg-rail-title", t("instances"));
  add(toggle, "span", "lg-rail-count", String(items.length));
  function headerTool(key, d, action) {
    const tool = button(head, "lg-rail-tool", t(key), action);
    const icon = svg(tool, "svg", { viewBox: "0 0 24 24", width: 16, height: 16, fill: "none",
      stroke: "currentColor", "stroke-width": 1.6, "stroke-linecap": "round", "aria-hidden": "true" });
    svg(icon, "path", { d });
    return tool;
  }
  const alignment = headerTool("centerList", "M5 5H19M12 10V20M8 14L12 10L16 14", () => {
    centered = !centered;
    alignment.setAttribute("aria-pressed", String(centered));
    alignment.title = t(centered ? "topList" : "centerList");
    alignment.setAttribute("aria-label", alignment.title);
    showTray(null);
    measure();
  });
  alignment.setAttribute("aria-pressed", "false");
  if (arrangement && !arrangement.show("rail.toggle")) alignment.remove();
  if (!arrangement || arrangement.show("rail.create")) headerTool("create", "M4 12H20M12 4V20", () => action("create"));
  const list = add(rail, "div", "lg-rail-list");
  list.id = "lg-instances-" + ++railSequence;
  toggle.setAttribute("aria-controls", list.id);
  const more = button(rail, "lg-add", t("more"), () => expand(true), "…");
  more.setAttribute("aria-controls", list.id);
  surface?.(more, "instance");

  // Match the host's logical units. With too many instances the last slot
  // belongs to the ellipsis, and the selected row stays in view.
  function measure() {
    const h = rail.clientHeight;
    const lift = Math.min(12, Math.max(8, h * .02));
    const capacity = Math.max(1, Math.floor((h - 8) / 48));
    const overflow = items.length > capacity;
    const count = overflow ? capacity - 1 : items.length;
    const first = Math.max(0, Math.min(selected - count + 1, items.length - count));
    const stack = Math.max(0, Math.min(capacity, items.length) * 48 - 8);
    const start = centered ? Math.max(10, (h - stack) / 2 - lift) : 10;
    const inset = centered ? Math.max(0, (h - Math.max(0, items.length * 58 - 6)) / 2 - 58 - lift) : 0;
    rows.forEach(({ slot }, i) => { slot.hidden = !expanded && (i < first || i >= first + count); });
    list.style.paddingTop = (expanded ? inset : start) + "px";
    more.hidden = expanded || !overflow;
    more.style.top = start + count * 48 + "px";
    toggle.classList.toggle("lg-quiet", !expanded && (centered || overflow || h - stack - 10 < 96));
    toggle.style.top = expanded ? "" : (h + start + stack - 32) / 2 + "px";
  }

  function showTray(index) {
    clearTimeout(trayTimer);
    if (index !== null && !rows[index].tray.childElementCount) return;
    if (active === index) return;
    if (active !== null) {
      rows[active].tray.hidden = true;
      rows[active].node.setAttribute("aria-expanded", "false");
    }
    active = index;
    if (index !== null) {
      rows[index].tray.hidden = false;
      rows[index].node.setAttribute("aria-expanded", "true");
    }
  }
  function expand(open) {
    clearTimeout(timer);
    clearTimeout(pickTimer);
    showTray(null);
    expanded = open;
    rail.classList.toggle("lg-expanded", open);
    toggle.setAttribute("aria-expanded", String(open));
    shield.hidden = !open || config.overlay === "floating";
    layout?.(rail, open);
    measure();
    list.scrollTop = open ? Math.max(0, selected * 58 - (list.clientHeight - 52) / 2) : 0;
    if (open && root.ownerDocument.activeElement === more) toggle.focus({ preventScroll: true });
    paintRail?.();
  }
  function choose(index) {
    selected = index;
    rows.forEach(({ node, paint }, i) => {
      node.setAttribute("aria-pressed", String(i === selected));
      paint?.();
    });
    if (!expanded) measure();
  }
  function pick(index) {
    clearTimeout(timer);
    clearTimeout(pickTimer);
    if (expanded && config.collapse === "pick") pickTimer = setTimeout(() => expand(false), 500);
    if (selected !== index) {
      choose(index);
      action("select", index);
    }
  }
  function invoke(trigger, index) {
    const override = bindings?.instance?.[trigger];
    if (override === "toggleRail") return expand(!expanded);
    if (override && override !== "default") return action(override, index);
    if (trigger === "activate" && expanded) action("overview", index);
    else if (trigger === "context") {
      if (expanded) showTray(index);
      else expand(true);
    }
  }
  rail.onpointerenter = event => {
    clearTimeout(timer);
    if (event.pointerType !== "touch" && !expanded && config.expand === "hover") timer = setTimeout(() => expand(true), 220);
  };
  rail.onpointerleave = () => {
    clearTimeout(timer);
    if (expanded && config.collapse === "leave") timer = setTimeout(() => expand(false), 330);
  };
  rail.onpointerdown = () => clearTimeout(timer);
  rail.onclick = event => { if ((event.target === rail || event.target === list) && !expanded) expand(true); };
  rail.oncontextmenu = event => {
    if (!expanded && (event.target === rail || event.target === list)) { event.preventDefault(); expand(true); }
  };
  root.ownerDocument.addEventListener("pointerdown", event => {
    // Keep the modal shield mounted through pointerup so the same click
    // cannot hit a newly uncovered control in the scene.
    if (expanded && event.target !== shield && !rail.contains(event.target)) expand(false);
  }, { capture: true, signal: listeners.signal });
  root.ownerDocument.addEventListener("keydown", event => {
    if (event.key === "Escape" && expanded) {
      event.stopPropagation();
      expand(false);
      toggle.focus();
    }
  }, { capture: true, signal: listeners.signal });
  const icons = {
    mods: "M3 3H10V10H3Z M14 3H21V10H14Z M3 14H10V21H3Z M14 14H21V21H14Z",
    instanceSettings: "M3 5H21 M3 12H21 M3 19H21 M8 2V8 M16 9V15 M10 16V22",
    folder: "M2 6V4H10L13 7H22V20H2Z M3 10H21",
    remove: "M3 6H21 M9 6V3H15V6 M6 7L7 21H17L18 7 M10 10V17 M14 10V17"
  };
  const tools = arrangement ? arrangement.tools("instance.menu") :
    Object.keys(icons).filter(key => !portable || key !== "remove").map(key => ({ key, label: key === "instanceSettings" ? t("settings") : t(key) }));
  items.forEach(({ name, mcVersion, loader }, index) => {
    const slot = add(list, "div", "lg-slot");
    const node = button(slot, "lg-pick", name, () => pick(index));
    node.setAttribute("aria-expanded", "false");
    node.oncontextmenu = event => { event.preventDefault(); invoke("context", index); };
    node.onauxclick = event => { if (event.button === 1) invoke("middle", index); };
    node.ondblclick = event => { if (event.button === 0) invoke("activate", index); };
    if (portable) hostImage(node, { kind: "instanceIcon", width: 32, height: 32, alt: name }, index);
    else sampleIcon(node, 32, index);
    const label = add(node, "span", "lg-rail-text");
    add(label, "strong", "", name);
    add(label, "span", "lg-small", [mcVersion, loader].filter(Boolean).join(" · "));
    const tray = add(slot, "div", "lg-tray");
    tray.hidden = true;
    tray.id = list.id + "-tray-" + index;
    node.setAttribute("aria-controls", tray.id);
    tray.setAttribute("role", "group");
    tray.setAttribute("aria-label", name);
    if (arrangement) tray.classList.add("lg-layout-tray");
    for (const item of tools) {
      const key = item.key.replace(/^instance\./, "");
      const d = icons[key] ?? (key === "duplicate" ? "M8 8H20V20H8Z M16 7V4H4V16H7" : "M5 12H19M13 6L19 12L13 18");
      const tool = button(tray, "lg-rail-tool", item.label,
        () => arrangement ? item.run(index) : action(key === "remove" ? "removePreview" : key, index));
      if (item.disabled) tool.disabled = true;
      tool.dataset.tool = key;
      const mark = svg(tool, "svg", { viewBox: "0 0 24 24", width: 16, height: 16, fill: "none",
        stroke: "currentColor", "stroke-width": 1.7, "stroke-linejoin": "round", "aria-hidden": "true" });
      svg(mark, "path", { d });
      add(tool, "span", "", key === "mods" ? "Mod" : item.label);
    }
    rows.push({ slot, node, tray, paint: surface?.(node, "instance") });
    slot.onpointerenter = () => {
      if (!expanded) return;
      clearTimeout(trayTimer);
      if (active !== null) showTray(index);
      else trayTimer = setTimeout(() => showTray(index), 85);
    };
    slot.onpointerleave = () => {
      clearTimeout(trayTimer);
      if (active === index) trayTimer = setTimeout(() => showTray(null), 165);
    };
    slot.onfocusin = e => { if (expanded && e.target.matches(":focus-visible")) showTray(index); };
    slot.onfocusout = e => { if (!slot.contains(e.relatedTarget) && !slot.matches(":hover")) showTray(null); };
  });
  if (config.wheel !== "off") rail.onwheel = event => {
    if (items.length && Math.abs(event.deltaY) > Math.abs(event.deltaX) && !event.ctrlKey && !event.shiftKey
        && !event.altKey && !event.metaKey && (!expanded || config.wheel === "auto") &&
        (!expanded || head.contains(event.target) || (list.scrollHeight <= list.clientHeight
          && items.length * 58 + 56 <= list.clientHeight))) {
      event.preventDefault();
      pick(Math.min(items.length - 1, Math.max(0, selected + Math.sign(event.deltaY))));
    }
  };
  choose(selected);
  expand(opened);
  const sizing = new ResizeObserver(measure);
  sizing.observe(rail);
  return {
    get expanded() { return expanded; },
    toggle() { expand(!expanded); },
    fit() { layout?.(rail, expanded); measure(); },
    destroy() {
      clearTimeout(timer);
      clearTimeout(trayTimer);
      clearTimeout(pickTimer);
      sizing.disconnect();
      listeners.abort();
    }
  };
}

export function createAppearance(root, { go, select, notify, error }) {
  let materials, resize, rail, menuListeners, selected = 0;
  function reset(clearSelection = false) {
    if (clearSelection) selected = 0;
    rail?.destroy();
    rail = undefined;
    menuListeners?.abort();
    materials?.disconnect();
    resize?.disconnect();
    root.getAnimations({ subtree: true }).forEach(a => a.cancel());
    root.replaceChildren();
    root.hidden = true;
  }
  function render(pkg, { page, locale, theme, reducedMotion, localWallpaper, host }) {
    reset();
    root.hidden = false;
    const t = key => routeLabel(key, locale);
    const appearance = pkg.appearance ?? {};
    const bindings = pkg.contributes?.bindings;
    const layout = pkg.contributes?.layout ?? (host && {});
    const empty = page === "emptyHome";
    if (empty) page = "home";
    const show = key => !layout?.hide?.includes(key);
    const custom = group => layout?.rows?.[group] || CONTRACT.layout.rows[group].some(key => !show(key));
    const rows = empty ? [] : host?.instances ?? instances.map(([name, mcVersion, loader]) =>
      ({ name: t(name), mcVersion, loader }));
    selected = host ? Math.max(0, rows.findIndex(item => item.id === host.selected)) : Math.min(selected, Math.max(0, rows.length - 1));
    root.toggleAttribute("data-layout", !!layout);
    root.toggleAttribute("data-no-rail", !show("rail"));
    root.toggleAttribute("data-no-status", !["status.info", "status.version", "status.tasks"].some(show));
    const dark = theme !== "light";
    const reduced = reducedMotion || appearance.motionScale === 0;
    const palette = source => ({ ...(theme === "oled" && source?.dark), ...source?.[theme] });
    const tokens = { ...palette(appearance.palette), ...palette(appearance.pages?.[page]?.palette) };
    const accent = tokens.accent ?? (dark ? appearance.accentDark : appearance.accentLight) ?? "#E15B22";
    const ink = tokens.fg ?? (dark ? "#F6FAFF" : "#12273C");
    const muted = tokens.fg2 ?? tokens.fg3 ?? ink;
    root.style.setProperty("--lg-accent", accent);
    root.style.setProperty("--lg-ink", ink);
    root.style.setProperty("--lg-muted", muted);
    root.style.setProperty("--lg-focus", tokens.focus ?? accent);
    root.lang = locale;
    root.style.background = tokens.bg ?? (theme === "oled" ? "#000000" : dark ? "#172638" : "#E9EFF5");
    root.dataset.rail = appearance.railSide ?? "left";
    root.dataset.align = appearance.homeAlign ?? "center";
    resize = wallpaper(root, localWallpaper, pkg, reduced, () => error(t("invalid")), page);
    materials = createMaterials(root, { theme, reducedMotion: reduced });
    function surface(node, part) {
      node.dataset.part = part;
      const foreground = part === "primaryButton" ? tokens.accentFg ?? "#FFFFFF" : ink;
      if (part === "primaryButton") node.style.color = foreground;
      const scoped = appearance.pages?.[page];
      const glass = localWallpaper || pkg.wallpaper || appearance.material || appearance.parts || scoped?.material || scoped?.parts;
      const solid = { kind: "solid", tint: part === "primaryButton" ? accent : part === "divider" ? tokens.line :
        part === "input" ? tokens.inset : part === "button" ? tokens.elevated : tokens.surface };
      if (!solid.tint) delete solid.tint;
      const base = glass ? appearance : { radius: appearance.radius, material: solid };
      return materials.attach(node, state => materialStyle(base, page, part, dark, state), { ink: foreground });
    }
    function button(parent, key, action, name = "lg-action", part = "button") {
      const node = add(parent, "button", name, t(key));
      node.type = "button";
      node.onclick = action ?? (() => notify(t("simulated") + " · " + t(key)));
      if (part) surface(node, part);
      return node;
    }
    function bind(node, target) {
      const actions = bindings?.[target];
      if (!actions) return;
      function invoke(event, trigger) {
        const action = actions[trigger];
        if (!action || action === "default") return;
        event.preventDefault();
        if (action === "toggleRail") rail?.toggle();
        else if (action === "manager") notify(t("simulated") + " · " + t(action));
        else go(action);
      }
      node.oncontextmenu = event => invoke(event, "context");
      node.onauxclick = event => { if (event.button === 1) invoke(event, "middle"); };
      node.ondblclick = event => { if (event.button === 0) invoke(event, "activate"); };
      if (node.localName !== "button") {
        const trigger = ["activate", "context", "middle"].find(key => actions[key] && actions[key] !== "default");
        if (trigger) {
          node.tabIndex = 0;
          node.setAttribute("role", "button");
          node.onkeydown = event => {
            if (!event.repeat && (event.key === "Enter" || event.key === " ")) invoke(event, trigger);
          };
        }
      }
    }
    const labels = {
      "home.overview": "manage", "home.folder": "root", "home.shaderpacks": "shaders", "home.resourcepacks": "packs",
      "mods.browse": "modsBrowse", "account.manage": "accountManage"
    };
    const destinations = {
      "home.mods": "mods", "home.overview": "overview", "home.import": "importModpack", "home.create": "createInstance",
      "mods.browse": "modSearch", "instance.mods": "mods", "account.manage": "accounts"
    };
    const localized = value => typeof value === "string" ? value : value?.[locale] ?? value?.en;
    const supplied = route => !["blueprints", "terrain", "wardrobe"].includes(route)
      || (host?.official ?? ["blueprints", "wardrobe"]).includes(route) || pkg.contributes?.pages?.includes(route);
    function tools(group) {
      return layoutItems(layout, group).flatMap(key => {
        const nativeTab = key.startsWith("title.");
        const entry = key.startsWith("entry:") && pkg.contributes?.entries?.find(e => e.id === key.slice(6));
        const target = key.startsWith("page:") ? key.slice(5) : entry ? key : nativeTab ? key.slice(6) : destinations[key];
        if (nativeTab && (!supplied(target) || target === "community" && !host?.tab)) return [];
        const label = entry ? localized(entry.title) : target === "community" ? localized(pkg.name) :
          t(labels[key] ?? (key.startsWith("page:") ? target : key.split(".")[1]));
        return [{ key, label, target, disabled: !supplied(target), run(index) {
          if (target) go(target, group === "instance.menu" ? rows[index]?.id : undefined);
          else notify(t("simulated") + " · " + label);
        } }];
      });
    }
    function put(parent, item, name = "lg-action", part = "button") {
      const node = button(parent, "", () => item.run(), name, part);
      node.dataset.layoutKey = item.key;
      node.textContent = node.title = item.label;
      node.disabled = item.disabled;
      return node;
    }
    function balance(bar, limit) {
      const count = Array.from(bar.children).filter(item => !item.hidden).length;
      const cols = count ? Math.ceil(count / Math.ceil(count / limit)) : 1;
      bar.style.setProperty("--lg-cells", cols);
      bar.classList.add("lg-balanced");
      return count;
    }
    function actions(parent, group) {
      const list = tools(group);
      if (!list.length) return;
      const bar = add(parent, "div", "lg-actions");
      for (const item of list) put(bar, item, "lg-action", item.key === "home.create" ? "primaryButton" : "button");
      if (group === "settings.tools") balance(bar, Math.max(1, Math.min(6, Math.floor((parent.clientWidth - 24) / 152))));
      else if (group === "home.empty" && custom(group)) balance(bar, 4);
    }
    const top = add(root, "header", "lg-top");
    surface(top, "titleBar");
    if (show("title.logo")) bind(button(top, "Lumina", () => go("home"), "lg-wordmark", null), "logo");
    const tabs = add(top, "nav", "lg-tabs");
    const tab = key => ({ key: "title." + key, label: t(key), target: key, run: () => go(key) });
    const middle = layout ? tools("title.tabs") : ["browse", "settings"].map(tab);
    for (const item of [tab("home"), ...middle, tab("extensions")]) {
      if (!show(item.key)) continue;
      const node = put(tabs, item, "lg-tab", null);
      const extra = item.key === "title.extensions";
      node.setAttribute("aria-pressed", String(page === item.target || (extra && !layout && ["blueprints", "terrain"].includes(page))));
      if (extra) {
        node.classList.add("lg-extras");
        node.setAttribute("aria-label", item.label);
        node.textContent = "+";
      }
    }
    if (show("title.account")) {
      const account = button(top, "", () => go("accounts"), "lg-account", "account");
      bind(account, "account");
      account.setAttribute("aria-label", t("accounts") + " · Harbour · " + t("demoAccount"));
      hostImage(account, { kind: "account", width: 24, height: 24 });
      add(account, "span", "lg-account-name", "Harbour");
      add(account, "span", "lg-account-badge", t("demoAccount"));
      const chevron = svg(account, "svg", { viewBox: "0 0 12 12", width: 11, height: 11, "aria-hidden": "true" });
      svg(chevron, "path", { d: "M3 4.5L6 7.5L9 4.5", fill: "none", stroke: "currentColor", "stroke-width": 1.2 });
      if (layout) {
        const popup = add(root, "div", "lg-account-popup");
        popup.style.right = show("title.minimize") ? "102px" : "51px";
        surface(popup, "panel");
        popup.id = "lg-account-menu";
        account.setAttribute("aria-controls", popup.id);
        const open = yes => {
          popup.hidden = !yes;
          account.setAttribute("aria-expanded", String(yes));
        };
        open(false);
        account.onclick = () => open(popup.hidden);
        previewAccountNames.forEach((name, i) => {
          const row = button(popup, "", () => {
            open(false);
            notify(t("simulated") + " · " + name);
          }, "lg-account-row", null);
          hostImage(row, { kind: "account", width: 26, height: 26 }, i);
          add(row, "strong", "", name);
          add(row, "span", "lg-small", t("demoAccount"));
        });
        actions(popup, "account.menu");
        menuListeners = new AbortController();
        const { signal } = menuListeners;
        root.ownerDocument.addEventListener("pointerdown", e => {
          if (!popup.hidden && !popup.contains(e.target) && !account.contains(e.target)) open(false);
        }, { signal });
        root.ownerDocument.addEventListener("keydown", e => {
          if (!popup.hidden && e.key === "Escape") { open(false); account.focus(); }
        }, { signal });
      }
    }
    const system = svg(top, "svg", { class: "lg-system",
      viewBox: show("title.minimize") ? "0 0 102 36" : "51 0 51 36", width: show("title.minimize") ? 102 : 51,
      height: 36, "aria-hidden": "true" });
    svg(system, "path", { d: "M22 18H30 M71 15L77 21 M77 15L71 21", stroke: "currentColor",
      "stroke-width": 1.25, "stroke-linecap": "round" });
    const main = add(root, "div", "lg-content");
    let identity, heading, played, version, memo, modButton, shaders, homeBar, divider, card;
    function choose(index) {
      const item = rows[index];
      if (!item) return;
      selected = index;
      if (identity) {
        identity.replaceChildren();
        sampleIcon(identity, 48, selected);
      }
      if (heading) heading.textContent = item.name;
      if (played) played.textContent = t("last") + "  " + (instances[index]?.[3] ?? "—");
      if (version) version.textContent = [item.mcVersion, item.loader].filter(Boolean).join("  ·  ");
      if (memo) memo.textContent = t(index % 2 ? "new" : "memo");
      const vanilla = !item.loader || item.loader === "Vanilla";
      if (modButton) {
        modButton.node.disabled = vanilla;
        modButton.paint();
      }
      if (shaders) shaders.hidden = vanilla;
      if (homeBar) {
        const count = balance(homeBar, 4);
        homeBar.hidden = !count;
        if (divider) divider.hidden = !count;
        card.dataset.density = count > 12 ? "compact" : count > 8 ? "dense" : "normal";
      }
    }
    if (show("rail")) rail = createRail(root, {
      items: rows, selected, locale, appearance, bindings, surface,
      arrangement: layout ? { show, tools } : undefined,
      action(target, index) {
        if (target === "select") {
          choose(index);
          if (rows[index]?.id) select?.(rows[index].id);
        } else if (["folder", "removePreview", "manager"].includes(target)) notify(t("simulated") + " · " + t(target));
        else go(target);
      }
    });
    if (page === "home" && empty) {
      const card = add(main, "section", "lg-panel lg-empty");
      surface(card, "panel");
      if (show("home.emptyIcon")) sampleIcon(card, 52, 0);
      if (show("home.emptyTitle")) add(card, "strong", "lg-heading", t("emptyTitle"));
      if (show("home.emptyDescription")) add(card, "span", "lg-small", t("emptyDescription"));
      actions(card, "home.empty");
    } else if (page === "home" && show("home.hero")) {
      card = add(main, "section", "lg-hero");
      surface(card, "hero");
      const line = add(card, "div", "lg-row");
      if (show("home.current")) add(line, "span", "lg-eyebrow", t("current"));
      if (show("home.version")) {
        version = add(line, "span", "lg-version");
        surface(version, "version");
        bind(version, "version");
      }
      if (show("home.identity")) {
        const row = add(card, "div", "lg-identity");
        if (show("home.icon")) {
          identity = add(row, "div", "lg-art");
          surface(identity, "instance");
        }
        if (show("home.name") || show("home.played")) {
          const names = add(row, "div", "lg-names");
          if (show("home.name")) heading = add(names, "strong", "lg-heading");
          if (show("home.played")) played = add(names, "span", "lg-small");
        }
      }
      if (show("home.message")) {
        const row = layout ? add(card, "div", "lg-row") : card;
        memo = add(row, "div", "lg-memo");
        if (layout && show("home.edit")) button(row, "edit", null, "lg-edit", null);
      }
      const launch = add(card, "div", "lg-row");
      if (show("home.launch")) bind(button(launch, "launch", null, "lg-launch", "primaryButton"), "launch");
      if (show("home.camera")) {
        const camera = button(launch, "", () => notify(t("simulated") + " · " + t("camera")), "lg-camera");
        camera.setAttribute("aria-label", t("camera"));
        const icon = svg(camera, "svg", { viewBox: "0 0 24 24", width: 20, height: 20, fill: "none",
          stroke: "currentColor", "stroke-width": 1.6, "stroke-linejoin": "round", "aria-hidden": "true" });
        svg(icon, "path", { d: "M3 6H7L9 3H15L17 6H21V20H3Z" });
        svg(icon, "circle", { cx: 12, cy: 12.5, r: 4 });
      }
      if (show("home.divider") && card.querySelector(".lg-row:not(:empty), .lg-identity:not(:empty)")) {
        divider = add(card, "div", "lg-divider");
        surface(divider, "divider");
      }
      const bar = add(card, "div", "lg-actions");
      if (custom("home.tools")) homeBar = bar;
      let folders;
      for (const item of tools("home.tools")) {
        const folder = ["home.folder", "home.shaderpacks", "home.resourcepacks"].includes(item.key);
        if (folder && !homeBar) folders ??= add(bar, "div", "lg-folders");
        const mods = item.key === "home.mods";
        const node = put(folders ?? bar, item, folder ? "lg-small-action" : "lg-action", mods ? null : "button");
        if (mods) modButton = { node, paint: surface(node, "button") };
        if (item.key === "home.shaderpacks") shaders = node;
      }
    } else if (layout && page === "mods") {
      const panel = add(main, "section", "lg-panel");
      surface(panel, "panel");
      const heading = add(panel, "div", "lg-row");
      if (show("mods.heading")) add(heading, "strong", "lg-heading", t("mods"));
      if (show("mods.loader")) {
        version = add(heading, "span", "lg-version");
        surface(version, "version");
      }
      if (show("mods.refresh")) button(heading, "modsRefresh");
      const filters = add(panel, "div", "lg-row");
      let search;
      if (show("mods.search")) {
        search = add(filters, "input", "lg-search");
        search.type = "search";
        search.placeholder = t("search");
        search.setAttribute("aria-label", t("search"));
        surface(search, "input");
      }
      if (show("mods.filters")) button(filters, "filters");
      actions(panel, "mods.tools");
      const cards = ["Harbour Map", "Garden Tools"].map(name => {
        const entry = add(panel, "div", "lg-entry", name);
        surface(entry, "card");
        return entry;
      });
      if (search) search.oninput = () => cards.forEach(row => {
        row.hidden = !row.textContent.toLowerCase().includes(search.value.toLowerCase());
      });
    } else if (layout && page === "settings") {
      const panel = add(main, "section", "lg-panel");
      surface(panel, "panel");
      const heading = add(panel, "div", "lg-row");
      add(heading, "strong", "lg-heading", t("settings"));
      if (show("settings.saved")) add(heading, "span", "lg-small", t("saved"));
      if (show("settings.subtitle")) add(panel, "span", "lg-small", t("settingsSubtitle"));
      actions(panel, "settings.tools");
      for (const group of [["resetWindow"], ["diagnostics", "probe", "report"], ["javaDownload", "javaImport", "javaRemove"]]) {
        const bar = add(panel, "div", "lg-actions");
        for (const key of group) if (show("settings." + key)) button(bar, key === "resetWindow" ? "size" : key);
      }
    } else if (page !== "home") {
      // A compact component sampler for each native route, not a functional host page.
      const panel = add(main, "section", "lg-panel");
      surface(panel, "panel");
      const line = add(panel, "div", "lg-row");
      add(line, "strong", "lg-heading", t(page));
      button(line, "close", () => go("home"));
      if (page === "extensions") {
        const optional = add(panel, "div", "lg-actions");
        for (const key of ["blueprints", "terrain"]) button(optional, key, () => go(key));
      }
      const search = add(panel, "input", "lg-search");
      search.type = "search";
      search.placeholder = t("search");
      search.setAttribute("aria-label", t("search"));
      surface(search, "input");
      const cards = instances.slice(0, 3).map(([key, mc, loader], i) => {
        const entry = add(panel, "div", "lg-entry");
        surface(entry, "card");
        if (page === "accounts") {
          hostImage(entry, { kind: "account", width: 34, height: 34 }, i);
          add(entry, "strong", "", previewAccountNames[i]);
          add(entry, "span", "lg-small", t("demoAccount"));
          const hanger = button(entry, "", () => go("wardrobe"), "lg-camera");
          hanger.title = t("wardrobe");
          hanger.setAttribute("aria-label", t("wardrobe") + " · " + previewAccountNames[i]);
          const icon = svg(hanger, "svg", { viewBox: "0 0 24 24", width: 20, height: 20, fill: "none",
            stroke: "currentColor", "stroke-width": 1.7, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
          svg(icon, "path", { d: "M9 7a3 3 0 1 1 4 2.83q-1 .32-1 1.17M12 11l9.3 6a1.3 1.3 0 0 1-.7 2.4H3.4a1.3 1.3 0 0 1-.7-2.4Z" });
          return entry;
        }
        hostImage(entry, { kind: "instanceIcon", width: 34, height: 34 }, i);
        add(entry, "strong", "", t(key));
        add(entry, "span", "lg-small", mc + " · " + loader);
        button(entry, "detail", () => go("detail"));
        return entry;
      });
      search.oninput = () => cards.forEach(card => {
        card.hidden = !card.textContent.toLowerCase().includes(search.value.toLowerCase());
      });
    }
    choose(selected);
    if (!root.hasAttribute("data-no-status")) {
      const foot = add(root, "div", "lg-status");
      surface(foot, "statusBar");
      bind(foot, "statusBar");
      if (show("status.info")) add(foot, "span", "", "Lumina" + (layout ? "" : "   ·   API 1"));
      if (layout && show("status.version")) add(foot, "span", "", "API 1");
      if (layout && show("status.tasks")) button(foot, "tasks", () => go("taskCenter"), "lg-tasks", null);
      if (!layout) add(foot, "span", "", t("sample") + "  /  " + t(page));
    }
  }
  return { reset, render };
}
