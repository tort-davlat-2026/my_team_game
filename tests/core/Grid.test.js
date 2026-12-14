import { describe, it, expect } from 'vitest';
import { Grid } from '../../src/sim/core/Grid.js';
import { MAP_TILES, TILE_SIZE, BASE_SIZE, TERRAIN, COUNTRY_IDS } from '../../src/sim/core/constants.js';

describe('Grid', () => {
  it("96×96, boshida hammasi o'tiladigan", () => {
    const g = new Grid();
    expect(g.width).toBe(MAP_TILES);
    expect(g.height).toBe(MAP_TILES);
    expect(g.passable(0, 0)).toBe(true);
    expect(g.passable(95, 95)).toBe(true);
    expect(g.passable(-1, 0)).toBe(false);
    expect(g.passable(96, 0)).toBe(false);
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

  it("isInBaseArea: har davlat o'z burchagida", () => {
    const g = new Grid();
    const last = MAP_TILES - 1;
    expect(g.isInBaseArea('usa', 0, 0)).toBe(true);
    expect(g.isInBaseArea('usa', BASE_SIZE, 0)).toBe(false);
    expect(g.isInBaseArea('russia', last, 0)).toBe(true);
    expect(g.isInBaseArea('britain', 0, last)).toBe(true);
    expect(g.isInBaseArea('uzbekistan', last, last)).toBe(true);
    expect(g.isInBaseArea('uzbekistan', 0, 0)).toBe(false);
  });

  it("localToMap: aks ettirilgan bino o'z hududida va to'g'ri joyda", () => {
    const g = new Grid();
    // 4×4 shtab mahalliy (0,0) da
    expect(g.localToMap('usa', 0, 0, 4, 4)).toEqual({ tx: 0, ty: 0 });
    expect(g.localToMap('russia', 0, 0, 4, 4)).toEqual({ tx: MAP_TILES - 4, ty: 0 });
    expect(g.localToMap('britain', 0, 0, 4, 4)).toEqual({ tx: 0, ty: MAP_TILES - 4 });
    expect(g.localToMap('uzbekistan', 20, 20, 4, 4)).toEqual({ tx: MAP_TILES - 24, ty: MAP_TILES - 24 });
    for (const id of COUNTRY_IDS) {
      const { tx, ty } = g.localToMap(id, 23, 23, 1, 1);
      expect(g.isInBaseArea(id, tx, ty)).toBe(true);
    }
  });
});
