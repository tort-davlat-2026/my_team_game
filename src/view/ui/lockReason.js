// lockReason.js — yopiq birlik tugmasi sababi (Phaser'siz, test qilinadi). BuildMenu va Germaniya paneli ishlatadi:
// "Hozir yopiq" o'rniga o'yinchiga nima qilish kerakligi yoziladi (o'qituvchi, 2026-12-18).
import { BUILDING_TYPES } from '../../sim/core/constants.js';
import { producesOf } from '../../sim/economy/Building.js';

/**
 * Birlik nega chiqarilmasligi: talab yetishmaydi, chiqaruvchi bino qurilmoqda yoki umuman yo'q.
 * @param {object} world
 * @param {string} countryId
 * @param {string} type — birlik turi
 * @param {{plant?:string, missing?:string|null, names:Object<string,string>, aviation?:boolean}} opts
 *   plant — tugmadagi bino nomi, missing — yetishmayotgan talab, names — bino nomlari (BUILDING_NAMES)
 * @returns {string}
 */
export function unitLockReason(world, countryId, type, { plant, missing = null, names, aviation = false }) {
  const name = (t) => {
    const n = names[t] ?? t;
    return aviation ? n.replace('Tex. markaz', 'Aviazavod') : n;
  };
  if (missing) return 'Kerak: ' + name(missing);
  const makers = BUILDING_TYPES.filter((t) => producesOf(world, { owner: countryId, type: t }).includes(type));
  const building = world.buildingsOf(countryId).find((b) => makers.includes(b.type) && b.hp > 0 && !b.selling && !b.completed);
  if (building) return name(building.type) + ' qurilmoqda';
  return (plant ?? (makers.length ? name(makers[0]) : 'Kerakli bino')) + ' quring';
}
