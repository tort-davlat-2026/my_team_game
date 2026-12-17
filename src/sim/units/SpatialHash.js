// SpatialHash.js — birlik va binolarni (markazi bo'yicha) kataklarga bo'lib, yaqindagilarni tez topish (egasi: Sardor).
// Ichki yordamchi: harakat (itarilish) va jang (nishon qidirish) ishlatadi. Kontraktda yo'q, boshqalar ishlatmaydi.
import { TILE_SIZE } from '../core/constants.js';
import { SPATIAL_CELL_TILES } from './tuning.js';

/** Bitta katakning kengligi piksellarda. */
const CELL_PX = SPATIAL_CELL_TILES * TILE_SIZE;

export class SpatialHash {
  constructor() {
    /** @type {Map<number, object[]>} katak kaliti → birliklar (qo'shilish tartibida) */
    this.cells = new Map();
  }

  /** Katak kaliti. Bir qatorda 1024 tagacha katak sig'adi — xarita o'lchamidan (MAP_TILES ≤ 160) ancha katta. */
  static key(cx, cy) {
    // Manfiy kataklar bo'lmaydi (xarita ichida), lekin baribir xavfsiz: siljitib kodlaymiz
    return (cy + 1) * 1024 + (cx + 1);
  }

  /** Hamma birliklarni qaytadan joylashtiradi (har tik bir marta). */
  rebuild(units) {
    this.cells.clear();
    for (const u of units) {
      const k = SpatialHash.key(Math.floor(u.x / CELL_PX), Math.floor(u.y / CELL_PX));
      let list = this.cells.get(k);
      if (!list) {
        list = [];
        this.cells.set(k, list);
      }
      list.push(u);
    }
  }

  /**
   * (x, y) dan `radius` px ichidagi kataklardagi birliklar (aniq masofani chaqiruvchi tekshiradi).
   * Tartib deterministik: kataklar yuqoridan pastga, chapdan o'ngga; katak ichida qo'shilish tartibi.
   */
  query(x, y, radius) {
    const out = [];
    const x0 = Math.floor((x - radius) / CELL_PX);
    const x1 = Math.floor((x + radius) / CELL_PX);
    const y0 = Math.floor((y - radius) / CELL_PX);
    const y1 = Math.floor((y + radius) / CELL_PX);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const list = this.cells.get(SpatialHash.key(cx, cy));
        if (list) for (const u of list) out.push(u);
      }
    }
    return out;
  }
}
