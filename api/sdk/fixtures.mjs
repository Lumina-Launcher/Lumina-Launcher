// Local preview only. The caller supplies a validated Lumina package and parsed JSON.
// Compile to exact replies. No files, templates, scripts, requests or credentials are resolved here.
import { translate } from './validate.mjs';

const bytes = value => new TextEncoder().encode(value).length;
const own = (obj, key) => Object.hasOwn(obj, key);
const record = obj => obj !== null && typeof obj === 'object' && !Array.isArray(obj);
const errors = new Set(['network_error', 'timeout', 'rate_limited', 'invalid_response', 'too_large', 'address_denied']);

// JSON.parse accepts lone surrogates and numbers that overflow to infinity.
// Check depth before stringifying to keep malformed fixtures inexpensive to reject.
function jsonValue(value, depth = 0) {
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'string') return !/\p{Cs}/u.test(value);
  if (typeof value === 'number') return Number.isFinite(value);
  if (depth >= 64 || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.every(v => jsonValue(v, depth + 1));
  return Object.keys(value).every(k => !/\p{Cs}/u.test(k) && jsonValue(value[k], depth + 1));
}

function originOf(url) {
  if (typeof url !== 'string' || url.length > 2048 || bytes(url) > 2048 || /[\s\\#\p{Cc}\p{Cs}]/u.test(url)) return;
  let target;
  try { target = new URL(url); } catch { return; }
  const { origin, hostname, protocol, port, href } = target;
  if (protocol !== 'https:' || port === '0' || href.length > 2048 || /(^|\.)curseforge\.com\.?$/.test(hostname) ||
      !url.startsWith(origin) || !['', '/', '?'].includes(url.charAt(origin.length))) return;
  return origin;
}

export function validateFixtures(source, pkg, lang = 'en') {
  const t = (...args) => translate(lang, ...args);
  const { permissions, servers = [], origins = [] } = pkg;
  // Only report known paths and fixed explanations. A URL, private data or an unknown key may contain secrets.
  function check(ok, path, message) {
    if (!ok) throw new Error('mock.json' + path + ' · ' + message);
  }
  const bad = t('Invalid value', '值无效', '值無效');
  const declared = t('Use a declared endpoint and permission', '须在清单中声明相应地址和权限', '須在資訊清單中宣告對應位址與權限');
  function fields(value, path, allowed) {
    check(record(value) && Object.keys(value).every(key => allowed.includes(key)), path,
      t('Expected an object with known fields', '需要仅含已知字段的对象', '需要僅含已知欄位的物件') + ' · ' + allowed.join(', '));
  }
  function rows(key, limit, permission, convert) {
    if (!own(source, key)) return [];
    const data = source[key];
    check(permissions.includes(permission), '.' + key, declared + ' · ' + permission);
    check(Array.isArray(data) && data.length >= 1 && data.length <= limit, '.' + key,
      t('Expected an array', '需要数组', '需要陣列') + ' · 1–' + limit);
    const seen = new Set();
    return data.map((item, index) => {
      const path = '.' + key + '[' + index + ']';
      return convert(item, path, route => {
        check(!seen.has(route), path, t('Duplicate route', '重复的匹配规则', '重複的比對規則'));
        seen.add(route);
      });
    });
  }
  function failure(error, path, http = false) {
    check(errors.has(error) || (http && error === 'http_error'), path + '.error', bad);
    return { ok: false, error };
  }
  function integer(value, path, min, max) {
    check(Number.isInteger(value) && value >= min && value <= max, path, bad + ' · ' + min + '–' + max);
    return value;
  }
  function count(value, path) {
    return value == null ? null : integer(value, path, 0, 4294967295);
  }
  function text(value, path, limit) {
    check(typeof value === 'string' && value.length <= limit * 2 && [...value].length <= limit &&
      !/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\p{Bidi_Control}\p{Cs}\u2028\u2029]/u.test(value),
    path, bad + ' · ≤' + limit);
    return value;
  }

  fields(source, '', ['status', 'http', 'social']);
  check(Object.keys(source).length, '', t('Add status, http or social', '请填写 status、http 或 social', '請填寫 status、http 或 social'));
  const status = rows('status', 16, 'servers.status', (item, path, unique) => {
    const failed = record(item) && own(item, 'error');
    fields(item, path, failed ? ['address', 'error'] : ['address', 'players', 'version', 'protocol', 'motd', 'latencyMs']);
    const { address, players = {}, version = '', protocol = null, motd = '', latencyMs = 0 } = item;
    check(servers.includes(address), path + '.address', declared);
    unique(address);
    if (failed) return { address, reply: failure(item.error, path) };
    fields(players, path + '.players', ['online', 'max']);
    const value = {
      address, online: true,
      players: { online: count(players.online, path + '.players.online'), max: count(players.max, path + '.players.max') },
      version: text(version, path + '.version', 96),
      protocol: protocol === null ? null : integer(protocol, path + '.protocol', -2147483648, 2147483647),
      motd: text(motd, path + '.motd', 512),
      latencyMs: integer(latencyMs, path + '.latencyMs', 0, 5000)
    };
    return { address, reply: { ok: true, value } };
  });
  const http = rows('http', 32, 'network', (item, path, unique) => {
    fields(item, path, ['method', 'url', 'json', 'error']);
    const { method, url } = item;
    check(method === 'GET' || method === 'POST', path + '.method', 'GET / POST');
    check(origins.includes(originOf(url)), path + '.url', declared + ' · HTTPS ≤2048 B');
    unique(method + ' ' + url);
    check(own(item, 'json') !== own(item, 'error'), path, t('Choose either json or error', 'json 和 error 必须二选一', 'json 與 error 必須擇一'));
    if (own(item, 'error')) return { method, url, reply: failure(item.error, path, true) };
    check(jsonValue(item.json) && bytes(JSON.stringify(item.json)) <= 256 * 1024, path + '.json',
      t('Use valid JSON up to 64 levels', '请使用不超过 64 层的有效 JSON', '請使用不超過 64 層的有效 JSON') + ' · ≤256 KiB');
    return { method, url, reply: { ok: true, value: item.json } };
  });
  const result = { status, http };
  if (own(source, 'social')) {
    fields(source.social, '.social', ['origin', 'server']);
    const { origin, server } = source.social;
    check(permissions.includes('network') && origins.includes(origin), '.social.origin', declared + ' · network');
    if (own(source.social, 'server')) check(servers.includes(server), '.social.server', declared);
    result.social = { origin, ...(server === undefined ? {} : { server }) };
  }
  return result;
}
