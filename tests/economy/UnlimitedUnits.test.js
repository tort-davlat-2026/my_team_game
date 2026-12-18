import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { createBuilding, queueUnit } from '../../src/sim/economy/Building.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { REJECT } from '../../src/sim/core/Commands.js';
import { UNIT_CAP, UNLIMITED_UNITS, unitCapOf, COUNTRY_IDS } from '../../src/sim/core/constants.js';

// Qonun 01, 21-band: Germaniyaga birlik chegarasi yo'q, boshqalarga UNIT_CAP
describe('Cheksiz birlik (UNLIMITED_UNITS)', () => {
  it("ro'yxatda faqat Germaniya; odam Germaniyaga Infinity, AI Germaniyaga va boshqalarga UNIT_CAP", () => {
    expect(UNLIMITED_UNITS.countries).toEqual(['germany']);
    expect(unitCapOf('germany', true)).toBe(Infinity);
    expect(unitCapOf('germany', false)).toBe(UNIT_CAP);
    for (const id of COUNTRY_IDS.filter((x) => x !== 'germany')) expect(unitCapOf(id, true)).toBe(UNIT_CAP);
  });

  /** Davlatga UNIT_CAP ta birlik qo'yib, kazarmada piyoda navbatga qo'yishga urinadi. */
  function fillAndQueue(owner, ai = false) {
    const { world } = new Simulation({ seed: 9 });
    if (ai) world.countries[owner].controller = { onTick: () => [] }; // AI boshqaradi
    const home = world.grid.baseOrigin(owner);
    const b = createBuilding(world, owner, 'barracks', home.tx + 4, home.ty + 10, true);
    for (let i = 0; i < UNIT_CAP; i++) createUnit(world, owner, 'infantry', b.x, b.y);
    world.countries[owner].money = 100000;
    return queueUnit(world, owner, b.id, 'infantry');
  }

  it('Germaniya 60 birlikdan keyin ham navbatga qo\'ya oladi', () => {
    expect(fillAndQueue('germany').ok).toBe(true);
  });

  it('AI boshqargan Germaniya 60 da to\'xtaydi', () => {
    expect(fillAndQueue('germany', true)).toEqual({ ok: false, reason: REJECT.UNIT_CAP });
  });

  it('boshqa davlat 60 da to\'xtaydi', () => {
    const other = COUNTRY_IDS.find((x) => x !== 'germany');
    expect(fillAndQueue(other)).toEqual({ ok: false, reason: REJECT.UNIT_CAP });
  });
});
