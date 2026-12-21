import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { unlockProblem, missingUnitRequirement } from '../../src/sim/economy/Building.js';
import { REJECT } from '../../src/sim/core/Commands.js';
import { UNLOCK_ALL, BUILDING_STATS, UNIT_STATS, COUNTRY_IDS } from '../../src/sim/core/constants.js';

// Qonun 03, 12-band: Germaniyaga bino va texnika talabi (requires) yo'q; boshqalarga bor
describe('Hammasi ochiq (UNLOCK_ALL)', () => {
  const sim = new Simulation({ seed: 4 });
  const ents = () => sim.world.entities.values();
  const other = COUNTRY_IDS.find((id) => id !== 'germany');
  const lockedBuilding = Object.keys(BUILDING_STATS).find((t) => (BUILDING_STATS[t].requires ?? []).length > 0);
  const lockedUnit = Object.keys(UNIT_STATS).find((t) => (UNIT_STATS[t].requires ?? []).length > 0);

  it("ro'yxatda faqat Germaniya", () => {
    expect(UNLOCK_ALL.countries).toEqual(['germany']);
  });

  it("Germaniya boshidan talabli binoni qura oladi, boshqa davlat yo'q", () => {
    expect(lockedBuilding).toBeDefined();
    expect(unlockProblem(ents(), 'germany', lockedBuilding)).toBe(null);
    expect(unlockProblem(ents(), other, lockedBuilding)).toBe(REJECT.NOT_UNLOCKED);
  });

  it('Germaniyada bino soni cheklanmaydi, faqat strategik qurol bitta; boshqa davlatda shtab bitta', () => {
    expect(unlockProblem(ents(), 'germany', 'hq')).toBe(null);
    expect(unlockProblem(ents(), other, 'hq')).toBe(REJECT.LIMIT_REACHED);
  });

  it("Germaniya talabli texnikani tex. markazsiz chiqara oladi, boshqa davlat yo'q", () => {
    expect(lockedUnit).toBeDefined();
    const buildings = sim.world.buildingsOf('germany');
    expect(missingUnitRequirement(buildings, 'germany', lockedUnit)).toBe(null);
    expect(missingUnitRequirement(sim.world.buildingsOf(other), other, lockedUnit)).not.toBe(null);
  });
});
