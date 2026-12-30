#!/usr/bin/env node
import {
  closeSync, constants, fstatSync, lstatSync, mkdirSync, opendirSync, openSync, readdirSync,
  readSync, renameSync, unlinkSync, writeFileSync
} from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { basename, dirname, join, parse, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { compileFunction } from 'node:vm';
import {
  MAX_ASSETS, MAX_ASSET_CHARS, MAX_MAIN, MAX_PACKAGE, MAX_PACKED, MAX_STYLES, MAX_WALLPAPER, PERMISSIONS,
  localizeMethod, methodKeywords, translate, validAssetKey, validateManifest, validatePackage
} from './validate.mjs';
import { kitSources } from './examples.mjs';

const kitNames = Object.keys(kitSources).join(' | ');
const sdk = import.meta.dirname;
const decoder = new TextDecoder('utf-8', { fatal: true });
const locale = process.env.LUMINA_LANG || Intl.DateTimeFormat().resolvedOptions().locale;
let lang = /^zh-(TW|HK|MO|Hant)/i.test(locale) ? 'zh-TW' : /^zh/i.test(locale) ? 'zh-CN' : 'en';
const t = (...args) => translate(lang, ...args);
const fail = message => { throw new Error(message); };
const safe = message => String(message).replace(/[\p{Cc}\p{Bidi_Control}\u2028\u2029]/gu, ' ').slice(0, 480);

function help() {
  console.log([
    'Lumina API 1 · Node.js 22.13+',
    'node api/sdk/cli.mjs [--lang en|zh-CN|zh-TW] <command>',
    '',
    '  book                          ' + t('Read the developer guide offline', '离线阅读开发者百科', '離線閱讀開發者百科'),
    '  docs [name|keyword] [--json]  ' + t('Search the offline API reference', '离线查询接口参考', '離線查詢介面參考'),
    '  types [name|field] [--json]   ' + t('Look up types and fields', '查询类型和字段', '查詢型別與欄位'),
    '  new <dir> [example]           ' + t('Use an example (default hello) or blank', '从示例或 blank 创建项目（默认 hello）', '用範例或 blank 建立專案（預設 hello）'),
    '  add <dir> <kit>               ' + t('Copy an optional library', '复制可选库', '複製選用函式庫') + ' · ' + kitNames,
    '  lib <dir> <name>              ' + t('Create a custom library', '创建自定义库', '建立自訂函式庫'),
    '  check <dir|*.lumina.json>     ' + t('Check manifest, JS syntax and PNG headers', '核对清单、JS 语法和 PNG 文件头', '檢查資訊清單、JS 語法和 PNG 檔頭'),
    '  preview <dir>                 ' + t('Preview locally with optional mock.json', '本地实时预览，可选 mock.json', '本機即時預覽，可選 mock.json'),
    '  pack <dir> [out.lumina.json]  ' + t('Build a single package', '打包为单个文件', '打包為單一檔案')
  ].join('\n'));
}

// Check all existing ancestors, including a project or output directory that is a junction.
function inspect(file) {
  if (process.platform === 'win32') {
    const root = parse(file).root;
    const reserved = /^(?:con|prn|aux|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]) *(?:\.|$)/i;
    if (root.startsWith('\\\\') || file.slice(root.length).split(sep).some(p => reserved.test(p) || /:|[. ]$/.test(p))) {
      fail(t('Use a local path without device names', '请选用不含设备名的本地路径', '請選擇不含裝置名稱的本機路徑'));
    }
  }
  // Check the root first so even a metadata lookup avoids descending into a link.
  const parts = [];
  for (let part = file; ; part = dirname(part)) {
    parts.push(part);
    if (dirname(part) === part) break;
  }
  let stat;
  for (const part of parts.reverse()) {
    stat = lstatSync(part, { throwIfNoEntry: false });
    if (!stat) return;
    if (stat.isSymbolicLink()) fail(t('Symbolic link refused', '不能使用符号链接', '不能使用符號連結') + ' · ' + basename(part));
  }
  return stat;
}

