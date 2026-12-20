// PathQuality.test.js — A* sifati: burilish jarimasi, ittifoqchi jarimasi, tekislash (qonun 02, 14-band; manba-kod A-2)
import { it, expect } from 'vitest';
import { Grid } from '../../src/sim/core/Grid.js';
import { World } from '../../src/sim/core/World.js';
import { findPath, smoothPath, lineClear, requestPath, processPathQueue } from '../../src/sim/units/Pathfinding.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { MAP_TILES, TILE_SIZE, UNIT_TUNING } from '../../src/sim/core/constants.js';

const turns = (from, path) => {
  let n = 0;
  let prev = null;
  let cur = from;
  for (const p of path) {
    const d = `${Math.sign(p.tx - cur.tx)},${Math.sign(p.ty - cur.ty)}`;
    if (prev !== null && d !== prev) n++;
    prev = d;
    cur = p;
  }
  return n;
};

it('burilish jarimasi: teng uzunlikdagi yo\'llardan eng kam burilishlisi tanlanadi', () => {
  const g = new Grid();
  const from = { tx: 2, ty: 2 };
  const path = findPath(g, from, { tx: 12, ty: 6 });
  expect(path).toHaveLength(10); // max(10, 4)
  expect(turns(from, path)).toBeLessThanOrEqual(1); // 4 diagonal + 6 to'g'ri (yoki aksi) — bitta burilish
});

it('bekor turgan ittifoqchi plitkasi aylanib o\'tiladi, lekin yo\'l yopilmaydi', () => {
  const w = new World({ seed: 1, map: { terrain: new Uint8Array(MAP_TILES * MAP_TILES), wells: [] } });
  w.addCountry('usa', {});
  const px = (t) => t * TILE_SIZE + TILE_SIZE / 2;
  const idle = createUnit(w, 'usa', 'tank', px(6), px(3)); // buyruqsiz turibdi
  const mover = createUnit(w, 'usa', 'tank', px(2), px(3));
  requestPath(w, mover, { tx: 10, ty: 3 });
  processPathQueue(w);
  expect(mover.path.length).toBeGreaterThan(0);
  expect(mover.noPath).toBe(false);
  // Tekislangan yo'l nuqtalari orasidagi chiziq (6,3) dan o'tmaydi: oxirgi nuqtaga to'g'ri chiziq emas
  expect(mover.path.some((p) => p.tx === 6 && p.ty === 3)).toBe(false);
  expect(lineClear(w.grid, { tx: 2, ty: 3 }, { tx: 10, ty: 3 })).toBe(true); // to'siq emas — faqat jarima
  // Ittifoqchi yurayotgan bo'lsa (buyruqli) — jarima yo'q, yo'l to'g'ri
  idle.order = { type: 'move', x: px(6), y: px(3) };
  mover.path = null;
  requestPath(w, mover, { tx: 10, ty: 3 });
  processPathQueue(w);
  expect(mover.path).toEqual([{ tx: 10, ty: 3 }]); // tekislangan to'g'ri chiziq
});

it("smoothPath: to'g'ri yo'lak bitta nuqtaga, devor burchagi saqlanadi", () => {
  const g = new Grid();
  const from = { tx: 2, ty: 2 };
  const straight = findPath(g, from, { tx: 12, ty: 2 });
  expect(straight).toHaveLength(10);
  expect(smoothPath(g, from, straight)).toEqual([{ tx: 12, ty: 2 }]);
  for (let y = 0; y <= 6; y++) g.occupy(7, y, 1, 1, 5); // devor x=7, y 0..6 — pastdan aylanib o'tiladi
  const around = findPath(g, from, { tx: 12, ty: 2 });
  const smooth = smoothPath(g, from, around);
  expect(smooth.length).toBeGreaterThanOrEqual(2);
  expect(smooth.length).toBeLessThan(around.length);
  expect(smooth.at(-1)).toEqual({ tx: 12, ty: 2 });
  let cur = from;
  for (const p of smooth) {
    expect(lineClear(g, cur, p)).toBe(true);
    cur = p;
  }
  expect(UNIT_TUNING.SMOOTH_PATH).toBe(true);
});
