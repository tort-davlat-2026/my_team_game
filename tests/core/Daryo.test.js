// Daryolar, ko'priklar, port va kemalar (o'qituvchi qarori 2026-12-17; qonun 05-xarita, 01-iqtisod).
import { describe, it, expect } from 'vitest';
import { REJECT, COMMANDS } from '../../src/sim/core/Commands.js';
import { createBuilding, placementProblem, shoreWater } from '../../src/sim/economy/Building.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { findPath } from '../../src/sim/units/Pathfinding.js';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { createAI } from '../../src/countries/createAI.js';
import {
  TERRAIN, TILE_SIZE, MAP_TILES, MAPGEN, BUILDING_STATS, UNIT_STATS, COUNTRY_IDS, PORT_SHORE_MIN_WATER, TICKS_PER_SECOND,
} from '../../src/sim/core/constants.js';
import { makeSim, hqOf, run, freeSpotNear } from '../economy/helpers.js';

/** Qirg'oqdagi port joyi: shtabga eng yaqin, qoidaga mos (bo'sh, ko'rilgan, suvga tegadi). */
function shoreSpot(w, owner) {
  const hq = hqOf(w, owner);
  const { w: bw, h: bh } = BUILDING_STATS.port;
  let best = null;
  for (let ty = 0; ty < MAP_TILES - bh; ty++) {
    for (let tx = 0; tx < MAP_TILES - bw; tx++) {
      if (placementProblem({ grid: w.grid, fog: w.vision[owner], supplies: w.supplies }, 'port', tx, ty)) continue;
      const d = Math.hypot(tx - hq.tx, ty - hq.ty);
      if (!best || d < best.d) best = { tx, ty, d };
    }
  }
  return best;
}

const terrainUnder = (w, u) => w.grid.terrainAt(Math.floor(u.x / TILE_SIZE), Math.floor(u.y / TILE_SIZE));

describe('Daryo va ko\'priklar (qonun 05, 1-band)', () => {
  it('xarita o\'rtasidan keng daryo o\'tadi va ko\'priklar bor', () => {
    const w = makeSim().world;
    const half = MAP_TILES / 2;
    // Markaziy chiziq bo'ylab ko'p qismi suv yoki ko'prik
    let wet = 0;
    for (let y = 0; y < MAP_TILES; y++) {
      const t = w.grid.terrainAt(half, y);
      if (t === TERRAIN.WATER || t === TERRAIN.BRIDGE) wet += 1;
    }
    expect(wet).toBeGreaterThan(MAP_TILES * 0.8);
    let bridges = 0;
    for (let i = 0; i < w.grid.terrain.length; i++) if (w.grid.terrain[i] === TERRAIN.BRIDGE) bridges += 1;
    expect(bridges).toBeGreaterThan(0);
    expect(MAPGEN.RIVER_WIDTH).toBeGreaterThan(0);
  });

  it('ko\'prik ikkala qatlamda o\'tiladi: piyoda ham, kema ham', () => {
    const g = makeSim().world.grid;
    const i = g.terrain.findIndex((t) => t === TERRAIN.BRIDGE);
    const tx = i % g.width;
    const ty = Math.floor(i / g.width);
    expect(g.passable(tx, ty)).toBe(true);
    expect(g.navalView().passable(tx, ty)).toBe(true);
    // Suv faqat kema uchun, o't faqat quruqlik uchun
    const water = g.terrain.findIndex((t) => t === TERRAIN.WATER);
    expect(g.passable(water % g.width, Math.floor(water / g.width))).toBe(false);
    expect(g.navalView().passable(water % g.width, Math.floor(water / g.width))).toBe(true);
  });

  it('qarama-qarshi bazalar quruqlikda bog\'langan: yo\'l ko\'prikdan o\'tadi', () => {
    const w = makeSim().world;
    const a = hqOf(w, 'usa');
    const b = hqOf(w, 'uzbekistan');
    const from = w.grid.nearestPassable(a.tx + a.w, a.ty + a.h);
    const to = w.grid.nearestPassable(b.tx - 1, b.ty - 1);
    const path = findPath(w.grid, from, to);
    expect(path).not.toBeNull();
    expect(path.some((p) => w.grid.terrainAt(p.tx, p.ty) === TERRAIN.BRIDGE)).toBe(true);
    // Yo'l uzluksiz: har qadam qo'shni plitkaga, hammasi o'tiladigan
    let prev = from;
    for (const p of path) {
      expect(Math.max(Math.abs(p.tx - prev.tx), Math.abs(p.ty - prev.ty))).toBe(1);
      expect(w.grid.passable(p.tx, p.ty)).toBe(true);
      prev = p;
    }
  });
});

