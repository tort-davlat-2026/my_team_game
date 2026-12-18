import { expect, it } from 'vitest';
import { makeSim, freeSpotNear } from './helpers.js';
import { processCommand } from '../../src/sim/core/Commands.js';
import { TICKS_PER_SECOND } from '../../src/sim/core/constants.js';
import { updateEconomy } from '../../src/sim/economy/Economy.js';
import { createBuilding } from '../../src/sim/economy/Building.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { applyDamage } from '../../src/sim/units/Combat.js';
import { creditVeterancy } from '../../src/sim/units/Veterancy.js';
import { updateAbilities } from '../../src/sim/economy/Abilities.js';

function setup() {
  const sim = makeSim();
  const w = sim.world;
  w.wells = [];
  const me = w.countries.usa;
  me.money = 2000;
  function building(type) {
    const { tx, ty } = freeSpotNear(w, 'usa', type);
    return createBuilding(w, 'usa', type, tx, ty, true);
  }
  function research(b, upgrade, type = 'RESEARCH') {
    return processCommand(w, 'usa', { type, upgrade, buildingId: b.id });
  }
  function advance(n) {
    for (let i = 0; i < n; i++) {
      updateEconomy(w);
      w.tick++;
    }
  }
  return { w, me, building, research, advance, sim };
}

it.each([['factory', 'ammunition', 400, 45], ['techCenter', 'composite', 500, 60],
  ['techCenter', 'training', 375, 60]])('%s: %s vaqtida ochiladi va bino yo‘qolsa ham qoladi', (type, key, cost, seconds) => {
  const { me, building, research, advance } = setup();
  const b = building(type);
  expect(research(b, key).ok).toBe(true);
  expect(me.money).toBe(2000 - cost);
  advance(seconds * TICKS_PER_SECOND - 1);
  expect(me.upgrades.has(key)).toBe(false);
  advance(1);
  expect(research(b, key).ok).toBe(false);
  b.hp = 0;
  advance(1);
  expect(me.upgrades.has(key)).toBe(true);
});

it('stansiya kuchayishi bitta binoga tegishli va nusxa orqali o‘zgarmaydi', () => {
  const { sim, building, research, advance, me } = setup();
  const a = building('powerPlant');
  const b = building('powerPlant');
  expect(research(a, 'boost').ok).toBe(true);
  expect(me.money).toBe(1875);
  advance(30 * TICKS_PER_SECOND - 1);
  expect(me.power.produced).toBe(10);
  advance(1);
  expect(me.power.produced).toBe(15);
  sim.getView('usa').entities.find(e => e.id === a.id).upgrades.clear();
  expect(research(a, 'boost').ok).toBe(false);
  expect(research(b, 'boost').ok).toBe(true);
  a.hp = 0;
  advance(1);
  expect(me.power.produced).toBe(5);
});

it('faqat faol tadqiqot bir marta bekor qilinadi, qaytim daromadga kirmaydi', () => {
  const { me, building, research, advance } = setup();
  const b = building('techCenter');
  expect(research(b, 'ammunition').ok).toBe(false);
  expect(research(b, 'constructor').ok).toBe(false);
  expect(research(b, 'training').ok).toBe(true);
  expect(research(b, 'composite').ok).toBe(false);
  advance(100);
  expect(research(b, 'composite', 'CANCEL_RESEARCH').ok).toBe(false);
  expect(research(b, 'training', 'CANCEL_RESEARCH').ok).toBe(true);
  expect(research(b, 'training', 'CANCEL_RESEARCH').ok).toBe(false);
  expect(me.money).toBe(2000);
  expect(me.stats.moneyCollected).toBe(0);
  expect(me.research).toBeNull();
});

it('kuchli o‘q va kompozit zirh birgalikda hisoblanadi', () => {
  const { w, me } = setup();
  const tank = createUnit(w, 'russia', 'tank', 300, 300);
  const hit = (target, type) => applyDamage(w, target, 100, 101, 'usa', type);
  expect(hit(tank, 'infantry')).toBe(25);
  me.upgrades.add('ammunition');
  expect(hit(tank, 'infantry')).toBe(31.25);
  w.countries.russia.upgrades.add('composite');
  expect(hit(tank, 'infantry')).toBe(25);
  expect(hit(tank, 'tower')).toBe(100);
  expect(hit(tank, 'tank')).toBe(80);
  const other = createUnit(w, 'russia', 'tank', 300, 300);
  expect(hit(other, 'artillery')).toBe(80);
  w.economy.strikes = [{ owner: 'usa', x: 300, y: 300, radius: 2, damage: 100, atTick: w.tick }];
  updateAbilities(w);
  expect(other.hp).toBe(other.maxHp - 160);
});

it('mashg‘ulot eski tajribani o‘zgartirmaydi, yangi tajribani ikki baravar oshiradi', () => {
  const { w, me } = setup();
  const u = createUnit(w, 'usa', 'tank', 300, 300);
  const victim = { kind: 'unit', owner: 'russia', cost: 50, lastAttackerId: u.id, lastAttackerOwner: 'usa' };
  creditVeterancy(w, victim);
  expect(u.xp).toBe(5);
  me.upgrades.add('training');
  creditVeterancy(w, victim);
  expect(u.xp).toBe(15);
});
