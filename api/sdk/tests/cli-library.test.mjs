import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  realpathSync, rmSync, symlinkSync, unlinkSync, writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { MAX_MAIN } from '../validate.mjs';

const sdk = dirname(import.meta.dirname);
const reference = join(sdk, '..', 'reference');
const examples = join(sdk, '..', 'examples');
const read = path => readFileSync(path, 'utf8');
const scripts = ['color', 'curve', 'data', 'layout', 'timeline', 'widget'];
const manifest = {
  id: 'example.local', api: 1, version: '1.0.0', name: 'Sample', author: 'Studio', permissions: []
};
const code = 'throw Error("Do not execute this project");\nfunction main(ctx) { return ctx.ui.page("Home", []); }\n';

function project(t) {
  const base = realpathSync(tmpdir());
  const root = mkdtempSync(join(base, 'lumina-cli-'));
  const dir = join(root, '我的 Project');
  const lib = join(dir, 'lib');
  t.after(() => {
    const path = realpathSync(root);
    assert.equal(dirname(path), base);
    assert.match(basename(path), /^lumina-cli-/);
    rmSync(path, { recursive: true, force: true });
  });
  mkdirSync(dir);
  writeFileSync(join(dir, 'lumina.json'), JSON.stringify(manifest));
  writeFileSync(join(dir, 'main.js'), code);
  return { root, dir, lib };
}

function cli(args, directory = sdk) {
  const result = spawnSync(process.execPath, [join(directory, 'cli.mjs'), ...args], {
    env: { ...process.env, LUMINA_LANG: 'en' }, encoding: 'utf8', timeout: 10000, windowsHide: true
  });
  assert.ifError(result.error);
  return result;
}

function ok(...args) {
  const result = cli(args);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test('blank scaffolds a permission-free native page without any sample files', t => {
  const { root } = project(t);
  const path = join(root, 'start');
  ok('new', path, 'blank');
  const manifest = JSON.parse(read(join(path, 'lumina.json')));
  assert.deepEqual(manifest.permissions, []);
  assert.ok(JSON.parse(read(join(path, 'jsconfig.json'))).include.includes('*.d.ts'));
  assert.equal(existsSync(join(path, 'assets')), false);
  assert.equal(existsSync(join(path, 'lib')), false);
  assert.match(read(join(path, 'main.js')), /ui\.page/);
  ok('check', path);
  reject(/empty folder/, 'new', path, 'blank');
});

function reject(pattern, ...args) {
  const result = cli(args);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, pattern);
}

test('check compiles the exact host parameter scope and maps bundled errors without running code', t => {
  const { dir, lib } = project(t);
  mkdirSync(lib);
  const helper = join(lib, 'tool.js');
  for (const name of ['ui', 'html', 'lumina', 'scene']) {
    writeFileSync(helper, '/* library */\nconst ' + name + ' = {};');
    reject(/lib\/tool\.js:2:7/, 'check', dir);
  }
  writeFileSync(helper, 'const shared = {};\r\nthrow Error("this must never run");');
  writeFileSync(join(dir, 'main.js'), '// entry\nconst shared = 7;\n' + code);
  reject(/main\.js:2:7/, 'check', dir);
  writeFileSync(join(dir, 'main.js'), code);
  writeFileSync(helper, 'const invalid =');
  reject(/lib\/tool\.js:1:16/, 'check', dir);
  writeFileSync(helper, 'lumina.mount("after");\nlumina.define("after", () => ({}));');
  ok('check', dir);
  const packed = join(dir, 'test.lumina.json');
  writeFileSync(packed, JSON.stringify({ ...manifest, main: 'const scene = {};\n' + code }));
  reject(/main\.js:1:7/, 'check', packed);
});