describe('Port va kema', () => {
  it('port faqat qirg\'oqda: ichkarida — notShore, qirg\'oqda — qoidaga mos', () => {
    const w = makeSim().world;
    const hq = hqOf(w, 'usa');
    const map = { grid: w.grid, fog: w.vision.usa, supplies: w.supplies };
    // Shtab yonidagi bo'sh joy — suvdan uzoq
    let inland = null;
    for (let r = 4; r < 12 && !inland; r++) {
      const tx = hq.tx + r;
      const ty = hq.ty + r;
      if (w.grid.isAreaFree(tx, ty, 3, 3) && shoreWater(w.grid, tx, ty, 3, 3) === 0) inland = { tx, ty };
    }
    expect(inland).not.toBeNull();
    expect(placementProblem(map, 'port', inland.tx, inland.ty)).toBe(REJECT.NOT_SHORE);
    const spot = shoreSpot(w, 'usa');
    expect(spot).not.toBeNull();
    expect(shoreWater(w.grid, spot.tx, spot.ty, 3, 3)).toBeGreaterThanOrEqual(PORT_SHORE_MIN_WATER);
    expect(BUILDING_STATS.port.requires).toContain('factory');
  });

  it('port kema chiqaradi; kema suvda paydo bo\'ladi va faqat suvda suzadi', () => {
    const sim = makeSim();
    const w = sim.world;
    const spot = shoreSpot(w, 'usa');
    const port = createBuilding(w, 'usa', 'port', spot.tx, spot.ty, true);
    const pp = freeSpotNear(w, 'usa', 'powerPlant'); // energiya to'liq — ishlab chiqarish to'liq tezlikda
    createBuilding(w, 'usa', 'powerPlant', pp.tx, pp.ty, true);
    w.countries.usa.money = 5000;
    sim.issueCommand('usa', { type: COMMANDS.PRODUCE, buildingId: port.id, unitType: 'ship' });
    run(sim, Math.ceil(UNIT_STATS.ship.buildTime * TICKS_PER_SECOND) + 5);
    const ship = w.unitsOf('usa').find((u) => u.type === 'ship');
    expect(ship).toBeTruthy();
    expect(ship.naval).toBe(true);
    expect([TERRAIN.WATER, TERRAIN.BRIDGE]).toContain(terrainUnder(w, ship));
    // Quruqlikdagi nishonga buyruq: kema eng yaqin suvgacha boradi, hech qachon o'tga chiqmaydi
    const hq = hqOf(w, 'usa');
    sim.issueCommand('usa', { type: COMMANDS.MOVE, unitIds: [ship.id], x: hq.x, y: hq.y });
    for (let i = 0; i < 300; i++) {
      sim.step();
      expect([TERRAIN.WATER, TERRAIN.BRIDGE]).toContain(terrainUnder(w, ship));
    }
  });

  it('quruqlik birligi suvga kirmaydi, kema bilan bir-birini itarmaydi (alohida qatlam)', () => {
    const sim = makeSim();
    const w = sim.world;
    const spot = shoreSpot(w, 'usa');
    const tank = createUnit(w, 'usa', 'tank', (spot.tx + 1.5) * TILE_SIZE, (spot.ty + 1.5) * TILE_SIZE);
    // Daryo o'rtasiga yuborilgan tank — qirg'oqda to'xtaydi
    sim.issueCommand('usa', { type: COMMANDS.MOVE, unitIds: [tank.id], x: (MAP_TILES / 2) * TILE_SIZE, y: (spot.ty + 1) * TILE_SIZE });
    for (let i = 0; i < 300; i++) {
      sim.step();
      expect([TERRAIN.GRASS, TERRAIN.BRIDGE]).toContain(terrainUnder(w, tank));
    }
  });
});

describe('AI: port va flot', () => {
  it('standart AI port quradi va kemalari suvda', () => {
    const controllers = Object.fromEntries(COUNTRY_IDS.map((id) => [id, createAI(id, 'normal')]));
    const sim = new Simulation({ seed: 5, controllers });
    run(sim, 300 * TICKS_PER_SECOND);
    const ports = [...sim.world.entities.values()].filter((e) => e.kind === 'building' && e.type === 'port');
    expect(ports.length).toBeGreaterThan(0);
    for (const s of [...sim.world.entities.values()].filter((e) => e.kind === 'unit' && e.type === 'ship')) {
      expect([TERRAIN.WATER, TERRAIN.BRIDGE]).toContain(terrainUnder(sim.world, s));
    }
  }, 120000);
});
