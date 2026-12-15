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
  clouds: 10, fogOfWar: true,
});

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
