// Binolar: qo'yish, qurilish, navbat, bekor qilish, yangi birlik (qonun 01, kontrakt §6, §8.2). Q2 qismi — Q2.test.js.
import { describe, it, expect } from 'vitest';
import { COMMANDS, REJECT } from '../../src/sim/core/Commands.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import {
  createBuilding, placeBuilding, queueUnit, cancelUnit, constructionTicks, spawnPoint,
} from '../../src/sim/economy/Building.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import {
  BUILDING_STATS, UNIT_STATS, PRODUCTION_QUEUE_MAX, UNIT_CAP, MAP_PX, TILE_SIZE,
} from '../../src/sim/core/constants.js';
import { makeSim, hqOf, freeSpotNear, collect, run } from './helpers.js';

describe('placeBuilding (BUILD)', () => {
  it('pul oldindan olinadi, bino qurilmagan holda (jon 1) paydo bo\'ladi', () => {
    const sim = makeSim();
    const w = sim.world;
    const m0 = w.countries.usa.money;
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    const r = placeBuilding(w, 'usa', 'barracks', tx, ty);
    expect(r.ok).toBe(true);
    expect(w.countries.usa.money).toBe(m0 - BUILDING_STATS.barracks.cost);
    expect(r.building.completed).toBe(false);
    expect(r.building.hp).toBe(1);
    expect(w.grid.occupantAt(tx, ty)).toBe(r.building.id);
  });

  it('band joy — blocked, pul yechilmaydi', () => {
    const sim = makeSim();
    const w = sim.world;
    const hq = hqOf(w, 'usa');
    const m0 = w.countries.usa.money;
    expect(placeBuilding(w, 'usa', 'tower', hq.tx, hq.ty)).toEqual({ ok: false, reason: REJECT.BLOCKED });
    expect(w.countries.usa.money).toBe(m0);
  });

  it('pul yetmasa — notEnoughMoney (pul yechilmaydi)', () => {
    const sim = makeSim();
    const w = sim.world;
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    w.countries.usa.money = BUILDING_STATS.barracks.cost - 1;
    expect(placeBuilding(w, 'usa', 'barracks', tx, ty).reason).toBe(REJECT.NOT_ENOUGH_MONEY);
    expect(w.countries.usa.money).toBe(BUILDING_STATS.barracks.cost - 1);
  });

  it("xaritadan chiqib ketadigan bino — outOfBounds; noma'lum tur — badBuilding; ikkinchi shtab — limitReached", () => {
    const sim = makeSim();
    const w = sim.world;
    expect(placeBuilding(w, 'usa', 'factory', w.grid.width - 1, 0).reason).toBe(REJECT.OUT_OF_BOUNDS);
    const spot = freeSpotNear(w, 'usa', 'hq');
    expect(placeBuilding(w, 'usa', 'hq', spot.tx, spot.ty).reason).toBe(REJECT.LIMIT_REACHED);
    expect(placeBuilding(w, 'usa', 'castle', 0, 0).reason).toBe(REJECT.BAD_BUILDING);
  });

  it('BUILD buyrug\'i rad etilsa commandRejected sababi bilan chiqadi', () => {
    const sim = makeSim();
    const rejected = collect(sim, EVENTS.COMMAND_REJECTED);
    const hq = hqOf(sim.world, 'usa');
    sim.issueCommand('usa', { type: COMMANDS.BUILD, buildingType: 'wall', tx: hq.tx, ty: hq.ty });
    sim.step();
    expect(rejected[0].reason).toBe(REJECT.BLOCKED);
  });
});

describe('Qurilish (updateProduction)', () => {
  it('quruvchi yonida narx ÷ 20 soniyada tugaydi va buildingCompleted chiqadi; jon to\'ladi', () => {
    const sim = makeSim();
    const done = collect(sim, EVENTS.BUILDING_COMPLETED);
    const { tx, ty } = freeSpotNear(sim.world, 'usa', 'barracks');
    const b = placeBuilding(sim.world, 'usa', 'barracks', tx, ty).building;
    // Quruvchini darhol bino yoniga qo'yamiz (yo'l vaqti hisobga kirmasin)
    const builder = sim.world.unitsOf('usa').find((u) => u.type === 'builder');
    builder.x = b.x;
    builder.y = (b.ty + b.h + 0.5) * TILE_SIZE;
    builder.order = null;
    const total = constructionTicks('barracks');
    expect(total).toBe((BUILDING_STATS.barracks.cost / 20) * 10); // 7,5 s = 75 tik
    run(sim, total - 1);
    expect(b.completed).toBe(false);
    expect(done).toHaveLength(0);
    sim.step();
    expect(b.completed).toBe(true);
    expect(b.buildProgress).toBe(1);
    expect(b.hp).toBeCloseTo(b.maxHp, 6);
    expect(done[0]).toMatchObject({ buildingId: b.id, owner: 'usa', type: 'barracks' });
  });
});

/** Shtab yonida tayyor kazarma. */
function readyBarracks(sim) {
  const { tx, ty } = freeSpotNear(sim.world, 'usa', 'barracks');
  return createBuilding(sim.world, 'usa', 'barracks', tx, ty, true);
}

