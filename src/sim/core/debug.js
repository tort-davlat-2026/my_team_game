// debug.js — sinov rejimlari uchun yordamchilar (egasi: Savron). O'yin qoidalarida ishlatilmaydi.
import { STRESS_TEST, BASE_SIZE, MAP_PX } from './constants.js';
import { createUnit } from '../units/Unit.js';

/**
 * ?test=stress: har tirik davlatga 60 tadan birlik qo'yadi (bazaning markazga qaragan qismida, bo'sh plitkalarga)
 * va hammasini xarita markaziga ATTACK_MOVE qiladi. Faqat o'yin boshida (tick 0) chaqiriladi.
 * @returns {number} yaratilgan birliklar soni
 */
export function spawnStressArmy(world) {
  let created = 0;
  for (const [owner, country] of Object.entries(world.countries)) {
    if (!country.alive) continue;
    let n = 0;
    // Mahalliy koordinatada markazga yaqin burchakdan (23,23) orqaga qarab bo'sh plitka qidiramiz
    for (let ly = BASE_SIZE - 1; ly >= 0 && n < STRESS_TEST.UNITS_PER_COUNTRY; ly--) {
      for (let lx = BASE_SIZE - 1; lx >= 0 && n < STRESS_TEST.UNITS_PER_COUNTRY; lx--) {
        const { tx, ty } = world.grid.localToMap(owner, lx, ly);
        if (!world.grid.passable(tx, ty)) continue;
        const { x, y } = world.grid.tileToWorld(tx, ty);
        const unit = createUnit(world, owner, STRESS_TEST.MIX[n % STRESS_TEST.MIX.length], x, y);
        unit.order = { type: 'attackMove', x: MAP_PX / 2, y: MAP_PX / 2 };
        n += 1;
      }
    }
    created += n;
  }
  return created;
}
