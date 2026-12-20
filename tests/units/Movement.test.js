// updateMovement testlari (Sardor, 3-qadam).
import { describe, it, expect } from 'vitest';
import { World } from '../../src/sim/core/World.js';
import { createUnit, updateMovement } from '../../src/sim/units/Unit.js';
import { SpatialHash } from '../../src/sim/units/SpatialHash.js';
import {
  MAP_TILES, TERRAIN, TILE_SIZE, TICKS_PER_SECOND, REPATH_SECONDS, UNIT_TUNING, UNIT_STATS, HEALTH_STATES,
} from '../../src/sim/core/constants.js';
import { STUCK_MAX_REPATHS } from '../../src/sim/units/tuning.js';

/** Bo'sh (hammasi o't) xaritali dunyo; davlatlarsiz — birliklar asosiy ko'rsatkichlar bilan. */
function makeWorld(edit) {
  const terrain = new Uint8Array(MAP_TILES * MAP_TILES);
  if (edit) edit((tx, ty) => { terrain[ty * MAP_TILES + tx] = TERRAIN.WATER; });
  return new World({ seed: 1, map: { terrain, wells: [] } });
}

/** Plitka markazi (px). */
const px = (t) => t * TILE_SIZE + TILE_SIZE / 2;

/** n tik yurgizish (world.tick ni Simulation kabi oshiramiz). */
function run(world, ticks) {
  for (let i = 0; i < ticks; i++) {
    updateMovement(world);
    world.tick += 1;
  }
}

/** Buyruqni Commands.js kabi yozish: yangi order obyekti, path = null. */
function order(units, type, x, y) {
  for (const u of units) {
    u.order = { type, x, y };
    u.path = null;
    u.targetId = null;
  }
}

