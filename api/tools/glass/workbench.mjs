// MIT · Run the optical sampler in a local module worker, outside the launcher.
import { backdrop } from "./optics.mjs";
import { codeFor, components, fitArtwork, renderGlass, starter } from "./project.mjs";
import { downloadPackage } from "../../sdk/examples.mjs";
import { encodePng } from "./png.mjs";

const presets = {
  "studio-native": {
    image: "../../examples/studio-native/assets/frostmere.png", height: 680, mode: "water", kind: "dock",
    dock:   { x: 222, y: 551, w: 637, h: 96, radius: 39, depth: 1, light: false },
    button: { x: 660, y: 565, w: 185, h: 68, radius: 28, depth: 1, light: true }
  },
  horizon: {
    image: "../../examples/horizon/assets/dusk.png", height: 648, mode: "ember", kind: "button",
    dock:   { x: 64, y: 475, w: 535, h: 94, radius: 39, depth: 1.16, light: false },
    button: { x: 64, y: 505, w: 200, h: 64, radius: 27, depth: 1.2, light: true }
  }
};
const width = 1080;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const messages = {
  title: ["玻璃材质工坊", "玻璃材質工坊", "Glass Studio"],
  book: ["开发手册", "開發手冊", "Handbook"],
  language: ["语言", "語言", "Language"],
  background: ["背景", "背景", "Background"],
  frost: ["霜夜湖畔", "霜夜湖畔", "Frostmere"],
  dusk: ["枫渡", "楓渡", "Emberfall"],
  open: ["本机图片", "本機圖片", "Open image"],
  drop: ["松开以更换背景", "放開以更換背景", "Drop to change background"],
  drag: ["移动玻璃控件", "移動玻璃控制項", "Move the glass control"],
  hint: ["拖动控件取景，方向键微调。", "拖曳控制項取景，方向鍵微調。", "Drag the glass. Use arrow keys to nudge."],
  sample: ["示例文字", "範例文字", "Sample label"],
  view: ["查看代码", "檢視程式碼", "View code"],
  settings: ["材质设置", "材質設定", "Material"],
  reset: ["还原", "還原", "Reset"],
  type: ["控件类型", "控制項類型", "Control type"],
  button: ["按钮", "按鈕", "Button"],
  dock: ["底栏", "底欄", "Dock"],
  x: ["左边距", "左邊距", "Left position"],
  y: ["上边距", "上邊距", "Top position"],
  width: ["宽度", "寬度", "Width"],
  height: ["高度", "高度", "Height"],
  radius: ["圆角", "圓角", "Corner radius"],
  depth: ["折射深度", "折射深度", "Refraction"],
  surface: ["明暗", "明暗", "Surface"],
  tone: ["色调", "色調", "Tint"],
  light: ["亮色", "亮色", "Light"],
  dark: ["暗色", "暗色", "Dark"],
  cool: ["冷色", "冷色", "Cool"],
  warm: ["暖色", "暖色", "Warm"],
  budget: ["图片预算", "圖片預算", "Image budget"],
  limit: ["扩展内所有图片合计约 192 KiB，包含背景。", "擴充功能內所有圖片合計約 192 KiB，包含背景。", "Allow about 192 KiB for all images, including the background."],
  over: ["这张图已超出扩展的总预算，请减小尺寸。", "這張圖片已超出擴充功能的總預算，請縮小尺寸。", "This image exceeds the package budget. Try a smaller size."],
  save: ["导出 PNG", "匯出 PNG", "Save PNG"],
  copy: ["复制代码", "複製程式碼", "Copy code"],
  fixed: ["背景或位置变化后，请重新生成材质。", "背景或位置變更後，請重新產生材質。", "Regenerate after changing the background or position."],
  package: ["导出扩展包", "匯出擴充套件", "Export extension"],
  packageName: ["扩展名称", "擴充套件名稱", "Extension name"],
  defaultName: ["我的玻璃界面", "我的玻璃介面", "My Glass Scene"],
  download: ["下载扩展包", "下載擴充套件", "Download package"],
  preparing: ["正在压缩背景，重新计算折射…", "正在壓縮背景，重新計算折射…", "Fitting the background and recalculating reflections…"],
  packed: ["背景 {resolution} · 图片合计 {size} KiB", "背景 {resolution} · 圖片合計 {size} KiB", "Background {resolution} · {size} KiB of images"],
  permission: [
    "包含当前背景和玻璃控件。安装后可绘制 Slint 界面、读取实例，点击按钮才启动游戏。未选择实例时会打开新建页。",
    "包含目前的背景和玻璃控制項。安裝後可繪製 Slint 介面、讀取實例，點選按鈕才啟動遊戲。未選擇實例時會開啟新增頁面。",
    "Includes this background and control. Uses Slint and reads instances. Only a button press can launch a game. If no instance is selected, it opens the creation page."
  ],
  destination: [
    "在支持 API 1 的 Lumina 扩展管理中导入 .lumina.json。",
    "在支援 API 1 的 Lumina 擴充功能管理中匯入 .lumina.json。",
    "Import the .lumina.json file in Lumina’s extension manager on an API 1 build."
  ],
  shrink: ["玻璃占用过大，请缩小控件后再导出。", "玻璃佔用過大，請縮小控制項後再匯出。", "Reduce the size of the control and try again."],
  badName: ["请输入 1 至 32 个可见字符。", "請輸入 1 至 32 個可見字元。", "Use 1–32 visible characters."],
  privacy: [
    "图片仅在本机处理。支持 PNG、JPEG、静态 WebP，最大 12 MiB、1677 万像素，单边不超过 8192 像素。",
    "圖片僅在本機處理。支援 PNG、JPEG、靜態 WebP，最大 12 MiB、1677 萬像素，單邊不超過 8192 像素。",
    "Images stay on this device. PNG, JPEG or static WebP up to 12 MiB and 16.77 MP, at most 8192 px per side."
  ],
  loading: ["生成中", "處理中", "Rendering"],
  failed: ["无法生成材质，请在新版浏览器中重试。", "無法產生材質，請在新版瀏覽器中重試。", "Could not render the material. Try a current browser."],
  fileError: ["无法读取。请选择 PNG、JPEG 或静态 WebP，最大 12 MiB、1677 万像素。", "無法讀取。請選取 PNG、JPEG 或靜態 WebP，最大 12 MiB、1677 萬像素。", "Cannot read this image. Use PNG, JPEG or static WebP up to 12 MiB and 16.77 MP."],
  presetError: ["无法加载示例背景，可以改用本机图片。", "無法載入範例背景，可以改用本機圖片。", "Could not load this preset. You can open a local image instead."],
  codeTitle: ["Slint 场景代码", "Slint 場景程式碼", "Slint scene code"],
  install: [
    "把 glass.png 放入 assets/。在 main(ctx) 里加入以下代码，把 glass 放在背景图层之后。画布使用 {size}，背景 PNG 按 cover 居中裁切。",
    "把 glass.png 放入 assets/。在 main(ctx) 加入以下程式碼，把 glass 放在背景圖層之後。畫布使用 {size}，背景 PNG 以 cover 置中裁切。",
    "Save glass.png in assets/. Paste this inside main(ctx) and place glass after the background in ui.scene. Use a {size} canvas and a centered PNG background with cover fit."
  ],
  action: [
    "清单需声明 ui.scene。用 ctx.event.id === \"glass.action\" 处理点击。文字和图标由代码绘制。",
    "資訊清單需宣告 ui.scene。用 ctx.event.id === \"glass.action\" 處理點擊。文字與圖示由程式碼繪製。",
    "Declare ui.scene. Handle clicks with ctx.event.id === \"glass.action\". Code draws the label and icon."
  ],
  close: ["关闭", "關閉", "Close"],
  copied: ["代码已复制", "程式碼已複製", "Code copied"],
  manual: ["请手动复制选中的代码。", "請手動複製選取的程式碼。", "Copy the selected code manually."],
  play: ["启动游戏", "啟動遊戲", "Play"],
  name: ["雪杉高地", "雪杉高地", "Pine Ridge"],
  mesa: ["赤砂峡谷", "赤砂峽谷", "Red Mesa"]
};

