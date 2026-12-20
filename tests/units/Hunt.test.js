// Hunt.test.js — HUNT (ov) buyrug'i (qonun 02, 4-band; manba-kod A-5)
import { it, expect } from 'vitest';
import { World } from '../../src/sim/core/World.js';
import { createUnit, updateMovement } from '../../src/sim/units/Unit.js';
import { updateCombat } from '../../src/sim/units/Combat.js';
import { updateProjectiles } from '../../src/sim/units/Projectile.js';
import { processCommand, REJECT } from '../../src/sim/core/Commands.js';
import { MAP_TILES, TILE_SIZE } from '../../src/sim/core/constants.js';

function makeWorld() {
  const world = new World({ seed: 1, map: { terrain: new Uint8Array(MAP_TILES * MAP_TILES), wells: [] } });
  world.addCountry('usa', {});
  world.addCountry('russia', {});
  return world;
}
const px = (t) => t * TILE_SIZE + TILE_SIZE / 2;
function run(world, ticks) {
  for (let i = 0; i < ticks; i++) {
    updateMovement(world);
    updateCombat(world);
    updateProjectiles(world);
    world.tick += 1;
  }
}

it('HUNT: eng yaqin dushmanga boradi, u o\'lsa keyingisiga; ishchi kirmaydi', () => {
  const w = makeWorld();
  const tank = createUnit(w, 'usa', 'tank', px(10), px(10));
  const builder = createUnit(w, 'usa', 'builder', px(11), px(10));
  const near = createUnit(w, 'russia', 'infantry', px(40), px(10)); // sezish masofasidan uzoq
  const far = createUnit(w, 'russia', 'infantry', px(70), px(10));
  expect(processCommand(w, 'usa', { type: 'HUNT', unitIds: [builder.id] })).toMatchObject({ ok: false, reason: REJECT.NO_UNITS });
  expect(processCommand(w, 'usa', { type: 'HUNT', unitIds: [tank.id, builder.id] }).ok).toBe(true);
  expect(tank.order).toEqual({ type: 'hunt' });
  expect(builder.order).toBeNull();
  const x0 = tank.x;
  run(w, 5);
  expect(tank.targetId).toBe(near.id);
  expect(tank.x).toBeGreaterThan(x0); // quvib ketdi — masofa cheklovi yo'q
  near.hp = 0;
  run(w, 1);
  expect(tank.targetId).toBe(far.id);
  expect(tank.order).toEqual({ type: 'hunt' });
  far.hp = 0;
  run(w, 1);
  expect(tank.targetId).toBeNull(); // dushman qolmadi — buyruq turadi, birlik joyida
  expect(tank.order).toEqual({ type: 'hunt' });
});
