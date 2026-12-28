// MIT · This object is the built-in Celadon preset in lumina.json.
// The editor only changes a local draft. The manager applies the installed manifest.
const celadon = {
  accentLight: "#11685B", accentDark: "#80D0B9", radius: 12,
  motionScale: 0.7, railSide: "right", homeAlign: "left"
};

const glazes = [
  [celadon.accentLight, celadon.accentDark, "青瓷", "青瓷", "Jade"],
  ["#285A92", "#92C9FF", "霁蓝", "霽藍", "Cobalt"],
  ["#834D72", "#E8ADCF", "藕荷", "藕荷", "Lotus"],
  ["#A3472F", "#FFAA87", "柿红", "柿紅", "Ember"],
  ["#815D24", "#F2C77F", "茶金", "茶金", "Amber"],
  ["#424E58", "#B1C5D1", "松烟", "松煙", "Ink"]
];

const isHex = value => /^#?[0-9A-F]{6}$/i.test(value);

/** @param {LuminaContext} ctx */
function main(ctx) {
  const { event, form, state, storage } = ctx;
  const id = event.type === "action" ? event.id : "";
  const saved = storage.get("draft", celadon);
  let draft = { ...saved };
  state.dark ??= ctx.theme !== "light";

  // Read both fields before any action so Copy also works without pressing Enter.
  const swatch = /^glaze\.([0-5])$/.exec(id);
  /** @type {Record<string, string>} */
  const fields = {};
  if (id === "reset") {
    draft = { ...celadon };
    storage.delete("draft");
  } else if (swatch) {
    [draft.accentLight, draft.accentDark] = glazes[Number(swatch[1])];
  } else {
    for (const key of ["accentLight", "accentDark"]) {
      const raw = (form[key] ?? draft[key]).trim();
      if (isHex(raw)) draft[key] = "#" + raw.slice(-6).toUpperCase();
      else fields[key] = raw;
    }
  }
  if (typeof event.value === "number" && event.value >= 0 && event.value <= 1) {
    if (id === "radius") draft.radius = Math.round(event.value * 20);
    if (id === "motionScale") draft.motionScale = Math.round(event.value * 40) / 20;
  }
  if (id === "rail.left" || id === "rail.right") draft.railSide = id.slice(5);
  if (["home.left", "home.center", "home.right"].includes(id)) draft.homeAlign = id.slice(5);
  if (id === "light" || id === "dark") state.dark = id === "dark";
  if (id === "view") state.code = !state.code;

  const valid = !Object.keys(fields).length;
  const json = JSON.stringify(draft, null, 2);
  if (id && id !== "reset" && json !== JSON.stringify(saved, null, 2)) storage.set("draft", draft);
  if (!valid) state.code = false;
  if (id === "copy" && valid) {
    ctx.clipboard.write(json);
    state.code = true;
  }
  if (id === "manage") ctx.navigate("community");
  if (id && !state.code) state.take = ((state.take ?? 0) + 1) % 1000;
  return glazeStudio(ctx, draft, fields, json);
}

/*!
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
*/
