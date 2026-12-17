// tools/media.js — O'YIN KUTUBXONASINI YIG'ISH (egasi: o'qituvchi). Buyruq: `npm run media`.
//
// Nima qiladi:
//   assets-src/rasm/<guruh>/*.png  →  public/media/atlas/<guruh>-<n>.png + .json  (Phaser "JSON Hash" atlas)
//   assets-src/rasm/effekt/*.png   →  public/media/effekt/*.png  (animatsiya lentalari, o'zgarishsiz)
//   public/media/ovoz/*.ogg        →  ro'yxatga olinadi (ovozlar tayyor holda saqlanadi)
//   → src/view/media/catalog.js    (avtomatik fayl: qaysi rasm qaysi atlasda, o'lchami, lenta kadrlari)
//
// Nega atlas: 500 ta alohida rasm — 500 ta yuklash va ekranda har rasmda "to'xtash" (WebGL partiya uziladi).
// Atlas — bir nechta katta varaq: tez yuklanadi, tez chiziladi.
//
// Yangi rasm qo'shish: PNG ni assets-src/rasm/<guruh>/ ga qo'ying (litsenziyasini MUALLIFLAR.md ga yozing),
// `npm run media` ni ishga tushiring, keyin src/view/media/library.js da ishlating. Skill: .claude/skills/oyin-dizayni.
// Hech qanday npm paket ishlatilmaydi: PNG o'qish/yozish shu faylda (Node zlib).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SRC = path.join(ROOT, 'assets-src', 'rasm');
const OUT_ATLAS = path.join(ROOT, 'public', 'media', 'atlas');
const OUT_FX = path.join(ROOT, 'public', 'media', 'effekt');
const SOUND_DIR = path.join(ROOT, 'public', 'media', 'ovoz');
const CATALOG = path.join(ROOT, 'src', 'view', 'media', 'catalog.js');

/** Atlas varag'ining eng katta tomoni (eski videokartalar ham 2048 ni ko'taradi). */
const PAGE = 2048;
/** Rasmlar orasidagi bo'shliq va chetni cho'zish (kattalashtirganda qo'shni rasm "oqib" kirmasin). */
const PAD = 2;
const EXTRUDE = 1;
const FX_GROUP = 'effekt';

// ---------- PNG ----------
function readPng(file) {
  const b = fs.readFileSync(file);
  let p = 8;
  let w = 0;
  let h = 0;
  let ct = 0;
  let pal = null;
  let trns = null;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p);
    const type = b.toString('ascii', p + 4, p + 8);
    const d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') {
      w = d.readUInt32BE(0);
      h = d.readUInt32BE(4);
      if (d[8] !== 8 || d[12] !== 0) throw new Error(`${file}: faqat 8 bit, interlace'siz PNG`);
      ct = d[9];
    } else if (type === 'PLTE') pal = d;
    else if (type === 'tRNS') trns = d;
    else if (type === 'IDAT') idat.push(d);
    else if (type === 'IEND') break;
    p += 12 + len;
  }
  const bpp = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ct];
  const stride = w * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const out = Buffer.alloc(w * h * 4);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const cur = Buffer.alloc(stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0;
      const up = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      let v = row[i];
      if (f === 1) v += a;
      else if (f === 2) v += up;
      else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) {
        const pp = a + up - c;
        const pa = Math.abs(pp - a);
        const pb = Math.abs(pp - up);
        const pc = Math.abs(pp - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c;
      }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (ct === 6) cur.copy(out, o, x * 4, x * 4 + 4);
      else if (ct === 2) {
        out[o] = cur[x * 3];
        out[o + 1] = cur[x * 3 + 1];
        out[o + 2] = cur[x * 3 + 2];
        out[o + 3] = 255;
      } else if (ct === 3) {
        const i = cur[x];
        out[o] = pal[i * 3];
        out[o + 1] = pal[i * 3 + 1];
        out[o + 2] = pal[i * 3 + 2];
        out[o + 3] = trns && i < trns.length ? trns[i] : 255;
      } else if (ct === 0) {
        out[o] = out[o + 1] = out[o + 2] = cur[x];
        out[o + 3] = 255;
      } else {
        out[o] = out[o + 1] = out[o + 2] = cur[x * 2];
        out[o + 3] = cur[x * 2 + 1];
      }
    }
    prev = cur;
  }
  return { w, h, data: out };
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const x of buf) c = CRC_TABLE[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function writePng(file, w, h, data) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) data.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]));
}

// ---------- Joylash (javon usuli) ----------
/** Rasmlarni balandligi bo'yicha saralab, varaqlarga qatorma-qator joylaydi. */
function pack(items) {
  const sorted = [...items].sort((a, b) => b.h - a.h || b.w - a.w || a.name.localeCompare(b.name));
  const pages = [];
  let page = null;
  let x = 0;
  let y = 0;
  let rowH = 0;
  const cell = (it) => ({ w: it.w + 2 * (PAD + EXTRUDE), h: it.h + 2 * (PAD + EXTRUDE) });
  for (const it of sorted) {
    const c = cell(it);
    if (c.w > PAGE || c.h > PAGE) throw new Error(`${it.name}: ${PAGE} px dan katta`);
    if (!page || x + c.w > PAGE) {
      x = 0;
      y += rowH;
      rowH = 0;
    }
    if (!page || y + c.h > PAGE) {
      page = { items: [], w: 0, h: 0 };
      pages.push(page);
      x = 0;
      y = 0;
      rowH = 0;
    }
    page.items.push({ ...it, x: x + PAD + EXTRUDE, y: y + PAD + EXTRUDE });
    page.w = Math.max(page.w, x + c.w);
    page.h = Math.max(page.h, y + c.h);
    x += c.w;
    rowH = Math.max(rowH, c.h);
  }
  return pages;
}

