import { expect, it } from 'vitest';
import { World } from '../../src/sim/core/World.js';
import { MAP_TILES, TILE_SIZE, TICKS_PER_SECOND } from '../../src/sim/core/constants.js';
import { createBuilding, updateProduction } from '../../src/sim/economy/Building.js';
import { createUnit } from '../../src/sim/units/Unit.js';

function setup(type, completed = true) {
  const world = new World({ seed: 1, map: { terrain: new Uint8Array(MAP_TILES ** 2), wells: [] } });
  world.addCountry('usa', {});
  world.addCountry('russia', {});
  const station = createBuilding(world, 'usa', type, 20, 20, completed);
  function wounded(kind, owner = 'usa') {
    const u = createUnit(world, owner, kind, 18 * TILE_SIZE, station.y);
    u.hp = u.maxHp / 2;
    return u;
  }
  return { world, station, wounded };
}

it.each([
  ['barracks', 'infantry'], ['barracks', 'rocket'], ['factory', 'tank'],
  ['factory', 'artillery'], ['factory', 'collector'], ['factory', 'builder'],
])('%s: %s ikki katakda bir soniyada bepul 2%% tiklanadi', (type, kind) => {
  const { world, wounded } = setup(type);
  const u = wounded(kind);
  const money = world.countries.usa.money;
  for (let i = 0; i < TICKS_PER_SECOND; i++) {
    updateProduction(world);
    world.tick++;
  }
  expect(u.hp).toBeCloseTo(u.maxHp * 0.52);
  expect(world.countries.usa.money).toBe(money);
});

it('ikki kazarma davolashni tezlatmaydi, jon chegaradan oshmaydi', () => {
  const { world, wounded } = setup('barracks');
  createBuilding(world, 'usa', 'barracks', 13, 20, true);
  const u = wounded('infantry');
  updateProduction(world);
  expect(u.hp).toBeCloseTo(50.2);
  u.hp = u.maxHp - 0.01;
  world.tick += 1; // bir tikda bitta davolash (HEALING.STACK) — keyingi tik
  updateProduction(world);
  expect(u.hp).toBe(u.maxHp);
});

it('zavod faqat yaqin, tirik va o‘ziga tegishli quruqlik texnikasini ta’mirlaydi', () => {
  const { world, wounded } = setup('factory');
  const far = wounded('tank');
  far.x--;
  const dead = wounded('tank');
  dead.hp = 0;
  const units = [far, dead, wounded('ship'), wounded('infantry'), wounded('tank', 'russia')];
  const hp = units.map(u => u.hp);
  updateProduction(world);
  expect(units.map(u => u.hp)).toEqual(hp);
});

it('chala, sotilayotgan yoki vayron bo‘lgan kazarma davolamaydi', () => {
  const { world, wounded, station } = setup('barracks', false);
  const u = wounded('infantry');
  updateProduction(world);
  station.completed = true;
  station.selling = { untilTick: 100 };
  updateProduction(world);
  station.selling = null;
  station.hp = 0;
  updateProduction(world);
  expect(u.hp).toBe(u.maxHp / 2);
});
