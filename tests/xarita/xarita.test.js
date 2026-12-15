// xarita.test.js — o'qituvchining xarita rejasi (src/xarita/xarita.js) va boshqa o'lchamlar.
// Reja o'zgarganda ham xarita yasalishi, zonalar bo'sh va bir-biriga yo'l bo'lishi tekshiriladi.
import { describe, it, expect, vi, afterEach } from 'vitest';
import plan from '../../src/xarita/xarita.js';
import { validateMapConfig, assertMapConfig } from '../../src/sim/core/mapConfig.js';

/** Boshqa xarita rejasi bilan modullarni qaytadan yuklaydi. */
async function loadWith(overrides) {
  vi.resetModules();
  vi.doMock('../../src/xarita/xarita.js', () => ({ default: { ...plan, ...overrides } }));
  const MapGen = await import('../../src/sim/core/MapGen.js');
  const C = await import('../../src/sim/core/constants.js');
  return { ...MapGen, C };
}

afterEach(() => {
  vi.doUnmock('../../src/xarita/xarita.js');
  vi.resetModules();
});

describe("Xarita rejasi (xarita.js)", () => {
  it("hozirgi reja to'g'ri", () => {
    expect(validateMapConfig(plan)).toEqual([]);
  });

  it("xato reja aniq o'zbekcha xato beradi", () => {
    expect(validateMapConfig({ ...plan, mapTiles: 97 }).join(' ')).toMatch(/juft/);
    expect(validateMapConfig({ ...plan, mapTiles: 40 }).join(' ')).toMatch(/mapTiles/);
    expect(validateMapConfig({ ...plan, zoneSize: 40 }).join(' ')).toMatch(/zoneSize/);
    expect(validateMapConfig({ ...plan, lakeRadius: 30 }).join(' ')).toMatch(/lakeRadius/);
    expect(validateMapConfig({ ...plan, forestClusterMin: 30, forestClusterMax: 10 }).join(' ')).toMatch(/forestClusterMax/);
    expect(validateMapConfig({ ...plan, wellsPerQuadrant: 1.5 }).join(' ')).toMatch(/butun son/);
    expect(validateMapConfig({ ...plan, katta: 1 }).join(' ')).toMatch(/noma'lum/);
    expect(() => assertMapConfig({ ...plan, mapTiles: 97 })).toThrow(/xarita\.js/);
  });

  const variants = [
    ['kichik xarita 64, zona 16', { mapTiles: 64, zoneSize: 16, lakeRadius: 5, forestClusters: 5 }],
    ['katta xarita 128, zona 32', { mapTiles: 128, zoneSize: 32, lakeRadius: 10, wellsPerQuadrant: 3 }],
    ["ko'lsiz va o'rmonsiz", { lakeRadius: 0, forestClusters: 0 }],
    ["ko'p o'rmon, 4 quduq", { forestClusters: 20, wellsPerQuadrant: 4, wellMinDistBetween: 6 }],
  ];

  it.each(variants)('%s: xarita yasaladi, zonalar bo\'sh, hammasi bog\'langan', async (_name, overrides) => {
    const { generateMap, isConnected, C } = await loadWith(overrides);
    expect(C.MAP_TILES).toBe(overrides.mapTiles ?? plan.mapTiles);
    expect(C.BASE_SIZE).toBe(overrides.zoneSize ?? plan.zoneSize);
    for (const seed of [1, 42, 777]) {
      const m = generateMap(seed);
      expect(m.terrain).toHaveLength(C.MAP_TILES * C.MAP_TILES);
      expect(m.wells).toHaveLength(C.WELL_COUNT);
      expect(isConnected(m)).toBe(true);
      // To'rt zonaning hammasi o't
      const last = C.MAP_TILES - 1;
      for (let y = 0; y < C.BASE_SIZE; y++) {
        for (let x = 0; x < C.BASE_SIZE; x++) {
          for (const [tx, ty] of [[x, y], [last - x, y], [x, last - y], [last - x, last - y]]) {
            expect(m.terrain[ty * C.MAP_TILES + tx]).toBe(C.TERRAIN.GRASS);
          }
        }
      }
    }
  });

  it("noto'g'ri reja bilan o'yin aniq xato bilan to'xtaydi", async () => {
    await expect(loadWith({ mapTiles: 97 })).rejects.toThrow(/Xarita rejasida xato/);
  });

  it("quduqlar sig'masa — tushunarli xato", async () => {
    const { generateMap } = await loadWith({ mapTiles: 64, zoneSize: 16, wellsPerQuadrant: 4, wellMinDistBetween: 30 });
    expect(() => generateMap(1)).toThrow(/quduqlar sig'madi/);
  });

  it('standart reja bilan 4 davlat bazasi zonaga joylashadi', async () => {
    const { Simulation } = await import('../../src/sim/core/Simulation.js');
    expect(() => new Simulation({ seed: 5 })).not.toThrow();
  });
});
