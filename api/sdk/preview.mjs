// One isolated worker handles each event. The only host here is the in-memory simulator.
import { createNative } from "./native.mjs";
import { loadExample, downloadPackage } from "./examples.mjs";
import { APPEARANCE_PAGES, MAX_WALLPAPER, validatePackage, validateWallpaper } from "./validate.mjs";
import { WINDOW } from "./contract.mjs";
import { createAppearance, routeLabel } from "./appearance-preview.mjs";

if (document.readyState === "loading" || !window.createSimulator)
  await new Promise(resolve => addEventListener("DOMContentLoaded", resolve, { once: true }));

const $ = id => document.getElementById(id);
const lang = $("language"), theme = $("theme"), frame = $("surface"), viewport = $("viewportShell");
const area = $("viewportArea"), preset = $("viewport");
const kind = $("previewKind"), route = $("pageRoute");
const params = new URLSearchParams(location.search || location.hash.slice(1));
const local = location.protocol === "http:" && location.pathname === "/" && location.hostname === "127.0.0.1";
const demo = !local && params.get("demo");
const labels = {
  expand: ["专注预览", "專注預覽", "Focus preview"],
  shrink: ["退出专注预览", "退出專注預覽", "Exit focus view"],
  clipboardTitle: ["模拟剪贴板 · 仅本页", "模擬剪貼簿 · 僅限本頁", "Simulated clipboard · This preview only"],
  exportTitle: ["待导出文本", "待匯出文字", "Text export"],
  exportHelp: ["将模拟数据另存为 .txt 文件。", "將模擬資料另存為 .txt 檔案。", "This export contains sample data. Choose Download to save a text file."],
  saveText: ["下载文本", "下載文字", "Download .txt"],
  preview: ["模拟预览", "模擬預覽", "Preview"],
  local: ["本地预览", "本機預覽", "Local preview"],
  mock: ["本地预览 · 自定义数据", "本機預覽 · 自訂資料", "Local preview · Custom data"],
  mockNote: ["mock.json · 仅在本机模拟，不会联网或启动游戏", "mock.json · 僅在本機模擬，不會連線或啟動遊戲", "mock.json · Local simulation only, no live requests or game launches"],
  custom: ["自定义", "自訂", "Custom"],
  unmatched: ["未匹配模拟规则", "未符合模擬規則", "No matching mock"],
  note: ["模拟数据 · 不连接游戏服务，不启动游戏", "模擬資料 · 不連線遊戲服務，不啟動遊戲", "Simulated data · No live service calls or game launches"],
  collectionNote: ["列表交互模拟 · 实际动效以 Slint 为准", "清單互動模擬 · 實際動效以 Slint 為準", "Simulated list controls · Check motion in Slint"],
  scrollNote: ["滚动区域模拟 · 按住 Shift 滚轮横移，实际手感以 Slint 为准", "捲動區域模擬 · 按住 Shift 滾輪橫移，實際手感以 Slint 為準", "Scroll preview · Shift + wheel moves horizontally. Check interaction in Slint."],
  frameNote: ["全窗模拟 · 窗口操作仅在预览中演示", "全視窗模擬 · 視窗操作僅在預覽中示範", "Full-window simulation · Window controls are preview only"],
  entryMenu: ["功能入口", "功能入口", "Tools"],
  wallpaperNote: ["壁纸模拟 · 仅使用本包或本页选择的图片", "桌布模擬 · 僅使用此套件或此頁選取的圖片", "Wallpaper preview · This package or a local PNG only"],
  previewKind: ["预览内容", "預覽內容", "Preview mode"],
  appearance: ["原生换肤", "原生換膚", "Native theme"],
  bindings: ["手势绑定", "手勢綁定", "Shortcuts"],
  layout: ["原生布局", "原生版面", "Native layout"],
  combined: ["组合预览", "組合預覽", "Combined preview"],
  layoutNote: ["原生布局模拟 · 实际排版与可用功能以 Slint 启动器为准", "原生版面模擬 · 實際排版與可用功能以 Slint 啟動器為準", "Native layout preview · Confirm spacing and available actions in Slint"],
  extension: ["扩展页", "擴充功能頁", "Extension page"],
  pageRoute: ["当前页面", "目前頁面", "Active page"],
  themeNote: ["原生样式模拟 · 控件、材质与手势以 Slint 启动器为准", "原生樣式模擬 · 控制項、材質與手勢以 Slint 啟動器為準", "Native theme approximation · Check controls, materials and gestures in Slint"],
  selectPng: ["换壁纸", "換桌布", "Choose PNG"],
  resetPng: ["还原壁纸", "還原桌布", "Restore wallpaper"],
  pngHelp: ["PNG 仅在此页预览，不写入扩展包", "PNG 僅在此頁預覽，不寫入擴充套件", "Local PNG preview only. The package stays unchanged."],
  badPng: ["无法读取 PNG", "無法讀取 PNG", "Cannot read PNG"],
  refresh: ["刷新", "重新整理", "Refresh"],
  restart: ["重置", "重設", "Reset"],
  logToggle: ["事件", "事件", "Events"],
  logTitle: ["最近 40 条事件", "最近 40 筆事件", "Recent events · 40 max"],
  watchLabel: ["模拟变更通知", "模擬變更通知", "Simulate a change"],
  watchHelp: ["点击已订阅的主题发送通知，模拟数据保持不变。", "按一下已訂閱的主題傳送通知，模擬資料保持不變。", "Choose a subscribed topic to send a notification. Sample data stays the same."],
  cancelJob: ["取消", "取消", "Cancel"],
  jobTitle: ["模拟任务", "模擬工作", "Simulated tasks"],
  finishJob: ["完成模拟", "完成模擬", "Finish simulation"],
  jobReady: ["模拟任务已完成", "模擬工作已完成", "Simulation complete"],
  packReady: ["下载模拟完成。启动器会在此打开整合包导入预览。", "下載模擬完成。啟動器會在此開啟整合包匯入預覽。", "Simulated download complete. The launcher would open the modpack import preview."],
  pack_pick: ["选择整合包", "選擇整合包", "Choose modpack"],
  pack_import: ["导入整合包", "匯入整合包", "Import modpack"],
  pack_export: ["导出实例", "匯出實例", "Export instance"],
  jobPending: ["打开“事件”完成或取消模拟任务", "開啟「事件」完成或取消模擬工作", "Open Events to finish or cancel the simulation"],
  jobCancelled: ["已取消模拟操作", "已取消模擬操作", "Simulation cancelled"],
  jobFailed: ["已模拟失败", "已模擬失敗", "Simulated failure"],
  failJob: ["模拟失败", "模擬失敗", "Simulate failure"],
  javaScan: ["扫描 Java", "掃描 Java", "Scan for Java"],
  javaInstall: ["安装 Java", "安裝 Java", "Install Java"],
  javaCancel: ["取消 Java 安装", "取消 Java 安裝", "Cancel Java installation"],
  javaImport: ["导入 Java", "匯入 Java", "Import Java"],
  checkNetwork: ["检查网络", "檢查網路", "Check network"],
  probeRoutes: ["下载线路测速", "下載線路測速", "Test download routes"],
  unavailableAction: ["当前状态下此操作不可用", "目前狀態下此操作無法使用", "Unavailable in the current state"],
  install_playWorld: ["启动存档", "啟動存檔", "Launch world"],
  install_cancelStart: ["取消启动", "取消啟動", "Cancel launch"],
  install_launch: ["启动游戏", "啟動遊戲", "Launch game"],
  install_join: ["加入服务器", "加入伺服器", "Join server"],
  pinned: ["请先解除 Mod 版本锁定", "請先解除模組版本鎖定", "Unpin this mod first"],
  noUpdate: ["当前没有可用更新", "目前沒有可用更新", "No update available"],
  unsupported: ["当前实例或版本不兼容", "目前實例或版本不相容", "Incompatible instance or version"],
  unavailable: ["预览只提供 Modrinth 模拟数据", "預覽僅提供 Modrinth 模擬資料", "Preview includes only simulated Modrinth data"],
  busy: ["实例正在运行或有任务尚未完成", "實例正在執行或有工作尚未完成", "Instance is running or has a pending task"],
  installed: ["已安装此文件，请刷新列表", "已安裝此檔案，請重新整理清單", "File already installed. Refresh the list."],
  notFound: ["模拟数据中找不到目标项目、版本或实例", "模擬資料中找不到目標專案、版本或實例", "No matching preview project, version or instance"],
  sheetLimit: ["最多可叠加 8 层，请先返回", "最多可疊加 8 層，請先返回", "Go back before opening a ninth sheet"],
  download: ["下载示例", "下載範例", "Get package"],
  closeLog: ["关闭", "關閉", "Close"],
  resetHelp: ["重置示例、状态和模拟存储", "重設範例、狀態與模擬儲存空間", "Clear the preview, state and virtual storage"],
  light: ["浅色", "淺色", "Light"], dark: ["深色", "深色", "Dark"],
  theme: ["主题", "佈景主題", "Theme"], language: ["语言", "語言", "Language"],
  viewport: ["启动器窗口尺寸", "啟動器視窗尺寸", "Launcher window size"],
  defaultWindow: ["默认", "預設", "Default"],
  protected: ["宿主顶栏", "宿主頂欄", "Host title bar"],
  contentArea: ["可用区域", "可用區域", "Content area"],
  fit: ["自适应", "自動調整", "Fit"],
  loading: ["读取中…", "讀取中…", "Loading…"],
  action: ["已模拟", "已模擬", "Simulated"],
  timeout: ["脚本超时，已停止。", "指令碼逾時，已停止。", "Script timed out and was stopped."],
  failed: ["无法预览", "無法預覽", "Preview failed"],
  missing: ["请从示例库打开预览。", "請從範例庫開啟預覽。", "Open a preview from the example gallery."],
  ready: ["已更新", "已更新", "Updated"],
  previewOnly: ["只在预览中模拟", "僅在預覽中模擬", "Simulated in preview only"]
};
const languages = ["zh-CN", "zh-TW", "en"];
const t = key => labels[key][languages.indexOf(lang.value)];
if (Array.from(preset.options).some(option => option.value === params.get("size"))) preset.value = params.get("size");
lang.value = languages.includes(params.get("lang")) ? params.get("lang") :
  /^zh-(tw|hk|mo|hant)/i.test(navigator.language) ? "zh-TW" : /^zh/i.test(navigator.language) ? "zh-CN" : "en";
