// Checksum.test.js — holat nazorat yig'indisi (manba-kod R-2)
import { it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { ONLINE, TICKS_PER_SECOND } from '../../src/sim/core/constants.js';

it('bir xil urug\' va buyruqlar — bir xil yig\'indi; boshqa buyruq — boshqa; hodisa har 5 s', () => {
  const a = new Simulation({ seed: 7 });
  const b = new Simulation({ seed: 7 });
  const seen = [];
  a.events.on(EVENTS.CHECKSUM, (e) => seen.push(e));
  const hq = a.world.buildingsOf('usa').find((x) => x.type === 'hq');
  for (const s of [a, b]) s.issueCommand('usa', { type: 'PRODUCE', buildingId: hq.id, unitType: 'builder' });
  const n = ONLINE.CHECKSUM_SECONDS * TICKS_PER_SECOND;
  for (let i = 0; i < 2 * n; i++) { a.step(); b.step(); }
  expect(a.world.checksum()).toBe(b.world.checksum());
  expect(seen.map((e) => e.tick)).toEqual([n, 2 * n]);
  expect(seen[1].checksum).toBe(a.world.checksum());
  expect(Number.isInteger(seen[0].checksum) && seen[0].checksum >= 0).toBe(true);
  // b ga qo'shimcha buyruq — holat farq qiladi
  b.issueCommand('usa', { type: 'PRODUCE', buildingId: hq.id, unitType: 'builder' });
  a.step();
  b.step();
  expect(a.world.checksum()).not.toBe(b.world.checksum());
  // Pul o'zgarsa ham farq qiladi
  const c = new Simulation({ seed: 7 });
  const before = c.world.checksum();
  c.world.countries.usa.money += 1;
  expect(c.world.checksum()).not.toBe(before);
});