function startSampler() {
  let read;
  self.onmessage = async ({ data }) => {
    if (data.pack) {
      try {
        const artwork = await fitArtwork(data.crop, data.options, data.size);
        self.postMessage({ pack: data.pack, artwork });
      } catch (error) {
        self.postMessage({ pack: data.pack, failed: error.message === "budget" ? "shrink" : "failed" });
      }
      return;
    }
    try {
      if (data.surface) {
        read = backdrop(data.surface, width, data.height);
        return;
      }
      const { options, final } = data;
      const scale = final ? 1 : Math.min(1, Math.sqrt(20000 / (options.w * options.h)));
      const tile = renderGlass(read, { ...options, scale, taps: final ? 3 : 1 });
      if (final) {
        const blob = await encodePng(tile);
        self.postMessage({ id: data.id, blob });
      } else self.postMessage({ id: data.id, tile }, [tile.data.buffer]);
    } catch {
      self.postMessage({ id: data.id, failed: true });
    }
  };
}

// Read dimensions before asking the browser to decode any user-supplied pixels.
function checkDimensions(w, h) {
  if (w < 2 || h < 2 || w > 8192 || h > 8192 || w * h > 16777216) throw Error("dimensions");
}

function inspect(bytes) {
  const data = new DataView(bytes);
  const u32 = i => data.getUint32(i);
  const type = (mime, w, h) => { checkDimensions(w, h); return mime; };
  if (u32(0) === 0x89504e47 && u32(4) === 0x0d0a1a0a && u32(8) === 13 && u32(12) === 0x49484452) {
    return type("image/png", u32(16), u32(20));
  }
  if (data.getUint16(0) === 0xffd8) {
    for (let i = 2; i < data.byteLength;) {
      if (data.getUint8(i) !== 255) break;
      while (data.getUint8(i) === 255) i++;
      const marker = data.getUint8(i++);
      if (marker === 0xda || marker === 0xd9) break;
      const length = data.getUint16(i);
      if (length < 2 || i + length > data.byteLength) break;
      if ([0xc0, 0xc1, 0xc2].includes(marker) && length >= 8) {
        return type("image/jpeg", data.getUint16(i + 5), data.getUint16(i + 3));
      }
      i += length;
    }
  }
  if (u32(0) === 0x52494646 && u32(8) === 0x57454250) {
    const chunk = u32(12);
    if (chunk === 0x56503858 && !(data.getUint8(20) & 2)) {
      const u24 = i => data.getUint16(i, true) + 65536 * data.getUint8(i + 2);
      return type("image/webp", u24(24) + 1, u24(27) + 1);
    }
    if (chunk === 0x56503820) {
      return type("image/webp", data.getUint16(26, true) & 16383, data.getUint16(28, true) & 16383);
    }
    if (chunk === 0x5650384c && data.getUint8(20) === 0x2f) {
      const bits = data.getUint32(21, true);
      return type("image/webp", 1 + (bits & 16383), 1 + ((bits >>> 14) & 16383));
    }
  }
  throw Error("format");
}