function readBytes(file, limit, { asset = false, singleLink = asset } = {}) {
  const label = (asset ? 'assets/' : '') + basename(file);
  const stat = inspect(file);
  if (!stat?.isFile()) fail(label + ' · ' + t('Regular file required', '需要普通文件', '需要一般檔案'));
  if (singleLink && stat.nlink !== 1) fail(label + ' · ' + t('Hard link refused', '不能使用硬链接', '不能使用硬連結'));
  if (stat.size > limit) {
    const budget = asset ? t('Total Base64', 'Base64 总量', 'Base64 總量') + ' ≤' + MAX_ASSET_CHARS :
      limit === MAX_PACKED ? '≤512 KiB + assets/ Base64 ≤' + MAX_ASSET_CHARS + ' + wallpaper.png ≤4 MiB' :
      limit === MAX_WALLPAPER ? '≤4 MiB' : '≤' + limit / 1024 + ' KiB';
    fail(label + ' · ' + budget);
  }
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const current = fstatSync(fd);
    const changed = () => fail(label + ' · ' + t('File changed. Retry', '文件已变化，请重试', '檔案已變更，請重試'));
    if (!current.isFile() || current.dev !== stat.dev || current.ino !== stat.ino || current.size !== stat.size ||
        (singleLink && current.nlink !== 1)) changed();
    const data = Buffer.alloc(stat.size + 1);
    let count = 0;
    while (count < data.length) {
      const n = readSync(fd, data, count, data.length - count, null);
      if (!n) break;
      count += n;
    }
    if (count !== stat.size) changed();
    return data.subarray(0, count);
  } finally {
    closeSync(fd);
  }
}

function readText(file, limit = MAX_PACKAGE, options) {
  return decode(file, readBytes(file, limit, options));
}

function decode(file, bytes) {
  try {
    return decoder.decode(bytes);
  } catch {
    fail(basename(file) + ' · ' + t('Save as UTF-8', '请另存为 UTF-8', '請另存為 UTF-8'));
  }
}

function readJson(file, localMock = false) {
  const packed = !localMock && /\.lumina\.json$/i.test(basename(file));
  const raw = readBytes(file, packed ? MAX_PACKED : MAX_PACKAGE, { singleLink: localMock });
  const text = decode(file, raw);
  let result;
  try {
    result = JSON.parse(text);
  } catch (error) {
    if (raw.length > MAX_PACKAGE) fail(basename(file) + ' · ≤512 KiB + assets/ Base64 ≤' + MAX_ASSET_CHARS + ' + wallpaper.png ≤4 MiB');
    if (localMock) {
      // JSON.parse may include private fragments of the file in its error message.
      const where = /\(line (\d+) column (\d+)\)$/.exec(error.message);
      fail('mock.json' + (where ? ':' + where[1] + ':' + where[2] : '') + ' · ' +
        t('Invalid JSON', '无效的 JSON', '無效的 JSON'));
    }
    fail(basename(file) + ' · ' + error.message);
  }
  const wallpaperLength = packed && typeof result?.wallpaper === 'string' ? result.wallpaper.length : 0;
  let imageLength = 0;
  if (packed && result?.assets && typeof result.assets === 'object' && !Array.isArray(result.assets)) {
    for (const asset of Object.values(result.assets)) if (typeof asset === 'string') imageLength += asset.length;
  }
  if (raw.length - wallpaperLength - imageLength > MAX_PACKAGE) fail(basename(file) + ' · ≤512 KiB');
  // JSON.parse accepts duplicate fields. Scan strings without a repeated regex
  // capture, which can overflow on a multi-megabyte wallpaper value.
  const stack = [];
  for (let i = 0; i < text.length; i++) {
    const token = text[i];
    if (token === '{') stack.push(new Set());
    else if (token === '}') stack.pop();
    else if (token === '"') {
      const start = i;
      while (text[++i] !== '"') if (text[i] === '\\') i++;
      const end = i + 1;
      while (/\s/.test(text[i + 1])) i++;
      if (text[i + 1] !== ':') continue;
      const key = JSON.parse(text.slice(start, end));
      if (stack.at(-1).has(key)) fail(basename(file) + ' · ' + t('Duplicate field', '字段重复', '欄位重複') +
        (localMock ? '' : ' · ' + key));
      stack.at(-1).add(key);
    }
  }
  return result;
}

