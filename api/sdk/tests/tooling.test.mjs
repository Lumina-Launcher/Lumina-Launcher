import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import {
  copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync,
  realpathSync, rmSync, symlinkSync, unlinkSync, writeFileSync
} from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { startBook, startPreview } from '../serve.mjs';
import { MAX_MAIN, MAX_PACKAGE, MAX_STYLES, PERMISSIONS, validateManifest, validatePackage } from '../validate.mjs';

const sdk = dirname(import.meta.dirname);
const manifest = {
  api: 1, id: 'garden.launch', version: '1.0.0', author: 'Studio',
  name: { en: 'Garden', 'zh-CN': '花园', 'zh-TW': '花園' }, permissions: []
};
const main = 'function main(ctx) { return ctx.ui.page("Garden", []); }\n';
const json = file => JSON.parse(readFileSync(file, 'utf8'));

function workspace(t) {
  const base = realpathSync(tmpdir());
  const root = mkdtempSync(join(base, 'lumina-sdk-'));
  t.after(() => {
    const path = realpathSync(root);
    assert.equal(dirname(path), base);
    assert.match(basename(path), /^lumina-sdk-/);
    rmSync(path, { recursive: true, force: true });
  });
  return root;
}

function project(dir, code = main) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'lumina.json'), JSON.stringify(manifest));
  writeFileSync(join(dir, 'main.js'), code);
}

function cli(script, ...args) {
  const result = spawnSync(process.execPath, [join(script, 'cli.mjs'), ...args], {
    encoding: 'utf8', timeout: 10000, windowsHide: true, env: { ...process.env, LUMINA_LANG: 'en' }
  });
  assert.ifError(result.error);
  return result;
}

function ok(...args) {
  const result = cli(...args);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

function rejected(pattern, ...args) {
  const result = cli(...args);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, pattern);
}

test('source schema and validator agree on required fields, permissions and ID rules', () => {
  const schema = json(join(sdk, 'manifest.schema.json'));
  assert.deepEqual(schema.properties.permissions.items.enum, PERMISSIONS);
  assert.deepEqual(schema.required.sort(), Object.keys(manifest).sort());
  assert.deepEqual(validateManifest(manifest), manifest);
  for (const field of schema.required) {
    const incomplete = { ...manifest };
    delete incomplete[field];
    assert.throws(() => validateManifest(incomplete), new RegExp(field));
  }
  const idPattern = new RegExp(schema.properties.id.pattern, 'u');
  for (const id of ['a.b', 'studio-9', 'com.launch', 'team.server-02', 'a.' + 'b'.repeat(62)]) {
    assert.ok(idPattern.test(id));
    validateManifest({ ...manifest, id });
  }
  for (const id of ['a', '.app', 'a..b', 'A.b', '../x', 'b.-foo', 'foo.💻', 'lumina.one', 'lumina-core',
    'org.lumina.app', 'con.ext', 'aux.game', 'com1.game', 'lpt9.chat', 'nul.ui', 'prn.ext']) {
    assert.equal(idPattern.test(id), false, id);
    assert.throws(() => validateManifest({ ...manifest, id }), /id/);
  }
  assert.throws(() => validateManifest({ ...manifest, id: 'a.' + 'b'.repeat(63) }), /id/);
  assert.throws(() => validateManifest({ ...manifest, main }), /main/);
  assert.throws(() => validateManifest({ ...manifest, api: '1' }), /api/);
  assert.throws(() => validateManifest({ ...manifest, permissions: ['storage', 'storage'] }), /permissions/);
  assert.throws(() => validateManifest({ ...manifest, permissions: ['system.shell'] }), /permissions/);
  assert.throws(() => validateManifest({ ...manifest, unknown: 42 }), /unknown/);
  for (const version of ['0.1', '1.0.0.1', '1.00.0', '1.0.10000', '1.0.0-beta']) {
    assert.throws(() => validateManifest({ ...manifest, version }), /version/);
  }
});

