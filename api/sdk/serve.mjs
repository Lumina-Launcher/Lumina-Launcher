import { lstat, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { MAX_WALLPAPER } from './validate.mjs';

// Never serve the project directory. Local simulation data has a dedicated read-only route.
const assets = new Map([
  ['/', 'preview.html'],
  ...['mark.svg', 'preview.css', 'preview.mjs', 'examples.mjs', 'runtime.js', 'simulator.js', 'runner.js', 'social.js',
    'scene.js', 'scene.d.ts', 'native.css', 'native.mjs', 'appearance.d.ts', 'appearance-preview.mjs', 'appearance-preview.css', 'popover-preview.mjs',
    'motion.mjs', 'motion.d.mts', 'motion.d.ts', 'motion-preview.mjs', 'motion.schema.json', 'collection-preview.mjs', 'scroll-preview.mjs',
    'designs.js', 'surface.html', 'designs.d.ts', 'contract.mjs', 'validate.mjs', 'lumina.d.ts', 'manifest.schema.json', 'LICENSE'].map(name => ['/' + name, name])
]);
const mime = {
  html: 'text/html', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json'
};
const pagePolicy = "default-src 'self'; img-src 'self' data:; script-src 'self'; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
const glassPolicy = pagePolicy.replace("img-src 'self' data:", "img-src 'self' blob:");
const workerPolicy = "default-src 'none'; script-src 'unsafe-eval'; connect-src 'none'; worker-src 'none'";
// The standalone renderer has its own script hash in a CSP meta tag (also used by WebView2).
const surfacePolicy = "frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";

export function startPreview(loadPackage, loadFixtures, revision) {
  return serve(assets, loadPackage, loadFixtures, revision);
}

// The offline book shares the same read-only loopback server. Routes below
// are generated exclusively from the SDK, never from an HTTP path or project.
export async function startBook(lang = 'en') {
  const { examples, kitSources, exampleFiles } = await import('./examples.mjs');
  const { groups } = await import('./types.mjs');
  const routes = new Map([
    ['/api/', '../index.html'], ['/api/index.html', '../index.html'],
    ['/api/art/ripples.png', '../art/ripples.png'],
    ['/assets/brand/lumina.png', '../../assets/brand/lumina.png']
  ]);
  for (const file of ['book.mjs', 'book.css', 'guides.mjs', 'motion-guide.mjs', 'llms.txt',
    'ai/index.json', 'ai/zh-CN.md', 'ai/zh-TW.md', 'ai/en.md']) routes.set('/api/' + file, '../' + file);
  for (const file of ['index.html','workbench.mjs','workbench.css','optics.mjs','png.mjs','project.mjs']) {
    routes.set('/api/tools/glass/' + file, '../tools/glass/' + file);
  }
  routes.set('/api/tools/glass/', '../tools/glass/index.html');
  for (const file of assets.values()) routes.set('/api/sdk/' + file, file);
  routes.set('/api/sdk/types.mjs', 'types.mjs');
  for (const name of groups) routes.set('/api/types/' + name + '.json', '../types/' + name + '.json');
  for (const section of ['contract', 'core', 'ui', 'design', 'services', 'social', ...Object.keys(kitSources).map(name => 'kit-' + name)]) {
    const file = 'reference/' + section + '.json';
    routes.set('/api/' + file, '../' + file);
  }
  for (const id of Object.keys(examples)) {
    for (const locale of ['zh-CN', 'zh-TW', 'en']) {
      const shot = 'art/' + id + '-' + locale + '.webp';
      routes.set('/api/' + shot, '../' + shot);
    }
    for (const name of exampleFiles(id)) {
      const file = 'examples/' + id + '/' + name;
      routes.set('/api/' + file, '../' + file);
    }
  }
  const { server, url } = await serve(routes, null);
  return { server, url: url + 'api/?lang=' + encodeURIComponent(lang) };
}

async function readAsset(name) {
  const file = new URL(name, import.meta.url);
  // Check nested directories too. A local junction must never expose private files.
  const segments = name.split('/').slice(0, -1);
  let directory = new URL('./', import.meta.url);
  for (const segment of segments) {
    directory = new URL(segment + '/', directory);
    if (segment !== '..' && !(await lstat(new URL(directory.href.slice(0, -1)))).isDirectory()) return;
  }
  const meta = await lstat(file);
  const max = name.endsWith('/wallpaper.png') ? MAX_WALLPAPER : 2 * 1024 * 1024;
  if (meta.isFile() && meta.nlink === 1 && meta.size <= max) return readFile(file);
}

async function serve(routes, loadPackage, loadFixtures, revision) {
  let host;
  const server = createServer({ requestTimeout: 5000, headersTimeout: 5000 }, async (req, res) => {
    const route = loadPackage ? req.url : req.url.split('?', 1)[0];
    const name = routes.get(route);
    function send(code, content, type = 'text/plain') {
      res.writeHead(code, {
        'Cache-Control': 'no-store',
        'Content-Type': type + '; charset=utf-8',
        'Content-Security-Policy': name === 'runner.js' ? workerPolicy : name === 'surface.html' ? surfacePolicy :
          name?.startsWith('../tools/glass/') ? glassPolicy : pagePolicy,
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': name === 'surface.html' ? 'SAMEORIGIN' : 'DENY'
      });
      res.end(content);
    }
    const { origin, 'sec-fetch-site': site } = req.headers;
    if (req.headersDistinct.host?.length !== 1 || req.headers.host !== host ||
        (origin !== undefined && origin !== 'http://' + host) ||
        (site !== undefined && !['same-origin', 'none'].includes(site))) return send(403, 'Forbidden');
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Read only');
    // Read package and mocks together so edits to endpoint permissions cannot leave stale rules.
    // Normal package downloads never contain fixtures. The book has neither project route.
    const preview = route === '/project.preview.json';
    if (loadPackage && (preview || route === '/project.lumina.json')) {
      if (preview && req.headers['x-lumina-preview'] !== '1') return send(403, 'Forbidden');
      try {
        // Only preview polls use this hint. A package download always re-reads and validates every input.
        const tag = preview && revision ? '"' + revision() + '"' : null;
        if (tag && req.headers['if-none-match'] === tag) return send(304);
        const project = await loadPackage();
        const result = preview ? { project, fixtures: loadFixtures ? await loadFixtures(project) : null } : project;
        if (tag) res.setHeader('ETag', tag);
        return send(200, JSON.stringify(result), mime.json);
      } catch (error) {
        return send(422, JSON.stringify({ error: error.message }), mime.json);
      }
    }
    if (name) {
      try {
        const data = await readAsset(name);
        if (data) return send(200, data, mime[name.split('.').at(-1)]);
      } catch {
        // Missing asset. Keep local paths out of HTTP responses.
      }
    }
    send(404, 'Not found');
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      host = '127.0.0.1:' + server.address().port;
      server.off('error', reject);
      resolve();
    });
  });
  return { server, url: 'http://' + host + '/' };
}
