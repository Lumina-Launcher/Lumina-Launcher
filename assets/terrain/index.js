// Captured in Lumina, FreeTerraForged 1.0.0. Same seed, camera and 4×4 sampling throughout.
const layers = ['cover', 'ground', 'height', 'biomes'];
const words = {
  'zh-CN': {
    title: '地形调整预览', seed: '种子', compare: '对比', slider: '拖动分界线对比大陆尺度',
    reset: '重置', scale: '大陆尺度', hint: '拖动滑块，看海岸线怎么变。', layout: '大陆布局',
    cover: '地形与植被', ground: '仅地形', height: '海拔', biomes: '生物群系', layer: '图层',
    camera: '视角', sampling: '采样间距', blocks: '格', ocean: '深海', estimate: '植被为估算结果',
    loading: '载入预览…', retry: '重新载入', left: '左侧', right: '右侧', increment: '增大大陆尺度',
    decrement: '减小大陆尺度', preview: '群岛预览', scaleHint: '拖动滑块调整大陆尺度',
  },
  en: {
    title: 'Live terrain tuning', seed: 'Seed', compare: 'Compare', slider: 'Drag to compare continent scales',
    reset: 'Reset', scale: 'Continent scale', hint: 'Drag to see the coastline change.', layout: 'Continent layout',
    cover: 'Terrain & vegetation', ground: 'Terrain only', height: 'Altitude', biomes: 'Biomes', layer: 'Layer',
    camera: 'View angle', sampling: 'Sampling grid', blocks: 'blocks', ocean: 'Deep ocean', estimate: 'Estimated vegetation',
    loading: 'Loading preview…', retry: 'Retry', left: 'Left', right: 'Right', increment: 'Increase continent scale',
    decrement: 'Decrease continent scale', preview: 'Island preview', scaleHint: 'Drag to change continent scale',
  },
};

