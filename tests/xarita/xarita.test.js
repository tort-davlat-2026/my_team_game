// xarita.test.js — o'qituvchining xarita rejasi (src/xarita/xarita.js) va turli o'lchamlar.
// Testlar o'qituvchining hozirgi raqamlariga bog'liq emas: o'z namuna rejasi (SAMPLE) bilan ishlaydi,
// shuning uchun o'qituvchi xarita.js ni o'zgartirsa ham bu testlar buzilmaydi.
import { describe, it, expect, vi, afterEach } from 'vitest';
import plan from '../../src/xarita/xarita.js';
import { validateMapConfig, assertMapConfig } from '../../src/sim/core/mapConfig.js';

/** To'liq namuna reja (standart 96×96). */
const SAMPLE = Object.freeze({
  mapTiles: 96, zoneSize: 24, zoneOffset: 0, zoneClearMargin: 3, lakeRadius: 7,
  ponds: 2, pondRadiusMin: 2, pondRadiusMax: 3,
  forestClusters: 9, forestClusterMin: 10, forestClusterMax: 26, trees: 20,
  centerCorridor: 2, wellsPerQuadrant: 2, wellMinDistFromZone: 8, wellMinDistBetween: 8,
  clouds: 10, fogOfWar: true, startExplored: false,
  // Generals uslubi o'chiq (eski xarita): tayyor baza, tepaliksiz, uy qudug'isiz, xarobasiz, zona chizig'i bor
  startWith: 'baza', plateau: false, cliffDistance: 5, cliffThickness: 2, ramps: 3, rampWidth: 4,
  homeWell: false, ruins: 0, zoneBorders: true, baseWalls: true, riverWidth: 0, bridges: 1,
});

/** Generals uslubi: tepalik, kirish yo'llari, uy qudug'i, xarobalar (128, zona 6 ichkarida). */
const GENERALS = Object.freeze({ mapTiles: 128, zoneOffset: 6, lakeRadius: 9, wellsPerQuadrant: 3, startWith: 'shtab', plateau: true, homeWell: true, ruins: 5, zoneBorders: false });

/** Boshqa xarita rejasi bilan modullarni qaytadan yuklaydi. */
async function loadWith(overrides) {
  vi.resetModules();
  vi.doMock('../../src/xarita/xarita.js', () => ({ default: { ...SAMPLE, ...overrides } }));
  const MapGen = await import('../../src/sim/core/MapGen.js');
  const { Grid } = await import('../../src/sim/core/Grid.js');
  const C = await import('../../src/sim/core/constants.js');
  return { ...MapGen, Grid, C };
}

afterEach(() => {
  vi.doUnmock('../../src/xarita/xarita.js');
  vi.resetModules();
});

