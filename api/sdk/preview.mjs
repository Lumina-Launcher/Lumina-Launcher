// One isolated worker handles each event. The only host here is the in-memory simulator.
import { createNative } from "./native.mjs";
import { loadExample, downloadPackage } from "./examples.mjs";
import { validatePackage } from "./validate.mjs";

if (document.readyState === "loading" || !window.createSimulator)
  await new Promise(resolve => addEventListener("DOMContentLoaded", resolve, { once: true }));

const $ = id => document.getElementById(id);
const lang = $("language"), theme = $("theme"), frame = $("surface"), viewport = $("viewportShell");
const params = new URLSearchParams(location.search || location.hash.slice(1));
const local = location.protocol === "http:" && location.pathname === "/" && location.hostname === "127.0.0.1";
const demo = !local && params.get("demo");
const labels = {
  preview: ["模拟预览", "模擬預覽", "Preview"],
  local: ["本地预览", "本機預覽", "Local preview"],
  mock: ["本地预览 · 自定义数据", "本機預覽 · 自訂資料", "Local preview · Custom data"],
  mockNote: ["mock.json · 仅在本机模拟，不会联网或启动游戏", "mock.json · 僅在本機模擬，不會連線或啟動遊戲", "mock.json · Local simulation only, no live requests or game launches"],
  custom: ["自定义", "自訂", "Custom"],
  unmatched: ["未匹配模拟规则", "未符合模擬規則", "No matching mock"],
  note: ["模拟数据 · 不会联网、启动游戏或写入主机", "模擬資料 · 不會連線、啟動遊戲或寫入主機", "Simulated data · No live requests, game launches or device changes"],
  refresh: ["刷新", "重新整理", "Refresh"],
  restart: ["重置", "重設", "Reset"],
  logToggle: ["事件", "事件", "Events"],
  logTitle: ["最近 40 条事件", "最近 40 筆事件", "Recent events · 40 max"],
  download: ["下载示例", "下載範例", "Get package"],
  closeLog: ["关闭", "關閉", "Close"],
  resetHelp: ["重置示例、状态和模拟存储", "重設範例、狀態與模擬儲存空間", "Clear the preview, state and virtual storage"],
  light: ["浅色", "淺色", "Light"], dark: ["深色", "深色", "Dark"],
  theme: ["主题", "佈景主題", "Theme"], language: ["语言", "語言", "Language"],
  viewport: ["预览尺寸上限", "預覽尺寸上限", "Maximum viewport size"],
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
lang.value = languages.includes(params.get("lang")) ? params.get("lang") :
  /^zh-(tw|hk|mo|hant)/i.test(navigator.language) ? "zh-TW" : /^zh/i.test(navigator.language) ? "zh-CN" : "en";
const dark = matchMedia("(prefers-color-scheme: dark)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
theme.value = ["light", "dark", "oled"].includes(params.get("theme")) ? params.get("theme") : dark.matches ? "dark" : "light";
let pkg, fixtures = null, lastSource, simulator, current, ready = false, pending, view, revision = 0;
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
  status(t("failed"));
  $("diagnostic").textContent = String(message).slice(0, 600);
  $("diagnostic").hidden = false;
  // Script errors can contain arbitrary response data. Keep diagnostics out of the event log.
  note(t("failed"));
}
function title() {
  const name = pkg?.name;
  $("appName").textContent = typeof name === "string" ? name : name?.[lang.value] ?? "";
  document.title = [$("appName").textContent, "Lumina", t("preview")].filter(Boolean).join(" · ");
}
function translate() {
  document.documentElement.lang = lang.value;
  document.documentElement.dataset.skin = theme.value;
  for (const key of ["refresh", "restart", "download", "logTitle", "logToggle", "closeLog"]) $(key).textContent = t(key);
  for (const key of ["theme", "language", "viewport"]) $(key).setAttribute("aria-label", t(key));
  $("restart").title = t("resetHelp");
  $("mode").textContent = t(fixtures ? "mock" : local ? "local" : "preview");
  $("note").textContent = t(fixtures ? "mockNote" : "note");
  $("viewport").options[0].textContent = t("fit");
  theme.options[0].textContent = t("light");
  theme.options[1].textContent = t("dark");
  title();
}
translate();
const native = createNative($("native"), {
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

function render(next, sent, sentEditVersion) {
  const extra = Object.fromEntries(Object.entries(form).filter(([name, value]) => sent[name] !== value));
  const nativeForm = next.screen ? null : Object.fromEntries((next.scene?.layers ?? next.rows.flat())
    .filter(c => c.kind === "input").map(c => [c.id, extra[c.id] ?? c.value]));
  if (nativeForm && bytes(nativeForm) > 65536) throw Error("quota_exceeded");
  view = next;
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
    native.render(view, { ...options, assets: pkg.assets ?? {} });
    form = nativeForm;
  }
}

function stop() {
  if (!current) return;
  clearTimeout(current.timeout);
  current.worker.terminate();
  current = null;
}
function schedule() {
  clearTimeout(tick);
  if (pkg?.refreshMs && !document.hidden && $("diagnostic").hidden)
    tick = setTimeout(() => dispatch({ type: "tick" }), pkg.refreshMs);
}
const sdk = await Promise.all(["scene", "designs", "social", "runtime"].map(async file => {
  const reply = await fetch("./" + file + ".js");
  if (!reply.ok) throw Error("SDK · " + file);
  return reply.text();
})).then(sources => sources.join("\n"));
function dispatch(event, preserveStatus = false) {
  if (!pkg) return;
  if (event.type === "action" && current && current.type !== "tick") return;
  stop();
  clearTimeout(tick);
  $("diagnostic").hidden = true;
  const input = simulator.input(pkg, {
    event, state, storage, form, theme: theme.value, locale: lang.value, reducedMotion: reduced.matches,
    width: viewport.clientWidth, height: viewport.clientHeight
  });
  lastSize = viewport.clientWidth + "x" + viewport.clientHeight;
  const started = performance.now();
  const sentEditVersion = editVersion;
  const worker = new Worker(new URL("./runner.js", import.meta.url));
  current = { worker, type: event.type, timeout: setTimeout(() => { stop(); report(t("timeout")); }, 2000) };
  const eventName = event.type + (!fixtures && event.id ? "." + event.id : "");
  let calls = 0, missed = false;
  worker.onerror = e => {
    e.preventDefault();
    if (current?.worker === worker) { stop(); report(e.message || "worker_error"); }
  };
  worker.onmessage = ({ data }) => {
    if (current?.worker !== worker) return;
    try {
      if (data?.type === "request" && ++calls <= 4) {
        const req = data.request;
        if (!req || bytes(req) > 49152) throw Error("too_large");
        let marker;
        const reply = simulator.request(req, tag => { marker = tag; });
        if (marker === "unmatched") missed = true;
        const method = ["get", "post", "status", "content", "catalog"].includes(req.method) ? req.method : "request";
        const kind = method === "catalog" && ["search", "project", "files", "categories"].includes(req.query?.kind)
          ? "." + req.query.kind : "";
        note("↳ " + method + kind + (marker ? " · " + t(marker) : "") + " · " + (reply.ok ? "OK" : reply.error));
        worker.postMessage({ type: "result", reply, id: data.id });
        return;
      }
      stop();
      if (data?.type === "error") throw Error(data.error);
      if (data?.type !== "output" || typeof data.output !== "string" || data.output.length > 524288)
        throw Error("invalid_view");
      const out = JSON.parse(data.output);
      if (bytes(out.state) > 65536 || bytes(out.storage) > 65536) throw Error("quota_exceeded");
      render(out.view, input.form, sentEditVersion);
      state = out.state;
      storage = out.storage;
      const effect = out.effect;
      const duration = Math.round(performance.now() - started);
      const size = viewport.clientWidth + " × " + viewport.clientHeight;
      const timing = eventName + " · " + duration + " ms";
      note(timing + " · " + size);
      if (!preserveStatus) status(missed ? t("unmatched") : out.toast || timing + " · " + size);
      if (effect) {
        if (event.type !== "action") throw Error("gesture_required");
        simulator.apply(effect);
        const info = fixtures ? (["setting", "select", "cancel", "navigate", "copy", "export", "join", "launch"].includes(effect.type)
          ? effect.type : t("action")) : [effect.type, effect.target ?? effect.key ?? effect.address].filter(Boolean).join(" · ");
        note(t("previewOnly") + " · " + info);
        status(t("action") + " · " + info);
        if (effect.type === "setting") {
          if (effect.key === "theme") theme.value = effect.value === "system" ? (dark.matches ? "dark" : "light") : effect.value;
          if (effect.key === "locale") lang.value = effect.value === "zh-CN" ? "zh-CN" : "en";
          translate();
        }
        if (["select", "setting", "cancel"].includes(effect.type)) {
          dispatch({ type: "context" }, true);
          return;
        }
      }
      schedule();
    } catch (error) {
      stop();
      if (error.message === "quota_exceeded" && view) {
        status(error.message);
        note(t("failed") + " · " + error.message);
      } else report(missed ? t("unmatched") + " · " + error.message : error.message);
    }
  };
  worker.postMessage({ type: "run", input, sdk, code: pkg.main });
}
function start() {
  stop(); clearTimeout(tick);
  state = {}; storage = {}; form = {}; editVersion = 0; view = undefined; pending = null; revision++;
  native.reset();
  simulator = createSimulator(fixtures);
  $("log").replaceChildren();
  count = 0;
  translate();
  status(t("loading"));
  $("download").hidden = local;
  dispatch({ type: "open" });
}
function load(next, mocks = null) {
  validatePackage(next, lang.value);
  fixtures = local ? mocks : null;
  pkg = next;
  start();
}
async function poll() {
  try {
    if (!document.hidden || !pkg) {
      const response = await fetch("./project.preview.json", {
        cache: "no-store", headers: { "X-Lumina-Preview": "1" }
      });
      const source = await response.text();
      if (lastSource !== source) {
        lastSource = source;
        if (!response.ok) {
          stop();
          pkg = view = simulator = undefined;
          fixtures = null;
          translate();
          throw Error(JSON.parse(source).error);
        }
        const snapshot = JSON.parse(source);
        load(snapshot.project, snapshot.fixtures);
      }
    }
  } catch (error) {
    if ($("diagnostic").hidden || $("diagnostic").textContent !== error.message) report(error.message);
  } finally { setTimeout(poll, 850); }
}
lang.onchange = theme.onchange = () => { translate(); dispatch({ type: "context" }); };
reduced.onchange = () => dispatch({ type: "context" });
$("viewport").onchange = () => { viewport.dataset.size = $("viewport").value; };
let sizeTimer, lastSize;
function fit() {
  const size = viewport.clientWidth + "x" + viewport.clientHeight;
  if (lastSize === size || document.hidden) return;
  if (current) { sizeTimer = setTimeout(fit, 140); return; }
  lastSize = size;
  if (pkg && view && $("diagnostic").hidden) dispatch({ type: "context" });
}
new ResizeObserver(() => {
  clearTimeout(sizeTimer);
  sizeTimer = setTimeout(fit, 140);
}).observe(viewport);
$("refresh").onclick = () => dispatch({ type: "refresh" });
$("restart").onclick = () => { if (pkg) start(); };
$("download").onclick = () => { if (pkg) downloadPackage(pkg); };
$("logToggle").onclick = () => {
  $("events").hidden = !$("events").hidden;
  $("logToggle").setAttribute("aria-expanded", String(!$("events").hidden));
};
$("closeLog").onclick = () => { $("logToggle").click(); $("logToggle").focus(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("events").hidden) $("closeLog").click(); });
document.addEventListener("visibilitychange", schedule);
if (local) poll();
else if (demo) loadExample(demo).then(load).catch(error => report(error.message));
else report(t("missing"));
