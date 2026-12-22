// PathRegions.test.js — yo'l hududlari (qonun 02, 14-band; manba-kod A-1)
import { it, expect } from 'vitest';
import { Grid } from '../../src/sim/core/Grid.js';
import { findPath } from '../../src/sim/units/Pathfinding.js';
import { TERRAIN, MAP_TILES } from '../../src/sim/core/constants.js';

function ringGrid() {
  const g = new Grid();
  // 10..20 to'rtburchak devor (bino id 7), ichi bo'sh
  for (let x = 10; x <= 20; x++) { g.occupy(x, 10, 1, 1, 7); g.occupy(x, 20, 1, 1, 7); }
  for (let y = 11; y < 20; y++) { g.occupy(10, y, 1, 1, 7); g.occupy(20, y, 1, 1, 7); }
  return g;
}

it('o\'ralgan joy alohida hudud: yo\'l darhol null; devor olinsa — bir hudud va yo\'l bor', () => {
  const g = ringGrid();
  expect(g.regionOf(15, 15)).not.toBe(g.regionOf(5, 5));
  expect(g.regionOf(10, 10)).toBe(-1); // devor plitkasi
  const t0 = performance.now();
  expect(findPath(g, { tx: 5, ty: 5 }, { tx: 15, ty: 15 })).toBeNull();
  expect(performance.now() - t0).toBeLessThan(200); // A* butun xaritani aylanmaydi (kesh hisobi bilan)
  g.release(15, 10, 1, 1, 7); // darvoza ochildi
  expect(g.regionOf(15, 15)).toBe(g.regionOf(5, 5));
  const path = findPath(g, { tx: 5, ty: 5 }, { tx: 15, ty: 15 });
  expect(Array.isArray(path) && path.length > 0).toBe(true);
});

it('suv va o\'t har xil hudud; kema qatlamida suv — hudud, o\'t — yo\'q', () => {
  const terrain = new Uint8Array(MAP_TILES * MAP_TILES);
  for (let y = 30; y < 34; y++) for (let x = 0; x < MAP_TILES; x++) terrain[y * MAP_TILES + x] = TERRAIN.WATER; // daryo
  const g = new Grid(terrain);
  expect(g.regionOf(5, 31)).toBe(-1);
  expect(g.regionOf(5, 5)).not.toBe(g.regionOf(5, 40)); // daryo ikki qirg'oqni ajratadi (ko'priksiz)
  expect(findPath(g, { tx: 5, ty: 5 }, { tx: 5, ty: 40 })).toBeNull();
  const sea = g.navalView();
  expect(sea.regionOf(5, 31)).toBe(sea.regionOf(100, 32));
  expect(sea.regionOf(5, 5)).toBe(-1);
  // Bino qo'yilsa kema qatlami keshi ham yangilanadi (hamma qatlamda bitta occupiedBy)
  g.occupy(50, 30, 1, 4, 9);
  expect(sea.regionOf(5, 31)).not.toBe(sea.regionOf(100, 32));
});
