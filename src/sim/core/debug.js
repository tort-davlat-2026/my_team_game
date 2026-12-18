// debug.js — sinov rejimlari uchun yordamchilar (egasi: Savron). O'yin qoidalarida ishlatilmaydi.
import { createBuilding } from '../economy/Building.js';
import { STRESS_TEST, BASE_SIZE, MAP_PX, TILE_SIZE } from './constants.js';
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

/**
 * ?test=havo — reaktiv samolyotlarni ko'rish sinovi (o'qituvchi, 2026-12-18): Germaniyaga Aviazavod (aerodrom) va
 * 4 ta reaktiv samolyot, 18 plitka narida AQShning 6 ta tanki. Samolyotlar tanklarga hujum qilib boradi.
 * @returns {number} yaratilgan samolyotlar soni (Germaniya yo'q bo'lsa 0)
 */
export function spawnAirShow(world) {
  if (!world.countries.germany || !world.countries.usa) return 0;
  const home = world.grid.baseOrigin('germany');
  const pad = createBuilding(world, 'germany', 'techCenter', home.tx + 4, home.ty + 10, true);
  if (!pad) return 0;
  const T = TILE_SIZE;
  const ex = Math.min(MAP_PX - 3 * T, Math.max(3 * T, pad.x + 18 * T));
  const ey = Math.min(MAP_PX - 3 * T, Math.max(3 * T, pad.y + 6 * T));
  for (let i = 0; i < 6; i++) createUnit(world, 'usa', 'tank', ex + (i % 3) * T, ey + Math.floor(i / 3) * T);
  const types = ['typhoon', 'f22', 'su57', 'b21'];
  types.forEach((type, i) => {
    const jet = createUnit(world, 'germany', type, pad.x + (i - 1.5) * 2 * T, pad.y - 3 * T);
    jet.order = { type: 'attackMove', x: ex, y: ey };
  });
  return types.length;
}