test('plain and translated text use Unicode code points and refuse misleading labels', () => {
  validateManifest({ ...manifest, name: '💻'.repeat(32), description: manifest.name, support: 'Community forum' });
  for (const name of ['', ' A', 'B ', 'A\tB', 'A\u061cB', 'A\u200eB', 'A\u2028B', 'A\u2029B',
    'A\u202eB', 'A\u2066B', 'A\ud800B', '💻'.repeat(33), { en: 'Only' }, { ...manifest.name, fr: 'Jardin' }]) {
    assert.throws(() => validateManifest({ ...manifest, name }), /name/);
  }
  assert.throws(() => validateManifest({ ...manifest, author: 'a'.repeat(61) }), /author/);
  assert.throws(() => validateManifest({ ...manifest, description: 'x'.repeat(241) }), /description/);
  assert.throws(() => validateManifest({ ...manifest, support: 'x'.repeat(161) }), /support/);
  assert.throws(() => validateManifest({ ...manifest, license: 'x'.repeat(81) }), /license/);
});

test('network permissions bind exact origins and server destinations', () => {
  const network = origins => validateManifest({ ...manifest, permissions: ['network'], origins });
  const joinServer = servers => validateManifest({ ...manifest, permissions: ['game.join'], servers });
  network(['https://api.example', 'https://api.example.com:8443', 'https://xn--bcher-kva.example:65535']);
  network(['https://notcurseforge.com', 'https://curseforge.com.example']);
  joinServer(['play.example.com', 'play.example.com:1', '8.8.8.8:65535', '[2606:4700:4700::1111]:25565']);
  validateManifest({ ...manifest, permissions: ['servers.status'], servers: ['play.example'] });
  validateManifest({ ...manifest, permissions: [], servers: [], origins: [] });
  for (const origin of ['http://api.example.com', 'https://127.0.0.1', 'https://api.example.com/',
    'https://api.example.com:443', 'https://API.example.com', 'https://api.example.com?x=1',
    'https://user@api.example.com', 'https://*.example.com', 'https://api.example.com:099',
    'https://bad-.example', 'https://localhost', 'https://dev.internal', 'https://api.example:65536',
    'https://curseforge.com', 'https://api.curseforge.com:8443', 'https://a.b.curseforge.com']) {
    assert.throws(() => network([origin]), /origins/);
  }
  for (const server of ['localhost', 'host.local', 'a.test', 'corp.lan', '127.0.0.1', '127.1',
    '0.0.0.0', '010.0.0.1', '10.0.0.1', '100.64.0.2', '169.254.3.1', '172.16.0.1', '192.168.5.1',
    '192.0.0.1', '192.0.2.1', '192.88.99.1', '198.18.0.1', '198.51.100.1', '203.0.113.1', '224.0.0.1',
    '[::1]', '[::ffff:808:808]', '[2001:db8::1]', '[2001:1ff::1]', '[2002::1]', '[3fff::1]',
    '[2606:4700:4700:0:0:0:0:1111]', 'host.example:0', 'host.example:65536', 'host.example: 80']) {
    assert.throws(() => joinServer([server]), /servers/);
  }
  assert.throws(() => network([]), /network/);
  assert.throws(() => joinServer([]), /game.join/);
  assert.throws(() => network(Array.from({ length: 9 }, (_, i) => 'https://api' + i + '.example')), /origins/);
  assert.throws(() => joinServer(Array.from({ length: 17 }, (_, i) => 'play' + i + '.example')), /servers/);
  assert.throws(() => network(['https://a.example', 'https://a.example']), /origins/);
  assert.throws(() => validateManifest({ ...manifest, origins: ['https://a.example'] }), /network/);
  assert.throws(() => validateManifest({ ...manifest, servers: ['a.example'] }), /game.join/);
});

