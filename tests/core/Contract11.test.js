// CONTRACTS.md v1.1 qo'shimchalari: ATTACK_MOVE, world.units/world.economy, stress-test.
import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { COMMANDS, REJECT, processCommand } from '../../src/sim/core/Commands.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { spawnStressArmy } from '../../src/sim/core/debug.js';
import { STRESS_TEST, COUNTRY_IDS, UNIT_TUNING, MAP_PX } from '../../src/sim/core/constants.js';

describe('ATTACK_MOVE buyrug\'i', () => {
  it("order = {type:'attackMove', x, y}, path va targetId tozalanadi", () => {
    const sim = new Simulation({ seed: 1 });
    const u = createUnit(sim.world, 'usa', 'tank', 400, 900);
    u.targetId = 5;
    u.path = [{ tx: 1, ty: 1 }];
    // Buyruqning o'zi (step emas): harakat tizimi shu tikning o'zida yangi yo'lni hisoblab qo'yadi
    processCommand(sim.world, 'usa', { type: COMMANDS.ATTACK_MOVE, unitIds: [u.id], x: 1500, y: 1500 });
    expect(u.order).toEqual({ type: 'attackMove', x: 1500, y: 1500 });
    expect(u.targetId).toBeNull();
    // Eski yo'l tashlanadi. Yangisini harakat tizimi shu tikning o'zida hisoblashi mumkin (§4.2), shuning uchun null ni kutmaymiz (Issue #21)
    expect(u.path).not.toEqual([{ tx: 1, ty: 1 }]);
  });

  it('MOVE bilan bir xil tekshiruvlar: xaritadan tashqari va begona birlik rad etiladi', () => {
    const sim = new Simulation({ seed: 1 });
    const rejected = [];
    sim.events.on(EVENTS.COMMAND_REJECTED, (e) => rejected.push(e.reason));
    const mine = createUnit(sim.world, 'usa', 'infantry', 400, 900);
    const enemy = createUnit(sim.world, 'russia', 'infantry', 2600, 900);
    sim.issueCommand('usa', { type: COMMANDS.ATTACK_MOVE, unitIds: [mine.id], x: MAP_PX + 1000, y: 10 });
    sim.issueCommand('usa', { type: COMMANDS.ATTACK_MOVE, unitIds: [enemy.id], x: 10, y: 10 });
    sim.step();
    expect(rejected).toEqual([REJECT.OUT_OF_BOUNDS, REJECT.NO_UNITS]);
  });
});

describe('Modullar uchun ichki joy', () => {
  it("world.units (Sardor) va world.economy (Salohiddin) bo'sh obyekt sifatida bor", () => {
    const sim = new Simulation({ seed: 1 });
    expect(sim.world.units).toEqual({});
    expect(sim.world.economy).toEqual({});
  });

  it('UNIT_TUNING kalitlari bor', () => {
    expect(UNIT_TUNING.PATHS_PER_TICK).toBeGreaterThan(0);
    expect(UNIT_TUNING.RADIUS_PX.infantry).toBeGreaterThan(0);
    expect(UNIT_TUNING.RADIUS_PX.vehicle).toBeGreaterThan(0);
  });
});

describe('spawnStressArmy (?test=stress)', () => {
  it("har davlatga 60 birlik, hammasi bo'sh plitkada va markazga attackMove", () => {
    const sim = new Simulation({ seed: 5 });
    const n = spawnStressArmy(sim.world);
    expect(n).toBe(STRESS_TEST.UNITS_PER_COUNTRY * COUNTRY_IDS.length);
    for (const id of COUNTRY_IDS) {
      // Boshlang'ich quruvchi (qonun 01, 1-band) sinov qo'shiniga kirmaydi
      const units = sim.world.unitsOf(id).filter((u) => u.type !== 'builder');
      expect(units).toHaveLength(STRESS_TEST.UNITS_PER_COUNTRY);
      for (const u of units) {
        const { tx, ty } = sim.world.grid.worldToTile(u.x, u.y);
        expect(sim.world.grid.passable(tx, ty)).toBe(true);
        expect(sim.world.grid.isInBaseArea(id, tx, ty)).toBe(true);
        expect(u.order.type).toBe('attackMove');
      }
    }
    // 240 birlik bilan 100 tik muammosiz yuradi
    for (let i = 0; i < 100; i++) sim.step();
    expect(sim.tick).toBe(100);
  });
});