function docs(query, json) {
  const dir = join(sdk, '..', 'reference');
  if (!inspect(dir)?.isDirectory()) fail(t('Missing reference directory', '缺少接口参考目录', '缺少介面參考目錄'));
  const term = query.trim().toLowerCase();
  const words = term.split(/\s+/);
  const matches = [], exact = [];
  for (const file of readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'contract.json').sort()) {
    const library = /^kit-([a-z0-9_-]+)\.json$/.exec(file)?.[1] ?? null;
    const entries = readJson(join(dir, file));
    const invalid = () => fail(file + ' · ' + t('Invalid API reference', '接口参考格式无效', '介面參考格式無效'));
    if (!Array.isArray(entries)) invalid();
    for (const row of entries) {
      if (!row || !Array.isArray(row.description) || row.description.length !== 3 ||
          ![row.name, row.signature, row.returns, row.example, ...row.description].every(s => typeof s === 'string' && s.trim()) ||
          !(row.permission === null || typeof row.permission === 'string') || typeof row.gesture !== 'boolean') invalid();
      if ('additionalPermissions' in row && (!row.permission || !Array.isArray(row.additionalPermissions) ||
          !row.additionalPermissions.every(permission => PERMISSIONS.includes(permission)))) invalid();
      if ('permissionsByTarget' in row && (!row.permissionsByTarget || typeof row.permissionsByTarget !== 'object' ||
          Array.isArray(row.permissionsByTarget) || !Object.values(row.permissionsByTarget).every(list =>
            Array.isArray(list) && list.every(permission => PERMISSIONS.includes(permission))))) invalid();
      const item = localizeMethod(row, lang, library);
      if (term === row.name.toLowerCase() || term === row.signature.toLowerCase()) exact.push(item);
      const fields = methodKeywords(row, file.slice(0, -5), library);
      if (words.every(word => fields.includes(word))) matches.push(item);
    }
  }
  const result = exact.length ? exact : matches;
  if (json) return console.log(JSON.stringify(result));
  if (!result.length) return console.log(t('No matching entries.', '未找到匹配条目。', '找不到相符項目。'));
  console.log('Lumina API 1 · ' + result.length);
  for (const item of result) {
    const signature = safe(item.signature) + ' → ' + safe(item.returns);
    const kit = item.library ? '  [kit.' + item.library + ']' : '';
    if (!term) {
      console.log(signature + kit);
      continue;
    }
    console.log('\n' + signature + kit);
    console.log('  ' + safe(item.description));
    console.log('  ' + t('Permission', '权限', '權限') + ' · ' +
      (item.permission ? safe([item.permission, ...(item.additionalPermissions ?? [])].join(' + ')) :
        item.permissionsByTarget ? t('By target', '依目标而定', '依目標而定') : t('None', '无', '無')) +
      '    ' + t('User action required', '需要用户操作', '需要使用者操作') + ' · ' +
      (item.gesture ? t('Yes', '是', '是') : t('No', '否', '否')));
    for (const [target, grants] of Object.entries(item.permissionsByTarget ?? {})) {
      console.log('  ' + safe(target) + ' · ' + safe([item.permission, ...grants].filter(Boolean).join(' + ')));
    }
    if (item.library) console.log('  node api/sdk/cli.mjs add <dir> ' + item.library);
    for (const param of item.params ?? []) {
      console.log('  ' + safe(param.name) + (param.optional ? '?' : '') + ' · ' + safe(param.type) + '    ' + safe(param.description));
    }
    if (item.result) console.log('  ' + t('Result', '返回', '回傳') + ' · ' + safe(item.result));
    if (item.errors?.length) console.log('  ' + t('Errors', '错误', '錯誤') + ' · ' + safe(item.errors.join(', ')));
    if (item.related?.length) console.log('  ' + t('Related', '相关', '相關') + ' · ' + safe(item.related.join(', ')));
    console.log('');
    for (const line of item.example.split(/\r?\n/)) console.log('  ' + safe(line));
  }
  if (!term) console.log('\nnode api/sdk/cli.mjs docs ctx.t  ·  node api/sdk/cli.mjs docs dataKit.page --json');
}

