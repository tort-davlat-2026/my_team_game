// costFormula.js — maxsus birlik kuchi va narxi, qobiliyat qayta tiklanishi (yadro; TZ "Balans tizimi", kontrakt §8.3).
import { UNIT_STATS, ABILITY_MIN_COOLDOWN_SECONDS, ABILITY_TEMPLATES, BALANCE } from '../core/constants.js';

const TANK = UNIT_STATS.tank;

/**
 * Birlik kuchi tankka nisbatan (tank = 1). Maxsus birlik uchun ≤ BALANCE.SPECIAL_POWER_MAX_RATIO bo'lishi shart.
 * Kontraktdagi formula: √(hp/tank.hp × damage/tank.damage) × (0,5 + 0,25 × speed/tank.speed + 0,25 × range/tank.range)
 * × o'rtacha(vsInfantry, vsVehicle, vsBuilding); bunga splash (+15%/plitka) va minRange (−5%/plitka) qo'shiladi.
 * @param {{hp:number, damage:number, range:number, speed:number, vsInfantry?:number, vsVehicle?:number,
 *   vsBuilding?:number, splash?:number, minRange?:number}} stats
 */
export function powerRatio(stats) {
  const toughness = Math.sqrt((stats.hp / TANK.hp) * (stats.damage / TANK.damage));
  const mobility = 0.5 + 0.25 * (stats.speed / TANK.speed) + 0.25 * (stats.range / TANK.range);
  const versatility = ((stats.vsInfantry ?? 1) + (stats.vsVehicle ?? 1) + (stats.vsBuilding ?? 1)) / 3;
  const area = 1 + BALANCE.SPLASH_POWER_PER_TILE * (stats.splash ?? 0);
  const blind = Math.max(0, 1 - BALANCE.MIN_RANGE_POWER_PER_TILE * (stats.minRange ?? 0));
  return toughness * mobility * versatility * area * blind;
}

/** Maxsus birlik narxi: tank narxi × kuch, COST_ROUND ga yaxlitlangan (tank ko'rsatkichlarida = 200). */
export function specialUnitCost(special) {
  const raw = TANK.cost * powerRatio(special);
  return Math.max(BALANCE.COST_ROUND, Math.round(raw / BALANCE.COST_ROUND) * BALANCE.COST_ROUND);
}

/**
 * Qobiliyat qayta tiklanish vaqti, soniya (kamida ABILITY_MIN_COOLDOWN_SECONDS).
 * Parametrlar oraliqning yuqorisida bo'lsa — uzoqroq (masalan, 250 zararli havo zarbasi 100 zararlisidan kech tiklanadi).
 */
export function abilityCooldownSeconds(ability) {
  const template = ABILITY_TEMPLATES[ability?.type];
  if (!template) return ABILITY_MIN_COOLDOWN_SECONDS;
  const shares = [];
  for (const [key, range] of Object.entries(template)) {
    if (!Array.isArray(range)) continue; // qat'iy qiymat (masalan delaySeconds) — sozlanmaydi
    const [min, max] = range;
    const v = Number(ability[key]);
    if (!Number.isFinite(v) || max === min) continue;
    shares.push(Math.min(1, Math.max(0, (v - min) / (max - min))));
  }
  const avg = shares.length ? shares.reduce((s, x) => s + x, 0) / shares.length : 0;
  return Math.round(ABILITY_MIN_COOLDOWN_SECONDS * (1 + avg * BALANCE.ABILITY_COOLDOWN_SPREAD));
}
