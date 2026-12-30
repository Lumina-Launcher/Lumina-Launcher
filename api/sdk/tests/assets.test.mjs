// MIT · Local PNG fixtures only. The launcher performs full decoding.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import {
  copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync,
  rmSync, rmdirSync, symlinkSync, unlinkSync, writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import * as contract from '../contract.mjs';
import { validateMotion } from '../motion.mjs';
import { MAX_MAIN, MAX_PACKAGE, MAX_WALLPAPER, validateManifest, validatePackage } from '../validate.mjs';

const sdk = dirname(import.meta.dirname);
const manifest = {
  id: 'sample.images', api: 1, version: '1.0.0', author: 'Studio', name: 'Images', permissions: ['ui.scene']
};
const main = 'throw Error("The CLI must not execute project code");\nfunction main() {}';
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const pixel = Buffer.from(png, 'base64');
const pack = assets => ({ ...manifest, main, assets });
const read = file => JSON.parse(readFileSync(file, 'utf8'));

// Synthetic IHDR headers exercise quotas without allocating or decoding pixel grids.
function header(width = 1, height = 1, length = 33) {
  const bytes = Buffer.alloc(length);
  pixel.copy(bytes, 0, 0, 33);
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return bytes.toString('base64');
}

function workspace(t) {
  const base = realpathSync(tmpdir());
  const root = mkdtempSync(join(base, 'lumina-png-'));
  t.after(() => {
    const path = realpathSync(root);
    assert.equal(dirname(path), base);
    assert.match(basename(path), /^lumina-png-/);
    rmSync(path, { recursive: true, force: true });
  });
  const dir = join(root, '示例');
  const assets = join(dir, 'assets');
  mkdirSync(dir);
  writeFileSync(join(dir, 'lumina.json'), JSON.stringify(manifest));
  writeFileSync(join(dir, 'main.js'), main);
  return { root, dir, assets, output: join(root, 'test.lumina.json') };
}

function cli(args, error, tools = sdk) {
  const result = spawnSync(process.execPath, [join(tools, 'cli.mjs'), ...args], {
    encoding: 'utf8', windowsHide: true, timeout: 10000, env: { ...process.env, LUMINA_LANG: 'en' }
  });
  assert.ifError(result.error);
  assert.equal(result.status, error ? 1 : 0, result.stderr || result.stdout);
  if (error) assert.match(result.stderr, error);
}

test('wallpaper quota excludes only the canonical payload and leaves scene limits intact', () => {
  const theme = { ...manifest, permissions: ['appearance'], appearance: { background: { source: 'package' } } };
  validateManifest(theme);
  const packed = { ...theme, wallpaper: header(4096, 2048, MAX_WALLPAPER) };
  validatePackage(packed);
  assert.throws(() => validateManifest(packed), /wallpaper/);
  assert.throws(() => validatePackage(theme), /wallpaper/);
  for (const wallpaper of [header(4097), header(4096, 2049), header(1, 1, MAX_WALLPAPER + 1), png + ' ', null]) {
    assert.throws(() => validatePackage({ ...theme, wallpaper }), /wallpaper/);
  }
  assert.throws(() => validatePackage({ ...packed, permissions: ['appearance', 'ui.scene'],
    main: '"'.repeat(MAX_MAIN) }), /512 KiB/);
});

test('animation sheets reuse the asset budget and validate cells against the PNG grid', () => {
  const layer = { id: 'foam', kind: 'sprites', source: 'foam', rect: [0, 0, .3, .3], durationMs: 1000,
    size: [.1, .1], sheet: [16, 16], channels: { tile: '$index' } };
  const project = style => ({ ...manifest, permissions: ['appearance'],
    appearance: { background: { source: 'user' }, motion: { layers: [style] } } });
  const sample = (width, height) => ({ ...project(layer), assets: { foam: header(width, height) } });
  validatePackage(sample(1920, 1024));
  for (const [w, h] of [[1919, 1024], [1920, 1025]]) assert.throws(() => validatePackage(sample(w, h)), /sheet/);
  assert.throws(() => validatePackage(project(layer)), /foam/);
  assert.throws(() => validatePackage({ ...project(layer), assets: { foam: header(16, 16), extra: png } }), /extra/);
  for (const sheet of [null, {}, [16, 17], [33, 1], [8, 1.5]])
    assert.throws(() => validateManifest(project({ ...layer, sheet })), /sheet/);
});

