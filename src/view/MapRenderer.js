// MapRenderer.js — xaritani chizish: plitkalar, ko'l, o'rmon, quduqlar, baza chegaralari, bezaklar (egasi: Savron).
import {
  MAP_TILES, TILE_SIZE, BASE_SIZE, TERRAIN, COLORS, WELL_CAPTURE_SECONDS, TICKS_PER_SECOND, MAP_CONFIG,
} from '../sim/core/constants.js';
import { colorToNumber } from '../countries/index.js';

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

    this.terrainImage = this.createTerrain();
    ctx.worldLayer.add(this.terrainImage);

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
        g.fillStyle((tx + ty) % 2 === 0 ? COLORS.GRASS : COLORS.GRASS_ALT, 1);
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
    this.terrainImage.destroy();
    this.staticG.destroy();
    this.wellsG.destroy();
  }
}
