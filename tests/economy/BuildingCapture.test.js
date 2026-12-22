// BuildingCapture.test.js — dushman binosini egallash (qonun 02, 9-band; manba-kod J-11)
import { describe, it, expect } from 'vitest';
import { processCommand } from '../../src/sim/core/Commands.js';
import { REJECT } from '../../src/sim/core/Commands.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { createBuilding, queueUnit } from '../../src/sim/economy/Building.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { TILE_SIZE, TICKS_PER_SECOND, CAPTURE_RESEARCH } from '../../src/sim/core/constants.js';
import { makeSim, hqOf, run, collect } from './helpers.js';

/** AQSh piyodasi (egallash yaxshilashi bor) Rossiya kazarmasi yonida; kazarma AQSh shtabi yaqinida (ko'rinadi). */
function setup() {
  const sim = makeSim();
  const w = sim.world;
  w.countries.usa.upgrades.add('capture');
  const hq = hqOf(w, 'usa');
  const target = createBuilding(w, 'russia', 'barracks', hq.tx + 6, hq.ty, true);
  const edge = { x: (target.tx - 1 + 0.5) * TILE_SIZE, y: (target.ty + 0.5) * TILE_SIZE };
  const u = createUnit(w, 'usa', 'infantry', edge.x, edge.y);
  const capture = (ids = [u.id], id = target.id) => processCommand(w, 'usa', { type: 'CAPTURE', unitIds: ids, buildingId: id });
  return { sim, w, hq, target, u, edge, capture };
}

describe('CAPTURE {buildingId}', () => {
  it("shartlar: yaxshilash, dushman, bitgan, sotilmayotgan, devor emas, piyoda", () => {
    const { w, hq, target, u, capture } = setup();
    const tank = createUnit(w, 'usa', 'tank', u.x, u.y);
    expect(capture([tank.id]).reason).toBe(REJECT.NO_UNITS);
    expect(capture([u.id], hq.id).reason).toBe(REJECT.BAD_TARGET); // o'z binosi
    const wall = createBuilding(w, 'russia', 'wall', hq.tx + 6, hq.ty + 4, true);
    expect(capture([u.id], wall.id).reason).toBe(REJECT.BAD_TARGET);
    target.completed = false;
    expect(capture().reason).toBe(REJECT.NOT_COMPLETED);
    target.completed = true;
    target.selling = { untilTick: 999 };
    expect(capture().reason).toBe(REJECT.NOT_COMPLETED);
    target.selling = null;
    w.countries.usa.upgrades.delete('capture');
    expect(capture().reason).toBe(REJECT.NOT_UNLOCKED);
    w.countries.usa.upgrades.add('capture');
    expect(capture().ok).toBe(true);
    expect(u.order).toMatchObject({ type: 'capture', buildingId: target.id });
  });

  it("buildingSeconds tursa bino egasi almashadi: navbat bekor, rally o'chadi, hodisa; buyruq tugaydi", () => {
    const { sim, w, target, u, capture } = setup();
    const captured = collect(sim, EVENTS.BUILDING_CAPTURED);
    w.countries.russia.money = 10000;
    expect(queueUnit(w, 'russia', target.id, 'infantry').ok).toBe(true);
    target.rallyX = 100;
    target.rallyY = 100;
    expect(capture().ok).toBe(true);
    const need = CAPTURE_RESEARCH.buildingSeconds * TICKS_PER_SECOND;
    run(sim, need - 1);
    expect(target.owner).toBe('russia');
    expect(target.capture).toMatchObject({ owner: 'usa' });
    expect(target.capture.progress).toBeGreaterThan(0);
    sim.step();
    expect(target.owner).toBe('usa');
    expect(target.queue).toEqual([]);
    expect([target.rallyX, target.rallyY]).toEqual([null, null]);
    expect(target.capture).toBeNull();
    expect(u.order).toBeNull();
    expect(captured).toHaveLength(1);
    expect(captured[0]).toMatchObject({ buildingId: target.id, owner: 'usa', prevOwner: 'russia', type: 'barracks' });
    // Endi AQSh bu kazarmada birlik chiqara oladi
    expect(queueUnit(w, 'usa', target.id, 'infantry').ok).toBe(true);
  });

  it("piyoda ketsa yoki o'lsa jarayon to'xtaydi; ikki davlat bir vaqtda egallasa — hech kimga", () => {
    const { sim, w, target, u, edge, capture } = setup();
    expect(capture().ok).toBe(true);
    run(sim, 20);
    expect(target.capture.progress).toBe(20);
    u.hp = 0;
    run(sim, 2);
    expect(target.capture).toBeNull();
    // Ikki davlat
    const a = createUnit(w, 'usa', 'infantry', edge.x, edge.y);
    w.countries.britain.upgrades.add('capture');
    const b = createUnit(w, 'britain', 'infantry', edge.x, edge.y + TILE_SIZE);
    sim.step(); // Britaniya piyodasi binoni ko'rsin (tuman)
    expect(capture([a.id]).ok).toBe(true);
    expect(processCommand(w, 'britain', { type: 'CAPTURE', unitIds: [b.id], buildingId: target.id }).ok).toBe(true);
    run(sim, 20);
    expect(target.capture).toBeNull();
    expect(target.owner).toBe('russia');
  });

  it("strategik qurol egallansa o'rni yangi egaga o'tadi", () => {
    const { sim, w, hq, u, capture } = setup();
    const sw = createBuilding(w, 'russia', 'superweapon', hq.tx + 6, hq.ty + 6, true);
    sim.step();
    const slot = w.superweapons.find((s) => s.buildingId === sw.id);
    expect(slot.ownerId).toBe('russia');
    u.x = (sw.tx - 1 + 0.5) * TILE_SIZE;
    u.y = (sw.ty + 0.5) * TILE_SIZE;
    expect(capture([u.id], sw.id).ok).toBe(true);
    run(sim, CAPTURE_RESEARCH.buildingSeconds * TICKS_PER_SECOND + 1);
    expect(sw.owner).toBe('usa');
    expect(slot.ownerId).toBe('usa');
  });
});