test('the CLI round trips a script-free theme with a separate wallpaper and referenced motion sprites', t => {
  const { root, output } = workspace(t);
  const theme = join(root, 'seaglass');
  cli(['new', theme, 'seaglass']);
  assert.equal(existsSync(join(theme, 'main.js')), false);
  for (const path of ['appearance.d.ts', 'motion.d.ts', 'motion.schema.json']) assert.ok(existsSync(join(theme, path)));
  cli(['pack', theme, output]);
  cli(['check', output]);
  const pkg = read(output);
  assert.deepEqual(pkg.permissions, ['appearance']);
  assert.equal(pkg.wallpaper, readFileSync(join(theme, 'wallpaper.png'), 'base64'));
  assert.equal(pkg.assets.glimmer, readFileSync(join(theme, 'assets', 'glimmer.png'), 'base64'));
  assert.ok(!Object.hasOwn(pkg, 'main'));
  const raw = JSON.stringify(pkg);
  const budget = MAX_PACKAGE - Buffer.byteLength(raw) + pkg.wallpaper.length +
    Object.values(pkg.assets).reduce((total, value) => total + value.length, 0);
  writeFileSync(output, raw + ' '.repeat(budget));
  cli(['check', output]);
  writeFileSync(output, raw + ' '.repeat(budget + 1));
  cli(['check', output], /512 KiB/);
  writeFileSync(join(theme, 'main.js'), ' ');
  cli(['check', theme], /main/);
  unlinkSync(join(theme, 'main.js'));
  writeFileSync(join(theme, 'assets', 'unused.png'), pixel);
  cli(['check', theme], /unused/);
  unlinkSync(join(theme, 'assets', 'unused.png'));
  unlinkSync(join(theme, 'wallpaper.png'));
  cli(['check', theme], /wallpaper/);
});

test('only the packed representation accepts assets and ordinary scene images require ui.scene', () => {
  const schema = read(join(sdk, 'manifest.schema.json'));
  assert.equal(schema.additionalProperties, false);
  assert.ok(!Object.hasOwn(schema.properties, 'assets'));
  assert.throws(() => validateManifest({ ...manifest, assets: { logo: png } }), /assets/);
  validatePackage({ ...manifest, main });
  validatePackage({ ...pack({ logo: png }), permissions: ['storage', 'ui.scene'] });
  assert.throws(() => validatePackage({ ...pack({ logo: png }), permissions: [] }), /ui.scene/);
  assert.throws(() => validatePackage({ ...pack({ logo: png }), permissions: ['ui.webview2'], styles: 'a{}' }), /ui.scene/);
  for (const bad of [null, [], {}, 1, png, { logo: null }, { logo: [png] }]) {
    assert.throws(() => validatePackage(pack(bad)), /assets/);
  }
});

test('packed keys use safe lowercase stems with no paths, extensions or reserved names', () => {
  for (const key of ['a', 'a'.repeat(48), 'my-logo_2', 'conifer', 'lpt10', 'component']) {
    validatePackage(pack({ [key]: png }));
  }
  for (const key of ['', 'a'.repeat(49), 'a.png', '../x', 'a/b', 'a\\b', '.x', 'A', '5logo', 'a b',
    'x\n', '图标', 'constructor', 'prototype', '__proto__', 'con', 'aux', 'nul', 'prn', 'com1', 'com9', 'lpt1', 'lpt9']) {
    assert.throws(() => validatePackage(pack({ [key]: png })), /assets/, key);
  }
});