const icons = {
  stack: 'M3 8l9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  compare: 'M12 3v18 M8 5H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4 M16 5h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-4',
  reset: 'M4 10a8 8 0 1 1 1 7 M4 4v6h6',
  cover: 'M12 2L5 11h3l-5 6h18l-5-6h3z M12 17v5 M9 22h6',
  ground: 'M2 19L10 4l4 7 3-5 5 13z M7 10l3 2 3-2',
  height: 'M6 3v18 M3 6l3-3 3 3 M3 18l3 3 3-3 M13 4h8 M13 9h4 M13 14h4 M13 19h8',
  biomes: 'M5 19C1 7 12 5 21 3c0 9-2 20-14 16 M3 22l12-12',
  minus: 'M5 12h14', plus: 'M5 12h14 M12 5v14',
  drag: 'M9 8l-4 4 4 4 M15 8l4 4-4 4',
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`;
const text = key => `<span data-word="${key}"></span>`;

function diagram() {
  const island = '<path d="M-32 3Q-34-5-20-7L-13-13Q-4-17 6-12Q12-8 22-11L32-5Q37 4 22 6L14 12Q0 17-9 12L-18 14Q-32 12-32 3Z"/>';
  const contours = [1, .77, .52].map((v, i) =>
    `<g transform="translate(0 ${-i * 4}) scale(${v})">${island}</g>`).join('');
  const coast = [[12,6],[88,11],[183,10],[244,31],[253,97],[173,109],[38,83],[62,48],[104,100],[4,47],[205,68]]
    .map(([x,y], i) => `<g transform="translate(${x} ${y}) scale(${.55 + (i % 3) * .13}) rotate(${i*65 % 50 - 25})">${contours}</g>`).join('');
  return `<svg class="lt-land" viewBox="0 0 260 114" aria-hidden="true">
    <g opacity=".22">${coast}</g>
    <g transform="translate(132 58)" class="lt-focus">
      <g class="lt-island">${contours}</g>
      <path class="lt-measure"/><circle cy="-33" r="2.6"/><circle cy="-33" r="2.6"/>
    </g>
  </svg>`;
}

function template() {
  return `
    <div class="lt-top">
      <div class="lt-brand">${icon('stack')}</div>
      <div class="lt-profile"><strong>FreeTerraForged</strong><span>1.0.0</span></div>
      <span class="lt-coordinate">${text('seed')} 42</span>
      <span class="lt-coordinate">X −273</span>
      <span class="lt-coordinate">Z 710</span>
      <button type="button" class="lt-compare">${icon('compare')}${text('compare')}</button>
    </div>
    <div class="lt-area">
      <div class="lt-canvas">
        <div class="lt-scene">
          <div class="lt-frames" role="img"></div>
          <div class="lt-split" hidden>
            <span class="lt-base"></span><span class="lt-current"></span>
            <span class="lt-handle">${icon('drag')}</span>
            <input type="range" class="lt-divider" min="0" max="100" value="50" data-label="slider">
          </div>
          <div class="lt-tools" role="group" data-label="layer">
            ${layers.map(key => `<button type="button" data-layer="${key}" data-label="${key}">${icon(key)}</button>`).join('')}
          </div>
          <span class="lt-loading" role="status" hidden>${text('loading')}</span>
          <button type="button" class="lt-retry" hidden>${text('retry')}</button>
        </div>
        <div class="lt-status"><span class="lt-seed">${text('seed')} 42</span><span class="lt-position">X −273 · Z 710</span>
          <span class="lt-center"></span><span class="lt-type"></span></div>
      </div>
      <div class="lt-panel">
        <div class="lt-heading"><strong>${text('layout')}</strong>
          <button type="button" data-label="reset" class="lt-reset">${icon('reset')}${text('reset')}</button>
        </div>
        <div class="lt-field">
          <strong>${text('scale')}</strong>
          <button type="button" data-label="decrement" class="lt-step-down">${icon('minus')}</button>
          <output></output>
          <button type="button" data-label="increment" class="lt-step-up">${icon('plus')}</button>
        </div>
        <div class="lt-hint">${text('hint')}</div>
        <div class="lt-chart">
          ${diagram()}
          <input class="lt-scale" type="range" min="100" max="500" step="100" data-label="scale">
          <div class="lt-marks" aria-hidden="true"><span>100</span><span>200</span><span>300</span><span>400</span><span>500</span></div>
        </div>
        <div class="lt-details">
          <div>${text('camera')}<span>30°</span></div>
          <div>${text('sampling')}<span>4 × 4 ${text('blocks')}</span></div>
          <div class="lt-estimate">${text('estimate')}</div>
        </div>
      </div>
    </div>`;
}

export function mount(root, options = {}) {
  if (!document.querySelector('link[data-lumina-terrain]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.dataset.luminaTerrain = '';
    css.href = new URL('./terrain.css', import.meta.url);
    document.head.append(css);
  }
  const frame = document.createElement('div');
  frame.className = 'lt-frame';
  frame.setAttribute('role', 'group');
  frame.innerHTML = template();
  root.replaceChildren(frame);
  const get = selector => frame.querySelector(selector);
  const all = selector => frame.querySelectorAll(selector);
  const scale = get('.lt-scale');
  const divider = get('.lt-divider');
  const split = get('.lt-split');
  const frames = get('.lt-frames');
  const loading = get('.lt-loading');
  const retry = get('.lt-retry');
  const start = 200;
  let value = start, layer = layers[0], reference = 0;
  let lang = 'zh-CN', theme = 'dark', generation = 0, timer;

  function describe() {
    const t = words[lang];
    const pair = `${t.left} ${reference}, ${t.right} ${value}`;
    frames.setAttribute('aria-label', `${t.preview} · ${t[layer]} · ${t.scale} ${reference ? pair : value}`);
    get('.lt-type').textContent = t[layer];
    get('.lt-center').textContent = layer === 'height' ? 'Y ≈ 8' : t.ocean;
    get('.lt-estimate').hidden = layer !== 'cover';
    get('.lt-base').textContent = `${t.scale} · ${reference}`;
    get('.lt-current').textContent = `${t.scale} · ${value}`;
    divider.setAttribute('aria-label', `${t.slider} · ${pair}`);
    divider.setAttribute('aria-valuetext', `${t.left} ${divider.value}%`);
  }

  function update(next = {}) {
    if (next.lang) lang = next.lang === 'en' ? 'en' : 'zh-CN';
    if (next.theme) theme = next.theme;
    const t = words[lang];
    frame.lang = lang;
    frame.dataset.theme = theme;
    frame.setAttribute('aria-label', t.title);
    all('[data-word]').forEach(el => { el.textContent = t[el.dataset.word]; });
    all('[data-label]').forEach(el => {
      el.title = t[el.dataset.label];
      el.setAttribute('aria-label', el.title);
    });
    scale.title = t.scaleHint;
    describe();
  }

  // Keep the other scales decoded while the user is adjusting this layer.
  // Never fetch a different layer or preload on a metered connection.
  const warm = new Map();
  const source = size => new URL(`./${layer}-${size}.webp`, import.meta.url).href;
  function prepare() {
    const network = navigator.connection;
    if (network?.saveData || /2g|3g/.test(network?.effectiveType)) return;
    for (const size of [100, 200, 300, 400, 500]) {
      if (size === value || warm.has(size)) continue;
      const img = new Image();
      img.alt = '';
      img.fetchPriority = 'low';
      img.src = source(size);
      warm.set(size, img);
      img.decode().catch(() => { if (warm.get(size) === img) warm.delete(size); });
    }
  }
  const controls = get('.lt-panel');
  controls.addEventListener('pointerenter', prepare);
  controls.addEventListener('focusin', prepare);
  controls.addEventListener('pointerdown', prepare);

  // Ignore slower responses from previous slider positions.
  async function paint() {
    const turn = ++generation;
    clearTimeout(timer);
    retry.hidden = true;
    frames.setAttribute('aria-busy', 'true');
    timer = setTimeout(() => { loading.hidden = false; }, 180);
    const requested = reference ? [value, reference] : [value];
    const images = requested.map((size, index) => {
      if (index === 0 && warm.get(size)?.naturalWidth) return warm.get(size);
      const img = new Image();
      img.alt = '';
      img.src = source(size);
      if (index === 0) warm.set(size, img);
      return img;
    });
    try {
      await Promise.all(images.map(img => img.decode()));
      if (turn !== generation) return;
      frames.replaceChildren(...images);
      split.hidden = !reference;
      describe();
    } catch {
      if (turn === generation) {
        frames.replaceChildren();
        split.hidden = true;
        retry.hidden = false;
      }
    } finally {
      if (turn === generation) {
        clearTimeout(timer);
        loading.hidden = true;
        frames.setAttribute('aria-busy', 'false');
      }
    }
  }

  function redraw() {
    scale.value = value;
    const progress = (value - 100) / 400;
    scale.style.setProperty('--progress', `${progress * 100}%`);
    get('output').textContent = value;
    get('.lt-step-down').disabled = value === 100;
    get('.lt-step-up').disabled = value === 500;
    get('.lt-compare').setAttribute('aria-pressed', String(!!reference));
    all('[data-layer]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.layer === layer)));
    get('.lt-island').style.transform = `scale(${.75 + progress * .86})`;
    const w = 25 + progress * 29;
    get('.lt-measure').setAttribute('d', `M-${w},-10V-33H${w}V-10`);
    all('.lt-focus circle').forEach((el, i) => el.setAttribute('cx', i ? w : -w));
    paint();
  }

  function move() {
    frame.style.setProperty('--split', `${divider.value}%`);
    divider.setAttribute('aria-valuetext', `${words[lang].left} ${divider.value}%`);
  }
  divider.oninput = move;
  scale.oninput = () => { value = Number(scale.value); redraw(); };
  get('.lt-step-down').onclick = () => { value -= 100; redraw(); };
  get('.lt-step-up').onclick = () => { value += 100; redraw(); };
  get('.lt-compare').onclick = () => {
    reference = reference ? 0 : (value === 100 ? 500 : 100);
    divider.value = 50;
    move();
    redraw();
  };
  get('.lt-reset').onclick = () => {
    value = start;
    if (layer !== layers[0]) warm.clear();
    layer = layers[0];
    reference = 0;
    redraw();
  };
  all('[data-layer]').forEach(btn => {
    btn.onclick = () => {
      if (layer !== btn.dataset.layer) warm.clear();
      layer = btn.dataset.layer;
      redraw();
    };
  });
  retry.onclick = paint;
  update(options);
  redraw();
  return {
    update,
    destroy() { generation++; clearTimeout(timer); warm.clear(); frame.remove(); },
  };
}
