// unitTypes.js — birlik ko'rsatkichlari: asosiy qiymat + davlat modifierlari + maxsus birlik (egasi: Sardor).
// STUB: Sardor almashtiradi (modifierlarni qo'llash: % → ko'paytuvchi; maxsus birlik config.special dan).
import { UNIT_STATS } from '../core/constants.js';
import { specialUnitCost } from '../balance/costFormula.js';

/**
 * Davlat uchun birlik ko'rsatkichlari.
 * @param {object} world
 * @param {string} owner — davlat ID
 * @param {'infantry'|'tank'|'artillery'|'special'} type
 * @returns {{cost:number,hp:number,damage:number,range:number,speed:number,buildTime:number,archetype:string,
 *   minRange?:number, splash?:number, projectiles?:number, vsInfantry?:number, vsVehicle?:number, vsBuilding?:number}}
 */
export function getUnitStats(world, owner, type) {
  // STUB: Sardor almashtiradi — hozircha modifierlarsiz asosiy qiymatlar
  if (type === 'special') {
    const special = world.countries[owner]?.config?.special;
    if (special) return { ...special, cost: specialUnitCost(special) };
    return { ...UNIT_STATS.tank };
  }
  return { ...UNIT_STATS[type] };
}