test('docs covers every installed reference file and returns localized JSON without a banner', () => {
  const rows = readdirSync(reference).filter(name => name.endsWith('.json') && name !== 'contract.json').sort()
    .flatMap(name => JSON.parse(read(join(reference, name))).map(row => ({
      ...row, library: /^kit-(.+)\.json$/.exec(name)?.[1] ?? null
    })));
  assert.ok(rows.length && rows.some(row => row.name === 'dataKit.page'));
  for (const [i, locale] of ['zh-CN', 'zh-TW', 'en'].entries()) {
    const values = JSON.parse(ok('docs', '--lang', locale, '--json'));
    assert.deepEqual(values, rows.map(row => ({
      ...row, description: row.description[i], result: row.result[i],
      params: row.params.map(param => ({ ...param, description: param.description[i] }))
    })));
  }
  const help = ok('--lang', 'zh-CN', 'help');
  for (const command of ['docs', 'add', 'lib']) assert.ok(help.includes(command));
  const index = ok('docs');
  assert.match(index, /ctx\.game\.join\(address\)/);
  assert.match(index, /dataKit\.page.*\[kit\.data\]/);
});

test('docs prioritizes exact names and searches plain keywords across languages and examples', () => {
  const text = ok('--lang', 'zh-TW', 'docs', 'CTX.GAME.JOIN');
  assert.match(text, /權限 · game\.join/);
  assert.match(text, /需要使用者操作 · 是/);
  assert.match(text, /ctx\.game\.join\("play\.example\.com"\)/);
  const kit = ok('docs', 'dataKit.page', '--lang', 'zh-CN');
  assert.match(kit, /add <dir> data/);
  assert.match(kit, /每页/);
  const matches = (...words) => JSON.parse(ok('docs', ...words, '--json'));
  assert.deepEqual(matches('ctx.t').map(row => row.name), ['ctx.t']);
  assert.deepEqual(matches('ctx.game.join(address)').map(row => row.name), ['ctx.game.join']);
  assert.ok(matches('kit.data', 'page').some(row => row.name === 'dataKit.page'));
  assert.ok(matches('好友', 'social').some(row => row.name === 'social.request'));
  assert.ok(matches('play.example.com').some(row => row.name === 'ctx.game.join'));
  assert.ok(matches('LuminaLayout').some(row => row.name === 'ui.page'));
  assert.ok(matches('rate_limited').some(row => row.name === 'social.connect'));
  assert.deepEqual(matches('no-such-method-[*'), []);
  assert.match(ok('docs', 'no-such-method-[*', '--lang', 'zh-CN'), /未找到/);
});

test('docs rejects broken reference files and never evaluates example strings', t => {
  const { root } = project(t);
  const tools = join(root, 'sdk');
  const refs = join(root, 'reference');
  mkdirSync(tools);
  mkdirSync(refs);
  for (const file of ['cli.mjs', 'examples.mjs', 'contract.mjs', 'validate.mjs', 'motion.mjs']) copyFileSync(join(sdk, file), join(tools, file));
  const file = join(refs, 'offline.json');
  const entry = { name: 'sample', signature: 'sample()', returns: 'string', gesture: false, permission: null,
    description: ['简体说明', '繁體說明', 'Offline sample'], example: 'throw Error("Never execute")' };
  writeFileSync(file, JSON.stringify([entry]));
  const result = cli(['docs', 'sample'], tools);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /Never execute/);
  writeFileSync(file, JSON.stringify([{ ...entry, description: ['Only one'] }]));
  assert.equal(cli(['docs', '--json'], tools).status, 1);
});

test('add copies the six standalone kits with their MIT notices and preserves project files', t => {
  const { dir, lib } = project(t);
  const license = read(join(examples, 'LICENSE')).trim();
  for (const name of scripts) {
    const result = ok('add', dir, name, '--lang', 'zh-TW');
    assert.match(result, /已加入/);
    assert.ok(result.includes('lumina.use("kit.' + name + '")'));
    const script = read(join(lib, name + '.js'));
    assert.ok(script.includes(license));
    assert.ok(script.endsWith(read(join(examples, ['timeline', 'widget'].includes(name) ? 'workbench' : 'orbit', 'lib', name + '.js'))));
  }
  assert.equal(read(join(dir, 'main.js')), code);
  assert.deepEqual(JSON.parse(read(join(dir, 'lumina.json'))), manifest);
  assert.ok(!existsSync(join(dir, 'LICENSE')));
  ok('check', dir);
  ok('pack', dir);
  const packed = JSON.parse(read(join(dir, manifest.id + '.lumina.json')));
  for (const name of scripts) assert.ok(packed.main.includes(read(join(lib, name + '.js'))));
  const before = read(join(lib, 'data.js'));
  reject(/Refusing to overwrite/, 'add', dir, 'data');
  reject(/Refusing to overwrite/, 'lib', dir, 'Data');
  assert.equal(read(join(lib, 'data.js')), before);
});

