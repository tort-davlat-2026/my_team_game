import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { START_MONEY, UNLIMITED_MONEY, COUNTRY_IDS } from '../../src/sim/core/constants.js';

// Qonun 01, 20-band: Germaniya puli doimo cheksiz, boshqalarniki oddiy
describe('Cheksiz pul (UNLIMITED_MONEY)', () => {
  it("ro'yxatda faqat Germaniya bor", () => {
    expect(UNLIMITED_MONEY.countries).toEqual(['germany']);
  });

  it("Germaniya cheksiz pul bilan boshlaydi, qolganlar START_MONEY bilan", () => {
    const sim = new Simulation({ seed: 1 });
    for (const id of COUNTRY_IDS) {
      const c = sim.world.countries[id];
      if (!c) continue;
      if (id === 'germany') {
        expect(c.unlimitedMoney).toBe(true);
        expect(c.money).toBe(UNLIMITED_MONEY.amount);
      } else {
        expect(c.unlimitedMoney).toBe(false);
        expect(c.money).toBe(START_MONEY);
      }
    }
  });

  it("sarflangan pul keyingi tikda to'ldiriladi va statistikaga kirmaydi", () => {
    const sim = new Simulation({ seed: 2 });
    const de = sim.world.countries.germany;
    de.money = 5;
    const collected = de.stats.moneyCollected;
    sim.step();
    expect(de.money).toBe(UNLIMITED_MONEY.amount);
    expect(de.stats.moneyCollected).toBe(collected);
    expect(sim.getView('germany').me.unlimitedMoney).toBe(true);
  });

  it("boshqa davlat puli to'ldirilmaydi", () => {
    const sim = new Simulation({ seed: 3 });
    const other = COUNTRY_IDS.find((id) => id !== 'germany' && sim.world.countries[id]);
    sim.world.countries[other].money = 5;
    sim.step();
    expect(sim.world.countries[other].money).toBeLessThan(UNLIMITED_MONEY.amount);
  });
});
