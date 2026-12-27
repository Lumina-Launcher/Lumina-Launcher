// Pure data checks shared by editors, the browser preview and the CLI. No script evaluation.
export const MAX_MAIN = 256 * 1024;
export const MAX_STYLES = 96 * 1024;
export const MAX_PACKAGE = 512 * 1024;
export const MAX_ASSETS = 16;
export const MAX_ASSET_CHARS = 256 * 1024;
const MAX_ASSET_PIXELS = 2 * 1024 * 1024;
export const PERMISSIONS = Object.freeze([
  'storage', 'instances.read', 'content.read', 'blueprints.read', 'network',
  'servers.status', 'game.launch', 'game.join', 'clipboard.write', 'files.export', 'appearance',
  'ui.webview2', 'ui.scene', 'tasks.read', 'settings.read', 'instances.select', 'catalog.read', 'tasks.cancel', 'settings.write'
]);

const locales = ['en', 'zh-CN', 'zh-TW'];
const fields = [
  'api', 'id', 'version', 'author', 'name', 'description', 'support', 'license',
  'permissions', 'origins', 'servers', 'appearance', 'refreshMs'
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
  if (row.params) {
    item.params = row.params.map(param => ({ ...param, description: pick(param.description) }));
    item.result = pick(row.result);
    item.errors = row.errors;
    item.related = row.related;
  }
  return item;
}

export function methodKeywords(row, section, library = null) {
  return [row.name, row.signature, row.returns, row.permission, row.example, section,
    library && 'kit.' + library, ...row.description, ...(row.result ?? []),
    ...(row.errors ?? []), ...(row.params ?? []).flatMap(p => [p.name, p.type, ...p.description])
  ].join('\n').toLowerCase();
}

export function validAssetKey(key) {
  return typeof key === 'string' && /^[a-z][a-z0-9_-]{0,47}$/.test(key) &&
    !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9]|constructor|prototype)$/.test(key);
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

export function validateManifest(manifest, packed = false, lang = 'en') {
  const t = (...args) => translate(lang, ...args);
  function check(ok, path, message) {
    if (!ok) throw new Error(path + ' · ' + message);
  }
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

  keys(manifest, 'lumina.json', packed ? [...fields, 'main', 'styles', 'assets'] : fields);
  const { api, id, version, name, author, permissions, origins = [], servers = [], appearance } = manifest;
  check(api === 1, 'api', t('Expected 1', '请填 1', '請填 1'));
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
  check(permissions.includes('network') === (origins.length > 0), 'permissions.network ↔ origins', together);
  check((permissions.includes('servers.status') || permissions.includes('game.join')) === (servers.length > 0),
    'permissions.servers.status / game.join ↔ servers', together);
  check(permissions.includes('appearance') === ('appearance' in manifest), 'permissions.appearance ↔ appearance', together);
  if ('appearance' in manifest) {
    keys(appearance, 'appearance', ['accentLight', 'accentDark', 'radius', 'motionScale', 'railSide', 'homeAlign']);
    check(Object.keys(appearance).length, 'appearance', t('Empty settings', '至少设置一项', '請至少設定一項'));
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
    const { main, styles, assets } = manifest;
    check(permissions.includes('ui.webview2') === ('styles' in manifest), 'permissions.ui.webview2 ↔ style.css', together);
    if ('styles' in manifest) {
      check(typeof styles === 'string' && styles.trim() && !/[\p{Cs}\u0000]/u.test(styles) && bytes(styles) <= MAX_STYLES,
        'style.css', t('Expected non-empty UTF-8 CSS', '需要非空 UTF-8 样式表', '需要非空 UTF-8 樣式表') + ' (≤96 KiB)');
    }
    if ('assets' in manifest) {
      check(permissions.includes('ui.scene'), 'assets', t('Requires ui.scene', '需要 ui.scene 权限', '需要 ui.scene 權限'));
      check(object(assets), 'assets', t('Expected an object', '需要对象', '需要物件'));
      const names = Object.keys(assets);
      integer(names.length, 'assets.length', 1, MAX_ASSETS);
      let chars = 0, pixels = 0;
      for (const name of names) {
        const path = 'assets.' + name.slice(0, 64);
        check(validAssetKey(name), path, t('Invalid PNG name', 'PNG 名称无效', 'PNG 名稱無效'));
        const encoded = assets[name];
        check(typeof encoded === 'string', path, 'PNG · Base64');
        chars += encoded.length;
        check(chars <= MAX_ASSET_CHARS, 'assets', 'Base64 ≤' + MAX_ASSET_CHARS);
        const binary = decodeBase64(encoded);
        check(binary !== null, path, t('Expected canonical Base64', '请使用规范的 Base64 编码', '請使用標準 Base64 編碼'));
        // Inspect the complete IHDR header. The launcher decodes the full PNG.
        check(binary.length >= 33 && binary.startsWith('\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR'), path,
          t('Invalid PNG header', 'PNG 文件头无效', 'PNG 檔頭無效'));
        const dimensions = new DataView(Uint8Array.from(binary.slice(16, 24), c => c.charCodeAt(0)).buffer);
        const width = dimensions.getUint32(0), height = dimensions.getUint32(4);
        integer(width, path + '.width', 1, 1920);
        integer(height, path + '.height', 1, 1200);
        pixels += width * height;
        check(pixels <= MAX_ASSET_PIXELS, 'assets', t('Total pixels', '像素总数', '像素總數') + ' ≤' + MAX_ASSET_PIXELS);
      }
    }
    check(typeof main === 'string' && main.trim() && !/\p{Cs}/u.test(main) && bytes(main) <= MAX_MAIN,
      'main', t('Expected non-empty JavaScript', '需要非空 JavaScript 源码', '需要非空 JavaScript 原始碼') + ' (≤256 KiB)');
    check(bytes(JSON.stringify(manifest)) <= MAX_PACKAGE, '*.lumina.json', '≤512 KiB');
  }
  return manifest;
}

export function validatePackage(pkg, lang = 'en') {
  return validateManifest(pkg, true, lang);
}
