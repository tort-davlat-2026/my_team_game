// buildingTypes.js — bino ko'rsatkichlari (egasi: Salohiddin).
import { BUILDING_STATS } from '../core/constants.js';

/**
 * Bino ko'rsatkichlari: {cost, hp, w, h, produces[], damage?, range?}.
 * @param {'hq'|'barracks'|'factory'|'tower'|'wall'} type
 */
export function getBuildingStats(type) {
  // STUB: Salohiddin almashtiradi (masalan, maxsus birlikni produces ga qo'shish)
  return BUILDING_STATS[type];
}
