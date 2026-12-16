// buildingTypes.js — bino ko'rsatkichlari (yadro). Maxsus birlik — Building.producesOf (config.special.producedAt).
import { BUILDING_STATS } from '../core/constants.js';

/**
 * Bino ko'rsatkichlari: {cost, hp, w, h, produces[], damage?, range?}.
 * @param {'hq'|'barracks'|'factory'|'tower'|'wall'} type
 */
export function getBuildingStats(type) {
  return BUILDING_STATS[type];
}