test('appearance, refresh and UTF-8 package budgets', () => {
  const style = appearance => validateManifest({ ...manifest, permissions: ['appearance'], appearance });
  style({ accentLight: '#00BBAA', accentDark: '#ff9944', railSide: 'right', homeAlign: 'center', radius: 0, motionScale: 1.5 });
  for (const settings of [{}, { accentLight: '#111111' }, { accentDark: '#000000' },
    { radius: 21 }, { motionScale: 2.01 }, { railSide: 'top' }, { homeAlign: 'end' }, { css: 'custom' }, null]) {
    assert.throws(() => style(settings), /appearance/);
  }
  assert.throws(() => validateManifest({ ...manifest, appearance: { radius: 0 } }), /appearance/);
  for (const refreshMs of [3000, 3600000]) validateManifest({ ...manifest, refreshMs });
  for (const refreshMs of [0, 2999, 3000.1, 3600001]) assert.throws(() => validateManifest({ ...manifest, refreshMs }), /refreshMs/);
  validatePackage({ ...manifest, main: '💻'.repeat(MAX_MAIN / 4) });
  assert.throws(() => validatePackage({ ...manifest, main: '💻'.repeat(MAX_MAIN / 4 + 1) }), /main/);
  assert.throws(() => validatePackage({ ...manifest, main: '"'.repeat(MAX_MAIN) }), /512 KiB/);
  assert.throws(() => validatePackage({ ...manifest, main: ' ' }), /main/);
  assert.throws(() => validatePackage(manifest), /main/);
});

test('a script-free binding project round trips without inventing a page or a main script', t => {
  const root = workspace(t);
  const file = join(root, 'lumina.json');
  const output = join(root, 'bindings.lumina.json');
  const bindings = { account: { context: 'settings' }, instance: { activate: 'mods' } };
  const source = { ...manifest, contributes: { bindings } };
  writeFileSync(file, JSON.stringify(source));
  ok(sdk, 'check', root);
  ok(sdk, 'pack', root, output);
  assert.deepEqual(json(output), source);
  ok(sdk, 'check', output);
  rejected(/main\.js/, sdk, 'lib', root, 'example');
  assert.equal(existsSync(join(root, 'lib')), false);
  bindings.account.context = 'self';
  writeFileSync(file, JSON.stringify(source));
  rejected(/self/, sdk, 'check', root);
  writeFileSync(join(root, 'main.js'), ' ');
  rejected(/main\.js/, sdk, 'check', root);
  writeFileSync(join(root, 'main.js'), main);
  ok(sdk, 'check', root);
});

test('layout-only projects check and pack without a script, and explicit tab choices require main.js', t => {
  const root = workspace(t), file = join(root, 'lumina.json'), output = join(root, 'layout.lumina.json');
  const layout = { hide: ['rail.toggle', 'home.camera'], rows: { 'home.tools': ['page:accounts', '*'] } };
  const source = { ...manifest, contributes: { layout } };
  writeFileSync(file, JSON.stringify(source));
  ok(sdk, 'check', root);
  ok(sdk, 'pack', root, output);
  assert.deepEqual(json(output), source);
  ok(sdk, 'check', output);
  source.contributes.tab = false;
  writeFileSync(file, JSON.stringify(source));
  rejected(/contributes.tab/, sdk, 'check', root);
  writeFileSync(join(root, 'main.js'), main);
  ok(sdk, 'check', root);
  layout.rows['home.tools'].unshift('entry:one');
  writeFileSync(file, JSON.stringify(source));
  rejected(/home\.tools/, sdk, 'check', root);
  source.contributes.entries = [{ id: 'one', title: 'One' }];
  writeFileSync(file, JSON.stringify(source));
  ok(sdk, 'check', root);
});

test('full-page projects bind styles to permission without changing the source manifest', () => {
  const screen = { ...manifest, permissions: ['ui.webview2'] };
  validateManifest(screen);
  validatePackage({ ...screen, main, styles: 'a'.repeat(MAX_STYLES) });
  assert.throws(() => validateManifest({ ...screen, styles: 'body {}' }), /styles/);
  assert.throws(() => validatePackage({ ...manifest, main, styles: 'body {}' }), /ui.webview2/);
  assert.throws(() => validatePackage({ ...screen, main }), /style\.css/);
  assert.throws(() => validatePackage({ ...screen, main, styles: null }), /style\.css/);
  assert.throws(() => validatePackage({ ...screen, main, styles: ' \n\t' }), /style\.css/);
  assert.throws(() => validatePackage({ ...screen, main, styles: 'a\0b' }), /style\.css/);
  assert.throws(() => validatePackage({ ...screen, main, styles: '💻'.repeat(MAX_STYLES / 4 + 1) }), /96 KiB/);
  assert.throws(() => validatePackage({ ...screen, main: 'x'.repeat(MAX_MAIN), styles: '\t'.repeat(MAX_STYLES), shell: {} }), /shell/);
  assert.throws(() => validatePackage({ ...screen, main: '\\'.repeat(MAX_MAIN - 10), styles: 'body {}' }), /512 KiB/);
});

