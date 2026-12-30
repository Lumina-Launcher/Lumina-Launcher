// Pure data checks shared by editors, the browser preview and the CLI. No script evaluation.
import { validateMotion } from './motion.mjs';
import { CONTRACT, PERMISSIONS, ROUTES, PARTS, PART_STATES, PALETTE_KEYS, ROLES, COMMANDS, GESTURES, ASSETS, validAssetKey } from './contract.mjs';
export { PERMISSIONS, ROUTES, PARTS, PART_STATES, PALETTE_KEYS, validAssetKey };
export const MAX_MAIN = ASSETS.mainBytes;
export const MAX_STYLES = ASSETS.stylesBytes;
export const MAX_PACKAGE = ASSETS.packageBytes;
export const MAX_WALLPAPER = ASSETS.wallpaperBytes;
export const MAX_WALLPAPER_CHARS = 4 * Math.ceil(MAX_WALLPAPER / 3);
export const MAX_WALLPAPER_PIXELS = ASSETS.wallpaperPixels;
export const MAX_ASSETS = ASSETS.count;
export const MAX_ASSET_CHARS = ASSETS.characters;
export const MAX_PACKED = MAX_PACKAGE + MAX_WALLPAPER_CHARS + MAX_ASSET_CHARS;
export const MAX_ASSET_PIXELS = ASSETS.pixels;
export const APPEARANCE_PAGES = Object.freeze([...ROUTES, 'detail', 'tasks', 'community', 'create', 'import']);
const materials = { blur: 32, refraction: 2, range: 64, highlight: 1, shadow: 1, protection: 1, radius: 64 };

const locales = ['en', 'zh-CN', 'zh-TW'];
const fields = [
  'api', 'id', 'version', 'author', 'name', 'description', 'support', 'license',
  'permissions', 'origins', 'servers', 'appearance', 'refreshMs', 'contributes'
];
const forbiddenTlds = ['local', 'localhost', 'invalid', 'internal', 'arpa', 'home', 'onion', 'lan', 'corp', 'test'];
const bytes = text => new TextEncoder().encode(text).length;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function translate(lang, en, cn, tw) {
  return lang === 'zh-CN' ? cn : lang === 'zh-TW' ? tw : en;
}

// The website and offline CLI return the same localized, executable examples.
export function localizeMethod(row, lang, library = null) {
  const pick = ([cn, tw, en]) => translate(lang, en, cn, tw);
  const { name, signature, returns, gesture, permission, example } = row;
  const item = { name, signature, returns, gesture, permission, description: pick(row.description), example, library };
  if (row.additionalPermissions) item.additionalPermissions = row.additionalPermissions;
  if (row.permissionsByTarget) item.permissionsByTarget = row.permissionsByTarget;
  if (row.params) {
    item.params = row.params.map(param => ({ ...param, description: pick(param.description) }));
    item.result = pick(row.result);
    item.errors = row.errors;
    item.related = row.related;
  }
  return item;
}

export function methodKeywords(row, section, library = null) {
  return [row.name, row.signature, row.returns, row.permission, ...(row.additionalPermissions ?? []),
    ...Object.entries(row.permissionsByTarget ?? {}).flat(2), row.example, section,
    library && 'kit.' + library, ...row.description, ...(row.result ?? []),
    ...(row.errors ?? []), ...(row.params ?? []).flatMap(p => [p.name, p.type, ...p.description])
  ].join('\n').toLowerCase();
}

// atob accepts whitespace, missing padding and nonzero pad bits. Require an exact
// round trip using browser APIs so the offline preview and Node agree.
function decodeBase64(value) {
  try {
    const binary = atob(value);
    return btoa(binary) === value ? binary : null;
  } catch {
    return null;
  }
}

function domain(host) {
  const labels = host.split('.');
  const tld = labels.at(-1);
  return host.length <= 253 && labels.length > 1 &&
    labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) &&
    (/^[a-z]{2,}$/.test(tld) || tld.startsWith('xn--')) && !forbiddenTlds.includes(tld);
}

