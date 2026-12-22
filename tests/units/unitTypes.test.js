// unitTypes.js va createUnit testlari (Sardor, 1-qadam).
import { describe, it, expect } from 'vitest';
import { getUnitStats } from '../../src/sim/units/unitTypes.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { UNIT_TAGS, UNIT_STATS } from '../../src/sim/core/constants.js';
import { specialUnitCost } from '../../src/sim/balance/costFormula.js';

/** getUnitStats faqat world.countries[owner].config ni o'qiydi — shuning uchun soxta dunyo yetadi. */
function fakeWorld(config) {
  return { countries: { russia: { config } } };
}

const RUSSIA_LIKE = {
  modifiers: {
    infantry: { hp: 10, speed: 5, cost: -20 }, // damage, range yo'q → 0
    tank: { hp: -10 },
    artillery: { range: 15 },
  },
  special: {
    name: 'Raketa qurilmasi', archetype: 'vehicle', producedAt: 'factory',
    hp: 220, damage: 50, range: 11, speed: 0.8, buildTime: 16,
    vsInfantry: 1.2, vsVehicle: 0.8, splash: 1, projectiles: 3,
  },
};

describe('getUnitStats: modifierlar', () => {
  it('asosiy qiymat × (1 + modifier/100), yo\'q kalit = 0', () => {
    const s = getUnitStats(fakeWorld(RUSSIA_LIKE), 'russia', 'infantry');
    expect(s.hp).toBe(110); // 100 × 1.10
    expect(s.speed).toBeCloseTo(1.68); // 1.6 × 1.05
    expect(s.cost).toBe(40); // 50 × 0.80
    expect(s.damage).toBe(UNIT_STATS.infantry.damage);
    expect(s.range).toBe(UNIT_STATS.infantry.range);
  });

  it("zararli modifier ham qo'llanadi, buildTime va archetype o'zgarmaydi", () => {
    const tank = getUnitStats(fakeWorld(RUSSIA_LIKE), 'russia', 'tank');
    expect(tank.hp).toBe(405); // 450 × 0.90
    expect(tank.buildTime).toBe(UNIT_STATS.tank.buildTime);
    expect(tank.archetype).toBe('vehicle');
  });

  it('artilleriyaning minRange va splash maydonlari saqlanadi', () => {
    const art = getUnitStats(fakeWorld(RUSSIA_LIKE), 'russia', 'artillery');
    expect(art.range).toBeCloseTo(10.35); // 9 × 1.15
    expect(art.minRange).toBe(UNIT_STATS.artillery.minRange);
    expect(art.splash).toBe(UNIT_STATS.artillery.splash);
  });

  it("modifiers bo'lmasa yoki davlat yo'q bo'lsa — asosiy qiymatlar", () => {
    expect(getUnitStats(fakeWorld({}), 'russia', 'tank')).toEqual({ ...UNIT_STATS.tank, tags: UNIT_TAGS.tank }); // tags — R-1
    expect(getUnitStats({ countries: {} }, 'usa', 'infantry')).toEqual({ ...UNIT_STATS.infantry, tags: UNIT_TAGS.infantry });
  });

  it('constants.js dagi UNIT_STATS o\'zgarmaydi', () => {
    getUnitStats(fakeWorld(RUSSIA_LIKE), 'russia', 'infantry');
    expect(UNIT_STATS.infantry.hp).toBe(100);
  });

  it("noma'lum tur — xato", () => {
    expect(() => getUnitStats(fakeWorld(RUSSIA_LIKE), 'russia', 'plane')).toThrow(/plane/);
  });
});

describe('getUnitStats: maxsus birlik', () => {
  it("config.special ko'rsatkichlari, narx specialUnitCost dan, standart qiymatlar to'ldiriladi", () => {
    const s = getUnitStats(fakeWorld(RUSSIA_LIKE), 'russia', 'special');
    expect(s).toEqual({
      archetype: 'vehicle', hp: 220, damage: 50, range: 11, speed: 0.8, buildTime: 16,
      vsInfantry: 1.2, vsVehicle: 0.8, vsBuilding: 1, // vsBuilding berilmagan → 1
      minRange: 0, splash: 1, projectiles: 3, clip: 0, reloadSeconds: 0, // magazin yo'q — cheksiz
      cost: specialUnitCost(RUSSIA_LIKE.special),
      tags: ['vehicle', 'hero', 'heavy'], // R-1
    });
  });

  it('modifierlar maxsus birlikka ta\'sir qilmaydi', () => {
    const cfg = { ...RUSSIA_LIKE, modifiers: { ...RUSSIA_LIKE.modifiers, special: { hp: 20 } } };
    expect(getUnitStats(fakeWorld(cfg), 'russia', 'special').hp).toBe(220);
  });
});

describe('getUnitStats: kesh', () => {
  it('bir xil so\'rovga bir xil (muzlatilgan) obyekt qaytaradi', () => {
    const world = fakeWorld(RUSSIA_LIKE);
    const a = getUnitStats(world, 'russia', 'tank');
    expect(getUnitStats(world, 'russia', 'tank')).toBe(a);
    expect(Object.isFrozen(a)).toBe(true);
  });

  it("har dunyoning keshi alohida va world.units ga tegmaydi", () => {
    const w1 = fakeWorld(RUSSIA_LIKE);
    const w2 = fakeWorld({});
    expect(getUnitStats(w1, 'russia', 'tank').hp).toBe(405);
    expect(getUnitStats(w2, 'russia', 'tank').hp).toBe(450);
    const sim = new Simulation({ seed: 1 });
    getUnitStats(sim.world, 'usa', 'tank');
    expect(sim.world.units).toEqual({});
  });
});

describe('createUnit', () => {
  it("modifierli ko'rsatkichlar bilan entity yaratadi va unitCreated chiqaradi", () => {
    const sim = new Simulation({ seed: 1 });
    const events = [];
    sim.events.on(EVENTS.UNIT_CREATED, (e) => events.push(e));
    const expected = getUnitStats(sim.world, 'usa', 'tank');
    const u = createUnit(sim.world, 'usa', 'tank', 400, 900);

    expect(sim.world.getEntity(u.id)).toBe(u);
    expect(u).toMatchObject({
      kind: 'unit', type: 'tank', owner: 'usa', x: 400, y: 900, prevX: 400, prevY: 900,
      hp: expected.hp, maxHp: expected.hp, archetype: 'vehicle',
      cost: expected.cost, damage: expected.damage, range: expected.range, speed: expected.speed,
      order: null, path: null, targetId: null, cooldown: 0, angle: 0,
      pathIndex: 0, stuckTicks: 0, effects: {},
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ unitId: u.id, owner: 'usa', type: 'tank', x: 400, y: 900 });
  });

  it('maxsus birlik ham yaratiladi', () => {
    const sim = new Simulation({ seed: 1 });
    const u = createUnit(sim.world, 'usa', 'special', 400, 900);
    expect(u.hp).toBe(sim.world.countries.usa.config.special.hp);
  });

  it("60 chegarasini tekshirmaydi (chaqiruvchining ishi, kontrakt §8.1)", () => {
    const sim = new Simulation({ seed: 1 });
    const before = sim.world.unitsOf('usa').length;
    for (let i = 0; i < 61; i++) createUnit(sim.world, 'usa', 'infantry', 400, 900);
    expect(sim.world.unitsOf('usa').length).toBe(before + 61);
  });
});
