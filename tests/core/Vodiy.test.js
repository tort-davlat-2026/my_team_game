import { describe, expect, it, vi } from 'vitest';
import { bridgeStarts, floodFrom, generateMap } from '../../src/sim/core/MapGen.js';
import { World } from '../../src/sim/core/World.js';
import { GARRISON, MAP_TILES, MAPGEN, TERRAIN, TILE_SIZE } from '../../src/sim/core/constants.js';
import { distanceTo } from '../../src/sim/core/geometry.js';
import { approachPoint } from '../../src/sim/units/Garrison.js';
import { valleyPlan } from '../../src/xarita/vodiy.js';

// O'yin uchun boshqa xarita tanlansa ham shu rejaning o'zini sinaymiz.
vi.mock('../../src/xarita/xarita.js', async importOriginal => {
  const { default: plan } = await importOriginal();
  return { default: { ...plan, mapTiles: 256, zoneOffset: 6, zoneSize: 24, plateau: false,
    lakeRadius: 14, riverWidth: 16, bridges: 2, ruins: 10, fifthBase: true } };
});

describe("Sakkiz ko'prik", () => {
  it("asfalt barcha ko'priklarning o'rtasidan o'tadi", () => {
    const map = generateMap(7);
    const half = MAP_TILES / 2;
    const ends = new Set(map.roads.filter(r => !r.dirt).map(r => r.points.at(-1).join(',')));
    for (const start of bridgeStarts()) {
      const center = start + MAPGEN.BRIDGE_WIDTH / 2;
      for (const a of [center, MAP_TILES - center]) {
        for (const [x, y] of [[a, half], [half, a]]) {
          expect(ends.has([x, y].join(','))).toBe(true);
          expect(map.terrain[y * MAP_TILES + x]).toBe(TERRAIN.BRIDGE);
        }
      }
    }
  });

  it.each([1, 42, 86, 777])("urug' %i: yo'llar ochiq, barcha garnizonlarga kirish mumkin", seed => {
    const map = generateMap(seed);
    const world = new World({ map, seed });
    const { grid } = world;
    const [sx, sy] = world.roads[0].points[0];
    const reach = floodFrom(map.terrain, sx, sy);
    const blocked = [];
    for (const { points, dirt } of world.roads) {
      for (let i = 1; i < points.length; i++) {
        const [x, y] = points[i - 1];
        const [u, v] = points[i];
        const steps = Math.ceil(Math.hypot(u - x, v - y) * 2);
        for (let k = 0; k < steps; k++) {
          const tx = Math.floor(x + (u - x) * k / steps);
          const ty = Math.floor(y + (v - y) * k / steps);
          if (!reach[grid.index(tx, ty)] || (!dirt && !grid.passable(tx, ty))) blocked.push([tx, ty]);
        }
      }
    }
    expect(blocked).toEqual([]);
    expect(world.ruins).toHaveLength(4 * MAPGEN.RUINS_PER_QUADRANT);
    expect(new Set(world.ruins.map(r => r.style))).toEqual(new Set(['relay', 'garage', 'ruin']));
    for (const r of world.ruins) {
      const p = approachPoint(world, r);
      const { tx, ty } = grid.worldToTile(p.x, p.y);
      expect(grid.passable(tx, ty)).toBe(true);
      expect(reach[grid.index(tx, ty)]).toBe(1);
      expect(distanceTo(p.x, p.y, r)).toBeLessThanOrEqual(GARRISON.ENTER_TILES * TILE_SIZE);
    }
  });

  it("ko'prik joyi yoki xarita o'lchami o'zgarsa eski reja ishlatilmaydi", () => {
    const plan = { half: 128, origin: 6, baseSize: 24, crossings: [38, 73], riverReach: 10, ruinCount: 0 };
    expect(valleyPlan(plan).sites).toEqual([]);
    expect(valleyPlan({ ...plan, crossings: [39, 73] })).toBeNull();
    expect(valleyPlan({ ...plan, half: 64 })).toBeNull();
    expect(valleyPlan({ ...plan, plateau: true })).toBeNull();
  });
});
