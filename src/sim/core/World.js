// World.js — o'yin dunyosining holati (egasi: Savron).
// Hamma tizimlar (units, economy, ai uchun view) shu obyekt bilan ishlaydi. Shakli CONTRACTS.md da.
import { Rng } from './Rng.js';
import { Grid } from './Grid.js';
import { EventBus } from './Events.js';
import { START_MONEY, TICKS_PER_SECOND, CORNERS, UNLIMITED_MONEY, RANK, TILE_SIZE, TERRAIN, GARRISON, HEALING } from './constants.js';

/** Soniyani tikka o'giradi (butun songa yaxlitlab). */
export function secondsToTicks(seconds) {
  return Math.round(seconds * TICKS_PER_SECOND);
}

/** Ombor grid'da qanday id bilan yoziladi (manfiy — bino emas). */
export function supplyGridId(supply) {
  return -(supply.id + 1);
}

/** Natija jadvalidagi 7 raqam (qonun 03, 11-band). Devor binolar soniga kirmaydi. */
export const STAT_KEYS = Object.freeze([
  'unitsBuilt', 'unitsLost', 'unitsKilled', 'buildingsBuilt', 'buildingsLost', 'buildingsKilled', 'moneyCollected',
]);

function newStats() {
  const s = {};
  for (const k of STAT_KEYS) s[k] = 0;
  return s;
}

/**
 * Birlik yoki binoni tuzatish (qonun 01, 16-band): HEALING.STACK false bo'lsa bir tikda manbalar qo'shilmaydi —
 * eng kattasi qoladi (e.healedTick, e.healedAmount): kuchliroq manba shu tikda avvalgisini faqat farqigacha to'ldiradi.
 * Tuzatilsa true.
 */
export function healEntity(e, amount, tick) {
  if (e.hp <= 0 || amount <= 0) return false;
  if (!HEALING.STACK && e.healedTick === tick) {
    if (amount <= e.healedAmount) return false;
    e.hp = Math.min(e.maxHp, e.hp + amount - e.healedAmount);
    e.healedAmount = amount;
    return true;
  }
  if (e.hp >= e.maxHp) return false;
  e.hp = Math.min(e.maxHp, e.hp + amount);
  e.healedTick = tick;
  e.healedAmount = amount;
  return true;
}

/** Topilgan pul (ta'minot, quduq): pulga ham, statistikaga ham yoziladi. Qaytarilgan pul (sotish, bekor) bunga kirmaydi. */
export function earn(country, amount) {
  country.money += amount;
  if (country.stats) country.stats.moneyCollected += amount;
}

/** Cheksiz pulli davlatlar puli `UNLIMITED_MONEY.amount` gacha to'ldiriladi (Yadro har tik oxirida chaqiradi). */
export function refillUnlimitedMoney(world) {
  for (const c of Object.values(world.countries)) {
    if (c.unlimitedMoney && c.alive && c.money < UNLIMITED_MONEY.amount) c.money = UNLIMITED_MONEY.amount;
  }
}

