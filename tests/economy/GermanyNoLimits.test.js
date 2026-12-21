// Germaniya cheklovlarsiz (o'qituvchi qarori 2026-12-18): qonun 01, 21-band (birlik 200), qonun 03, 12-band
// (energiya doim yetadi, tadqiqotlar tayyor, binolar soni cheklanmaydi — strategik qurol bittaligicha).
import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { createBuilding, queueUnit, unlockProblem, hasPower, powerRate } from '../../src/sim/economy/Building.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { REJECT } from '../../src/sim/core/Commands.js';
import { UNIT_CAP, UNIT_CAP_BY_COUNTRY, UPGRADES, unitCapOf, COUNTRY_IDS } from '../../src/sim/core/constants.js';

const others = COUNTRY_IDS.filter((x) => x !== 'germany');

describe('Germaniya: birlik chegarasi 200', () => {
  it('Germaniyaga 200 (odam ham, AI ham), boshqalarga UNIT_CAP', () => {
    expect(UNIT_CAP_BY_COUNTRY.germany).toBe(200);
    expect(unitCapOf('germany', true)).toBe(200);
    expect(unitCapOf('germany', false)).toBe(200);
    for (const id of others) expect(unitCapOf(id, true)).toBe(UNIT_CAP);
  });

  /** Davlatga n ta birlik qo'yib, kazarmada piyoda navbatga qo'yishga urinadi. */
  function fillAndQueue(owner, n) {
    const { world } = new Simulation({ seed: 9 });
    const home = world.grid.baseOrigin(owner);
    const b = createBuilding(world, owner, 'barracks', home.tx + 4, home.ty + 10, true);
    for (const u of world.unitsOf(owner)) world.removeEntity(u.id);
    for (let i = 0; i < n; i++) createUnit(world, owner, 'infantry', b.x, b.y);
    world.countries[owner].money = 100000;
    return queueUnit(world, owner, b.id, 'infantry');
  }

  it('Germaniya 60 dan keyin ham chiqaradi, 200 da to\'xtaydi', () => {
    expect(fillAndQueue('germany', UNIT_CAP).ok).toBe(true);
    expect(fillAndQueue('germany', 200)).toEqual({ ok: false, reason: REJECT.UNIT_CAP });
  });

  it('boshqa davlat 60 da to\'xtaydi', () => {
    expect(fillAndQueue(others[0], UNIT_CAP)).toEqual({ ok: false, reason: REJECT.UNIT_CAP });
  });
});

describe('Germaniya: energiya, tadqiqot, bino soni', () => {
  it('energiya doim yetadi, boshqalarga oddiy qoida', () => {
    const { world } = new Simulation({ seed: 3 });
    world.countries.germany.power = { produced: 0, used: 20 };
    expect(hasPower(world.countries.germany)).toBe(true);
    expect(powerRate(world.countries.germany)).toBe(1);
    world.countries[others[0]].power = { produced: 0, used: 20 };
    expect(hasPower(world.countries[others[0]])).toBe(false);
  });

  it('umumiy tadqiqotlar boshidan tayyor, boshqalarda yo\'q', () => {
    const { world } = new Simulation({ seed: 3 });
    for (const k of Object.keys(UPGRADES).filter((k) => !UPGRADES[k].local)) expect(world.countries.germany.upgrades.has(k), k).toBe(true);
    expect(world.countries[others[0]].upgrades.size).toBe(0);
  });

  it('Aviazavod va shtab bir nechta quriladi, strategik qurol bitta', () => {
    const { world } = new Simulation({ seed: 3 });
    const home = world.grid.baseOrigin('germany');
    createBuilding(world, 'germany', 'techCenter', home.tx + 4, home.ty + 10, true);
    createBuilding(world, 'germany', 'superweapon', home.tx + 10, home.ty + 10, true);
    const all = () => world.entities.values();
    expect(unlockProblem(all(), 'germany', 'techCenter')).toBe(null);
    expect(unlockProblem(all(), 'germany', 'hq')).toBe(null);
    expect(unlockProblem(all(), 'germany', 'superweapon')).toBe(REJECT.LIMIT_REACHED);
    const ohome = world.grid.baseOrigin(others[0]);
    createBuilding(world, others[0], 'factory', ohome.tx + 10, ohome.ty + 10, true);
    createBuilding(world, others[0], 'techCenter', ohome.tx + 4, ohome.ty + 10, true);
    expect(unlockProblem(all(), others[0], 'techCenter')).toBe(REJECT.LIMIT_REACHED);
  });
});