/** Varaqni chizish: rasm + chetini 1 px tashqariga cho'zish (extrude). */
function render(page) {
  const W = page.w;
  const H = page.h;
  const d = Buffer.alloc(W * H * 4);
  for (const it of page.items) {
    const { w, h, data } = it.img;
    for (let yy = -EXTRUDE; yy < h + EXTRUDE; yy++) {
      const sy = Math.min(h - 1, Math.max(0, yy));
      for (let xx = -EXTRUDE; xx < w + EXTRUDE; xx++) {
        const sx = Math.min(w - 1, Math.max(0, xx));
        data.copy(d, ((it.y + yy) * W + it.x + xx) * 4, (sy * w + sx) * 4, (sy * w + sx) * 4 + 4);
      }
    }
  }
  return { W, H, d };
}

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

// ---------- Asosiy ----------
fs.mkdirSync(OUT_ATLAS, { recursive: true });
fs.mkdirSync(OUT_FX, { recursive: true });
for (const f of fs.readdirSync(OUT_ATLAS)) fs.unlinkSync(path.join(OUT_ATLAS, f));

const groups = fs.readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
const atlases = [];
const frames = {};
for (const g of groups.filter((n) => n !== FX_GROUP)) {
  const files = fs.readdirSync(path.join(SRC, g)).filter((f) => f.toLowerCase().endsWith('.png')).sort();
  const items = files.map((f) => {
    const img = readPng(path.join(SRC, g, f));
    return { name: `${g}/${f.replace(/\.png$/i, '')}`, w: img.w, h: img.h, img };
  });
  pack(items).forEach((page, n) => {
    const key = `${g}-${n}`;
    const { W, H, d } = render(page);
    writePng(path.join(OUT_ATLAS, `${key}.png`), W, H, d);
    const json = { frames: {}, meta: { app: 'tools/media.js', image: `${key}.png`, format: 'RGBA8888', size: { w: W, h: H }, scale: '1' } };
    for (const it of page.items.sort((a, b) => a.name.localeCompare(b.name))) {
      json.frames[it.name] = {
        frame: { x: it.x, y: it.y, w: it.w, h: it.h }, rotated: false, trimmed: false,
        spriteSourceSize: { x: 0, y: 0, w: it.w, h: it.h }, sourceSize: { w: it.w, h: it.h },
      };
      frames[it.name] = [key, it.w, it.h];
    }
    fs.writeFileSync(path.join(OUT_ATLAS, `${key}.json`), JSON.stringify(json));
    atlases.push(key);
    console.log(`atlas ${key}: ${page.items.length} rasm, ${W}x${H}`);
  });
}

// Effekt lentalari: kvadrat kadrlar (kadr balandligi = lenta balandligi)
const sheets = {};
for (const f of fs.readdirSync(path.join(SRC, FX_GROUP)).filter((n) => n.endsWith('.png')).sort()) {
  fs.copyFileSync(path.join(SRC, FX_GROUP, f), path.join(OUT_FX, f));
  const { w, h } = pngSize(path.join(SRC, FX_GROUP, f));
  const name = f.replace(/\.png$/, '');
  const fw = name.startsWith('rocket_') ? 12 : h; // raketa alangasi kadri tor (12×48)
  sheets[name] = [fw, h, Math.round(w / fw)];
}

const sounds = fs.readdirSync(SOUND_DIR).filter((f) => f.endsWith('.ogg')).map((f) => f.replace(/\.ogg$/, '')).sort();

const lines = [
  "// catalog.js — AVTOMATIK FAYL: `npm run media` yozadi (tools/media.js). Qo'lda o'zgartirmang.",
  "// Kutubxonada nima borligi: atlaslar, har rasmning atlasi va o'lchami, effekt lentalari, ovoz fayllari.",
  '',
  `export const ATLASES = Object.freeze(${JSON.stringify(atlases)});`,
  '',
  '/** Rasm: \'guruh/nom\' → [atlas kaliti, eni, bo\'yi] (asl o\'lcham, px). */',
  'export const FRAMES = Object.freeze({',
  ...Object.entries(frames).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`),
  '});',
  '',
  '/** Effekt lentasi: nom → [kadr eni, kadr bo\'yi, kadrlar soni]. */',
  'export const SHEETS = Object.freeze({',
  ...Object.entries(sheets).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`),
  '});',
  '',
  '/** Ovoz fayllari (public/media/ovoz/<nom>.ogg va .mp3). */',
  `export const SOUND_FILES = Object.freeze(${JSON.stringify(sounds)});`,
  '',
];
fs.mkdirSync(path.dirname(CATALOG), { recursive: true });
fs.writeFileSync(CATALOG, lines.join('\n'));
console.log(`catalog: ${Object.keys(frames).length} rasm, ${Object.keys(sheets).length} lenta, ${sounds.length} ovoz`);
