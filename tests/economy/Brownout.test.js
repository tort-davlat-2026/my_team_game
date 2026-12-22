// Brownout.test.js — kam energiya oqibatlari bir joyda (qonun 01, 13-band; manba-kod I-6)
import { describe, it, expect } from 'vitest';
import { POWER, SUPERWEAPONS, TICKS_PER_SECOND } from '../../src/sim/core/constants.js';
import { hasPower, hasRadar, powerRate, createBuilding } from '../../src/sim/economy/Building.js';
import { updateSuperweapons } from '../../src/sim/economy/Superweapon.js';
import { updateGeneralPowers } from '../../src/sim/economy/GeneralPowers.js';
import { makeSim, freeSpotNear } from './helpers.js';

function brownout(c) {
  c.power = { produced: 0, used: 10 };
}

describe('Kam energiya (brownout)', () => {
  it("ro'yxat: radar, minora, strategik qurol, kuch taymeri, ishlab chiqarish", () => {
    expect(POWER.BROWNOUT).toEqual(['radar', 'tower', 'superweapon', 'powerCooldown', 'production']);
  });

  it('radar o\'chadi, ishlab chiqarish MIN_RATE ga tushadi', () => {
    const w = makeSim().world;
    const c = w.countries.usa;
    expect(hasRadar(w, 'usa')).toBe(true);
    brownout(c);
    expect(hasPower(c)).toBe(false);
    expect(hasRadar(w, 'usa')).toBe(false);
    expect(powerRate(c)).toBe(POWER.MIN_RATE);
    c.power = { produced: 7, used: 10 };
    expect(powerRate(c)).toBeCloseTo(0.7);
    c.power = { produced: 9, used: 10 };
    expect(powerRate(c)).toBe(POWER.MAX_RATE);
  });

  it('strategik qurol taymeri va general kuchi taymeri to\'xtaydi, energiya qaytsa yuradi', () => {
    const sim = makeSim();
    const w = sim.world;
    const c = w.countries.usa;
    const { tx, ty } = freeSpotNear(w, 'usa', 'superweapon');
    const b = createBuilding(w, 'usa', 'superweapon', tx, ty, true);
    updateSuperweapons(w);
    const slot = w.superweapons.find((s) => s.buildingId === b.id);
    const readyAt = slot.readyTick;
    expect(readyAt - (w.tick + 1)).toBe(SUPERWEAPONS[c.config.superweapon].seconds * TICKS_PER_SECOND);
    brownout(c);
    c.powerCooldowns.scout = 50;
    for (let i = 0; i < 10; i++) {
      w.tick += 1;
      updateSuperweapons(w);
      updateGeneralPowers(w);
    }
    expect(slot.paused).toBe(true);
    expect(slot.readyTick).toBe(readyAt + 10); // har to'xtagan tik taymerni suradi
    expect(c.powerCooldowns.scout).toBe(50);
    c.power = { produced: 20, used: 10 };
    w.tick += 1;
    updateSuperweapons(w);
    updateGeneralPowers(w);
    expect(slot.paused).toBe(false);
    expect(c.powerCooldowns.scout).toBe(49);
  });
});
