// Retaliate.test.js — javob hujumi (A-6) va AI sezgirligi (A-7), qonun 02, 4-band; qayta tadqiqot rad (T-2)
import { it, expect } from 'vitest';
import { World } from '../../src/sim/core/World.js';
import { createUnit, updateMovement } from '../../src/sim/units/Unit.js';
import { updateCombat, applyDamage } from '../../src/sim/units/Combat.js';
import { updateProjectiles } from '../../src/sim/units/Projectile.js';
import { processCommand, REJECT } from '../../src/sim/core/Commands.js';
import {
  MAP_TILES, TILE_SIZE, UNIT_STATS, UNIT_TUNING, RETALIATE_TILES, AI, CHASE_MAX_TILES,
} from '../../src/sim/core/constants.js';
import { makeSim, freeSpotNear } from '../economy/helpers.js';
import { createBuilding } from '../../src/sim/economy/Building.js';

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

it('bekor turgan tank yaqinidagi o\'z birligi zarar olsa hujumchiga o\'zi qarshi chiqadi; uzoqdagisi emas', () => {
  const w = makeWorld();
  const victim = createUnit(w, 'usa', 'infantry', px(20), px(20));
  const near = createUnit(w, 'usa', 'tank', px(20 + RETALIATE_TILES - 1), px(20));
  const far = createUnit(w, 'usa', 'tank', px(20), px(20 + RETALIATE_TILES + 6));
  const range = UNIT_STATS.tank.range + UNIT_TUNING.AUTO_ACQUIRE_BONUS;
  const enemy = createUnit(w, 'russia', 'tank', px(20 - range - 3), px(20)); // tanklar sezmaydigan masofa
  enemy.order = { type: 'move', tx: 20 - range - 3, ty: 20 }; // joyida tursin, o'zi hujum qilmasin
  run(w, 1);
  expect(near.targetId).toBeNull();
  applyDamage(w, victim, 10, enemy.id, 'russia', 'vehicle');
  run(w, 1);
  expect(near.order).toMatchObject({ type: 'attack', targetId: enemy.id, retaliate: true });
  expect(near.targetId).toBe(enemy.id);
  expect(far.order).toBeNull();
  expect(far.targetId).toBeNull();
});

it('javob hujumi boshlang\'ich joyidan CHASE_MAX_TILES dan uzoq quvmaydi', () => {
  const w = makeWorld();
  const victim = createUnit(w, 'usa', 'infantry', px(20), px(20));
  const tank = createUnit(w, 'usa', 'tank', px(22), px(20));
  const enemy = createUnit(w, 'russia', 'infantry', px(60), px(20));
  applyDamage(w, victim, 10, enemy.id, 'russia', 'infantry'); // uzoqdan (masalan, artilleriya)
  run(w, 1);
  expect(tank.order?.retaliate).toBe(true);
  tank.x = px(22 + CHASE_MAX_TILES + 1); // juda uzoqqa ketib qoldi
  run(w, 1);
  expect(tank.order).toBeNull();
  expect(tank.targetId).toBeNull();
});

it('AI (hard) tanki dushmanni odamnikidan kengroq sezadi — ACQUIRE_FACTOR', () => {
  const w = makeWorld();
  w.countries.russia.controller = { difficulty: 'hard', onTick: () => [] };
  const base = UNIT_STATS.tank.range + UNIT_TUNING.AUTO_ACQUIRE_BONUS; // plitka
  const dist = base + 1; // odam sezmaydi, hard (×1.5) sezadi
  expect(dist).toBeLessThan(base * AI.ACQUIRE_FACTOR.hard);
  const human = createUnit(w, 'usa', 'tank', px(10), px(10));
  const ai = createUnit(w, 'russia', 'tank', px(10 + dist), px(10));
  run(w, 1);
  expect(ai.targetId).toBe(human.id);
  expect(human.targetId).toBeNull();
  w.countries.russia.controller = { difficulty: 'easy', onTick: () => [] };
  ai.targetId = null;
  ai.autoChase = null;
  run(w, 1);
  expect(ai.targetId).toBeNull(); // easy ×1.0 — odam bilan teng
});

it('RESEARCH: olingan yaxshilash ikkinchi marta alreadyResearched bilan rad etiladi', () => {
  const sim = makeSim();
  const w = sim.world;
  const { tx, ty } = freeSpotNear(w, 'usa', 'factory');
  const b = createBuilding(w, 'usa', 'factory', tx, ty, true);
  w.countries.usa.money = 100000;
  const upgrade = 'ammunition';
  const first = processCommand(w, 'usa', { type: 'RESEARCH', buildingId: b.id, upgrade });
  expect(first.ok).toBe(true);
  // tadqiqot davom etayotganda — limitReached (bir vaqtda bitta)
  expect(processCommand(w, 'usa', { type: 'RESEARCH', buildingId: b.id, upgrade }).reason).toBe(REJECT.LIMIT_REACHED);
  w.countries.usa.upgrades.add(upgrade);
  w.countries.usa.research = null;
  expect(processCommand(w, 'usa', { type: 'RESEARCH', buildingId: b.id, upgrade }).reason).toBe(REJECT.ALREADY_RESEARCHED);
});