test('new → check → pack → check in an isolated project, without executing user code', t => {
  const root = workspace(t);
  const localSdk = join(root, 'sdk');
  const template = join(root, 'examples', 'hello');
  const dir = join(root, '我的 Garden');
  mkdirSync(localSdk);
  for (const file of ['cli.mjs', 'examples.mjs', 'contract.mjs', 'validate.mjs', 'motion.mjs',
    'motion.d.ts', 'motion.schema.json', 'manifest.schema.json']) copyFileSync(join(sdk, file), join(localSdk, file));
  writeFileSync(join(localSdk, 'lumina.d.ts'), 'declare const mock: unknown;\n');
  writeFileSync(join(localSdk, 'scene.d.ts'), 'declare const mockScene: unknown;\n');
  writeFileSync(join(localSdk, 'appearance.d.ts'), 'interface LuminaAppearance {}\n');
  writeFileSync(join(localSdk, 'designs.d.ts'), 'declare const mockDesign: unknown;\n');
  writeFileSync(join(localSdk, 'LICENSE'), 'Example license');
  const code = 'throw Error("Never execute a project in Node");\n' + main;
  project(template, code);
  assert.match(ok(localSdk, 'new', dir, '--lang', 'zh-TW'), /已建立/);
  assert.equal(readFileSync(join(dir, 'main.js'), 'utf8'), code);
  assert.equal(readFileSync(join(dir, 'LICENSE'), 'utf8'), 'Example license');
  assert.ok(existsSync(join(dir, 'lumina.d.ts')));
  assert.ok(existsSync(join(dir, 'designs.d.ts')));
  assert.ok(existsSync(join(dir, 'scene.d.ts')));
  assert.ok(existsSync(join(dir, 'appearance.d.ts')));
  assert.equal(json(join(dir, 'jsconfig.json')).compilerOptions.checkJs, true);
  assert.equal(json(join(dir, '.vscode', 'settings.json'))['json.schemas'][0].url, './manifest.schema.json');
  assert.deepEqual(json(join(dir, 'manifest.schema.json')), json(join(sdk, 'manifest.schema.json')));
  rejected(/empty folder/, localSdk, 'new', dir);
  rejected(/Invalid example/, localSdk, 'new', root, '../template');
  assert.match(ok(localSdk, 'check', dir), /OK · garden.launch/);
  assert.match(ok(localSdk, 'pack', dir, '--lang', 'zh-CN'), /已打包/);
  const output = join(dir, manifest.id + '.lumina.json');
  assert.deepEqual(json(output), { ...manifest, main: code });
  assert.equal(readFileSync(output)[0], 123);
  assert.match(ok(localSdk, 'check', output), /OK/);
  writeFileSync(join(dir, 'main.js'), main);
  ok(localSdk, 'pack', dir);
  assert.equal(json(output).main, main);
  const alternate = join(root, 'demo.lumina.json');
  ok(localSdk, 'pack', dir, alternate);
  assert.deepEqual(readFileSync(alternate), readFileSync(output));

  const designer = join(root, 'examples', 'designer');
  project(designer);
  mkdirSync(join(designer, 'lib'));
  writeFileSync(join(designer, 'lib', 'b.js'), 'const b = a + 1;');
  writeFileSync(join(designer, 'lib', 'Z.js'), 'const a = 2 // scope');
  writeFileSync(join(designer, 'style.css'), '.lm-screen { color: pink }');
  writeFileSync(join(designer, 'lumina.json'), JSON.stringify({ ...manifest, permissions: ['ui.webview2'] }));
  const copy = join(root, 'design');
  ok(localSdk, 'new', copy, 'designer');
  assert.equal(readFileSync(join(copy, 'main.js'), 'utf8'), main);
  assert.equal(readFileSync(join(copy, 'lib', 'Z.js'), 'utf8'), 'const a = 2 // scope');
  assert.equal('styles' in json(join(copy, 'lumina.json')), false);
  ok(localSdk, 'pack', copy);
  const custom = json(join(copy, manifest.id + '.lumina.json'));
  assert.equal(custom.main, 'const a = 2 // scope\n;\nconst b = a + 1;\n;\n' + main);
  assert.equal(custom.styles, '.lm-screen { color: pink }');
});

