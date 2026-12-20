// Rally.test.js — yig'ilish nuqtasi SET_RALLY (qonun 01, 14-band; manba-kod I-5)
import { describe, it, expect } from 'vitest';
import { COMMANDS, REJECT } from '../../src/sim/core/Commands.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { TICKS_PER_SECOND, MAP_PX } from '../../src/sim/core/constants.js';
import { createBuilding, queueUnit, setRally } from '../../src/sim/economy/Building.js';
import { makeSim, hqOf, freeSpotNear, collect } from './helpers.js';

describe('SET_RALLY', () => {
  it("faqat o'z, tirik, birlik chiqaradigan binoga; x,y null — o'chiradi; xaritadan tashqari rad", () => {
    const sim = makeSim();
    const w = sim.world;
    const rejected = collect(sim, EVENTS.COMMAND_REJECTED);
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    const b = createBuilding(w, 'usa', 'barracks', tx, ty, true);
    const { tx: px, ty: py } = freeSpotNear(w, 'usa', 'powerPlant');
    const plant = createBuilding(w, 'usa', 'powerPlant', px, py, true);
    expect(setRally(w, 'usa', plant.id, 100, 100).reason).toBe(REJECT.BAD_BUILDING); // birlik chiqarmaydi
    expect(setRally(w, 'russia', b.id, 100, 100).reason).toBe(REJECT.BAD_BUILDING); // begona
    expect(setRally(w, 'usa', 999999, 100, 100).reason).toBe(REJECT.BAD_BUILDING);
    sim.issueCommand('usa', { type: COMMANDS.SET_RALLY, buildingId: b.id, x: 300, y: 400 });
    sim.issueCommand('usa', { type: COMMANDS.SET_RALLY, buildingId: b.id, x: MAP_PX + 5, y: 1 });
    sim.step();
    expect([b.rallyX, b.rallyY]).toEqual([300, 400]);
    expect(rejected.map((r) => r.reason)).toEqual([REJECT.OUT_OF_BOUNDS]);
    sim.issueCommand('usa', { type: COMMANDS.SET_RALLY, buildingId: b.id, x: null, y: null });
    sim.step();
    expect([b.rallyX, b.rallyY]).toEqual([null, null]);
  });

  it('chiqqan birlik yig\'ilish nuqtasiga yo\'l oladi', () => {
    const sim = makeSim();
    const w = sim.world;
    w.countries.usa.money = 10000;
    const hq = hqOf(w, 'usa');
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    const b = createBuilding(w, 'usa', 'barracks', tx, ty, true);
    const rally = { x: hq.x + 5 * 32, y: hq.y + 5 * 32 };
    expect(setRally(w, 'usa', b.id, rally.x, rally.y).ok).toBe(true);
    expect(queueUnit(w, 'usa', b.id, 'infantry').ok).toBe(true);
    const before = new Set(w.unitsOf('usa').map((u) => u.id));
    for (let i = 0; i < 60 * TICKS_PER_SECOND && b.queue.length; i++) sim.step();
    const fresh = w.unitsOf('usa').find((u) => !before.has(u.id));
    expect(fresh).toBeTruthy();
    expect(fresh.order?.type === 'move' || Math.hypot(fresh.x - rally.x, fresh.y - rally.y) < 64).toBe(true);
  });
});