function checkPackage(pkg, sources = []) {
  validatePackage(pkg, lang);
  if (!Object.hasOwn(pkg, 'main')) return pkg;
  try {
    // Match the host wrapper, including its four injected names. Compiling
    // the combined function detects collisions without executing project code.
    compileFunction('"use strict";\n' + pkg.main + '\n;return main;', ['ui', 'html', 'lumina', 'scene'],
      { filename: 'main.js', lineOffset: -1 });
  } catch (error) {
    const [where, , marker] = error.stack.split('\n');
    let line = Number(/^main\.js:(\d+)$/.exec(where)?.[1]);
    let file = 'main.js';
    let column = marker?.indexOf('^') + 1;
    for (const [name, content] of sources.length ? sources : [['main.js', pkg.main]]) {
      file = name;
      const lines = content.split(/\r\n?|\n|\u2028|\u2029/);
      const span = lines.length + 1;
      // An unfinished expression is diagnosed at the injected separator.
      if (line === span) {
        line = lines.length;
        column = lines.at(-1).length + 1;
        break;
      }
      if (line <= span) break;
      line -= span;
    }
    fail(file + (line ? ':' + line : '') + (column ? ':' + column : '') + ' · ' + error.message);
  }
  return pkg;
}

const bundle = sources => sources.map(([, code]) => code).join('\n;\n');

function checkLibraryCount(count) {
  if (count > 32) fail('lib/ · ' + t('At most 32 scripts', '最多 32 个脚本', '最多 32 個指令碼'));
}

function readImages(dir, files, enabled) {
  const folder = join(dir, 'assets');
  const entry = inspect(folder);
  if (!entry) return;
  if (!entry.isDirectory()) fail('assets/ · ' + t('Expected a folder', '需要文件夹', '需要資料夾'));
  const names = [];
  const handle = opendirSync(folder);
  try {
    for (let file; (file = handle.readSync());) {
      if (!enabled) fail('assets/ · ' + t('Requires ui.scene or appearance.motion', '需要 ui.scene 权限或 appearance.motion', '需要 ui.scene 權限或 appearance.motion'));
      if (names.length >= MAX_ASSETS) fail('assets/ · PNG ≤' + MAX_ASSETS);
      names.push(file.name);
    }
  } finally {
    handle.closeSync();
  }
  if (!names.length) return;
  const images = Object.create(null);
  let remaining = MAX_ASSET_CHARS;
  for (const name of names.sort()) {
    const key = name.slice(0, -4);
    if (!name.endsWith('.png') || !validAssetKey(key) || Object.hasOwn(images, key)) {
      fail('assets/' + name + ' · ' + t('Use a unique, non-reserved file name', '请使用唯一且非保留的文件名', '請使用唯一且非保留的檔名') +
        ' · [a-z][a-z0-9_-]{0,47}.png');
    }
    // Four Base64 characters store up to three bytes, including any padding.
    const data = readBytes(join(folder, name), remaining / 4 * 3, { asset: true });
    files['assets/' + name] = data;
    images[key] = data.toString('base64');
    remaining -= images[key].length;
  }
  return images;
}

function readProject(dir) {
  const manifest = validateManifest(readJson(join(dir, 'lumina.json')), false, lang);
  const script = join(dir, 'main.js');
  const scripted = !!inspect(script);
  const lib = join(dir, 'lib');
  const names = inspect(lib) ? readdirSync(lib).sort() : [];
  if (!scripted && names.length) fail('lib/ · ' + t('Requires main.js', '需要 main.js', '需要 main.js'));
  checkLibraryCount(names.length);
  const sources = [];
  let total = 0;
  for (const name of names) {
    if (!/^[a-zA-Z0-9_-]{1,60}\.js$/.test(name)) fail('lib/' + name + ' · [A-Za-z0-9_-]{1,60}.js');
    const script = readText(join(lib, name), MAX_MAIN);
    total += Buffer.byteLength(script) + 3;
    if (total > MAX_MAIN) fail('lib/ + main.js · ≤256 KiB');
    sources.push(['lib/' + name, script]);
  }
  if (scripted) {
    const main = readText(script, MAX_MAIN);
    if (!main.trim()) fail('main.js · ' + t('Empty file', '文件为空', '檔案空白'));
    sources.push(['main.js', main]);
  }
  const style = join(dir, 'style.css');
  const files = Object.fromEntries(sources);
  const pkg = { ...manifest };
  if (sources.length) pkg.main = bundle(sources);
  if (inspect(style)) pkg.styles = files['style.css'] = readText(style, MAX_STYLES);
  const images = readImages(dir, files, manifest.permissions.includes('ui.scene') || manifest.appearance?.motion);
  if (images) pkg.assets = images;
  if (manifest.appearance?.background?.source === 'package') {
    const wallpaper = readBytes(join(dir, 'wallpaper.png'), MAX_WALLPAPER, { singleLink: true });
    files['wallpaper.png'] = wallpaper;
    pkg.wallpaper = wallpaper.toString('base64');
  }
  return { pkg: checkPackage(pkg, sources), manifest, files };
}