test('the browser validator checks strict Base64 without Node globals', () => {
  const source = readFileSync(join(sdk, 'validate.mjs'), 'utf8')
    .replace(/^(?:import |export \{).*$/gm, '').replace(/^export /gm, '');
  const browser = runInNewContext(source + '\nvalidatePackage', { ...contract, validateMotion, TextEncoder, URL, atob, btoa });
  const one = header(1, 1, 35), two = header(1, 1, 34);
  assert.ok(one.endsWith('AAA=') && two.endsWith('AA=='));
  for (const check of [browser, validatePackage]) {
    check(pack({ zero: header(), one, two, full: png }));
    for (const encoded of [
      png.slice(0, -1), two.slice(0, -2), png + '=', ' ' + png, png + '\n', png.replace('+', '-'),
      'data:image/png;base64,' + png, '😀', one.slice(0, -2) + 'B=', two.slice(0, -3) + 'B=='
    ]) assert.throws(() => check(pack({ logo: encoded })), /Base64/);
  }
});

test('PNG validation requires the signature, 13-byte IHDR, complete header and bounded big-endian dimensions', () => {
  for (const index of [0, 7, 8, 11, 12, 15]) {
    const altered = Buffer.from(pixel);
    altered[index] ^= 1;
    assert.throws(() => validatePackage(pack({ logo: altered.toString('base64') })), /PNG/);
  }
  assert.throws(() => validatePackage(pack({ logo: header(1, 1, 32) })), /PNG/);
  for (const n of [0, 1921, 0xffffffff]) assert.throws(() => validatePackage(pack({ logo: header(n, 1) })), /width/);
  for (const n of [0, 1201, 0xffffffff]) assert.throws(() => validatePackage(pack({ logo: header(1, n) })), /height/);
  validatePackage(pack({ wide: header(1920, 1), tall: header(1, 1200) }));
  assert.throws(() => validatePackage(pack({ invalid: 'AAAA' }), 'zh-CN'), /PNG 文件头/);
  assert.throws(() => validatePackage(pack({ invalid: 'AAAA' }), 'zh-TW'), /PNG 檔頭/);
});

test('count, encoded characters, decoded pixel area and whole package limits are independent', () => {
  const many = Object.fromEntries(Array.from({ length: 32 }, (_, i) => ['p' + i, png]));
  validatePackage(pack(many));
  assert.throws(() => validatePackage(pack({ ...many, extra: png })), /32/);
  const square = header(1024, 1024);
  const full = { a: square, b: square, c: square, d: square };
  validatePackage(pack(full));
  assert.throws(() => validatePackage(pack({ ...full, extra: png })), /4194304/);
  validatePackage(pack({ large: header(1920, 1200) }));
  const half = header(1, 1, 786432);
  assert.equal(half.length, 1048576);
  validatePackage(pack({ a: half, b: half }));
  assert.throws(() => validatePackage(pack({ a: half, b: half, extra: png })), /2097152/);
  validatePackage({ ...pack({ a: half, b: half }), main: 'x'.repeat(MAX_MAIN) });
  assert.throws(() => validatePackage({ ...pack({ a: half, b: half }), main: '"'.repeat(MAX_MAIN) }), /512 KiB/);
});

test('check and pack omit empty directories and preserve sorted PNG bytes without touching lumina.json', t => {
  const { dir, assets, output } = workspace(t);
  cli(['pack', dir, output]);
  assert.deepEqual(read(output), { ...manifest, main });
  mkdirSync(assets);
  cli(['pack', dir, output]);
  assert.ok(!Object.hasOwn(read(output), 'assets'));
  writeFileSync(join(assets, 'z_logo.png'), pixel);
  writeFileSync(join(assets, 'a-2.png'), pixel);
  cli(['check', dir]);
  cli(['pack', dir, output]);
  const packed = read(output);
  assert.deepEqual(Object.keys(packed.assets), ['a-2', 'z_logo']);
  assert.deepEqual(packed, pack({ 'a-2': png, z_logo: png }));
  assert.deepEqual(read(join(dir, 'lumina.json')), manifest);
  cli(['check', output]);
  writeFileSync(join(assets, 'z_logo.png'), 'invalid');
  cli(['pack', dir, output], /PNG/);
  assert.deepEqual(read(output), packed);
  writeFileSync(output, JSON.stringify(packed).replace('"z_logo"', '"a-\\u0032"'));
  cli(['check', output], /Duplicate field/);
});

test('new copies PNG files as binary and adding a library leaves them intact', t => {
  const { root, dir, assets, output } = workspace(t);
  const tools = join(root, 'tools');
  const template = join(root, 'examples', 'images');
  mkdirSync(tools);
  for (const file of ['cli.mjs', 'examples.mjs', 'contract.mjs', 'validate.mjs', 'motion.mjs',
    'motion.d.ts', 'motion.schema.json', 'manifest.schema.json', 'lumina.d.ts', 'designs.d.ts', 'scene.d.ts', 'appearance.d.ts', 'LICENSE']) {
    copyFileSync(join(sdk, file), join(tools, file));
  }
  mkdirSync(join(template, 'assets'), { recursive: true });
  for (const file of ['lumina.json', 'main.js']) copyFileSync(join(dir, file), join(template, file));
  writeFileSync(join(template, 'assets', 'logo.png'), pixel);
  const copy = join(root, 'copy');
  cli(['new', copy, 'images'], null, tools);
  assert.deepEqual(readFileSync(join(copy, 'assets', 'logo.png')), pixel);
  assert.ok(!existsSync(assets));
  cli(['lib', copy, 'helpers']);
  cli(['pack', copy, output]);
  assert.deepEqual(read(output).assets, { logo: png });
  assert.deepEqual(read(join(copy, 'lumina.json')), manifest);
});

test('the project reader rejects non-PNGs, unsafe paths, duplicate-capable aliases and non-files', t => {
  const { dir, assets, root, output } = workspace(t);
  writeFileSync(assets, pixel);
  cli(['check', dir], /assets.*folder/);
  unlinkSync(assets);
  const outside = join(root, 'separate');
  mkdirSync(outside);
  const file = join(outside, 'logo.png');
  writeFileSync(file, pixel);
  const alias = path => {
    symlinkSync(outside, path, process.platform === 'win32' ? 'junction' : 'dir');
    try {
      cli(['pack', dir, output], /Symbolic link/);
    } finally {
      unlinkSync(path);
    }
  };
  alias(assets);
  mkdirSync(assets);
  const image = join(assets, 'logo.png');
  alias(image);
  linkSync(file, image);
  cli(['pack', dir, output], /Hard link/);
  unlinkSync(image);
  mkdirSync(image);
  cli(['check', dir], /Regular file/);
  rmdirSync(image);
  for (const name of ['icon.PNG', 'Logo.png', '1.png', '.hidden', 'photo.jpg', 'x.png.png', 'constructor.png']) {
    const wrong = join(assets, name);
    writeFileSync(wrong, pixel);
    cli(['check', dir], /assets\//);
    unlinkSync(wrong);
  }
  assert.ok(!existsSync(output));
  assert.deepEqual(readFileSync(file), pixel);
});

test('the CLI bounds reads and refuses assets without their permission', t => {
  const { dir, assets, output } = workspace(t);
  mkdirSync(assets);
  const logo = join(assets, 'logo.png');
  writeFileSync(logo, pixel);
  writeFileSync(join(dir, 'lumina.json'), JSON.stringify({ ...manifest, permissions: [] }));
  cli(['pack', dir, output], /ui.scene/);
  writeFileSync(join(dir, 'lumina.json'), JSON.stringify(manifest));
  writeFileSync(logo, Buffer.from(header(1, 1, 1572864), 'base64'));
  const exact = join(dir, 'exact.lumina.json');
  cli(['pack', dir, exact]);
  cli(['check', exact]);
  assert.equal(read(exact).assets.logo.length, 2097152);
  writeFileSync(join(assets, 'more.png'), pixel);
  cli(['pack', dir, output], /2097152/);
  for (let i = 0; i < 31; i++) writeFileSync(join(assets, 'p' + i + '.png'), pixel);
  cli(['pack', dir, output], /32/);
  assert.ok(!existsSync(output));
});

test('local preview refreshes embedded PNGs without serving the raw asset directory', { timeout: 15000 }, async t => {
  const { dir, assets } = workspace(t);
  mkdirSync(assets);
  const file = join(assets, 'logo.png');
  writeFileSync(file, pixel);
  const child = spawn(process.execPath, [join(sdk, 'cli.mjs'), 'preview', dir], {
    windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const [line] = await once(child.stdout, 'data', { signal: AbortSignal.timeout(5000) });
    const base = line.toString().match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
    assert.ok(base, line.toString());
    const local = (path = 'project.lumina.json') => fetch(base + path,
      { redirect: 'error', signal: AbortSignal.timeout(3000) });
    assert.equal((await (await local()).json()).assets.logo, png);
    assert.equal((await local('assets/logo.png')).status, 404);
    writeFileSync(file, 'invalid');
    const broken = await local();
    assert.equal(broken.status, 422);
    assert.match((await broken.json()).error, /PNG/);
    unlinkSync(file);
    assert.ok(!Object.hasOwn(await (await local()).json(), 'assets'));
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const closed = once(child, 'exit');
      child.kill();
      await closed;
    }
  }
});
