// Magazine.test.js — magazin va qayta yuklash (qonun 02, 3-band; manba-kod J-3)
import { it, expect } from 'vitest';
import { createUnit } from '../../src/sim/units/Unit.js';
import { UNIT_STATS, TILE_SIZE, TICKS_PER_SECOND, JET } from '../../src/sim/core/constants.js';
import { makeSim, run } from '../economy/helpers.js';

it('raketachi clip ta otadi, keyin reloadSeconds jim turadi; o\'rtacha zarar/soniya 24 atrofida', () => {
  const sim = makeSim();
  const w = sim.world;
  const r = createUnit(w, 'usa', 'rocket', 20 * TILE_SIZE, 20 * TILE_SIZE);
  const tank = createUnit(w, 'russia', 'tank', 22 * TILE_SIZE, 20 * TILE_SIZE);
  tank.hp = tank.maxHp = 100000;
  expect(r.clip).toBe(UNIT_STATS.rocket.clip);
  expect(r.ammo).toBe(r.clip);
  const shots = []; // har zarba tiki
  let last = tank.hp;
  for (let i = 0; i < 10 * TICKS_PER_SECOND; i++) {
    sim.step();
    if (tank.hp < last) shots.push(w.tick);
    last = tank.hp;
  }
  // Sikl 4 s (0,1,2 | 4,5,6 | 8,9,10): 10 s ichida 8–9 zarba
  expect(shots.length).toBeGreaterThanOrEqual(8);
  expect(shots.length).toBeLessThanOrEqual(9);
  const gaps = shots.slice(1).map((t, i) => t - shots[i]);
  expect(Math.max(...gaps)).toBeGreaterThanOrEqual(UNIT_STATS.rocket.reloadSeconds * TICKS_PER_SECOND);
  expect(Math.min(...gaps)).toBe(TICKS_PER_SECOND);
  const dealt = 100000 - tank.hp;
  // 24/s × 10 s (missile → tank qatori 1) ≈ 240 ± bir zarba
  expect(dealt).toBeGreaterThanOrEqual(UNIT_STATS.rocket.damage * 8);
  expect(dealt).toBeLessThanOrEqual(UNIT_STATS.rocket.damage * 9);
});

it('cheksiz magazinli birlik har soniya otadi; reaktiv magazini JET.AMMO — unit.ammo', () => {
  const sim = makeSim();
  const w = sim.world;
  const inf = createUnit(w, 'usa', 'infantry', 20 * TILE_SIZE, 20 * TILE_SIZE);
  expect(inf.clip).toBe(0);
  const tank = createUnit(w, 'russia', 'tank', 22 * TILE_SIZE, 20 * TILE_SIZE);
  tank.hp = tank.maxHp = 100000;
  const before = tank.hp;
  run(sim, 5 * TICKS_PER_SECOND);
  expect(before - tank.hp).toBeGreaterThan(0);
  const jet = createUnit(w, 'usa', 'fighter', 500, 500);
  expect(jet.clip).toBe(JET.AMMO);
  expect(jet.ammo).toBe(JET.AMMO);
  expect(jet.flight.ammo).toBeUndefined();
});
