// Healing.test.js — davolash manbalari qo'shilmaydi (qonun 01, 16-band; manba-kod J-5)
import { it, expect } from 'vitest';
import { createUnit } from '../../src/sim/units/Unit.js';
import { createBuilding } from '../../src/sim/economy/Building.js';
import { healEntity } from '../../src/sim/core/World.js';
import { TILE_SIZE, TICKS_PER_SECOND, REPAIR_RATE, VETERANCY, HEALING } from '../../src/sim/core/constants.js';
import { makeSim, hqOf, freeSpotNear, run } from '../economy/helpers.js';

it('healEntity: bir tikda bitta manba; keyingi tikda yana', () => {
  const e = { hp: 100, maxHp: 1000, healedTick: -1 };
  expect(HEALING.STACK).toBe(false);
  expect(healEntity(e, 10, 5)).toBe(true);
  expect(healEntity(e, 10, 5)).toBe(false); // teng manba — qo'shilmaydi
  expect(e.hp).toBe(110);
  expect(healEntity(e, 4, 5)).toBe(false); // kuchsizroq — qo'shilmaydi
  expect(healEntity(e, 15, 5)).toBe(true); // kuchliroq — faqat farqi (eng kattasi qoladi)
  expect(e.hp).toBe(115);
  expect(healEntity(e, 10, 6)).toBe(true);
  expect(e.hp).toBe(125);
  e.hp = e.maxHp;
  expect(healEntity(e, 10, 7)).toBe(false);
});

it('veteran tank zavod yonida: zavod ta\'miri (9/s) va veteran davolash (10/s) qo\'shilmaydi — eng kattasi', () => {
  const sim = makeSim();
  const w = sim.world;
  const hq = hqOf(w, 'usa');
  const { tx, ty } = freeSpotNear(w, 'usa', 'factory');
  const f = createBuilding(w, 'usa', 'factory', tx, ty, true);
  const tank = createUnit(w, 'usa', 'tank', (f.tx - 1 + 0.5) * TILE_SIZE, (f.ty + 0.5) * TILE_SIZE);
  tank.veterancy = 2; // o'z-o'zini davolaydi (10 jon/s)
  tank.hp = 100;
  run(sim, TICKS_PER_SECOND);
  const repairOnly = tank.maxHp * REPAIR_RATE; // 9 jon/s
  const veteran = VETERANCY.healPerTick * TICKS_PER_SECOND; // 10 jon/s
  expect(tank.hp - 100).toBeCloseTo(Math.max(repairOnly, veteran), 5);
  expect(tank.hp - 100).toBeLessThan(repairOnly + veteran);
  // Zavoddan uzoqda — veteran davolash o'zi ishlaydi
  tank.x = hq.x - 20 * TILE_SIZE;
  tank.hp = 100;
  run(sim, TICKS_PER_SECOND);
  expect(tank.hp - 100).toBeCloseTo(VETERANCY.healPerTick * TICKS_PER_SECOND, 5);
});
