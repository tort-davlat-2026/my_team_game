// ArtCache.js — modellarni bir marta Canvas'ga chizib, Phaser rasmiga (texture) aylantiradi va qayta ishlatadi.
// Har kadr qayta chizilmaydi: texnika 16 yo'nalishda oldindan chiziladi (bitta lenta, 16 kadr).
// Faqat ko'rinish (CONTRACTS §10): sim'ni o'qimaydi.
import { IsoPainter, hexToRgb } from './Iso.js';
import { CAMO, DEFAULT_CAMO } from './models.js';
import { COUNTRIES, colorToNumber } from '../../countries/index.js';

/** Rasm sifati: 1 dunyo pikseli = RES canvas pikseli (kamera yaqinlashtirganda ham tiniq). */
export const ART_RES = 2;
/** Texnika yo'nalishlari soni. */
export const DIRS = 16;
const STEP = (Math.PI * 2) / DIRS;

/** Burchak → kadr raqami (0..DIRS−1). */
export function dirIndex(angle) {
  return ((Math.round(angle / STEP) % DIRS) + DIRS) % DIRS;
}
/** Kadr raqami → burchak. */
export const dirAngle = (i) => i * STEP;

export class ArtCache {
  /** @param {Phaser.Scene} scene */
  constructor(scene) {
    this.scene = scene;
    this.made = new Set();
    this.colors = new Map();
  }

  /** Davlat ranglari: {camo, team} ([r,g,b]). */
  colorsOf(owner) {
    let c = this.colors.get(owner);
    if (!c) {
      const cfg = COUNTRIES[owner]?.config;
      c = { camo: CAMO[owner] ?? DEFAULT_CAMO, team: hexToRgb(cfg ? colorToNumber(cfg.colors.primary) : 0x888888) };
      this.colors.set(owner, c);
    }
    return c;
  }

  /**
   * Lenta (16 yo'nalish): har kadr fw×fh dunyo pikseli, model (0,0) nuqtasi kadrda (ox, oy).
   * draw(painter, angle) — bitta yo'nalishni chizadi. Qaytaradi: {key, originX, originY}.
   */
  strip(key, fw, fh, ox, oy, draw) {
    if (!this.made.has(key)) {
      const W = fw * ART_RES;
      const H = fh * ART_RES;
      const tex = this.scene.textures.createCanvas(key, W * DIRS, H);
      const ctx = tex.getContext();
      for (let i = 0; i < DIRS; i++) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(i * W, 0, W, H);
        ctx.clip();
        draw(new IsoPainter(ctx, i * W + ox * ART_RES, oy * ART_RES, ART_RES), dirAngle(i));
        ctx.restore();
        tex.add(String(i), 0, i * W, 0, W, H);
      }
      tex.refresh();
      this.made.add(key);
    }
    return { key, originX: ox / fw, originY: oy / fh };
  }

  /**
   * Bitta rasm (bino): fw×fh dunyo pikseli, model (0,0) nuqtasi (ox, oy) da. draw(painter).
   */
  single(key, fw, fh, ox, oy, draw) {
    if (!this.made.has(key)) {
      const tex = this.scene.textures.createCanvas(key, fw * ART_RES, fh * ART_RES);
      draw(new IsoPainter(tex.getContext(), ox * ART_RES, oy * ART_RES, ART_RES));
      tex.refresh();
      this.made.add(key);
    }
    return { key, originX: ox / fw, originY: oy / fh };
  }

  /** Sahna yopilganda: yaratilgan rasmlarni o'chirish (keyingi o'yinda qayta yaratiladi). */
  destroy() {
    for (const key of this.made) if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    this.made.clear();
  }
}
