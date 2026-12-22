// Grid.js — plitkalar to'ri: relyef, bandlik, koordinata o'girish (egasi: Savron).
import { MAP_TILES, TILE_SIZE, BASE_SIZE, ZONE_OFFSET, TERRAIN, CORNERS } from './constants.js';

export class Grid {
  /**
   * @param {Uint8Array} [terrain] — MAP_TILES*MAP_TILES uzunlikda, TERRAIN qiymatlari. Berilmasa hammasi o't.
   */
  constructor(terrain) {
    this.width = MAP_TILES;
    this.height = MAP_TILES;
    this.terrain = terrain ? Uint8Array.from(terrain) : new Uint8Array(MAP_TILES * MAP_TILES);
    // Har plitkani qaysi bino egallagan (entity id), 0 — bo'sh
    this.occupiedBy = new Int32Array(MAP_TILES * MAP_TILES);
  }

  /** Plitka indeksi. */
  index(tx, ty) {
    return ty * this.width + tx;
  }

  /** Plitka xarita ichidami. */
  inBounds(tx, ty) {
    return tx >= 0 && ty >= 0 && tx < this.width && ty < this.height;
  }

  /** Plitka turi (xaritadan tashqarida -1). */
  terrainAt(tx, ty) {
    return this.inBounds(tx, ty) ? this.terrain[this.index(tx, ty)] : -1;
  }

  /** Relyef bo'yicha o'tsa bo'ladimi (binolarni hisobga olmaydi). Ko'prik — o'tiladi. */
  isWalkableTerrain(tx, ty) {
    const t = this.terrainAt(tx, ty);
    return t === TERRAIN.GRASS || t === TERRAIN.BRIDGE;
  }

  /**
   * Kemalar uchun ko'rinish: o'sha grid (relyef va bandlik umumiy), lekin "o'tiladigan" — suv va ko'prik osti.
   * Yo'l topish, harakat va joylashuv kemada shu ko'rinish orqali ishlaydi (kod bir xil, qatlam boshqa).
   */
  navalView() {
    if (!this.naval) {
      const view = Object.create(this);
      view.isWalkableTerrain = (tx, ty) => {
        const t = this.terrainAt(tx, ty);
        return t === TERRAIN.WATER || t === TERRAIN.BRIDGE;
      };
      view.naval = view;
      this.naval = view;
    }
    return this.naval;
  }

  /** Birlik yuradigan qatlam: kema — suv, qolganlari — quruqlik. */
  layerFor(unit) {
    if (unit?.airborne) {
      this.air ??= Object.assign(Object.create(this), { passable: this.inBounds, isWalkableTerrain: this.inBounds });
      return this.air;
    }
    return unit?.naval ? this.navalView() : this;
  }

  /** Birlik shu plitkadan o'ta oladimi: xarita ichida, o't, bino yo'q. */
  passable(tx, ty) {
    return this.isWalkableTerrain(tx, ty) && this.occupiedBy[this.index(tx, ty)] === 0;
  }

  /** Plitkani egallagan bino id'si (0 — bo'sh). */
  occupantAt(tx, ty) {
    return this.inBounds(tx, ty) ? this.occupiedBy[this.index(tx, ty)] : 0;
  }

  /** To'rtburchak (tx,ty,w,h) bino qo'yish uchun bo'shmi. */
  isAreaFree(tx, ty, w, h) {
    for (let y = ty; y < ty + h; y++) {
      for (let x = tx; x < tx + w; x++) {
        if (!this.passable(x, y)) return false;
      }
    }
    return true;
  }

  /** To'rtburchakni bino id'si bilan band qilish. */
  occupy(tx, ty, w, h, id) {
    for (let y = ty; y < ty + h; y++) {
      for (let x = tx; x < tx + w; x++) {
        if (this.inBounds(x, y)) this.occupiedBy[this.index(x, y)] = id;
      }
    }
    this.invalidateRegions();
  }

  /** Yo'l hududlari keshini tashlash (bino qo'yildi/olindi) — asosiy va kema qatlamida. */
  invalidateRegions() {
    this.regionCache = null;
    if (this.naval) this.naval.regionCache = null;
  }

