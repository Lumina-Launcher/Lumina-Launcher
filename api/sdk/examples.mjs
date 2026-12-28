import { MAX_ASSET_CHARS, validatePackage } from "./validate.mjs";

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
  server: ["harbour"],
  social: ["lounge", "rehearsal"],
  "instance-kit": [],
  materials: []
});

// Only these files are included in a public download or served by the offline guide.
// Names are stems of PNG files in each example's assets directory.
export const exampleAssets = Object.freeze({
  appearance: ["glazes", "lake", "night", "paper"],
  hello: ["basalt", "grove", "night"],
  horizon: ["dusk", "frost", "lens", "menu", "play", "switch"],
  "studio-native": ["button", "drawer", "frostmere", "glass", "glint", "menu"],
  "motion-lab": ["alpine", "grove", "mesa"],
  orbit: ["dusk", "ember", "glow", "night", "sky", "stars", "valley", "veil"],
  workbench: ["gear"],
  "instance-kit": ["ridge"],
  materials: ["cargo", "crate", "lantern", "masonry", "planks"],
  server: ["island"],
  social: ["camp"]
});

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

async function picture(id, name) {
  const data = new Uint8Array(await (await request(id, "assets/" + name + ".png")).arrayBuffer());
  if (data.length > MAX_ASSET_CHARS / 4 * 3) throw Error("Image too large");
  let bytes = "";
  for (let offset = 0; offset < data.length; offset += 8192) {
    bytes += String.fromCharCode(...data.subarray(offset, offset + 8192));
  }
  return [name, btoa(bytes)];
}

export async function loadExample(id) {
  if (!Object.hasOwn(examples, id)) throw Error("Unknown example");
  const files = [...examples[id].map(name => "lib/" + name + ".js"), "main.js"];
  const [[meta, ...code], pictures] = await Promise.all([
    Promise.all(["lumina.json", ...files].map(file => source(id, file))),
    Promise.all((exampleAssets[id] || []).map(name => picture(id, name)))
  ]);
  const pkg = { ...JSON.parse(meta), main: code.join("\n;\n") };
  if (pkg.permissions.includes("ui.webview2")) pkg.styles = await source(id, "style.css");
  if (pictures.length) pkg.assets = Object.fromEntries(pictures);
  return validatePackage(pkg);
}

export function downloadPackage(pkg) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(pkg)], { type: "application/json" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: pkg.id + ".lumina.json" });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