const project = dir => readProject(dir).pkg;

function kitScript(name) {
  const examples = join(sdk, '..', 'examples');
  const script = readText(join(examples, kitSources[name], 'lib', name + '.js'), MAX_MAIN);
  const license = readText(join(examples, 'LICENSE')).trim();
  if (!license.startsWith('MIT License') || license.includes('*/')) {
    fail(t('Check examples/LICENSE', '请核对 examples/LICENSE', '請檢查 examples/LICENSE'));
  }
  return script.includes(license) ? script : '/*\n' + license + '\n*/\n' + script;
}

function customScript(name) {
  return [
    '// main.js',
    '// const message = lumina.use("' + name + '").greet("Stevie");',
    'lumina.define("' + name + '", ctx => {',
    '  /** @param {string} name @returns {string} */',
    '  function greet(name) {',
    '    return ctx.t({ en: "Hello", "zh-CN": "你好", "zh-TW": "你好" }) + " " + name;',
    '  }',
    '  return Object.freeze({ greet });',
    '});',
    ''
  ].join('\n');
}

function installLibrary(dir, name, kit) {
  if (kit && !Object.hasOwn(kitSources, name)) {
    fail(t('Unknown library', '找不到可选库', '找不到選用函式庫') + ' · ' + kitNames);
  }
  if (!/^[A-Za-z][A-Za-z0-9_-]{0,59}$/.test(name) || ['constructor', 'prototype'].includes(name) ||
      /^(?:con|prn|aux|nul|(?:com|lpt)[1-9])$/i.test(name)) {
    fail(t('Invalid library name', '库名无效', '函式庫名稱無效') + ' · [A-Za-z][A-Za-z0-9_-]{0,59}');
  }
  const { pkg, files } = readProject(dir);
  if (!Object.hasOwn(pkg, 'main')) fail('lib/ · ' + t('Requires main.js', '需要 main.js', '需要 main.js'));
  const libs = Object.keys(files).filter(key => key.startsWith('lib/'));
  const file = 'lib/' + name + '.js';
  const output = join(dir, file);
  if (libs.some(key => key.toLowerCase() === file.toLowerCase()) || inspect(output)) {
    fail(t('Refusing to overwrite', '拒绝覆盖', '拒絕覆蓋') + ' · ' + file);
  }
  checkLibraryCount(libs.length + 1);
  const script = kit ? kitScript(name) : customScript(name);

  // Check both the original and prospective projects. Never execute a library
  // or leave one installed if the combined package would be invalid.
  const sources = [...libs, file].sort().map(key => [key, key === file ? script : files[key]]);
  sources.push(['main.js', files['main.js']]);
  checkPackage({ ...pkg, main: bundle(sources) }, sources);
  if (!inspect(dirname(output))) mkdirSync(dirname(output));
  inspect(output);
  writeFileSync(output, script, { flag: 'wx' });
  console.log(t('Added', '已添加', '已加入'), file);
  console.log(kit ? name + 'Kit  ·  lumina.use("kit.' + name + '")' :
    'lumina.use("' + name + '").greet("Stevie")');
}

