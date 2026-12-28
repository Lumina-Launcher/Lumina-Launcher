import { mountBlueprints, mountStudio } from './workshop.js';

const html = document.documentElement;
const id = key => document.getElementById(key);
const all = selector => Array.from(document.querySelectorAll(selector));
const language = id('language');
const labels = all('[data-label]').map(el => [el, el.ariaLabel]);
const translations = all('[data-en]').map(el => [el, el.textContent]);
const description = document.querySelector('meta[name=description]');
const chineseDescription = description.content;

const dialog = id('comparison');
const t = (zh, en) => html.lang === 'en' ? en : zh;
const prefs = () => ({ lang:html.lang, theme:html.dataset.theme });
let tool = 'blueprints', blueprint, studio, terrain, importing, blend;
const currentHash = () => location.hash.substring(1);
function storePreference(key, value) {
  try { localStorage.setItem('lumina-' + key, value); } catch {}
  const url = new URL(location.href);
  url.searchParams.set(key, value);
  history.replaceState(null, '', url);
}

function updateLinks() {
  const { lang, theme } = prefs();
  for (const el of all('[data-api]')) el.search = new URLSearchParams({lang,theme});
  id('bench').hash = t('早期版本测试', 'earlier-launcher-tests');
  id('rights').hash = t('简体中文', 'english');
  document.querySelector('meta[name=theme-color]').content =
    {light:'#faf8f5', dark:'#0e0d0b', oled:'#000000'}[theme];
  for (const button of all('[data-mode]')) button.setAttribute('aria-pressed', button.dataset.mode === theme);
}

function setTheme(value) {
  if (value === html.dataset.theme || !['light','dark','oled'].includes(value)) return;
  clearTimeout(blend);
  html.classList.add('blending');
  html.dataset.theme = value;
  storePreference('theme', value);
  updateLinks();
  terrain?.update(prefs());
  blend = setTimeout(() => html.classList.remove('blending'), 1160);
}

function setLang(value) {
  html.lang = value === 'en' ? 'en' : 'zh-CN';
  storePreference('lang', html.lang);
  translate();
}
function translate() {
  document.title = t('Lumina · Minecraft Java 版启动器', 'Lumina · Minecraft: Java Edition Launcher');
  description.content = t(chineseDescription, 'A lightweight Minecraft: Java Edition launcher for Windows. Manage mods and modpacks, install extensions and build plugins with the public API.');
  for (const [el, zh] of translations) el.textContent = t(zh, el.dataset.en);
  for (const [el, zh] of labels) {
    el.ariaLabel = t(zh, el.dataset.label);
    if (el.matches('button')) el.title = el.ariaLabel;
  }
  language.lang = t('en','zh-CN');
  language.textContent = t('EN','中文');
  language.title = language.ariaLabel = t('English','简体中文');
  updateLinks();
  blueprint?.update(prefs());
  terrain?.update(prefs());
  studio?.update(prefs());
}
let resume = false;
function showDetail(scroll = false) {
  if (dialog.open) return;
  if (tool !== 'studio' || !studio) extView('studio');
  if (scroll) jump();
  if (currentHash() !== 'detail') history.replaceState(null,'','#detail');
  resume = studio.playing();
  studio.pause();
  const url = t('assets/night/detail.webp','assets/night/detail-en.webp');
  id('plate').src = url;
  id('plate').alt = t('同一画面的细节，右上为 1080p 放大四倍，右下为 8K 原图局部。','Same area at 1080p, enlarged four times, and native 8K detail.');
  id('full').href = id('full-link').href = url;
  dialog.showModal();
  id('full').scrollLeft = 0;
}
id('close').onclick = () => dialog.close();
dialog.addEventListener('click',event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close',() => {
  if (['detail','compare'].includes(currentHash())) history.replaceState(null,'','#studio');
  if (resume && tool === 'studio') studio.play();
  resume = false;
});

const workshop = id('workshop');
const choices = document.querySelector('.ext-control');
const tabs = all('[data-route]');
const views = tabs.map(tab => tab.dataset.route);

function indicator() {
  const active = tabs[views.indexOf(tool)];
  for (const [key, value] of Object.entries({
    x:active.offsetLeft, y:active.offsetTop, width:active.offsetWidth, height:active.offsetHeight
  })) choices.style.setProperty('--selector-' + key, value + 'px');
  const note = active.querySelector('span>span').textContent;
  document.querySelector('.mobile-notes').textContent =
    (tool === 'terrain' ? t('开发中。','In development. ') : '') + note;
}
function extView(next) {
  tool = next;
  workshop.dataset.view = next;
  for (const view of views) id('panel-' + view).hidden = view !== next;
  for (const btn of tabs) btn.setAttribute('aria-pressed',btn.dataset.route === next);
  indicator();
  if (next !== 'studio') studio?.pause();
  if (next === 'blueprints') {
    blueprint ??= mountBlueprints(id('panel-blueprints'), { ...prefs(), navigate });
  } else if (next === 'studio') {
    studio ??= mountStudio(id('panel-studio'), { ...prefs(), showDetail });
  } else if (!terrain && !importing) {
    const target = id('panel-terrain');
    target.textContent = t('正在加载地形…','Loading terrain…');
    importing = import('./terrain/index.js?v=live').then(module => {
      target.replaceChildren();
      terrain = module.mount(target,prefs());
    }).catch(() => {
      importing = undefined;
      const retry = document.createElement('button');
      retry.className = 'retry';
      retry.textContent = t('重新加载地形','Retry terrain preview');
      retry.onclick = () => extView('terrain');
      target.replaceChildren(retry);
    });
  }
}

function jump() {
  id('extensions').scrollIntoView({block:'start',behavior:'instant'});
}
function navigate(view) {
  if (!views.includes(view)) return;
  extView(view);
  history.replaceState(null,'','#' + view);
}
function route() {
  const key = currentHash();
  if (key === 'detail' || key === 'compare') return showDetail(true);
  if (dialog.open) dialog.close();
  if (views.includes(key) || ['screenshots','extension-install','render'].includes(key)) {
    extView(views.includes(key) ? key : key === 'render' ? 'studio' : 'blueprints');
    jump();
  }
}
for (const tab of tabs) tab.onclick = () => navigate(tab.dataset.route);
const resize = new ResizeObserver(indicator);
resize.observe(choices);
for (const tab of tabs) resize.observe(tab);
language.onclick = () => {
  setLang(t('en','zh-CN'));
  indicator();
};
for (const button of all('[data-mode]')) button.onclick = () => setTheme(button.dataset.mode);
window.addEventListener('hashchange',route);
const mast = id('mast');
function shadow() { mast.classList.toggle('scrolled', scrollY > 5); }
window.addEventListener('scroll', shadow, {passive:true});
shadow();
translate();
indicator();
route();
if (tool === 'blueprints' && !blueprint) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (tool === 'blueprints' && !blueprint) extView('blueprints');
  }, { rootMargin:'300px' });
  observer.observe(workshop);
}
