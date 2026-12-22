import { expect, it } from 'vitest';
import { TICKS_PER_SECOND } from '../../src/sim/core/constants.js';
import { createBuilding, queueUnit, unlockProblem } from '../../src/sim/economy/Building.js';
import { updateEconomy } from '../../src/sim/economy/Economy.js';
import { makeSim, freeSpotNear } from './helpers.js';

function setup() {
  const { world } = makeSim();
  world.wells = [];
  function add(type, completed = true, owner = 'usa') {
    const { tx, ty } = freeSpotNear(world, owner, type);
    return createBuilding(world, owner, type, tx, ty, completed);
  }
  function advance(ticks) {
    for (let i = 0; i < ticks; i++) {
      updateEconomy(world);
      world.tick++;
    }
  }
  return { world, me: world.countries.usa, add, advance };
}

it('zavod → yagona texnologiya markazi → daromad binosi va artilleriya', () => {
  const { world, me, add } = setup();
  const lock = type => unlockProblem(world.entities.values(), 'usa', type);
  expect(lock('techCenter')).toBe('notUnlocked');
  const factory = add('factory');
  expect(lock('techCenter')).toBeNull();
  add('techCenter', true, 'russia');
  const tech = add('techCenter', false);
  expect(lock('techCenter')).toBe('limitReached');
  expect(lock('incomeBuilding')).toBe('notUnlocked');
  const order = () => queueUnit(world, 'usa', factory.id, 'artillery');
  const start = me.money;
  expect(order().reason).toBe('notUnlocked');
  expect(me.money).toBe(start);
  tech.completed = true;
  expect(lock('incomeBuilding')).toBeNull();
  expect(order().ok).toBe(true);
  tech.hp = 0;
  expect(order().reason).toBe('notUnlocked');
  expect(factory.queue).toEqual(['artillery']);
  expect(lock('incomeBuilding')).toBe('notUnlocked');
});

// Daromad binosi kam energiyada ham to'laydi (qonun 01, 12-band; Generals'da ham tomchi daromad energiyaga bog'liq emas) —
// bu testda stansiya yo'q (power.used > produced), to'lov baribir keladi.
it('har bino o‘zining 10 soniyalik davrida to‘laydi (kam energiyada ham), daromad statistikada hisoblanadi', () => {
  const { me, add, advance } = setup();
  add('techCenter');
  add('incomeBuilding');
  const second = add('incomeBuilding', false);
  const start = me.money;
  const interval = 10 * TICKS_PER_SECOND;
  advance(interval - 1);
  expect(me.money).toBe(start);
  expect(me.power.used).toBe(4);
  second.completed = true;
  advance(1);
  expect(me.power.used).toBe(6);
  expect(me.money).toBe(start + 25);
  advance(interval - 1);
  expect(me.money).toBe(start + 50);
  advance(1);
  expect(me.stats.moneyCollected).toBe(75);
});

it('sotilayotgan, vayron bo‘lgan va chala binolar to‘lamaydi', () => {
  const { me, add, advance } = setup();
  add('incomeBuilding').selling = { untilTick: 200 };
  add('incomeBuilding').hp = 0;
  add('incomeBuilding', false);
  const start = me.money;
  advance(100);
  expect(me.money).toBe(start);
});