function create(dir, example = 'hello') {
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(example)) fail(t('Invalid example name', '示例名称无效', '範例名稱無效'));
  const template = join(sdk, '..', 'examples', example);
  if (example !== 'blank' && !inspect(template)?.isDirectory()) fail(t('Unknown example', '找不到示例', '找不到範例') + ' · ' + example);
  const existing = inspect(dir);
  if (existing && (!existing.isDirectory() || readdirSync(dir).length)) {
    fail(t('Choose an empty folder', '请选择空目录', '請選擇空資料夾'));
  }
  const { manifest, files: sources } = example === 'blank' ? {
    manifest: {
      api: 1, id: 'studio.project', version: '0.1.0', author: 'Studio',
      name: { 'zh-CN': '我的扩展', 'zh-TW': '我的擴充功能', en: 'My extension' },
      permissions: []
    },
    files: {
      'main.js': '/** @param {LuminaContext} ctx */\nfunction main(ctx) {\n  return ui.page(ctx.extension.name, []);\n}\n'
    }
  } : readProject(template);
  const config = {
    compilerOptions: {
      checkJs: true, noEmit: true, target: 'ES2022', lib: ['ES2022'],
      noImplicitAny: false, useUnknownInCatchVariables: false
    },
    include: ['main.js', 'lib/*.js', '*.d.ts']
  };
  const files = {
    'lumina.json': JSON.stringify(manifest, null, 2) + '\n',
    ...sources,
    'lumina.d.ts': readText(join(sdk, 'lumina.d.ts')),
    'designs.d.ts': readText(join(sdk, 'designs.d.ts')),
    'scene.d.ts': readText(join(sdk, 'scene.d.ts')),
    'appearance.d.ts': readText(join(sdk, 'appearance.d.ts')),
    'motion.d.ts': readText(join(sdk, 'motion.d.ts')),
    'jsconfig.json': JSON.stringify(config, null, 2) + '\n',
    'manifest.schema.json': readText(join(sdk, 'manifest.schema.json')),
    'motion.schema.json': readText(join(sdk, 'motion.schema.json')),
    '.vscode/settings.json': JSON.stringify({
      'json.schemas': [{ fileMatch: ['/lumina.json'], url: './manifest.schema.json' }]
    }, null, 2) + '\n',
    LICENSE: readText(join(sdk, 'LICENSE'))
  };
  mkdirSync(join(dir, '.vscode'), { recursive: true });
  for (const folder of ['lib', 'assets']) {
    if (Object.keys(sources).some(name => name.startsWith(folder + '/'))) mkdirSync(join(dir, folder));
  }
  for (const [name, data] of Object.entries(files)) writeFileSync(join(dir, name), data, { flag: 'wx' });
  console.log(t('Created', '已创建', '已建立'), safe(dir));
  console.log(t('Set your id, name and author in lumina.json before sharing.',
    '分享前请在 lumina.json 修改 id、name 和 author。', '分享前請在 lumina.json 修改 id、name 和 author。'));
}

function requirePackageName(file) {
  if (!/^.+\.lumina\.json$/i.test(basename(file))) fail(t('Expected *.lumina.json', '文件名应以 .lumina.json 结尾', '檔名應以 .lumina.json 結尾'));
}

function pack(pkg, output) {
  requirePackageName(output);
  const target = inspect(output);
  if (target) {
    const refused = t('Refusing to overwrite', '拒绝覆盖', '拒絕覆蓋') + ' · ' + basename(output);
    if (!target.isFile() || target.nlink !== 1) fail(refused);
    let previous;
    try {
      previous = validatePackage(readJson(output), lang);
    } catch {
      fail(refused);
    }
    if (previous.id !== pkg.id) fail(refused);
  }
  const data = JSON.stringify(pkg);
  // Only replace a previous build of the same extension, and never leave a half-written update.
  if (!target) {
    writeFileSync(output, data, { flag: 'wx' });
  } else {
    const temporary = join(dirname(output), '.lumina-' + randomUUID() + '.tmp');
    writeFileSync(temporary, data, { flag: 'wx' });
    try {
      renameSync(temporary, output);
    } catch (error) {
      unlinkSync(temporary);
      throw error;
    }
  }
  console.log(t('Packed', '已打包', '已打包'), safe(output), '(' + Buffer.byteLength(data) + ' B)');
}

async function types(query, json) {
  const { groups, localizeType, matchingTypes } = await import('./types.mjs');
  const entries = groups.flatMap(name => readJson(join(sdk, '..', 'types', name + '.json')));
  const results = matchingTypes(entries, query).map(entry => localizeType(entry, lang));
  if (json) return console.log(JSON.stringify(results));
  if (!results.length) return console.log(t('No matching types.', '未找到匹配类型。', '找不到相符型別。'));
  for (const item of results) {
    console.log(safe(item.name), '·', safe(item.description));
    if (!query) continue;
    if (item.library) console.log('  node api/sdk/cli.mjs add <dir> ' + safe(item.library));
    for (const line of item.syntax.split('\n')) console.log('  ' + safe(line));
    for (const field of item.fields) {
      console.log('  ' + safe(field.name) + (field.optional ? '?' : '') + ' · ' + safe(field.type) + '    ' + safe(field.description));
    }
    console.log('  ' + t('Example', '示例', '範例') + ' · ' + safe(item.example) + '\n');
  }
}

