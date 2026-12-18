import { it, expect } from 'vitest';
import { processCommand } from '../../src/sim/core/Commands.js';
import { createBuilding } from '../../src/sim/economy/Building.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { TILE_SIZE, TICKS_PER_SECOND } from '../../src/sim/core/constants.js';
import { makeSim, freeSpotNear, run } from './helpers.js';

function setup() {
  const sim = makeSim();
  const w = sim.world;
  const me = w.countries.usa;
  const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
  const b = createBuilding(w, 'usa', 'barracks', tx, ty, true);
  const well = w.wells.find(v => !v.owner);
  const u = createUnit(w, 'usa', 'infantry', (well.tx + 0.5) * TILE_SIZE, (well.ty + 0.5) * TILE_SIZE);
  const research = () => processCommand(w, 'usa', { type: 'RESEARCH', buildingId: b.id, upgrade: 'capture' });
  const capture = () => processCommand(w, 'usa', { type: 'CAPTURE', wellId: well.id, unitIds: [u.id] });
  return { sim, w, me, b, well, u, research, capture };
}

it('tadqiqot bir marta to‘lanadi, oddiy turish va STOP egallashga yetmaydi', () => {
  const { sim, me, well, u, research, capture } = setup();
  const money = me.money;
  expect(capture().ok).toBe(false);
  expect(research().ok).toBe(true);
  expect(research().ok).toBe(false);
  expect(me.money).toBe(money - 250);
  run(sim, 30 * TICKS_PER_SECOND - 1);
  expect(capture().ok).toBe(false);
  sim.step();
  expect(well.captureProgress).toBe(0);
  expect(research().ok).toBe(false);
  expect(capture().ok).toBe(true);
  run(sim, 15);
  expect(well.captureProgress).toBe(15);
  sim.issueCommand('usa', { type: 'STOP', unitIds: [u.id] });
  sim.step();
  expect(well.captureProgress).toBe(0);
});

it('mablag‘ yetmasa yoki kazarma yo‘q qilinsa tadqiqot ochilmaydi', () => {
  const { sim, me, b, research } = setup();
  me.money = 249;
  expect(research().ok).toBe(false);
  me.money = 250;
  expect(research().ok).toBe(true);
  b.hp = 0;
  sim.step();
  expect(me.research).toBeNull();
  expect(me.upgrades.has('capture')).toBe(false);
});
