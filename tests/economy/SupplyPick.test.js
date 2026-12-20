// SupplyPick.test.js — yig'uvchi ombor tanlashi: eng yaqin, xavfli ombor chetga (qonun 01, 8-band; manba-kod I-1)
import { it, expect } from 'vitest';
import { createUnit } from '../../src/sim/units/Unit.js';
import { TILE_SIZE, SUPPLY } from '../../src/sim/core/constants.js';
import { distanceToRectPx } from '../../src/sim/economy/Workers.js';
import { makeSim, hqOf, run } from '../economy/helpers.js';

function nearestSupplies(w, x, y) {
  return [...w.supplies].filter((s) => s.boxes > 0).sort((a, b) => distanceToRectPx(x, y, a) - distanceToRectPx(x, y, b));
}

it('yig\'uvchi eng yaqin omborni oladi; yonida dushman tanki ko\'rinsa — keyingi xavfsiz omborga', () => {
  const sim = makeSim();
  const w = sim.world;
  const hq = hqOf(w, 'usa');
  for (const u of [...w.entities.values()]) if (u.kind === 'unit' && u.owner === 'usa') u.hp = 0;
  const x = (hq.tx - 1 + 0.5) * TILE_SIZE;
  const y = (hq.ty + hq.h + 0.5) * TILE_SIZE;
  const [near, second] = nearestSupplies(w, x, y);
  expect(near && second).toBeTruthy();
  const c1 = createUnit(w, 'usa', 'collector', x, y);
  run(sim, 2);
  expect(c1.task?.supplyId).toBe(near.id);
  // Dushman tanki eng yaqin ombor yonida (ko'rinadigan joyda) — yangi yig'uvchi boshqa omborni tanlaydi
  const enemy = createUnit(w, 'russia', 'tank', (near.tx + near.w + 0.5) * TILE_SIZE, (near.ty + 0.5) * TILE_SIZE);
  enemy.order = { type: 'guard', x: enemy.x, y: enemy.y, posted: true };
  enemy.cooldown = 1e9;
  createUnit(w, 'usa', 'builder', (near.tx - 0.5) * TILE_SIZE, (near.ty + 0.5) * TILE_SIZE); // ko'z: ombor atrofi ko'rinsin
  sim.step(); // tuman yangilansin
  const c2 = createUnit(w, 'usa', 'collector', x, y);
  run(sim, 2);
  expect(c2.task?.supplyId).not.toBe(near.id);
  expect(c2.task?.supplyId).not.toBeNull();
  expect(distanceToRectPx(enemy.x, enemy.y, near)).toBeLessThanOrEqual(SUPPLY.AVOID_ENEMY_TILES * TILE_SIZE);
  // Hamma ombor xavfli bo'lsa — baribir eng yaqini (yig'uvchi to'xtab qolmaydi)
  w.supplies = w.supplies.filter((s) => s === near || s.boxes <= 0);
  const c3 = createUnit(w, 'usa', 'collector', x, y);
  run(sim, 2);
  expect(c3.task?.supplyId).toBe(near.id);
});
