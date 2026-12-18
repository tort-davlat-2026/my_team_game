import { expect, it } from 'vitest';
import { World } from '../../src/sim/core/World.js';
import { processCommand } from '../../src/sim/core/Commands.js';
import { MAP_TILES, TILE_SIZE, TICKS_PER_SECOND } from '../../src/sim/core/constants.js';
import { createUnit, updateMovement } from '../../src/sim/units/Unit.js';
import { updateCombat } from '../../src/sim/units/Combat.js';
import { updateProjectiles } from '../../src/sim/units/Projectile.js';

const px = n => (n + 0.5) * TILE_SIZE;
function setup() {
  const world = new World({ seed: 1, map: { terrain: new Uint8Array(MAP_TILES ** 2), wells: [] } });
  world.addCountry('usa', {});
  world.addCountry('russia', {});
  const u = createUnit(world, 'usa', 'infantry', px(10), px(10));
  function command(type, x = 10, y = 10, append = false) {
    return processCommand(world, 'usa', { type, unitIds: [u.id], x: px(x), y: px(y), append });
  }
  function run(n) {
    for (let i = 0; i < n; i++) {
      updateMovement(world);
      updateCombat(world);
      updateProjectiles(world);
      world.tick++;
    }
  }
  return { world, u, command, run };
}

it('majburiy otish: belgilangan joyga borib otadi, X to‘xtatadi', () => {
  const { world, u, run, command } = setup();
  const friend = createUnit(world, 'usa', 'infantry', px(18), px(10));
  expect(command('FORCE_FIRE', 18).ok).toBe(true);
  run(40);
  expect(u.x).toBeGreaterThan(px(10));
  expect(friend.hp).toBeLessThan(friend.maxHp);
  const hp = friend.hp;
  command('STOP');
  run(20);
  expect(friend.hp).toBe(hp);
});

it.each(['tank', 'artillery'])('%s: snaryad nuqtaga uchadi va o‘z askariga ham tegadi', type => {
  const { world, run, u } = setup();
  const gun = createUnit(world, 'usa', type, px(14), px(10));
  const result = processCommand(world, 'usa', { type: 'FORCE_FIRE', unitIds: [gun.id], x: u.x, y: u.y });
  expect(result.ok).toBe(true);
  run(1);
  expect(world.projectiles[0]).toMatchObject({ forced: true, targetId: null });
  run(15);
  expect(u.hp).toBeLessThan(u.maxHp);
});

it('Shift: yo‘l nuqtalariga tartib bilan boradi', () => {
  const { command, run, u } = setup();
  command('MOVE', 15, 10);
  run(5);
  command('MOVE', 15, 15, true);
  command('MOVE', 10, 15, true);
  expect(command('MOVE', -2, 15, true).ok).toBe(false);
  run(30);
  expect(u.x).toBeCloseTo(px(15));
  expect(u.order.y).toBe(px(15));
  run(35);
  expect(u.y).toBeCloseTo(px(15));
  expect(u.order.x).toBe(px(10));
  run(40);
  expect(u.x).toBeCloseTo(px(10));
  expect(u.order).toBeNull();
});

it('STOP va oddiy MOVE oldingi navbatni bekor qiladi', () => {
  const { command, run, u } = setup();
  command('ATTACK_MOVE', 15);
  command('MOVE', 25, 10, true);
  expect(u.order.waypoints).toHaveLength(1);
  command('STOP');
  run(10);
  expect(u.order).toBeNull();
  command('MOVE', 20, 10, true);
  command('MOVE', 25, 10, true);
  command('MOVE', 12);
  run(50);
  expect(u.x).toBeCloseTo(px(12));
});

it('GUARD: joyiga boradi, dushmanga javob beradi va qaytadi', () => {
  const { world, command, run, u } = setup();
  expect(command('GUARD', 15).ok).toBe(true);
  run(40);
  expect(u.order.posted).toBe(true);
  const enemy = createUnit(world, 'russia', 'builder', px(20), px(10));
  run(15);
  expect(enemy.hp).toBeLessThan(enemy.maxHp);
  expect(u.x).toBeGreaterThan(px(15));
  world.removeEntity(enemy.id);
  run(25);
  expect(u.x).toBeCloseTo(px(15));
  expect(u.order.posted).toBe(true);
  command('STOP');
  expect(u.order).toBeNull();
});

it('GUARD: ishchi va begona birlik buyruq olmaydi', () => {
  const { world } = setup();
  const b = createUnit(world, 'usa', 'builder', px(11), px(10));
  const enemy = createUnit(world, 'russia', 'infantry', px(12), px(10));
  expect(processCommand(world, 'usa', { type: 'GUARD', unitIds: [b.id, enemy.id], x: 100, y: 100 }).ok).toBe(false);
});

it.each([[1.6, 8], [0.5, 5]])('avtomatik quvish chegarasi: tezlik %f', (speed, tiles) => {
  const { world, run, u } = setup();
  u.speed = speed;
  const enemy = createUnit(world, 'russia', 'builder', px(15), px(10));
  let droppedAt;
  for (let i = 0; i < 12 * TICKS_PER_SECOND; i++) {
    enemy.x = u.x + 5 * TILE_SIZE;
    run(1);
    if (u.targetId == null) droppedAt ??= i;
  }
  if (speed === 0.5) expect(droppedAt).toBe(10 * TICKS_PER_SECOND);
  const limit = px(10 + tiles);
  expect(u.x).toBeLessThanOrEqual(limit + 1e-6);
  expect(u.x).toBeGreaterThanOrEqual(limit - speed * TILE_SIZE / TICKS_PER_SECOND - 1e-6);
  expect(u.targetId).toBeNull();
  enemy.x = u.x + 3 * TILE_SIZE;
  run(1);
  expect(enemy.hp).toBeLessThan(enemy.maxHp);
});
