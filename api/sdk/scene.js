// Lumina API 1 · MIT · native scene helpers. Pure JavaScript, no browser runtime.
function createScene(name, reducedMotion = false, form = {}, assets = {}, instances, permissions = new Set(), customWindow = false, accounts = []) {
  const styles = ['fill', 'radius', 'stroke', 'border', 'color', 'size', 'weight', 'align', 'frames'];
  const fields = ['kind', 'x', 'y', 'width', 'height', ...styles, 'text', 'id', 'enabled'];
  const poseFields = ['dx', 'dy', 'scale', 'opacity', 'angle'];
  const clear = '#00000000';
  const materials = { blur: 32, refraction: 2, range: 64, highlight: 1, shadow: 1, protection: 1, radius: 64 };
  const gestures = ['click', 'double', 'context', 'wheel', 'drag', 'key'];
  // @contract ROLES
  const ROLES = ["account","logo","instance","launch","version","statusBar"];
  const targets = [...ROLES, 'camera'];
  const grants = {
    account: [], logo: [], statusBar: [], launch: ['game.launch'],
    version: ['instances.read'], instanceIcon: ['instances.read'], art: ['catalog.read'],
    accountSlot: ['accounts.show'],
    instance: ['instances.read', 'instances.select'],
    camera: ['instances.read', 'instances.openFolder'],
    rail: ['instances.read', 'instances.select']
  };
  let instanceIds, accountIds;
  const slotOptions = ['alt', 'color', 'size', 'weight', 'align'];
  function authorize(target) {
    if (!Object.hasOwn(grants, target)) fail('part target');
    for (const permission of grants[target]) {
      // Only an authorized host supplies the instance snapshot.
      const allowed = permission === 'instances.read' ? Array.isArray(instances) : permissions.has(permission);
      if (!allowed) fail(permission, 'permission_denied');
    }
  }
  const partOptions = ['content', 'alt', 'enabled', 'color', 'size', 'weight', 'radius', 'border', 'stroke', 'fill', 'backdrop', 'frames'];
  const panelFields = ['width', 'height', 'trigger', 'placement', 'gap', 'openDelay', 'closeDelay'];
  const scrollFields = ['contentWidth', 'contentHeight', 'startX', 'startY', 'notify'];

  function fail(detail, code = 'invalid_argument') {
    throw Object.assign(new Error(code + ': ' + detail), { code });
  }
  function check(value, allowed, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) fail(label);
    for (const key of Object.keys(value)) if (!allowed.includes(key)) fail(label + '.' + key);
  }
  function number(value, min, max, label, integer = false) {
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
      fail(label + ' (' + min + '–' + max + ')');
    }
    return value;
  }
  function paint(value, opaque = false) {
    if (typeof value !== 'string' || !/^#[a-fA-F0-9]{6}(?:[a-fA-F0-9]{2})?$/.test(value) ||
        (opaque && value.length !== 7)) fail(opaque ? '#RRGGBB' : '#RRGGBB or #RRGGBBAA');
    return value;
  }
  function backdrop(value) {
    check(value, ['kind', 'tint', 'follow', ...Object.keys(materials)], 'backdrop');
    const result = {};
    for (const [key, field] of Object.entries(value)) {
      if (key === 'kind') {
        if (!['liquid', 'frosted', 'clear', 'solid'].includes(field)) fail('backdrop.kind');
      } else if (key === 'tint') paint(field);
      else if (key === 'follow') {
        if (typeof field !== 'boolean') fail('backdrop.follow');
      } else number(field, 0, materials[key], 'backdrop.' + key);
      result[key] = field;
    }
    if (!Object.keys(result).length) fail('empty backdrop');
    return result;
  }
  function caption(value, max, required) {
    if (typeof value !== 'string' || (required && !value.trim()) || value.length > max * 2 ||
        [...value].length > max || /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(value)) {
      fail('single-line text up to ' + max + ' characters');
    }
    return value;
  }
  function id(value) {
    if (typeof value !== 'string' || !/^[a-zA-Z][a-zA-Z0-9._:-]{0,63}$/.test(value) ||
        ['constructor', 'prototype', '__proto__'].includes(value)) fail('action or play key', 'invalid_id');
    return value;
  }
  // Ownership is assigned after construction. Only local content can use the
  // extended coordinates, and build() rechecks every root layer.
  const xCoord = x => number(x, -1920, 8192, 'x');
  const yCoord = y => number(y, -1200, 16384, 'y');
  const time = ms => number(ms, 0, 10000, 'milliseconds', true);
  function pose(value) {
    check(value, poseFields, 'pose');
    const { dx = 0, dy = 0, scale = 1, opacity = 1, angle = 0 } = value;
    return { dx: number(dx, -1920, 1920, 'dx'), dy: number(dy, -1200, 1200, 'dy'),
      angle: number(angle, -3600, 3600, 'angle'), scale: number(scale, 0.01, 3, 'scale'), opacity: number(opacity, 0, 1, 'opacity') };
  }
  function frame(at, value = {}) {
    return { at: time(at), ...pose(value) };
  }
  function track(frames) {
    if (!Array.isArray(frames)) fail('frames');
    if (frames.length > 64) fail('64 frames per layer', 'too_large');
    let previous = -1;
    const result = [];
    for (const item of frames) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) fail('frame');
      const { at, ...value } = item;
      const step = frame(at, value);
      if (step.at <= previous) fail('frame times must increase');
      previous = step.at;
      result.push(step);
    }
    return result;
  }
  // Only absolute, bounded geometry. No markup, URL, font or script primitives.
  const arity = { M: 2, L: 2, Q: 4, C: 6, Z: 0 };
  function pathLength(data, width, height) {
    if (typeof data !== "string" || data.length > 12288 || !data.startsWith("M ")) fail("path");
    const tokens = data.split(" ");
    let count = 0, drawing = false, open = false;
    for (let i = 0; i < tokens.length;) {
      const op = tokens[i++];
      if (!Object.hasOwn(arity, op) || (!open && op !== "M")) fail("path command");
      if (++count > 192) fail("192 path commands", "too_large");
      if (op !== "M" && op !== "Z") drawing = true;
      open = op !== "Z";
      for (let j = 0; j < arity[op]; j++) {
        const token = tokens[i++];
        if (!/^\d{1,4}(?:\.\d{1,3})?$/.test(token) || +token > (j % 2 ? height : width)) fail("path coordinates");
      }
    }
    if (!drawing) fail("empty path");
    return count;
  }
  function path(commands, x, y, w, h, opts = {}) {
    if (!Array.isArray(commands)) fail("path commands");
    if (commands.length > 192) fail("192 path commands", "too_large");
    check(opts, ['fill', 'stroke', 'border', 'frames'], 'path');
    const data = commands.map(step => {
      if (!Array.isArray(step) || typeof step[0] !== "string" ||
          !Object.hasOwn(arity, step[0]) || step.length !== arity[step[0]] + 1) fail("path step");
      return [step[0], ...step.slice(1).map((n, i) => {
        const max = i % 2 ? h : w;
        // Round to 1/1000 px, keeping fractional box edges inside the viewbox.
        return Math.min(Math.round(number(n, 0, max, "coordinate") * 1000), Math.floor(max * 1000)) / 1000;
      })].join(" ");
    }).join(" ");
    return layer("path", x, y, w, h, { ...(opts?.fill ? {} : { stroke: "#235D53", border: 2 }), ...opts }, data);
  }
  function pointsPath(points, closed, opts) {
    if (!Array.isArray(points) || points.length < (closed ? 3 : 2) || points.length > (closed ? 191 : 192)) fail("points");
    const coords = points.map(p => {
      if (!Array.isArray(p) || p.length !== 2) fail("point [x,y]");
      return [xCoord(p[0]), yCoord(p[1])];
    });
    const xs = coords.map(p => p[0]), ys = coords.map(p => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    const data = coords.map(([u, v], i) => [i ? "L" : "M", u - x, v - y]);
    if (closed) data.push(["Z"]);
    return path(data, x, y, Math.max(1, Math.max(...xs) - x), Math.max(1, Math.max(...ys) - y), opts);
  }
  const line = (x1, y1, x2, y2, opts) => pointsPath([[x1, y1], [x2, y2]], false, opts);
  const polyline = (points, opts) => pointsPath(points, false, opts);
  const polygon = (points, opts) => pointsPath(points, true, opts);
  function ellipse(cx, cy, rx, ry, opts = {}) {
    number(rx, 0.5, 960, "x radius");
    number(ry, 0.5, 600, "y radius");
    const k = 0.5522847498307936, a = 2 * rx, b = 2 * ry;
    return path([
      ["M", rx, 0], ["C", rx * (1 + k), 0, a, ry * (1 - k), a, ry],
      ["C", a, ry * (1 + k), rx * (1 + k), b, rx, b],
      ["C", rx * (1 - k), b, 0, ry * (1 + k), 0, ry],
      ["C", 0, ry * (1 - k), rx * (1 - k), 0, rx, 0], ["Z"]
    ], xCoord(cx) - rx, yCoord(cy) - ry, a, b, opts);
  }
  function star(cx, cy, outer, inner, points = 5, opts = {}) {
    number(outer, 0.5, 600, "outer radius");
    number(inner, 0, outer, "inner radius");
    number(points, 3, 95, "star points", true);
    return polygon(Array.from({ length: points * 2 }, (_, i) => {
      const a = Math.PI * i / points, r = i % 2 ? inner : outer;
      return [xCoord(cx) + r * Math.sin(a), yCoord(cy) - r * Math.cos(a)];
    }), opts);
  }
  function arc(cx, cy, r, start, sweep, opts = {}) {
    number(r, 0.5, 600, "arc radius");
    number(start, -3600, 3600, "start degrees");
    number(sweep, -360, 360, "sweep degrees");
    if (!sweep) fail("non-zero sweep");
    const n = Math.ceil(Math.abs(sweep) / 5);
    const steps = Array.from({ length: n + 1 }, (_, i) => {
      const theta = (start + sweep * i / n) * Math.PI / 180;
      return [i ? "L" : "M", r * (1 + Math.cos(theta)), r * (1 + Math.sin(theta))];
    });
    return path(steps, xCoord(cx) - r, yCoord(cy) - r, 2 * r, 2 * r, opts);
  }
  function ring(value, cx, cy, r, opts = {}) {
    number(value, 0, 1, "progress");
    check(opts, ["track", "color", "border"], "ring");
    const { track = "#CBDAD9", color = "#235D53", border = 6 } = opts;
    const layers = [ellipse(cx, cy, r, r, { stroke: paint(track), border })];
    paint(color);
    if (value) layers.push(arc(cx, cy, r, -90, value * 360, { stroke: color, border }));
    return layers;
  }
  function progress(value, x, y, w, h, opts = {}) {
    number(value, 0, 1, "progress");
    check(opts, ["track", "color", "radius"], "progress");
    const { track = "#CBDAD9", color = "#235D53", radius = h / 2 } = opts;
    const layers = [box(x, y, w, h, { fill: paint(track), radius })];
    paint(color);
    if (value) layers.push(box(x, y, Math.max(1, w * value), h, { fill: color, radius }));
    return layers;
  }
  function sparkline(values, x, y, w, h, opts) {
    if (!Array.isArray(values) || values.length < 2 || values.length > 192 || !values.every(Number.isFinite)) fail("sparkline data");
    const min = Math.min(...values), max = Math.max(...values);
    const scale = Number.isFinite(max - min) ? 1 : Math.max(Math.abs(min), Math.abs(max));
    const span = max / scale - min / scale;
    const data = values.map((v, i) => [i ? "L" : "M", w * (i / (values.length - 1)),
      min === max ? h / 2 : h * ((max / scale - v / scale) / span)]);
    return path(data, x, y, w, h, opts);
  }

  function panelOptions(value) {
    check(value, panelFields, 'popover');
    const { trigger, placement } = value;
    if (!['hover', 'click', 'context'].includes(trigger)) fail('popover.trigger');
    if (!['auto', 'top', 'bottom', 'left', 'right', 'inline'].includes(placement)) fail('popover.placement');
    return {
      width: number(value.width, 24, 1024, 'popover.width'), height: number(value.height, 20, 800, 'popover.height'),
      trigger, placement, gap: number(value.gap, 0, 24, 'popover.gap'),
      openDelay: number(value.openDelay, 0, 1500, 'popover.openDelay', true),
      closeDelay: number(value.closeDelay, 0, 2000, 'popover.closeDelay', true)
    };
  }
  const collectionFields = ['rowHeight', 'columns', 'gap', 'selection', 'selected', 'reorder', 'duration'];
  const collectionStyle = [...styles.filter(key => key !== 'align'), 'enabled'];
  const rowFields = ['id', 'label', 'detail', 'badge', 'disabled', 'accent'];
  let normalizedCollections;
  function rowId(value) {
    caption(value, 96, true);
    if (value.trim() !== value) fail('row id cannot have outer spaces');
    return value;
  }
  function rowIds(values) {
    if (!Array.isArray(values)) fail('row ids');
    const ids = new Set();
    for (const value of values) {
      if (ids.has(rowId(value))) fail(value, 'duplicate_id');
      ids.add(value);
    }
    return ids;
  }
  // Replace only visible selections or slots. Hidden rows keep their order.
  function mergeSelection(masterSelected, visibleIds, selected) {
    const previous = rowIds(masterSelected), visible = rowIds(visibleIds), next = rowIds(selected);
    for (const key of next) if (!visible.has(key)) fail('unknown visible id');
    for (const key of visible) previous.delete(key);
    return [...previous, ...next];
  }
  function mergeOrder(masterIds, order) {
    const all = rowIds(masterIds), visible = rowIds(order);
    for (const key of visible) if (!all.has(key)) fail('unknown reordered id');
    let index = 0;
    return masterIds.map(key => visible.has(key) ? order[index++] : key);
  }
  // QuickJS has no browser TextEncoder. Count UTF-8 without allocating a
  // second copy of a long text, including supplementary characters.
  function fitsBytes(value, limit) {
    if (value.length * 3 <= limit) return true;
    let bytes = value.length;
    for (let i = 0; i < value.length && bytes <= limit; i++) {
      const unit = value.charCodeAt(i);
      if (unit >= 0xd800 && unit <= 0xdbff) { bytes += 2; i++; }
      else if (unit >= 0x800) bytes += 2;
      else if (unit >= 0x80) bytes++;
    }
    return bytes <= limit;
  }
  function documentBody(value) {
    if (typeof value !== 'string') fail('document text');
    if (!fitsBytes(value, 32768)) fail('32768 UTF-8 bytes per document', 'too_large');
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(value))
      fail('document text');
    return value;
  }
  function collectionData(value) {
    if (normalizedCollections?.has(value)) return value;
    check(value, ['items', ...collectionFields], 'collection');
    const { items, rowHeight, columns, gap, selection, selected, reorder, duration } = value;
    if (!Array.isArray(items) || !items.length) fail('collection items');
    if (items.length > 2048) fail('2048 items per collection', 'too_large');
    if (!['none', 'single', 'multiple'].includes(selection) || typeof reorder !== 'boolean') fail('selection or reorder');
    if (!Array.isArray(selected) || selected.length > items.length ||
        (selection === 'none' && selected.length) || (selection === 'single' && selected.length > 1)) fail('selected');
    const ids = new Set(), chosen = rowIds(selected);
    const rows = [];
    for (const item of items) {
      check(item, rowFields, 'collection item');
      const row = { id: rowId(item.id), label: caption(item.label, 160, true) };
      if (ids.has(row.id)) fail(row.id, 'duplicate_id');
      ids.add(row.id);
      if (Object.hasOwn(item, 'detail')) row.detail = caption(item.detail, 160, false);
      if (Object.hasOwn(item, 'badge')) row.badge = caption(item.badge, 32, false);
      if (Object.hasOwn(item, 'accent')) row.accent = paint(item.accent);
      if (Object.hasOwn(item, 'disabled')) {
        if (typeof item.disabled !== 'boolean') fail('disabled');
        row.disabled = item.disabled;
      }
      if (row.disabled && chosen.has(row.id)) fail('disabled row selected');
      rows.push(Object.freeze(row));
    }
    for (const key of chosen) if (!ids.has(key)) fail('unknown selected row');
    const result = Object.freeze({
      items: Object.freeze(rows), rowHeight: number(rowHeight, 28, 128, 'rowHeight', true),
      columns: number(columns, 1, 8, 'columns', true), gap: number(gap, 0, 24, 'gap', true),
      selection, selected: Object.freeze([...chosen]), reorder, duration: number(duration, 0, 500, 'duration', true)
    });
    // Immutable rows can be shared by group(), popover() and build().
    (normalizedCollections ??= new WeakSet()).add(result);
    return result;
  }
  function collection(key, items, options) {
    check(options, ['x', 'y', 'width', 'height', ...collectionStyle, ...collectionFields], 'collection options');
    const { x, y, width, height, rowHeight = 48, columns = 1, gap = 4,
      selection = 'multiple', selected = [], reorder = false, duration = 160, ...style } = options;
    return layer('collection', x, y, width, height, {
      ...style, collection: { items, rowHeight, columns, gap, selection, selected, reorder, duration }
    }, '', id(key));
  }
  function scrollOptions(value, width, height) {
    check(value, scrollFields, 'scroll');
    if (Object.keys(value).length !== scrollFields.length || typeof value.notify !== 'boolean') fail('scroll');
    number(width, 24, 1920, 'scroll width');
    number(height, 20, 1200, 'scroll height');
    const contentWidth = number(value.contentWidth, width, 8192, 'scroll.contentWidth');
    const contentHeight = number(value.contentHeight, height, 16384, 'scroll.contentHeight');
    return {
      contentWidth, contentHeight,
      startX: number(value.startX, 0, contentWidth - width, 'scroll.startX'),
      startY: number(value.startY, 0, contentHeight - height, 'scroll.startY'),
      notify: value.notify
    };
  }
  function validate(layer) {
    const input = layer?.kind === "input", toggle = layer?.kind === "toggle";
    const artwork = layer?.kind === 'art', doc = layer?.kind === 'document';
    const sprite = layer?.kind === "image" || artwork, slider = layer?.kind === "slider";
    const zone = layer?.kind === 'zone';
    const viewport = layer?.kind === 'scroll';
    const anchor = layer?.kind === 'popover' || viewport;
    const list = layer?.kind === 'collection';
    const owned = layer != null && Object.hasOwn(layer, 'owner');
    const controls = input || toggle || slider || zone || layer?.kind === "button";
    const icon = layer?.kind === 'instanceIcon', part = layer?.kind === 'part';
    const builtin = layer?.kind === 'minecraftIcon', slot = layer?.kind === 'accountSlot';
    const hosted = part || layer?.kind === 'account';
    const glass = (hosted || layer?.kind === 'box' || layer?.kind === 'button') && Object.hasOwn(layer, 'backdrop');
    const content = slot || hosted && Object.hasOwn(layer, 'content');
    const keys = list ? [...fields, 'collection'] : input ? [...fields, "value"] : toggle ? [...fields, "checked"] :
      sprite ? [...fields, "fit", "alt"] : slider ? [...fields, "position", "steps"] :
      hosted ? [...fields, 'alt', ...(part ? ['part'] : []), ...(content ? ['content'] : []), ...(glass ? ['backdrop'] : [])] :
      slot ? [...fields, 'content', 'alt'] : (icon || builtin) ? [...fields, 'alt'] : glass ? [...fields, 'backdrop'] :
      zone ? [...fields, 'alt', 'triggers'] : anchor ? [...fields, 'alt', layer.kind] : fields;
    const allowed = owned ? [...keys, 'owner'] : keys;
    check(layer, allowed, 'layer');
    if (Object.keys(layer).length !== allowed.length || (!controls && !sprite && !icon && !hosted && !slot && !builtin && !anchor && !list && !doc && !['box', 'text', 'path'].includes(layer.kind))) fail('layer');
    if ((slot || builtin) && (layer.fill !== clear || layer.stroke !== clear || layer.border !== 0 || layer.radius !== 0 ||
        layer.enabled !== true || layer.frames?.length !== 0)) fail('hosted display style');
    if (builtin && (typeof layer.text !== 'string' || !/^mc:[a-z0-9_]{1,64}$/.test(layer.text) ||
        layer.align !== 'left' || layer.color !== '#1D2929' || layer.size !== 16 || layer.weight !== 400)) fail('Minecraft icon');
    if (slot) {
      authorize('accountSlot');
      if (!['name', 'avatar', 'full'].includes(layer.content) ||
          typeof layer.text !== 'string' || !/^acct-[a-f0-9]{32}$/.test(layer.text)) fail('account display');
      accountIds ??= new Set(accounts.map(item => item.id));
      if (!accountIds.has(layer.text)) fail('account', 'not_found');
    }
    if (doc && (layer.enabled !== true || layer.frames?.length !== 0 || layer.weight !== 400 ||
        layer.stroke !== clear || layer.border !== 0)) fail('document style');
    if (list && (layer.text !== '' || layer.align !== 'left')) fail('collection text or alignment');
    if (anchor && (layer.text !== '' || layer.enabled !== true || layer.frames?.length !== 0 ||
        layer.color !== '#1D2929' || layer.size !== 16 || layer.weight !== 400 || layer.align !== 'left')) fail(layer.kind + ' anchor');
    if (viewport && (layer.fill !== clear || layer.stroke !== clear || layer.radius !== 0 || layer.border !== 0)) fail('scroll style');
    if (owned && (anchor || layer.part === 'rail' || layer.owner === layer.id)) fail('container child');
    const instance = icon || (part && layer.part === 'instance');
    if (hosted) {
      const rail = part && layer.part === 'rail';
      if (part && !rail && !targets.includes(layer.part)) fail('part target');
      authorize(part ? layer.part : 'account');
      if (content && !['auto', 'icon', 'label', 'custom'].includes(layer.content)) fail('part content');
      if (!instance && layer.text !== '') fail('part text is host-owned');
      if (rail) {
        if (layer.width !== 52 || layer.height < 160 || content || glass || layer.alt !== '' || layer.enabled !== true ||
            layer.fill !== clear || layer.stroke !== clear || layer.radius !== 0 || layer.border !== 0 || layer.color !== '#1D2929' ||
            layer.size !== 16 || layer.weight !== 400 || layer.align !== 'left' || layer.frames?.length !== 0) fail('native rail');
      }
    }
    if (instance) {
      if (icon) authorize('instanceIcon');
      instanceIds ??= new Set(instances.map(item => item.id));
      if (!instanceIds.has(layer.text)) fail('unknown instance');
    }
    if (zone) {
      const { triggers } = layer;
      if (layer.text !== '' || layer.fill !== clear) fail('transparent zone');
      if (!Array.isArray(triggers) || !triggers.length || triggers.length > gestures.length ||
          new Set(triggers).size !== triggers.length || !Array.from(triggers).every(item => gestures.includes(item)) ||
          (triggers.includes('click') && triggers.includes('double'))) fail('zone triggers');
    }
    if (sprite) {
      if (artwork) {
        authorize('art');
        if (typeof layer.text !== 'string' || !/^art-[a-f0-9]{32}$/.test(layer.text)) fail('catalog artwork handle');
      } else if (typeof layer.text !== "string" || !Object.hasOwn(assets, layer.text)) fail("pack assets/<name>.png", "missing_asset");
      if (!["contain", "cover", "fill"].includes(layer.fit)) fail("image fit");
    }
    if (toggle && typeof layer.checked !== "boolean") fail("checked");
    if (layer.kind === "path") pathLength(layer.text, layer.width, layer.height);
    const { kind, align, enabled } = layer;
    if (typeof enabled !== 'boolean' || !['left', 'center', 'right'].includes(align)) fail('enabled or align');
    const named = controls || anchor || list || doc;
    if (!named && layer.id !== '') fail('unexpected layer id');
    if (kind === 'box' && layer.text !== '') fail('use scene.text for labels');
    return {
      kind, x: xCoord(layer.x), y: yCoord(layer.y),
      width: number(layer.width, 1, 1920, 'width'), height: number(layer.height, 1, 1200, 'height'),
      fill: paint(layer.fill), radius: number(layer.radius, 0, 600, 'radius'),
      stroke: paint(layer.stroke), border: number(layer.border, 0, 12, 'border'),
      text: kind === 'path' ? layer.text : doc ? documentBody(layer.text) :
        caption(layer.text, instance ? 255 : 200, (controls && !zone) || instance), color: paint(layer.color),
      ...(glass ? { backdrop: backdrop(layer.backdrop) } : {}),
      ...(viewport ? { scroll: scrollOptions(layer.scroll, layer.width, layer.height), alt: caption(layer.alt, 200, false) } :
        anchor ? { popover: panelOptions(layer.popover), alt: caption(layer.alt, 200, true) } : {}),
      ...(list ? { collection: collectionData(layer.collection) } : {}),
      ...(owned ? { owner: id(layer.owner) } : {}),
      ...(part ? { part: layer.part } : {}),
      ...(content ? { content: layer.content } : {}),
      ...(zone ? { triggers: [...layer.triggers], alt: caption(layer.alt, 200, true) } : {}),
      ...(input ? { value: caption(layer.value, 1024, false) } : toggle ? { checked: layer.checked } :
        slider ? { position: number(layer.position, 0, 1, "slider position"), steps: number(layer.steps, 1, 10000, "slider steps", true) } :
        sprite ? { fit: layer.fit, alt: caption(layer.alt, 200, false) } :
        icon || builtin || slot || hosted ? { alt: caption(layer.alt, 200, content && layer.content === 'custom') } : {}),
      size: number(layer.size, doc ? 9 : 8, doc ? 48 : 128, 'size'), weight: number(layer.weight, 100, 900, 'weight', true),
      align, id: named ? id(layer.id) : '', enabled, frames: track(layer.frames)
    };
  }
  function layer(kind, x, y, width, height, opts, text = '', key = '') {
    const button = kind === 'button';
    check(opts, button ? [...styles, 'enabled', 'backdrop'] : kind === 'box' ? [...styles, 'backdrop'] :
      kind === 'zone' ? ['triggers', 'alt', 'enabled', 'frames'] :
      kind === 'collection' ? [...collectionStyle, 'collection'] :
      kind === 'scroll' ? ['alt', 'scroll'] :
      kind === 'popover' ? ['alt', 'popover', 'fill', 'stroke', 'border', 'radius'] :
      kind === 'instanceIcon' ? ['alt', 'frames'] : kind === 'account' ? partOptions :
      kind === 'minecraftIcon' ? ['alt'] : kind === 'accountSlot' ? [...slotOptions, 'content'] :
      kind === 'part' ? [...partOptions, 'part'] :
      kind === "input" ? [...styles, "enabled", "value"] :
      kind === "toggle" ? [...styles, "enabled", "checked"] :
      kind === "slider" ? [...styles, "enabled", "position", "steps"] :
      kind === 'document' ? ['size', 'color', 'fill', 'radius', 'align'] :
      kind === "image" || kind === "art" ? ["fit", "alt", "frames"] : styles, 'style');
    return validate({
      kind, x, y, width, height, fill: opts.backdrop ? clear : button ? '#235D53' : kind === 'box' ? '#FFFFFF' : clear,
      radius: opts.backdrop?.radius ?? (button ? 10 : 0), stroke: clear, border: 0,
      text: Number.isFinite(text) ? String(text) : text, color: button ? '#FFFFFF' : '#1D2929',
      size: 16, weight: button ? 600 : 400, align: button ? 'center' : 'left',
      id: key, enabled: true, frames: [], ...(['instanceIcon', 'account', 'part', 'minecraftIcon', 'accountSlot'].includes(kind) ? { alt: '' } : {}), ...opts
    });
  }
  const box = (x, y, w, h, opts = {}) => layer('box', x, y, w, h, opts);
  const text = (value, x, y, w, h, opts = {}) => layer('text', x, y, w, h, opts, value);
  const button = (key, label, x, y, w, h, opts = {}) => layer('button', x, y, w, h, opts, label, id(key));
  function input(key, placeholder, x, y, w, h, opts = {}) {
    id(key);
    if (typeof placeholder !== "string") fail("placeholder");
    check(opts, [...styles, 'enabled', 'value'], 'input');
    const value = Object.hasOwn(form, key) ? form[key] : "";
    return layer("input", x, y, w, h, { value, fill: "#FFFFFF", radius: 8, stroke: "#CBDAD9",
      border: 1, ...opts }, placeholder, key);
  }
  function toggle(key, label, checked, x, y, w, h, opts = {}) {
    if (typeof label !== "string") fail("label");
    check(opts, [...styles, 'enabled'], 'toggle');
    return layer("toggle", x, y, w, h, { fill: "#FFFFFF", radius: 8,
      stroke: "#235D53", ...opts, checked }, label, id(key));
  }
  function slider(key, label, value, x, y, w, h, opts = {}) {
    if (typeof label !== "string") fail("label");
    check(opts, ["enabled", "steps", "stroke", "color", "frames"], "slider");
    const steps = number(opts.steps ?? 100, 1, 10000, "slider steps", true);
    const position = Math.round(number(value, 0, 1, "slider value") * steps) / steps;
    return layer("slider", x, y, w, h, { color: "#235D53", stroke: "#CBDAD9", ...opts, position, steps }, label, id(key));
  }
  function image(name, x, y, w, h, opts = {}) {
    check(opts, ["fit", "alt", "frames"], "image");
    if (typeof name !== "string") fail("asset name");
    return layer("image", x, y, w, h, { fit: "contain", alt: "", ...opts }, name);
  }
  function art(handle, x, y, w, h, opts = {}) {
    check(opts, ['fit', 'alt', 'frames'], 'art');
    return layer('art', x, y, w, h, { fit: 'contain', alt: '', ...opts }, handle);
  }
  function document(key, body, x, y, w, h, opts = {}) {
    if (typeof body !== 'string') fail('document text');
    return layer('document', x, y, w, h, opts, body, id(key));
  }
  function instanceIcon(instanceId, x, y, w, h, opts = {}) {
    return layer('instanceIcon', x, y, w, h, opts, caption(instanceId, 255, true));
  }
  function minecraftIcon(key, x, y, w, h, opts = {}) {
    return layer('minecraftIcon', x, y, w, h, opts, key);
  }
  function accountSlot(account, display, x, y, w, h, opts = {}) {
    check(opts, slotOptions, 'accountSlot');
    return layer('accountSlot', x, y, w, h, { ...opts, content: display }, account);
  }
  function account(x, y, w, h, opts = {}) {
    return layer('account', x, y, w, h, opts);
  }
  function part(target, x, y, w, h, opts = {}) {
    if (target === 'rail') fail('use scene.rail(x, y, height)');
    const instance = target === 'instance';
    check(opts, instance ? [...partOptions, 'instanceId'] : partOptions, 'part');
    const { instanceId, ...style } = opts;
    return layer('part', x, y, w, h, { ...style, part: target }, instance ? caption(instanceId, 255, true) : '');
  }
  function rail(x, y, height) {
    if (arguments.length !== 3) fail('scene.rail(x, y, height)');
    return layer('part', x, y, 52, height, { part: 'rail' });
  }
  function checkContainers(items, width, height) {
    let parent, children = 0, panels = 0, scrolls = 0;
    for (const item of items) {
      if (item.owner) {
        if (!parent || item.owner !== parent.id || item.owner === item.id) fail('container owner');
        const max = parent.scroll ? 128 : 32;
        if (++children > max) fail(max + ' layers per ' + parent.kind, 'too_large');
        const w = parent.scroll?.contentWidth ?? parent.popover.width;
        const h = parent.scroll?.contentHeight ?? parent.popover.height;
        if (item.x < 0 || item.y < 0 || item.x + item.width > w + 1e-4 ||
            item.y + item.height > h + 1e-4) fail(parent.kind + ' child bounds');
      } else {
        if (parent && !children) fail('empty ' + parent.kind);
        parent = item.kind === 'popover' || item.kind === 'scroll' ? item : null;
        children = 0;
        if (parent?.scroll) {
          if (++scrolls > 8) fail('8 scroll regions per scene', 'too_large');
          if (parent.width > width || parent.height > height) fail('scroll larger than scene');
        } else if (parent) {
          if (++panels > 12) fail('12 popovers per scene', 'too_large');
          if (parent.popover.width > width || parent.popover.height > height) fail('popover larger than scene');
        }
      }
    }
    if (parent && !children) fail('empty ' + parent.kind);
  }
  function withChildren(anchor, children) {
    const layers = [anchor];
    for (const child of flatten(children)) {
      if (child.owner || child.kind === 'popover' || child.kind === 'scroll' || child.part === 'rail') fail(anchor.kind + ' child');
      layers.push({ ...child, owner: anchor.id });
    }
    checkContainers(layers, 1920, 1200);
    return layers;
  }
  function scroll(key, x, y, w, h, opts) {
    check(opts, ['alt', 'layers', ...scrollFields], 'scroll');
    const { alt = '', contentWidth = w, contentHeight, startX = 0, startY = 0, notify = false } = opts;
    const anchor = layer('scroll', x, y, w, h, {
      alt, scroll: { contentWidth, contentHeight, startX, startY, notify }
    }, '', id(key));
    return withChildren(anchor, opts.layers);
  }
  function popover(key, x, y, w, h, opts) {
    check(opts, ['alt', 'layers', 'fill', 'stroke', 'border', 'radius', ...panelFields], 'popover');
    const { alt, width, height, trigger = 'hover', placement = 'auto', gap = 6, openDelay = 160, closeDelay = 240,
      fill = '#132436F5', stroke = '#FFFFFF36', border = 1, radius = 12 } = opts;
    const anchor = layer('popover', x, y, w, h, {
      alt, fill, stroke, border, radius, popover: { width, height, trigger, placement, gap, openDelay, closeDelay }
    }, '', id(key));
    return withChildren(anchor, opts.layers);
  }
  function zone(key, x, y, w, h, opts) {
    return layer('zone', x, y, w, h, opts, '', id(key));
  }
  function circle(cx, cy, r, opts = {}) {
    number(r, 0.5, 600, 'circle radius');
    check(opts, styles.filter(key => key !== 'radius'), 'circle');
    return box(xCoord(cx) - r, yCoord(cy) - r, r * 2, r * 2, { ...opts, radius: r });
  }

  // Every operation returns new data. One reusable group can appear in several positions.
  function flatten(layers) {
    const result = [];
    let visits = 0;
    function append(item, depth) {
      if (depth > 32 || ++visits > 4096) fail('layer nesting', 'too_large');
      if (item == null || item === false) return;
      if (Array.isArray(item)) {
        for (const child of item) append(child, depth + 1);
      } else {
        if (result.length >= 192) fail('192 layers', 'too_large');
        result.push(validate(item));
      }
    }
    append(layers, 0);
    return result;
  }
  function group(x, y, layers) {
    xCoord(x);
    yCoord(y);
    // Child coordinates belong to their container.
    return flatten(layers).map(item => item.owner ? item : ({ ...item, x: xCoord(item.x + x), y: yCoord(item.y + y) }));
  }
  function animate(layers, frames) {
    const keys = track(frames);
    return flatten(layers).map(item => ({ ...item, frames: keys.map(k => ({ ...k })) }));
  }
  function delay(layers, ms) {
    time(ms);
    return flatten(layers).map(item => ({
      ...item, frames: item.frames.map(step => ({ ...step, at: time(ms + step.at) }))
    }));
  }
  function stagger(groups, gap, start = 0) {
    if (!Array.isArray(groups) || groups.length > 4096) fail('stagger groups');
    time(gap);
    time(start);
    const result = [];
    let i = 0;
    for (const item of groups) {
      if (item == null || item === false) continue;
      const items = delay(item, start + i * gap);
      if (!items.length) continue;
      if (result.length + items.length > 192) fail('192 layers', 'too_large');
      result.push(...items);
      i++;
    }
    return result;
  }

  function sample(duration, draw, options = {}) {
    number(duration, 1, 10000, 'duration', true);
    if (typeof draw !== 'function') fail('sample callback');
    check(options, ['delay', 'steps', 'easing'], 'sample');
    const { delay = 0, steps = Math.min(12, duration), easing = 'linear' } = options;
    time(delay);
    time(delay + duration);
    number(steps, 1, Math.min(63, duration), 'steps', true);
    const curves = {
      linear: t => t, in: t => t ** 3, out: t => 1 - (1 - t) ** 3,
      inOut: t => t * t * (3 - 2 * t)
    };
    const ease = typeof easing === 'function' ? easing : Object.hasOwn(curves, easing) ? curves[easing] : null;
    if (typeof ease !== 'function') fail('easing');
    return Array.from({ length: steps + 1 }, (_, i) => {
      const t = number(ease(i / steps), 0, 1, 'eased progress');
      const point = draw(t);
      if (!point) fail('return a pose from sample');
      return frame(delay + Math.round(i * duration / steps), point);
    });
  }
  function tween(from, to, options = {}) {
    check(options, ['duration', 'delay', 'steps', 'easing'], 'tween');
    const a = pose(from), b = pose(to);
    const { duration = 360, easing = 'out', steps = easing === 'linear' ? 1 : Math.min(12, duration), delay = 0 } = options;
    return sample(duration, t => {
      if (t === 0) return a;
      if (t === 1) return b;
      const point = {};
      for (const key of poseFields) point[key] = a[key] + (b[key] - a[key]) * t;
      return point;
    }, { easing, steps, delay });
  }
  function sequence(...tracks) {
    const result = [];
    for (const input of tracks) {
      const next = track(input);
      if (!next.length) continue;
      const last = result.at(-1);
      if (last && poseFields.some(key => last[key] !== next[0][key])) fail('match each adjacent pose');
      if (last && next[0].at === 0) next.shift();
      if (result.length + next.length > 64) fail('64 frames per layer', 'too_large');
      for (const step of next) result.push({ ...step, at: time((last?.at ?? 0) + step.at) });
    }
    return result;
  }

  function rotate(layers, degrees) {
    number(degrees, -3600, 3600, "degrees");
    return flatten(layers).map(item => ({
      ...item, frames: (item.frames.length ? item.frames : [frame(0)]).map(step =>
        ({ ...step, angle: number(step.angle + degrees, -3600, 3600, "angle") }))
    }));
  }
  function reverse(frames) {
    const keys = track(frames);
    if (keys.length <= 1) return keys;
    const sum = keys[0].at + keys.at(-1).at;
    return keys.reverse().map(key => ({ ...key, at: sum - key.at }));
  }
  function repeat(frames, count, alternate = false) {
    const keys = track(frames);
    number(count, 1, 64, "repeat count", true);
    if (typeof alternate !== "boolean" || keys.length < 2 || keys[0].at !== 0) fail("repeat needs a track starting at zero");
    const back = alternate ? reverse(keys) : keys;
    return sequence(...Array.from({ length: count }, (_, i) => i % 2 ? back : keys));
  }
  function retime(frames, duration) {
    const keys = track(frames);
    if (keys.length < 2 || !duration) fail("retime requires at least two keys and positive duration");
    time(duration);
    const start = keys[0].at, span = keys.at(-1).at - start;
    return track(keys.map(step => ({ ...step, at: Math.round((step.at - start) / span * duration) })));
  }
  function at(frames, ms) {
    const keys = track(frames);
    number(ms, 0, 10000, "sample time");
    if (!keys.length) return pose({});
    const next = keys.findIndex(step => step.at >= ms);
    const a = next < 0 ? keys.at(-1) : keys[Math.max(0, next - 1)];
    const b = next < 0 ? a : keys[next];
    const t = a === b ? 0 : (ms - a.at) / (b.at - a.at);
    return Object.fromEntries(poseFields.map(key => [key, t === 1 ? b[key] : a[key] + t * (b[key] - a[key])]));
  }

  const controlStyles = ['radius', 'fill', 'color', 'hover', 'pressed', 'glyph'];
  const controlFields = ['role', 'x', 'y', 'width', 'height', ...controlStyles];
  function validateControl(control, width, height) {
    check(control, controlFields, 'window control');
    const { role, glyph } = control;
    if (Object.keys(control).length !== controlFields.length ||
        !['close', 'minimize', 'move'].includes(role) || !['system', 'dot', 'none'].includes(glyph)) fail('window control');
    const move = role === 'move';
    const result = {
      role, x: number(control.x, 0, width, 'frame x'), y: number(control.y, 0, height, 'frame y'),
      width: number(control.width, move ? 48 : 24, move ? width : 128, 'frame width'),
      height: number(control.height, move ? 16 : 24, move ? height : 128, 'frame height'),
      radius: number(control.radius, 0, 128, 'frame radius'), glyph,
      fill: paint(control.fill), color: paint(control.color), hover: paint(control.hover), pressed: paint(control.pressed)
    };
    if (move && (glyph !== 'none' || ![result.fill, result.color, result.hover, result.pressed]
      .every(value => value.length === 9 && value.endsWith('00')))) fail('move area must be transparent');
    if (result.x + result.width > width + 1e-4 || result.y + result.height > height + 1e-4) fail('control outside scene');
    return result;
  }
  function windowControl(role, x, y, width, height, options = {}) {
    check(options, controlStyles, 'window control');
    const move = role === 'move', close = role === 'close';
    return validateControl({
      role, x, y, width, height, radius: move ? 0 : 6, fill: clear, color: move ? clear : '#FFFFFF',
      hover: move ? clear : close ? '#C42B1C' : '#FFFFFF26', pressed: move ? clear : close ? '#A32316' : '#FFFFFF3D',
      glyph: move ? 'none' : 'system', ...options
    }, 1920, 1200);
  }
  function windowFrame(value, width, height) {
    if (!Array.isArray(value) || value.length < 2 || value.length > 8) fail('frame requires 2–8 controls', 'invalid_view');
    const result = [];
    for (const raw of value) {
      const c = validateControl(raw, width, height);
      if (result.some(r => c.x + c.width > r.x + 1e-4 && r.x + r.width > c.x + 1e-4 &&
          c.y + c.height > r.y + 1e-4 && r.y + r.height > c.y + 1e-4)) fail('overlapping window controls', 'invalid_view');
      if (c.role !== 'move' && result.some(r => r.role === c.role)) fail('duplicate window control', 'invalid_view');
      result.push(c);
    }
    for (const role of ['close', 'move']) {
      if (!result.some(r => r.role === role)) fail('missing window control ' + role, 'invalid_view');
    }
    return result;
  }
  function build(layers, options = {}) {
    check(options, ['title', 'width', 'height', 'background', 'play', 'frame', 'wallpaper'], 'scene');
    if (customWindow !== Object.hasOwn(options, 'frame'))
      fail(customWindow ? 'custom window requires frame' : 'frame needs contributes.window custom', 'invalid_view');
    const { title = name, width = 900, height = 540, background = '#F6F5F1', play = 'main', wallpaper = false } = options;
    if (typeof wallpaper !== 'boolean') fail('wallpaper');
    const items = flatten(layers);
    if (!items.length) fail('at least one layer', 'invalid_view');
    checkContainers(items, width, height);
    const ids = new Set();
    let total = 0, commands = 0, inputs = 0, backdrops = 0, zones = 0, parts = 0, rails = 0;
    let collections = 0, rows = 0, documents = 0, artwork;
    for (const item of items) {
      if (!item.owner && (item.x > 1920 || item.y > 1200)) fail('root layer coordinates');
      if (item.kind === 'path') commands += pathLength(item.text, item.width, item.height);
      if (commands > 2048) fail('2048 path commands per scene', 'too_large');
      if (item.kind === "input" && ++inputs > 64) fail('64 inputs', 'too_large');
      if (item.backdrop && ++backdrops > 24) fail('24 backdrops per scene', 'too_large');
      if (item.kind === 'zone' && ++zones > 32) fail('32 zones per scene', 'too_large');
      if ((item.kind === 'part' || item.kind === 'account') && ++parts > 32) fail('32 native parts per scene', 'too_large');
      if (item.part === 'rail' && ++rails > 1) fail('one native rail per scene', 'too_large');
      if (item.kind === 'art' && (artwork ??= new Set()).add(item.text).size > 32)
        fail('32 distinct catalog images per scene', 'too_large');
      if (item.kind === 'document' && ++documents > 8) fail('8 documents per scene', 'too_large');
      if (item.kind === 'collection') {
        if (++collections > 8 || (rows += item.collection.items.length) > 4096)
          fail('8 collections and 4096 rows per scene', 'too_large');
      }
      if (item.id) {
        if (ids.has(item.id)) fail(item.id, 'duplicate_id');
        ids.add(item.id);
      }
      if (!["box", "path", "image", "art"].includes(item.kind) && item.frames.some(f => f.angle !== 0))
        fail("angle requires a shape or an image");
      total += item.frames.length;
      if (total > 768) fail('768 frames per scene', 'too_large');
      if (reducedMotion && item.frames.length) item.frames = [{ ...item.frames.at(-1), at: 0 }];
    }
    const result = {
      title: caption(title, 120, true), width: number(width, 320, 1920, 'scene width', true),
      height: number(height, 200, 1200, 'scene height', true),
      background: paint(background, true), wallpaper, play: id(play), layers: items
    };
    if (customWindow) result.frame = windowFrame(options.frame, result.width, result.height);
    if ((collections || documents) && !fitsBytes(JSON.stringify(result), 512 * 1024))
      fail('512 KiB event output, shorten text or split into pages', 'too_large');
    return result;
  }

  const scene = Object.freeze({ box, circle, text, document, button, input, toggle, slider, image, art, instanceIcon, minecraftIcon, account, accountSlot, part, rail,
    collection, mergeSelection, mergeOrder, windowControl, popover, scroll, zone, path, line, polyline, polygon,
    ellipse, star, arc, ring, progress, sparkline, frame, group, animate, delay, stagger, sample, tween, sequence,
    rotate, reverse, repeat, retime, at });
  return { scene, build };
}
