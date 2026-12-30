import { titles, permissions, chapter, remedies, rippleMotion } from "./guides.mjs";
import { examples, exampleFiles, kitSources, loadExample, loadRippleExample, downloadPackage } from "./sdk/examples.mjs";
import { localizeMethod, methodKeywords, validateManifest, validatePackage } from "./sdk/validate.mjs";
import { groups as typeGroups, localizeType, matchingTypes, methodTypes } from "./sdk/types.mjs";

const $ = id => document.getElementById(id);
const languages = ["zh-CN", "zh-TW", "en"];
const repo = "https://github.com/Lumina-Launcher/Lumina-Launcher";
const base = "https://lumina-launcher.github.io/Lumina-Launcher/api/";
const builtinSections = ["core", "ui", "services", "social"];
const kits = Object.keys(kitSources).map(name => "kit-" + name);
const sections = [...builtinSections, ...kits, "design"];
const params = new URLSearchParams(location.search);
function preference(key, value) {
  try {
    if (value !== undefined) localStorage.setItem("lumina.api." + key, value);
    return localStorage.getItem("lumina.api." + key);
  } catch { return null; }
}
const language = params.get("lang") || preference("lang") || navigator.language;
let lang = languages.includes(language) ? language :
  /^zh-(tw|hk|mo|hant)/i.test(language) ? "zh-TW" : /^zh/i.test(language) ? "zh-CN" : "en";
