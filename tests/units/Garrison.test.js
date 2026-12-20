// Garrison.test.js — garnizon (qonun 02, 8-band; manba-kod J-7)
import { describe, it, expect } from 'vitest';
import { processCommand, REJECT } from '../../src/sim/core/Commands.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { applyDamage } from '../../src/sim/units/Combat.js';
import { TILE_SIZE, GARRISON } from '../../src/sim/core/constants.js';
import { makeSim, run, collect } from '../economy/helpers.js';

/** Xaroba yonida AQSh piyodasi. */
function setup() {
  const sim = makeSim();
  const w = sim.world;
  expect(w.ruins.length).toBeGreaterThan(0);
  const ruin = w.ruins[0];
  const near = { x: (ruin.tx - 1 + 0.5) * TILE_SIZE, y: (ruin.ty + 0.5) * TILE_SIZE };
  const u = createUnit(w, 'usa', 'infantry', near.x, near.y);
  const enter = (ids = [u.id], owner = 'usa') => processCommand(w, owner, { type: 'ENTER', unitIds: ids, ruinId: ruin.id });
  return { sim, w, ruin, u, near, enter };
}

describe('ENTER / EXIT', () => {
  it('xaroba xaritada bor, manfiy id bilan topiladi, boshida egasiz', () => {
    const { w, ruin } = setup();
    expect(ruin.id).toBeLessThan(0);
    expect(w.getEntity(ruin.id)).toBe(ruin);
    expect(ruin.owner).toBeNull();
    expect(ruin.hp).toBe(GARRISON.HP);
  });

  it('faqat piyoda kiradi; kirgach qimirlamaydi, xaroba egasi bo\'ladi, hodisa chiqadi', () => {
    const { sim, w, ruin, u, near, enter } = setup();
    const entered = collect(sim, EVENTS.GARRISON_ENTERED);
    const tank = createUnit(w, 'usa', 'tank', near.x, near.y);
    expect(enter([tank.id]).reason).toBe(REJECT.NO_UNITS);
    expect(enter().ok).toBe(true);
    expect(u.order).toMatchObject({ type: 'enter', ruinId: ruin.id });
    run(sim, 3);
    expect(u.garrisonId).toBe(ruin.id);
    expect(ruin.garrison).toEqual([u.id]);
    expect(ruin.owner).toBe('usa');
    expect([u.x, u.y]).toEqual([ruin.x, ruin.y]);
    expect(u.order).toBeNull();
    expect(entered).toHaveLength(1);
    run(sim, 20);
    expect([u.x, u.y]).toEqual([ruin.x, ruin.y]); // harakat tizimi uni siljitmaydi
  });

  it('joy SLOTS ta; boshqa davlat kira olmaydi; EXIT va MOVE chiqaradi', () => {
    const { sim, w, ruin, near, enter } = setup();
    const left = collect(sim, EVENTS.GARRISON_LEFT);
    const squad = Array.from({ length: GARRISON.SLOTS + 1 }, () => createUnit(w, 'usa', 'infantry', near.x, near.y));
    expect(enter(squad.map((s) => s.id)).ok).toBe(true);
    run(sim, 3);
    expect(ruin.garrison).toHaveLength(GARRISON.SLOTS);
    const outside = squad.find((s) => s.garrisonId == null);
    expect(outside.order).toBeNull(); // joy yo'q — buyruq tugadi
    expect(enter([outside.id]).reason).toBe(REJECT.LIMIT_REACHED);
    // Boshqa davlat
    const ru = createUnit(w, 'russia', 'infantry', near.x, near.y);
    expect(enter([ru.id], 'russia').reason).toBe(REJECT.BAD_TARGET);
    // EXIT bittasini, MOVE boshqasini chiqaradi
    const [a, b] = ruin.garrison;
    expect(processCommand(w, 'usa', { type: 'EXIT', unitIds: [a] }).ok).toBe(true);
    expect(w.getEntity(a).garrisonId).toBeNull();
    expect(ruin.garrison).not.toContain(a);
    expect(processCommand(w, 'usa', { type: 'MOVE', unitIds: [b], x: near.x, y: near.y }).ok).toBe(true);
    expect(w.getEntity(b).garrisonId).toBeNull();
    expect(w.getEntity(b).order?.type).toBe('move');
    expect(left).toHaveLength(2);
    expect(left[0]).toMatchObject({ unitId: a, reason: 'order' });
    // Rossiya ham kira olmaydi, chunki ichida hali AQSh bor; hammasi chiqsa — egasiz
    expect(processCommand(w, 'usa', { type: 'EXIT', ruinId: ruin.id }).ok).toBe(true);
    expect(ruin.garrison).toEqual([]);
    expect(ruin.owner).toBeNull();
    expect(enter([ru.id], 'russia').ok).toBe(true);
  });

  it('ichidagi nishon bo\'lmaydi, dushman xarobani otadi; jon 35 % dan tushsa hamma chiqadi va kirish yopiq', () => {
    const { sim, w, ruin, u, near, enter } = setup();
    const left = collect(sim, EVENTS.GARRISON_LEFT);
    expect(enter().ok).toBe(true);
    run(sim, 3);
    const enemy = createUnit(w, 'russia', 'tank', near.x - TILE_SIZE, near.y);
    run(sim, 5);
    expect(u.hp).toBe(u.maxHp); // piyodaga zarar yo'q
    expect(enemy.targetId).toBe(ruin.id); // avtomatik nishon — xaroba
    expect(processCommand(w, 'russia', { type: 'ATTACK', unitIds: [enemy.id], targetId: ruin.id }).ok).toBe(true);
    // Piyoda ichidan otadi — masofa bonusi bilan
    expect(u.targetId).toBe(enemy.id);
    const view = sim.getView('russia');
    expect(view.entities.some((e) => e.id === u.id)).toBe(false); // ko'rinishda yo'q
    expect(view.ruins.find((r) => r.id === ruin.id).owner).toBe('usa');
    // Jon chegarasi
    applyDamage(w, ruin, GARRISON.HP * 10, enemy.id, 'russia', 'tank');
    expect(ruin.hp).toBeLessThan(GARRISON.HP * GARRISON.EVICT_HP_RATIO);
    sim.step();
    expect(ruin.garrison).toEqual([]);
    expect(u.garrisonId).toBeNull();
    expect(left[0]).toMatchObject({ unitId: u.id, reason: expect.stringMatching(/evicted|destroyed/) });
    expect(w.grid.passable(Math.floor(u.x / TILE_SIZE), Math.floor(u.y / TILE_SIZE))).toBe(true);
    expect(enter().reason).toBe(REJECT.BAD_TARGET);
  });

  it('bo\'sh xaroba zarar olmaydi va nishon bo\'lmaydi', () => {
    const { w, ruin, near } = setup();
    const enemy = createUnit(w, 'russia', 'tank', near.x, near.y);
    expect(applyDamage(w, ruin, 100, enemy.id, 'russia', 'tank')).toBeGreaterThan(0); // to'g'ridan-to'g'ri zarar — egasiz bo'lsa ham (splash emas)
    expect(processCommand(w, 'russia', { type: 'ATTACK', unitIds: [enemy.id], targetId: ruin.id }).reason).toBe(REJECT.BAD_TARGET);
  });
});