const dark = matchMedia("(prefers-color-scheme: dark)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
theme.value = ["light", "dark", "oled"].includes(params.get("theme")) ? params.get("theme") : dark.matches ? "dark" : "light";
let pkg, fixtures = null, etag, lastSource, simulator, current, ready = false, pending, view, revision = 0;
let sdk, localWallpaper, recovering = false;
let observed = [], changeTimer;
let activeProject, activeLocal, activeDecision = null;
const parents = [];
const sheets = new Set(["contentDetail", "createInstance", "changeLoader", "taskCenter", "importModpack", "localMod", "modVersions"]);
const projectKey = ref => ref ? [ref.source, ref.type, ref.id].join(":") : "";
const foregroundBusy = () => current && current.type !== "tick" && current.type !== "change";
const scripted = project => !!project && Object.hasOwn(project, "main");
const showingTheme = () => !!pkg && kind.value !== "extension";
const customWindow = () => recovering || !showingTheme() && pkg?.contributes?.window === "custom";
const showingWallpaper = () => showingTheme() ? ["appearance", "combined"].includes(kind.value) && !!pkg.appearance?.background : view?.scene?.wallpaper === true;
const offersLayout = project => !!project?.contributes?.layout || project?.contributes?.tab !== undefined;
const showingLayout = () => offersLayout(pkg) && ["layout", "combined"].includes(kind.value);
const ownEntries = () => pkg?.contributes?.entries ?? [];
function modes(project) {
  const options = [project?.appearance && "appearance", offersLayout(project) && "layout",
    project?.contributes?.bindings && "bindings"].filter(Boolean);
  return [(!project || scripted(project)) && "extension", options.length > 1 && "combined", ...options].filter(Boolean);
}
let storage = {}, state = {}, form = {}, tick, count = 0, editVersion = 0;
const encoder = new TextEncoder();
const bytes = value => encoder.encode(JSON.stringify(value)).length;
const status = text => { $("status").textContent = text; };
function note(message) {
  const line = document.createElement("li");
  line.textContent = (++count).toString().padStart(2, "0") + "  " + message;
  $("log").prepend(line);
  if ($("log").childElementCount > 40) $("log").lastChild.remove();
}
function report(message) {
  clearTimeout(tick);
  subscriptions([]);
  status(t("failed"));
  $("diagnostic").textContent = String(message).slice(0, 600);
  $("diagnostic").hidden = false;
  if (customWindow()) {
    native.reset();
    view = undefined;
    layoutWindow();
  } else native.reject();
  // Script errors can contain arbitrary response data. Keep diagnostics out of the event log.
  note(t("failed"));
}
function title() {
  const name = pkg?.name;
  $("appName").textContent = typeof name === "string" ? name : name?.[lang.value] ?? "";
  $("shellOwner").textContent = "/  " + [$("appName").textContent, pkg?.id].filter(Boolean).join(" · ");
  document.title = [$("appName").textContent, "Lumina", t("preview")].filter(Boolean).join(" · ");
}
function layoutWindow() {
  const permissions = showingTheme() ? [] : pkg?.permissions;
  const custom = customWindow();
  const size = createSimulator.viewport(permissions, preset.value, area.clientWidth, area.clientHeight, custom);
  const { width, height, scale } = size;
  // Loading and failed frames retain the protected strip. The script always
  // receives the final full-window measurement, even on its first render.
  const bar = custom && (!view?.scene || !$("diagnostic").hidden) ? WINDOW.title : size.bar;
  viewport.dataset.size = preset.value;
  viewport.style.width = width + "px";
  viewport.style.height = height + "px";
  viewport.style.setProperty("--preview-scale", scale);
  viewport.style.setProperty("--bar-height", bar + "px");
  $("shellBar").hidden = !bar;
  if (bar) {
    const label = t("protected") + " " + bar + " px　·　" + t("contentArea") + " " + width + " × " + (height - bar);
    if ($("shellInfo").textContent !== label) $("shellInfo").textContent = label;
  }
  return size;
}
function wallpaperControls() {
  $("selectPng").hidden = !showingWallpaper();
  $("selectPng").title = t("pngHelp");
  $("resetPng").hidden = $("selectPng").hidden || !localWallpaper;
}
function wallpaperWarning(message = t("badPng")) {
  // A rejected local image must not break an otherwise usable scene.
  status(message);
  note(t("badPng"));
}
function controls() {
  const choices = modes(pkg);
  const requested = kind.value || params.get("mode");
  const active = choices.includes(requested) ? requested : choices[0];
  kind.replaceChildren(...choices.map(name => new Option(t(name), name)));
  kind.value = active;
  kind.hidden = choices.length < 2;
  const appearance = showingTheme();
  const selected = route.value || params.get("page");
  const pages = appearance ? [...APPEARANCE_PAGES] : ["community", ...(pkg?.contributes?.pages ?? [])];
  if (showingLayout()) pages.splice(1, 0, "emptyHome");
  route.replaceChildren(...pages.map(page => new Option(routeLabel(page, lang.value) + " · " + page, page)));
  const entries = appearance ? [] : ownEntries();
  for (const { id, title } of entries) {
    const label = typeof title === "string" ? title : title[lang.value] ?? title.en ?? title["zh-CN"] ?? id;
    route.add(new Option(t("entryMenu") + " · " + label, "entry:" + id));
  }
  route.hidden = pages.length < 2 && !entries.length;
  route.value = pages.includes(selected) ? selected : pages[0];
  wallpaperControls();
  $("note").textContent = t(showingLayout() ? "layoutNote" : appearance ? "themeNote" : customWindow() ? "frameNote" : fixtures ? "mockNote" : "note");
}
function translate() {
  document.documentElement.lang = lang.value;
  document.documentElement.dataset.skin = theme.value;
  for (const key of ["refresh", "restart", "download", "logTitle", "logToggle", "closeLog", "selectPng", "resetPng",
    "watchLabel", "watchHelp", "jobTitle", "clipboardTitle"]) $(key).textContent = t(key);
  for (const key of ["theme", "language", "viewport", "pageRoute", "previewKind"]) $(key).setAttribute("aria-label", t(key));
  $("restart").title = t("resetHelp");
  $("mode").textContent = t(fixtures ? "mock" : local ? "local" : "preview");
  controls();
  renderJobs();
  preset.options[0].textContent = t("fit");
  preset.querySelector('[value="default"]').textContent = "900 × 560 · " + t("defaultWindow");
  theme.options[0].textContent = t("light");
  theme.options[1].textContent = t("dark");
  $("closeExport").textContent = t("closeLog");
  $("saveText").textContent = t("saveText");
  const expand = $("expand");
  expand.title = t(expand.getAttribute("aria-pressed") === "true" ? "shrink" : "expand");
  expand.setAttribute("aria-label", expand.title);
  title();
  layoutWindow();
}
translate();
function openEntry(id, instanceId) {
  if (!ownEntries().some(entry => entry.id === id)) return;
  if (showingTheme()) {
    kind.value = "extension";
    controls();
  }
  route.value = "community";
  clearSheets();
  dispatch({ type: "entry", id, ...(instanceId ? { instanceId } : {}) });
}
function windowControl(role) {
  if (!customWindow()) return;
  const message = t("previewOnly") + " · " + routeLabel("window_" + role, lang.value);
  status(message);
  note(message);
}
const appearance = createAppearance($("appearance"), {
  select(id) { if (simulator?.selectNative(id)) resetDecisions(); },
  go(page, instanceId) {
    if (page.startsWith("entry:")) return openEntry(page.slice(6), instanceId);
    if (page === "community" && scripted(pkg)) page = "self";
    if (page === "self") { kind.value = "extension"; controls(); page = "community"; }
    route.value = page;
    dispatch({ type: "context" });
  },
  notify(text) { note(text); status(text); }, error: report
});
const native = createNative($("native"), {
  windowControl,
  nativePart(target, instanceId) {
    if (!pkg || foregroundBusy() || showingTheme()) return;
    if (target.startsWith("entry:")) return openEntry(target.slice(6));
    if (target === "launch") return handleRequest({ type: "launch" }, simulator.launchButton(), false);
    const info = t("previewOnly") + " · " + routeLabel(target, lang.value);
    status(info);
    note(info);
    // A host control can update the simulated context, never an action ID.
    const select = instanceId && ["select", "overview", "instanceSettings", "mods"].includes(target);
    const changed = select && simulator.apply({ type: "select", id: instanceId });
    if (changed) resetDecisions();
    if (target === "self" || pkg.contributes?.pages?.includes(target)) {
      showPage(target === "self" ? "community" : target);
    } else if (select && !(changed && removeLocal())) updateContext(true);
  },
  gesture(event) { dispatch(event); },
  scroll(event) {
    if (pkg && !showingTheme() && !foregroundBusy() && view?.scene?.layers.some(layer =>
      layer.kind === "scroll" && layer.id === event.id && layer.scroll?.notify)) dispatch(event);
  },
  collection(event) {
    if (!pkg || showingTheme() || foregroundBusy()) return false;
    dispatch(event);
    return true;
  },
  action(id, value, inputs) {
    if (bytes(inputs) > 65536) { status("quota_exceeded"); return; }
    form = inputs;
    dispatch({ type: "action", id, value });
  },
  edit(inputs) {
    if (bytes(inputs) > 65536) { status("quota_exceeded"); return form; }
    form = inputs;
  }
});
function post() {
  if (ready && pending) {
    frame.contentWindow.postMessage(pending, "*"); // sandbox has a unique opaque origin
    pending = null;
  }
}
window.addEventListener("message", event => {
  const m = event.data;
  if (event.source !== frame.contentWindow || event.origin !== "null" || !m || frame.hidden) return;
  if (m.type === "ready") { ready = true; post(); return; }
  if (m.revision !== revision || !view?.screen || !m.form) return;
  if (bytes(m.form) > 65536) { status("quota_exceeded"); return; }
  if (!Object.entries(m.form).every(([name, value]) => view.screen.inputs.includes(name) &&
      typeof value === "string" && [...value].length <= 1024)) return;
  if (m.type === "edit") {
    editVersion = m.editVersion;
    form = m.form;
  }
  if (m.type === "action" && view.screen.actions.includes(m.id)) {
    editVersion = m.editVersion;
    form = m.form;
    dispatch({ type: "action", id: m.id, value: m.value });
  }
});

function render(next, input, sentEditVersion) {
  if (input.window.custom && !next.scene) throw Error("invalid_frame");
  const sent = input.form;
  const extra = Object.fromEntries(Object.entries(form).filter(([name, value]) => sent[name] !== value));
  const nativeForm = next.screen ? null : Object.fromEntries((next.scene?.layers ?? next.rows.flat())
    .filter(c => c.kind === "input").map(c => [c.id, extra[c.id] ?? c.value]));
  if (nativeForm && bytes(nativeForm) > 65536) throw Error("quota_exceeded");
  view = next;
  wallpaperControls();
  if (input.window.custom) layoutWindow();
  $("note").textContent = t(input.window.custom ? "frameNote" :
    next.scene?.layers.some(layer => layer.kind === "scroll") ? "scrollNote" :
    next.scene?.wallpaper ? "wallpaperNote" :
    next.scene?.layers.some(layer => layer.kind === "collection") ? "collectionNote" :
    fixtures ? "mockNote" : "note");
  const options = { locale: lang.value, theme: theme.value, reducedMotion: reduced.matches, form: extra };
  revision++;
  if (view.screen) {
    if (!pkg.permissions.includes("ui.webview2")) throw Error("permission_denied");
    if (!$("native").hidden) native.reset();
    $("native").hidden = true;
    frame.hidden = false;
    const screen = view.screen;
    form = Object.fromEntries(Object.entries(extra).filter(([key]) => screen.inputs.includes(key)));
    pending = { type: "render", html: screen.html, actions: screen.actions, inputs: screen.inputs,
      revision, editVersion: sentEditVersion, styles: pkg.styles + "\n" + (view.css || ""), ...options };
    if (!frame.hasAttribute("src")) frame.src = "./surface.html";
    post();
  } else {
    if (view.scene && !pkg.permissions.includes("ui.scene")) throw Error("permission_denied");
    if (!frame.hidden) { frame.hidden = true; frame.removeAttribute("src"); ready = false; pending = null; }
    $("native").hidden = false;
    native.render(view, { ...options, assets: pkg.assets ?? {}, host: {
      permissions: pkg.permissions, bindings: pkg.contributes?.bindings, instances: input.instances, current: input.current,
      accounts: input.accounts, icons: simulator.icons, iconKey: simulator.iconKey,
      appearance: pkg.appearance, page: input.app.page, custom: input.window.custom, projectKey: input.localMod ?? projectKey(input.project),
      localWallpaper, wallpaper: pkg.wallpaper, wallpaperError: wallpaperWarning
    } });
    form = nativeForm;
  }
}

function stop() {
  if (!current) return;
  clearTimeout(current.timeout);
  current.worker.terminate();
  current = null;
}
function discardChanges() {
  clearTimeout(changeTimer);
  changeTimer = undefined;
  simulator?.takeChanges();
}
function subscriptions(topics) {
  simulator?.watch(topics);
  if (!topics.length) discardChanges();
  if (observed.length === topics.length && topics.every((topic, i) => topic === observed[i])) return;
  observed = topics;
  $("watchPanel").hidden = !topics.length;
  $("watchTopics").replaceChildren(...topics.map(topic => {
    const node = document.createElement("button");
    node.textContent = node.dataset.topic = topic;
    node.onclick = () => queueChange(topic);
    return node;
  }));
}
// One pending delivery per visible preview. A busy worker or a file dialog
// resumes the queue on completion, without a periodic observer timer.
function queueChange(...topics) {
  if (!simulator || showingTheme() || document.hidden || !$("diagnostic").hidden) {
    discardChanges();
    return false;
  }
  if (!simulator.notify(...topics)) return false;
  if (changeTimer === undefined && !current && !$("exportPanel").open)
    changeTimer = setTimeout(flushChanges, 60);
  return true;
}
function flushChanges() {
  changeTimer = undefined;
  if (document.hidden || showingTheme() || !$("diagnostic").hidden) return discardChanges();
  if (current || $("exportPanel").open) return;
  if (native.interacting()) return void queueChange();
  const event = simulator?.takeChanges();
  if (event) dispatch(event);
}
function updateContext(preserveStatus, ...topics) {
  if (!queueChange(...topics)) dispatch({ type: "context" }, preserveStatus);
}
function resetDecisions() {
  activeDecision = null;
  for (const sheet of parents) sheet.decision = null;
}
function clearSheets() {
  parents.length = 0;
  activeProject = undefined;
  activeLocal = undefined;
  activeDecision = null;
}
function showPage(target, project, localMod) {
  if (!sheets.has(target)) {
    clearSheets();
    route.value = target;
    updateContext(true, "navigation");
    return;
  }
  if (target === route.value && projectKey(activeProject) === projectKey(project) && activeLocal === localMod) return schedule();
  if (parents.length === 8) {
    status(t("sheetLimit"));
    note(t("sheetLimit"));
    schedule();
    return;
  }
  parents.push({ page: route.value, project: activeProject, localMod: activeLocal, decision: activeDecision, state, form });
  activeProject = project;
  activeLocal = localMod;
  activeDecision = null;
  subscriptions([]);
  route.value = target;
  state = {};
  form = {};
  editVersion++;
  dispatch({ type: "open" });
}
function back() {
  const previous = parents.pop();
  if (!previous) throw Error("invalid_argument");
  subscriptions([]);
  activeProject = previous.project;
  activeLocal = previous.localMod;
  activeDecision = previous.decision;
  state = previous.state;
  form = previous.form;
  route.value = previous.page;
  editVersion++;
  dispatch({ type: "context" });
}
function renameLocal(previous, filename) {
  if (activeLocal === previous) activeLocal = filename;
  for (const page of parents) if (page.localMod === previous) page.localMod = filename;
}
function removeLocal(filename) {
  for (let i = parents.length - 1; i >= 0; i--) {
    if (parents[i].localMod && (!filename || parents[i].localMod === filename)) parents.splice(i, 1);
  }
  if (!activeLocal || filename && filename !== activeLocal) return false;
  if (parents.length) back();
  else showPage("community");
  return true;
}
function renderJobs() {
  const jobs = simulator ? [...simulator.pendingStarts(), ...simulator.pendingInstalls(),
    ...simulator.pendingSystems(), ...simulator.pendingPacks()] : [];
  $("jobPanel").hidden = !jobs.length || showingTheme();
  $("jobList").replaceChildren(...jobs.map(job => {
    const row = document.createElement("article");
    const name = document.createElement("span");
    const diagnostic = job.kind === "checkNetwork" || job.kind === "probeRoutes";
    name.textContent = job.pack ? [t("pack_" + job.kind), job.format].filter(Boolean).join(" · ") :
      job.system ? [t(job.cancelling ? "javaCancel" : job.kind), job.major, job.vendor].filter(Boolean).join(" · ") :
      job.state ? t(job.state === "starting" ? "install_" + job.kind : "install_cancelStart") + " · " + job.title : job.title;
    row.append(name);
    for (const complete of job.cancelling || job.state === "cancelling" ? [true] : [true, false]) {
      const button = document.createElement("button");
      button.textContent = t(complete ? "finishJob" : diagnostic ? "failJob" : "cancelJob");
      button.dataset.job = complete ? "finish" : "cancel";
      button.onclick = () => {
        const result = job.pack ? simulator.finishPack(job.id, complete) : job.system ? simulator.finishSystem(job.id, complete) :
          job.state ? simulator.finishStart(job.id, complete) : simulator.finishInstall(job.id, complete);
        renderJobs();
        if (!result.ok) return;
        if (result.value.previous) renameLocal(result.value.previous, result.value.filename);
        const message = t(result.value.failed ? "jobFailed" : !complete || job.cancelling ? diagnostic ? "jobFailed" : "jobCancelled" :
          result.value.kind === "modpack" ? "packReady" : "jobReady");
        note(message);
        status(message);
        if (!current) updateContext(true);
        else queueChange();
      };
      row.append(button);
    }
    return row;
  }));
}
function explainInstall(error) {
  const key = { instance_busy: "busy", incompatible_version: "unsupported", incompatible: "unsupported",
    mod_pinned: "pinned", no_update: "noUpdate", unavailable: "unavailableAction",
    source_unavailable: "unavailable", not_found: "notFound", no_instance: "notFound", already_installed: "installed" }[error];
  return key ? t(key) + " · " + error : error;
}
function handleRequest(effect, result, scripted = true, otherInstance = false) {
  if (scripted) activeDecision = simulator.lastResult();
  if (!result.ok) {
    const message = explainInstall(result.error);
    status(message);
    note(message);
    updateContext(true);
    return;
  }
  const { page, native, name } = result.value;
  if (page || native) {
    if (effect.type === "section" && result.value.changed) resetDecisions();
    if (native === "wardrobe" && pkg.contributes?.pages?.includes(native)) return showPage(native);
    if (page && pkg.contributes?.pages?.includes(page)) return showPage(page, undefined, name);
    const message = t("previewOnly") + " · " + routeLabel(page ?? native, lang.value);
    status(message);
    note(message);
    if (effect.type === "section" && result.value.changed) {
      if (!removeLocal()) updateContext(true);
      return;
    }
    return schedule();
  }
  if (effect.type === "setting") {
    const patch = effect.key === "patch" ? effect.value : { [effect.key]: effect.value };
    if (patch.theme) theme.value = patch.theme === "system" ? (dark.matches ? "dark" : "light") : patch.theme;
    if (patch.locale) lang.value = patch.locale === "zh-CN" ? "zh-CN" : "en";
    translate();
  }
  if (effect.type === "system" && effect.request.kind === "resetSize") {
    preset.value = "default";
    layoutWindow();
  }
  if (effect.type === "copy") {
    $("clipboardText").value = effect.text;
    $("clipboardPanel").hidden = false;
  }
  if (!otherInstance && effect.type === "mod") for (const name of effect.names)
    renameLocal(name, name.replace(/\.disabled$/i, "") + (effect.enabled ? "" : ".disabled"));
  const task = result.value.pending || effect.type === "install" || ["launch", "join"].includes(effect.type) ||
    ["update", "install", "playWorld", "cancelStart"].includes(effect.request?.kind);
  const message = task ? t("jobPending") : t("action") + " · " + (effect.request?.kind ?? effect.type);
  note(message);
  status(message);
  if (task || effect.type === "cancel" || effect.type === "pack") renderJobs();
  if (!otherInstance && effect.request?.kind === "trash" && removeLocal(effect.request.name)) return;
  updateContext(true);
}
function schedule() {
  clearTimeout(tick);
  if (current || queueChange() || $("exportPanel").open) return;
  if (!showingTheme() && pkg?.refreshMs && !document.hidden && $("diagnostic").hidden)
    tick = setTimeout(() => dispatch({ type: "tick" }), pkg.refreshMs);
}
const readSDK = () => Promise.all(["scene", "designs", "social", "runtime"].map(async file => {
  const reply = await fetch("./" + file + ".js");
  if (!reply.ok) throw Error("SDK · " + file);
  return reply.text();
})).then(sources => sources.join("\n"));
function dispatch(event, preserveStatus = false) {
  if (!pkg || $("exportPanel").open) return;
  if (event.type === "tick" && native.interacting()) { schedule(); return; }
  if (["action", "gesture", "collection", "scroll"].includes(event.type) && foregroundBusy()) return;
  // A click wins over a background refresh. Restore only undelivered topics
  // that remain subscribed after the foreground handler completes.
  if (current?.type === "change" && !document.hidden) simulator.notify(...current.topics);
  stop();
  clearTimeout(tick);
  $("diagnostic").hidden = true;
  const { width, contentHeight: height } = layoutWindow();
  lastSize = width + "x" + height;
  if (showingTheme()) {
    subscriptions([]);
    if (!$("native").hidden) native.reset();
    $("native").hidden = true;
    if (!frame.hidden) { frame.hidden = true; frame.removeAttribute("src"); ready = false; pending = null; }
    view = undefined;
    const sample = kind.value === "combined" ? pkg : kind.value === "appearance" ? { ...pkg, contributes: undefined } :
      { name: pkg.name, contributes: { entries: pkg.contributes.entries, pages: pkg.contributes.pages,
        [kind.value]: pkg.contributes[kind.value] } };
    appearance.render(sample, { page: route.value, locale: lang.value, theme: theme.value,
      reducedMotion: reduced.matches, localWallpaper: showingWallpaper() ? localWallpaper : undefined,
      host: showingLayout() ? simulator?.nativeLayout(lang.value, pkg) : undefined });
    status(t(kind.value) + " · " + routeLabel(route.value, lang.value));
    return;
  }
  if (!$("appearance").hidden) appearance.reset();
  const input = simulator.input(pkg, {
    event, state, storage, form, page: route.value, theme: theme.value, locale: lang.value, reducedMotion: reduced.matches,
    width, height, project: activeProject, localMod: activeLocal, decision: activeDecision, canGoBack: parents.length > 0
  });
  activeProject = input.project ?? undefined;
  activeLocal = input.localMod ?? undefined;
  const started = performance.now();
  const sentEditVersion = editVersion;
  const worker = new Worker(new URL("./runner.js", import.meta.url));
  current = { worker, type: event.type, topics: event.topics, timeout: setTimeout(() => { stop(); report(t("timeout")); }, 2000) };
  const eventName = event.type === "change" ? "change · " + event.topics.join(", ")
    : event.type + (!fixtures && event.id ? "." + event.id : "");
  let calls = 0, rawCalls = 0, missed = false;
  worker.onerror = e => {
    e.preventDefault();
    if (current?.worker === worker) { stop(); report(e.message || "worker_error"); }
  };
  worker.onmessage = ({ data }) => {
    if (current?.worker !== worker) return;
    try {
      if (data?.type === "request") {
        const req = data.request;
        if (!req || bytes(req) > 49152) throw Error("too_large");
        if (++calls > input.limits.perEvent ||
            (["get", "post", "status"].includes(req.method) && ++rawCalls > input.limits.rawPerEvent))
          throw Error("request_limit");
        let marker;
        const reply = simulator.request(req, tag => { marker = tag; });
        if (marker === "unmatched") missed = true;
        const method = ["get", "post", "status", "content", "mods", "catalog", "minecraft", "loaders", "sources",
          "detail", "file", "changelog", "fileStatus", "worlds", "localMod", "modVersions", "trashPage",
          "instanceProfile", "instanceMemory", "instanceIcons", "javaList", "javaChoices", "installed", "modPage",
          "packPreview", "packEntries"]
          .includes(req.method) ? req.method : "request";
        const kind = method === "catalog" && ["search", "project", "files", "categories", "versions"].includes(req.query?.kind)
          ? "." + req.query.kind : (method === "content" || method === "mods") && req.page ? ".page" : "";
        note("↳ " + method + kind + (marker ? " · " + t(marker) : "") + " · " + (reply.ok ? "OK" : reply.error));
        worker.postMessage({ type: "result", reply, id: data.id });
        return;
      }
      stop();
      if (data?.type === "error") throw Error(String(data.error).replace(
        /^(?:source_unavailable|incompatible_version|instance_busy|not_found|no_instance|already_installed|mod_pinned|no_update)\b/, explainInstall));
      if (data?.type !== "output" || typeof data.output !== "string" || data.output.length > 524288)
        throw Error("invalid_view");
      const out = JSON.parse(data.output);
      if (event.type !== "action" && (out.effect || out.toast)) throw Error("gesture_required");
      if (out.target !== undefined && (!out.effect || typeof out.target !== "string" || !out.target)) throw Error("invalid_argument");
      if (bytes(out.state) > 65536 || bytes(out.storage) > 65536) throw Error("quota_exceeded");
      subscriptions(out.watch);
      render(out.view, input, sentEditVersion);
      state = out.state;
      storage = out.storage;
      const effect = out.effect;
      const duration = Math.round(performance.now() - started);
      const size = width + " × " + height;
      const timing = eventName + " · " + duration + " ms";
      note(timing + " · " + size);
      if (!preserveStatus) status(missed ? t("unmatched") : out.toast || timing + " · " + size);
      if (effect) {
        if (out.target !== undefined || ["install", "gameplay", "localMod", "instance", "account", "setting", "cancel",
            "launch", "join", "copy", "mod", "system", "official", "section", "folder", "pack"].includes(effect.type))
          return handleRequest(effect, simulator.apply(effect, undefined, out.target), true,
            out.target !== undefined && out.target !== input.current);
        if (effect.type === "back") return back();
        const tab = simulator.apply(effect);
        if (effect.type === "project" || effect.type === "projectLink") {
          if (tab.ok && effect.type === "project" && pkg.contributes?.pages?.includes("contentDetail"))
            return showPage("contentDetail", tab.value);
          const message = tab.ok ? t("previewOnly") + " · " + effect.type : explainInstall(tab.error);
          note(message);
          status(message);
          schedule();
          return;
        }
        if (effect.type === "entry") {
          if (tab === undefined) throw Error("not_found");
          if (tab) return openEntry(tab.id);
          status(t("previewOnly") + " · " + t("entryMenu"));
          schedule();
          return;
        }
        if (effect.type === "tab" && !tab) throw Error("invalid_tab");
        if (effect.type === "export") {
          if (typeof effect.text !== "string" || [...effect.text].length > 65536) throw Error("invalid_argument");
          $("exportText").value = effect.text;
          $("exportTitle").textContent = t("exportTitle");
          $("exportHelp").textContent = t("exportHelp");
          $("saveText").hidden = false;
          $("exportPanel").showModal();
        }
        const info = fixtures ? (["select", "navigate", "export", "folder", "original", "dialog", "tab"].includes(effect.type)
          ? effect.type : t("action")) : [effect.type, effect.target ?? effect.key ?? effect.address ?? effect.kind ?? (effect.type === "tab" && tab)].filter(Boolean).join(" · ");
        note(t("previewOnly") + " · " + info);
        status(t("action") + " · " + info);
        const target = effect.type === "tab" ? tab : effect.type === "navigate" ? effect.target : undefined;
        if (target && (target === "community" || pkg.contributes?.pages?.includes(target))) {
          showPage(target);
          return;
        }
        if (effect.type === "select") {
          if (tab) resetDecisions();
          if (tab && removeLocal()) return;
          updateContext(true);
          return;
        }
      }
      schedule();
    } catch (error) {
      stop();
      if (error.message === "quota_exceeded" && view && !customWindow()) {
        subscriptions([]);
        native.reject();
        status(error.message);
        note(t("failed") + " · " + error.message);
      } else report(missed ? t("unmatched") + " · " + error.message : error.message);
    }
  };
  worker.postMessage({ type: "run", input, sdk, code: pkg.main });
}
function start() {
  clearSheets();
  subscriptions([]);
  $("clipboardText").value = "";
  $("clipboardPanel").hidden = true;
  $("exportPanel").close();
  $("exportText").value = "";
  stop(); clearTimeout(tick);
  state = {}; storage = {}; form = {}; editVersion = 0; view = undefined; pending = null; revision++;
  native.reset();
  simulator = scripted(pkg) ? createSimulator(fixtures) : null;
  $("log").replaceChildren();
  count = 0;
  translate();
  status(t("loading"));
  $("download").hidden = local;
  dispatch({ type: "open" });
}
async function load(next, mocks = null) {
  validatePackage(next, lang.value);
  if (scripted(next) && !sdk) sdk = await readSDK();
  if (next.id !== pkg?.id || scripted(next) !== scripted(pkg) ||
      (!next.appearance?.background && !next.permissions.includes("ui.scene"))) {
    localWallpaper = undefined;
    appearance.reset(true);
  }
  if (next.id !== pkg?.id || !modes(next).includes(kind.value)) {
    kind.value = "";
    route.replaceChildren();
  }
  fixtures = local ? mocks : null;
  recovering = false;
  pkg = next;
  start();
}
async function poll() {
  try {
    if (!document.hidden || !pkg) {
      const headers = { "X-Lumina-Preview": "1" };
      if (etag) headers["If-None-Match"] = etag;
      const response = await fetch("./project.preview.json", { cache: "no-store", headers });
      if (response.status === 304) return;
      const tag = response.headers.get("ETag");
      const source = tag ? undefined : await response.text();
      if (!tag && source === lastSource) return;
      const snapshot = tag ? await response.json() : JSON.parse(source);
      if (!response.ok) {
        stop();
        recovering = customWindow();
        native.reset();
        appearance.reset(true);
        frame.hidden = true;
        frame.removeAttribute("src");
        pending = null;
        ready = false;
        pkg = view = simulator = undefined;
        fixtures = null;
        translate();
        throw Error(snapshot.error);
      }
      await load(snapshot.project, snapshot.fixtures);
      etag = tag;
      lastSource = source;
    }
  } catch (error) {
    etag = lastSource = undefined;
    if ($("diagnostic").hidden || $("diagnostic").textContent !== error.message) report(error.message);
  } finally { setTimeout(poll, 850); }
}
lang.onchange = () => { translate(); updateContext(false, "navigation", "instances", "extensions"); };
theme.onchange = () => { translate(); updateContext(false, "theme"); };
kind.onchange = () => { clearSheets(); route.replaceChildren(); controls(); renderJobs(); dispatch({ type: "context" }); };
route.onchange = () => {
  if (route.value.startsWith("entry:")) return openEntry(route.value.slice(6));
  clearSheets();
  updateContext(false, "navigation");
};
$("selectPng").onclick = () => $("localPng").click();
$("localPng").onchange = async event => {
  const file = event.target.files[0], current = pkg;
  event.target.value = "";
  if (!file || !showingWallpaper()) return;
  try {
    if (file.size > MAX_WALLPAPER) throw Error("PNG ≤4 MiB");
    const reader = new FileReader();
    const source = await new Promise((resolve, reject) => {
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = () => reject(Error(t("badPng")));
      reader.readAsDataURL(file);
    });
    // Validate image dimensions before decoding. Do not alter the package, worker input or download.
    validateWallpaper(source, lang.value);
    const probe = new Image();
    probe.src = "data:image/png;base64," + source;
    await probe.decode().catch(() => { throw Error(t("badPng")); });
    if (pkg !== current || !showingWallpaper()) return;
    localWallpaper = source;
    controls();
    dispatch({ type: "context" });
    status(t("pngHelp"));
  } catch (error) { if (pkg === current && showingWallpaper()) wallpaperWarning(error.message); }
};
$("resetPng").onclick = () => { localWallpaper = undefined; controls(); dispatch({ type: "context" }); };
reduced.onchange = () => dispatch({ type: "context" });
let sizeTimer, lastSize;
function fit() {
  const { width, contentHeight } = layoutWindow();
  const size = width + "x" + contentHeight;
  if (lastSize === size || document.hidden) return;
  if (current) { sizeTimer = setTimeout(fit, 140); return; }
  lastSize = size;
  if (pkg && view && $("diagnostic").hidden) dispatch({ type: "context" });
}
preset.onchange = () => { clearTimeout(sizeTimer); fit(); };
new ResizeObserver(() => {
  layoutWindow();
  clearTimeout(sizeTimer);
  sizeTimer = setTimeout(fit, 140);
}).observe(area);
$("refresh").onclick = () => dispatch({ type: "refresh" });
$("restart").onclick = () => {
  if (!pkg) return;
  localWallpaper = undefined;
  appearance.reset(true);
  start();
};
$("download").onclick = () => { if (pkg) downloadPackage(pkg); };
$("logToggle").onclick = () => {
  $("events").hidden = !$("events").hidden;
  $("logToggle").setAttribute("aria-expanded", String(!$("events").hidden));
};
$("closeLog").onclick = () => { $("logToggle").click(); $("logToggle").focus(); };
$("closeExport").onclick = () => $("exportPanel").close();
$("exportPanel").onclose = () => { $("exportText").value = ""; schedule(); };
$("saveText").onclick = () => {
  if (!$("exportPanel").open || $("saveText").hidden) return;
  const url = URL.createObjectURL(new Blob([$("exportText").value], { type:"text/plain;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href:url, download:pkg.id + ".preview.txt" });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  $("exportPanel").close();
};
$("expand").onclick = () => {
  const active = document.body.classList.toggle("focus");
  $("expand").setAttribute("aria-pressed", String(active));
  $("events").hidden = true;
  $("logToggle").setAttribute("aria-expanded","false");
  translate();
};
document.addEventListener("keydown", e => {
  if (e.key !== "Escape" || $("exportPanel").open) return;
  if (!$("events").hidden) $("closeLog").click();
  else if (document.body.classList.contains("focus")) $("expand").click();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (current?.type === "change") stop();
    discardChanges();
  } else fit();
  schedule();
});
if (local) poll();
else if (demo) loadExample(demo).then(load).catch(error => report(error.message));
else report(t("missing"));
