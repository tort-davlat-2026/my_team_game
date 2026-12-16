// costFormula.js — maxsus birlik narxi, kuchi va qobiliyat qayta tiklanishi (egasi: Salohiddin).
import { UNIT_STATS, ABILITY_MIN_COOLDOWN_SECONDS } from '../core/constants.js';

/**
 * Birlik kuchi tankka nisbatan (tank = 1). Maxsus birlik uchun ≤ BALANCE.SPECIAL_POWER_MAX_RATIO bo'lishi shart.
 * @param {{hp:number, damage:number, range:number, speed:number}} stats
 */
export function powerRatio(stats) {
  // STUB: Salohiddin almashtiradi (tavsiya etilgan formula CONTRACTS.md da)
  void stats;
  return 1;
}

/** Maxsus birlik narxi (tank ko'rsatkichlarida ~200). */
export function specialUnitCost(special) {
  // STUB: Salohiddin almashtiradi
  void special;
  return UNIT_STATS.tank.cost;
}

/** Qobiliyat qayta tiklanish vaqti soniyada (kamida 60). */
export function abilityCooldownSeconds(ability) {
  // STUB: Salohiddin almashtiradi
  void ability;
  return ABILITY_MIN_COOLDOWN_SECONDS;
}
