// MIT · Glass Studio uses the same capped PNGs and native scene as the launcher.
import { MAX_ASSET_CHARS, validatePackage } from "../../sdk/validate.mjs";
import { backdrop, crystal } from "./optics.mjs";
import { encodePng } from "./png.mjs";

// The baked inner lens and the transparent Slint button must agree pixel for pixel.
function dockButton({ w, h, radius }) {
  const pad = Math.min(18, Math.round(h * .15));
  const width = Math.round(Math.max(110, Math.min(w * .29, 186)));
  const height = h - 2 * pad;
  return {
    x: w - pad - width, y: pad, w: width, h: height,
    radius: Math.max(0, Math.min(radius - pad, height / 2, width / 2))
  };
}

export function renderGlass(read, style) {
  const tile = crystal(read, style);
  if (style.kind !== "dock") return tile;
  const button = dockButton(style);
  const lens = crystal(read, {
    ...style, ...button, x: style.x + button.x, y: style.y + button.y, light: !style.light
  });
  const x = Math.round(button.x * tile.width / style.w);
  const y = Math.round(button.y * tile.height / style.h);
  for (let j = 0; j < lens.height; j++) {
    for (let i = 0; i < lens.width; i++) {
      const src = 4 * (j * lens.width + i);
      const dst = 4 * ((j + y) * tile.width + i + x);
      const alpha = lens.data[src + 3] / 255;
      for (let c = 0; c < 3; c++) {
        tile.data[dst + c] += alpha * (lens.data[src + c] - tile.data[dst + c]);
      }
    }
  }
  return tile;
}

const base64Size = size => 4 * Math.ceil(size / 3);

// Runs in the existing render worker. The input is the visible crop only.
// No source path, metadata or image outside this crop enters the package.
export async function fitArtwork(crop, style, materialSize) {
  const original = new OffscreenCanvas(crop.width, crop.height);
  original.getContext("2d").putImageData(crop, 0, 0);
  const budget = MAX_ASSET_CHARS;
  let reserve = base64Size(materialSize);
  let width = crop.width;
  for (let attempt = 0; attempt < 7 && width >= 200 && reserve < budget; attempt++) {
    const height = Math.round(width * crop.height / crop.width);
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(original, 0, 0, width, height);
    const background = await encodePng(ctx.getImageData(0, 0, width, height));
    const used = base64Size(background.size);
    if (used + reserve <= budget) {
      // Sample the final indexed image so its colour, crop and reflections match.
      const bitmap = await createImageBitmap(background);
      try { ctx.drawImage(bitmap, 0, 0); } finally { bitmap.close(); }
      const read = backdrop(ctx.getImageData(0, 0, width, height), crop.width, crop.height);
      const glass = await encodePng(renderGlass(read, style));
      reserve = base64Size(glass.size);
      if (used + reserve <= budget) return { background, glass, width, height };
    }
    // Keep the glass full size. Only the background may lose resolution.
    const factor = .96 * Math.sqrt(Math.max(0, budget - reserve) / used);
    width = Math.floor(width * Math.min(.95, factor));
  }
  throw Error("budget");
}

// A single layer list keeps the sample on the canvas and the copied SDK code aligned.
// Never insert filenames, editable strings or markup into the generated JavaScript.
export function components(style, kind, demo, text) {
  const { w, h, light, radius, mode } = style;
  const ink = mode === "water" ? "#10334F" : "#411A0F";
  const color = light ? ink : "#FCFDFF";
  const layers = [["image", "glass", 0, 0, w, h, { fit: "fill" }]];
  const mid = Math.round(h / 2);
  const round = Math.round;
  const play = text("play");
  const latin = play === "Play";
  if (kind === "button") {
    const size = Math.min(23, round(h * .31), Math.floor(w / 8));
    const offset = round(w / 2) - round(size * (latin ? 2.32 : 3.12));
    layers.push(["polygon", [[offset, mid - 8], [offset + 12, mid], [offset, mid + 8]], { fill: color }]);
    layers.push(["button", "glass.action", play, 0, 0, w, h,
      { fill: "#00000000", radius, size, weight: 700, color }]);
  } else {
    const u = Math.min(12, Math.floor(h / 8));
    const button = dockButton(style);
    const pad = button.y;
    const size = Math.min(21, round(h * .26), Math.floor(w / 21));
    const cx = pad + u * 3, left = cx + 3 * u;
    const span = button.x - left - 6;
    const icon = points => points.map(([x, y]) => [cx + u * x, mid + u * y]);
    const face = [[0, -2], [1.75, -1], [1.75, 1], [0, 2], [-1.75, 1], [-1.75, -1]];
    layers.push(
      ["polygon", icon(face), { fill: color + "21", stroke: color, border: 2 }],
      ["polyline", icon([[-1.75, -1], [0, 0], [1.75, -1]]), { stroke: color, border: 2 }],
      ["box", cx - 1, mid, 2, u * 2, { fill: color }],
      ["text", text(demo === "horizon" ? "mesa" : "name"), left, mid - size - 4, span, size + 5, { size, color, weight: 650 }],
      ["text", "Fabric  1.21.4", left, mid + 2, span, 19, { size: Math.min(14, size - 2), color, weight: 450 }],
      ["button", "glass.action", play, button.x, button.y, button.w, button.h, {
        fill: "#00000000", radius: button.radius, size: Math.min(18, size), weight: 650, color: light ? "#FCFDFF" : ink
      }]
    );
  }
  return layers;
}