// This checks literal addresses. The launcher must still check DNS results when connecting.
function publicIp(host) {
  if (host.startsWith('[')) {
    const [a, b] = host.slice(1, -1).split(':').map(x => parseInt(x || '0', 16));
    return a >= 0x2000 && a <= 0x3fff && a !== 0x2002 &&
      !(a === 0x2001 && (b < 0x200 || b === 0xdb8)) && !(a === 0x3fff && b < 0x1000);
  }
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(host)) return false;
  const [a, b, c] = host.split('.').map(Number);
  return a > 0 && a < 224 && a !== 10 && a !== 127 &&
    !(a === 100 && b >= 64 && b < 128) && !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b < 32) &&
    !(a === 192 && (b === 168 || (b === 0 && [0, 2].includes(c)) || (b === 88 && c === 99))) &&
    !(a === 198 && ([18, 19].includes(b) || (b === 51 && c === 100))) &&
    !(a === 203 && b === 0 && c === 113);
}

function endpoint(value, origin) {
  if (typeof value !== 'string' || value.length > 267) return false;
  const match = (origin ? /^https:\/\/([a-z0-9.-]+)(?::([1-9]\d{0,4}))?$/
    : /^([a-z0-9.-]+|\[[a-f0-9:]+\])(?::([1-9]\d{0,4}))?$/).exec(value);
  if (!match) return false;
  const [, host, port] = match;
  if (Number(port) > 65535 || (origin && port === '443')) return false;
  if (origin && /(?:^|\.)curseforge\.com$/.test(host)) return false;
  try {
    // Require the canonical spelling, including lowercase IDNA and compressed IPv6.
    return new URL('https://' + host).hostname === host && (domain(host) || (!origin && publicIp(host)));
  } catch {
    return false;
  }
}

function check(ok, path, message) {
  if (!ok) throw new Error(path + ' · ' + message);
}

function pngDimensions(encoded, path, maxWidth, maxHeight, lang, maxBytes) {
  const t = (...args) => translate(lang, ...args);
  const binary = decodeBase64(encoded);
  check(binary !== null, path, t('Expected canonical Base64', '请使用规范的 Base64 编码', '請使用標準 Base64 編碼'));
  if (maxBytes) check(binary.length <= maxBytes, path, 'PNG ≤4 MiB');
  // Inspect the complete IHDR header. The launcher decodes the full PNG.
  check(binary.length >= 33 && binary.startsWith('\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR'), path,
    t('Invalid PNG header', 'PNG 文件头无效', 'PNG 檔頭無效'));
  const dimensions = new DataView(Uint8Array.from(binary.slice(16, 24), c => c.charCodeAt(0)).buffer);
  const width = dimensions.getUint32(0), height = dimensions.getUint32(4);
  check(width >= 1 && width <= maxWidth, path + '.width', '1–' + maxWidth);
  check(height >= 1 && height <= maxHeight, path + '.height', '1–' + maxHeight);
  return { width, height };
}

export function validateWallpaper(wallpaper, lang = 'en') {
  const t = (...args) => translate(lang, ...args);
  check(typeof wallpaper === 'string' && wallpaper.length <= MAX_WALLPAPER_CHARS, 'wallpaper.png', 'PNG · Base64 ≤4 MiB');
  const { width, height } = pngDimensions(wallpaper, 'wallpaper.png', 4096, 4096, lang, MAX_WALLPAPER);
  check(width * height <= MAX_WALLPAPER_PIXELS,
    'wallpaper.png', t('Total pixels', '像素总数', '像素總數') + ' ≤' + MAX_WALLPAPER_PIXELS);
}