  /**
   * Yo'l hududi (qonun 02, 14-band; manba-kod A-1): bir-biriga o'tib boriladigan plitkalar bitta raqam oladi
   * (to'rt tomonlama flood-fill, `passable` bo'yicha — relyef va binolar). O'tib bo'lmaydigan plitka — −1.
   * Boshlanish va manzil hududi har xil bo'lsa yo'l yo'q — A* chaqirilmaydi. Kesh bino qo'yilganda/olinganda yangilanadi;
   * kema qatlami (navalView) o'z keshiga ega, havo qatlamida hamma bitta hudud.
   */
  regionOf(tx, ty) {
    if (!this.inBounds(tx, ty)) return -1;
    if (!Object.prototype.hasOwnProperty.call(this, 'regionCache') || !this.regionCache) {
      const n = this.width * this.height;
      const regions = new Int32Array(n).fill(-1);
      const queue = new Int32Array(n);
      let next = 0;
      for (let start = 0; start < n; start++) {
        const sx = start % this.width;
        const sy = (start - sx) / this.width;
        if (regions[start] !== -1 || !this.passable(sx, sy)) continue;
        let head = 0;
        let tail = 0;
        queue[tail++] = start;
        regions[start] = next;
        while (head < tail) {
          const i = queue[head++];
          const x = i % this.width;
          const y = (i - x) / this.width;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx;
            const ny = y + dy;
            if (!this.inBounds(nx, ny)) continue;
            const ni = ny * this.width + nx;
            if (regions[ni] !== -1 || !this.passable(nx, ny)) continue;
            regions[ni] = next;
            queue[tail++] = ni;
          }
        }
        next += 1;
      }
      this.regionCache = regions;
    }
    return this.regionCache[this.index(tx, ty)];
  }

  /** To'rtburchakni bo'shatish (faqat shu id egallagan plitkalar). */
  release(tx, ty, w, h, id) {
    for (let y = ty; y < ty + h; y++) {
      for (let x = tx; x < tx + w; x++) {
        if (this.inBounds(x, y) && this.occupiedBy[this.index(x, y)] === id) {
          this.occupiedBy[this.index(x, y)] = 0;
        }
      }
    }
    this.invalidateRegions();
  }

  /**
   * (tx,ty) ga eng yaqin o'tiladigan plitka (o'zi ham bo'lishi mumkin) yoki null.
   * Halqalab qidiradi; teng masofada — yuqoridan pastga, chapdan o'ngga birinchisi (determinizm).
   * Ishlatiladi: yangi birlik joyi, bino ostida qolgan birlikni chiqarish, mobilize.
   */
  nearestPassable(tx, ty, maxRadius = this.width) {
    for (let r = 0; r <= maxRadius; r++) {
      let best = null;
      let bestD = Infinity;
      for (let y = ty - r; y <= ty + r; y++) {
        for (let x = tx - r; x <= tx + r; x++) {
          if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) !== r) continue; // faqat halqa chegarasi
          if (!this.passable(x, y)) continue;
          const d = (x - tx) * (x - tx) + (y - ty) * (y - ty);
          if (d < bestD) {
            bestD = d;
            best = { tx: x, ty: y };
          }
        }
      }
      if (best) return best;
    }
    return null;
  }

  /** Piksel → plitka. */
  worldToTile(x, y) {
    return { tx: Math.floor(x / TILE_SIZE), ty: Math.floor(y / TILE_SIZE) };
  }

  /** Plitka → uning markazi pikselda. */
  tileToWorld(tx, ty) {
    return { x: (tx + 0.5) * TILE_SIZE, y: (ty + 0.5) * TILE_SIZE };
  }

  /** Davlat bazasi hududining (zonasining) chap-yuqori plitkasi. Zona burchakdan ZONE_OFFSET ichkarida. */
  baseOrigin(owner) {
    const c = CORNERS[owner];
    if (!c) throw new Error(`Noma'lum davlat: ${owner}`);
    return {
      tx: c.flipX ? this.width - ZONE_OFFSET - BASE_SIZE : ZONE_OFFSET + (c.shift ?? 0),
      ty: c.flipY ? this.height - ZONE_OFFSET - BASE_SIZE : ZONE_OFFSET,
    };
  }

  /** Plitka shu davlatning baza hududidami (BASE_SIZE×BASE_SIZE). */
  isInBaseArea(owner, tx, ty) {
    const o = this.baseOrigin(owner);
    return tx >= o.tx && ty >= o.ty && tx < o.tx + BASE_SIZE && ty < o.ty + BASE_SIZE;
  }

  /**
   * Bazaning mahalliy koordinatasini (0..BASE_SIZE−1, chap-yuqori burchak uchun) xarita koordinatasiga o'giradi.
   * w,h — bino o'lchami: aks ettirilganda bino chap-yuqori burchagi to'g'ri joyga tushishi uchun.
   */
  localToMap(owner, lx, ly, w = 1, h = 1) {
    const c = CORNERS[owner];
    if (!c) throw new Error(`Noma'lum davlat: ${owner}`);
    const tx = c.flipX ? this.width - ZONE_OFFSET - lx - w : ZONE_OFFSET + (c.shift ?? 0) + lx;
    const ty = c.flipY ? this.height - ZONE_OFFSET - ly - h : ZONE_OFFSET + ly;
    return { tx, ty };
  }
}