describe('updateMovement: oddiy yurish', () => {
  it('nuqtaga boradi, yetgach buyruq tugaydi (idle)', () => {
    const world = makeWorld();
    const u = createUnit(world, 'usa', 'infantry', px(10), px(10));
    order([u], 'move', px(20), px(10));
    run(world, 10 * TICKS_PER_SECOND);
    expect(u.order).toBeNull();
    expect(Math.hypot(u.x - px(20), u.y - px(10))).toBeLessThanOrEqual(UNIT_TUNING.ARRIVE_DISTANCE_PX);
  });

  it.each([['infantry', 0.5], ['tank', 0.8]])('%s: og‘ir shikast, muzlash va tiklanish', (type, factor) => {
    const world = makeWorld();
    const u = createUnit(world, 'usa', type, px(10), px(10));
    order([u], 'move', px(40), px(10));
    const distance = u.speed * TILE_SIZE;
    u.hp = Math.ceil(u.maxHp * 0.35) - 1;
    u.effects.slow = { factor: 0.5, untilTick: TICKS_PER_SECOND };
    run(world, TICKS_PER_SECOND);
    expect(u.x - px(10)).toBeCloseTo(distance * factor * 0.5, 0);
    const frozenEnd = u.x;
    run(world, TICKS_PER_SECOND);
    expect(u.x - frozenEnd).toBeCloseTo(distance * factor, 0);
    u.hp = u.maxHp * 0.35;
    const repaired = u.x;
    run(world, TICKS_PER_SECOND);
    expect(u.x - repaired).toBeCloseTo(distance, 0);
  });

  it("tezlik: 1 soniyada speed plitka yuradi", () => {
    const world = makeWorld();
    const u = createUnit(world, 'usa', 'infantry', px(10), px(10));
    order([u], 'move', px(40), px(10));
    run(world, TICKS_PER_SECOND);
    expect(u.x - px(10)).toBeCloseTo(UNIT_STATS.infantry.speed * TILE_SIZE, 0);
    expect(u.angle).toBeCloseTo(0); // o'ngga qaragan
  });

  it("effects.slow (freeze) tezlikni ko'paytiradi, muddati o'tgach qaytadi", () => {
    const world = makeWorld();
    const u = createUnit(world, 'usa', 'infantry', px(10), px(10));
    u.effects.slow = { factor: 0.5, untilTick: TICKS_PER_SECOND };
    order([u], 'move', px(60), px(10));
    run(world, TICKS_PER_SECOND);
    const slowDist = u.x - px(10);
    expect(slowDist).toBeCloseTo(UNIT_STATS.infantry.speed * TILE_SIZE * 0.5, 0);
    const before = u.x;
    run(world, TICKS_PER_SECOND);
    expect(u.x - before).toBeCloseTo(UNIT_STATS.infantry.speed * TILE_SIZE, 0);
  });

  it("og'ir shikast (jon < reallyDamaged): piyoda HEALTH_STATES.slowFactor.infantry, texnika .vehicle tezlikda", () => {
    const world = makeWorld();
    const inf = createUnit(world, 'usa', 'infantry', px(10), px(10));
    const tank = createUnit(world, 'usa', 'tank', px(10), px(30));
    inf.hp = inf.maxHp * (HEALTH_STATES.reallyDamaged - 0.05);
    tank.hp = tank.maxHp * (HEALTH_STATES.reallyDamaged - 0.05);
    order([inf], 'move', px(60), px(10));
    order([tank], 'move', px(60), px(30));
    run(world, TICKS_PER_SECOND);
    expect(inf.x - px(10)).toBeCloseTo(UNIT_STATS.infantry.speed * TILE_SIZE * HEALTH_STATES.slowFactor.infantry, 0);
    expect(tank.x - px(10)).toBeCloseTo(UNIT_STATS.tank.speed * TILE_SIZE * HEALTH_STATES.slowFactor.vehicle, 0);
  });

  it('guruh tezligi: bir buyruqdagi piyoda va tank eng sekini tezligida birga yuradi; yolg\'iz — o\'z tezligida', () => {
    const world = makeWorld();
    const inf = createUnit(world, 'usa', 'infantry', px(10), px(10));
    const tank = createUnit(world, 'usa', 'tank', px(10), px(12));
    const alone = createUnit(world, 'usa', 'infantry', px(10), px(40));
    order([inf, tank], 'move', px(70), px(11));
    order([alone], 'move', px(70), px(40));
    run(world, TICKS_PER_SECOND);
    const slowest = Math.min(UNIT_STATS.infantry.speed, UNIT_STATS.tank.speed);
    expect(inf.groupSpeed).toBe(slowest);
    // Yo'l plitkalar bo'ylab biroz qiyshiq — bosib o'tilgan masofa sekin tezlikdan oshmaydi, undan ancha kam ham emas
    const went = (u) => Math.hypot(u.x - px(10), u.y - (u === inf ? px(10) : px(12)));
    expect(went(inf)).toBeLessThanOrEqual(slowest * TILE_SIZE * 1.05);
    expect(went(inf)).toBeGreaterThan(slowest * TILE_SIZE * 0.7);
    expect(went(tank)).toBeLessThanOrEqual(slowest * TILE_SIZE * 1.05);
    expect(alone.groupSpeed).toBeNull();
    expect(alone.x - px(10)).toBeCloseTo(UNIT_STATS.infantry.speed * TILE_SIZE, 0);
    expect(UNIT_TUNING.GROUP_SPEED).toBe(true);
  });

  it('attackMove ham nuqtaga yuradi', () => {
    const world = makeWorld();
    const u = createUnit(world, 'usa', 'tank', px(10), px(10));
    order([u], 'attackMove', px(15), px(15));
    run(world, 10 * TICKS_PER_SECOND);
    expect(u.order).toBeNull();
    expect(Math.hypot(u.x - px(15), u.y - px(15))).toBeLessThanOrEqual(UNIT_TUNING.ARRIVE_DISTANCE_PX);
  });

  it("buyruqsiz birlik joyida turadi", () => {
    const world = makeWorld();
    const u = createUnit(world, 'usa', 'infantry', px(10), px(10));
    run(world, 20);
    expect([u.x, u.y]).toEqual([px(10), px(10)]);
  });

  it("yo'l yo'q bo'lsa — idle", () => {
    // (30,30) atrofi to'liq suv bilan o'ralgan
    const world = makeWorld((water) => {
      for (let y = 28; y <= 32; y++) for (let x = 28; x <= 32; x++) {
        if (Math.max(Math.abs(x - 30), Math.abs(y - 30)) === 2) water(x, y);
      }
    });
    const u = createUnit(world, 'usa', 'infantry', px(10), px(10));
    order([u], 'move', px(30), px(30));
    run(world, 3);
    expect(u.order).toBeNull();
  });
});

describe('updateMovement: devor va bino', () => {
  it("devorni aylanib o'tadi va suvga kirmaydi", () => {
    const world = makeWorld((water) => { for (let y = 0; y <= 30; y++) water(20, y); });
    const u = createUnit(world, 'usa', 'infantry', px(15), px(10));
    order([u], 'move', px(25), px(10));
    for (let i = 0; i < 40 * TICKS_PER_SECOND && u.order; i++) {
      run(world, 1);
      const t = world.grid.worldToTile(u.x, u.y);
      expect(world.grid.passable(t.tx, t.ty)).toBe(true);
    }
    expect(u.order).toBeNull();
  });

  it("bino ostida qolgan birlik eng yaqin o'tiladigan plitkaga chiqadi", () => {
    const world = makeWorld();
    const u = createUnit(world, 'usa', 'infantry', px(11), px(11));
    world.grid.occupy(10, 10, 3, 3, 99);
    run(world, 1);
    const t = world.grid.worldToTile(u.x, u.y);
    expect(world.grid.passable(t.tx, t.ty)).toBe(true);
  });
});