test('libraries are bounded, flat and checked with accurate file locations', t => {
  const dir = workspace(t);
  project(dir);
  const lib = join(dir, 'lib');
  mkdirSync(lib);
  const bad = join(lib, 'helper.js');
  writeFileSync(bad, 'const n = ;');
  rejected(/lib\/helper\.js:1:/, sdk, 'check', dir);
  writeFileSync(bad, '/* header */\nconst n = 1;');
  writeFileSync(join(dir, 'main.js'), 'function main(ctx) {\n const fail = ;\n}');
  rejected(/main\.js:2:/, sdk, 'check', dir);
  writeFileSync(join(dir, 'main.js'), main);
  writeFileSync(bad, 'a'.repeat(MAX_MAIN));
  rejected(/256 KiB/, sdk, 'check', dir);
  unlinkSync(bad);
  for (const name of ['.secret.js', 'nested.txt', 'a'.repeat(61) + '.js']) {
    writeFileSync(join(lib, name), 'test');
    rejected(/lib\//, sdk, 'check', dir);
    unlinkSync(join(lib, name));
  }
  const alias = join(lib, 'alias.js');
  symlinkSync(dir, alias, process.platform === 'win32' ? 'junction' : 'dir');
  try {
    rejected(/Symbolic link/, sdk, 'check', dir);
  } finally {
    unlinkSync(alias);
  }
  for (let i = 0; i < 32; i++) writeFileSync(join(lib, i + '.js'), '// ' + i);
  ok(sdk, 'check', dir);
  writeFileSync(bad, 'let ignored = 1;');
  rejected(/32 scripts/, sdk, 'check', dir);
});

test('pack protects sources, unrelated files, links and Windows device names', t => {
  const root = workspace(t);
  const dir = join(root, 'project');
  project(dir);
  const output = join(root, 'other.lumina.json');
  for (const name of ['main.js', 'lumina.json']) rejected(/\.lumina\.json/, sdk, 'pack', dir, join(dir, name));
  assert.equal(readFileSync(join(dir, 'main.js'), 'utf8'), main);
  assert.deepEqual(json(join(dir, 'lumina.json')), manifest);
  writeFileSync(output, 'Keep this');
  rejected(/Refusing/, sdk, 'pack', dir, output);
  assert.equal(readFileSync(output, 'utf8'), 'Keep this');
  writeFileSync(output, JSON.stringify({ ...manifest, id: 'other.package', main }));
  rejected(/Refusing/, sdk, 'pack', dir, output);
  assert.equal(json(output).id, 'other.package');
  const linked = join(root, 'copy.lumina.json');
  linkSync(join(dir, 'main.js'), linked);
  rejected(/Refusing/, sdk, 'pack', dir, linked);
  const alias = join(root, 'alias');
  symlinkSync(dir, alias, process.platform === 'win32' ? 'junction' : 'dir');
  try {
    rejected(/Symbolic link/, sdk, 'check', alias);
    rejected(/Symbolic link/, sdk, 'pack', dir, join(alias, 'new.lumina.json'));
  } finally {
    unlinkSync(alias);
  }
  if (process.platform === 'win32') {
    for (const name of ['NUL', 'COM1', 'lpt¹', 'Aux', 'hidden:stream']) {
      rejected(/device names/, sdk, 'pack', dir, join(root, name + '.lumina.json'));
    }
  }
});

test('check reports malformed data, duplicate keys and original source locations', t => {
  const root = workspace(t);
  project(root);
  const script = join(root, 'main.js');
  const source = join(root, 'lumina.json');
  writeFileSync(script, 'function main(ctx) {\n  const n = ;\n}');
  rejected(/main\.js:2:/, sdk, 'check', root);
  writeFileSync(script, 'with ({}) {}');
  rejected(/main\.js:1/, sdk, 'check', root);
  writeFileSync(script, Buffer.from([0xff, 0xff]));
  rejected(/UTF-8/, sdk, 'check', root);
  writeFileSync(script, 'a'.repeat(MAX_MAIN + 1));
  rejected(/256 KiB/, sdk, 'check', root);
  writeFileSync(script, main);
  writeFileSync(source, '{"\\u0069d":"garden.other",' + JSON.stringify(manifest).slice(1));
  rejected(/Duplicate field · id/, sdk, 'check', root);
  writeFileSync(source, '{"api":');
  rejected(/lumina.json/, sdk, 'check', root);
  const packed = join(root, 'huge.lumina.json');
  writeFileSync(packed, ' '.repeat(MAX_PACKAGE + 1));
  rejected(/512 KiB/, sdk, 'check', packed);
  rejected(/--lang/, sdk, '--lang', 'fr');
});

function local(url, path, options = {}) {
  return new Promise((resolve, reject) => {
    const req = request(url, { path, timeout: 3000, ...options }, response => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', chunk => { body += chunk; });
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body }));
    });
    req.on('timeout', () => req.destroy(new Error('Local server timeout')));
    req.on('error', reject);
    req.end();
  });
}

