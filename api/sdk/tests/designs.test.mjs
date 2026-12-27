import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Script } from 'node:vm';

const source = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
// Evaluate only these two trusted SDK sources, never a project or package.
const { createDesigns, createLumina } = new Script('(function(){\n' + source('designs.js') + '\n' +
  source('runtime.js') + '\nreturn {createDesigns,createLumina};\n})()').runInThisContext();
const { html, screen } = createDesigns('Garden');

test('tagged templates escape text and attributes while permitting nested fragments and arrays', () => {
  const caption = '<b>"Garden" & Friends</b>';
  const value = 'a" data-action="unwanted';
  const parts = [null, false, undefined, 0, html`<i>${caption}</i>`, [[' & ']]];
  const view = screen(html`<div title="${value}">${parts}${html.button('open', 'Open')}</div>`);
  assert.deepEqual(Object.keys(view).sort(), ['actions', 'html', 'inputs', 'title']);
  assert.deepEqual(view.actions, ['open']);
  assert.equal(view.title, 'Garden');
  assert.match(view.html, /title="a&quot; data-action=&quot;unwanted"/);
  assert.match(view.html, /0<i>&lt;b&gt;&quot;Garden&quot; &amp; Friends&lt;\/b&gt;<\/i> &amp;/);
  assert.throws(() => html`<div title=${value}>Hello</div>`, /quote dynamic attributes/);
  assert.throws(() => html`<${'strong'}>Hi</strong>`, /quote dynamic attributes/);
  assert.throws(() => html`<span title="${html`<b>Hi</b>`}"></span>`, /expected text/);
  assert.throws(() => screen('<b>Untrusted</b>'), /invalid_view/);
  assert.throws(() => screen({ html: '<b>Untrusted</b>' }), /invalid_view/);
});

test('button values, unique fields, custom actions and page changes', () => {
  const view = screen(html.stack([
    html.header('Room', 'Choose a server', html.button('play', [html.icon('play'), 'Join'], { value: 'A', variant: 'primary' })),
    html.tabs([{ id: 'lobby', label: 'Lobby' }, { id: 'friends', label: 'Friends' }], 'lobby'),
    html`<button data-action="play" data-value="B">Join B</button>`,
    html.field('Name', html.input('nick', { action: 'enter', placeholder: 'Name' })),
    html.group('Options', html.grid([
      html.checkbox('mute', 'Mute', true), html.range('speed', 4, { min: 1, max: 8, step: 1 }),
      html.select('room', [{ value: 'x', label: 'X' }], { value: 'x' }),
      html.textarea('note', { rows: 2, value: 'a <b> \n b' })
    ])),
    html`<input name='other' data-action='enter'>`
  ]), { page: 'join', className: 'room', title: 'Join', motion: 'rise' });
  assert.deepEqual(view.inputs, ['nick', 'mute', 'speed', 'room', 'note', 'other']);
  assert.deepEqual(view.actions, ['play', 'lobby', 'friends', 'enter', 'mute', 'speed', 'room', 'note']);
  assert.match(view.html, /class="lm-screen room" data-page="join" data-motion="rise"/);
  assert.match(view.html, /value="x" selected/);
  assert.match(view.html, /a &lt;b&gt; \n b/);
  assert.equal(view.title, 'Join');
  assert.throws(() => screen(html.stack([html.input('email'), html.textarea('email')])), /duplicate_id/);
});