async function main() {
  const { values, positionals } = parseArgs({ options: {
    help: { type: 'boolean', short: 'h' }, lang: { type: 'string' }, json: { type: 'boolean' }
  }, allowPositionals: true });
  if (values.lang !== undefined) {
    if (!['en', 'zh-CN', 'zh-TW'].includes(values.lang)) fail('--lang en|zh-CN|zh-TW');
    lang = values.lang;
  }
  const [cmd, input, option] = positionals;
  if (values.help || !cmd || cmd === 'help') return help();
  if (cmd === 'types') return types(positionals.slice(1).join(' '), values.json);
  if (cmd === 'docs') return docs(positionals.slice(1).join(' '), values.json);
  if (cmd === 'book' && !values.json && positionals.length === 1) {
    const { startBook } = await import('./serve.mjs');
    const { url } = await startBook(lang);
    console.log(t('Open in your browser', '请在浏览器中打开', '請在瀏覽器中開啟'), url);
    console.log(t('Stop with Ctrl+C.', '按 Ctrl+C 停止。', '按 Ctrl+C 停止。'));
    return;
  }
  const library = cmd === 'add' || cmd === 'lib';
  const valid = library ? option && positionals.length === 3 :
    ['new', 'pack'].includes(cmd) ? positionals.length <= 3 :
    ['check', 'preview'].includes(cmd) && positionals.length === 2;
  if (values.json || !input || !valid) {
    help();
    fail(t('Check command arguments', '请检查命令参数', '請檢查指令參數'));
  }
  const file = resolve(input);
  if (library) return installLibrary(file, option, cmd === 'add');
  if (cmd === 'new') return create(file, option);
  if (cmd === 'check') {
    const directory = inspect(file)?.isDirectory();
    if (!directory) requirePackageName(file);
    const pkg = directory ? project(file) : checkPackage(readJson(file));
    console.log('OK · ' + pkg.id + ' ' + pkg.version + ' · API ' + pkg.api);
    return;
  }
  const { pkg, files } = readProject(file);
  if (cmd === 'pack') return pack(pkg, option ? resolve(option) : join(file, pkg.id + '.lumina.json'));
  const { startPreview } = await import('./serve.mjs');
  const { validateFixtures } = await import('./fixtures.mjs');
  const mock = join(file, 'mock.json');
  // Avoid reading, encoding and sending the same 4 MiB image on every preview poll.
  // The two folder timestamps also cover new and removed scripts and sprites.
  let inputs = Object.keys(files);
  function revision() {
    const hash = createHash('sha256');
    try {
      for (const name of new Set(['lumina.json', 'main.js', 'style.css', 'lib', 'assets', 'mock.json', ...inputs])) {
        const info = inspect(join(file, name));
        hash.update(JSON.stringify(info ? [name, info.dev, info.ino, info.nlink, info.size, info.ctimeMs, info.mtimeMs] : [name]));
      }
    } catch (error) {
      fail(safe(error.code || error.message));
    }
    return hash.digest('hex');
  }
  function loadFixtures(current) {
    try {
      return inspect(mock) ? validateFixtures(readJson(mock, true), current, lang) : null;
    } catch (error) {
      fail(safe(error.code ? 'mock.json · ' + error.code : error.message));
    }
  }
  loadFixtures(pkg);
  const { url } = await startPreview(() => {
    try {
      const next = readProject(file);
      inputs = Object.keys(next.files);
      return next.pkg;
    } catch (error) {
      fail(safe(error.code || error.message));
    }
  }, loadFixtures, revision);
  console.log(t('Open in your browser', '请在浏览器中打开', '請在瀏覽器中開啟'), url);
  console.log(t('Save changes to reload. Stop with Ctrl+C.', '保存后自动刷新。按 Ctrl+C 停止。', '儲存後自動重新整理。按 Ctrl+C 停止。'));
}

main().catch(error => {
  console.error('Lumina · ' + safe(error.message));
  process.exitCode = 1;
});