async function decode(file, preset) {
  let image;
  if (file) {
    if (!file.size || file.size > 12 * 1024 * 1024) throw Error("size");
    const bytes = await file.arrayBuffer();
    image = await createImageBitmap(new Blob([bytes], { type: inspect(bytes) }));
  } else {
    image = new Image();
    image.src = new URL(preset.image, import.meta.url).href;
    await image.decode();
  }
  try {
    checkDimensions(image.width, image.height);
    const scale = Math.min(1, 1920 / image.width, 1200 / image.height);
    const buffer = document.createElement("canvas");
    buffer.width = Math.max(2, Math.round(image.width * scale));
    buffer.height = Math.max(2, Math.round(image.height * scale));
    const ctx = buffer.getContext("2d", { alpha: false });
    ctx.fillStyle = "#172337";
    ctx.fillRect(0, 0, buffer.width, buffer.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, buffer.width, buffer.height);
    return buffer;
  } finally {
    image.close?.();
  }
}

function paintSample(canvas, style, layers) {
  canvas.width = style.w * 2;
  canvas.height = style.h * 2;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  for (const [kind, ...args] of layers.slice(1)) {
    const props = args.pop();
    ctx.beginPath();
    if (kind === "button") {
      args.shift();
      ctx.roundRect(...args.slice(1), props.radius);
    } else if (kind === "box") {
      ctx.rect(...args);
    } else if (kind !== "text") {
      for (const [x, y] of args[0]) ctx.lineTo(x, y);
      if (kind === "polygon") ctx.closePath();
    }
    if (props.fill) {
      ctx.fillStyle = props.fill;
      ctx.fill();
    }
    if (props.stroke) {
      ctx.lineWidth = props.border;
      ctx.strokeStyle = props.stroke;
      ctx.stroke();
    }
    if (kind === "button" || kind === "text") {
      const [text, x, y, w, h] = args;
      ctx.fillStyle = props.color;
      ctx.font = props.weight + " " + props.size + "px 'Segoe UI', 'Microsoft YaHei UI', 'Microsoft JhengHei UI', sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = kind === "button" ? "center" : "left";
      ctx.fillText(text, kind === "button" ? x + w / 2 : x, y + h / 2, w);
    }
  }
}