test('unchanged preview polls skip package reads while downloads are always fresh', async t => {
  let reads = 0, tag = 'one';
  const { server, url } = await startPreview(() => { reads++; return { ...manifest, main }; }, null, () => tag);
  t.after(() => server.close());
  const headers = { 'X-Lumina-Preview': '1' };
  const poll = () => local(url, '/project.preview.json', { headers });
  headers['If-None-Match'] = (await poll()).headers.etag;
  assert.equal((await poll()).status, 304);
  assert.equal(reads, 1);
  assert.equal((await local(url, '/project.lumina.json', { headers })).status, 200);
  tag = 'two';
  assert.equal((await poll()).status, 200);
  assert.equal(reads, 3);
});

test('preview binds loopback only, never exposes a directory or accepts cross-site requests', async t => {
  let count = 0;
  const { server, url } = await startPreview(() => { count++; return { ...manifest, main }; });
  t.after(() => server.close());
  assert.equal(server.address().address, '127.0.0.1');
  const path = '/project.lumina.json';
  assert.equal((await local(url, path, { headers: { Host: 'example.com' } })).status, 403);
  assert.equal((await local(url, path, { headers: { Origin: 'https://example.com' } })).status, 403);
  assert.equal((await local(url, path, { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
  assert.equal((await local(url, path, { method: 'POST' })).status, 405);
  for (const route of ['/cli.mjs', '/main.js', '/lumina.json', '/.git/config', '/../secret', '/%2e%2e/private', path + '?x=1']) {
    assert.equal((await local(url, route)).status, 404);
  }
  assert.equal(count, 0);
  const response = await local(url, path, { headers: { Origin: new URL(url).origin } });
  assert.equal(response.status, 200);
  assert.deepEqual(JSON.parse(response.body), { ...manifest, main });
  assert.equal(response.headers['cache-control'], 'no-store');
  assert.equal(response.headers['cross-origin-resource-policy'], 'same-origin');
  assert.equal(response.headers['access-control-allow-origin'], undefined);
  assert.match(response.headers['content-security-policy'], /worker-src 'self'/);
  const worker = await local(url, '/runner.js');
  assert.match(worker.headers['content-security-policy'], /script-src 'unsafe-eval'; connect-src 'none'; worker-src 'none'/);
  const schema = await local(url, '/manifest.schema.json');
  assert.equal(schema.status, 200);
  assert.match(schema.headers['content-type'], /application\/json/);
  const surface = await local(url, '/surface.html');
  assert.equal(surface.status, 200);
  assert.equal(surface.headers['x-frame-options'], 'SAMEORIGIN');
  assert.match(surface.headers['content-security-policy'], /frame-ancestors 'self'/);
  for (const route of ['/designs.js', '/designs.d.ts']) assert.equal((await local(url, route)).status, 200);
});

test('preview refreshes changed files and recovers after a syntax error', { timeout: 15000 }, async t => {
  const root = workspace(t);
  project(root);
  const child = spawn(process.execPath, [join(sdk, 'cli.mjs'), 'preview', root], {
    windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const [line] = await once(child.stdout, 'data', { signal: AbortSignal.timeout(5000) });
    const url = line.toString().match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
    assert.ok(url, line.toString());
    const load = () => local(url, '/project.lumina.json');
    assert.equal(JSON.parse((await load()).body).main, main);
    writeFileSync(join(root, 'main.js'), 'function main( {');
    const broken = await load();
    assert.equal(broken.status, 422);
    assert.match(JSON.parse(broken.body).error, /main\.js/);
    assert.equal(broken.body.includes(root), false);
    const fixed = 'const main = async ctx => ctx.ui.page("Repaired", []);';
    writeFileSync(join(root, 'main.js'), fixed);
    assert.equal(JSON.parse((await load()).body).main, fixed);
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const closed = once(child, 'exit');
      child.kill();
      await closed;
    }
  }
});

test('book serves the public guides, type contracts and demos from loopback only', async t => {
  const { server, url } = await startBook('zh-TW');
  t.after(() => server.close());
  assert.equal(server.address().address, '127.0.0.1');
  assert.match(url, /\/api\/\?lang=zh-TW$/);
  for (const path of ['/api/?lang=zh-CN', '/api/ai/en.md', '/api/llms.txt', '/api/ai/index.json', '/api/motion-guide.mjs',
    '/api/reference/ui.json', '/api/reference/contract.json', '/api/examples/orbit/lib/color.js', '/api/sdk/preview.html?demo=hello',
    '/api/sdk/manifest.schema.json', '/api/sdk/scene.d.ts', '/api/sdk/native.mjs', '/api/sdk/popover-preview.mjs',
    '/api/sdk/contract.mjs', '/api/sdk/motion.mjs', '/api/sdk/motion.d.ts', '/api/sdk/motion.d.mts',
    '/api/sdk/motion.schema.json', '/api/sdk/motion-preview.mjs', '/api/sdk/collection-preview.mjs', '/api/sdk/scroll-preview.mjs',
    '/api/sdk/appearance.d.ts', '/api/sdk/appearance-preview.mjs', '/api/sdk/appearance-preview.css',
    '/api/examples/seaglass/wallpaper.png', '/api/examples/seaglass/assets/glimmer.png', '/api/art/ripples.png',
    '/api/art/hello-zh-TW.webp', '/api/examples/studio-native/assets/menu.png', '/api/examples/hello/lib/portal.js',
    '/api/tools/glass/?lang=en&demo=studio-native', '/api/tools/glass/workbench.mjs',
    '/api/tools/glass/optics.mjs', '/api/tools/glass/png.mjs', '/api/tools/glass/project.mjs']) {
    const result = await local(url, path);
    assert.equal(result.status, 200, path);
    assert.ok(result.body.length > 0);
  }
  for (const path of ['/project.lumina.json', '/api/sdk/cli.mjs', '/api/../LICENSE', '/api/.git/config',
    '/api/examples/not-in-gallery/main.js', '/api/examples/orbit/lib/other.js', '/api/tools/glass/local.png',
    '/api/art/private-en.webp', '/api/examples/hello/assets/unknown.png']) {
    assert.equal((await local(url, path)).status, 404, path);
  }
  assert.equal((await local(url, '/api/', { method:'POST' })).status, 405);
  assert.equal((await local(url, '/api/', { headers:{ Origin:'https://example.com' } })).status, 403);
  const surface = await local(url, '/api/sdk/surface.html');
  assert.equal(surface.headers['x-frame-options'], 'SAMEORIGIN');
  const runner = await local(url, '/api/sdk/runner.js');
  assert.match(runner.headers['content-security-policy'], /connect-src 'none'/);
});
