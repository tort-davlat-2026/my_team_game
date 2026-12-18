// MapRenderer.js — xaritani chizish: plitkalar, ko'l, o'rmon, quduqlar, baza chegaralari, bezaklar (egasi: Savron).
import {
  MAP_TILES, TILE_SIZE, BASE_SIZE, TERRAIN, COLORS, WELL_CAPTURE_SECONDS, TICKS_PER_SECOND, MAP_CONFIG,
} from '../sim/core/constants.js';
import { colorToNumber } from '../countries/index.js';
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

    this.trees = [];
    this.terrainImage = (ctx.media?.ready && this.createLibraryTerrain()) || this.createTerrain();
    ctx.worldLayer.add(this.terrainImage);
    if (ctx.media?.ready) this.plantTrees();

    this.staticG = scene.add.graphics();
    ctx.worldLayer.add(this.staticG);
    // Zona chizig'i o'qituvchining xarita rejasiga bog'liq (Generals'dagidek — chiziqsiz)
    if (MAP_CONFIG.zoneBorders) this.drawBaseBorders(this.staticG);
    this.drawDecor(this.staticG);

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

  /** Relyefni bir marta teksturaga chizadi. */
  createTerrain() {
    const scene = this.scene;
    const grid = this.world.grid;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);

    for (let ty = 0; ty < MAP_TILES; ty++) {
      for (let tx = 0; tx < MAP_TILES; tx++) {
        const t = grid.terrainAt(tx, ty);
        const x = tx * T;
        const y = ty * T;
        // Asos — o't (shaxmat naqshi)
        g.fillStyle((tx + ty) % 2 === 0 ? 0xbc9558 : 0xc19a5d, 1);
        g.fillRect(x, y, T, T);
        if (t === TERRAIN.WATER) {
          // Qirg'oqdagi suv biroz to'qroq
          const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grid.terrainAt(tx + dx, ty + dy) === TERRAIN.GRASS);
          g.fillStyle(edge ? COLORS.WATER_EDGE : COLORS.WATER, 1);
          g.fillRect(x, y, T, T);
        } else if (t === TERRAIN.FOREST) {
          g.fillStyle(COLORS.FOREST, 1);
          g.fillRect(x, y, T, T);
          g.fillStyle(COLORS.FOREST_DARK, 1);
          g.fillCircle(x + T * 0.3, y + T * 0.35, T * 0.28);
          g.fillCircle(x + T * 0.7, y + T * 0.6, T * 0.3);
          g.fillCircle(x + T * 0.35, y + T * 0.75, T * 0.22);
        }
      }
    }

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
    c.fillStyle = c.createPattern(this.frameCanvas(GROUND.GRASS, k), 'repeat');
    c.fillRect(0, 0, size, size);
    c.fillStyle = 'rgba(182,117,42,0.24)';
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

  /** 4 bazaning 24×24 hududi chegarasi (davlat rangida). */
  drawBaseBorders(g) {
    const grid = this.world.grid;
    const size = BASE_SIZE * TILE_SIZE;
    for (const id of Object.keys(this.world.countries)) {
      const o = grid.baseOrigin(id);
      g.lineStyle(3, this.countryColor(id), 0.55);
      g.strokeRect(o.tx * TILE_SIZE + 2, o.ty * TILE_SIZE + 2, size - 4, size - 4);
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
        switch (d.kind) {
          case 'emblemPole':
            g.fillStyle(0x9ca3af, 1);
            g.fillRect(cx - 2, cy - 12, 4, 26);
            g.fillStyle(secondary, 1);
            g.fillCircle(cx, cy - 14, 9);
            drawEmblem(g, c.config.emblem, cx, cy - 14, 13, primary);
            break;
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
            g.fillStyle(COLORS.FOREST_DARK, 1);
            g.fillCircle(cx, cy, 11);
            break;
          case 'rock':
            g.fillStyle(0x6b7280, 1);
            g.fillCircle(cx, cy, 8);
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

  /** Quduqlar: egasi rangida halqa, egallash jarayoni yoyi. */
  drawWells() {
    const g = this.wellsG;
    g.clear();
    const full = WELL_CAPTURE_SECONDS * TICKS_PER_SECOND;
    for (const w of this.world.wells) {
      const x = (w.tx + 0.5) * TILE_SIZE;
      const y = (w.ty + 0.5) * TILE_SIZE;
      g.fillStyle(COLORS.WELL, 1);
      g.fillCircle(x, y, 11);
      g.lineStyle(4, w.owner ? this.countryColor(w.owner) : COLORS.WELL_NEUTRAL, 1);
      g.strokeCircle(x, y, 14);
      // Neft tomchisi
      g.fillStyle(0x4b5563, 1);
      g.fillTriangle(x - 5, y + 1, x + 5, y + 1, x, y - 9);
      g.fillCircle(x, y + 2, 5);
      if (w.captureOwner && w.captureProgress > 0) {
        const p = Math.min(1, w.captureProgress / full);
        g.lineStyle(4, this.countryColor(w.captureOwner), 1);
        g.beginPath();
        g.arc(x, y, 19, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2, false);
        g.strokePath();
      }
    }
  }

  /** Har kadr: quduqlar o'zgargan bo'lsa qayta chizadi. */
  update() {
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
    this.staticG.destroy();
    this.wellsG.destroy();
  }
}