test('lib generates a typed greeting for lumina.define without running or editing the project', t => {
  const { dir, lib } = project(t);
  const output = ok('lib', dir, 'my-greeting', '--lang', 'zh-CN');
  assert.match(output, /已添加/);
  assert.match(output, /lumina\.use\("my-greeting"\)\.greet\("Stevie"\)/);
  const source = read(join(lib, 'my-greeting.js'));
  assert.match(source, /lumina\.define\("my-greeting"/);
  assert.match(source, /@param \{string\} name @returns \{string\}/);
  assert.match(source, /lumina\.use\("my-greeting"\)\.greet\("Stevie"\)/);
  assert.equal(read(join(dir, 'main.js')), code);
  reject(/Refusing to overwrite/, 'lib', dir, 'my-greeting');
  ok('check', dir);
});

test('commands reject path escapes, reserved names and invalid arguments before writing', t => {
  const { dir, root, lib } = project(t);
  const outside = join(root, 'outside.js');
  writeFileSync(outside, 'Untouched');
  for (const bad of ['../outside', '..\\outside', 'wrong.js', 'name.other', 'a'.repeat(61), 'constructor',
    'prototype', '__proto__', 'COM1', 'Aux', 'a:stream', 'space here', '9start']) {
    reject(/Invalid library name/, 'lib', dir, bad);
  }
  for (const bad of ['../outside', 'unknown', 'Data', 'data.js']) reject(/Unknown library/, 'add', dir, bad);
  for (const args of [['lib', dir], ['add', dir], ['lib', dir, 'ok', 'extra'], ['add', dir, 'data', '--json']])
    reject(/Check command arguments/, ...args);
  assert.equal(read(outside), 'Untouched');
  assert.equal(existsSync(lib), false);
});

test('add and lib check the original project and the entire proposed bundle before creating files', t => {
  const { dir, lib } = project(t);
  const main = join(dir, 'main.js');
  const info = join(dir, 'lumina.json');
  writeFileSync(info, JSON.stringify({ ...manifest, id: 'bad/id' }));
  reject(/id/, 'lib', dir, 'hello');
  writeFileSync(info, JSON.stringify(manifest));
  writeFileSync(main, 'function main(ctx){');
  reject(/main\.js/, 'add', dir, 'data');
  writeFileSync(main, 'const dataKit = {};');
  reject(/dataKit/, 'add', dir, 'data');
  writeFileSync(main, code.padEnd(MAX_MAIN - 1));
  reject(/256 KiB/, 'lib', dir, 'hello');
  assert.equal(existsSync(lib), false);
  writeFileSync(main, code);
  mkdirSync(lib);
  for (let i = 0; i < 31; i++) writeFileSync(join(lib, i + '.js'), '// helper');
  ok('lib', dir, 'last');
  reject(/32 scripts/, 'add', dir, 'data');
  assert.equal(readdirSync(lib).length, 32);
  assert.equal(existsSync(join(lib, 'data.js')), false);
});

test('add and lib refuse symbolic links, junctions and existing hard-linked outputs', t => {
  const { dir, root, lib } = project(t);
  const other = join(root, 'other');
  const alias = join(root, 'alias');
  const linkType = process.platform === 'win32' ? 'junction' : 'dir';
  mkdirSync(other);
  symlinkSync(dir, alias, linkType);
  symlinkSync(other, lib, linkType);
  try {
    for (const [cmd, name] of [['lib', 'greetings'], ['add', 'data']]) {
      reject(/Symbolic link/, cmd, dir, name);
      reject(/Symbolic link/, cmd, alias, name);
    }
    assert.deepEqual(readdirSync(other), []);
  } finally {
    unlinkSync(lib);
    unlinkSync(alias);
  }
  mkdirSync(lib);
  const saved = join(other, 'keep.js');
  writeFileSync(saved, '// preserve');
  linkSync(saved, join(lib, 'data.js'));
  reject(/Refusing to overwrite/, 'add', dir, 'data');
  assert.equal(read(saved), '// preserve');
});
