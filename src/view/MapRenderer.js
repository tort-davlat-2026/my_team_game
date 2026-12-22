// MapRenderer.js — xaritani chizish: o't, qumli qirg'oq, ko'l, o'rmon, quduqlar, baza hududlari, bezaklar (egasi: Savron).
// Faqat ko'rinish: o'yin qoidalariga ta'sir qilmaydi. "Tasodif" — plitka koordinatasidan xesh (bir xil urug'da bir xil ko'rinish).
import {
  MAP_TILES, TILE_SIZE, BASE_SIZE, TERRAIN, COLORS, WELL_CAPTURE_SECONDS, TICKS_PER_SECOND, MAP_CONFIG, MAP_STYLE,
} from '../sim/core/constants.js';
import { colorToNumber, drawWithZona } from '../countries/index.js';
import { drawRoadLines, paintRoads } from './roads.js';
import { FRAMES } from './media/catalog.js';
import { DESIGN } from './media/library.js';

/**
 * Xarita kutubxona rasmlari (dizayn skill: "Yer va o'rmon"). O'tsa bo'ladigan joyga to'siqqa o'xshash narsa
 * (tosh, bochka) QO'YILMAYDI — o'yinchi adashmasin; faqat tekis iz (tuproq dog'i).
 */
const GROUND = Object.freeze({
  GRASS: 'yer/sand',
  GRASS_VARIANTS: Object.freeze(['yer/dirt_002', 'yer/grass_02']),
  SAND: 'yer/sand',
  DIRT: Object.freeze(['yer/dirt_001', 'yer/dirt_002']),
  TREES: Object.freeze(['daraxt/tree_01', 'daraxt/tree_03', 'daraxt/tree_04', 'daraxt/tree_05', 'daraxt/tree_07', 'daraxt/tree_10',
    'daraxt/tree_15', 'daraxt/tree_17', 'daraxt/tree_19', 'daraxt/tree_21', 'daraxt/tree_23', 'daraxt/tree_25', 'daraxt/tree_28',
    'daraxt/tree_30', 'daraxt/tree_40', 'daraxt/tree_47', 'daraxt/tree_48', 'daraxt/tree_52']),
  TREE_PX: 46, // daraxt toji o'rtacha (dunyo px) — plitkadan biroz katta, o'rmon yaxlit ko'rinsin
  TREE_JITTER: 7,
  VARIANT_EVERY: 7, // har ~7-plitkada o't varianti dog'i
  DIRT_EVERY: 113, // har ~113-plitkada tuproq dog'i (ko'p bo'lsa — naqsh sezilib qoladi)
  SHORE_TILES: 1, // suv atrofida qum (plitka)
});

/** Plitka koordinatasidan barqaror "tasodif" (0..2^32). */
function tileHash(tx, ty, salt = 0) {
  let h = (tx * 73856093) ^ (ty * 19349663) ^ (salt * 83492791);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
}

// Relyef teksturasi yarim o'lchamda chiziladi va 2 baravar kattalashtiriladi (xotira tejaladi)
const TEX_SCALE = 2;
const T = TILE_SIZE / TEX_SCALE; // teksturadagi 1 plitka (px)

// 4 yo'nalish
const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** (x, y, salt) → 0..1 oralig'idagi son (xesh). Math.random ishlatilmaydi. */
function hash01(x, y, salt) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(salt | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Silliq shovqin (value noise): o'tdagi katta dog'lar uchun. */
function smoothNoise(x, y, scale, salt) {
  const fx = x / scale;
  const fy = y / scale;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const sx = fx - x0;
  const sy = fy - y0;
  const u = sx * sx * (3 - 2 * sx);
  const v = sy * sy * (3 - 2 * sy);
  const a = hash01(x0, y0, salt);
  const b = hash01(x0 + 1, y0, salt);
  const c = hash01(x0, y0 + 1, salt);
  const d = hash01(x0 + 1, y0 + 1, salt);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

/** Ikki rang orasida aralashtirish (t: 0..1). */
function mixColor(c1, c2, t) {
  const ch = (c, s) => (c >> s) & 255;
  const r = ch(c1, 16) + (ch(c2, 16) - ch(c1, 16)) * t;
  const g = ch(c1, 8) + (ch(c2, 8) - ch(c1, 8)) * t;
  const b = ch(c1, 0) + (ch(c2, 0) - ch(c1, 0)) * t;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
}

/**
 * Davlat emblemini chizadi (HUD, minimap ham ishlatishi mumkin).
 * @param {Phaser.GameObjects.Graphics} g
 * @param {'star'|'shield'|'crown'|'cotton'|'circle'} emblem
 * @param {number} x markaz
 * @param {number} y markaz
 * @param {number} size — taxminiy diametr (px)
 * @param {number} color — 0xRRGGBB
 */
export function drawEmblem(g, emblem, x, y, size, color) {
  const r = size / 2;
  g.fillStyle(color, 1);
  switch (emblem) {
    case 'star': {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.42;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        pts.push({ x: x + Math.cos(a) * rad, y: y + Math.sin(a) * rad });
      }
      g.fillPoints(pts, true);
      break;
    }
    case 'shield':
      g.fillRect(x - r * 0.8, y - r, r * 1.6, r * 1.1);
      g.fillTriangle(x - r * 0.8, y + r * 0.1, x + r * 0.8, y + r * 0.1, x, y + r);
      break;
    case 'crown':
      g.fillRect(x - r, y, r * 2, r * 0.7);
      g.fillTriangle(x - r, y, x - r * 0.6, y, x - r * 0.8, y - r * 0.8);
      g.fillTriangle(x - r * 0.3, y, x + r * 0.3, y, x, y - r);
      g.fillTriangle(x + r * 0.6, y, x + r, y, x + r * 0.8, y - r * 0.8);
      break;
    case 'cotton': {
      // Paxta guli: 5 oq doira, yashil markaz
      g.fillStyle(0xffffff, 1);
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        g.fillCircle(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.42);
      }
      g.fillStyle(color, 1);
      g.fillCircle(x, y, r * 0.3);
      break;
    }
    default:
      g.fillCircle(x, y, r);
  }
}

