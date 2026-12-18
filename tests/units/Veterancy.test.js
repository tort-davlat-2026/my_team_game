import { expect, it, vi } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { World } from '../../src/sim/core/World.js';
import { MAP_TILES, TICKS_PER_SECOND } from '../../src/sim/core/constants.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { applyDamage, updateCombat } from '../../src/sim/units/Combat.js';
import { creditVeterancy, regenerate } from '../../src/sim/units/Veterancy.js';
import { drawVeterancy } from '../../src/view/statusBar.js';

function fixture(type = 'infantry') {
  const world = new World({ seed: 9, map: { terrain: new Uint8Array(MAP_TILES ** 2), wells: [] } });
  world.addCountry('usa', {});
  world.addCountry('russia', {});
  const unit = createUnit(world, 'usa', type, 100, 100);
  const kill = (props = {}) => creditVeterancy(world, {
    kind: 'unit', owner: 'russia', lastAttackerOwner: unit.owner, lastAttackerId: unit.id,
    cost: 50, hp: 0, ...props,
  });
  return { world, unit, kill };
}

it('removeDead: tajriba faqat hal qiluvchi zarbaga, bir marta beriladi', () => {
  const sim = new Simulation({ seed: 17 });
  const w = sim.world;
  const first = createUnit(w, 'usa', 'infantry', 50, 50);
  const last = createUnit(w, 'usa', 'infantry', 100, 50);
  const victim = createUnit(w, 'russia', 'tank', 150, 50);
  victim.veterancy = 3;
  const promoted = vi.fn();
  sim.events.on('unitPromoted', promoted);
  applyDamage(w, victim, 10, first.id, first.owner, first.type);
  applyDamage(w, victim, 10000, last.id, last.owner, last.type);
  sim.removeDead();
  sim.removeDead();
  expect(first.xp).toBe(0);
  expect(last.xp).toBeCloseTo(victim.cost / 10 * 3);
  expect(promoted).toHaveBeenCalledTimes(1);
  expect(promoted).toHaveBeenCalledWith(expect.objectContaining({ unitId: last.id, owner: 'usa', level: 3 }));
});

it('daraja chegaralari, jon ulushi va bonuslar', () => {
  const { unit, kill } = fixture();
  unit.hp = 40;
  for (const [xp, level, maxHp, damage] of [[5, 0, 100, 10], [10, 1, 120, 11], [15, 2, 130, 12], [30, 3, 150, 13]]) {
    kill({ cost: (xp - unit.xp) * 10 });
    expect(unit.veterancy).toBe(level);
    expect(unit.maxHp).toBeCloseTo(maxHp);
    expect(unit.hp / unit.maxHp).toBeCloseTo(0.4);
    expect(unit.damage).toBeCloseTo(damage);
  }
});

it('bino qiymatlari, do‘st, neytral va bitmagan bino', () => {
  const { unit, kill } = fixture('tank');
  kill({ owner: 'usa' });
  kill({ owner: null });
  kill({ kind: 'building', type: 'hq', completed: false });
  kill({ kind: 'building', type: 'wall', completed: true });
  expect(unit.xp).toBe(0);
  kill({ kind: 'building', type: 'barracks', completed: true });
  expect(unit.xp).toBe(25);
  kill({ kind: 'building', type: 'tower', completed: true });
  expect(unit.xp).toBe(75);
});

it.each(['builder', 'collector'])('%s tajriba olmaydi', type => {
  const { unit, kill } = fixture(type);
  kill({ cost: 5000 });
  expect(unit.xp).toBe(0);
});

it.each([[0, 10], [1, 12], [2, 14], [3, 16]])('daraja %i: 10 soniyada %i o‘q', (level, shots) => {
  const { world, unit } = fixture();
  unit.veterancy = level;
  const target = createUnit(world, 'russia', 'infantry', 120, 100);
  target.hp = target.maxHp = 10000;
  target.damage = 0;
  for (; world.tick < TICKS_PER_SECOND * 10; world.tick++) updateCombat(world);
  expect(target.maxHp - target.hp).toBe(shots * unit.damage);
});

it('davolanish oxirgi zarbadan besh soniya keyin boshlanadi va jon chegarasida to‘xtaydi', () => {
  const { world, unit, kill } = fixture();
  kill({ cost: 100 });
  applyDamage(world, unit, 20, 99, 'russia', 'infantry');
  regenerate(unit, 100);
  expect(unit.hp).toBe(100);
  kill();
  world.tick = 101;
  applyDamage(world, unit, 5, 99, 'russia', 'infantry');
  const hp = unit.hp;
  regenerate(unit, 150);
  expect(unit.hp).toBe(hp);
  for (let tick = 151; tick < 161; tick++) regenerate(unit, tick);
  expect(unit.hp).toBeCloseTo(hp + 10);
  unit.hp = unit.maxHp - 0.5;
  regenerate(unit, 161);
  expect(unit.hp).toBe(unit.maxHp);
});

it('belgi soni darajaga teng', () => {
  for (let level = 0; level <= 3; level++) {
    const g = { lineStyle: vi.fn(), lineBetween: vi.fn() };
    drawVeterancy(g, 50, 60, level);
    expect(g.lineBetween).toHaveBeenCalledTimes(level * 4);
  }
});
