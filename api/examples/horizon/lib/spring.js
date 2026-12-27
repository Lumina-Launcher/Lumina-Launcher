// MIT · Drop this file into lib/ in any ui.scene project.
// Sample the curve on the event. Slint draws the intermediate frames.
lumina.define("horizon.spring", ctx => ({
  enter(distance = 18) {
    if (ctx.motion.reduced) return [];
    return scene.sample(520, t => ({
      dy: t === 1 ? 0 : distance * Math.exp(-6 * t) * Math.cos(8.5 * t),
      opacity: Math.min(1, t * 4)
    }), { steps: 24 });
  }
}));
