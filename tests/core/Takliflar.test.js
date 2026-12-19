// O'quvchilar takliflari (o'qituvchi qarori 2026-12-19): #96, #84, #80, #73 — yadro testlari.
import { it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { COMMANDS, processCommand } from '../../src/sim/core/Commands.js';
import {
  TILE_SIZE, TICKS_PER_SECOND, SUPERWEAPONS, MINES, UPGRADES, ANTI_AIR, UNIT_STATS, BUILDING_STATS,
} from '../../src/sim/core/constants.js';
import { createBuilding, producesOf } from '../../src/sim/economy/Building.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { sightOf } from '../../src/sim/core/Vision.js';
import { damageMultiplier } from '../../src/sim/units/Combat.js';

function base(owner) {
  const sim = new Simulation({ seed: 7 });
  const w = sim.world;
  const o = w.grid.baseOrigin(owner);
  const add = (type, x, y, done = true) => createBuilding(w, owner, type, o.tx + x, o.ty + y, done);
  for (const x of [1, 4, 7]) add('powerPlant', x, 1);
  add('factory', 1, 6);
  add('techCenter', 1, 11);
  return { sim, w, o, add };
}

/** Strategik qurolni darhol tayyorlash. */
function ready(sim, owner) {
  sim.step();
  const slot = sim.world.superweapons.find(s => s.ownerId === owner);
  slot.ready = true;
  slot.readyTick = sim.world.tick;
  return slot;
}

it('#96: strategik qurol raqib strategik qurolini bitta zarbada yo\'q qiladi (hamma davlatga)', () => {
  for (const [owner, rival] of [['usa', 'britain'], ['russia', 'usa'], ['britain', 'russia']]) {
    const { sim, w, add } = base(owner);
    add('superweapon', 15, 12);
    const r = w.grid.baseOrigin(rival);
    for (const x of [1, 4, 7]) createBuilding(w, rival, 'powerPlant', r.tx + x, r.ty + 1, true);
    const target = createBuilding(w, rival, 'superweapon', r.tx + 12, r.ty + 12, true);
    expect(target.hp).toBe(BUILDING_STATS.superweapon.hp);
    ready(sim, owner);
    expect(processCommand(w, owner, { type: COMMANDS.USE_POWER, x: target.x, y: target.y }).ok).toBe(true);
    sim.step();
    expect(w.entities.has(target.id)).toBe(false);
  }
});

it('#84: bomba yonib turgan zona qoldiradi: dushman birlik va binosiga soniyasiga zarar, keyin o\'chadi', () => {
  const { sim, w, add } = base('usa');
  add('superweapon', 15, 12);
  const fire = SUPERWEAPONS.bomba.fire;
  expect(fire.seconds).toBeGreaterThanOrEqual(10);
  expect(fire.seconds).toBeLessThanOrEqual(15);
  const r = w.grid.baseOrigin('britain');
  const hq = w.buildingsOf('britain').find(b => b.type === 'hq');
  ready(sim, 'usa');
  // Zarba shtabdan 8 plitka narida — bomba unga tegmaydi, zona esa shtab chetiga yetadi
  const x = hq.x + (BUILDING_STATS.hq.w / 2 + fire.radius - 0.5) * TILE_SIZE;
  const y = hq.y;
  expect(processCommand(w, 'usa', { type: COMMANDS.USE_POWER, x, y }).ok).toBe(true);
  sim.step();
  expect(w.fires).toHaveLength(1);
  const hqAfterBlast = hq.hp;
  // Portlashdan keyin zonaga kirgan tank — faqat olov zararini oladi
  const tank = createUnit(w, 'britain', 'tank', x, y);
  const tankStart = tank.hp;
  for (let i = 0; i < TICKS_PER_SECOND; i++) sim.step();
  expect(tankStart - tank.hp).toBeGreaterThan(fire.dps * 0.9);
  expect(hq.hp).toBeLessThan(hqAfterBlast);
  // O'z birligiga olov tegmaydi (dushman tankini olib tashlaymiz — u otib qo'ymasin)
  tank.hp = 0;
  sim.step();
  const own = createUnit(w, 'usa', 'tank', x, y);
  sim.step();
  expect(own.hp).toBe(own.maxHp);
  for (let i = 0; i < fire.seconds * TICKS_PER_SECOND; i++) sim.step();
  expect(w.fires).toHaveLength(0);
  const hpNow = tank.hp;
  sim.step();
  expect(tank.hp).toBe(hpNow);
  expect(r).toBeTruthy();
});

it('#80: minalar kazarma yaxshilashi (Q4): bino atrofiga qo\'yiladi, dushman portlatadi, quruvchi tozalaydi', () => {
  const { sim, w, add } = base('britain');
  const barracks = add('barracks', 12, 3);
  expect(UPGRADES.mines.building).toBe('barracks');
  w.countries.britain.money = 10000;
  expect(processCommand(w, 'britain', { type: COMMANDS.RESEARCH, buildingId: barracks.id, upgrade: 'mines' }).ok).toBe(true);
  for (let i = 0; i <= UPGRADES.mines.seconds * TICKS_PER_SECOND + 1; i++) sim.step();
  expect(w.countries.britain.upgrades.has('mines')).toBe(true);
  const own = w.mines.filter(m => m.owner === 'britain');
  expect(own.length).toBeGreaterThanOrEqual(MINES.PER_BUILDING);
  // Dushman ko'rmaydi: AI ko'rinishida mina yo'q
  expect(JSON.stringify(Object.keys(sim.getView('usa')))).not.toContain('mines');
  // Dushman tanki minaga chiqdi — portladi
  const [m1, m2] = own;
  const tank = createUnit(w, 'usa', 'tank', m1.x, m1.y);
  sim.step();
  expect(tank.hp).toBeLessThan(tank.maxHp);
  expect(w.mines.some(m => m.id === m1.id)).toBe(false);
  // Dushman quruvchisi — portlatmasdan tozalaydi
  const builder = createUnit(w, 'usa', 'builder', m2.x, m2.y);
  sim.step();
  expect(builder.hp).toBe(builder.maxHp);
  expect(w.mines.some(m => m.id === m2.id)).toBe(false);
  // O'z birligi minani bosmaydi
  const before = w.mines.length;
  const mine = w.mines[0];
  createUnit(w, 'britain', 'tank', mine.x, mine.y);
  sim.step();
  expect(w.mines.length).toBe(before);
});

it('#73: aerodrom hamma davlatda havo kuchlarini chiqaradi, zenit va minora havoga kuchli', () => {
  for (const owner of ['usa', 'russia', 'britain', 'uzbekistan']) {
    const { w, add } = base(owner);
    const airfield = add('airfield', 12, 12);
    expect(airfield).toBeTruthy();
    expect(producesOf(w, airfield)).toEqual(expect.arrayContaining(['fighter', 'attackJet', 'helicopter', 'drone']));
    const factory = w.buildingsOf(owner).find(b => b.type === 'factory');
    expect(producesOf(w, factory)).toContain('zenit');
  }
  expect(UNIT_STATS.fighter.jet).toBe(true);
  expect(UNIT_STATS.helicopter.jet).toBeFalsy(); // vertolyot aerodrom o'rni talab qilmaydi
  expect(ANTI_AIR.zenit).toBeGreaterThan(1);
  expect(ANTI_AIR.tower).toBeGreaterThan(1);
  const drone = { kind: 'unit', type: 'drone', range: UNIT_STATS.drone.range };
  expect(sightOf(drone)).toBe(UNIT_STATS.drone.sight);
});

it('#73: reaktiv samolyot o\'z aerodromiga qo\'nib to\'ldiradi', () => {
  const { sim, w, add } = base('usa');
  const airfield = add('airfield', 12, 12);
  const jet = createUnit(w, 'usa', 'fighter', airfield.x + 10 * TILE_SIZE, airfield.y);
  jet.flight.ammo = 0;
  let landed = false;
  for (let i = 0; i < 40 * TICKS_PER_SECOND && !landed; i++) {
    sim.step();
    landed = jet.flight.padId === airfield.id;
  }
  expect(landed).toBe(true);
  expect(damageMultiplier(w, 'usa', 'zenit', jet)).toBeGreaterThan(0);
});
