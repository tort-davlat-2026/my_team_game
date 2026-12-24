// Events.js — hodisalar shinasi (egasi: Savron).
// Simulyatsiya natijalarini hodisa sifatida chiqaradi: sim.events.on('unitKilled', fn).
// Hodisa nomlari va maydonlari CONTRACTS.md da.

/** Barcha hodisa nomlari. Boshqa nom ishlatilmaydi. */
export const EVENTS = Object.freeze({
  SUPERWEAPON_BUILT: 'superweaponBuilt',
  SUPERWEAPON_READY: 'superweaponReady',
  SUPERWEAPON_FIRED: 'superweaponFired',
  UNIT_CREATED: 'unitCreated',
  UNIT_KILLED: 'unitKilled',
  UNIT_PROMOTED: 'unitPromoted',
  BASE_HIT: 'baseHit',
  BUILDING_PLACED: 'buildingPlaced',
  BUILDING_COMPLETED: 'buildingCompleted',
  BUILDING_DESTROYED: 'buildingDestroyed',
  WELL_CAPTURED: 'wellCaptured',
  BUILDING_SOLD: 'buildingSold', // {buildingId, owner, type, refund} (qonun 01, 15-band)
  POWER_CHANGED: 'powerChanged', // {countryId, produced, used} (qonun 01, 13-band)
  ABILITY_USED: 'abilityUsed',
  COUNTRY_PROMOTED: 'countryPromoted', // {countryId, rank, powerPoints} (qonun 03, 4-band)
  POWER_BOUGHT: 'powerBought', // {countryId, power, level} (qonun 03, 5-band)
  POWER_USED: 'powerUsed', // {owner, power, level, x, y}
  BUILDING_CAPTURED: 'buildingCaptured', // {buildingId, owner, prevOwner, type} (qonun 02, 9-band)
  GARRISON_ENTERED: 'garrisonEntered', // {unitId, owner, ruinId} (qonun 02, 8-band)
  GARRISON_LEFT: 'garrisonLeft', // {unitId, owner, ruinId, reason: 'order'|'evicted'|'destroyed'}
  COMMAND_REJECTED: 'commandRejected',
  COUNTRY_ELIMINATED: 'countryEliminated',
  GAME_OVER: 'gameOver',
  CHECKSUM: 'checksum', // {tick, checksum} — har ONLINE.CHECKSUM_SECONDS da holat nazorat yig'indisi (manba-kod R-2)
});

const KNOWN = new Set(Object.values(EVENTS));

export class EventBus {
  constructor() {
    /** @type {Map<string, Function[]>} */
    this.listeners = new Map();
  }

  /** Hodisaga obuna bo'lish. Obunani bekor qiluvchi funksiya qaytaradi. */
  on(name, fn) {
    if (!KNOWN.has(name)) throw new Error(`Noma'lum hodisa: ${name}`);
    if (!this.listeners.has(name)) this.listeners.set(name, []);
    this.listeners.get(name).push(fn);
    return () => this.off(name, fn);
  }

  /** Obunani bekor qilish. */
  off(name, fn) {
    const list = this.listeners.get(name);
    if (!list) return;
    const i = list.indexOf(fn);
    if (i >= 0) list.splice(i, 1);
  }

  /** Hodisani chiqarish. Faqat simulyatsiya ichida chaqiriladi. */
  emit(name, payload) {
    if (!KNOWN.has(name)) throw new Error(`Noma'lum hodisa: ${name}`);
    const list = this.listeners.get(name);
    if (!list) return;
    // Nusxa: tinglovchi o'zini o'chirsa ham sikl buzilmaydi
    for (const fn of [...list]) fn(payload);
  }

  /** Hamma obunalarni o'chirish (sahna yopilganda). */
  clear() {
    this.listeners.clear();
  }
}