// Values in the snippet come from the studio's own layer list. Only fixed,
// known bindings are substituted. User-entered names are manifest data only.
export function codeFor(style, layers, live = false) {
  let label = 0;
  const lines = layers.map(([name, ...values]) => {
    const props = values.pop();
    const options = Object.entries(props).map(([k, v]) => k + ": " + JSON.stringify(v));
    const args = values.map(v => JSON.stringify(v));
    let prefix = "  ";
    if (live) {
      if (name === "button") {
        args[1] = "action";
        options.push("enabled: !current?.running");
      } else if (name === "text") {
        args[0] = label++ === 0 ? "instance" : "version";
      } else if (name === "polygon" && style.kind === "button") {
        prefix += "canPlay && ";
        args[0] = "arrow";
      }
    }
    const call = prefix + "scene." + name + "(" + args.join(", ") + ", ";
    const attributes = "{ " + options.join(", ") + " })";
    if (call.length + attributes.length <= 90) return call + attributes;
    return call.trimEnd() + "\n    " + attributes;
  });
  return "const glass = scene.group(" + style.x + ", " + style.y + ", [\n" + lines.join(",\n") + "\n]);";
}

function entryPoint(style, layers, width, height) {
  const body = codeFor(style, layers, true).replaceAll("\n", "\n  ");
  const dock = style.kind === "dock";
  const mid = Math.round(style.h / 2);
  const size = layers.at(-1).at(-1).size;
  const labels = dock ? [
    '  const instance = current?.name || t("暂无实例", "尚無實例", "No instance");',
    '  const version = current ? [current.mcVersion, current.loader].filter(Boolean).join(" · ")',
    '    : t("新建一个实例", "新增一個實例", "Create an instance");'
  ] : [
    "  const canPlay = current && !current.running;",
    "  const x = " + Math.round(style.w / 2) + " - Math.round(" + size + ' * (ctx.locale === "en" ? 2.32 : 3.12));',
    "  const arrow = [[x, " + (mid - 8) + "], [x + 12, " + mid + "], [x, " + (mid + 8) + "]];"
  ];
  return [
    "// Native Slint · edit in Glass Studio or adapt the scene below.",
    "function main(ctx) {",
    '  const t = (cn, tw, en) => ctx.t({ "zh-CN": cn, "zh-TW": tw, en });',
    "  const current = ctx.instances.current();",
    "  const selected = current?.id ?? null;",
    "  // Ignore a click if the selected instance changed since the last frame.",
    '  if (ctx.event.type === "action" && ctx.event.id === "glass.action" && selected === ctx.state.selected) {',
    '    if (!current) ctx.navigate("create");',
    "    else if (!current.running) ctx.game.launch();",
    "  }",
    "  ctx.state.selected = selected;",
    '  const action = !current ? t("新建实例", "新增實例", "Create")',
    '    : current.running ? t("运行中", "執行中", "Running") : t("启动游戏", "啟動遊戲", "Play");',
    ...labels,
    "",
    "  " + body,
    "",
    "  // Crop the art and its lens together, keeping the entire button reachable.",
    "  const aspect = ctx.window.width / Math.max(1, ctx.window.height);",
    "  function crop(full, visible, min, start, length) {",
    "    const edge = Math.min(16, start, full - start - length);",
    "    const span = Math.max(min, length + 2 * edge, Math.min(full, Math.round(visible)));",
    "    const centre = Math.round((full - span) / 2);",
    "    const offset = Math.min(start - edge, Math.max(centre, start + length + edge - span));",
    "    return [span, -offset];",
    "  }",
    "  const [width, dx] = crop(" + width + ", " + height + " * aspect, 320, " + style.x + ", " + style.w + ");",
    "  const [height, dy] = crop(" + height + ", " + width + " / aspect, 200, " + style.y + ", " + style.h + ");",
    "  return ui.scene(scene.group(dx, dy, [",
    '    scene.image("background", 0, 0, ' + width + ", " + height + ', { fit: "cover" }),',
    "    glass",
    '  ]), { width, height, background: "#121A27" });',
    "}",
    notice
  ].join("\n");
}

async function base64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let out = "";
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(out);
}

export async function starter({ artwork, style, layers, name, id, width, height, custom }) {
  return validatePackage({
    api: 1, id, version: "1.0.0", name, author: "Local",
    ...(custom ? {} : { license: "MIT" }),
    description: {
      "zh-CN": "点击按钮启动当前实例，未选择实例时打开创建页。",
      "zh-TW": "點選按鈕啟動目前的實例，未選擇實例時開啟新增頁面。",
      en: "Play the selected instance or open the creation page if none is selected."
    },
    permissions: ["ui.scene", "instances.read", "game.launch"],
    main: entryPoint(style, layers, width, height),
    assets: { background: await base64(artwork.background), glass: await base64(artwork.glass) }
  });
}

// The code stays MIT. This notice does not grant rights to a user's image.
const notice = `/*!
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
*/`;
