import materials from './town/materials.js';

const glyph = d => `<svg class="bp-svg" aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const label = (el, text) => el.title = el.ariaLabel = text;
const fmt = n => n.toLocaleString('en-US');
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
const blocks = [1313,2632,3951,4394,7849,8463,8910,9326,9835,10681,11761,12373,12795,13218,13618,14197,15116,15614,15990,16350,16618,16710];
const full = blocks.length;
const arrows = {
  reset:'M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14M9 12H15M12 9V15',
  left:'M3 4V10H9 M3 10C4 5 9 2 14 3C19 4 22 9 21 14C20 19 15 22 10 21C7 20 5 19 4 17',
  right:'M21 4V10H15 M21 10C20 5 15 2 10 3C5 4 2 9 3 14C4 19 9 22 14 21C17 20 19 19 20 17',
  bigger:'M5 12h14M12 5v14', smaller:'M5 12h14'
};
export function mountBlueprints(root, options) {
  let { lang } = options;
  let layer = full, angle = 0, scale = 1, gesture, ticket = 0, timer;
  const t = (zh,en) => lang === 'en' ? en : zh;
  const get = selector => root.querySelector(selector);
  root.innerHTML = `<div class="bp-app">
    <div class="bp-content">
      <section class="bp-canvas">

        <div class="bp-view" tabindex="0" role="group">
          <img class="bp-model" draggable="false" alt="">
          <div class="bp-icons">${Object.entries(arrows).map(([action,path]) =>
            `<button data-camera="${action}">${glyph(path)}</button>`).join('')}</div>
          <button class="bp-open bp-btn" aria-expanded="false" aria-controls="material-list"></button>
          <div class="bp-pending" hidden></div>
          <button class="retry" hidden></button>
        </div>
        <div class="bp-base">
          <label for="bp-height"></label><input id="bp-height" type="range" min="1" max="${full}" value="${full}">
          <output for="bp-height"></output>
          <small class="bp-summary"></small>
          <button class="bp-render bp-btn">${glyph('M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7')}<span></span></button>
        </div>
      </section>
      <aside id="material-list" hidden>
        <div><strong></strong><button>${glyph('M6 6l12 12M6 18 18 6')}</button></div>
        <input type="search" autocomplete="off">
        <div class="bp-items"></div>
      </aside>
    </div>
  </div>`;
  const panel = get('#material-list'), search = get('input[type=search]');
  const area = get('.bp-view'), range = get('#bp-height');
  const pic = get('.bp-model'), pending = get('.bp-pending'), retry = get('.retry');
  function list() {
    const s = search.value.toLowerCase().trim();
    get('.bp-items').innerHTML = materials.filter(([zh,en]) => (zh + ' ' + en.toLowerCase()).includes(s))
      .map(([zh,en,count]) => `<div><span>${t(zh,en)}</span><b>${fmt(count)}</b></div>`).join('')
      || `<span>${t('没有匹配的材料','No matching materials')}</span>`;
  }
  function toggle(visible) {
    panel.hidden = !visible;
    get('.bp-open').setAttribute('aria-expanded', String(visible));
    if (visible) list();
  }
  search.oninput = list;
  get('.bp-open').onclick = () => toggle(panel.hidden);
  get('#material-list button').onclick = () => toggle(false);
  get('.bp-render').onclick = () => options.navigate('studio');
  const info = () => {
    const n = fmt(blocks[layer-1]);
    get('.bp-summary').textContent = `${n} ${t('个方块','blocks')}`;
    get('output').textContent = layer + ' / ' + full;
    range.value = layer;
    range.ariaValueText = get('output').textContent;
    area.ariaLabel = t('左右拖动或按方向键旋转蓝图','Drag or use arrow keys to rotate the schematic');
    get('[data-camera=bigger]').disabled = scale >= 1.74;
    get('[data-camera=smaller]').disabled = scale <= .76;
    pic.style.transform = 'scale(' + scale + ')';
  };
  function translate() {
    get('.bp-open').textContent = t('材料清单','Materials');
    get('.bp-base label').textContent = t('层高','Layer');
    get('.bp-render span').textContent = t('渲染与导出','Render & export');
    get('#material-list strong').textContent = t('材料 · 115 种','Materials · 115 types');
    label(get('#material-list button'), t('关闭材料清单','Close materials list'));
    label(search,search.placeholder = t('搜索材料','Search materials'));
    const names = {
      reset:t('重置视角','Reset view'), left:t('向左旋转 90°','Rotate left 90°'),
      right:t('向右旋转 90°','Rotate right 90°'), bigger:t('放大','Zoom in'), smaller:t('缩小','Zoom out')
    };
    for (const b of root.querySelectorAll('[data-camera]')) label(b,names[b.dataset.camera]);
    retry.textContent = t('重新加载蓝图','Retry schematic');
    pic.alt = t('机械动力蓝图预览','Create schematic preview');
    if (!panel.hidden) list();
    info();
  }
  // Each angle and each cut is a separate, native launcher render. Skip intermediate
  // requests during fast drags and leave the last decoded frame in place until ready.
  let loading = false, wanted;
  async function load() {
    if (loading) return;
    const url = wanted, token = ticket;
    if (pic.getAttribute('src') === url) { pending.hidden = true; return; }
    loading = true;
    const image = new Image();
    image.src = url;
    const wait = setTimeout(() => pending.hidden = false, 180);
    try {
      await image.decode();
      if (url === wanted || !pic.hasAttribute('src') || gesture) pic.src = url;
    } catch {
      if (wanted === url) retry.hidden = false;
    } finally {
      loading = false;
      clearTimeout(wait);
      pending.hidden = true;
      if (token !== ticket && url !== wanted) load();
    }
  }
  function draw(delay = 0) {
    info();
    ticket++;
    retry.hidden = true;
    const file = layer === full ? 'view-' + String(angle).padStart(2,'0') : 'layer-' + String(layer).padStart(2,'0');
    wanted = 'assets/town/' + file + '.webp';
    clearTimeout(timer);
    if (!delay) load();
    else timer = setTimeout(load,delay);
  }
  function turn(value) {
    layer = full;
    angle = (value % 16 + 16) % 16;
    draw();
  }
  function zoom(value) {
    scale = clamp(scale + value, .75, 1.75);
    info();
  }
  retry.onclick = () => draw();
  range.oninput = () => {
    layer = Number(range.value);
    angle = 0;
    draw(24);
  };
  get('.bp-icons').onclick = e => {
    const key = e.target.closest('button')?.dataset.camera;
    if (key === 'reset') { scale = 1; turn(0); }
    if (key === 'left') turn(angle - 4);
    if (key === 'right') turn(angle + 4);
    if (key === 'bigger') zoom(.25);
    if (key === 'smaller') zoom(-.25);
  };
  area.onpointerdown = e => {
    if (e.target.closest('button') || !e.isPrimary || e.button !== 0) return;
    gesture = { x:e.clientX, angle, id:e.pointerId, step:0 };
    area.setPointerCapture(e.pointerId);
  };
  area.onpointermove = e => {
    if (!gesture || gesture.id !== e.pointerId) return;
    const step = Math.round((e.clientX - gesture.x) / clamp(area.clientWidth / 17,21,44));
    if (step !== gesture.step) {
      gesture.step = step;
      turn(gesture.angle + step);
    }
  };
  area.onlostpointercapture = () => { gesture = undefined; };
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) {
      toggle(false);
      e.stopPropagation();
      get('.bp-open').focus();
    }
    if (e.target !== area) return;
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault();
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') turn(angle + (e.key === 'ArrowRight' ? 1 : -1));
      else zoom(e.key === 'ArrowUp' ? .25 : -.25);
    }
  });
  translate();
  draw();
  return { update(next) { lang = next.lang; translate(); } };
}

export function mountStudio(root, options) {
  let { lang } = options;
  const t = (zh,en) => lang === 'en' ? en : zh;
  const get = selector => root.querySelector(selector);
  const playIcon = glyph('M7 4v16l13-8Z'), pauseIcon = glyph('M8 5v14M16 5v14');
  root.innerHTML = `<section class="rt">
    <div class="rt-stage">
      <div class="rt-player">
        <div class="rt-film">
          <span class="rt-engine">OpenRR</span>
          <button id="compare-exports" class="bp-btn"></button>
          <video id="movie" preload="none" muted playsinline loop poster="assets/night/poster.avif" width="1280" height="720"></video>
          <button class="rt-center">${playIcon}<span></span></button>
        </div>
        <div class="rt-transport">
          <button class="rt-play">${playIcon}</button>
          <label for="aim"></label><input id="aim" type="range" min="0" max="120" step="1" value="67">
          <button id="speed">2×</button>
        </div>
      </div>

    </div>
  </section>`;
  const video = get('video'), center = get('.rt-center'), playButton = get('.rt-play');
  const aim = get('#aim'), speed = get('#speed');
  let rate = 2, request, sequence = 0, error = false, frame;
  const playing = () => !video.paused;
  function draw() {
    const running = playing();
    playButton.innerHTML = running ? pauseIcon : playIcon;
    label(playButton,running ? t('暂停','Pause') : t('播放','Play'));
    center.querySelector('span').textContent = error ? t('重新播放','Try again') :
      request && !video.src ? t('加载中…','Loading…') : t('播放光追实录','Play recording');
    center.hidden = !!video.src && !error;
    speed.textContent = rate + '×';
    label(speed,rate === 2 ? t('切换到原速','Play at normal speed') : t('切换到两倍速','Play at double speed'));
  }
  function translate() {
    video.ariaLabel = t('光追实录，聚光灯扫过建筑','Recorded ray tracing preview of a moving spotlight');
    get('.rt-transport label').textContent = t('聚光灯照向','Spotlight aim');
    get('#compare-exports').textContent = t('对比 1080p 和 8K','1080p vs 8K');
    draw();
  }
  // The two halves use the same frames in reverse. The slider tracks the actual
  // spotlight position instead of the full 8-second media timeline.
  function track() {
    const now = video.currentTime;
    if (!playing()) return;
    aim.value = Math.round(Math.min(now,8-now) * 30);
    frame = requestAnimationFrame(track);
  }
  function load() {
    if (!request) {
      request = fetch('assets/night/sweep.mp4').then(response => {
        if (!response.ok) throw Error('video unavailable');
        return response.blob();
      }).then(blob => new Promise((resolve,reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = reject;
        video.src = URL.createObjectURL(blob);
        video.defaultPlaybackRate = video.playbackRate = rate;
      })).catch(() => {
        error = true;
        request = undefined;
        if (video.src) URL.revokeObjectURL(video.src);
        video.removeAttribute('src');
        draw();
      });
      draw();
    }
    return request;
  }
  async function play() {
    const token = ++sequence;
    error = false;
    await load();
    if (error || token !== sequence || root.hidden) return;
    try { await video.play(); }
    catch { if (token === sequence) { error = true; draw(); } }
  }
  function pause() {
    sequence++;
    video.pause();
    cancelAnimationFrame(frame);
  }
  video.onplay = () => { draw(); cancelAnimationFrame(frame); track(); };
  video.onpause = () => { cancelAnimationFrame(frame); draw(); };
  playButton.onclick = video.onclick = () => playing() ? pause() : play();
  center.onclick = play;
  aim.oninput = async () => {
    pause();
    const token = sequence;
    error = false;
    await load();
    if (!error && token === sequence) video.currentTime = Number(aim.value) / 30;
  };
  speed.onclick = () => {
    rate = rate === 2 ? 1 : 2;
    video.defaultPlaybackRate = video.playbackRate = rate;
    draw();
  };

  get('#compare-exports').onclick = () => options.showDetail();
  new IntersectionObserver(([entry]) => { if (!entry.isIntersecting && playing()) pause(); }).observe(video);
  document.addEventListener('visibilitychange',() => { if (document.hidden) pause(); });
  translate();
  return { update(next) { lang = next.lang; translate(); }, playing, play, pause };
}