export class MapRenderer {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} ctx — GameScene.ctx (world, worldLayer)
   */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.world = ctx.world;
    this.salt = this.world.seed | 0;

    this.waterDepth = this.computeWaterDepth();
    this.baseOwnerAt = this.computeBaseOwners();

    this.trees = [];
    this.terrainImage = (ctx.media?.ready && this.createLibraryTerrain()) || this.createTerrain();
    ctx.worldLayer.add(this.terrainImage);
    if (ctx.media?.ready) this.plantTrees();

    // Suvdagi yaltirash (har kadr qayta chiziladi, juda yengil)
    this.sparkles = this.collectSparkles();
    this.waterFxG = scene.add.graphics();
    ctx.worldLayer.add(this.waterFxG);

    this.staticG = scene.add.graphics();
    ctx.worldLayer.add(this.staticG);
    if (!ctx.media?.ready) drawRoadLines(this.staticG, this.world.roads, TILE_SIZE);
    this.drawMapFrame(this.staticG);
    // Zona chizig'i o'qituvchining xarita rejasiga bog'liq (Generals'dagidek — chiziqsiz)
    if (MAP_CONFIG.zoneBorders) this.drawBaseBorders(this.staticG);
    this.drawDecor(this.staticG);

    // Davlat bayroqlari: baza burchaklarida, shamolda hilpiraydi (har kadr)
    this.banners = this.collectBanners();
    this.bannersG = scene.add.graphics();
    ctx.worldLayer.add(this.bannersG);

    // Har baza ustida davlat nomi (zoom'da ham o'qiladi)
    this.nameTexts = this.createNameLabels();

    // Quduq yonib-o'chishi (har kadr) va quduqlarning o'zi (o'zgarganda)
    this.wellGlowG = scene.add.graphics();
    ctx.worldLayer.add(this.wellGlowG);
    this.wellsG = scene.add.graphics();
    ctx.worldLayer.add(this.wellsG);
    this.wellsSignature = '';
    this.drawWells();
  }

  /** Davlat asosiy rangi (son). */
  countryColor(id, which = 'primary') {
    const cfg = this.world.countries[id]?.config;
    return cfg ? colorToNumber(cfg.colors[which]) : COLORS.WELL_NEUTRAL;
  }

  /** Har suv plitkasi uchun qirg'oqdan chuqurlik (plitka): BFS qirg'oqdan ichkariga. Suv emas — -1. */
  computeWaterDepth() {
    const grid = this.world.grid;
    const depth = new Int16Array(MAP_TILES * MAP_TILES).fill(-1);
    const queue = [];
    for (let ty = 0; ty < MAP_TILES; ty++) {
      for (let tx = 0; tx < MAP_TILES; tx++) {
        if (grid.terrainAt(tx, ty) !== TERRAIN.WATER) continue;
        const shore = DIR4.some(([dx, dy]) => {
          const t = grid.terrainAt(tx + dx, ty + dy);
          return t !== TERRAIN.WATER && t !== -1;
        });
        if (shore) {
          depth[ty * MAP_TILES + tx] = 0;
          queue.push(tx, ty);
        }
      }
    }
    for (let i = 0; i < queue.length; i += 2) {
      const tx = queue[i];
      const ty = queue[i + 1];
      const d = depth[ty * MAP_TILES + tx];
      for (const [dx, dy] of DIR4) {
        const nx = tx + dx;
        const ny = ty + dy;
        if (grid.terrainAt(nx, ny) !== TERRAIN.WATER || depth[ny * MAP_TILES + nx] !== -1) continue;
        depth[ny * MAP_TILES + nx] = d + 1;
        queue.push(nx, ny);
      }
    }
    return depth;
  }

  /** Har plitka qaysi davlat bazasi ichida (yoki null). */
  computeBaseOwners() {
    const grid = this.world.grid;
    const owners = new Array(MAP_TILES * MAP_TILES).fill(null);
    for (const id of Object.keys(this.world.countries)) {
      const o = grid.baseOrigin(id);
      for (let y = o.ty; y < o.ty + BASE_SIZE; y++) {
        for (let x = o.tx; x < o.tx + BASE_SIZE; x++) owners[y * MAP_TILES + x] = id;
      }
    }
    return owners;
  }

  /** Relyefni bir marta teksturaga chizadi: o't, qirg'oq qumi, ko'l, o'rmon. */
  createTerrain() {
    const scene = this.scene;
    const grid = this.world.grid;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const S = this.salt;
    const forest = [];

    // 1-o'tish: yer qatlami. Har plitka SUB × SUB kichik katakka bo'linadi — rang dog'lari silliq o'tadi
    const SUB = MAP_STYLE.GROUND_SUBDIV;
    const c = T / SUB;
    for (let ty = 0; ty < MAP_TILES; ty++) {
      for (let tx = 0; tx < MAP_TILES; tx++) {
        const t = grid.terrainAt(tx, ty);
        const inBase = Boolean(this.baseOwnerAt[ty * MAP_TILES + tx]);
        for (let sy = 0; sy < SUB; sy++) {
          for (let sx = 0; sx < SUB; sx++) {
            const px = tx + (sx + 0.5) / SUB;
            const py = ty + (sy + 0.5) / SUB;
            const n = smoothNoise(px, py, MAP_STYLE.NOISE_SCALE_TILES, S) * 0.85 + hash01(tx * SUB + sx, ty * SUB + sy, S + 1) * 0.15;
            let ground = mixColor(0x987044, 0xd7b071, n);
            if (inBase) ground = mixColor(ground, COLORS.BASE_GROUND, MAP_STYLE.BASE_GROUND_MIX);
            if (t === TERRAIN.FOREST) ground = mixColor(ground, COLORS.FOREST_FLOOR, MAP_STYLE.FOREST_FLOOR_MIX);
            g.fillStyle(ground, 1);
            g.fillRect(tx * T + sx * c, ty * T + sy * c, c, c);
          }
        }
        if (t === TERRAIN.FOREST) forest.push(tx, ty);
        else if (t === TERRAIN.GRASS) this.drawGrassDetail(g, tx, ty, tx * T, ty * T);
      }
    }

    // Ko'l: plitkalar ustiga yumaloq "dog'lar" — qirralar silliq bo'ladi (qum → ko'pik → sayoz → chuqur)
    this.drawLake(g);

    // 2-o'tish: daraxtlar (yuqoridan pastga — pastdagisi oldinda ko'rinadi)
    for (let i = 0; i < forest.length; i += 2) this.drawTrees(g, forest[i], forest[i + 1]);

    const key = 'terrain';
    if (scene.textures.exists(key)) scene.textures.remove(key);
    g.generateTexture(key, MAP_TILES * T, MAP_TILES * T);
    g.destroy();
    return scene.add.image(0, 0, key).setOrigin(0, 0).setScale(TEX_SCALE);
  }

  /** Atlas rasmini alohida canvas'ga (naqsh uchun). */
  frameCanvas(id, scale = 1) {
    const f = FRAMES[id];
    const fr = this.scene.textures.getFrame(f[0], id);
    const c = document.createElement('canvas');
    c.width = Math.round(f[1] * scale);
    c.height = Math.round(f[2] * scale);
    c.getContext('2d').drawImage(fr.source.image, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, c.width, c.height);
    return c;
  }

  /**
   * Kutubxona yeri: o't teksturasi (yarim o'lchamda chiziladi, 2 baravar kattalashadi), o't variantlari dog'lari,
   * qirg'oqda qum, suv — chuqurlik rangi, o'rmon tagi — to'q o't. Daraxtlar alohida (plantTrees).
   */
  createLibraryTerrain() {
    const scene = this.scene;
    const grid = this.world.grid;
    const key = 'terrain';
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const size = MAP_TILES * T;
    const ct = scene.textures.createCanvas(key, size, size);
    const c = ct.getContext();
    const k = 1 / TEX_SCALE;
    c.fillStyle = c.createPattern(this.frameCanvas(this.ctx.countryId === 'germany' ? 'yer/grass' : GROUND.GRASS, k), 'repeat');
    c.fillRect(0, 0, size, size);
    c.fillStyle = this.ctx.countryId === 'germany' ? 'rgba(113,111,89,0.45)' : 'rgba(182,117,42,0.24)';
    c.fillRect(0, 0, size, size);
    // O't varianti dog'i: chetlari radial gradient bilan yo'qoladi (to'rtburchak ko'rinmasin)
    const variants = GROUND.GRASS_VARIANTS.map((id) => {
      const src = this.frameCanvas(id, k);
      const d = document.createElement('canvas');
      d.width = T * 4;
      d.height = T * 4;
      const dc = d.getContext('2d');
      dc.drawImage(src, 0, 0, d.width, d.height);
      const gr = dc.createRadialGradient(T * 2, T * 2, 0, T * 2, T * 2, T * 2);
      gr.addColorStop(0, 'rgba(0,0,0,1)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      dc.globalCompositeOperation = 'destination-in';
      dc.fillStyle = gr;
      dc.fillRect(0, 0, d.width, d.height);
      return d;
    });
    const sand = c.createPattern(this.frameCanvas(GROUND.SAND, k), 'repeat');
    const dirts = GROUND.DIRT.map((id) => this.frameCanvas(id, k));
    const isWater = (tx, ty) => grid.terrainAt(tx, ty) === TERRAIN.WATER;
    for (let ty = 0; ty < MAP_TILES; ty++) {
      for (let tx = 0; tx < MAP_TILES; tx++) {
        const t = grid.terrainAt(tx, ty);
        const x = tx * T;
        const y = ty * T;
        const h = tileHash(tx, ty);
        if (t === TERRAIN.GRASS || t === TERRAIN.FOREST) {
          // O't variantlari: yumshoq dog' (yarim shaffof, aylana) — takrorlanuvchi naqsh sezilmasin
          if (h % GROUND.VARIANT_EVERY === 0) {
            c.save();
            c.globalAlpha = 0.23;
            c.drawImage(variants[(h >>> 8) % variants.length], x + T / 2 - T * 2, y + T / 2 - T * 2);
            c.restore();
          }
          if (t === TERRAIN.GRASS && h % GROUND.DIRT_EVERY === 1) {
            const d = dirts[(h >>> 9) % dirts.length];
            c.save();
            c.globalAlpha = 0.45;
            c.drawImage(d, x + T / 2 - d.width / 2, y + T / 2 - d.height / 2);
            c.restore();
          }
          if (t === TERRAIN.FOREST) {
            c.fillStyle = 'rgba(20,40,18,0.4)'; // o'rmon tagi soyali (yumaloq — to'rtburchak ko'rinmasin)
            c.beginPath();
            c.arc(x + T / 2, y + T / 2, T * 0.75, 0, Math.PI * 2);
            c.fill();
          }
        }
      }
    }
    // Suv va qirg'oq yumaloq: har suv plitkasiga aylana dog'lar (qatlamlar: qum → sayoz → chuqur), zinapoya bo'lmasin
    const waterTiles = [];
    for (let ty = 0; ty < MAP_TILES; ty++) for (let tx = 0; tx < MAP_TILES; tx++) if (isWater(tx, ty)) waterTiles.push([tx, ty]);
    const depthOf = (tx, ty) => {
      // Qirg'oqqacha masofa (0 — chetda), 3 gacha
      for (let r = 1; r <= 3; r++) {
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!isWater(tx + dx, ty + dy)) return r - 1;
      }
      return 3;
    };
    const blob = (fill, rad, filter) => {
      c.fillStyle = fill;
      c.beginPath();
      for (const [tx, ty] of waterTiles) {
        if (filter && !filter(tx, ty)) continue;
        const cx = (tx + 0.5) * T;
        const cy = (ty + 0.5) * T;
        c.moveTo(cx + rad, cy);
        c.arc(cx, cy, rad, 0, Math.PI * 2);
      }
      c.fill();
    };
    // Xiralash: aylanalar chegarasi sezilmasin (brauzer filter bermasa — oddiy chiziladi)
    c.save();
    c.filter = 'blur(2px)';
    blob(sand, T * 1.45);
    blob('rgba(120,160,150,1)', T * 0.95); // ho'l qum / sayoz chet
    blob('#3f86a0', T * 0.8);
    c.filter = 'blur(5px)'; // chuqurlik qatlamlari bir-biriga silliq o'tsin
    blob('#2f6e8e', T * 0.85, (tx, ty) => depthOf(tx, ty) >= 1);
    blob('#25597a', T * 0.85, (tx, ty) => depthOf(tx, ty) >= 2);
    blob('#1f4c6b', T * 0.85, (tx, ty) => depthOf(tx, ty) >= 3);
    c.restore();
    paintRoads(c, this.world, T);
    ct.refresh();
    return scene.add.image(0, 0, key).setOrigin(0, 0).setScale(TEX_SCALE);
  }

  /** O'rmon plitkalariga daraxtlar (har plitkaga bittasi, joyi va turi plitka xeshidan) + soyasi. */
  plantTrees() {
    const grid = this.world.grid;
    const media = this.ctx.media;
    const shadows = this.scene.add.container(0, 0);
    const crowns = this.scene.add.container(0, 0);
    for (let ty = 0; ty < MAP_TILES; ty++) {
      for (let tx = 0; tx < MAP_TILES; tx++) {
        if (grid.terrainAt(tx, ty) !== TERRAIN.FOREST) continue;
        const h = tileHash(tx, ty, 1);
        const id = GROUND.TREES[h % GROUND.TREES.length];
        const f = FRAMES[id];
        const scale = (GROUND.TREE_PX / Math.max(f[1], f[2])) * (0.85 + ((h >>> 5) % 30) / 100);
        const jx = (((h >>> 10) % 15) - 7) / 7 * GROUND.TREE_JITTER;
        const jy = (((h >>> 14) % 15) - 7) / 7 * GROUND.TREE_JITTER;
        const x = (tx + 0.5) * TILE_SIZE + jx;
        const y = (ty + 0.5) * TILE_SIZE + jy;
        const rot = ((h >>> 18) % 4) * (Math.PI / 2);
        shadows.add(this.scene.add.image(x + DESIGN.BUILDING_SHADOW_DX, y + DESIGN.BUILDING_SHADOW_DY, media.shadowTexture(id))
          .setScale(scale).setRotation(rot).setAlpha(DESIGN.SHADOW_ALPHA));
        crowns.add(this.scene.add.image(x, y, f[0], id).setScale(scale).setRotation(rot));
      }
    }
    this.ctx.worldLayer.add([shadows, crowns]);
    this.trees = [shadows, crowns];
  }

  /**
   * Ko'lni yumaloq qatlamlar bilan chizadi. Har suv plitkasi markaziga doira qo'yiladi; doiralar
   * qo'shilib silliq qirg'oq hosil qiladi. Chuqurroq plitkalar ustiga to'qroq doiralar.
   */
  drawLake(g) {
    const grid = this.world.grid;
    const water = [];
    for (let ty = 0; ty < MAP_TILES; ty++) {
      for (let tx = 0; tx < MAP_TILES; tx++) {
        if (grid.terrainAt(tx, ty) === TERRAIN.WATER) water.push(tx, ty, this.waterDepth[ty * MAP_TILES + tx]);
      }
    }
    const layer = (color, alpha, radius, minDepth) => {
      g.fillStyle(color, alpha);
      for (let i = 0; i < water.length; i += 3) {
        if (water[i + 2] < minDepth) continue;
        g.fillCircle((water[i] + 0.5) * T, (water[i + 1] + 0.5) * T, radius * T);
      }
    };
    layer(COLORS.SAND_DARK, 1, 1.45, 0); // tashqi qum
    layer(COLORS.SAND, 1, 1.25, 0);
    layer(COLORS.WATER_FOAM, 0.9, 0.95, 0); // qirg'oq ko'pigi
    const steps = MAP_STYLE.SHORE_DEPTH_TILES;
    for (let d = 0; d <= steps; d++) {
      const color = mixColor(COLORS.WATER_SHALLOW, COLORS.WATER_DEEP, d / steps);
      layer(color, 1, d === 0 ? 0.82 : 0.9, d);
    }
  }

  /** O't tolalari va gohida mayda gul. */
  drawGrassDetail(g, tx, ty, x, y) {
    const S = this.salt;
    for (let i = 0; i < MAP_STYLE.BLADES_PER_TILE; i++) {
      const bx = x + hash01(tx, ty, S + 10 + i) * (T - 2);
      const by = y + hash01(tx, ty, S + 20 + i) * (T - 3);
      g.fillStyle(hash01(tx, ty, S + 25 + i) < 0.5 ? COLORS.GRASS_BLADE_DARK : COLORS.GRASS_BLADE_LIGHT, 0.6);
      g.fillRect(bx, by, 1, 3);
    }
    if (hash01(tx, ty, S + 30) < MAP_STYLE.FLOWER_CHANCE) {
      const fx = x + T * (0.25 + hash01(tx, ty, S + 31) * 0.5);
      const fy = y + T * (0.25 + hash01(tx, ty, S + 32) * 0.5);
      g.fillStyle(hash01(tx, ty, S + 33) < 0.5 ? COLORS.FLOWER_A : COLORS.FLOWER_B, 1);
      g.fillCircle(fx, fy, 1.5);
    }
  }

  /** O'rmon plitkasidagi daraxtlar: soya, toj, yorug'lik dog'i. */
  drawTrees(g, tx, ty) {
    const S = this.salt;
    for (let i = 0; i < MAP_STYLE.TREES_PER_TILE; i++) {
      const cx = tx * T + T * (0.2 + hash01(tx, ty, S + 40 + i) * 0.6);
      const cy = ty * T + T * (0.2 + hash01(tx, ty, S + 50 + i) * 0.6);
      const r = T * (0.32 + hash01(tx, ty, S + 60 + i) * 0.16);
      const tone = hash01(tx, ty, S + 70 + i);
      g.fillStyle(COLORS.TREE_SHADOW, 0.45);
      g.fillCircle(cx + r * 0.35, cy + r * 0.4, r);
      g.fillStyle(mixColor(COLORS.FOREST_DARK, COLORS.FOREST, tone), 1);
      g.fillCircle(cx, cy, r);
      g.fillStyle(COLORS.TREE_LIGHT, 0.8);
      g.fillCircle(cx - r * 0.3, cy - r * 0.3, r * 0.45);
    }
  }

  /** Suvdagi yaltirash nuqtalari (bir marta tanlanadi). */
  collectSparkles() {
    const list = [];
    const grid = this.world.grid;
    const S = this.salt;
    for (let ty = 0; ty < MAP_TILES; ty++) {
      for (let tx = 0; tx < MAP_TILES; tx++) {
        if (grid.terrainAt(tx, ty) !== TERRAIN.WATER) continue;
        if (hash01(tx, ty, S + 80) >= MAP_STYLE.SPARKLE_CHANCE) continue;
        list.push({
          x: (tx + hash01(tx, ty, S + 81)) * TILE_SIZE,
          y: (ty + hash01(tx, ty, S + 82)) * TILE_SIZE,
          phase: hash01(tx, ty, S + 83) * Math.PI * 2,
        });
      }
    }
    return list;
  }

  /**
   * Har baza uchun 3 ta bayroq joyi: xarita markaziga qaragan burchak va unga qo'shni ikki burchak.
   * Mato doim baza ichi tomonga hilpiraydi.
   */
  collectBanners() {
    const grid = this.world.grid;
    const mapCenter = (MAP_TILES * TILE_SIZE) / 2;
    const inset = MAP_STYLE.BANNER_INSET_TILES * TILE_SIZE;
    const size = BASE_SIZE * TILE_SIZE;
    const list = [];
    for (const [id, c] of Object.entries(this.world.countries)) {
      const o = grid.baseOrigin(id);
      const left = o.tx * TILE_SIZE + inset;
      const right = o.tx * TILE_SIZE + size - inset;
      const top = o.ty * TILE_SIZE + inset;
      const bottom = o.ty * TILE_SIZE + size - inset;
      const innerX = Math.abs(right - mapCenter) < Math.abs(left - mapCenter) ? right : left;
      const outerX = innerX === right ? left : right;
      const innerY = Math.abs(bottom - mapCenter) < Math.abs(top - mapCenter) ? bottom : top;
      const outerY = innerY === bottom ? top : bottom;
      const baseCenterX = o.tx * TILE_SIZE + size / 2;
      const base = {
        primary: this.countryColor(id),
        secondary: this.countryColor(id, 'secondary'),
        emblem: c.config.emblem,
      };
      // Mato doim baza ichi tomonga hilpiraydi — chegaradan chiqmaydi
      const add = (x, y, phase) => list.push({ ...base, x, y, phase, dir: x > baseCenterX ? -1 : 1 });
      add(innerX, innerY, 0);
      add(innerX, outerY, 1.3);
      add(outerX, innerY, 2.6);
    }
    return list;
  }

  /** Bitta hilpiraydigan bayroq: soya, ustun, ikki rangli mato va emblem. */
  drawBanner(g, b, now) {
    const H = MAP_STYLE.BANNER_POLE_HEIGHT;
    const W = MAP_STYLE.BANNER_WIDTH;
    const BH = MAP_STYLE.BANNER_HEIGHT;
    const N = MAP_STYLE.BANNER_SEGMENTS;
    const A = MAP_STYLE.BANNER_WAVE_AMPLITUDE;
    const t = now * MAP_STYLE.BANNER_WAVE_SPEED + b.phase;
    const topY = b.y - H;

    // Yerdagi soya va ustun asosi
    g.fillStyle(COLORS.TREE_SHADOW, 0.35);
    g.fillEllipse(b.x + 8, b.y + 2, 26, 8);
    g.fillStyle(COLORS.BANNER_POLE, 1);
    g.fillRect(b.x - 2, topY, 4, H);
    g.fillStyle(COLORS.TREE_SHADOW, 0.5);
    g.fillRect(b.x - 5, b.y - 3, 10, 4);

    // Mato: ustundan uzoqlashgan sari to'lqin kuchayadi (ustunga mahkamlangan tomoni qimirlamaydi)
    const wave = (i) => Math.sin(t - i * (W / N) * MAP_STYLE.BANNER_WAVE_LENGTH) * A * (i / N);
    const stripe = (y0, y1, color) => {
      g.fillStyle(color, 1);
      for (let i = 0; i < N; i++) {
        const xa = b.x + b.dir * (i * W) / N;
        const xb = b.x + b.dir * ((i + 1) * W) / N;
        const wa = wave(i);
        const wb = wave(i + 1);
        g.fillPoints([
          { x: xa, y: y0 + wa }, { x: xb, y: y0 + wb },
          { x: xb, y: y1 + wb }, { x: xa, y: y1 + wa },
        ], true);
      }
    };
    stripe(topY + 2, topY + 2 + BH * 0.7, b.primary);
    stripe(topY + 2 + BH * 0.7, topY + 2 + BH, b.secondary);

    // Emblem mato o'rtasida (to'lqin bilan birga siljiydi)
    const mid = N / 2;
    drawEmblem(g, b.emblem, b.x + (b.dir * W) / 2, topY + 2 + BH * 0.38 + wave(mid), BH * 0.5, 0xffffff);

    // Ustun uchidagi shar
    g.fillStyle(COLORS.BANNER_POLE_TOP, 1);
    g.fillCircle(b.x, topY - 2, 3.5);
  }

  /**
   * Davlat nomi yozuvlari (Issue #24): bazaning xarita markaziga qaragan chetida, oq matn,
   * davlat rangidagi to'q chiziq va soya bilan. Nom `config.name` dan.
   */
  createNameLabels() {
    const grid = this.world.grid;
    const size = BASE_SIZE * TILE_SIZE;
    const mapCenter = (MAP_TILES * TILE_SIZE) / 2;
    const inset = MAP_STYLE.NAME_INSET_TILES * TILE_SIZE;
    const texts = [];
    for (const [id, c] of Object.entries(this.world.countries)) {
      const o = grid.baseOrigin(id);
      const top = o.ty * TILE_SIZE;
      const bottom = top + size;
      const nearBottom = Math.abs(bottom - mapCenter) < Math.abs(top - mapCenter);
      const x = o.tx * TILE_SIZE + size / 2;
      const y = nearBottom ? bottom - inset : top + inset;
      const secondary = c.config.colors.secondary;
      const text = this.scene.add.text(x, y, c.config.name.toUpperCase(), {
        fontFamily: MAP_STYLE.NAME_FONT,
        fontSize: `${MAP_STYLE.NAME_FONT_SIZE}px`,
        color: '#ffffff',
        stroke: secondary,
        strokeThickness: MAP_STYLE.NAME_STROKE,
      });
      text.setOrigin(0.5, 0.5).setAlpha(MAP_STYLE.NAME_ALPHA);
      text.setShadow(3, 3, '#000000', 4, true, true);
      this.ctx.worldLayer.add(text);
      texts.push(text);
    }
    return texts;
  }

  /** Xarita atrofidagi to'q ramka. */
  drawMapFrame(g) {
    const size = MAP_TILES * TILE_SIZE;
    const w = MAP_STYLE.FRAME_WIDTH;
    g.lineStyle(w, COLORS.MAP_FRAME, 1);
    g.strokeRect(-w / 2, -w / 2, size + w, size + w);
  }

  /** 4 bazaning 24×24 hududi: yengil rangli maydon, ingichka chegara va burchak "qavslari". */
  drawBaseBorders(g) {
    const grid = this.world.grid;
    const size = BASE_SIZE * TILE_SIZE;
    const corner = MAP_STYLE.BASE_CORNER_TILES * TILE_SIZE;
    for (const id of Object.keys(this.world.countries)) {
      const o = grid.baseOrigin(id);
      const x = o.tx * TILE_SIZE;
      const y = o.ty * TILE_SIZE;
      const color = this.countryColor(id);
      g.fillStyle(color, 0.07);
      g.fillRect(x, y, size, size);
      g.lineStyle(2, color, 0.45);
      g.strokeRect(x + 2, y + 2, size - 4, size - 4);
      const x1 = x + 3;
      const y1 = y + 3;
      const x2 = x + size - 3;
      const y2 = y + size - 3;
      g.lineStyle(5, color, 0.95);
      g.lineBetween(x1, y1, x1 + corner, y1);
      g.lineBetween(x1, y1, x1, y1 + corner);
      g.lineBetween(x2, y1, x2 - corner, y1);
      g.lineBetween(x2, y1, x2, y1 + corner);
      g.lineBetween(x1, y2, x1 + corner, y2);
      g.lineBetween(x1, y2, x1, y2 - corner);
      g.lineBetween(x2, y2, x2 - corner, y2);
      g.lineBetween(x2, y2, x2, y2 - corner);
    }
  }

  /** Baza bezaklari (base.js decor). Xarita koordinatasiga Yadro allaqachon o'girgan. */
  drawDecor(g) {
    for (const [id, c] of Object.entries(this.world.countries)) {
      const primary = this.countryColor(id);
      const secondary = this.countryColor(id, 'secondary');
      for (const d of c.decor) {
        const x = d.tx * TILE_SIZE;
        const y = d.ty * TILE_SIZE;
        const w = d.w * TILE_SIZE;
        const h = d.h * TILE_SIZE;
        const cx = x + w / 2;
        const cy = y + h / 2;
        // Avval davlatning o'z zona.js rasmi ((0,0) — bezak markazi), bo'lmasa standart (CONTRACTS §9.4, Issue #30)
        g.save();
        g.translateCanvas(cx, cy);
        const own = drawWithZona(id, 'drawDecor', g, d.kind, { primary, secondary }, w, h);
        g.restore();
        if (own) continue;
        switch (d.kind) {
          case 'emblemPole': {
            // Katta emblem ustuni: soya, ustun, ikki rangli doira-qalqon va emblem (Issue #24)
            const k = MAP_STYLE.EMBLEM_POLE_SCALE;
            const top = cy - 14 * k;
            g.fillStyle(COLORS.TREE_SHADOW, 0.35);
            g.fillEllipse(cx + 6 * k, cy + 6, 18 * k, 6 * k);
            g.fillStyle(COLORS.BANNER_POLE, 1);
            g.fillRect(cx - 2 * k, top, 4 * k, cy + 6 - top);
            g.fillStyle(primary, 1);
            g.fillCircle(cx, top, 11 * k);
            g.fillStyle(secondary, 1);
            g.fillCircle(cx, top, 9 * k);
            drawEmblem(g, c.config.emblem, cx, top, 13 * k, 0xffffff);
            break;
          }
          case 'helipad':
            g.fillStyle(0x374151, 1);
            g.fillCircle(cx, cy, Math.min(w, h) / 2 - 2);
            g.lineStyle(2, 0xf9fafb, 0.9);
            g.strokeCircle(cx, cy, Math.min(w, h) / 2 - 6);
            g.fillStyle(0xf9fafb, 1); // "H" belgisi
            g.fillRect(cx - 9, cy - 10, 4, 20);
            g.fillRect(cx + 5, cy - 10, 4, 20);
            g.fillRect(cx - 5, cy - 2, 10, 4);
            break;
          case 'tree':
            g.fillStyle(COLORS.TREE_SHADOW, 0.45);
            g.fillCircle(cx + 4, cy + 4, 11);
            g.fillStyle(COLORS.FOREST, 1);
            g.fillCircle(cx, cy, 11);
            g.fillStyle(COLORS.TREE_LIGHT, 0.8);
            g.fillCircle(cx - 3, cy - 3, 5);
            break;
          case 'rock':
            g.fillStyle(0x6b7280, 1);
            g.fillCircle(cx, cy, 8);
            g.fillStyle(0x9ca3af, 1);
            g.fillCircle(cx - 2, cy - 2, 3);
            break;
          case 'sandbags':
            g.fillStyle(0xc2a36b, 1);
            g.fillRect(x + 3, cy - 5, w - 6, 10);
            break;
          case 'crates':
            g.fillStyle(0x92643a, 1);
            g.fillRect(x + 5, y + 5, 10, 10);
            g.fillRect(x + 15, y + 12, 11, 11);
            break;
          default:
            break;
        }
      }
    }
  }

  /** Quduqlar: neftli tuproq, egasi rangida halqa, egallash jarayoni yoyi. */
  drawWells() {
    const g = this.wellsG;
    g.clear();
    const full = WELL_CAPTURE_SECONDS * TICKS_PER_SECOND;
    for (const w of this.world.wells) {
      const x = (w.tx + 0.5) * TILE_SIZE;
      const y = (w.ty + 0.5) * TILE_SIZE;
      g.fillStyle(COLORS.WELL_DIRT, 0.55); // atrofidagi qora-jigarrang dog'
      g.fillEllipse(x, y + 4, 52, 40);
      g.fillStyle(COLORS.WELL, 1);
      g.fillCircle(x, y, 11);
      g.lineStyle(4, w.owner ? this.countryColor(w.owner) : COLORS.WELL_NEUTRAL, 1);
      g.strokeCircle(x, y, 14);
      // Neft tomchisi va yaltirashi
      g.fillStyle(0x4b5563, 1);
      g.fillTriangle(x - 5, y + 1, x + 5, y + 1, x, y - 9);
      g.fillCircle(x, y + 2, 5);
      g.fillStyle(COLORS.WATER_SPARKLE, 0.6);
      g.fillCircle(x - 2, y, 1.5);
      if (w.captureOwner && w.captureProgress > 0) {
        const p = Math.min(1, w.captureProgress / full);
        g.lineStyle(4, this.countryColor(w.captureOwner), 1);
        g.beginPath();
        g.arc(x, y, 19, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2, false);
        g.strokePath();
      }
    }
  }

  /** Har kadr: suv yaltirashi va quduq yonib-o'chishi (faqat ko'rinish, haqiqiy vaqtga bog'liq). */
  drawAnimated(now) {
    const fx = this.waterFxG;
    fx.clear();
    for (const s of this.sparkles) {
      const a = Math.sin(now * MAP_STYLE.SPARKLE_SPEED + s.phase);
      if (a <= 0.6) continue;
      fx.fillStyle(COLORS.WATER_SPARKLE, (a - 0.6) * 1.5);
      fx.fillRect(s.x - 4, s.y, 8, 1.5);
      fx.fillRect(s.x - 1, s.y - 2, 2, 5);
    }
    const bg = this.bannersG;
    bg.clear();
    for (const b of this.banners) this.drawBanner(bg, b, now);

    const gl = this.wellGlowG;
    gl.clear();
    const pulse = (Math.sin(now * MAP_STYLE.WELL_PULSE_SPEED) + 1) / 2;
    for (const w of this.world.wells) {
      const x = (w.tx + 0.5) * TILE_SIZE;
      const y = (w.ty + 0.5) * TILE_SIZE;
      gl.fillStyle(w.owner ? this.countryColor(w.owner) : COLORS.WELL_GLOW, 0.12 + pulse * 0.18);
      gl.fillCircle(x, y, 20 + pulse * 6);
    }
  }

  /** Har kadr: animatsiya; quduqlar o'zgargan bo'lsa qayta chizadi. */
  update() {
    this.drawAnimated(this.scene.time.now);
    let sig = '';
    for (const w of this.world.wells) sig += `${w.owner}|${w.captureOwner}|${w.captureProgress};`;
    if (sig !== this.wellsSignature) {
      this.wellsSignature = sig;
      this.drawWells();
    }
  }

  destroy() {
    for (const t of this.trees) t.destroy(true);
    this.terrainImage.destroy();
    this.waterFxG.destroy();
    this.staticG.destroy();
    this.bannersG.destroy();
    for (const t of this.nameTexts) t.destroy();
    this.wellGlowG.destroy();
    this.wellsG.destroy();
  }
}
