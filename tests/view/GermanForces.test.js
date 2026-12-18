import { it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { ARSENAL } from '../../src/sim/core/arsenal.js';
import { TERRAIN, TILE_SIZE } from '../../src/sim/core/constants.js';
import { createBuilding, queueUnit, producesOf, updateProduction, missingUnitRequirement } from '../../src/sim/economy/Building.js';
import { activeAbility, useAbility, updateAbilities } from '../../src/sim/economy/Abilities.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { unitModel } from '../../src/view/three/models.js';

const owner = 'germany';
it.each([['factory', 'gepard'], ['techCenter', 'typhoon'], ['techCenter', 'ch53'], ['port', 'sachsen'],
  ...Object.entries(ARSENAL).map(([id, spec]) => [spec.plant, id])])(
  '%s produces German %s with a valid model and movement layer', (plant, type) => {
    const { world } = new Simulation({ seed: 42 });
    const { grid } = world;
    world.countries[owner].money = 5000;
    const b = createBuilding(world, owner, plant, 30, 30, true);
    for (let x = 29; x <= 34; x++) grid.terrain[grid.index(x, 29)] = TERRAIN.WATER;
    expect(producesOf(world, { owner: 'usa', type: plant })).not.toContain(type);
    if (type === 'sachsen' || type === 'ford') {
      // Germaniyaga tex. markaz talabi yo'q (qonun 03, 12-band) — tex. markazsiz ham navbatga qo'yiladi
      expect(missingUnitRequirement(world.buildingsOf(owner), owner, type)).toBe(null);
      const home = grid.baseOrigin(owner);
      expect(createBuilding(world, owner, 'techCenter', home.tx + 4, home.ty + 10, true)).toBeTruthy();
    }
    expect(queueUnit(world, owner, b.id, type).ok).toBe(true);
    for (let i = 0; i < 6000 && b.queue.length; i++) {
      world.tick++;
      updateProduction(world);
    }
    const unit = world.unitsOf(owner).find(u => u.type === type);
    expect(unit).toBeDefined();
    if (type === 'ford') {
      expect(world.unitsOf(owner).filter(u => u.type === 'f35')).toHaveLength(1);
    }
    expect(world.countries[owner].config.unitNames[type]).toBeTruthy();
    expect(unit.hp).toBeGreaterThan(0);
    expect(unit.damage).toBeGreaterThan(0);
    const layer = grid.layerFor(unit);
    expect(layer.passable(30, 29)).toBe(plant !== 'factory');
    expect(layer.passable(30, 30)).toBe(plant === 'techCenter');
    expect(layer.passable(-1, 0)).toBe(false);
    const model = unitModel(type, 'standart', { team: 0xffb020, camo: 0x526374 });
    for (const geo of [model.hull, model.turret].filter(Boolean)) {
      expect(geo.attributes.position.array.every(Number.isFinite)).toBe(true);
      geo.dispose();
    }
  });

it('unlocks a delayed allied strike only while the aircraft plant is active', () => {
  const { world } = new Simulation({ seed: 42 });
  expect(activeAbility(world, owner).type).toBe('fortify');
  const b = createBuilding(world, owner, 'techCenter', 30, 30, true);
  const x = 50 * TILE_SIZE;
  const target = createUnit(world, 'usa', 'tank', x, x);
  const ally = createUnit(world, owner, 'tank', x, x);
  expect(useAbility(world, owner, x, x).ok).toBe(true);
  expect(useAbility(world, owner, x, x).ok).toBe(false);
  expect(target.hp).toBe(target.maxHp);
  world.tick = world.economy.strikes[0].atTick;
  updateAbilities(world);
  expect(target.hp).toBeLessThanOrEqual(0);
  expect(ally.hp).toBe(ally.maxHp);
  b.hp = 0;
  expect(activeAbility(world, owner).type).toBe('fortify');
});