describe('queueUnit / cancelUnit (PRODUCE / CANCEL)', () => {
  it('navbatga qo\'yadi va pul oladi; bekor qilinsa oxirgisi 100% qaytadi', () => {
    const sim = makeSim();
    const w = sim.world;
    const b = readyBarracks(sim);
    const m0 = w.countries.usa.money;
    expect(queueUnit(w, 'usa', b.id, 'infantry')).toEqual({ ok: true });
    expect(queueUnit(w, 'usa', b.id, 'infantry')).toEqual({ ok: true });
    expect(b.queue).toEqual(['infantry', 'infantry']);
    expect(w.countries.usa.money).toBe(m0 - 2 * UNIT_STATS.infantry.cost);
    expect(cancelUnit(w, 'usa', b.id)).toEqual({ ok: true });
    expect(b.queue).toEqual(['infantry']);
    expect(w.countries.usa.money).toBe(m0 - UNIT_STATS.infantry.cost);
    cancelUnit(w, 'usa', b.id);
    expect(cancelUnit(w, 'usa', b.id).reason).toBe(REJECT.QUEUE_EMPTY);
    expect(w.countries.usa.money).toBe(m0);
  });

  it('qurilmagan bino — notCompleted; chiqarmaydigan tur — badUnitType; begona bino — badBuilding', () => {
    const sim = makeSim();
    const w = sim.world;
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    const unfinished = placeBuilding(w, 'usa', 'barracks', tx, ty).building;
    expect(queueUnit(w, 'usa', unfinished.id, 'infantry').reason).toBe(REJECT.NOT_COMPLETED);
    const b = readyBarracks(sim);
    expect(queueUnit(w, 'usa', b.id, 'tank').reason).toBe(REJECT.BAD_UNIT_TYPE);
    expect(queueUnit(w, 'russia', b.id, 'infantry').reason).toBe(REJECT.BAD_BUILDING);
  });

  it('navbat PRODUCTION_QUEUE_MAX dan oshmaydi; pul yetmasa notEnoughMoney', () => {
    const sim = makeSim();
    const w = sim.world;
    const b = readyBarracks(sim);
    w.countries.usa.money = 10000;
    for (let i = 0; i < PRODUCTION_QUEUE_MAX; i++) expect(queueUnit(w, 'usa', b.id, 'infantry').ok).toBe(true);
    expect(queueUnit(w, 'usa', b.id, 'infantry').reason).toBe(REJECT.QUEUE_FULL);
    const b2 = readyBarracks(sim);
    w.countries.usa.money = UNIT_STATS.infantry.cost - 1;
    expect(queueUnit(w, 'usa', b2.id, 'infantry').reason).toBe(REJECT.NOT_ENOUGH_MONEY);
  });

  it('60 chegarasi navbatdagilar bilan birga hisoblanadi (unitCap)', () => {
    const sim = makeSim();
    const w = sim.world;
    const b = readyBarracks(sim);
    w.countries.usa.money = 10000;
    // Boshlang'ich quruvchi ham hisobda: 1 + 58 + 1 navbatda = 60
    for (let i = 0; i < UNIT_CAP - 2; i++) createUnit(w, 'usa', 'infantry', 100, 100);
    expect(queueUnit(w, 'usa', b.id, 'infantry').ok).toBe(true);
    expect(queueUnit(w, 'usa', b.id, 'infantry').reason).toBe(REJECT.UNIT_CAP);
  });

  it('maxsus birlik — faqat config.special.producedAt binosida', () => {
    const sim = makeSim();
    const w = sim.world;
    const b = readyBarracks(sim); // AQSh maxsus birligi zavodda chiqadi
    w.countries.usa.money = 10000;
    expect(queueUnit(w, 'usa', b.id, 'special').reason).toBe(REJECT.BAD_UNIT_TYPE);
    const { tx, ty } = freeSpotNear(w, 'usa', 'factory');
    // Maxsus birlik 1-unvon general kuchi bilan ochiladi (qonun 03, 6-band)
    const locked = createBuilding(w, 'usa', 'factory', tx, ty, true);
    expect(queueUnit(w, 'usa', locked.id, 'special').reason).toBe(REJECT.NOT_UNLOCKED);
    w.removeEntity(locked.id);
    w.countries.usa.powers.special = 1;
    const f = createBuilding(w, 'usa', 'factory', tx, ty, true);
    expect(queueUnit(w, 'usa', f.id, 'special').ok).toBe(true);
  });
});

describe('Birlik tayyorlash', () => {
  it('buildTime soniyada createUnit; joy o\'tiladigan; rally bo\'lsa move buyrug\'i', () => {
    const sim = makeSim();
    const w = sim.world;
    const created = collect(sim, EVENTS.UNIT_CREATED);
    const b = readyBarracks(sim);
    b.rallyX = 500;
    b.rallyY = 600;
    queueUnit(w, 'usa', b.id, 'infantry');
    const need = UNIT_STATS.infantry.buildTime * 10;
    run(sim, need - 1);
    expect(created).toHaveLength(0);
    sim.step();
    expect(created).toHaveLength(1);
    const u = w.getEntity(created[0].unitId);
    const t = w.grid.worldToTile(u.x, u.y);
    expect(w.grid.passable(t.tx, t.ty)).toBe(true);
    expect(u.order).toEqual({ type: 'move', x: 500, y: 600 });
    expect(b.queue).toEqual([]);
    expect(b.produceProgress).toBe(0);
  });

  it('yangi birlik xarita markaziga qaragan tomonda chiqadi', () => {
    const sim = makeSim();
    const b = readyBarracks(sim);
    const p = spawnPoint(sim.world, b);
    const before = Math.hypot(MAP_PX / 2 - b.x, MAP_PX / 2 - b.y);
    expect(Math.hypot(MAP_PX / 2 - p.x, MAP_PX / 2 - p.y)).toBeLessThan(before);
  });
});