let currentMode = params.get("theme") || preference("theme");
if (!["light", "dark", "oled"].includes(currentMode)) currentMode = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
document.documentElement.dataset.mode = currentMode;
const t = (...strings) => strings[languages.indexOf(lang)];
const title = name => t(...titles[name]);
const esc = text => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const inline = value => esc(value).replace(/`([^`]+)`/g, "<code>$1</code>");
const icons = {
  home: "M3 10 12 3l9 7v11h-6v-7H9v7H3z",
  start: "M6 4v16l14-8z",
  examples: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zm14 0v7m-3-3.5h7",
  assistant: "M10 2c0 6 3 9 9 9-6 0-9 3-9 10 0-7-3-10-8-10 5 0 8-3 8-9Zm8 1v4m-2-2h4m-2 11v6m-3-3h6",
  manifest: "M6 2h8l5 5v15H6zM14 2v6h5m-9 5h5m-5 4h4",
  install: "M12 2v14m-5-5 5 5 5-5M3 16v5h18v-5",
  project: "M3 6V4h7l2 3h9v12H3zM3 10h18",
  launcher: "M3 4h18v13H3zM8 21h8m-4-4v4M10 8l5 3-5 3z",
  testing: "M2 5h20v14H2zM6 9l3 3-3 3m6 0h5",
  lifecycle: "M2 12h5l3-9 4 18 3-9h5",
  types: "M3 4h18v16H3zM3 10h18M9 10v10M3 15h18",
  core: "M8 3v5H3v8h5v5h8v-5h5V8h-5V3z",
  ui: "M2 5h20v15H2zM2 10h20m-16-3h.1m3.9 0h.1M7 10v10",
  services: "M3 5h18v6H3zm0 8h18v6H3zM6 8h1m-1 8h1",
  "kit-curve": "M3 19C15 19 9 5 21 5M3 17v4M21 3v4",
  "kit-layout": "M3 4h18v16H3zM9 4v16M9 11h12",
  "kit-color": "M12 2c-2 4-8 9-8 13a8 8 0 0 0 16 0c0-4-6-9-8-13ZM8 15q0 3 3 3",
  "kit-timeline": "M3 6h18M3 12h14M7 18h14M7 4v4M13 10v4M17 16v4",
  "kit-widget": "M3 4h18v6H3zM3 14h11v6H3zM18 14h3v6h-3z",
  "kit-data": "M3 20h18M5 16V9h3v7zm6 0V4h3v12zm6 0v-5h3v5z",
  webview2: "M2 12h20M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20zm0 0c-6 6-6 14 0 20 6-6 6-14 0-20z",
  design: "M2 5h20v14H2zM2 9h20M9 12l-2 2 2 2m6-4 2 2-2 2",
  motion: "M2 7c5-7 11 7 20 0M2 12c5-7 11 7 20 0M2 17c5-7 11 7 20 0",
  theme: "M12 2a10 10 0 0 0 0 20h1a2 2 0 0 0 2-2c0-1-1-2-1-3a2 2 0 0 1 2-2h2a4 4 0 0 0 4-4C22 6 17 2 12 2zM7 12h.5M9 7h.5M15 7h.5M17 11h.5",
  local: "M3 6h18v13H3zM3 10h18M7 14h4m-2-2v4m6-2h2",
  downloads: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  details: "M4 3h16v18H4zM7 7h10M7 11h10M7 15h6",
  layout: "M2 4h20v16H2zM2 9h20M9 9v11",
  library: "M4 3v18M8 4v17M12 3v18m3-16 5 15",
  connect: "M3 3h18v7H3zm0 11h18v7H3zm4-7h1m-1 11h1",
  permissions: "M12 2 4 5v7q0 6 8 10 8-4 8-10V5zM8 12l3 3 5-6",
  budgets: "M4 19a10 10 0 1 1 16 0H4zm7-5 6-6M6 12h1m5-6v1",
  errors: "M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3v.4M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0",
  reference: "m7 6-5 6 5 6m10-12 5 6-5 6m-3-15-4 18",
  copy: "M9 8h12v13H9zM5 16H3V3h12v2",
  arrow: "M3 12h17m-7-7 7 7-7 7",
  social: "M3 4h18v13H9l-6 4zm5 6h.1m4 0h.1m4 0h.1",
  motion: "M12 2v4m7-1-3 3m6 4h-4m1 7-3-3m-4 6v-4m-7 1 3-3m-6-4h4M5 5l3 3",
  settings: "M3 7h4m5 0h9M3 17h9m5 0h4M7 4h5v6H7zM12 14h5v6h-5z",
  blocks: "m12 2 10 5-10 5L2 7zm10 5v10l-10 5-10-5V7m10 5v10",
  check: "m4 12 5 5L20 6"
};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[name] + '"/></svg>';
const displayGroups = [
  [["开始", "開始", "Get started"], ["home", "start", "examples", "manifest", "assistant", "install"]],
  [["开发指南", "開發指南", "Guides"], ["layout", "project", "theme", "motion", "lifecycle", "launcher", "profiles", "system", "local", "downloads", "packs", "details", "library", "connect", "permissions", "budgets", "testing", "errors"]],
  [["API 1 速查", "API 1 速查", "API 1 reference"], ["reference", "types", ...builtinSections]],
  [["可选工具库", "選用函式庫", "Optional libraries"], kits],
  [["第三方网页扩展", "第三方網頁擴充", "Third-party web UI"], ["webview2", "design"]]
];
let rows = [], list = {}, contracts = [];
const byType = new Map();
const guideIndex = new Map();
let page = "home", scope = "", selected = "", noticeTimer;
const previewURL = id => "./sdk/preview.html?demo=" + encodeURIComponent(id) + "&lang=" + lang + "&theme=" + currentMode;
const buttons = {
  copy: () => t("复制", "複製", "Copy"),
  preview: () => t("试用", "試用", "Try it"),
  code: () => t("源码", "原始碼", "Source"),
  install: () => t("下载示例包", "下載範例套件", "Download package")
};
function btn(url, text, hot = false, svg = "") {
  if (url.startsWith("./sdk/preview.html?demo=")) url = previewURL(url.split("=")[1].split("&")[0]);
  return `<a class="btn${hot ? " hot" : ""}" href="${esc(url)}">${esc(text)}${svg && icon(svg)}</a>`;
}
const links = (...items) => '<div class="actions">' + items.map(([url, text]) => btn(url, text)).join("") + "</div>";
function spriteExample() {
  return `<div class="sprite-example">
    <img src="./art/ripples.png" width="384" height="96" loading="lazy" alt="${t("四格水纹精灵图","四格水紋精靈圖","Four ripple cells")}">
    <div class="actions">
      <a class="btn" href="./art/ripples.png" download="ripples.png">${icon("install")} ripples.png</a>
      <button class="btn" data-download="ripples">${icon("install")} ${t("澄海 · 水纹示例包","澄海 · 水紋範例套件","Seaglass · Ripples package")}</button>
    </div>
  </div>`;
}
const p = (...text) => "<p>" + inline(t(...text)) + "</p>";
const note = (...text) => '<aside class="note">' + inline(t(...text)) + "</aside>";
const h = (id, text) => `<h2 id="s-${id}"><a href="#${page}/${id}">${esc(text)}</a></h2>`;
function table(labels, entries) {
  const header = labels.map(label => '<th scope="col">' + esc(label) + "</th>").join("");
  const body = entries.map(row => "<tr>" + row.map(cell => "<td>" + inline(cell) + "</td>").join("") + "</tr>").join("");
  return `<div class="tables"><table><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table></div>`;
}
function highlight(text) {
  const tokens = /\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:const|let|return|function|if|async|await|new|false|true|null|throw|else|try|catch|typeof|of|for)\b|\b[A-Za-z_$][\w$]*(?=\()/g;
  let out = "", offset = 0;
  for (const found of text.matchAll(tokens)) {
    const token = found[0];
    const style = token.startsWith("//") ? "comment" : /^["']/.test(token) ? "str" :
      text[found.index + token.length] === "(" ? "fun" : "key";
    out += esc(text.slice(offset, found.index)) + `<span class="${style}">${esc(token)}</span>`;
    offset = found.index + token.length;
  }
  return out + esc(text.slice(offset));
}
function code(label, text, plain = false) {
  return `<div class="snippet"><header>${esc(label)}<button type="button" data-copy>
    ${icon("copy")} ${buttons.copy()}</button></header><pre><code>${plain ? esc(text) : highlight(text)}</code></pre></div>`;
}
function message(text) {
  clearTimeout(noticeTimer);
  $("notice").textContent = text;
  noticeTimer = setTimeout(() => { $("notice").textContent = ""; }, 2600);
}
async function copy(text, node) {
  try {
    await navigator.clipboard.writeText(text);
    message(t("已复制", "已複製", "Copied"));
  } catch {
    if (node) {
      const range = new Range();
      range.selectNodeContents(node);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      message(t("已选中，请手动复制", "已選取，請手動複製", "Selected. Copy manually."));
    } else message(t("请从地址栏复制", "請從網址列複製", "Copy from the address bar."));
  }
}
function revealTopic() {
  const topics = $("topics");
  const active = topics.querySelector("a[aria-current]");
  if (!active || !topics.clientHeight) return;
  const bounds = topics.getBoundingClientRect();
  const row = active.getBoundingClientRect();
  if (row.top < bounds.top || row.bottom > bounds.bottom) {
    topics.scrollTop += row.top - bounds.top - (bounds.height - row.height) / 2;
  }
}
function menu(open) {
  document.body.classList.toggle("open", open);
  $("menu").setAttribute("aria-expanded", String(open));
  if (open) revealTopic();
}
function chrome() {
  document.documentElement.lang = lang;
  $("api-phase").textContent = t("开发中", "開發中", "Preview");
  $("api-state-title").textContent = t("正在开发中", "正在開發中", "In development");
  $("api-state-detail").textContent = t(
    "接口和行为后续可能变动。桌面版支持以实际安装的启动器版本为准。",
    "介面與行為日後可能變動。桌面版支援以實際安裝的啟動器版本為準。",
    "Interfaces and behavior may change. Desktop support depends on your installed Lumina version."
  );
  $("lang").value = lang;
  $("lang").ariaLabel = t("语言", "語言", "Language");
  $("skip").textContent = t("跳到正文", "跳至內文", "Skip to content");
  $("site").textContent = t("启动器", "啟動器", "Launcher");
  const site = location.hostname === "127.0.0.1" ? new URL("../", base).href : "../";
  $("site").href = site + "?lang=" + (lang === "en" ? "en" : "zh") + "&theme=" + currentMode;
  $("mode").ariaLabel = t("切换明暗模式", "切換深淺模式", "Toggle dark mode");
  $("menu").ariaLabel = $("topics").ariaLabel = t("目录", "目錄", "Topics");
  $("query").placeholder = $("query").ariaLabel = t("搜索接口、权限和教程", "搜尋介面、權限與教學", "Search methods, permissions and guides");
  $("topics").innerHTML = displayGroups.map(([label, keys]) => {
    const items = keys.map(key => {
      const inRef = sections.includes(key);
      const dest = inRef ? "ref/" + key : key;
      const active = (inRef ? scope === key : key === page && !scope);
      const count = inRef ? rows.filter(r => r.section === key).length : key === "reference" ? rows.length :
        key === "examples" ? Object.keys(examples).length : key === "types" ? contracts.length : 0;
      return `<a href="#${dest}"${active ? ' aria-current="page"' : ""}>${icons[key] ? icon(key) : ""}${title(key)}${count ? "<small>" + count + "</small>" : ""}</a>`;
    }).join("");
    return "<p>" + t(...label) + "</p>" + items;
  }).join("");
  $("foot").innerHTML = `<a href="${$("site").href}">← Lumina</a>
    <a href="./ai/${lang}.md">${t("AI 手册", "AI 手冊", "AI manual")}</a><a href="./sdk/lumina.d.ts">TypeScript</a>
    <a href="./sdk/manifest.schema.json">JSON Schema</a>
    <a href="${repo}/blob/main/api/sdk/LICENSE">SDK · MIT</a>
    <a href="${repo}/tree/main/api">GitHub ↗</a>`;
}
function intro(text) { return '<p class="intro">' + esc(text) + "</p>"; }
function heading(lead, name) {
  return '<p class="kicker">' + esc(lead) + "</p><h1>" + esc(name) + "</h1>";
}
const exampleGroups = {
  launcher: ["studio-native", "horizon"],
  design: ["seaglass", "appearance", "motion-lab"],
  community: ["server", "social"],
  play: ["hello", "orbit", "materials"],
  files: ["workbench", "instance-kit"]
};
const exampleGroupName = group => ({
  all:t("全部","全部","All"), launcher:t("整页重绘","整頁重繪","Home screens"),
  design:t("外观与动效","外觀與動效","Design"), community:t("联机与聊天","連線與聊天","Multiplayer"),
  play:t("游戏工具","遊戲工具","In game"), files:t("实例管理","實例管理","Instances")
})[group];
const imageURL = id => "./art/" + id + "-" + lang + ".webp";
const glassURL = id => "./tools/glass/?lang=" + lang + "&demo=" + id;
let cover = "studio-native", category = "all";

function coverImage() {
  const tabs = exampleGroups.launcher.map(id =>
    `<button type="button" aria-pressed="${cover===id}" data-cover="${id}">${esc(list[id].name[lang])}</button>`
  ).join("");
  const preview = esc(previewURL(cover));
  return `<a class="hero-art" href="${preview}" aria-label="${esc(buttons.preview() + " " + list[cover].name[lang])}">
      <img src="${imageURL(cover)}" width="1080" height="680" fetchpriority="high" alt=""></a>
    <figcaption>
      <div class="cover-tabs" role="group" aria-label="${t("选择封面","選擇封面","Choose a home screen")}">${tabs}</div>
      <a class="art-go" href="${preview}">${t("打开预览","開啟預覽","Open preview")} ${icon("arrow")}</a>
    </figcaption>`;
}

function home() {
  const topics = [
    ["layout", ["重排导航和窗口按钮，逐页替换界面，保留原生操作。","重排導覽和視窗按鈕，逐頁替換介面，保留原生操作。","Replace pages and reposition navigation and window controls while keeping native actions."]],
    ["theme", ["保留原布局，调整各页材质、壁纸与局部动画。","保留原配置，調整各頁材質、桌布和局部動畫。","Keep the native layout and style surfaces, wallpaper and motion."]],
    ["library", ["编排关键帧，把自定义动效封装成库。","編排關鍵影格，把自訂動效封裝成函式庫。","Animate keyframes and share a reusable library."]],
    ["connect", ["接入服务器状态、好友、私信和联机邀请。","接入伺服器狀態、好友、私訊和連線邀請。","Connect status, friends, messages and invites."]],
    ["assistant", ["为 AI 准备项目需求、接口和限制。","為 AI 準備專案需求、介面和限制。","Give an AI your requirements, APIs and limits."]],
    ["reference", ["查参数、返回值和可运行的调用示例。","查詢參數、傳回值和可執行的呼叫範例。","Look up parameters, return types and examples."]]
  ];
  return `<div class="hero"><div><p class="kicker">Lumina SDK &nbsp; / &nbsp; API 1</p>
    <h1>${t("用扩展重绘<br><em>Lumina</em>", "用擴充功能重繪<br><em>Lumina</em>", "Make <em>Lumina</em><br>your own")}</h1>
    ${intro(t("想连导航、窗口按钮和各页布局一起改？从全窗设计开始。只想换背景和材质，可以保留原生界面。","想連導覽、視窗按鈕和各頁配置一起改？從全視窗設計開始。只想更換背景與材質，可以保留原生介面。","Start with a custom window to redesign navigation, controls and pages. Use a theme to restyle the native layout."))}
    <div class="actions">${btn("#layout",t("重做整套界面","重做整套介面","Redesign the UI"),true,"arrow")}
      ${btn("#start",title("start"))}</div>
    </div><figure id="cover">${coverImage()}</figure></div>
    <div class="home-strip">${icon("blocks")}<p>${t("SDK 和示例采用 MIT 许可。浏览器使用模拟数据，安装示例需要支持 API 1 的启动器。","SDK 和範例採用 MIT 授權。瀏覽器使用模擬資料，安裝範例需要支援 API 1 的啟動器。","MIT-licensed SDK and examples. Browser previews use sample data. Installation requires an API 1 build.")}</p></div>
    <h2>${t("你想做什么？","你想做什麼？","What do you want to build?")}</h2>
    <div class="resources">${topics.map(([key, words]) =>
      `<a class="topic" href="#${key}">${icon(key)}<h3>${title(key)}${key==="reference" ? " · " + rows.length : ""}</h3><p>${t(...words)}</p></a>`
    ).join("")}</div>
    <h2>${t("创建第一个项目","建立第一個專案","Create your first project")}</h2>
    ${p("使用 Node.js 22.13 或更高版本，在公开仓库根目录运行。将 hello 换成 blank 就能从零权限空白页开始。","使用 Node.js 22.13 或更新版本，在公開儲存庫根目錄執行。將 hello 換成 blank 即可從零權限空白頁開始。","Run at the public repository root with Node.js 22.13 or later. Use blank instead of hello to start with an empty permission list.")}
    ${code("Terminal", "node api/sdk/cli.mjs new my-tool hello\nnode api/sdk/cli.mjs preview my-tool")}
    ${links(["#start",title("start")], [repo + "/tree/main/api", "GitHub ↗"])}`;
}

function gallery() {
  const all = Object.values(exampleGroups).flat();
  const groups = { all, ...exampleGroups };
  const filters = Object.entries(groups).map(([key,ids]) =>
    `<button type="button" data-category="${key}" aria-pressed="${category===key}">${exampleGroupName(key)} <span>${ids.length}</span></button>`
  ).join("");
  const catalog = all.map((id,i) => {
    const meta = list[id], name = esc(meta.name[lang]);
    const command = "node api/sdk/cli.mjs new my-tool " + id + "\nnode api/sdk/cli.mjs preview my-tool";
    const isLauncher = exampleGroups.launcher.includes(id);
    return `<section class="sample" id="s-${id}" data-sample="${id}"${groups[category].includes(id) ? "" : " hidden"}>
      <a class="shot" href="${esc(previewURL(id))}" aria-label="${esc(buttons.preview())} · ${name}">
        <img src="${imageURL(id)}" width="1080" height="680" loading="${i<2 ? "eager" : "lazy"}" decoding="async" alt="">
      </a>
      <header><h3>${name}</h3><a class="template-code" title="${title("manifest")}" href="#manifest/${id}">${id} ${icon("manifest")}</a></header>
      <p>${esc(meta.description[lang])}</p>
      <footer>${btn(previewURL(id),buttons.preview(),true,"arrow")}
        <button class="btn" data-download="${id}">${icon("install")} ${buttons.install()}</button>
        <a href="${repo}/tree/main/api/examples/${id}">${buttons.code()} ↗</a>
      </footer>
      <details class="recipe"><summary>${t("使用这个模板","使用這個範本","Use this template")}
        <span>${meta.permissions.length} ${t("项权限","項權限",meta.permissions.length===1 ? "permission" : "permissions")}</span></summary>
        ${code("Terminal",command)}
        <p class="capabilities">${meta.permissions.map(p=>`<code>${esc(p)}</code>`).join(" ")}</p>
        <div class="actions">${btn("#manifest/"+id,title("manifest"))}${btn("#assistant/"+id,t("交给 AI","交給 AI","AI brief"))}
        ${meta.appearance ? btn("#theme", title("theme")) : ""}
        ${id === "horizon" ? btn("#layout/parts",t("移动原生控件","移動原生控制項","Move native controls")) + btn("#layout/popover",t("悬停菜单","停留選單","Hover menus")) : ""}
        ${isLauncher ? btn(glassURL(id),t("重做玻璃","重做玻璃","Edit glass")) : ""}</div>
      </details>
    </section>`;
  }).join("");
  return `<div class="collection-head"><div>${heading("Slint   /   MIT",title("examples"))}</div>
    ${btn(glassURL("studio-native"),t("制作玻璃控件","製作玻璃控制項","Glass workshop"),false,"arrow")}</div>
    ${intro(t("点击画面试用。展开模板可复制创建命令，或把接口和权限交给 AI。","點選畫面試用。展開範本可複製建立指令，或把介面和權限交給 AI。","Select an image to try it. Expand a template to get the setup commands or a brief for your AI."))}
    <div class="filter-pills" role="group" aria-label="${t("按用途筛选","按用途篩選","Filter examples")}">${filters}</div>
    <div class="samples">${catalog}</div>
    ${note("预览使用模拟数据。下载的 .lumina.json 可在支持 API 1 的启动器安装。服务器和聊天示例使用占位地址，接入真实服务前请改成自己的地址。","預覽使用模擬資料。下載的 .lumina.json 可在支援 API 1 的啟動器安裝。伺服器和聊天範例使用預留位址，連線前請改成自己的位址。","Previews use sample data. Install the .lumina.json package in an API 1 build. Replace the placeholder addresses before connecting the server and chat examples to your services.")}
    ${links(["#start",title("start")],["#install",title("install")],["#connect",title("connect")])}`;
}

function typeBlock(entry, nested = false) {
  const item = localizeType(entry, lang);
  const fields = item.fields.map(arg =>
    `<div><dt><code>${esc(arg.name)}</code>${arg.optional ? "<small>" + t("可选", "選用", "Optional") + "</small>" : ""}<samp>${esc(arg.type)}</samp></dt><dd>${inline(arg.description)}</dd></div>`
  ).join("");
  const flags = entry.library ? "kit." + entry.library : entry.group === "webview" ? "ui.webview2" : "";
  return `<details class="type-entry"${nested ? "" : ' id="s-' + esc(entry.name) + '"'} data-type="${esc(item.name)}">
    <summary><strong>${esc(item.name)}</strong>${flags ? '<span class="flag">' + flags + '</span>' : ""}
    ${nested ? "" : "<p>" + inline(item.description) + "</p>"}</summary>
    <div class="type-body">${nested ? "<p>" + inline(item.description) + "</p>" : ""}
      ${fields ? '<dl class="args">' + fields + "</dl>" : ""}
      ${code("TypeScript", item.syntax, true)}
      ${code(t("示例值","範例值","Example") + " · JavaScript", item.example)}
      ${nested ? "" : `<div class="scope">
        <button type="button" class="chip" data-copy-type="${esc(item.name)}">${t("复制给 AI", "複製給 AI", "Copy for AI")}</button>
        ${rows.some(row => row.types.includes(entry)) ? '<button type="button" class="chip" data-type-methods="' + esc(item.name) + '">' + t("查看相关方法", "查看相關方法", "Find methods") + '</button>' : ""}
      </div>`}
    </div>
  </details>`;
}

function typeDictionary() {
  const names = {
    core: ["基础", "基礎", "Core"],
    appearance: ["原生换肤", "原生換膚", "Native themes"],
    native: ["原生图层", "原生圖層", "Native layers"],
    services: ["启动器与服务", "啟動器與服務", "Launcher and services"],
    kits: ["可选工具库", "選用函式庫", "Optional kits"],
    webview: ["仅 WebView2", "僅 WebView2", "WebView2 only"]
  };
  return heading("Lumina API 1", title("types")) +
    intro(t("展开查看字段、单位和可用的值。搜索框接受类型名、字段名和关键词。",
      "展開檢視欄位、單位及可用值。搜尋框可輸入型別、欄位名稱及關鍵字。",
      "Expand a type to check fields, units and accepted values. Search by type, field or keyword.")) +
    code("Terminal", "node api/sdk/cli.mjs types LuminaStatus --lang " + lang + " --json", true) +
    typeGroups.map(key => "<h2>" + t(...names[key]) + "</h2>" +
      contracts.filter(entry => entry.group === key).map(entry => typeBlock(entry)).join("")).join("");
}

function refBlock(row) {
  const labels = [];
  if (row.library) labels.push("kit." + row.library);
  if (row.permission) labels.push(row.permission, ...(row.additionalPermissions ?? []));
  if (row.gesture) labels.push(t("需要 action 事件", "需要 action 事件", "Requires action"));
  const open = selected === row.name;
  return `<details class="method" id="api-${esc(row.name)}" data-name="${esc(row.name)}"${open ? " open" : ""}>
    <summary><div><b>${esc(row.name)}</b>${labels.map(l => '<span class="flag">' + esc(l) + "</span>").join("")}</div>
    <p>${inline(t(...row.description))}</p></summary>
    <div class="method-body">${open ? methodBody(row) : ""}</div>
  </details>`;
}

function prepareExample(method) {
  return (method.name.startsWith("social.") ? "const social = ctx.social(ctx.extension.origins[0], ctx.state.session);\n" : "") + method.example;
}

function methodBody(row) {
  const item = localizeMethod(row, lang, row.library);
  const label = (cn, tw, en) => "<h3>" + t(cn, tw, en) + "</h3>";
  const params = item.params.map(arg =>
    `<div><dt><code>${esc(arg.name)}</code>${arg.optional ? "<small>" + t("可选", "選用", "Optional") + "</small>" : ""} <samp>${esc(arg.type)}</samp></dt><dd>${inline(arg.description)}</dd></div>`
  ).join("");
  const fixes = remedies(t).map(([keys, help]) =>
    [keys.split(" / ").filter(key => item.errors.includes(key)), help]).filter(([keys]) => keys.length);
  const unknown = item.errors.filter(key => !fixes.some(([keys]) => keys.includes(key)));
  const errors = !item.errors.length ? "" :
    `<details class="remedies"><summary>${t("可能的错误与处理", "可能的錯誤與處理", "Possible errors and fixes")} · ${item.errors.length}</summary><dl class="args">` +
    fixes.map(([keys, help]) => `<div><dt><code>${esc(keys.join(" / "))}</code></dt><dd>${inline(help)}</dd></div>`).join("") +
    (unknown.length ? "<div><dt><code>" + esc(unknown.join(" / ")) + "</code></dt></div>" : "") + "</dl></details>";
  const setup = item.library ? code(t("先在项目中添加", "先在專案中加入", "Add to your project first"), "node api/sdk/cli.mjs add my-tool " + item.library, true) : "";
  const types = !row.types.length ? "" :
    '<details class="field-guide"><summary>' + t("展开数据类型与字段", "展開型別與欄位", "Inspect types and fields") +
    " · " + row.types.length + '</summary><div></div></details>';
  const grants = row.permissionsByTarget
    ? table([t("控件","控制項","Target"),t("另需权限","另需權限","Additional permissions")],
      Object.entries(row.permissionsByTarget).map(([key, grants]) => [key, grants.join(" + ")])) : "";
  const info = [
    item.permission ? t("权限", "權限", "Permissions") + " · " + [item.permission, ...(row.additionalPermissions ?? [])].join(" + ") :
      t("无需额外权限", "不需額外權限", "No extra permission"),
    item.gesture ? t("仅限玩家触发的 action 事件", "限玩家觸發的 action 事件", "Only in a player-triggered action event") : "",
    row.section === "design" ? t("仅供主动选择 WebView2 的扩展", "僅供主動選用 WebView2 的擴充功能", "Only for extensions that opt into WebView2") : ""
  ].filter(Boolean).map(esc).join(" · ");
  return `<div class="signature">${esc(item.signature)} → ${esc(item.returns)}</div><div class="requirements">${info}</div>` + grants +
    (params ? label("参数", "參數", "Parameters") + '<dl class="args">' + params + "</dl>" :
      '<p class="no-params">' + t("不需要参数。", "不需要參數。", "No arguments.") + "</p>") +
    label("返回值", "回傳值", "Result") + "<p>" + inline(item.result) + "</p>" +
    types + setup + code(t("用法", "用法", "Usage") + " · JavaScript", prepareExample(item)) + errors +
    `<div class="scope">
      <button type="button" class="chip" data-url="${esc(item.name)}">${t("复制链接", "複製連結", "Copy link")}</button>
      <button type="button" class="chip" data-ai="${esc(item.name)}">${t("复制给 AI", "複製給 AI", "Copy for AI")}</button>
    </div>
    <div class="see-also"><span>${t("相关接口", "相關介面", "Related")}</span>
      ${item.related.map(key => `<a class="chip" href="#m/${esc(key)}">${esc(key)}</a>`).join("")}
    </div>`;
}

function fillMethod(node) {
  const target = node.querySelector(".method-body");
  if (target?.childElementCount === 0) target.innerHTML = methodBody(rows.find(row => row.name === node.dataset.name));
}

function fillTypes(section) {
  if (section.querySelector(".type-entry")) return;
  const row = rows.find(r => r.name === section.closest(".method").dataset.name);
  const panel = section.querySelector("div");
  panel.innerHTML = row.types.map(entry => typeBlock(entry, true)).join("");
  if (row.types.length === 1) panel.querySelector("details").open = true;
}
$("content").addEventListener("toggle", event => {
  if (event.target.matches("details.method[open]")) fillMethod(event.target);
  if (event.target.matches(".method .field-guide[open]")) fillTypes(event.target);
}, true);

async function copyMethod(button) {
  const row = rows.find(entry => entry.name === button.dataset.ai);
  if (!row) return;
  const item = localizeMethod(row, lang, row.library);
  const context = {
    api: 1, lang, guide: base + "ai/" + lang + ".md",
    reference: base + "?lang=" + lang + "#m/" + row.name,
    section: row.section,
    types: row.types.map(type => localizeType(type, lang)),
    fixes: Object.fromEntries(remedies(t).flatMap(([keys, fix]) => keys.split(" / ")
      .filter(key => item.errors.includes(key)).map(key => [key, fix]))),
    ...(row.library && { setup: "node api/sdk/cli.mjs add my-tool " + row.library }),
    method: { ...item, example: prepareExample(item) }
  };
  const text = JSON.stringify(context, null, 2);
  try {
    await navigator.clipboard.writeText(text);
    message(t("已复制接口说明和示例", "已複製介面說明與範例", "Method and example copied"));
  } catch {
    const root = button.closest(".method-body");
    if (!root.querySelector(".json-proof")) root.insertAdjacentHTML("beforeend",
      '<div class="json-proof">' + code("JSON", text, true) + "</div>");
    await copy(text, root.querySelector(".json-proof code"));
  }
}

function reference() {
  const query = $("query").value.trim().toLowerCase();
  const terms = query.split(/\s+/);
  const match = text => terms.every(term => text.toLowerCase().includes(term));
  const exact = query && rows.find(row => row.name.toLowerCase() === query);
  if (exact) selected = exact.name;
  const found = exact ? [exact] : rows.filter(row => (!scope || row.section === scope) && match(row.search));
  const related = query && !exact ? Object.keys(titles).filter(key => key !== "reference" && !sections.includes(key) &&
    match([key, ...titles[key], guideIndex.get(key) || ""].join(" "))) : [];
  const chips = ["reference", ...sections].map(key => {
    const location = key === "reference" ? "reference" : "ref/" + key;
    return `<a href="#${location}" class="chip"${(scope || "reference") === key ? ' aria-current="page"' : ""}>${title(key)}</a>`;
  }).join("");
  const lead = query ? t("搜索结果","搜尋結果","Search results") : title(scope || "reference");
  const summary = query ? "" : intro(t(
    "展开查看参数、结果、示例和排错方法。示例通常放在 main(ctx) 内。使用 await 时将入口写成 async function main(ctx)。",
    "展開查看參數、結果、範例和排解方法。範例通常放在 main(ctx) 內。使用 await 時將入口寫成 async function main(ctx)。",
    "Expand a method for parameters, results, examples and fixes. Put most snippets inside main(ctx). For await, use async function main(ctx)."
  ));
  const matches = query && !exact ? matchingTypes(contracts, query) : [];
  const typeResults = !matches.length ? "" :
    '<details class="field-guide search-types"' + (!found.length || matches[0].name.toLowerCase() === query ? " open" : "") +
    '><summary>' + title("types") + ' · ' + matches.length + '</summary>' +
    matches.map(entry => typeBlock(entry)).join("") + '</details>';
  const results = found.length ? '<div id="results">' + found.map(refBlock).join("") + "</div>" :
    matches.length ? "" : note("没有找到匹配的接口。试试「实例」「好友」或 motion。", "找不到符合的介面。試試「實例」「好友」或 motion。", "No matching methods. Try instance, friend or motion.");
  const n = rows.filter(row => builtinSections.includes(row.section)).length;
  const m = rows.filter(row => row.library).length;
  const w = rows.length - n - m;
  const counts = query || scope ? "" : '<p class="reference-kinds">' + t(
    n + " 个通用与原生接口 · " + m + " 个可选库方法 · " + w + " 个 WebView2 专用方法",
    n + " 個通用與原生介面 · " + m + " 個選用函式庫方法 · " + w + " 個 WebView2 專用方法",
    n + " general and native methods · " + m + " library methods · " + w + " WebView2 only") + "</p>";
  return heading("Lumina API 1", lead) + summary + counts +
    `<div class="tagline">${chips}</div>` +
    (related.length ? '<div class="see-also"><span>' + t("相关指南", "相關指南", "Guides") + '</span>' +
     related.slice(0, 5).map(key => '<a class="chip" href="#' + key + '">' + title(key) + '</a>').join("") + '</div>' : "") +
    (scope === "social" && !query ? note("除 connect 外，操作都需要当前访客会话。示例中的用户 ID 是离线数据，请替换为你收到的 ID。", "除 connect 外，操作都需要目前的訪客工作階段。範例的使用者 ID 為離線資料，請改用實際收到的 ID。", "Operations after connect require a guest session. Replace the fictional IDs with the ones returned by your service.") : "") +
    typeResults + `<div class="count" role="status">${found.length} / ${rows.length} · ${t("可调用接口", "可呼叫介面", "callable methods")}</div>` +
    results;
}

function selectProject(template) {
  return `<label class="wide">${t("选择示例项目","選擇範例專案","Starting template")}<select id="template">
    ${Object.entries(list).map(([id, meta]) =>
      `<option value="${id}"${template === id ? " selected" : ""}>${esc(meta.name[lang])} · ${id}</option>`).join("")}
  </select></label>`;
}
const field = (id, label, value = "", limit = 64) =>
  `<label>${esc(label)}<input type="text" id="${id}" maxlength="${limit}" value="${esc(value)}" autocomplete="off" spellcheck="false"></label>`;

function generator(template) {
  return heading("lumina.json", title("manifest")) +
    intro(t("按模板生成项目清单。所有值只在此页面处理。生成后仍需编辑源码、检查和打包。", "依範本產生專案資訊清單。所有值只在此頁處理。產生後仍需編輯原始碼、檢查與封裝。", "Generate a source manifest from a template. Your entries stay on this page. Edit the project code, check and pack it separately.")) +
    `<div id="fields" class="field">${selectProject(template)}
      ${field("extId",t("唯一标识","唯一識別碼","Unique ID"), "garden." + template)}
      ${field("extVersion",t("扩展版本","擴充功能版本","Extension version"), "0.1.0", 19)}
      ${field("extName",t("扩展名称","擴充功能名稱","Extension name"), t("我的工具","我的工具","My tool"),32)}
      ${field("extAuthor",t("作者","作者","Author"), "Garden studio", 60)}
      ${field("extServer",t("Minecraft 地址","Minecraft 位址","Minecraft address"), "play.example.com", 267)}
      ${field("extOrigin",t("HTTPS 来源","HTTPS 來源","HTTPS origin"), "", 267)}
    </div><p id="validation" role="alert"></p><div id="generated"></div>` +
    h("rules", t("清单规则","資訊清單規則","Manifest rules")) +
    table([t("字段","欄位","Field"), t("填写方式","填寫方式","How to fill it in")], [
      ["api / version", t("接口版本填 1。扩展版本用三段数字，例如 0.1.0。", "介面版本填 1。擴充功能版本用三段數字，例如 0.1.0。", "Use 1 for api and three numeric segments such as 0.1.0 for your extension version.")],
      ["id", t("3–64 个小写英文字母、数字、点或短横线。至少两段，首字符是字母。保持稳定并避开官方名称。", "3–64 個小寫英文字母、數字、點或連字號。至少兩段，首字元為字母。請維持穩定並避開官方名稱。", "3–64 lowercase ASCII letters, digits, dots or hyphens. Start with a letter, use at least two segments and keep the ID stable. Avoid reserved names.")],
      ["name / author", t("名称最长 32，作者最长 60。名称和可选描述可以使用三语对象。", "名稱最長 32，作者最長 60。名稱與選填描述可使用三語物件。", "Name up to 32 characters, author up to 60. Use localized objects for the name and optional description.")],
      ["permissions", t("只申请项目使用的权限。来源、地址和外观与对应权限成对声明。", "只申請專案所需權限。來源、位址與外觀須搭配對應權限宣告。", "Ask only for permissions used by the project. Pair origins, servers and appearance with their permissions.")],
      ["description / support / license", t("选填。发布时请写明使用条件、联系渠道和许可。", "選填。發佈時請標明使用條件、聯絡管道與授權。", "Optional. Document requirements, a support channel and your license when publishing.")],
      ["contributes", t("可声明 pages、bindings、layout、window、entries 和 tab。页面、快捷操作和原生布局分别由玩家选择。", "可宣告 pages、bindings、layout、window、entries 和 tab。頁面、快捷操作及原生版面分別由玩家選取。", "Declare pages, bindings, layout, window, entries and tab. Players choose pages, shortcuts and native layout changes separately.")],
      ["contributes.entries", t("带脚本的包可提供 1–8 个工具入口。玩家从社区管理页打开。", "含指令碼的套件可提供 1–8 個工具入口。玩家可從社群管理頁開啟。", "A scripted package can offer 1–8 tools in the community manager.")],
      ["contributes.layout",t("hide 隐藏原生控件，rows 调整工具组。静态布局无需权限或脚本。","hide 隱藏原生控制項，rows 調整工具群組。靜態版面無須權限或指令碼。","Use hide for native controls and rows for tool groups. Static edits need no permission or script.")],
      ["contributes.tab",t("仅脚本包可设为 true 或 false，控制本包独立主标签。","只有指令碼套件可設為 true 或 false，控制本套件獨立主分頁。","Use true or false in scripted packages to control the dedicated navigation tab.")],
      ["refreshMs", t("只适用于脚本包，默认关闭。可设置 3000–3600000 毫秒的整数。", "僅適用指令碼套件，預設停用。可設定 3000–3600000 毫秒的整數。", "Scripted packages only. Off by default. Use an integer from 3000 to 3600000 ms.")]
    ]) + links(["./sdk/manifest.schema.json", "JSON Schema"], ["#permissions", title("permissions")], ["#start", title("start")]);
}
function generate(reset) {
  const template = $("template").value;
  const meta = list[template];
  if (reset) {
    $("extId").value = "garden." + template;
    $("extOrigin").value = meta.origins?.[0] ?? "";
    $("extServer").value = meta.servers?.[0] ?? "";
    $("extOrigin").parentElement.hidden = !meta.origins;
    $("extServer").parentElement.hidden = !meta.servers;
  }
  const manifest = { ...meta, id: $("extId").value, version: $("extVersion").value,
    name: $("extName").value, author: $("extAuthor").value };
  if (manifest.origins) manifest.origins = [$("extOrigin").value];
  if (manifest.servers) manifest.servers = [$("extServer").value];
  try {
    validateManifest(manifest, false, lang);
    $("validation").textContent = "";
    $("generated").innerHTML = code("Terminal", "node api/sdk/cli.mjs new my-tool " + template) +
      p("用下面的内容替换生成的清单。确认描述、许可、权限与实际功能相符。", "用以下內容取代產生的資訊清單。請確認描述、授權、權限和實際功能相符。", "Replace the generated manifest below. Review the description, license and permissions for your own project.") +
      code("my-tool/lumina.json", JSON.stringify(manifest, null, 2)) +
      code("Terminal", "node api/sdk/cli.mjs check my-tool\nnode api/sdk/cli.mjs pack my-tool");
  } catch (error) {
    $("generated").replaceChildren();
    $("validation").textContent = error.message;
  }
}

function defaultGoal(theme) {
  return theme ? t(
    "保持原有布局。让主卡的边缘更薄，实例选中时仍能看清壁纸。仅让图中的微光轻轻移动。",
    "保留原配置。讓主卡邊緣更薄，選取實例時仍能看清桌布。只讓圖中的微光輕輕移動。",
    "Keep the native layout. Thin the home card rim, keep the wallpaper visible through the selected instance and animate only the glimmer."
  ) : t(
    "加一个卡片，显示当前实例名称和版本。未选择实例时给出提示。支持三种语言、窄窗口和减少动效。",
    "加入一張卡片，顯示目前實例名稱與版本。未選取實例時給出提示。支援三種語言、窄視窗及減少動效。",
    "Add a card showing the selected instance name and version. Cover empty states, all three languages, narrow windows and reduced motion."
  );
}
function assistant(template) {
  const initial = defaultGoal(!exampleFiles(template).includes("main.js"));
  return heading("AI · SDK", title("assistant")) + intro(t(
    "告诉 AI 你希望玩家看见什么、点击后发生什么。选一个接近的例子，复制下面生成的需求，让 AI 在本地项目里实现。",
    "告訴 AI 你希望玩家看見什麼、點擊後發生什麼。選一個相近的範例，複製下方產生的需求，讓 AI 在本機專案內實作。",
    "Describe what the player should see and what should happen on a click. Choose a starting point and copy the brief into your coding assistant."
  )) + `<div id="fields" class="field">${selectProject(template)}
    <label class="wide">${t("想要的效果","想要的效果","Goal")}<textarea id="goal" maxlength="4000">${esc(initial)}</textarea></label></div>
    <div id="brief"></div>` +
    note("生成器不会请求任何 AI 服务。请先检查你将提供的内容，移除密钥、真实聊天、账号和私人路径。", "產生器不會呼叫任何 AI 服務。請先檢查要提供的內容，移除金鑰、真實對話、帳號和私人路徑。", "The generator does not contact AI services. Remove keys, real messages, account details and private paths before sharing.") +
    h("files",t("把这些文件交给助手","將這些檔案交給助理","Files for your assistant")) +
    p("先给 AI 专用手册，再给本次要用的接口。展开接口后点「复制给 AI」，就能取出三语中当前语言的参数、约束和示例。", "先給 AI 專用手冊，再提供本次要用的介面。展開後點「複製給 AI」，可取出目前語言的參數、限制與範例。", "Start with the AI manual. Expand a method and choose Copy for AI for the parameters, limits and example in the current language.") +
    links(["./ai/" + lang + ".md", t("AI 专用手册","AI 專用手冊","AI manual")], ["./llms.txt", "llms.txt"], [repo + "/tree/main/api/reference", "JSON ↗"]) +
    h("lookup", t("离线精确查询","離線精確查詢","Exact offline lookup")) +
    code("Terminal", "node api/sdk/cli.mjs docs ctx.game.join --json --lang " + lang + "\nnode api/sdk/cli.mjs docs scene.rotate --json --lang " + lang, true);
}
function brief() {
  const template = $("template").value;
  const meta = list[template];
  const theme = !exampleFiles(template).includes("main.js");
  if ($("goal").value === defaultGoal(!theme)) $("goal").value = defaultGoal(theme);
  const goal = $("goal").value.trim();
  const text = [
    t("请为 Lumina Extension API 1 编写一个可以打包的社区扩展。", "請為 Lumina Extension API 1 撰寫可封裝的社群擴充功能。", "Build a packageable Lumina Extension API 1 project."),
    goal,
    "",
    t("先读", "先讀", "Read") + " " + base + "ai/" + lang + ".md",
    "Index  " + base + "llms.txt",
    t("公开仓库", "公開儲存庫", "Repository") + "  " + repo + "/tree/main/api",
    t("使用模板", "使用範本", "Start with") + "  api/examples/" + template + "/",
    t("模板权限", "範本權限", "Template permissions") + "  " + JSON.stringify(meta.permissions),
    "",
    t("在公开仓库根目录运行下列命令创建新项目。已有项目保留其现有代码。", "在公開儲存庫根目錄執行以下指令建立專案。已有專案請保留既有程式碼。", "For a new project run this at the public repository root. Preserve existing project code."),
    "node api/sdk/cli.mjs new my-tool " + template,
    t("只使用 api/sdk/ 的 .d.ts 和 api/reference/ 里存在的接口。根据实际需求最小化权限。", "只使用 api/sdk/ 的 .d.ts 與 api/reference/ 中實際存在的介面。僅申請需要的權限。", "Use only methods present in api/sdk/*.d.ts and api/reference/. Minimize permissions."),
    ...(theme ? [
      t("主题使用 appearance 权限，壁纸放根目录，动效用 appearance.motion。省略脚本。可把快捷操作单独放在 contributes.bindings。", "佈景主題使用 appearance 權限，桌布放根目錄，動效用 appearance.motion。省略指令碼。快捷操作可獨立放在 contributes.bindings。", "Style native controls with appearance. Use a root wallpaper and appearance.motion. Omit scripts. Declare shortcuts separately in contributes.bindings."),
      "node api/sdk/cli.mjs types LuminaAppearance --json --lang " + lang
    ] : [
      t("使用普通 JavaScript main(ctx)，默认只返回 Slint 原生 ui.page 或 ui.scene。仅在作者明确要求时使用 WebView2。自定义库放在 lib/。", "使用一般 JavaScript main(ctx)，預設僅回傳 Slint 原生 ui.page 或 ui.scene。僅在作者明確要求時使用 WebView2。自訂函式庫放在 lib/。", "Write plain JavaScript main(ctx). Use Slint ui.page or ui.scene. Opt into WebView2 only on an explicit request. Put custom libraries in lib/."),
      "node api/sdk/cli.mjs docs " + (meta.permissions.includes("ui.scene") ? "ui.scene" : "ui.page") + " --json --lang " + lang,
      t("仅隐藏、重排、插入原生工具时使用 contributes.layout。工具在 contributes.entries 声明。instance.menu 可附带 instanceId。顶层 lumina.mount 加载首个事件前要用的库。", "僅隱藏、重排或加入原生工具時使用 contributes.layout。工具在 contributes.entries 宣告。instance.menu 可附帶 instanceId。頂層 lumina.mount 載入首個事件前要用的函式庫。", "Use contributes.layout for native edits. Register tools in contributes.entries. An instance.menu entry can include instanceId. Mount event libraries at the top level with lumina.mount."),
      t("只在 contributes.pages 列出要接管的页面。按 ctx.app.page 渲染，单独打开时为 community。ui.webview2 仅限独立页，不能与 ui.scene 共用。", "僅在 contributes.pages 列出要接管的頁面。依 ctx.app.page 繪製，獨立開啟時為 community。ui.webview2 僅限獨立頁面，不能與 ui.scene 共用。", "List the overrides in contributes.pages. Render ctx.app.page, including community for standalone entry. ui.webview2 is standalone only and excludes ui.scene.")
    ]),
    ...(meta.permissions.includes("ui.scene") ? [
      t("如需保留玩家壁纸，给 ui.scene 传 wallpaper: true，留出透明区域。", "如需保留玩家桌布，給 ui.scene 傳入 wallpaper: true，留出透明區域。", "To keep the player’s wallpaper, pass wallpaper: true to ui.scene and leave transparent areas."),
      t("默认整页按 820 × 442、900 × 522、1080 × 642 检查，ctx.window 已扣顶栏。contributes.window 为 custom 时用全窗高度 480、560、680，每个场景须有 frame。", "預設整頁依 820 × 442、900 × 522、1080 × 642 檢查，ctx.window 已扣除頂列。contributes.window 為 custom 時用整個視窗高度 480、560、680，每個場景須有 frame。", "Test default scenes at 820 × 442, 900 × 522 and 1080 × 642. ctx.window already excludes the bar. With contributes.window set to custom use full heights 480, 560 and 680 and include frame on every scene.")
    ] : []),
    t("项目文件", "專案檔案", "Project files") + "  " + exampleFiles(template).join(", "),
    ...(exampleGroups.launcher.includes(template) ? [t("固定背景的玻璃材质由此工具预制", "固定背景的玻璃材質由此工具預先製作", "Bake glass for fixed backdrops here") + "  " + new URL(glassURL(template),base).href] : []),
    t("安装时说明权限，扩大范围时再提示。常规操作真实点击后直接执行。由启动器处理登录、选文件和整合包导入。禁止使用登录凭据、官方密钥、任意文件、DOM、fetch、require 或系统命令。", "安裝時說明權限，擴大範圍時再提示。一般操作由真實點選直接執行。登入、選取檔案及整合包匯入交由啟動器處理。禁止使用登入憑證、官方金鑰、任意檔案、DOM、fetch、require 或系統指令。", "Explain permissions at installation. Only broader access needs another prompt. Actions run directly on a real click. Keep sign-in, file picking and modpack import in Lumina. Never use credentials, official keys, arbitrary files, DOM, fetch, require or system commands."),
    t("给出能直接使用的文件、说明和实际测试结果，区分模拟与真实环境。不要代为发布或联网。", "給出可直接使用的檔案、說明及實際測試結果，區分模擬和真實環境。請勿代為發佈或連線。", "Provide working files, instructions and actual test results. Distinguish simulation from live tests. Do not publish or contact external services."),
    "node api/sdk/cli.mjs check my-tool",
    "node api/sdk/cli.mjs preview my-tool",
    "node api/sdk/cli.mjs pack my-tool"
  ].join("\n");
  $("brief").innerHTML = code(t("复制给 AI","複製給 AI","Prompt"), text, true);
}

function render(options = {}) {
  if (!rows.length) return;
  let [key, part = ""] = location.hash.slice(1).split("/");
  const method = key === "m" && rows.find(row => row.name === part);
  selected = method?.name || "";
  scope = method?.section || (key === "ref" && sections.includes(part) ? part : "");
  const query = $("query").value.trim();
  if (query) { selected = ""; scope = ""; }
  page = query || scope ? "reference" : Object.hasOwn(titles, key) && !sections.includes(key) ? key : "home";
  if (key === "main") page = "home";
  const template = Object.hasOwn(examples, part) ? part : "hello";
  document.title = (selected || title(scope || page)) + " · Lumina API 1";
  const navScroll = $("topics").scrollTop;
  chrome();
  $("topics").scrollTop = navScroll;
  if (!query) revealTopic();
  const content = $("content");
  content.classList.toggle("prose", !["home", "examples", "reference", "types"].includes(page));
  const pages = { home, examples: gallery, reference, types: typeDictionary, manifest: generator, assistant };
  if (Object.hasOwn(pages, page)) content.innerHTML = pages[page](template);
  else content.innerHTML = heading("Lumina API 1", title(page)) +
    chapter(page, { t, h, p, note, code, table, links, title, repo, spriteExample });
  if (page === "manifest") generate(true);
  if (page === "assistant") brief();
  content.removeAttribute("aria-busy");
  if (options.keepScroll) return;
  const target = selected ? $("api-" + selected) : !query && part ? $("s-" + part) : null;
  if (target?.matches("details.type-entry")) target.open = true;
  if (target) target.scrollIntoView({ block: "start" });
  else window.scrollTo(0, 0);
}
function navigate() {
  category = "all";
  $("query").value = "";
  menu(false);
  render();
}
function updateParams() {
  const url = new URL(location.href);
  url.searchParams.set("lang", lang);
  url.searchParams.set("theme", currentMode);
  history.replaceState(null, "", url);
}
function settings() {
  const stored = ["extName", "extId", "extOrigin", "extServer", "extAuthor", "extVersion", "goal", "template"]
    .filter(id => $(id)).map(id => [id, $(id).value]);
  const openTypes = [...document.querySelectorAll('.type-entry[open][id]')].map(el => el.id);
  const expanded = [...document.querySelectorAll(".method .field-guide[open]")].map(panel => [
    panel.closest(".method").id, [...panel.querySelectorAll(".type-entry[open]")].map(el => el.dataset.type)
  ]);
  const searchOpen = !!document.querySelector(".search-types[open]");
  const open = [...document.querySelectorAll(".method[open]")].map(el => [el.id, !!el.querySelector(".remedies[open]")]);
  updateParams();
  render({ keepScroll:true });
  for (const [id, value] of stored) if ($(id)) $(id).value = value;
  if (page === "manifest") generate(false);
  if (page === "assistant") brief();
  if (searchOpen && document.querySelector(".search-types")) document.querySelector(".search-types").open = true;
  for (const id of openTypes) if ($(id)) $(id).open = true;
  for (const [id, errorsOpen] of open) if ($(id)) {
    fillMethod($(id));
    $(id).open = true;
    if (errorsOpen) $(id).querySelector(".remedies").open = true;
  }
  for (const [id, names] of expanded) {
    const panel = $(id)?.querySelector(".field-guide");
    if (!panel) continue;
    fillTypes(panel);
    panel.open = true;
    for (const child of panel.querySelectorAll(".type-entry")) child.open = names.includes(child.dataset.type);
  }
}
$("lang").onchange = () => {
  lang = $("lang").value;
  preference("lang", lang);
  settings();
};
$("mode").onclick = () => {
  currentMode = currentMode === "light" ? "dark" : "light";
  document.documentElement.dataset.mode = currentMode;
  preference("theme", currentMode);
  settings();
};
$("curtain").onclick = () => menu(false);
$("menu").onclick = () => menu(!document.body.classList.contains("open"));
$("skip").onclick = e => { e.preventDefault(); menu(false); $("main").focus(); };
$("query").oninput = () => { menu(false); render(); };
$("query").onfocus = () => menu(false);
$("query").onkeydown = e => {
  if (e.key === "Enter") {
    const first = document.querySelector(".method");
    if (first) { e.preventDefault(); first.open = true; first.querySelector("summary").focus(); }
  }
};
$("content").oninput = e => {
  if (!e.target.closest("#fields")) return;
  if (e.target.id === "template") {
    const url = new URL(location.href);
    url.hash = page + "/" + e.target.value;
    history.replaceState(null, "", url);
  }
  if (page === "manifest") generate(e.target.id === "template");
  if (page === "assistant") brief();
};
addEventListener("keydown", e => {
  if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") ||
      (e.key === "/" && !e.target.matches("input, textarea, select"))) {
    e.preventDefault();
    $("query").focus();
    $("query").select();
  } else if (e.key === "Escape") {
    if (document.body.classList.contains("open")) { menu(false); $("menu").focus(); }
    if (document.activeElement === $("query")) {
      $("query").value = ""; $("query").blur(); render();
    }
  }
});
addEventListener("hashchange", navigate);
addEventListener("click", async e => {
  const link = e.target.closest("a");
  if (link?.getAttribute("href")?.startsWith("#") && !e.ctrlKey && !e.metaKey) {
    menu(false);
    if (link.hash === location.hash) { e.preventDefault(); navigate(); }
  }
  const button = e.target.closest("button");
  if (!button) return;
  if (button.dataset.cover) {
    cover = button.dataset.cover;
    $("cover").innerHTML = coverImage();
    $("cover").querySelector('[aria-pressed="true"]').focus({ preventScroll:true });
  } else if (button.dataset.category) {
    category = button.dataset.category;
    for (const label of document.querySelectorAll("[data-category]"))
      label.setAttribute("aria-pressed", String(label === button));
    for (const sample of document.querySelectorAll("[data-sample]"))
      sample.hidden = category !== "all" && !exampleGroups[category].includes(sample.dataset.sample);
  } else if (button.hasAttribute("data-copy")) {
    const node = button.closest(".snippet").querySelector("code");
    await copy(node.textContent, node);
  } else if (button.dataset.copyType) {
    const entry = byType.get(button.dataset.copyType);
    if (!entry) return;
    const body = button.closest(".type-body");
    const json = JSON.stringify({ api: 1, lang, type: localizeType(entry, lang) }, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      message(t("已复制类型说明", "已複製型別說明", "Type copied"));
    } catch {
      if (!body.querySelector(".json-proof")) body.insertAdjacentHTML("beforeend",
        '<div class="json-proof">' + code("JSON", json, true) + "</div>");
      await copy(json, body.querySelector(".json-proof code"));
    }
  } else if (button.dataset.typeMethods) {
    $("query").value = button.dataset.typeMethods;
    render();
    $("results")?.scrollIntoView({ block: "start" });
  } else if (button.dataset.ai) {
    await copyMethod(button);
  } else if (button.dataset.url) {
    const url = new URL(location.href);
    url.search = "?lang=" + lang;
    url.hash = "m/" + button.dataset.url;
    try {
      await navigator.clipboard.writeText(url.href);
      message(t("已复制链接", "已複製連結", "Link copied"));
    } catch {
      location.hash = url.hash;
      message(t("请从地址栏复制", "請從網址列複製", "Copy from the address bar."));
    }
  } else if (button.dataset.download) {
    button.disabled = true;
    try {
      const pkg = button.dataset.download === "ripples" ? await loadRippleExample(rippleMotion) : await loadExample(button.dataset.download);
      validatePackage(pkg, lang);
      downloadPackage(pkg);
      message(pkg.id + ".lumina.json");
    } catch {
      message(t("示例加载失败，请刷新后重试。","範例載入失敗，請重新整理後重試。","Could not load the example. Refresh and try again."));
    } finally { button.disabled = false; }
  }
});
matchMedia("(max-width:960px)").addEventListener("change", () => menu(false));

async function read(path) {
  const response = await fetch(path);
  if (!response.ok) throw Error(path);
  return response.json();
}
try {
  chrome();
  const [groups, manifests, types] = await Promise.all([
    Promise.all(sections.map(async section => (await read("./reference/" + section + ".json")).map(row => ({
      ...row, section,
      library: section.startsWith("kit-") ? section.slice(4) : null,
      search: methodKeywords(row, section, section.startsWith("kit-") && section.slice(4)) + " " + titles[section].join(" ").toLowerCase()
    })))),
    Promise.all(Object.keys(examples).map(async id => [id, validateManifest(await read("./examples/" + id + "/lumina.json"))])),
    Promise.all(typeGroups.map(async group => (await read("./types/" + group + ".json")).map(type => ({ ...type, group }))))
  ]);
  contracts = types.flat();
  for (const entry of contracts) byType.set(entry.name, entry);
  rows = groups.flat();
  for (const row of rows) row.types = methodTypes(byType, row);
  list = Object.fromEntries(manifests);
  for (const key of Object.keys(titles)) {
    const flatten = (...words) => words.flat(4).join(" ");
    const index = languages.map((_, i) => chapter(key, {
      t: (...words) => words[i], title: key => titles[key][i], repo, note: flatten,
      h: flatten, p: flatten, table: flatten, code: flatten, links: flatten
    })).join(" ");
    if (index) guideIndex.set(key, index);
  }
  guideIndex.set("examples", Object.entries(list).map(([key, pkg]) =>
    [key, ...Object.values(pkg.name), ...Object.values(pkg.description)].join(" ")).join(" "));
  render();
} catch (error) {
  $("content").removeAttribute("aria-busy");
  $("content").innerHTML = "<h1>Lumina API 1</h1>" +
    note("载入失败。请刷新，或从 GitHub 阅读开发指南。", "載入失敗。請重新整理，或從 GitHub 閱讀開發指南。", "Could not load the guide. Refresh or open the README on GitHub.") +
    links([repo + "/blob/main/api/README.md", "README ↗"]);
  console.error(error);
}
