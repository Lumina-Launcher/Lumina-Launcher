// Lumina API 1 · MIT. Pure JavaScript for both the isolated runtime and browser preview.
// Fragments carry no executable code. The separate renderer rebuilds an allowlisted DOM.
function createDesigns(defaultTitle) {
  'use strict';
  defaultTitle ??= 'Extension';
  const markup = new WeakMap();
  const tags = new Set(('main nav section article aside header footer div span h1 h2 h3 h4 h5 h6 p br hr ' +
    'strong em b i u s small mark code pre kbd samp sub sup blockquote q abbr cite time bdi ruby rt rp wbr ' +
    'label input textarea select option optgroup progress meter button fieldset legend output ul ol li dl dt dd ' +
    'table thead tbody tfoot tr th td caption colgroup col details summary figure figcaption img ' +
    'svg g path rect circle line polyline polygon ellipse text tspan').split(' '));
  const keys = /^[a-zA-Z][a-zA-Z0-9._:-]{0,63}$/;
  const imageURL = /^data:image\/(?:png|jpeg|webp);base64,([a-zA-Z0-9+/]+={0,2})$/;
  function checkImage(src) {
    const encoded = typeof src === 'string' && imageURL.exec(src)?.[1];
    if (!encoded || encoded.length > 98304) fail('expected embedded PNG, JPEG or WebP up to 96 KiB base64', 'invalid_argument');
  }
  const blocked = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u;
  function fail(detail, code = 'invalid_view') {
    throw Object.assign(new Error(code + ': ' + detail), { code });
  }
  function key(value) {
    if (typeof value !== 'string' || !keys.test(value) || ['constructor', 'prototype', '__proto__'].includes(value)) {
      fail(String(value).slice(0, 64), 'invalid_id');
    }
    return value;
  }
  function oneOf(value, choices, label) {
    if (!choices.includes(value)) fail(label, 'invalid_argument');
    return value;
  }
  function number(value, low, high, label) {
    if (!Number.isFinite(value) || value < low || value > high) fail(label, 'invalid_argument');
    return value;
  }
  const fraction = value => number(value, 0, 1, 'fraction');
  function primitive(value) {
    if (typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) return String(value);
    if (value == null) return '';
    fail('expected text or a number', 'invalid_argument');
  }
  function escape(value) {
    return primitive(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function part(value) {
    if (value.length > 131072) fail('HTML exceeds 128 KiB', 'too_large');
    const fragment = Object.freeze(Object.create(null));
    markup.set(fragment, value);
    return fragment;
  }
  function content(value, depth = 0) {
    if (depth > 32) fail('fragment nesting');
    if (Array.isArray(value)) return value.map(item => content(item, depth + 1)).join('');
    if (value === false || value == null) return '';
    return markup.get(value) ?? escape(value);
  }

  // Only literal markup may open a tag or an attribute. A fragment is valid in content,
  // never in an attribute. Dynamic strings never turn into markup, even when nested.
  function html(strings, ...values) {
    if (!Array.isArray(strings?.raw) || strings.length !== values.length + 1) fail('use html as a template tag');
    let result = '';
    let inside = false;
    let quote = '';
    for (let i = 0; i < strings.length; i++) {
      const literal = strings[i];
      if (typeof literal !== 'string') fail('invalid escape in template');
      result += literal;
      for (const c of literal) {
        if (quote) {
          if (c === quote) quote = '';
        } else if (c === '<') inside = true;
        else if (c === '>') inside = false;
        else if (inside && (c === '"' || c === "'")) quote = c;
      }
      if (i < values.length) {
        if (inside && !quote) fail('quote dynamic attributes');
        result += quote ? escape(values[i]) : content(values[i]);
      }
      if (result.length > 131072) fail('HTML exceeds 128 KiB', 'too_large');
    }
    if (inside || quote) fail('unclosed tag or attribute');
    return part(result);
  }

  // Read only complete quoted attributes. Do not infer actions from captions or text.
  function bindings(source) {
    const actions = new Set();
    const inputs = new Set();
    const start = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\s*/y;
    const attribute = /([a-zA-Z][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?\s*/y;
    let offset = 0;
    let count = 0;
    while ((offset = source.indexOf('<', offset)) !== -1) {
      if (source.startsWith('<!--', offset)) {
        const end = source.indexOf('-->', offset + 4);
        if (end < 0) fail('unclosed comment');
        offset = end + 3;
        continue;
      }
      start.lastIndex = offset;
      const open = start.exec(source);
      if (!open) fail('invalid tag');
      const tag = open[2].toLowerCase();
      if (!tags.has(tag)) fail('unsupported tag ' + tag);
      offset = start.lastIndex;
      const attrs = Object.create(null);
      while (source[offset] !== '>' && !source.startsWith('/>', offset)) {
        attribute.lastIndex = offset;
        const item = attribute.exec(source);
        if (!item || open[1]) fail('expected quoted attributes on ' + tag);
        const name = item[1].toLowerCase();
        if (/^on|^(href|form|srcset|srcdoc|action|formaction|xlink:href)$/i.test(name) ||
            (name === 'src' && tag !== 'img')) fail('unsupported attribute ' + name);
        if (Object.hasOwn(attrs, name)) fail('duplicate attribute ' + name);
        attrs[name] = item[2] ?? item[3] ?? '';
        offset = attribute.lastIndex;
      }
      offset += source[offset] === '/' ? 2 : 1;
      if (open[1]) continue;
      if (++count > 2048) fail('more than 2048 elements', 'too_large');
      if (tag === 'img' && 'src' in attrs) checkImage(attrs.src);
      if (tag === 'button') {
        actions.add(key(attrs['data-action']));
      } else if (['input', 'select', 'textarea'].includes(tag)) {
        if (tag === 'input') oneOf(attrs.type ?? 'text', ['text', 'search', 'number', 'tel', 'range', 'checkbox'], 'input type');
        const name = key(attrs.name);
        if (inputs.has(name)) fail(name, 'duplicate_id');
        inputs.add(name);
        actions.add(key(attrs['data-action'] ?? name));
      } else if ('data-action' in attrs) fail('use a button or field for actions');
      if (inputs.size > 64 || actions.size > 256) fail('too many controls', 'too_large');
    }
    return { actions: [...actions], inputs: [...inputs] };
  }

  function screen(fragment, options = {}) {
    if (!markup.has(fragment)) fail('return ui.webview2(html\`...\`)');
    if (!options || typeof options !== 'object' || Array.isArray(options)) fail('screen options');
    for (const field of Object.keys(options)) {
      if (!['title', 'page', 'className', 'motion'].includes(field)) fail('unknown option ' + field);
    }
    const { title = defaultTitle, page = 'main', className = '', motion = 'fade' } = options;
    if (typeof title !== 'string' || !title.trim() || [...title].length > 120 || blocked.test(title)) fail('title');
    oneOf(motion, ['none', 'fade', 'rise', 'slide'], 'motion');
    const source = '<div class="lm-screen' + (className ? ' ' + escape(className) : '') +
      '" data-page="' + key(page) + '" data-motion="' + motion + '">' + markup.get(fragment) + '</div>';
    let bytes = 0;
    for (const point of source) {
      const cp = point.codePointAt(0);
      if (cp >= 0xd800 && cp <= 0xdfff) fail('invalid Unicode');
      bytes += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
    }
    if (bytes > 131072) fail('HTML exceeds 128 KiB', 'too_large');
    if (blocked.test(source)) fail('unsupported control character');
    return { title, html: source, ...bindings(source) };
  }

  function tag(name, attrs, body) {
    let s = '<' + name;
    for (const [attr, value] of Object.entries(attrs)) {
      if (value == null || value === false) continue;
      s += ' ' + attr + (value === true ? '' : '="' + escape(value) + '"');
    }
    return part(s + '>' + (['img', 'hr', 'input'].includes(name) ? '' : content(body) + '</' + name + '>'));
  }
  const cls = (base, extra) => base + (extra ? ' ' + primitive(extra) : '');
  const box = (name, body, extra) => tag('div', { class: cls('lm-' + name, extra) }, body);
  const tone = value => 'lm-' + oneOf(value, ['normal', 'muted', 'accent', 'success', 'warning', 'danger'], 'tone');
  const stack = (items, extra) => box('stack', items, extra);
  const row = (items, extra) => box('row', items, extra);
  function button(id, label, options = {}) {
    const variant = oneOf(options.variant ?? 'secondary', ['primary', 'secondary', 'danger', 'quiet'], 'variant');
    return tag('button', {
      type: 'button', class: cls('lm-button lm-' + variant, options.className), 'data-action': key(id),
      'data-value': options.value == null ? undefined : primitive(options.value),
      disabled: !!options.disabled, title: options.title
    }, label);
  }
  function fieldAttrs(name, opts) {
    return {
      name: key(name), 'data-action': opts.action == null ? undefined : key(opts.action),
      'aria-label': opts.label, disabled: !!opts.disabled, class: opts.className
    };
  }
  const numeric = opts => ({ min: opts.min, max: opts.max, step: opts.step });
  function image(src, alt, className) {
    checkImage(src);
    return tag('img', { src, alt: primitive(alt), class: className });
  }
  function svg(viewBox, children, label) {
    return tag('svg', {
      viewBox, fill: 'none', role: label ? 'img' : undefined,
      'aria-label': label, 'aria-hidden': label ? undefined : 'true'
    }, children);
  }
  function path(d, color = 'currentColor') {
    return tag('path', { d, stroke: color, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  }
  const icons = {
    home: 'M3 10L12 3L21 10V21H15V14H9V21H3Z',
    settings: 'M3 6H7M11 6H21M3 18H14M18 18H21M9 4V8M16 16V20M3 12H10M14 12H21M12 10V14',
    plus: 'M5 12H19M12 5V19', minus: 'M5 12H19', check: 'M4 13L10 19L20 5',
    close: 'M5 5L19 19M5 19L19 5', refresh: 'M20 5V11H14M4 19V13H10M20 11A8 8 0 0 0 5 8M4 13A8 8 0 0 0 19 16',
    play: 'M6 4L20 12L6 20Z', pause: 'M8 5V19M16 5V19',
    search: 'M17 10A7 7 0 1 0 3 10A7 7 0 1 0 17 10M15 15L21 21',
    server: 'M3 4H21V10H3ZM3 14H21V20H3ZM6 7H8M6 17H8',
    users: 'M14 8A4 4 0 1 0 6 8A4 4 0 1 0 14 8M3 20C3 12 17 12 17 20M17 5Q22 8 17 11M19 15Q22 16 22 20',
    chat: 'M3 4H21V17H11L5 21V17H3ZM7 9H17M7 13H13', star: 'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',
    arrow: 'M3 12H21M14 5L21 12L14 19', download: 'M12 3V15M6 9L12 15L18 9M3 16V21H21V16',
    upload: 'M12 15V3M6 9L12 3L18 9M3 16V21H21V16', folder: 'M3 5H10L12 8H21V20H3ZM3 11H21',
    box: 'M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22',
    heart: 'M12 21L4 13C-3 5 7 0 12 7C17 0 27 5 20 13Z',
    sun: 'M17 12A5 5 0 1 0 7 12A5 5 0 1 0 17 12M12 1V3M12 21V23M1 12H3M21 12H23M4 4L5 5M19 19L20 20M20 4L19 5M5 19L4 20',
    moon: 'M10 3A9 9 0 0 0 21 14A9.3 9.3 0 1 1 10 3Z',
    menu: 'M4 6H20M4 12H20M4 18H20', trash: 'M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',
    bell: 'M5 10C5 1 19 1 19 10V14L21 17H3L5 14ZM10 20Q12 22 14 20'
  };
  function series(values) {
    if (!Array.isArray(values) || values.length < 1 || values.length > 256) fail('expected 1–256 data points');
    return values.map(v => number(v, -1e12, 1e12, 'chart value'));
  }
  const round = v => Math.round(v * 100) / 100;
  Object.assign(html, {
    stack, row, button, image, svg, path,
    grid: (items, columns = 2, extra) => box('grid lm-cols-' + oneOf(columns, [1, 2, 3, 4, 5, 6], 'columns'), items, extra),
    split: (sidebar, body, extra) => box('split', [box('side', sidebar), box('body', body)], extra),
    card: (body, extra) => box('card', body, extra),
    header: (title, subtitle, actions) => tag('header', { class: 'lm-header' }, [
      box('titles', [tag('h1', {}, title), subtitle != null && tag('p', { class: 'lm-muted' }, subtitle)]),
      actions != null && row(actions)
    ]),
    section: (title, body, extra) => tag('section', { class: cls('lm-stack', extra) }, [tag('h2', {}, title), body]),
    tabs: (items, active) => tag('nav', { class: 'lm-tabs' }, items.map(item =>
      tag('button', { type: 'button', 'data-action': key(item.id), disabled: !!item.disabled,
        'aria-current': active === item.id ? 'page' : undefined }, item.label))),
    details: (summary, body, open = false) => tag('details', { open }, [tag('summary', {}, summary), body]),
    list: (items, ordered = false) => tag(ordered ? 'ol' : 'ul', {}, items.map(item => tag('li', {}, item))),
    table: (headers, rows) => box('table', tag('table', {}, [
      tag('thead', {}, tag('tr', {}, headers.map(v => tag('th', { scope: 'col' }, v)))),
      tag('tbody', {}, rows.map(cells => tag('tr', {}, cells.map(v => tag('td', {}, v)))))
    ])),
    metric: (label, value, hint) => box('metric', [tag('span', {}, label), tag('strong', {}, value), hint != null && tag('small', {}, hint)]),
    badge: (label, color = 'accent') => tag('span', { class: 'lm-badge ' + tone(color) }, label),
    callout: (title, body, color = 'normal') => box('callout', [tag('strong', {}, title), box('message', body)], tone(color)),
    progress: (label, value) => tag('label', { class: 'lm-field' }, [label, tag('progress', { value: fraction(value), max: 1 })]),
    code: text => tag('pre', {}, tag('code', {}, primitive(text))),
    kbd: text => tag('kbd', {}, primitive(text)),
    divider: () => tag('hr', {}),
    field: (label, control, hint) => tag('label', { class: 'lm-field' }, [label, control, hint != null && tag('small', {}, hint)]),
    group: (legend, body) => tag('fieldset', {}, [tag('legend', {}, legend), body]),
    input: (name, opts = {}) => tag('input', {
      ...fieldAttrs(name, opts), type: oneOf(opts.type ?? 'text', ['text', 'number', 'search', 'tel'], 'input type'),
      placeholder: opts.placeholder, value: opts.value, ...numeric(opts)
    }),
    textarea: (name, opts = {}) => tag('textarea', {
      ...fieldAttrs(name, opts), placeholder: opts.placeholder, rows: number(opts.rows ?? 3, 1, 20, 'rows')
    }, primitive(opts.value)),
    select: (name, items, opts = {}) => tag('select', fieldAttrs(name, opts), items.map(item => tag('option', {
      value: primitive(item.value), disabled: !!item.disabled, selected: opts.value != null && String(opts.value) === String(item.value)
    }, primitive(item.label)))),
    checkbox: (name, label, checked = false, opts = {}) => tag('label', { class: 'lm-check' },
      [tag('input', { ...fieldAttrs(name, opts), type: 'checkbox', checked: !!checked }), label]),
    range: (name, value, opts = {}) => tag('input', {
      ...fieldAttrs(name, opts), ...numeric(opts), type: 'range', value: number(value, -1e12, 1e12, 'range')
    }),
    avatar: (name, src) => src ? image(src, primitive(name), 'lm-avatar') :
      tag('span', { class: 'lm-avatar', title: primitive(name) }, [...primitive(name).trim()].slice(0, 2).join('')),
    figure: (media, caption) => tag('figure', {}, [media, tag('figcaption', {}, caption)]),
    icon(name, size = 20) {
      if (!Object.hasOwn(icons, name)) fail('unknown icon', 'invalid_argument');
      return tag('svg', { viewBox: '0 0 24 24', width: number(size, 8, 96, 'size'), height: size,
        'aria-hidden': 'true', class: 'lm-icon', fill: 'none' }, path(icons[name]));
    },
    sparkline(values, label) {
      const data = series(values);
      if (data.length === 1) data.push(data[0]);
      const low = Math.min(...data), span = Math.max(...data) - low;
      const points = data.map((v, i) => round(2 + 196 * i / (data.length - 1)) + ',' +
        round(span ? 46 - 42 * ((v - low) / span) : 25)).join(' ');
      return box('chart', svg('0 0 200 50', tag('polyline', {
        points, stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'
      }), label));
    },
    bars(values, label) {
      const data = series(values);
      const low = Math.min(0, ...data), span = Math.max(0, ...data) - low || 1;
      const width = 200 / data.length;
      const baseline = 48 + 46 * low / span;
      return box('chart', svg('0 0 200 50', data.map((v, i) => tag('rect', {
        x: round((i + 0.12) * width), y: round(baseline - Math.max(v, 0) / span * 46),
        width: round(width * 0.76), height: round(Math.abs(v) / span * 46), rx: round(Math.min(2, width / 4)), fill: 'currentColor'
      })), label));
    },
    ring(value, label) {
      const p = round(100 * fraction(value));
      const base = { cx: 30, cy: 30, r: 25, stroke: 'currentColor', 'stroke-width': 5 };
      return box('ring', svg('0 0 60 60', [tag('circle', { ...base, opacity: 0.16 }),
        tag('circle', { ...base, pathLength: 100, 'stroke-dasharray': p + ' 100', transform: 'rotate(-90 30 30)' }),
        tag('text', { x: 30, y: 34, fill: 'currentColor', 'text-anchor': 'middle', 'font-size': 11 }, Math.round(p) + '%')
      ], label ?? p + '%'));
    }
  });
  return { html: Object.freeze(html), screen };
}
