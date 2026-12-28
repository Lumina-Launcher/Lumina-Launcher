// MIT · Offline Overworld / Nether converter. The native view is in lib/portal.js.
const sample = "-421.5 64 817";
const decimal = /^[+-]?(?:\d{1,8}(?:\.\d{1,6})?|\.\d{1,6})$/;

// Accept X Z, X Y Z or the XYZ line from Java's debug screen.
function parseCoords(text) {
  const values = text.trim().replace(/^XYZ\s*[:：]\s*/i, "").replace(/−/g, "-")
    .split(/\s*[,，/]\s*|\s+/);
  if (![2, 3].includes(values.length) || !values.every(s => decimal.test(s))) return null;
  return [Number(values[0]), Number(values.at(-1))];
}

// Even after division by eight, the smallest step is 125 billionths.
// Format the fraction separately so large coordinates keep their last digit.
function formatCoord(n) {
  const abs = Math.abs(n);
  const digits = Math.round((abs % 1) * 8_000_000) * 125;
  const fraction = digits ? "." + String(digits).padStart(9, "0").replace(/0+$/, "") : "";
  return (n < 0 ? "-" : "") + Math.trunc(abs) + fraction;
}

/** @param {LuminaContext} ctx */
function main(ctx) {
  const { form, event, state } = ctx;
  let raw = event.id === "sample" ? sample : form.coords ?? sample;

  // Read a pasted Java location as data only. Ignore camera angles.
  const pos = /^\/execute in minecraft:(overworld|the_nether) run tp @s (.+)$/.exec(raw.trim());
  if (pos) {
    const parts = pos[2].split(/\s+/);
    if ([3, 5].includes(parts.length) && parts.every(s => decimal.test(s))) {
      state.reverse = pos[1] === "the_nether";
      raw = parts.slice(0, 3).join(" ");
    }
  }
  if (event.id === "reverse") state.reverse = !state.reverse;
  const coords = parseCoords(raw);
  const result = coords?.map(n => state.reverse ? n * 8 : n / 8);
  if (event.type === "action") state.take = ((state.take ?? 0) + 1) % 1000;
  return portalView(ctx, raw, result?.map(formatCoord), result?.map(Math.floor));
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
