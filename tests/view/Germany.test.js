import { expect, it } from 'vitest';
import { COUNTRY_IDS, BUILDING_TYPES, BUILDING_STATS, BASE_SIZE } from '../../src/sim/core/constants.js';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { COUNTRIES, colorToNumber } from '../../src/countries/index.js';
import { facade } from '../../src/view/architecture.js';
import { buildingModel, unitModel } from '../../src/view/three/models.js';
import { createBuilding, queueUnit, producesOf } from '../../src/sim/economy/Building.js';
import { DEFAULT_SKINS } from '../../src/view/media/library.js';

it.each([['barracks', 'builder'], ['supplyCenter', 'builder'], ['factory', 'collector']])(
  'German %s can queue an additional %s without losing its usual production', (type, unit) => {
    const { world } = new Simulation({ seed: 42 });
    const o = world.grid.baseOrigin('germany');
    const b = createBuilding(world, 'germany', type, o.tx + 4, o.ty + 10, true);
    expect(producesOf(world, b)).toEqual(expect.arrayContaining([...BUILDING_STATS[type].produces, unit]));
    expect(producesOf(world, { type, owner: 'usa' })).not.toContain(unit);
    const money = world.countries.germany.money;
    expect(queueUnit(world, 'germany', b.id, unit).ok).toBe(true);
    expect(b.queue).toEqual([unit]);
    expect(world.countries.germany.money).toBeLessThan(money);
  });

it.each(['tank', 'special', 'artillery', 'builder', 'collector'])('German %s has extra 3D equipment', type => {
  const colors = { team: 0xffb020, camo: 0x526374 };
  const look = DEFAULT_SKINS.germany.units[type];
  const base = unitModel(type, look, colors);
  const model = unitModel(type, look, { ...colors, detail: COUNTRIES.germany.zona.vehicleDetail3D });
  expect(model.hull.attributes.position.count).toBeGreaterThan(base.hull.attributes.position.count);
  expect(model.muzzle).toEqual(base.muzzle);
  for (const geo of [base.hull, base.turret, model.hull, model.turret]) geo?.dispose();
});

it('starts Germany with its own zone, builder, resources and three approaches', () => {
  const { world } = new Simulation({ seed: 42 });
  const id = 'germany';
  expect(COUNTRY_IDS).toHaveLength(5);
  const o = world.grid.baseOrigin(id);
  for (const other of COUNTRY_IDS.filter(x => x !== id)) {
    const p = world.grid.baseOrigin(other);
    expect(Math.max(Math.abs(o.tx - p.tx), Math.abs(o.ty - p.ty))).toBeGreaterThanOrEqual(BASE_SIZE);
  }
  expect(world.buildingsOf(id).find(b => b.type === 'hq')).toMatchObject({ tx: o.tx + 10, ty: o.ty + 5 });
  expect(world.unitsOf(id).some(u => u.type === 'builder')).toBe(true);
  expect(world.wells.find(w => w.home === id)?.owner).toBe(id);
  const occupied = new Set();
  for (const s of world.supplies) {
    for (let x = s.tx; x < s.tx + s.w; x++) for (let y = s.ty; y < s.ty + s.h; y++) {
      const tile = x + ',' + y;
      expect(occupied.has(tile)).toBe(false);
      occupied.add(tile);
    }
  }
  expect(world.wells.every(w => !occupied.has(w.tx + ',' + w.ty))).toBe(true);
  for (const name of ['center', 'side1', 'side2']) {
    const { entry, gather } = world.approaches[id][name];
    for (const p of [entry, gather]) {
      expect(p.tx).toBeGreaterThan(o.tx);
      expect(world.grid.passable(p.tx, p.ty)).toBe(true);
    }
  }
});

it.each(BUILDING_TYPES)('distinct structural layouts and a working German %s model', type => {
  const designs = COUNTRY_IDS.map(id => facade(id, COUNTRIES[id].zona, type));
  expect(new Set(designs.map(d => JSON.stringify(d))).size).toBe(COUNTRY_IDS.length);
  const { w, h } = BUILDING_STATS[type];
  const { config, zona } = COUNTRIES.germany;
  expect(zona.architecture[type]?.length).toBeGreaterThan(0);
  const m = buildingModel(type, DEFAULT_SKINS.germany.buildings[type], w, h, {
    detail: zona.detail3D?.[type],
    team: colorToNumber(config.colors.primary), architecture: facade('germany', zona, type),
  });
  expect(m.body.attributes.position.array.every(Number.isFinite)).toBe(true);
  if (type === 'hq') {
    m.body.computeBoundingBox();
    expect(m.body.boundingBox.max.y).toBeCloseTo(2.65);
    expect(m.spin).toBeTruthy();
  }
  for (const geo of [m.body, m.turret, m.spin]) geo?.dispose();
});
