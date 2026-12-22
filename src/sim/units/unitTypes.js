// unitTypes.js — birlik ko'rsatkichlari: asosiy qiymat + davlat modifierlari + maxsus birlik (egasi: Sardor).
// Shartnoma: CONTRACTS.md §8.1 (getUnitStats) va §9.1 (config.modifiers, config.special).
import { UNIT_STATS, UNIT_TYPES, BALANCE, UNIT_TAGS, unitTags } from '../core/constants.js';
import { specialUnitCost } from '../balance/costFormula.js';

/** Foizni ko'paytuvchiga o'girish uchun bo'luvchi (+10% → × 110 / 100). */
const PERCENT = 100;

/**
 * Maxsus birlikning ixtiyoriy maydonlari uchun standart qiymatlar (CONTRACTS.md §9.1).
 * Bular sozlanadigan balans raqami emas, "ta'sir yo'q" degani: ko'paytuvchi 1, radius 0, bitta snaryad.
 */
const SPECIAL_DEFAULTS = Object.freeze({
  vsInfantry: 1,
  vsVehicle: 1,
  vsBuilding: 1,
  minRange: 0,
  splash: 0,
  projectiles: 1,
  clip: 0, // magazin: 0 — cheksiz (qonun 02, 3-band)
  reloadSeconds: 0,
});

/** Maxsus birlikdan olinadigan asosiy ko'rsatkichlar (qolgan maydonlar — name, producedAt — bu yerga kirmaydi). */
const SPECIAL_BASE_KEYS = Object.freeze(['archetype', 'hp', 'damage', 'range', 'speed', 'buildTime']);

/** Kesh: world → Map("owner:type" → muzlatilgan stats). WeakMap world.units ni bo'sh qoldiradi va world bilan birga o'chadi. */
const cache = new WeakMap();

/**
 * Davlat uchun birlik ko'rsatkichlari. Natija keshlanadi va MUZLATILGAN (o'zgartirib bo'lmaydi):
 * o'zgartirish kerak bo'lsa, nusxa oling: `{ ...getUnitStats(...) }`.
 * @param {object} world
 * @param {string} owner — davlat ID
 * @param {'infantry'|'tank'|'artillery'|'special'} type
 * @returns {{cost:number,hp:number,damage:number,range:number,speed:number,buildTime:number,archetype:string,
 *   minRange?:number, splash?:number, projectiles?:number, vsInfantry?:number, vsVehicle?:number, vsBuilding?:number}}
 */
export function getUnitStats(world, owner, type) {
  if (!UNIT_TYPES.includes(type)) {
    throw new Error(`getUnitStats: noma'lum birlik turi "${type}"`);
  }
  let byWorld = cache.get(world);
  if (!byWorld) {
    byWorld = new Map();
    cache.set(world, byWorld);
  }
  const key = `${owner}:${type}`;
  let stats = byWorld.get(key);
  if (!stats) {
    const config = world.countries?.[owner]?.config;
    stats = Object.freeze(type === 'special' ? specialStats(config) : modifiedStats(config, type));
    byWorld.set(key, stats);
  }
  return stats;
}

/** Oddiy birlik: asosiy qiymat × (1 + modifier/100). Faqat MODIFIABLE_STATS o'zgaradi (buildTime, archetype — yo'q). */
function modifiedStats(config, type) {
  const stats = { ...UNIT_STATS[type] };
  const mods = config?.modifiers?.[type] ?? {};
  for (const stat of BALANCE.MODIFIABLE_STATS) {
    const percent = mods[stat] ?? 0; // yo'q kalit = 0 (kontrakt §9.1)
    // (100 + p) / 100 ko'rinishida: 1 + p/100 dan ko'ra kasr xatosi kamroq (100 × 110 / 100 = 110 aniq)
    stats[stat] = (stats[stat] * (PERCENT + percent)) / PERCENT;
  }
  stats.tags = UNIT_TAGS[type]; // teglar (R-1)
  return stats;
}

/** Maxsus birlik: config.special ko'rsatkichlari + standart qiymatlar + narx costFormula dan. */
function specialStats(config) {
  const special = config?.special;
  if (!special) {
    // Davlat sozlamasiz (masalan yalang World bilan test): tank qiymatlari — Simulation bunga yo'l qo'ymaydi (validateCountry)
    return { ...UNIT_STATS.tank, ...SPECIAL_DEFAULTS, tags: unitTags('special', UNIT_STATS.tank) };
  }
  const stats = { ...SPECIAL_DEFAULTS };
  for (const key of SPECIAL_BASE_KEYS) stats[key] = special[key];
  for (const key of Object.keys(SPECIAL_DEFAULTS)) {
    if (special[key] !== undefined) stats[key] = special[key];
  }
  stats.cost = specialUnitCost(special);
  stats.tags = unitTags('special', stats); // teglar (R-1): hero, heavy, archetype...
  return stats;
}
