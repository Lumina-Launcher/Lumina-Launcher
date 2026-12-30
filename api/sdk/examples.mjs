import { MAX_ASSET_CHARS, MAX_WALLPAPER, validatePackage } from "./validate.mjs";

// Only repository examples may run on the public site. The CLI serves one local
// package from the loopback server and never uses a path from a query string.
export const examples = Object.freeze({
  hello: ["portal"],
  "studio-native": ["tide"],
  horizon: ["ink", "spring"],
  "motion-lab": ["paper"],
  orbit: ["color", "curve", "data", "layout"],
  workbench: ["timeline", "widget"],
  appearance: ["glaze"],
  seaglass: [],
  server: ["harbour"],
  social: ["lounge", "rehearsal"],
  "instance-kit": [],
  materials: []
});

// Only these files are included in a public download or served by the offline guide.
// Names are stems of PNG files in each example's assets directory.
export const exampleAssets = Object.freeze({
  appearance: ["glazes", "lake", "night", "paper"],
  seaglass: ["glimmer"],
  hello: ["basalt", "grove", "night"],
  horizon: ["dusk", "lens", "menu", "play", "switch"],
  "studio-native": ["button", "drawer", "frostmere", "glass", "glint", "menu"],
  "motion-lab": ["alpine", "grove", "mesa"],
  orbit: ["dusk", "ember", "glow", "night", "sky", "stars", "valley", "veil"],
  workbench: ["gear"],
  "instance-kit": ["ridge"],
  materials: ["cargo", "crate", "lantern", "masonry", "planks"],
  server: ["island"],
  social: ["camp"]
});

// The CLI, offline server and handbook all use the same public file list.
export const exampleWallpapers = Object.freeze(["seaglass"]);
const scriptless = new Set(["seaglass"]);

export function exampleFiles(id) {
  if (!Object.hasOwn(examples, id)) throw Error("Unknown example");
  return [
    "lumina.json",
    ...examples[id].map(key => "lib/" + key + ".js"),
    ...(scriptless.has(id) ? [] : ["main.js"]),
    ...exampleAssets[id].map(key => "assets/" + key + ".png"),
    ...(exampleWallpapers.includes(id) ? ["wallpaper.png"] : [])
  ];
}

// The example libraries are the same files copied by the CLI and served by the handbook.
export const kitSources = Object.freeze(Object.fromEntries(
  ["orbit", "workbench"].flatMap(id => examples[id].map(name => [name, id]))
));

async function request(id, file) {
  const response = await fetch(new URL("../examples/" + id + "/" + file, import.meta.url));
  if (!response.ok) throw Error("Unable to load " + id + "/" + file);
  return response;
}

async function source(id, file) {
  return (await request(id, file)).text();
}

async function picture(response, file) {
  if (!response.ok) throw Error("Unable to load " + file);
  const limit = file === "wallpaper.png" ? MAX_WALLPAPER : MAX_ASSET_CHARS / 4 * 3;
  const data = new Uint8Array(await response.arrayBuffer());
  if (data.length > limit) throw Error("Image too large");
  let bytes = "";
  for (let offset = 0; offset < data.length; offset += 8192) {
    bytes += String.fromCharCode(...data.subarray(offset, offset + 8192));
  }
  return btoa(bytes);
}

export async function loadExample(id) {
  const files = exampleFiles(id);
  const entries = await Promise.all(files.map(async file => [
    file, await (file.endsWith(".png") ? picture(await request(id, file), file) : source(id, file))
  ]));
  const data = Object.fromEntries(entries);
  const pkg = JSON.parse(data["lumina.json"]);
  if (Object.hasOwn(data, "main.js")) pkg.main = files.filter(file => file.endsWith(".js")).map(file => data[file]).join("\n;\n");
  if (pkg.permissions.includes("ui.webview2")) pkg.styles = await source(id, "style.css");
  if (exampleAssets[id].length) {
    pkg.assets = Object.fromEntries(exampleAssets[id].map(name => [name, data["assets/" + name + ".png"]]));
  }
  if (Object.hasOwn(data, "wallpaper.png")) pkg.wallpaper = data["wallpaper.png"];
  return validatePackage(pkg);
}

export async function loadRippleExample(motion) {
  const [theme, png] = await Promise.all([
    loadExample("seaglass"),
    fetch(new URL("../art/ripples.png", import.meta.url)).then(response => picture(response, "ripples.png"))
  ]);
  return validatePackage({
    ...theme, id: "example.ripples",
    name: { "zh-CN": "澄海 · 水纹", "zh-TW": "澄海 · 水紋", en: "Seaglass · Ripples" },
    description: {
      "zh-CN": "用四格精灵图在澄海壁纸上绘制循环水纹。",
      "zh-TW": "以四格精靈圖在澄海桌布上繪製循環水紋。",
      en: "A four-cell sprite sheet animates the water in Seaglass."
    },
    assets: { ripples: png },
    appearance: { ...theme.appearance, motion }
  });
}

export function downloadPackage(pkg) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(pkg)], { type: "application/json" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: pkg.id + ".lumina.json" });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
