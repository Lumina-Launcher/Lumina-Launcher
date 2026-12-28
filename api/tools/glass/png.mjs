// MIT · Local indexed PNG export. No network, native modules or external codecs.
const byte = v => Math.max(0, Math.min(255, Math.round(v)));
const u32 = value => Uint8Array.of(value >>> 24, value >>> 16, value >>> 8, value);
function chunk(type, bytes) {
  const tag = new TextEncoder().encode(type);
  let crc = -1;
  for (const data of [tag, bytes]) for (const value of data) {
    crc ^= value;
    for (let i = 0; i < 8; ++i) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return [u32(bytes.length), tag, bytes, u32(~crc)];
}

// Cluster in premultiplied RGBA, so transparent corners do not create a dark rim.
function paletteOf(pixels) {
  const colors = [], lookup = new Map(), slots = new Uint32Array(pixels.length / 4);
  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i+3], r = byte(pixels[i]*a/255), g = byte(pixels[i+1]*a/255), b = byte(pixels[i+2]*a/255);
    const key = a === 255 ? ((r >> 3) << 11) + ((g >> 2) << 5) + (b >> 3)
      : 65536 + a*16777216 + r*65536 + g*256 + b;
    let index = lookup.get(key);
    if (index === undefined) {
      index = colors.length;
      lookup.set(key, index);
      colors.push({ value:[0,0,0,a], count:0, cluster:0 });
    }
    const p = colors[index];
    p.value[0] += r;
    p.value[1] += g;
    p.value[2] += b;
    p.count++;
    slots[i/4] = index;
  }
  for (const p of colors) for (let c = 0; c < 3; c++) p.value[c] /= p.count;

  const weights = [.98, 1.37, .65, 1.08];
  function box(rows) {
    const sums = [0,0,0,0], squares = [0,0,0,0];
    let count = 0;
    for (const i of rows) {
      const p = colors[i];
      count += p.count;
      for (let c = 0; c < 4; c++) {
        sums[c] += p.value[c] * p.count;
        squares[c] += p.value[c] ** 2 * p.count;
      }
    }
    const mean = sums.map(x => x/count);
    const variance = squares.map((s,c) => (s/count - mean[c]**2)*weights[c]);
    const spread = Math.max(...variance);
    return { rows, mean, axis:variance.indexOf(spread), score:spread * count**.72 };
  }

  const boxes = [box(colors.map((_,i) => i))];
  while (boxes.length < 256) {
    let best = 0;
    for (let i = 1; i < boxes.length; i++) if (boxes[i].score > boxes[best].score) best = i;
    if (boxes[best].score <= 1e-5) break;
    const { rows, axis, mean } = boxes[best], a = [], b = [];
    for (const i of rows) (colors[i].value[axis] < mean[axis] ? a : b).push(i);
    if (!a.length || !b.length) break;
    boxes[best] = box(a);
    boxes.push(box(b));
  }

  // Two refinement passes keep specular highlights clean at a low color count.
  let palette = boxes.map(b => b.mean);
  for (let pass = 0; pass < 3; pass++) {
    const sums = palette.map(() => [0,0,0,0,0]);
    for (const p of colors) {
      const a = p.value;
      let distance = Infinity;
      for (let i = 0; i < palette.length; i++) {
        const b = palette[i];
        const d = .98*(a[0]-b[0])**2 + 1.37*(a[1]-b[1])**2 + .65*(a[2]-b[2])**2 + 1.08*(a[3]-b[3])**2;
        if (d < distance) { distance = d; p.cluster = i; }
      }
      const sum = sums[p.cluster];
      for (let c = 0; c < 4; c++) sum[c] += a[c]*p.count;
      sum[4] += p.count;
    }
    if (pass < 2) palette = palette.map((p,i) => sums[i][4] ? p.map((_,c) => sums[i][c]/sums[i][4]) : p);
  }
  return {
    rgb: Uint8Array.from(palette.flatMap(([r,g,b,a]) => a < 1 ? [0,0,0] : [r,g,b].map(v => byte(v*255/a)))),
    alpha: Uint8Array.from(palette.map(p => byte(p[3]))),
    indices: Uint8Array.from(slots, i => colors[i].cluster)
  };
}

export async function encodePng({ width, height, data }) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
      width > 1920 || height > 1200 || width*height > 1080*680 || data.length !== width*height*4)
    throw Error("Invalid PNG dimensions");
  // Only fully opaque backgrounds may use the larger palette budget.
  if (width * height > 1024 * 240) {
    for (let i = 3; i < data.length; i += 4) if (data[i] !== 255) throw Error("Expected an opaque background");
  }
  const { rgb, alpha, indices } = paletteOf(data);
  const rows = new Uint8Array((width+1)*height);
  for (let y = 0; y < height; y++) rows.set(indices.subarray(y*width,(y+1)*width), y*(width+1)+1);
  const stream = new Blob([rows]).stream().pipeThrough(new CompressionStream("deflate"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  const header = new Uint8Array([...u32(width), ...u32(height), 8, 3, 0, 0, 0]);
  return new Blob([
    Uint8Array.of(137,80,78,71,13,10,26,10), ...chunk("IHDR",header),
    ...chunk("PLTE",rgb), ...chunk("tRNS",alpha), ...chunk("IDAT",bytes), ...chunk("IEND",new Uint8Array())
  ], { type:"image/png" });
}