function init() {
  const byId = id => document.getElementById(id);
  const all = selector => document.querySelectorAll(selector);
  const params = new URLSearchParams(location.search);
  const languages = ["zh-CN", "zh-TW", "en"];
  let language = params.get("lang");
  if (!languages.includes(language)) {
    language = /^zh-(TW|HK|Hant)/i.test(navigator.language) ? "zh-TW" : /^zh/i.test(navigator.language) ? "zh-CN" : "en";
  }
  let demo = params.get("demo") === "horizon" ? "horizon" : "studio-native";
  let kind = presets[demo].kind;
  let style, layers, png, custom = false, ready = false;
  let packing = 0, prepared;
  let loader = 0, revision = 0, task, nextJob, finalTimer, noticeTimer;
  let active = null;
  const text = key => messages[key][languages.indexOf(language)];
  const control = byId("control");
  const canvas = byId("landscape");
  const sample = byId("sample");
  const worker = new Worker(import.meta.url, { type: "module" });

  function notify(key) {
    clearTimeout(noticeTimer);
    const note = byId("notice");
    note.hidden = false;
    note.textContent = text(key);
    noticeTimer = setTimeout(() => { note.hidden = true; }, 4200);
  }
  function updateAddress() {
    const query = new URLSearchParams({ lang: language, demo });
    if (location.search !== "?" + query) history.replaceState(null, "", "?" + query);
  }
  function localize() {
    document.documentElement.lang = language;
    document.title = "Lumina · " + text("title");
    byId("language").value = language;
    byId("book").href = "../../index.html?lang=" + language;
    for (const el of all("[data-label]")) el.textContent = text(el.dataset.label);
    for (const el of all("[data-title]")) {
      el.setAttribute("aria-label", text(el.dataset.title));
      el.title = text(el.dataset.title);
    }
    byId("notice").hidden = true;
    if (ready) {
      update();
      meter();
    }
  }

  function meter() {
    const used = png ? 4 * Math.ceil(png.size / 3) / 262144 : 0;
    byId("bytes").textContent = png ? (png.size / 1024).toFixed(1) + " KiB · " + (used * 100).toFixed(1) + "%" : text("loading");
    byId("meter").value = Math.min(100, used * 100);
    byId("limit").textContent = text(used > 1 ? "over" : "limit");
    byId("workbench").classList.toggle("over", used > 1);
    byId("save").disabled = byId("package").disabled = !png;
  }

  // One in-flight frame, one replaceable request. A released pointer gets a 1× export.
  function pump() {
    if (task || !nextJob) return;
    task = nextJob;
    nextJob = null;
    worker.postMessage(task);
  }
  function requestRender() {
    png = null;
    meter();
    const id = ++revision;
    if (byId("packagePanel").open) byId("packagePanel").close();
    nextJob = { id, options: { ...style, kind }, final: false, source: loader };
    pump();
    clearTimeout(finalTimer);
    finalTimer = setTimeout(() => {
      nextJob = { id, options: { ...style, kind }, final: true };
      pump();
    }, 160);
  }
  function fail() {
    byId("bytes").textContent = "—";
    byId("save").disabled = byId("package").disabled = true;
    notify("failed");
  }
  worker.onerror = fail;
  worker.onmessage = async ({ data }) => {
    if (data.pack) {
      await showPackage(data);
      return;
    }
    let bitmap;
    try {
      if (data.failed) throw Error("render");
      if (data.blob) {
        if (data.id !== revision) return;
        bitmap = await createImageBitmap(data.blob);
        if (data.id !== revision) return;
      } else if (task.source !== loader) return;
      for (const name of ["glass", "tile"]) {
        const target = byId(name);
        target.width = (bitmap ?? data.tile).width;
        target.height = (bitmap ?? data.tile).height;
        const ctx = target.getContext("2d");
        if (bitmap) ctx.drawImage(bitmap, 0, 0);
        else ctx.putImageData(new ImageData(data.tile.data, data.tile.width, data.tile.height), 0, 0);
      }
      control.hidden = false;
      if (bitmap) {
        png = data.blob;
        meter();
      }
    } catch {
      fail();
    } finally {
      bitmap?.close();
      task = null;
      pump();
    }
  };

  function update(editing) {
    const bounds = {
      w: [kind === "button" ? 120 : 320, 1024],
      h: [kind === "button" ? 40 : 56, 240],
      x: [0, width - style.w], y: [0, canvas.height - style.h],
      radius: [0, Math.floor(Math.min(style.w, style.h) / 2)], depth: [0, 200]
    };
    for (const [key, [min, max]] of Object.entries(bounds)) {
      const field = byId(key);
      const scale = key === "depth" ? 100 : 1;
      const value = clamp(Math.round(style[key] * scale), min, max);
      field.min = min;
      field.max = max;
      style[key] = value / scale;
      if (key !== editing) field.value = value;
    }
    for (const [key, value] of Object.entries({ kind, shade: style.light ? "bright" : "dark", mode: style.mode, demo: custom ? "" : demo })) {
      for (const button of all("[data-" + key + "]")) button.setAttribute("aria-pressed", button.dataset[key] === value);
    }
    byId("choose").setAttribute("aria-pressed", custom);
    byId("tile").style.width = style.w + "px";
    byId("tile").style.aspectRatio = style.w + " / " + style.h;
    byId("size").textContent = style.w + " × " + style.h + " px";
    byId("dimensions").textContent = width + " × " + canvas.height;
    byId("radiusLabel").textContent = style.radius + " px";
    byId("depthLabel").textContent = Math.round(style.depth * 100) + "%";
    control.style.left = 100 * style.x / width + "%";
    control.style.top = 100 * style.y / canvas.height + "%";
    control.style.width = 100 * style.w / width + "%";
    control.style.height = 100 * style.h / canvas.height + "%";
    control.style.borderRadius = 100 * style.radius / style.w + "% / " + 100 * style.radius / style.h + "%";
    layers = components(style, kind, demo, text);
    paintSample(sample, style, layers);
  }
  function change(options, editing) {
    if (!ready) return;
    Object.assign(style, options);
    update(editing);
    requestRender();
  }
  function reset(next) {
    kind = next;
    const preset = presets[demo];
    change({ ...preset[kind], mode: preset.mode });
  }
  async function load(name, file) {
    const id = ++loader;
    try {
      const preset = presets[name];
      const image = await decode(file, preset);
      if (id !== loader) return;
      const surface = image.getContext("2d").getImageData(0, 0, image.width, image.height);
      worker.postMessage({ surface, height: preset.height }, [surface.data.buffer]);
      const scale = Math.max(width / image.width, preset.height / image.height);
      const w = image.width * scale, h = image.height * scale;
      canvas.height = preset.height;
      canvas.getContext("2d").drawImage(image, (width - w) / 2, (canvas.height - h) / 2, w, h);
      demo = name;
      custom = !!file;
      ready = true;
      control.hidden = true;
      byId("copy").disabled = byId("showCode").disabled = false;
      if (file && style) change({});
      else {
        style = {};
        reset(preset.kind);
      }
      if (!custom) updateAddress();
    } catch {
      if (id === loader) notify(file ? "fileError" : "presetError");
    }
  }

  byId("language").onchange = event => {
    if (!languages.includes(event.target.value)) return;
    language = event.target.value;
    localize();
    updateAddress();
  };
  for (const button of all("[data-demo]")) button.onclick = () => load(button.dataset.demo);
  for (const button of all("[data-kind]")) button.onclick = () => {
    if (kind !== button.dataset.kind) reset(button.dataset.kind);
  };
  for (const button of all("[data-shade]")) button.onclick = () => change({ light: button.dataset.shade === "bright" });
  for (const button of all("[data-mode]")) button.onclick = () => change({ mode: button.dataset.mode });
  byId("reset").onclick = () => reset(kind);
  byId("visibility").onclick = event => {
    sample.hidden = !sample.hidden;
    event.currentTarget.setAttribute("aria-pressed", !sample.hidden);
  };

  for (const id of ["x", "y", "w", "h", "radius", "depth"]) {
    const field = byId(id);
    field.oninput = () => {
      const n = field.valueAsNumber;
      if (Number.isInteger(n) && field.validity.valid) change({ [id]: id === "depth" ? n / 100 : n }, id);
    };
    if (field.type === "number") {
      field.onblur = () => {
        if (!ready) return;
        const n = field.valueAsNumber;
        if (Number.isFinite(n) && n !== style[id]) change({ [id]: clamp(Math.round(n), +field.min, +field.max) });
        else field.value = style[id];
      };
      field.onkeydown = e => { if (e.key === "Enter") field.blur(); };
    }
  }

  const point = event => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height
    };
  };
  control.onpointerdown = e => {
    if (!ready || e.button !== 0 || !e.isPrimary) return;
    const p = point(e);
    active = { id: e.pointerId, x: p.x - style.x, y: p.y - style.y };
    control.setPointerCapture(e.pointerId);
  };
  control.onpointermove = e => {
    if (active?.id !== e.pointerId) return;
    const p = point(e);
    change({ x: p.x - active.x, y: p.y - active.y });
  };
  control.onlostpointercapture = () => { active = null; };
  control.onkeydown = event => {
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!Array.isArray(delta)) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 1;
    change({ x: style.x + step * delta[0], y: style.y + step * delta[1] });
  };

  byId("choose").onclick = () => byId("file").click();
  byId("file").onchange = event => {
    const [file] = event.target.files;
    if (file) load(demo, file);
    event.target.value = "";
  };
  // Ignore dragged URLs and markup. Read only files the user drops on the canvas.
  window.addEventListener("dragover", event => {
    event.preventDefault();
    const over = byId("canvas").contains(event.target) && event.dataTransfer.types.includes("Files");
    byId("canvas").classList.toggle("dragging", over);
    event.dataTransfer.dropEffect = over ? "copy" : "none";
  });
  window.addEventListener("dragleave", event => {
    if (!event.relatedTarget) byId("canvas").classList.remove("dragging");
  });
  window.addEventListener("drop", event => {
    event.preventDefault();
    byId("canvas").classList.remove("dragging");
    const [file] = event.dataTransfer.files;
    if (file && byId("canvas").contains(event.target)) load(demo, file);
  });

  // Package explicitly, without uploading the image or automatically installing it.
  const dialog = byId("packagePanel");
  const output = byId("packageStatus");
  const input = byId("packageName");
  const download = byId("download");
  const preview = byId("packagePreview");

  function clearPackage() {
    ++packing;
    prepared = null;
    preview.width = preview.height = 1;
    preview.hidden = true;
    download.disabled = true;
  }

  async function showPackage({ pack, artwork, failed }) {
    if (!dialog.open || pack !== packing) return;
    if (failed) {
      output.textContent = text(failed);
      return;
    }
    let bg, glass;
    try {
      bg = await createImageBitmap(artwork.background);
      glass = await createImageBitmap(artwork.glass);
      if (!dialog.open || pack !== packing) return;
      preview.width = width;
      preview.height = canvas.height;
      const ctx = preview.getContext("2d");
      const scale = Math.max(width / bg.width, preview.height / bg.height);
      const w = bg.width * scale, h = bg.height * scale;
      ctx.drawImage(bg, (width - w) / 2, (preview.height - h) / 2, w, h);
      ctx.drawImage(glass, style.x, style.y, style.w, style.h);
      ctx.drawImage(sample, style.x, style.y, style.w, style.h);
      preview.hidden = false;
      prepared = { artwork, style: { ...style, kind }, layers, width, height: canvas.height,
        custom, id: "local.glass-" + Date.now().toString(36) };
      const bytes = artwork.background.size + artwork.glass.size;
      output.textContent = text("packed").replace("{resolution}", artwork.width + " × " + artwork.height)
        .replace("{size}", (bytes / 1024).toFixed(1));
      download.disabled = false;
    } catch {
      if (pack === packing) output.textContent = text("failed");
    } finally {
      bg?.close();
      glass?.close();
    }
  }

  byId("package").onclick = () => {
    if (!png) return;
    clearPackage();
    input.placeholder = text("defaultName");
    output.textContent = text("preparing");
    dialog.showModal();
    const crop = canvas.getContext("2d").getImageData(0, 0, width, canvas.height);
    worker.postMessage({ pack: packing, crop, options: { ...style, kind }, size: png.size }, [crop.data.buffer]);
  };
  dialog.onclose = clearPackage;
  byId("closePackage").onclick = () => dialog.close();
  download.onclick = async () => {
    if (!prepared) return;
    const name = input.value.trim() || Object.fromEntries(languages.map((l, i) => [l, messages.defaultName[i]]));
    if (typeof name === "string" && (/[\p{Cc}\p{Bidi_Control}\p{Cs}\u2028\u2029]/u.test(name) || [...name].length > 32)) {
      output.textContent = text("badName");
      input.focus();
      return;
    }
    const pack = packing;
    download.disabled = true;
    try {
      const result = await starter({ ...prepared, name });
      if (dialog.open && pack === packing) {
        downloadPackage(result);
        dialog.close();
      }
    } catch {
      if (pack === packing) {
        output.textContent = text("failed");
        download.disabled = false;
      }
    }
  };

  function showCode() {
    const dialog = byId("codePanel");
    byId("install").textContent = text("install").replace("{size}", byId("dimensions").textContent);
    byId("source").value = codeFor(style, layers);
    byId("copied").textContent = "";
    if (!dialog.open) dialog.showModal();
  }
  async function copyCode() {
    const code = codeFor(style, layers);
    try {
      await navigator.clipboard.writeText(code);
      if (byId("codePanel").open) byId("copied").textContent = text("copied");
      else notify("copied");
    } catch {
      showCode();
      byId("copied").textContent = text("manual");
      byId("source").focus();
      byId("source").select();
    }
  }
  byId("close").onclick = () => byId("codePanel").close();
  byId("showCode").onclick = showCode;
  byId("copy").onclick = byId("copySource").onclick = copyCode;
  byId("save").onclick = () => {
    if (!png) return;
    const url = URL.createObjectURL(png);
    const link = document.createElement("a");
    link.href = url;
    link.download = "glass.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  byId("showCode").disabled = true;
  localize();
  load(demo);
}

if (typeof document === "undefined") startSampler();
else init();