describe("Xarita rejasi (xarita.js)", () => {
  it("o'qituvchining hozirgi rejasi to'g'ri", () => {
    expect(validateMapConfig(plan)).toEqual([]);
  });

  it("namuna reja to'g'ri", () => {
    expect(validateMapConfig(SAMPLE)).toEqual([]);
  });

  it("xato reja aniq o'zbekcha xato beradi", () => {
    const err = (o) => validateMapConfig({ ...SAMPLE, ...o }).join(' ');
    expect(err({ mapTiles: 97 })).toMatch(/juft/);
    expect(err({ mapTiles: 40 })).toMatch(/mapTiles/);
    expect(err({ zoneSize: 40 })).toMatch(/zoneSize/);
    expect(err({ zoneOffset: 20 })).toMatch(/zoneOffset/);
    expect(err({ lakeRadius: 30 })).toMatch(/lakeRadius/);
    expect(err({ forestClusterMin: 30, forestClusterMax: 10 })).toMatch(/forestClusterMax/);
    expect(err({ pondRadiusMin: 5, pondRadiusMax: 2 })).toMatch(/pondRadiusMax/);
    expect(err({ wellsPerQuadrant: 1.5 })).toMatch(/butun son/);
    expect(err({ fogOfWar: 'ha' })).toMatch(/true yoki false/);
    expect(err({ startExplored: 1 })).toMatch(/startExplored.*true yoki false/);
    expect(err({ plateau: 1 })).toMatch(/plateau.*true yoki false/);
    expect(err({ startWith: 'hammasi' })).toMatch(/startWith.*'shtab' yoki 'baza'/);
    expect(err({ ramps: 4 })).toMatch(/ramps/);
    expect(err({ plateau: true, mapTiles: 64, zoneSize: 16, zoneOffset: 6, lakeRadius: 3, cliffDistance: 10, cliffThickness: 4 })).toMatch(/tepalik markazga juda yaqin/);
    expect(err({ katta: 1 })).toMatch(/noma'lum/);
    expect(() => assertMapConfig({ ...SAMPLE, mapTiles: 97 })).toThrow(/xarita\.js/);
  });

  const variants = [
    ['standart 96, zona burchakda', {}],
    ['kichik xarita 64, zona 16', { mapTiles: 64, zoneSize: 16, lakeRadius: 5, forestClusters: 5, ponds: 1, trees: 10 }],
    ['katta xarita 128, zona 32, ichkarida', { mapTiles: 128, zoneSize: 32, zoneOffset: 8, lakeRadius: 10, wellsPerQuadrant: 3 }],
    ['128, zona 24, burchakdan 12 ichkarida', { mapTiles: 128, zoneOffset: 12, ponds: 4, trees: 60, forestClusters: 16 }],
    ["ko'lsiz, o'rmonsiz, daraxtsiz", { lakeRadius: 0, forestClusters: 0, ponds: 0, trees: 0 }],
    ["ko'p o'rmon, 4 quduq", { forestClusters: 20, wellsPerQuadrant: 4, wellMinDistBetween: 6 }],
    ['Generals: tepalik, 3 kirish, uy qudug\'i, xarobalar', GENERALS],
    ['Generals: 1 kirish (diagonal), tor', { ...GENERALS, ramps: 1, rampWidth: 3 }],
    ['Generals: 2 kirish, keng, qalin qoya', { ...GENERALS, ramps: 2, rampWidth: 6, cliffThickness: 4 }],
    ['Generals: 96, zona burchakda', { plateau: true, homeWell: true, ruins: 4, startWith: 'shtab' }],
  ];

  it.each(variants)("%s: xarita yasaladi, zonalar bo'sh, hammasi bog'langan", async (_name, overrides) => {
    const { generateMap, isConnected, Grid, C } = await loadWith(overrides);
    expect(C.MAP_TILES).toBe(overrides.mapTiles ?? SAMPLE.mapTiles);
    expect(C.BASE_SIZE).toBe(overrides.zoneSize ?? SAMPLE.zoneSize);
    expect(C.ZONE_OFFSET).toBe(overrides.zoneOffset ?? SAMPLE.zoneOffset);
    for (const seed of [1, 42, 777]) {
      const m = generateMap(seed);
      expect(m.terrain).toHaveLength(C.MAP_TILES * C.MAP_TILES);
      expect(m.wells).toHaveLength(C.WELL_COUNT);
      expect(isConnected(m)).toBe(true);
      // To'rt zonaning hammasi o't, zona burchakdan ZONE_OFFSET ichkarida
      const g = new Grid(m.terrain);
      for (const id of C.COUNTRY_IDS) {
        const o = g.baseOrigin(id);
        expect(Math.min(o.tx, C.MAP_TILES - o.tx - C.BASE_SIZE)).toBe(C.ZONE_OFFSET);
        for (let y = 0; y < C.BASE_SIZE; y++) {
          for (let x = 0; x < C.BASE_SIZE; x++) expect(m.terrain[(o.ty + y) * C.MAP_TILES + o.tx + x]).toBe(C.TERRAIN.GRASS);
        }
      }
    }
  });

  it("noto'g'ri reja bilan o'yin aniq xato bilan to'xtaydi", async () => {
    await expect(loadWith({ mapTiles: 97 })).rejects.toThrow(/Xarita rejasida xato/);
  });

  it("quduqlar sig'masa — tushunarli xato", async () => {
    const { generateMap } = await loadWith({ mapTiles: 64, zoneSize: 16, lakeRadius: 5, wellsPerQuadrant: 4, wellMinDistBetween: 30 });
    expect(() => generateMap(1)).toThrow(/quduqlar sig'madi/);
  });

  it("o'qituvchi rejasi bilan 4 davlat bazasi o'z zonasiga joylashadi", async () => {
    const { Simulation } = await import('../../src/sim/core/Simulation.js');
    const sim = new Simulation({ seed: 5 });
    for (const e of sim.world.entities.values()) {
      if (e.kind !== 'building') continue;
      expect(sim.world.grid.isInBaseArea(e.owner, e.tx, e.ty)).toBe(true);
      expect(sim.world.grid.isInBaseArea(e.owner, e.tx + e.w - 1, e.ty + e.h - 1)).toBe(true);
    }
  });
});

describe("Generals uslubidagi zona (tepalik, kirish yo'llari, uy qudug'i, xarobalar)", () => {
  /** Zona chetidan Chebyshev masofa (xarita koordinatasida). */
  const zoneDist = (C, o, x, y) => Math.max(o.tx - x, 0, x - (o.tx + C.BASE_SIZE - 1), o.ty - y, 0, y - (o.ty + C.BASE_SIZE - 1));

  it.each([
    ['3 kirish', {}, 3],
    ['1 kirish', { ramps: 1 }, 1],
    ['2 kirish', { ramps: 2 }, 2],
  ])("tepalik: zona atrofida qoya, ichi bo'sh, kirish yo'llari ochiq (%s)", async (_n, extra, ramps) => {
    const { generateMap, Grid, C, isConnected } = await loadWith({ ...GENERALS, ...extra });
    expect(isConnected(generateMap(11))).toBe(true); // kirish yo'llari orqali hamma joyga yo'l bor
    const m = generateMap(11);
    const g = new Grid(m.terrain);
    const D = C.MAPGEN.CLIFF_DISTANCE;
    const T = C.MAPGEN.CLIFF_THICKNESS;
    for (const id of C.COUNTRY_IDS) {
      const o = g.baseOrigin(id);
      let cliff = 0;
      for (let y = 0; y < C.MAP_TILES; y++) {
        for (let x = 0; x < C.MAP_TILES; x++) {
          const d = zoneDist(C, o, x, y);
          const t = m.terrain[y * C.MAP_TILES + x];
          if (d < D) expect(t).toBe(C.TERRAIN.GRASS); // tepalik ichi bo'sh
          if (d >= D && d < D + T && t === C.TERRAIN.CLIFF) cliff += 1;
        }
      }
      expect(cliff).toBeGreaterThan(C.BASE_SIZE * 2); // qoya halqasi bor
    }
    // Kirishlar soni: halqaning tashqi qatlamidagi ochiq bo'laklarni sanaymiz (AQSh zonasi)
    const o = g.baseOrigin('usa');
    const ring = [];
    const d = D + T - 1;
    for (let y = 0; y < C.MAP_TILES; y++) {
      for (let x = 0; x < C.MAP_TILES; x++) if (zoneDist(C, o, x, y) === d) ring.push([x, y]);
    }
    const open = new Set(ring.filter(([x, y]) => m.terrain[y * C.MAP_TILES + x] === C.TERRAIN.GRASS).map(([x, y]) => `${x},${y}`));
    let groups = 0;
    const seen = new Set();
    for (const k of open) {
      if (seen.has(k)) continue;
      groups += 1;
      const stack = [k];
      while (stack.length) {
        const cur = stack.pop();
        if (seen.has(cur)) continue;
        seen.add(cur);
        const [x, y] = cur.split(',').map(Number);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (open.has(`${x + dx},${y + dy}`)) stack.push(`${x + dx},${y + dy}`);
      }
    }
    expect(groups).toBe(ramps);
  });

  it("uy qudug'i: har davlatga bittadan, tepalik ichida, o'yin boshida egasiniki", async () => {
    const { generateMap, Grid, C } = await loadWith(GENERALS);
    const m = generateMap(5);
    const g = new Grid(m.terrain);
    const homes = m.wells.filter((w) => w.home);
    expect(homes.map((w) => w.home).sort()).toEqual([...C.COUNTRY_IDS].sort());
    for (const w of homes) {
      const o = g.baseOrigin(w.home);
      expect(zoneDist(C, o, w.tx, w.ty)).toBeLessThan(C.MAPGEN.CLIFF_DISTANCE);
    }
    const { Simulation } = await import('../../src/sim/core/Simulation.js');
    const sim = new Simulation({ seed: 5 });
    for (const w of sim.world.wells) expect(w.owner).toBe(w.home);
  });

  it("xarobalar: o'tib bo'lmaydi, markaz atrofida", async () => {
    const { generateMap, Grid, C } = await loadWith(GENERALS);
    const m = generateMap(2);
    const g = new Grid(m.terrain);
    let ruins = 0;
    for (let y = 0; y < C.MAP_TILES; y++) {
      for (let x = 0; x < C.MAP_TILES; x++) {
        if (m.terrain[y * C.MAP_TILES + x] !== C.TERRAIN.RUIN) continue;
        ruins += 1;
        expect(g.passable(x, y)).toBe(false);
      }
    }
    expect(ruins).toBeGreaterThan(0);
  });

  it("boshlanish 'shtab': faqat shtab, pulga baza byudjeti qo'shiladi; 'baza': tayyor baza", async () => {
    let { C } = await loadWith(GENERALS);
    let { Simulation } = await import('../../src/sim/core/Simulation.js');
    let sim = new Simulation({ seed: 1 });
    const types = [...sim.world.entities.values()].filter((e) => e.kind === 'building').map((e) => e.type);
    expect(types).toEqual(['hq', 'hq', 'hq', 'hq']);
    expect(C.START_MONEY).toBe(300 + C.BASE_RULES.START_BUILDINGS_BUDGET);
    expect(sim.world.countries.usa.money).toBe(C.START_MONEY);

    ({ C } = await loadWith({ ...GENERALS, startWith: 'baza' }));
    ({ Simulation } = await import('../../src/sim/core/Simulation.js'));
    sim = new Simulation({ seed: 1 });
    expect([...sim.world.entities.values()].filter((e) => e.type === 'wall').length).toBeGreaterThan(0);
    expect(C.START_MONEY).toBe(300);
  });
});