export class World {
  /**
   * @param {{seed:number, map:{terrain:Uint8Array, wells:{id:number,tx:number,ty:number}[]}}} opts
   */
  constructor({ seed, map }) {
    this.seed = seed;
    this.tick = 0;
    this.superweapons = [];
    this.beams = [];
    /** Bomba tushgan joydagi yonib turgan zonalar (#84): {owner, buildingId, x, y, end}. */
    this.fires = [];
    /** Minalar (#80): {id, owner, x, y}. Dushman ko'rmaydi. */
    this.mines = [];
    this.rng = new Rng(seed);
    this.grid = new Grid(map.terrain);
    this.roads = map.roads ?? [];
    /** Quduqlar: owner — egasi (null — hech kimniki), capture* — egallash jarayoni (economy yuritadi). */
    // home — uy qudug'i bo'lsa, shu davlat ID'si (boshidan uniki), aks holda null
    this.wells = map.wells.map((w) => ({ id: w.id, tx: w.tx, ty: w.ty, home: w.home ?? null, owner: null, captureOwner: null, captureProgress: 0 }));
    /**
     * Ta'minot omborlari (qonun 01, 7-band): xarita obyekti, egasi yo'q, plitkasini band qiladi (o'tib bo'lmaydi).
     * Grid'da id o'rniga -(id + 1) yoziladi — bino id'lari bilan aralashmaydi. boxes — qolgan quti,
     * loaderId — hozir yuklayotgan yig'uvchi (bir vaqtda bittasi). Uyum tugasa ro'yxatdan o'chadi.
     */
    this.supplies = (map.supplies ?? []).map((s) => ({ ...s, loaderId: null }));
    for (const s of this.supplies) this.grid.occupy(s.tx, s.ty, s.w, s.h, supplyGridId(s));
    /**
     * Xaroba binolar — garnizon (qonun 02, 8-band): egasiz, o'tib bo'lmaydigan relyef (TERRAIN.RUIN) ustida.
     * id manfiy (binolar bilan aralashmasin), getEntity orqali topiladi (o'qlar nishon qiladi). garrison — ichidagi
     * piyodalar id'lari, owner — ularning davlati (bo'sh bo'lsa null). Hamma plitkasi hali RUIN bo'lganlari olinadi.
     */
    this.ruins = [];
    for (const r of map.ruins ?? []) {
      let intact = true;
      for (let y = r.ty; y < r.ty + r.h && intact; y++) for (let x = r.tx; x < r.tx + r.w; x++) if (this.grid.terrainAt(x, y) !== TERRAIN.RUIN) intact = false;
      if (!intact) continue;
      const id = -(this.ruins.length + 1);
      this.ruins.push({
        id, kind: 'ruin', style: r.style ?? 'ruin', tx: r.tx, ty: r.ty, w: r.w, h: r.h,
        x: (r.tx + r.w / 2) * TILE_SIZE, y: (r.ty + r.h / 2) * TILE_SIZE,
        hp: GARRISON.HP, maxHp: GARRISON.HP, owner: null, garrison: [],
        lastDamageTick: -1, lastAttackerId: null, lastAttackerOwner: null,
      });
    }
    // AI yo'llari (qonun 05, 8-band): id → {center, side1, side2}, har biri {entry, gather} — o'tiladigan plitkada
    // Adolat: nuqta faqat aks ettirilmagan burchakda (chap-yuqori) suriladi, qolganlariga aks ettiriladi —
    // nearestPassable qidiruv tartibi burchakka qarab boshqa natija bermasin
    this.approaches = {};
    const last = this.grid.width - 1;
    const refId = Object.keys(map.approaches ?? {}).find((id) => !CORNERS[id]?.flipX && !CORNERS[id]?.flipY);
    const ref = refId ? map.approaches[refId] : null;
    for (const id of Object.keys(map.approaches ?? {})) {
      const c = CORNERS[id] ?? { flipX: false, flipY: false };
      const flip = (p) => ({ tx: c.flipX ? last - p.tx : p.tx, ty: c.flipY ? last - p.ty : p.ty });
      this.approaches[id] = {};
      for (const [name, a] of Object.entries(c.shift ? map.approaches[id] : (ref ?? map.approaches[id]))) {
        const fix = (p) => flip(this.grid.nearestPassable(p.tx, p.ty) ?? p);
        this.approaches[id][name] = { entry: fix(a.entry), gather: fix(a.gather) };
      }
    }
    /** @type {Map<number, object>} Barcha birlik va binolar, id → entity. Qo'shilish tartibi = aylanish tartibi. */
    this.entities = new Map();
    /** Uchayotgan o'qlar (units/Projectile.js yuritadi). */
    this.projectiles = [];
    /** Davlatlar holati: id → CountryState (pastdagi addCountry). */
    this.countries = {};
    /** Birliklar tizimining ichki ma'lumotlari (egasi Sardor): masalan pathQueue, spatialHash. */
    this.units = {};
    /** Iqtisod tizimining ichki ma'lumotlari (egasi Salohiddin): masalan faol qobiliyatlar. */
    this.economy = {};
    this.events = new EventBus();
    this.nextId = 1;
    this.over = false;
    this.winner = null;
  }

  /** Davlatni dunyoga qo'shadi. */
  addCountry(id, config, controller = null) {
    const unlimitedMoney = UNLIMITED_MONEY.countries.includes(id);
    this.countries[id] = {
      id,
      config,
      controller,
      money: unlimitedMoney ? UNLIMITED_MONEY.amount : START_MONEY,
      unlimitedMoney, // true bo'lsa puli cheksiz (UNLIMITED_MONEY)
      upgrades: new Set(),
      research: null,
      alive: true,
      score: 0,
      wells: 0, // egallangan quduqlar soni (Yadro har tik hisoblaydi)
      armyValue: 0, // tirik birliklar narxlari yig'indisi
      killValue: 0, // yo'q qilingan dushman birlik va binolari qiymati
      abilityCooldown: 0, // qobiliyat qayta tiklanishigacha qolgan tiklar
      rank: 1, // general unvoni 1..5 (qonun 03, 4-band)
      rankXp: 0, // davlat tajribasi (dushmanni yo'q qilishdan)
      powerPoints: RANK.POINTS[0], // kuch sotib olish ochkosi
      powers: {}, // kuch → daraja (GENERAL_POWERS)
      powerCooldowns: {}, // kuch → qolgan tiklar
      power: { produced: 0, used: 0 }, // energiya (qonun 01, 13-band), Yadro har tik hisoblaydi
      stats: newStats(), // natija jadvali uchun 7 raqam (qonun 03, 11-band)
      decor: [], // bazadagi bezaklar, xarita koordinatasida
    };
    return this.countries[id];
  }

