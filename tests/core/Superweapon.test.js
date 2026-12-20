import { it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { COMMANDS, processCommand, REJECT } from '../../src/sim/core/Commands.js';
import { TILE_SIZE, TICKS_PER_SECOND, BUILDING_STATS, UNLOCK_ALL } from '../../src/sim/core/constants.js';
import { createBuilding, unlockProblem } from '../../src/sim/economy/Building.js';
import { tileVisibleTo } from '../../src/sim/core/Vision.js';
import { buildingModel } from '../../src/view/three/models.js';
import { validateCountry } from '../../src/sim/balance/validateCountry.js';
import { COUNTRIES } from '../../src/countries/index.js';

function setup(owner = 'usa', completed = true) {
  const sim = new Simulation({ seed: 42 });
  const w = sim.world;
  const o = w.grid.baseOrigin(owner);
  function add(type, x, y, done = true) {
    const b = createBuilding(w, owner, type, o.tx + x, o.ty + y, done);
    expect(b).toBeTruthy();
    return b;
  }
  const power = [1, 4, 7].map(x => add('powerPlant', x, 1));
  const locked = type => unlockProblem(w.entities.values(), owner, type);
  // Germaniyaga hammasi ochiq (qonun 03, 12-band); boshqalarga strategik qurol tex. markazdan keyin
  expect(locked('superweapon')).toBe(UNLOCK_ALL.countries.includes(owner) ? null : REJECT.NOT_UNLOCKED);
  add('factory', 1, 6);
  expect(locked('techCenter')).toBeNull();
  add('techCenter', 1, 11);
  expect(locked('superweapon')).toBeNull();
  const b = add('superweapon', 15, 12, completed);
  expect(locked('superweapon')).toBe(REJECT.LIMIT_REACHED);
  expect(locked('techCenter')).toBe(REJECT.LIMIT_REACHED);
  const events = [];
  for (const name of ['superweaponBuilt', 'superweaponReady', 'superweaponFired']) {
    sim.events.on(name, e => events.push({ name, ...e }));
  }
  const target = w.buildingsOf(owner === 'usa' ? 'britain' : 'usa').find(e => e.type === 'hq');
  const fire = (x = target.x, y = target.y) => processCommand(w, owner, { type: COMMANDS.USE_POWER, x, y });
  sim.step();
  return { sim, w, power, b, events, target, fire };
}

it('construction reveals the site, completion starts a public timer and power loss pauses it', () => {
  const { sim, w, power, b, events, fire } = setup('usa', false);
  expect(w.superweapons).toHaveLength(0);
  expect(tileVisibleTo(w, 'russia', b.tx, b.ty)).toBe(true);
  b.completed = true;
  sim.step();
  const slot = w.superweapons[0];
  expect(events.map(e => e.name)).toEqual(['superweaponBuilt']);
  expect(slot.readyTick - w.tick).toBe(360 * TICKS_PER_SECOND);
  const view = sim.getView('britain');
  expect(view.superweapons[0]).toEqual(slot);
  expect(view.superweapons[0]).not.toBe(slot);
  expect(fire().reason).toBe(REJECT.ABILITY_COOLDOWN);
  expect(fire(-1, 0).reason).toBe(REJECT.OUT_OF_BOUNDS);
  const before = slot.readyTick;
  power[0].completed = false;
  sim.step();
  expect(slot.readyTick).toBe(before + 1);
  expect(fire().reason).toBe(REJECT.NO_POWER);
  power[0].completed = true;
  w.tick = slot.readyTick - 1;
  sim.step();
  expect(slot.ready).toBe(true);
  w.removeEntity(b.id);
  expect(w.superweapons).toHaveLength(0);
  expect(fire().reason).toBe(REJECT.BAD_BUILDING);
});

it.each([['germany', 'zalp', 300], ['usa', 'bomba', 360], ['russia', 'zalp', 300], ['britain', 'nur', 240], ['uzbekistan', 'bomba', 360]])(
  '%s uses one %s and recharges', (owner, weapon, seconds) => {
    const { sim, w, target, events, fire } = setup(owner);
    const slot = w.superweapons[0];
    expect(slot.weapon).toBe(weapon);
    expect(slot.readyTick - w.tick).toBe(seconds * TICKS_PER_SECOND);
    w.tick = slot.readyTick - 1;
    sim.step();
    const hp = target.hp;
    expect(fire().ok).toBe(true);
    expect(fire().reason).toBe(REJECT.ABILITY_COOLDOWN);
    expect(slot.readyTick - w.tick).toBe(seconds * TICKS_PER_SECOND);
    expect(events.map(e => e.name)).toEqual(['superweaponBuilt', 'superweaponReady', 'superweaponFired']);
    if (weapon === 'bomba') expect(hp - target.hp).toBe(1750);
    if (weapon === 'zalp') {
      expect(events[2].impacts).toHaveLength(9);
      for (const p of events[2].impacts) expect(Math.hypot(p.x - target.x, p.y - target.y)).toBeLessThanOrEqual(6 * TILE_SIZE);
      expect(target.hp).toBeLessThan(hp);
    }
    if (weapon === 'nur') {
      for (const u of w.entities.values()) if (u.kind === 'unit' && u.type === 'builder' && u.owner === target.owner) u.hp = 0; // bekor quruvchi tuzatmasin (I-4)
      for (let i = 0; i < 10 * TICKS_PER_SECOND; i++) sim.step();
      expect(hp - target.hp).toBeCloseTo(2000);
      expect(w.beams).toHaveLength(0);
    }
  });

it('bomb falloff stops at six tiles and allies take no damage', () => {
  const { sim, w, target, fire, b } = setup();
  w.tick = w.superweapons[0].readyTick - 1;
  sim.step();
  const x = target.tx * TILE_SIZE - 6 * TILE_SIZE;
  const hp = target.hp;
  const ally = w.addEntity({ kind: 'unit', owner: 'usa', x, y: target.y, hp: 100 });
  const outside = w.addEntity({ kind: 'unit', owner: 'britain', x: x + 6 * TILE_SIZE + 1, y: target.y, hp: 100 });
  expect(fire(x).ok).toBe(true);
  expect(hp - target.hp).toBe(150);
  expect(ally.hp).toBe(100);
  expect(outside.hp).toBe(100);
  expect(b.hp).toBe(2000);
});

it('rejects invalid weapon selections', () => {
  const { config, base } = COUNTRIES.usa;
  expect(validateCountry({ ...config, superweapon: 'other' }, base).ok).toBe(false);
});

it.each(['techCenter', 'superweapon'])('renders %s geometry', type => {
  const { w, h } = BUILDING_STATS[type];
  const model = buildingModel(type, 'standart', w, h, { team: 0xffb020 });
  expect(model.body.attributes.position.array.every(Number.isFinite)).toBe(true);
  model.body.dispose();
});
