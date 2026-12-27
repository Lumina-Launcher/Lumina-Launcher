// Copy this file into another project's lib/ directory. Requires ui.scene.
lumina.define("tide", () => ({
  /** @param {LuminaLayers} layers */
  rise(layers, distance = 28) {
    return scene.animate(layers, scene.tween({ dy: distance, opacity: 0.35 }, {},
      { duration: 650, steps: 8, easing: "out" }));
  },

  /** @param {LuminaLayers[]} groups */
  drift(groups, distance = 18) {
    const wind = scene.tween({ dx: -distance, opacity: 0 }, {}, { duration: 520, steps: 6 });
    return scene.stagger(groups.map(group => scene.animate(group, wind)), 80);
  },

  /** @param {LuminaLayers} layers */
  sail(layers, distance = 60) {
    // The boat and cabin share one track. The swell dies away as the boat arrives.
    const water = scene.sample(860, t => ({
      dx: -distance * (1 - t) ** 2,
      dy: -distance * 0.06 * Math.sin(t * Math.PI * 3) * (1 - t),
      opacity: Math.min(1, t * 5)
    }), { steps: 16 });
    return scene.animate(layers, water);
  },

  /** @param {LuminaLayers[]} groups */
  shimmer(groups, gap = 42) {
    const flash = scene.sequence(
      scene.tween({ opacity: 0, scale: 0.2 }, {}, { duration: 240, steps: 4 }),
      scene.tween({}, { opacity: 0.68 }, { duration: 260, steps: 3 })
    );
    return scene.stagger(groups.map(group => scene.animate(group, flash)), gap, 40);
  }
}));
