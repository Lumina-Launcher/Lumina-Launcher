// Only repository examples may run on the public site. The CLI serves one local
// package from the loopback server and never uses a path from a query string.
export const examples = Object.freeze({
  hello: [],
  "studio-native": ["tide"],
  horizon: ["spring"],
  "motion-lab": ["paper"],
  orbit: ["color", "curve", "data", "layout"],
  workbench: ["timeline", "widget"],
  appearance: [],
  server: [],
  social: [],
  "instance-kit": [],
  materials: []
});

// The example libraries are the same files copied by the CLI and served by the handbook.
export const kitSources = Object.freeze(Object.fromEntries(
  ["orbit", "workbench"].flatMap(id => examples[id].map(name => [name, id]))
));

async function source(id, file) {
  const response = await fetch(new URL("../examples/" + id + "/" + file, import.meta.url));
  if (!response.ok) throw Error("Unable to load " + id + "/" + file);
  return response.text();
}

export async function loadExample(id) {
  if (!Object.hasOwn(examples, id)) throw Error("Unknown example");
  const files = [...examples[id].map(name => "lib/" + name + ".js"), "main.js"];
  const [meta, ...code] = await Promise.all(["lumina.json", ...files].map(file => source(id, file)));
  const pkg = { ...JSON.parse(meta), main: code.join("\n;\n") };
  if (pkg.permissions.includes("ui.webview2")) pkg.styles = await source(id, "style.css");
  return pkg;
}

export function downloadPackage(pkg) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(pkg)], { type: "application/json" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: pkg.id + ".lumina.json" });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
