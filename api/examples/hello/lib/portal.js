// MIT · Native Slint scene. All three images are packed locally.
/**
 * @param {LuminaContext} ctx
 * @param {string} raw
 * @param {string[] | undefined} exact
 * @param {number[] | undefined} block
 */
function portalView(ctx, raw, exact, block) {
  const { state, window, motion } = ctx;
  const t = (cn, tw, en) => ctx.t({ "zh-CN": cn, "zh-TW": tw, en });
  const grove = { image: "grove", name: t("主世界", "主世界", "Overworld"), color: "#88EAC4",
    alt: t("草地、瀑布与传送门", "草地、瀑布與傳送門", "Waterfall and portal on a grass island") };
  const basalt = { image: "basalt", name: t("下界", "地獄", "Nether"), color: "#FFB08B",
    alt: t("绯红菌、熔岩与传送门", "緋紅蕈菇、熔岩與傳送門", "Crimson fungus and portal above a lava fall") };
  const worlds = state.reverse ? [basalt, grove] : [grove, basalt];

  const ratio = window.width / window.height;
  const stacked = ratio < 1.27;
  const width = stacked ? Math.max(380, Math.min(760, Math.round(684 * ratio)))
    : Math.max(734, Math.min(1250, Math.round(560 * ratio)));
  const height = stacked ? Math.max(640, Math.min(765, Math.round(width / ratio))) : 560;
  const cx = width / 2, pad = Math.round(width * (stacked ? 0.045 : 0.05));
  const gap = stacked ? 12 : 20, cardH = 148;
  const cardW = stacked ? width - 2 * pad : cx - pad - gap / 2;
  const inset = cardW < 375 ? 17 : 22;
  const cardY = height - (stacked ? 2 * cardH + gap + 66 : cardH + 56);
  const targetX = stacked ? pad : cx + gap / 2;
  const targetY = stacked ? cardY + cardH + gap : cardY;
  const ink = "#F7F6FF", soft = "#B9BDD7", muted = "#9EA4C3";
  const secondary = { color: soft, size: 14, weight: 500 };
  const field = { fill: "#101326", stroke: "#404461", border: 1, radius: 11, color: ink, weight: 500 };
  const center = (label, y, size, color, weight = 500) =>
    scene.text(label, 0, y, width, size + 12, { align: "center", color, size, weight });

  const sky = [scene.image("night", 0, 0, width, height, { fit: "fill" })];
  const artH = Math.min(cardY - (stacked ? 113 : 73), width * (stacked ? 0.408 : 0.345));
  const artW = artH * 416 / 340;
  const mid = ((stacked ? 24 : 47) + cardY) / 2;
  const spread = stacked ? width * 0.26 : (width - cardW) / 2 - pad;
  for (let i = 0; i < 36; i++) {
    const x = ((i * 271 + 377) % 997) * width / 997;
    const y = 56 + ((i * 163 + 43) % 401) * (cardY - 69) / 401;
    const size = i % 5 === 0 ? 3 : 2;
    sky.push(scene.box(x, y, size, size, { fill: i % 3 ? "#AEBCFF55" : "#D9C3FF99" }));
  }
  worlds.forEach((world, i) => {
    const sign = i ? 1 : -1;
    // Slint interpolates a few keyframes and then rests. The form stays still.
    const frames = motion.reduced ? [] : scene.sample(2100, p => ({
      dx: sign * 13 * (1 - p) ** 5,
      dy: 8 * (1 - p) ** 5 - (i ? 4 : 6) * Math.sin(p * Math.PI) ** 2,
      opacity: 1 - 0.36 * (1 - p) ** 8
    }), { steps: 20 });
    sky.push(scene.image(world.image, cx + sign * spread - artW / 2, mid - artH / 2, artW, artH,
      { frames, alt: world.alt }));
  });

  const routeY = Math.round(mid - (stacked ? 0 : 19));
  const run = Math.round(Math.max(21, Math.min(100, spread - artW * 0.43)));
  const route = [];
  for (let x = -run; x < run - 8; x += 11) {
    route.push(scene.box(cx + x, routeY, 4, 4, { fill: "#C8A6FC99", radius: 1 }));
  }
  route.push(scene.polyline([[cx + run - 7, routeY - 5], [cx + run, routeY + 2],
    [cx + run - 7, routeY + 9]], { stroke: "#E2C9FF", border: 2.5 }));
  const travel = motion.reduced ? [] : scene.tween({ dx: -run }, { dx: run - 8, opacity: 0.15 },
    { delay: 90, duration: 870, easing: "inOut", steps: 12 });
  if (!motion.reduced) route.push(scene.box(cx - 3, routeY - 1, 6, 6,
    { fill: "#F9E9FF", radius: 1, frames: travel }));
  const switchY = stacked ? cardY - 51 : routeY + 31;
  const buttonW = stacked ? 128 : 126;
  const heading = [
    scene.box(pad, 20, 22, 26, { fill: "#B099EF", radius: 4 }),
    scene.box(pad + 4, 24, 14, 18, { fill: "#3A2C65", radius: 1 }),
    scene.box(pad + 8, 28, 6, 10, { fill: "#D99BFF", radius: 1 }),
    scene.text(ctx.extension.name, pad + 34, 13, 212, 40, { color: ink, size: 21, weight: 700 }),
    !stacked && scene.text(t("主世界 8 格   =   下界 1 格", "主世界 8 格   =   地獄 1 格",
      "8 Overworld blocks   =   1 Nether block"), width - pad - 350, 16, 350, 34,
      { align: "right", color: soft, size: 14, weight: 500 }),
    center(state.reverse ? "× 8" : "÷ 8", routeY - (stacked ? 36 : 52), stacked ? 18 : 26, "#E6D8FF", 650),
    scene.button("reverse", t("切换方向", "切換方向", "Reverse"), cx - buttonW / 2, switchY, buttonW, 38,
      { fill: "#443A62", stroke: "#6A5F8A", border: 1, radius: 19, size: 15, color: "#F8F3FF" })
  ];

  function panel(x, y, world, role) {
    return [scene.box(x, y, cardW, cardH, { fill: "#1D2137", stroke: "#303650", radius: 19, border: 1 }),
      scene.box(x + inset, y + 24, 8, 8, { fill: world.color, radius: 2 }),
      scene.text(world.name, x + inset + 18, y + 10, 147, 36, { color: world.color, size: 18, weight: 650 }),
      scene.text(role, x + cardW - inset - 145, y + 14, 145, 28, { align: "right", color: muted, size: 14 })];
  }
  const room = cardW - 2 * inset, actionW = room < 320 ? 78 : 90;
  const inputW = room - actionW - 10;
  const font = Math.max(12, Math.min(17, Math.floor((inputW - 24) / (Math.max(1, raw.length) * 0.6))));
  const input = [
    panel(pad, cardY, worlds[0], t("起点", "起點", "From")),
    scene.input("coords", "X Z   /   X Y Z", pad + inset, cardY + 54, inputW, 46, {
      ...field, value: raw, size: font }),
    scene.button("convert", t("换算", "換算", "Convert"), pad + inset + room - actionW, cardY + 54, actionW, 46,
      { color: "#21193E", fill: "#C7B6FF", size: 16, radius: 11, weight: 650 }),
    scene.text(t("输入 X Z 或粘贴 X Y Z，按回车换算。", "輸入 X Z 或貼上 X Y Z，按 Enter 換算。",
      "Enter X Z or paste X Y Z, then press Enter."), pad + inset, cardY + 106, room, 30, secondary)
  ];
  const output = panel(targetX, targetY, worlds[1], t("目标", "目標", "To"));
  const left = targetX + inset;
  if (exact && block) {
    const length = Math.max(...exact.map(n => n.length));
    const lines = length * 13 + 30 > room / 2;
    exact.forEach((number, i) => {
      const x = lines ? left : left + i * room * 0.5;
      const y = lines ? targetY + 47 + i * 29 : targetY + 50;
      const h = lines ? 29 : 53;
      output.push(scene.text(i ? "Z" : "X", x, y, 21, h, { color: muted, size: 16, weight: 600 }),
        scene.text(number, x + 23, y, (lines ? room : room / 2) - 24, h,
          { color: ink, size: lines ? 20 : 25, weight: 650 }));
    });
    const summary = t("所在方块", "所在方塊", "Block") + "    X  " + block[0] + "      Z  " + block[1];
    output.push(scene.text(summary, left, targetY + 106, room, 30, secondary));
  } else {
    output.push(scene.text(t("请输入两个或三个数", "請輸入兩個或三個數", "Enter two or three numbers"),
      left, targetY + 48, room, 34, { size: 17, weight: 600, color: "#FFD3A6" }),
      scene.text(t("整数最多 8 位，小数最多 6 位。", "整數最多 8 位，小數最多 6 位。",
        "8 digits, 6 decimals max."), left, targetY + 88, room - 110, 40, secondary),
      scene.button("sample", t("填入示例", "填入範例", "Use sample"), left + room - 102, targetY + 89, 102, 38,
        { ...field, size: 14 }));
  }
  const note = stacked ? t("方块向下取整。高度和附近的门会影响连接。", "方塊向下取整。高度和附近的門會影響連結。",
    "Height and nearby portals can affect linking.")
    : t("方块坐标向下取整。高度和附近的传送门会影响实际连接。", "方塊座標向下取整。高度及附近的傳送門會影響實際連結。",
      "Block coordinates round down. Height and nearby portals can affect linking.");
  return ui.scene([sky, route, heading, input, output, center(note, height - 43, 13, muted)], {
    width, height, background: "#111322", play: "portal." + (state.take ?? 0)
  });
}