test('layout, table, SVG, media and chart helpers return composable markup', () => {
  const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
  const view = screen(html.split(html.card(html.list(['Friends', 'Worlds'])), html.section('Status', [
    html.table(['World', 'Players'], [['Garden', html.badge('Open', 'success')]]),
    html.row([html.metric('Players', 7, 'of 8'), html.progress('Space', 0.5), html.ring(0.785)]),
    html.callout('Preparing', html.kbd('Enter'), 'warning'),
    html.divider(),
    html.details('Data', html.code('<unsafe>'), true),
    html.figure(html.image(image, 'Logo'), 'Image'), html.avatar('AB'),
    html.svg('0 0 10 10', html.path('M1 1L8 8'), 'Line'),
    html.sparkline([5]), html.bars([-5, 5, 0])
  ])));
  assert.match(view.html, /<table>/);
  assert.match(view.html, /<code>&lt;unsafe&gt;<\/code>/);
  assert.match(view.html, /aria-label="Line"/);
  assert.match(view.html, /stroke-dasharray="78.5 100"/);
  assert.doesNotMatch(view.html, /NaN|undefined|Infinity/);
  assert.ok(Object.keys(html).length >= 25);
  assert.throws(() => html.image('https://images.example.com/a.png', 'Remote'), /invalid_argument/);
  assert.throws(() => screen(html`<img src="https://images.example.com/a.png">`), /invalid_argument/);
  assert.throws(() => html.image('data:image/svg+xml;base64,AAAA', 'Unsafe'), /invalid_argument/);
  assert.throws(() => html.icon('unknown'), /invalid_argument/);
  assert.throws(() => html.bars([]), /invalid_view/);
  assert.throws(() => html.sparkline([Infinity]), /invalid_argument/);
  assert.throws(() => html.progress('Space', 100), /invalid_argument/);
});

test('screen budgets, control IDs and non-interactive markup', () => {
  for (const id of ['0', '__proto__', 'constructor', 'prototype', 'a b', 'x'.repeat(65)]) {
    assert.throws(() => html.button(id, 'Bad'), /invalid_id/);
  }
  assert.throws(() => screen(html`<script>bad()</script>`), /unsupported tag/);
  assert.throws(() => screen(html`<div onclick="alert(1)"></div>`), /unsupported attribute/);
  assert.throws(() => screen(html`<input type="file" name="private">`), /input type/);
  assert.throws(() => screen(html`<strong data-action="unexpected">X</strong>`), /button or field/);
  assert.throws(() => screen(html`<input name="a" NAME="b">`), /duplicate attribute/);
  assert.throws(() => screen(html.stack(Array.from({ length: 65 }, (_, i) => html.input('i' + i)))), /too_large/);
  assert.throws(() => screen(html.stack(Array.from({ length: 257 }, (_, i) => html.button('b' + i, i)))), /too_large/);
  assert.throws(() => screen(html`<div>${'花'.repeat(50000)}</div>`), /too_large/);
  assert.throws(() => screen(html`<div></div>`, { unsafe: true }), /unknown option/);
  const caption = screen(html`<div>data-action="ignored" name="ignored"</div>`);
  assert.deepEqual(caption.actions, []);
  assert.deepEqual(caption.inputs, []);
});

test('runtime requires ui.webview2 and composes CSS with the full-screen result', () => {
  const input = permissions => ({
    extension: { name: 'Garden', permissions, servers: [], origins: [] }, event: { type: 'open' },
    form: {}, state: {}, storage: {}, locale: 'en', theme: 'light'
  });
  const standard = createLumina(input([]));
  assert.throws(() => standard.ui.webview2(html`<div>Outside</div>`), /permission_denied/);
  const app = createLumina(input(['ui.webview2']));
  app.ctx.styles.variables({ accent: '#20573d' });
  const name = app.ctx.motion.keyframes('rise', [{ opacity: 0 }, { opacity: 1 }]);
  app.ctx.motion.animate('.tile', name);
  const { view } = app.finish(app.ui.webview2(app.html.card('Design', 'tile')));
  assert.equal(view.title, 'Garden');
  assert.equal(view.screen.title, 'Garden');
  assert.match(view.screen.html, /class="lm-card tile"/);
  assert.match(view.css, /--accent:#20573d/);
  assert.match(view.css, /@keyframes rise/);
  assert.match(view.css, /animation:rise/);
});

test('standalone renderer has one pinned script and denies executable or external resources', () => {
  const surface = source('surface.html');
  const scripts = [...surface.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  const hash = createHash('sha256').update(scripts[0][1]).digest('base64');
  assert.ok(surface.includes("script-src 'sha256-" + hash + "';"));
  for (const constraint of ["default-src 'none'", "base-uri 'none'", "connect-src 'none'", "form-action 'none'",
    "worker-src 'none'", "object-src 'none'", "img-src data:"]) assert.ok(surface.includes(constraint));
  assert.doesNotMatch(surface, /unsafe-eval|<script\s+src=|<link\s/i);
  new Script(scripts[0][1]);
});
