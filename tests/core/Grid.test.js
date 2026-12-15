import { describe, it, expect } from 'vitest';
import { Grid } from '../../src/sim/core/Grid.js';
import { MAP_TILES, TILE_SIZE, BASE_SIZE, ZONE_OFFSET, TERRAIN, COUNTRY_IDS } from '../../src/sim/core/constants.js';

describe('Grid', () => {
  it("MAP_TILES×MAP_TILES (o'qituvchi rejasi), boshida hammasi o'tiladigan", () => {
    const g = new Grid();
    expect(g.width).toBe(MAP_TILES);
    expect(g.height).toBe(MAP_TILES);
    expect(g.passable(0, 0)).toBe(true);
    expect(g.passable(MAP_TILES - 1, MAP_TILES - 1)).toBe(true);
    expect(g.passable(-1, 0)).toBe(false);
    expect(g.passable(MAP_TILES, 0)).toBe(false);
  });

  it("suv va o'rmon o'tilmaydi", () => {
    const t = new Uint8Array(MAP_TILES * MAP_TILES);
    t[5 * MAP_TILES + 5] = TERRAIN.WATER;
    t[6 * MAP_TILES + 6] = TERRAIN.FOREST;
    const g = new Grid(t);
    expect(g.passable(5, 5)).toBe(false);
    expect(g.passable(6, 6)).toBe(false);
    expect(g.passable(7, 7)).toBe(true);
  });

  it('occupy/release bandlikni boshqaradi', () => {
    const g = new Grid();
    expect(g.isAreaFree(10, 10, 3, 3)).toBe(true);
    g.occupy(10, 10, 3, 3, 42);
    expect(g.passable(11, 11)).toBe(false);
    expect(g.occupantAt(12, 12)).toBe(42);
    expect(g.isAreaFree(12, 12, 2, 2)).toBe(false);
    g.release(10, 10, 3, 3, 42);
    expect(g.isAreaFree(10, 10, 3, 3)).toBe(true);
  });

  it('worldToTile / tileToWorld bir-biriga mos', () => {
    const g = new Grid();
    expect(g.worldToTile(0, 0)).toEqual({ tx: 0, ty: 0 });
    expect(g.worldToTile(TILE_SIZE * 3 + 5, TILE_SIZE * 7 + 31)).toEqual({ tx: 3, ty: 7 });
    const p = g.tileToWorld(3, 7);
    expect(p).toEqual({ x: 3.5 * TILE_SIZE, y: 7.5 * TILE_SIZE });
    expect(g.worldToTile(p.x, p.y)).toEqual({ tx: 3, ty: 7 });
  });

  it("isInBaseArea: har davlat o'z burchagida (burchakdan ZONE_OFFSET ichkarida)", () => {
    const g = new Grid();
    const o = ZONE_OFFSET; // zonaning birinchi plitkasi
    const last = MAP_TILES - 1 - ZONE_OFFSET; // aks ettirilgan zonaning oxirgi plitkasi
    expect(g.isInBaseArea('usa', o, o)).toBe(true);
    expect(g.isInBaseArea('usa', o + BASE_SIZE, o)).toBe(false);
    if (ZONE_OFFSET > 0) expect(g.isInBaseArea('usa', o - 1, o)).toBe(false);
    expect(g.isInBaseArea('russia', last, o)).toBe(true);
    expect(g.isInBaseArea('britain', o, last)).toBe(true);
    expect(g.isInBaseArea('uzbekistan', last, last)).toBe(true);
    expect(g.isInBaseArea('uzbekistan', o, o)).toBe(false);
    expect(g.baseOrigin('usa')).toEqual({ tx: o, ty: o });
  });

  it("localToMap: aks ettirilgan bino o'z hududida va to'g'ri joyda", () => {
    const g = new Grid();
    // 4×4 shtab mahalliy (0,0) da
    const o = ZONE_OFFSET;
    expect(g.localToMap('usa', 0, 0, 4, 4)).toEqual({ tx: o, ty: o });
    expect(g.localToMap('russia', 0, 0, 4, 4)).toEqual({ tx: MAP_TILES - o - 4, ty: o });
    expect(g.localToMap('britain', 0, 0, 4, 4)).toEqual({ tx: o, ty: MAP_TILES - o - 4 });
    expect(g.localToMap('uzbekistan', 20, 20, 4, 4)).toEqual({ tx: MAP_TILES - o - 24, ty: MAP_TILES - o - 24 });
    for (const id of COUNTRY_IDS) {
      const { tx, ty } = g.localToMap(id, BASE_SIZE - 1, BASE_SIZE - 1, 1, 1);
      expect(g.isInBaseArea(id, tx, ty)).toBe(true);
    }
  });
});