describe('updateMovement: guruh, itarilish, tiqilish', () => {
  it('bir nuqtaga yuborilgan guruh turli plitkalarga joylashadi', () => {
    const world = makeWorld();
    const units = [];
    for (let i = 0; i < 9; i++) units.push(createUnit(world, 'usa', 'infantry', px(5 + i), px(5)));
    order(units, 'move', px(30), px(30));
    run(world, 30 * TICKS_PER_SECOND);
    const tiles = units.map((u) => world.grid.worldToTile(u.x, u.y));
    expect(new Set(tiles.map((t) => `${t.tx},${t.ty}`)).size).toBe(9);
    for (const t of tiles) expect(Math.max(Math.abs(t.tx - 30), Math.abs(t.ty - 30))).toBeLessThanOrEqual(1);
  });

  it('bir nuqtada yaratilgan birliklar itarilib ajraladi', () => {
    const world = makeWorld();
    const a = createUnit(world, 'usa', 'tank', px(10), px(10));
    const b = createUnit(world, 'usa', 'tank', px(10), px(10));
    run(world, 20);
    const r = UNIT_TUNING.RADIUS_PX.vehicle;
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(2 * r - 1);
  });

  it(`tiqilgan birlik ${STUCK_MAX_REPATHS} marta qayta hisoblaydi, keyin to'xtaydi`, () => {
    const world = makeWorld();
    const u = createUnit(world, 'usa', 'infantry', px(10), px(10));
    order([u], 'move', px(40), px(10));
    run(world, 1);
    // Birlikni "qotiramiz": tezlik 0 (masalan, kuchli freeze)
    u.effects.slow = { factor: 0, untilTick: 1e9 };
    const ticksPerCheck = REPATH_SECONDS * TICKS_PER_SECOND;
    run(world, ticksPerCheck * STUCK_MAX_REPATHS + 2);
    expect(u.order).not.toBeNull();
    expect(u.repaths).toBe(STUCK_MAX_REPATHS);
    run(world, ticksPerCheck + 2);
    expect(u.order).toBeNull();
  });

  it("TZ testi: 60 birlik tor darvozadan o'tib, 30 s ichida yetadi, hech biri boshqasining ustida emas", () => {
    // x = 40 da devor, faqat ty 46..48 (3 plitka) darvoza
    const world = makeWorld((water) => {
      for (let y = 0; y < MAP_TILES; y++) if (y < 46 || y > 48) water(40, y);
    });
    const units = [];
    for (let i = 0; i < 60; i++) {
      const type = i % 4 === 3 ? 'tank' : 'infantry';
      units.push(createUnit(world, 'usa', type, px(24 + (i % 10)), px(42 + Math.floor(i / 10))));
    }
    order(units, 'move', px(56), px(47));
    let t = 0;
    for (; t < 30 * TICKS_PER_SECOND && units.some((u) => u.order); t++) run(world, 1);
    expect(units.filter((u) => u.order)).toHaveLength(0);
    for (const u of units) expect(u.x).toBeGreaterThan(px(40)); // hammasi devordan o'tdi
    for (let i = 0; i < units.length; i++) {
      for (let j = i + 1; j < units.length; j++) {
        const d = Math.hypot(units[i].x - units[j].x, units[i].y - units[j].y);
        expect(d).toBeGreaterThanOrEqual(UNIT_TUNING.RADIUS_PX.infantry);
      }
    }
  });

  it('determinizm: bir xil boshlanish — bir xil natija', () => {
    const play = () => {
      const world = makeWorld((water) => { for (let y = 5; y <= 25; y++) water(20, y); });
      const units = [];
      for (let i = 0; i < 20; i++) units.push(createUnit(world, 'usa', 'infantry', px(10 + (i % 5)), px(10 + Math.floor(i / 5))));
      order(units, 'move', px(30), px(15));
      run(world, 150);
      return units.map((u) => [u.x, u.y]);
    };
    expect(play()).toEqual(play());
  });
});

describe('SpatialHash', () => {
  it("query yaqin kataklardagi birliklarni qaytaradi, uzoqdagilarni emas", () => {
    const h = new SpatialHash();
    const near = { x: 100, y: 100 };
    const far = { x: 2000, y: 2000 };
    h.rebuild([near, far]);
    expect(h.query(110, 110, 20)).toContain(near);
    expect(h.query(110, 110, 20)).not.toContain(far);
  });
});