export function validateManifest(manifest, packed = false, lang = 'en') {
  const t = (...args) => translate(lang, ...args);
  function keys(value, path, allowed) {
    check(object(value), path, t('Expected an object', '需要对象', '需要物件'));
    for (const key of Object.keys(value)) {
      check(allowed.includes(key), path + '.' + key.slice(0, 64), t('Unknown field', '未知字段', '未知欄位'));
    }
  }
  function text(value, path, max) {
    check(typeof value === 'string' && value.length <= max * 2 && value.length > 0 &&
      [...value].length <= max && value.trim() === value && !/[\p{Cc}\p{Bidi_Control}\p{Cs}\u2028\u2029]/u.test(value),
    path, t('Use plain text with no surrounding spaces', '请填纯文本，首尾不要留空格', '請填純文字，首尾不要留空格') +
      ' (1–' + max + ')');
  }
  function label(value, path, max) {
    if (!object(value)) return text(value, path, max);
    keys(value, path, locales);
    for (const locale of locales) text(value[locale], path + '.' + locale, max);
  }
  function list(value, path, max, valid, hint) {
    check(Array.isArray(value) && value.length <= max && new Set(value).size === value.length,
      path, t('Use a list without duplicates', '请用无重复项的数组', '請用無重複項的陣列') + ' (0–' + max + ')');
    for (let i = 0; i < value.length; i++) check(valid(value[i]), path + '[' + i + ']', hint);
  }
  function integer(value, path, min, max) {
    check(Number.isInteger(value) && value >= min && value <= max,
      path, t('Integer', '整数', '整數') + ' ' + min + '–' + max);
  }

  function range(value, path, min, max) {
    check(Number.isFinite(value) && value >= min && value <= max, path, min + '–' + max);
  }
  function settings(value, path, allowed) {
    keys(value, path, allowed);
    check(Object.keys(value).length, path, t('Empty settings', '至少设置一项', '請至少設定一項'));
  }
  function color(value, path) {
    check(typeof value === 'string' && /^#[\da-fA-F]{6}(?:[\da-fA-F]{2})?$/.test(value), path, '#RRGGBB | #RRGGBBAA');
  }
  function material(value, path) {
    settings(value, path, [...Object.keys(materials), 'kind', 'tint', 'follow']);
    for (const [key, max] of Object.entries(materials)) if (key in value) range(value[key], path + '.' + key, 0, max);
    if ('kind' in value) check(['liquid', 'frosted', 'clear', 'solid'].includes(value.kind), path + '.kind', 'liquid | frosted | clear | solid');
    if ('tint' in value) color(value.tint, path + '.tint');
    if ('follow' in value) check(typeof value.follow === 'boolean', path + '.follow', 'true | false');
  }
  function pageStyle(style, path) {
    if ('material' in style) material(style.material, path + '.material');
    if ('parts' in style) {
      settings(style.parts, path + '.parts', PARTS);
      for (const [part, states] of Object.entries(style.parts)) {
        const partPath = path + '.parts.' + part;
        settings(states, partPath, PART_STATES);
        for (const [state, value] of Object.entries(states)) material(value, partPath + '.' + state);
      }
    }
    if ('palette' in style) {
      settings(style.palette, path + '.palette', ['light', 'dark', 'oled']);
      for (const [mode, tokens] of Object.entries(style.palette)) {
        const modePath = path + '.palette.' + mode;
        settings(tokens, modePath, PALETTE_KEYS);
        for (const [key, value] of Object.entries(tokens)) color(value, modePath + '.' + key);
      }
    }
  }
  keys(manifest, 'lumina.json', packed ? [...fields, 'main', 'styles', 'assets', 'wallpaper'] : fields);
  const { api, id, version, name, author, permissions, origins = [], servers = [], appearance, contributes } = manifest;
  check(api === CONTRACT.api, 'api', t('Expected 1', '请填 1', '請填 1'));
  check(typeof id === 'string' && id.length >= 3 && id.length <= 64 &&
    /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)+$/.test(id) &&
    !/^(?:lumina[.-]|org\.lumina\.|(?:con|prn|aux|nul|com[1-9]|lpt[1-9])\.)/.test(id),
    'id', t('Use your own lowercase ID', '请使用自己的小写标识', '請使用自己的小寫識別碼') + ' (e.g. studio.garden)');
  check(typeof version === 'string' && /^(?:0|[1-9]\d{0,3})(?:\.(?:0|[1-9]\d{0,3})){2}$/.test(version),
    'version', t('Use three numbers without leading zeros', '请用三段数字，不加前导零', '請用三段數字，不加前導零') + ' (0.1.0)');
  text(author, 'author', 60);
  label(name, 'name', 32);
  if ('description' in manifest) label(manifest.description, 'description', 240);
  if ('support' in manifest) text(manifest.support, 'support', 160);
  if ('license' in manifest) text(manifest.license, 'license', 80);
  if ('refreshMs' in manifest) integer(manifest.refreshMs, 'refreshMs', 3000, 3600000);

  list(permissions, 'permissions', PERMISSIONS.length, p => PERMISSIONS.includes(p),
    t('Unknown permission', '未知权限', '未知權限') + ' · ' + PERMISSIONS.join(', '));
  list(origins, 'origins', 8, v => endpoint(v, true),
    t('Specify an HTTPS origin without a trailing slash', '请填 HTTPS 来源，末尾不加斜杠', '請填 HTTPS 來源，末尾不加斜線') +
    ' (https://api.example.com)');
  list(servers, 'servers', 16, v => endpoint(v, false),
    t('Specify a public server address', '请填公网服务器地址', '請填公網伺服器位址') + ' (play.example.com:25565)');
  const together = t('Declare these together', '两项应同时声明', '兩項應同時宣告');
  for (const [name, required] of [
    ['instances.details', 'instances.read'], ['instances.openFolder', 'instances.read'],
    ['mods.toggle', 'content.read'], ['game.install', 'versions.read'], ['content.install', 'catalog.read'],
    ['game.control', 'instances.read'], ['instances.reorder', 'instances.read'],
    ['mods.manage', 'instances.read'], ['mods.manage', 'content.read'],
    ['accounts.select', 'accounts.show'], ['instances.write', 'instances.read'], ['instances.write', 'instances.details'],
    ['mods.identify', 'instances.read'], ['mods.identify', 'content.read'], ['mods.identify', 'catalog.read'],
    ['java.manage', 'settings.read'], ['packs.export', 'instances.read']
  ]) {
    if (permissions.includes(name)) check(permissions.includes(required), 'permissions.' + name,
      t('Requires ' + required, '需要 ' + required + ' 权限', '需要 ' + required + ' 權限'));
  }
  check(permissions.includes('network') === (origins.length > 0), 'permissions.network ↔ origins', together);
  check((permissions.includes('servers.status') || permissions.includes('game.join')) === (servers.length > 0),
    'permissions.servers.status / game.join ↔ servers', together);
  check(permissions.includes('appearance') === ('appearance' in manifest), 'permissions.appearance ↔ appearance', together);
  check(!permissions.includes('ui.scene') || !permissions.includes('ui.webview2'), 'permissions',
    t('Choose either ui.scene or ui.webview2', 'ui.scene 和 ui.webview2 不能同时使用', 'ui.scene 和 ui.webview2 不能同時使用'));
  // A source manifest lives next to main.js. Only a complete package can
  // distinguish a script-free project from one with a separate entry point.
  const scripted = Object.hasOwn(manifest, 'main');
  if ('contributes' in manifest) {
    settings(contributes, 'contributes', ['pages', 'bindings', 'window', 'entries', 'layout', 'tab']);
    if ('tab' in contributes) {
      check(typeof contributes.tab === 'boolean', 'contributes.tab', 'true | false');
      check(!packed || scripted, 'contributes.tab', t('Requires main.js', '需要 main.js', '需要 main.js'));
    }
    const entryIds = new Set();
    if ('entries' in contributes) {
      const entries = contributes.entries;
      check(!packed || scripted, 'contributes.entries', t('Requires main.js', '需要 main.js', '需要 main.js'));
      check(Array.isArray(entries) && entries.length >= 1 && entries.length <= 8, 'contributes.entries',
        t('Declare 1–8 entries', '请声明 1–8 个入口', '請宣告 1–8 個入口'));
      for (const [index, entry] of entries.entries()) {
        const path = 'contributes.entries[' + index + ']';
        keys(entry, path, ['id', 'title']);
        check(typeof entry.id === 'string' && /^[a-z][a-z0-9_-]{0,31}$/.test(entry.id), path + '.id', '[a-z][a-z0-9_-]{0,31}');
        check(!entryIds.has(entry.id), path + '.id', t('Duplicate entry ID', '入口 ID 重复', '入口 ID 重複'));
        entryIds.add(entry.id);
        label(entry.title, path + '.title', 36);
      }
    }
    if ('layout' in contributes) {
      const { hide, rows, pages } = CONTRACT.layout;
      const value = contributes.layout;
      const path = 'contributes.layout';
      const nonempty = t('Choose at least one item', '请至少选择一项', '請至少選擇一項');
      settings(value, path, ['hide', 'rows']);
      if ('hide' in value) {
        list(value.hide, path + '.hide', hide.length, key => hide.includes(key), hide.join(' | '));
        check(value.hide.length, path + '.hide', nonempty);
      }
      if ('rows' in value) {
        settings(value.rows, path + '.rows', Object.keys(rows));
        for (const [group, items] of Object.entries(value.rows)) {
          const field = path + '.rows.' + group;
          list(items, field, 12, key => typeof key === 'string' && (key === '*' || rows[group].includes(key) ||
            key.startsWith('page:') && pages.includes(key.slice(5)) ||
            key.startsWith('entry:') && entryIds.has(key.slice(6))),
          [...rows[group], '*', 'page:<id>', 'entry:<id>'].join(' | '));
          check(items.length, field, nonempty);
        }
      }
    }
    if ('window' in contributes) {
      check(contributes.window === 'custom', 'contributes.window', 'custom');
      check(permissions.includes('ui.scene'), 'contributes.window',
        t('Requires ui.scene', '需要 ui.scene 权限', '需要 ui.scene 權限'));
    }
    if ('pages' in contributes) {
      list(contributes.pages, 'contributes.pages', ROUTES.length, page => ROUTES.includes(page), ROUTES.join(' | '));
      check(contributes.pages.length > 0, 'contributes.pages',
        t('Choose at least one page', '请至少选择一个页面', '請至少選擇一個頁面'));
      check(permissions.includes('ui.scene'), 'contributes.pages',
        t('Requires ui.scene', '需要 ui.scene 权限', '需要 ui.scene 權限'));
      if (contributes.pages.includes('contentDetail')) check(permissions.includes('catalog.read'), 'contributes.pages.contentDetail',
        t('Requires catalog.read', '需要 catalog.read 权限', '需要 catalog.read 權限'));
      for (const page of ['localMod', 'modVersions']) if (contributes.pages.includes(page)) {
        check(permissions.includes('instances.read') && permissions.includes('content.read'), 'contributes.pages.' + page,
          t('Requires instances.read and content.read', '需要 instances.read 和 content.read 权限', '需要 instances.read 和 content.read 權限'));
      }
    }
    if ('bindings' in contributes) {
      settings(contributes.bindings, 'contributes.bindings', ROLES);
      const actions = [...ROUTES.filter(route => !['contentDetail', 'localMod', 'modVersions'].includes(route)), ...COMMANDS, 'self'];
      for (const [role, binding] of Object.entries(contributes.bindings)) {
        const path = 'contributes.bindings.' + role;
        settings(binding, path, GESTURES[role]);
        for (const [gesture, command] of Object.entries(binding)) {
          if (typeof command === 'string' && command.startsWith('entry:')) {
            check(entryIds.has(command.slice(6)), path + '.' + gesture,
              t('Use entry:<id> from this package’s contributes.entries', '请用本包 contributes.entries 中的 entry:<id>', '請用此套件 contributes.entries 中的 entry:<id>'));
          } else check(actions.includes(command), path + '.' + gesture, actions.join(' | ') + ' | entry:<id>');
          check(command !== 'self' || !packed || scripted, path + '.' + gesture,
            t('self requires main.js', 'self 需要 main.js', 'self 需要 main.js'));
        }
      }
    }
  }
  if ('appearance' in manifest) {
    settings(appearance, 'appearance', ['accentLight', 'accentDark', 'radius', 'motionScale', 'railSide', 'homeAlign',
      'background', 'material', 'parts', 'palette', 'pages', 'motion', 'instanceRail']);
    if ('background' in appearance) {
      const bg = appearance.background;
      keys(bg, 'appearance.background', ['source', 'fit', 'alignX', 'alignY', 'zoom']);
      check(['package', 'user'].includes(bg.source), 'appearance.background.source', 'package | user');
      if ('fit' in bg) check(['cover', 'contain', 'fill'].includes(bg.fit), 'appearance.background.fit', 'cover | contain | fill');
      for (const key of ['alignX', 'alignY']) if (key in bg) range(bg[key], 'appearance.background.' + key, 0, 1);
      if ('zoom' in bg) range(bg.zoom, 'appearance.background.zoom', 1, 3);
    }
    pageStyle(appearance, 'appearance');
    if ('pages' in appearance) {
      settings(appearance.pages, 'appearance.pages', APPEARANCE_PAGES);
      for (const [page, style] of Object.entries(appearance.pages)) {
        const path = 'appearance.pages.' + page;
        settings(style, path, ['material', 'parts', 'palette']);
        pageStyle(style, path);
      }
    }
    if ('motion' in appearance) {
      check('background' in appearance, 'appearance.motion ↔ appearance.background', together);
      if (!packed) validateMotion(appearance.motion, { lang });
    }
    if ('instanceRail' in appearance) {
      const options = { expand: ['click', 'hover'], collapse: ['outside', 'leave', 'pick'],
        wheel: ['compact', 'auto', 'off'], overlay: ['modal', 'floating'] };
      settings(appearance.instanceRail, 'appearance.instanceRail', Object.keys(options));
      for (const [key, value] of Object.entries(appearance.instanceRail)) {
        check(options[key].includes(value), 'appearance.instanceRail.' + key, options[key].join(' | '));
      }
    }
    if ('accentLight' in appearance || 'accentDark' in appearance) {
      for (const key of ['accentLight', 'accentDark']) {
        check(typeof appearance[key] === 'string' && /^#[\da-fA-F]{6}$/.test(appearance[key]), 'appearance.' + key, '#RRGGBB');
      }
    }
    if ('radius' in appearance) integer(appearance.radius, 'appearance.radius', 0, 20);
    const { motionScale, railSide, homeAlign } = appearance;
    if ('motionScale' in appearance) check(Number.isFinite(motionScale) && motionScale >= 0 && motionScale <= 2, 'appearance.motionScale', '0–2');
    if ('railSide' in appearance) check(['left', 'right'].includes(railSide), 'appearance.railSide', 'left | right');
    if ('homeAlign' in appearance) check(['left', 'center', 'right'].includes(homeAlign), 'appearance.homeAlign', 'left | center | right');
  }
  if (packed) {
    const { main, styles, assets, wallpaper } = manifest;
    if (scripted) {
      check(typeof main === 'string' && main.trim() && !/\p{Cs}/u.test(main) && bytes(main) <= MAX_MAIN,
        'main', t('Expected non-empty JavaScript', '需要非空 JavaScript 源码', '需要非空 JavaScript 原始碼') + ' (≤256 KiB)');
    } else {
      check(appearance || contributes?.bindings || contributes?.layout, 'main.js',
        t('A script-free package requires appearance, contributes.bindings or contributes.layout',
          '省略 main.js 时须提供 appearance、contributes.bindings 或 contributes.layout',
          '省略 main.js 時須提供 appearance、contributes.bindings 或 contributes.layout'));
      check(!contributes?.pages, 'contributes.pages', t('Requires main.js', '需要 main.js', '需要 main.js'));
      check(!contributes?.window, 'contributes.window', t('Requires main.js', '需要 main.js', '需要 main.js'));
      check(!('refreshMs' in manifest), 'refreshMs', t('Requires main.js', '需要 main.js', '需要 main.js'));
      check(permissions.every(p => p === 'appearance'), 'permissions',
        t('Only appearance is allowed without main.js', '没有 main.js 时只允许 appearance 权限', '沒有 main.js 時只允許 appearance 權限'));
    }
    check((appearance?.background?.source === 'package') === ('wallpaper' in manifest),
      'appearance.background.source = package ↔ wallpaper.png', together);
    if ('wallpaper' in manifest) validateWallpaper(wallpaper, lang);
    check(permissions.includes('ui.webview2') === ('styles' in manifest), 'permissions.ui.webview2 ↔ style.css', together);
    if ('styles' in manifest) {
      check(typeof styles === 'string' && styles.trim() && !/[\p{Cs}\u0000]/u.test(styles) && bytes(styles) <= MAX_STYLES,
        'style.css', t('Expected non-empty UTF-8 CSS', '需要非空 UTF-8 样式表', '需要非空 UTF-8 樣式表') + ' (≤96 KiB)');
    }

    const dimensions = Object.create(null);
    let chars = 0, pixels = 0;
    if ('assets' in manifest) {
      check(object(assets), 'assets', t('Expected an object', '需要对象', '需要物件'));
      const names = Object.keys(assets);
      integer(names.length, 'assets.length', 1, MAX_ASSETS);
      for (const name of names) {
        const path = 'assets.' + name.slice(0, 64);
        check(validAssetKey(name), path, t('Invalid PNG name', 'PNG 名称无效', 'PNG 名稱無效'));
        const encoded = assets[name];
        check(typeof encoded === 'string', path, 'PNG · Base64');
        chars += encoded.length;
        check(chars <= MAX_ASSET_CHARS, 'assets', 'Base64 ≤' + MAX_ASSET_CHARS);
        dimensions[name] = pngDimensions(encoded, path, ASSETS.width, ASSETS.height, lang);
        pixels += dimensions[name].width * dimensions[name].height;
        check(pixels <= MAX_ASSET_PIXELS, 'assets', t('Total pixels', '像素总数', '像素總數') + ' ≤' + MAX_ASSET_PIXELS);
      }
    }
    const used = appearance && 'motion' in appearance
      ? validateMotion(appearance.motion, { lang, assets: dimensions }).assets : [];
    if (!permissions.includes('ui.scene')) {
      for (const name of Object.keys(dimensions)) check(used.includes(name), 'assets.' + name,
        t('Requires ui.scene or an appearance.motion reference', '需要 ui.scene 权限或 appearance.motion 引用',
          '需要 ui.scene 權限或 appearance.motion 引用'));
    }
    // Only the canonical Base64 payloads are exempt. Count the JSON keys,
    // quotes, separators and all other script and metadata bytes.
    const metadata = { ...manifest };
    if (wallpaper) metadata.wallpaper = '';
    if (assets) metadata.assets = Object.fromEntries(Object.keys(dimensions).map(name => [name, '']));
    check(bytes(JSON.stringify(metadata)) <= MAX_PACKAGE, '*.lumina.json', '≤512 KiB');
  }
  return manifest;
}

export function validatePackage(pkg, lang = 'en') {
  return validateManifest(pkg, true, lang);
}
