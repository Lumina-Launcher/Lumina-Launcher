// Read the same repository fixtures the CLI packages. Only use hard-coded example names.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { validatePackage } from "../validate.mjs";

export function sampleBundle(name) {
  const root = new URL("../../examples/" + name + "/", import.meta.url);
  const file = (path, encoding = "utf8") => readFileSync(new URL(path, root), encoding);
  const list = path => {
    const folder = new URL(path, root);
    return existsSync(folder) ? readdirSync(folder).sort() : [];
  };
  const sources = list("lib/").filter(f => f.endsWith(".js")).map(f => file("lib/" + f));
  const images = list("assets/").map(f => [f.slice(0, -4), file("assets/" + f, "base64")]);
  const pkg = JSON.parse(file("lumina.json"));
  if (existsSync(new URL("main.js", root))) pkg.main = [...sources, file("main.js")].join("\n;\n");
  if (images.length) pkg.assets = Object.fromEntries(images);
  if (pkg.appearance?.background?.source === "package") pkg.wallpaper = file("wallpaper.png", "base64");
  return validatePackage(pkg);
}

export function dimensions(manifest) {
  const sizes = Object.entries(manifest.assets ?? {}).map(([id, image]) => {
    const bytes = Buffer.from(image, "base64");
    return [id, { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }];
  });
  return Object.fromEntries(sizes);
}

export function cellsOf(view) {
  if (!view.scene) return view.rows.flat();
  return view.scene.layers.map(layer => ({ ...layer, label: layer.kind === "path" ? "" : layer.text }));
}
