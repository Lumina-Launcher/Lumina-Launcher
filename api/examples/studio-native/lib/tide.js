// MIT · Copy into a project's lib/ directory. Requires ui.scene.
lumina.define("tide", () => ({
  /** @param {LuminaLayers} layers */
  rise(layers, distance = 28, duration = 320) {
    return scene.animate(layers, scene.tween({ dy: distance, opacity: 0.3 }, {},
      { duration, steps: 6, easing: "out" }));
  },

  /** @param {LuminaLayers} layers */
  glint(layers, distance) {
    const sweep = scene.sample(2320, t => ({
      dx: distance * (0.6 * t + 0.4 * t * t * (3 - 2 * t)),
      opacity: Math.min(1, t * 6, (1 - t) * 6)
    }), { delay: 120, steps: 24 });
    return scene.animate(layers, sweep);
  },

  // Each flake follows one finite curve. No timer or repeated calls to main().
  snow(width, height) {
    return Array.from({ length: 18 }, (_, i) => {
      const x = width * (0.04 + 0.9 * (i * 29 % 41) / 41);
      const y = height * (0.16 + 0.52 * (i * 11 % 19) / 19);
      const radius = [1, 1.5, 1, 2][i % 4];
      const wind = scene.sample(1750 + (i % 4) * 180, t => ({
        dx: (1 - t) * 9 + 6 * Math.sin(Math.PI * t + i),
        dy: (t - 0.5) * radius * 58,
        opacity: t === 1 ? 0 : Math.sin(t * Math.PI) ** 2 * 0.86
      }), { delay: (i % 6) * 143, steps: 12 });
      return scene.circle(x, y, radius, { fill: "#F6FBFF", frames: wind });
    });
  }
}));