  /**
   * Yangi entity qo'shadi: id beradi, prevX/prevY ni to'ldiradi.
   * Faqat createUnit (units) va createBuilding (economy) chaqiradi.
   */
  addEntity(fields) {
    const id = this.nextId++;
    const entity = {
      lastAttackerId: null,
      lastAttackerOwner: null,
      effects: {},
      ...fields,
      id,
      prevX: fields.x,
      prevY: fields.y,
    };
    this.entities.set(id, entity);
    return entity;
  }

  /** Entity'ni id bo'yicha olish (yo'q bo'lsa undefined). */
  getEntity(id) {
    if (id < 0) return this.ruins[-id - 1] ?? undefined; // xaroba (garnizon binosi)
    return this.entities.get(id);
  }

  /** Entity'ni o'chirish (binoning plitkalarini ham bo'shatadi). Hodisa chiqarmaydi. */
  removeEntity(id) {
    const e = this.entities.get(id);
    if (!e) return;
    if (e.kind === 'building') this.grid.release(e.tx, e.ty, e.w, e.h, e.id);
    if (e.type === 'superweapon') this.superweapons = this.superweapons.filter(s => s.buildingId !== id);
    this.entities.delete(id);
  }

  /** Davlatning tirik birliklari. */
  unitsOf(owner) {
    const out = [];
    for (const e of this.entities.values()) if (e.kind === 'unit' && e.owner === owner) out.push(e);
    return out;
  }

  /** Davlatning binolari. */
  buildingsOf(owner) {
    const out = [];
    for (const e of this.entities.values()) if (e.kind === 'building' && e.owner === owner) out.push(e);
    return out;
  }

  /** Hodisa chiqarish: tick maydoni avtomatik qo'shiladi. */
  emit(name, payload) {
    this.events.emit(name, { tick: this.tick, ...payload });
  }

  /**
   * Holat nazorat yig'indisi (manba-kod R-2; Generals'dagi CRC): tik, davlatlar (pul, tiriklik, unvon), entity'lar
   * (id, egasi, tur, joy, jon, buyruq turi, navbat) va xarobalar bo'yicha 32 bitli FNV-1a. Bir xil urug' va bir xil
   * buyruqlar ketma-ketligida hamma mashinada bir xil; farq — sinxron buzilgani.
   */
  checksum() {
    let h = 0x811c9dc5;
    const mix = (v) => {
      // Sonni butun qilib, 4 baytini aralashtiramiz (kasr joy/jon uchun 1/100 aniqlik)
      let n = typeof v === 'number' ? Math.round(v * 100) : typeof v === 'string' ? strCode(v) : v ? 1 : 0;
      n = n | 0;
      for (let i = 0; i < 4; i++) {
        h ^= (n >>> (i * 8)) & 0xff;
        h = Math.imul(h, 0x01000193);
      }
    };
    mix(this.tick);
    for (const id of Object.keys(this.countries).sort()) {
      const c = this.countries[id];
      mix(id);
      mix(c.money);
      mix(c.alive);
      mix(c.rank ?? 0);
    }
    for (const e of this.entities.values()) {
      mix(e.id);
      mix(e.owner ?? '');
      mix(e.type ?? '');
      mix(e.x);
      mix(e.y);
      mix(e.hp);
      mix(e.order?.type ?? '');
      if (e.garrisonId != null) mix(e.garrisonId);
      if (e.order?.escortId != null) mix(e.order.escortId);
      if (e.order?.boardId != null) mix(e.order.boardId);
      if (e.queue) for (const q of e.queue) mix(q);
    }
    for (const r of this.ruins ?? []) {
      mix(r.owner ?? '');
      mix(r.hp ?? 0);
    }
    return h >>> 0;
  }
}

/** Satrning qisqa butun kodi (checksum uchun). */
function strCode(s) {
  let n = 0;
  for (let i = 0; i < s.length; i++) n = Math.imul(n, 31) + s.charCodeAt(i);
  return n | 0;
}
