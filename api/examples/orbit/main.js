// MIT · Daylight. The temple, lake and sky are original, local PNG layers.
/** @param {LuminaContext} ctx */
function main(ctx) {
  const uiText = {
    "zh-CN": {
      sky: "Java 主世界", selected: "选定时刻", ticks: " 刻", play: "预演一天", still: "已减弱动效", time: "拍摄时刻",
      day: "世界天数", tick: "日内刻数", moon: "当夜月相", copy: "复制时间指令",
      hint: "每天从 06:00 开始。执行指令也会设定世界天数。", error: "天数限 0 到 698，刻数限 0 到 23999。请填整数。",
      periods: ["清晨", "白昼", "傍晚", "夜晚", "黎明"],
      phases: ["满月", "亏凸月", "下弦月", "残月", "新月", "娥眉月", "上弦月", "盈凸月"]
    },
    "zh-TW": {
      sky: "Java 主世界", selected: "選定時刻", ticks: " 刻", play: "預演一天", still: "已減少動態效果", time: "拍攝時刻",
      day: "世界天數", tick: "當日刻數", moon: "當晚月相", copy: "複製時間指令",
      hint: "每天從 06:00 開始。執行指令也會設定世界天數。", error: "天數限 0 到 698，刻數限 0 到 23999。請填整數。",
      periods: ["清晨", "白晝", "傍晚", "夜晚", "黎明"],
      phases: ["滿月", "虧凸月", "下弦月", "殘月", "新月", "娥眉月", "上弦月", "盈凸月"]
    },
    en: {
      sky: "Java Overworld", selected: "Selected time", ticks: " ticks", play: "Preview day", still: "Reduced motion", time: "Shot time",
      day: "World day", tick: "Ticks in day", moon: "Moon tonight", copy: "Copy time command",
      hint: "Days start at 06:00. The command also sets the world day.", error: "Enter whole numbers. Day 0–698 and ticks 0–23999.",
      periods: ["Morning", "Daytime", "Evening", "Night", "Dawn"],
      phases: ["Full moon", "Waning gibbous", "Last quarter", "Waning crescent", "New moon", "Waxing crescent", "First quarter", "Waxing gibbous"]
    }
  }[ctx.locale];

  const { state, event } = ctx;
  const id = event.type === "action" ? event.id : "";
  const cycle = 24000;
  // Keep the entire day inside the consecutive integer range of Java's float argument.
  const maxDay = Math.floor(2 ** 24 / cycle) - 1;
  if (event.type === "open" || state.tick == null) Object.assign(state, { day: 0, tick: 10200, take: 0 });

  /** @param {string} text @param {number} max */
  function valid(text, max) {
    return /^\d{1,5}$/.test(text) && Number(text) <= max;
  }
  let dayInput = (ctx.form.day ?? String(state.day)).trim();
  let tickInput = (ctx.form.tick ?? String(state.tick)).trim();
  if (id === "seek" && typeof event.value === "number") {
    tickInput = String(Math.min(cycle - 1, Math.round(event.value * cycle)));
  }
  if (/^hour\.[0-8]$/.test(id)) tickInput = String(Math.min(cycle - 1, Number(id.slice(-1)) * 3000));
  if (valid(dayInput, maxDay)) {
    const delta = id === "prev" ? -1 : id === "next" ? 1 : 0;
    state.day = Math.max(0, Math.min(maxDay, Number(dayInput) + delta));
    dayInput = String(state.day);
  }
  if (valid(tickInput, cycle - 1)) state.tick = Number(tickInput);
  const invalid = !valid(dayInput, maxDay) || !valid(tickInput, cycle - 1);
  const { day, tick } = state;
  if (id === "copy" && !invalid) ctx.clipboard.write("/time set " + (day * cycle + tick));
  const play = id === "play" && !ctx.motion.reduced && !invalid;
  if (play) state.take = (state.take + 1) % 100000;
  const phase = day % 8;
  const minutes = (360 + Math.floor(tick * 60 / 1000)) % 1440;
  const clock = String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
  const period = tick < 2000 ? 0 : tick < 10000 ? 1 : tick < 13500 ? 2 : tick < 22500 ? 3 : 4;

  const ratio = ctx.window.width / ctx.window.height;
  const small = ratio < 1.25;
  const width = small ? 440 : 1024;
  const height = Math.min(small ? 760 : 716, Math.max(small ? 604 : 548, Math.round(width / ratio)));
  const hero = height - (small ? 318 : 192);
  const margin = small ? 24 : 50;
  const night = "#0F1525", pearl = "#FFFAEE", honey = "#FFD59A", muted = "#B7BFD0";
  const stroke = "#3E4456", panel = "#1B2335";

  /** @param {number} value */
  const unit = value => Math.min(1, Math.max(0, value));
  /** @param {number} value */
  const round = value => Math.round(value * 100) / 100;

  // Noon is at the top. The Overworld's sky does not rotate at uniform speed.
  const artWidth = small ? Math.min(660, Math.round(hero * 1.85)) : width;
  const left = Math.round((width - artWidth) / 2);
  const orbit = curveKit.orbit({ x: width * (small ? 0.63 : 0.58), y: hero * 0.588 },
    width * (small ? 0.276 : 0.3), hero * 0.495, 360, -90);
  /** @param {number} step */
  function sample(step) {
    const time = (tick + cycle * step) % cycle;
    const t = (time / cycle + 0.75) % 1;
    const angle = (2 * t + (1 - Math.cos(Math.PI * t)) / 2) / 3;
    const sun = orbit(angle), moon = orbit((angle + 0.5) % 1);
    const distance = Math.abs(time - 6000);
    const fromNoon = Math.min(distance, cycle - distance);
    return {
      at: Math.round(8000 * step), sun, moon,
      dusk: unit((fromNoon - 2400) / 1800),
      night: unit((fromNoon - 6000) / 1900)
    };
  }
  // Only the explicit preview action builds the eight-second track. End where the user started.
  const samples = play ? Array.from({ length: 49 }, (_, i) => sample(i / 48)) : [sample(0)];

  /** @param {string} name @param {"dusk" | "night" | null} light @param {boolean} [sky] */
  function landscape(name, light, sky = false) {
    if (light && !play && samples[0][light] === 0) return null;
    const frames = light ? samples.map(s => scene.frame(s.at, { opacity: round(s[light]) })) : [];
    return scene.image(name, left, 0, artWidth, sky ? Math.round(hero * 0.75) : hero, { fit: "fill", frames });
  }

  /** The same eight masks are used for the sky and the legend.
   * @param {number} x @param {number} y @param {number} size */
  function moon(x, y, size) {
    const u = size / 8;
    const edge = [8, 6, 4, 1, 0, 1, 4, 6][phase];
    const start = phase < 4 ? 0 : 8 - edge;
    const gibbous = phase === 1 || phase === 7;
    const crescent = phase === 3 || phase === 5;
    return [
      scene.box(x, y, size, size, { fill: "#303D5A", stroke: "#7181A2", border: 1 }),
      edge > 0 && scene.box(x + start * u, y, edge * u, size, { fill: "#EAF2F7" }),
      gibbous && scene.box(x + (start ? 1 : 6) * u, y + 2 * u, u, 4 * u, { fill: "#EAF2F7" }),
      crescent && scene.box(x + (start ? 6 : 1) * u, y, u, 2 * u, { fill: "#EAF2F7" }),
      crescent && scene.box(x + (start ? 6 : 1) * u, y + 6 * u, u, 2 * u, { fill: "#EAF2F7" }),
      edge > 3 && scene.box(x + (start + 1) * u, y + 4 * u, 2 * u, 2 * u, { fill: "#C1D1E5" })
    ];
  }
  function sky() {
    const size = small ? 29 : 42;
    const halo = small ? 198 : 300;
    const sun = samples.map(s => scene.frame(s.at, {
      dx: round(s.sun.x), dy: round(s.sun.y), opacity: round(unit((0.65 - s.sun.y / hero) * 6))
    }));
    const lunar = samples.map(s => scene.frame(s.at, {
      dx: round(s.moon.x), dy: round(s.moon.y), opacity: round(unit((0.65 - s.moon.y / hero) * 6))
    }));
    const inDay = play || sun[0].opacity > 0;
    const atNight = play || lunar[0].opacity > 0;
    return [
      landscape("sky", null, true), landscape("dusk", "dusk", true), landscape("stars", "night", true),
      Array.from({ length: 41 }, (_, i) => {
        const pt = orbit((0.75 + i / 80) % 1);
        return scene.circle(pt.x, pt.y, i % 5 ? 1 : 1.8, { fill: "#FFF8E582" });
      }),
      inDay && scene.image("glow", -halo / 2, -halo / 2, halo, halo, { frames: sun }),
      inDay && scene.box(-size / 2, -size / 2, size, size, { fill: "#FFFADE", frames: sun }),
      atNight && scene.animate(moon(-size / 2, -size / 2, size), lunar),
      landscape("valley", null), landscape("ember", "dusk"), landscape("night", "night"),
      scene.image("veil", 0, 0, width, hero, { fit: "fill" })
    ];
  }

  function readout() {
    const x = margin, y = Math.round(hero * 0.29);
    const scale = small ? 48 : 82, color = pearl;
    const buttonWidth = small ? 139 : 161;
    const top = y - (small ? 35 : 40);
    const start = y + scale * 1.23 + (small ? 38 : 56);
    const buttonHeight = small ? 39 : 44;
    const hold = play ? [scene.frame(0, { opacity: 0 }), scene.frame(160), scene.frame(7780), scene.frame(8000, { opacity: 0 })] : [];
    const text = { size: small ? 13 : 16, weight: 600, color };
    return [
      scene.path([["M", 5, 0], ["L", 0, 0], ["L", 0, 5], ["M", 11, 0], ["L", 16, 0], ["L", 16, 5],
        ["M", 16, 11], ["L", 16, 16], ["L", 11, 16], ["M", 5, 16], ["L", 0, 16], ["L", 0, 11]],
        x, top + 6, 16, 16, { stroke: pearl, border: 1.5 }),
      scene.circle(x + 8, top + 14, 3, { fill: honey }),
      scene.text(uiText.sky, x + 25, top, 168, 28, {
        ...text, frames: play ? hold.map(f => ({ ...f, opacity: 1 - f.opacity })) : []
      }),
      play && scene.text(uiText.selected, x + 25, top, 168, 28, { ...text, frames: hold }),
      scene.text(clock, x - 3, y - 7, small ? 177 : 290, scale * 1.35,
        { size: scale, weight: 300, color }),
      scene.text(uiText.periods[period] + "   ·   " + tick + uiText.ticks, x, y + scale * 1.23, 262, 26,
        { size: small ? 14 : 18, color, weight: 500 }),
      scene.button("play", ctx.motion.reduced ? uiText.still : "     " + uiText.play,
        x, start, buttonWidth, buttonHeight, {
          fill: "#20203686", stroke: "#FFFFFF72", border: 1, radius: 22, color,
          size: small ? 14 : 16, weight: 500, enabled: !ctx.motion.reduced
        }),
      !ctx.motion.reduced && scene.polygon([[0, 0], [0, 12], [10, 6]].map(([u, v]) =>
        [x + (ctx.locale === "en" ? 20 : 30) + u, start + buttonHeight / 2 - 6 + v]), { fill: pearl })
    ];
  }

  function timeline() {
    const inset = small ? 34 : margin + 2, span = width - 2 * inset;
    const y = hero - 38;
    const steps = small ? 24 : 48;
    // The thumb stays at the selected time. A separate cursor follows the sky.
    const fraction = tick / cycle;
    const cross = Math.round(8000 * (1 - fraction));
    const cursor = play ? [
      scene.frame(0, { dx: fraction * span, opacity: 0 }),
      ...[120, cross - 2, cross + 2, 7880].filter(ms => ms > 0 && ms < 8000)
        .sort((a, b) => a - b).filter((ms, i, all) => ms !== all[i - 1]).map(ms =>
          scene.frame(ms, { dx: ((fraction + ms / 8000) % 1) * span, opacity: unit(Math.min(ms, 8000 - ms) / 120) })),
      scene.frame(8000, { dx: fraction * span, opacity: 0 })
    ] : [];
    const labels = ["06:00", "09:00", "12:00", "15:00", "18:00", "21:00", "00:00", "03:00", "05:59"];
    return [
      Array.from({ length: steps + 1 }, (_, i) => {
        const full = i % 6 === 0;
        return scene.box(inset + i * span / steps, y - (full ? 16 : 9), 1, full ? 13 : 6,
          { fill: full ? pearl : "#C1C7DB93" });
      }),
      scene.slider("seek", uiText.time, tick / cycle, inset - 8, y - 3, span + 16, 36,
        { steps: 2400, color: honey, stroke }),
      play && scene.polygon([[inset - 6, y - 30], [inset + 6, y - 30], [inset, y - 20]], { fill: honey, frames: cursor }),
      labels.map((label, i) => (!small || i % 2 === 0) && scene.button(
        "hour." + i, label, inset + span * i / 8 - 34, y + 33, 68, 37, {
          fill: "#00000000", color: tick === Math.min(cycle - 1, i * 3000) ? honey : muted,
          size: small ? 13 : 15, weight: 500
        }))
    ];
  }

  function controls() {
    const x = margin, y = hero + 53;
    const title = { size: 14, color: muted, weight: 500 };
    const key = { size: 20, color: pearl, fill: panel, radius: 10 };
    const field = { ...key, size: 17, stroke, border: 1, align: /** @type {const} */ ("center") };
    const moonX = small ? x : x + 363;
    const moonY = small ? y + 94 : y;
    const editX = small ? x + 239 : x + 216;
    const copyX = small ? width - x - 203 : width - x - 238;
    return [
      scene.box(x, y - 11, width - 2 * x, 1, { fill: stroke }),
      scene.text(uiText.day, x, y, 165, 26, title),
      scene.button("prev", "−", x, y + 33, 44, 44, { ...key, enabled: day > 0 }),
      scene.input("day", uiText.day, x + 50, y + 33, 76, 44, { ...field, value: dayInput, stroke: valid(dayInput, maxDay) ? stroke : "#FFA690" }),
      scene.button("next", "+", x + 132, y + 33, 44, 44, { ...key, enabled: day < maxDay }),
      scene.text(uiText.tick, editX, y, 133, 26, title),
      scene.input("tick", uiText.tick, editX, y + 33, small ? 153 : 106, 44, {
        ...field, value: tickInput, stroke: valid(tickInput, cycle - 1) ? stroke : "#FFA690"
      }),
      scene.text(uiText.moon, moonX, moonY, 165, 26, title),
      moon(moonX, moonY + 42, 24),
      scene.text(uiText.phases[phase], moonX + 35, moonY + 32, small ? 150 : 211, 44,
        { size: small ? 15 : 17, weight: 500, color: pearl }),
      scene.button("copy", uiText.copy, copyX, moonY + 30, width - x - copyX, 48,
        { fill: honey, color: night, size: small ? 16 : 17, weight: 600, radius: 13 }),
      scene.text(invalid ? uiText.error : uiText.hint, x, moonY + 88, width - 2 * x, 30,
        { size: small ? 13 : 14, color: invalid ? "#FFB5A6" : muted })
    ];
  }
  return ui.scene([sky(), readout(), timeline(), controls()], {
    width, height, background: night, play: play ? "preview." + state.take : "still"
  });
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
