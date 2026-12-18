import { describe, it, expect } from 'vitest';
import { generateMap, floodFrom } from '../../src/sim/core/MapGen.js';
import { Grid } from '../../src/sim/core/Grid.js';
import { MAP_TILES, BASE_SIZE, TERRAIN, WELL_COUNT, MAPGEN, COUNTRY_IDS } from '../../src/sim/core/constants.js';

const SEEDS = [1, 2, 3, 42, 777, 12345, 99999];
const at = (m, x, y) => m.terrain[y * MAP_TILES + x];

describe('MapGen', () => {
  it("bir xil urug' → bir xil xarita", () => {
    const a = generateMap(42);
    const b = generateMap(42);
    expect(Array.from(a.terrain)).toEqual(Array.from(b.terrain));
    expect(a.wells).toEqual(b.wells);
  });

  it('har xil urug\' → har xil xarita', () => {
    expect(Array.from(generateMap(1).terrain)).not.toEqual(Array.from(generateMap(2).terrain));
  });

  it.each(SEEDS)('urug\' %i: xarita 4 tomonga simmetrik', (seed) => {
    const m = generateMap(seed);
    const last = MAP_TILES - 1;
    // Katta xaritada (256²) har plitkaga expect sekin — farqlar yig'iladi, bitta tekshiruv
    const diff = [];
    for (let y = 0; y < MAP_TILES; y++) {
      for (let x = 0; x < MAP_TILES; x++) {
        const v = at(m, x, y);
        if (at(m, last - x, y) !== v || at(m, x, last - y) !== v) diff.push([x, y]);
      }
    }
    expect(diff.slice(0, 5)).toEqual([]);
    // Quduqlar ham simmetrik
    const key = (w) => `${w.tx},${w.ty}`;
    const set = new Set(m.wells.map(key));
    const home = m.wells.filter(w => w.home);
    expect(home.map(w => w.home)).toEqual(MAPGEN.HOME_WELL ? COUNTRY_IDS : []);
    for (const w of m.wells) {
      if (w.home === 'germany') {
        const o = new Grid(m.terrain).baseOrigin(w.home);
        expect(w.tx).toBe(o.tx + BASE_SIZE - 1 + MAPGEN.HOME_WELL_ZONE_DIST);
        expect(w.ty).toBe(o.ty + MAPGEN.HOME_WELL_ALONG);
        continue;
      }
      expect(set.has(`${last - w.tx},${w.ty}`)).toBe(true);
      expect(set.has(`${w.tx},${last - w.ty}`)).toBe(true);
    }
  });

  it.each(SEEDS)("urug' %i: quduqlar, markazda ko'l, barcha zonalar bo'sh", (seed) => {
    const m = generateMap(seed);
    expect(m.wells).toHaveLength(WELL_COUNT);
    expect(new Set(m.wells.map((w) => `${w.tx},${w.ty}`)).size).toBe(WELL_COUNT);
    // Ko'l faqat o'qituvchining xarita rejasida bo'lsa (lakeRadius > 0)
    if (MAPGEN.LAKE_RADIUS > 0) expect(at(m, MAP_TILES / 2, MAP_TILES / 2)).toBe(TERRAIN.WATER);
    const g = new Grid(m.terrain);
    for (const id of COUNTRY_IDS) {
      const o = g.baseOrigin(id);
      for (let y = 0; y < BASE_SIZE; y++) {
        for (let x = 0; x < BASE_SIZE; x++) expect(at(m, o.tx + x, o.ty + y)).toBe(TERRAIN.GRASS);
      }
    }
    for (const w of m.wells) expect(at(m, w.tx, w.ty)).toBe(TERRAIN.GRASS);
  });

  it.each(SEEDS)("urug' %i: har bazadan har quduqqa va boshqa bazalarga yo'l bor (BFS)", (seed) => {
    const m = generateMap(seed);
    const g = new Grid(m.terrain);
    const mid = Math.floor(BASE_SIZE / 2);
    const bases = COUNTRY_IDS.map((id) => [g.baseOrigin(id).tx + mid, g.baseOrigin(id).ty + mid]);
    for (const [bx, by] of bases) {
      const reach = floodFrom(m.terrain, bx, by);
      for (const w of m.wells) expect(reach[w.ty * MAP_TILES + w.tx]).toBe(1);
      for (const [ox, oy] of bases) expect(reach[oy * MAP_TILES + ox]).toBe(1);
    }
  });

  it("o'rmon bor (xarita bo'm-bo'sh emas)", () => {
    const m = generateMap(42);
    expect(Array.from(m.terrain).filter((v) => v === TERRAIN.FOREST).length).toBeGreaterThan(0);
  });
});
