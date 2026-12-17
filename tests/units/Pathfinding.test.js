// Pathfinding.js testlari: A*, yo'l navbati, guruh joylashuvi (Sardor, 2-qadam).
import { describe, it, expect } from 'vitest';
import { findPath, requestPath, processPathQueue, formationSlots } from '../../src/sim/units/Pathfinding.js';
import { Grid } from '../../src/sim/core/Grid.js';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { TERRAIN, UNIT_TUNING, MAP_TILES, BASE_SIZE } from '../../src/sim/core/constants.js';

/** Plitkani suv qilish (o'tib bo'lmaydi). */
function block(grid, tx, ty) {
  grid.terrain[grid.index(tx, ty)] = TERRAIN.WATER;
}

/** Yo'l to'g'rimi: har qadam qo'shni plitka, hammasi o'tiladigan, burchak kesilmagan. */
function expectValidPath(grid, from, path) {
  let prev = from;
  for (const p of path) {
    const dx = p.tx - prev.tx;
    const dy = p.ty - prev.ty;
    expect(Math.max(Math.abs(dx), Math.abs(dy))).toBe(1);
    expect(grid.passable(p.tx, p.ty)).toBe(true);
    if (dx !== 0 && dy !== 0) {
      expect(grid.passable(prev.tx + dx, prev.ty)).toBe(true);
      expect(grid.passable(prev.tx, prev.ty + dy)).toBe(true);
    }
    prev = p;
  }
}

describe('findPath: asosiy holatlar', () => {
  it("from va to bir xil plitka — [] (allaqachon yetgan)", () => {
    expect(findPath(new Grid(), { tx: 5, ty: 5 }, { tx: 5, ty: 5 })).toEqual([]);
  });

  it("ochiq joyda: from kirmaydi, to kiradi, qadamlar soni = eng qisqa (diagonal bilan)", () => {
    const g = new Grid();
    const path = findPath(g, { tx: 2, ty: 2 }, { tx: 7, ty: 4 });
    expect(path.at(-1)).toEqual({ tx: 7, ty: 4 });
    expect(path[0]).not.toEqual({ tx: 2, ty: 2 });
    expect(path).toHaveLength(5); // max(5, 2) — 8 yo'nalishda
    expectValidPath(g, { tx: 2, ty: 2 }, path);
  });

  it("devorni aylanib o'tadi", () => {
    const g = new Grid();
    // x = 10 da ty 0..15 devor; o'tish faqat pastdan (ty = 16)
    for (let y = 0; y <= 15; y++) block(g, 10, y);
    const from = { tx: 5, ty: 5 };
    const path = findPath(g, from, { tx: 15, ty: 5 });
    expect(path).not.toBeNull();
    expect(path.at(-1)).toEqual({ tx: 15, ty: 5 });
    expect(path.some((p) => p.tx === 10 && p.ty === 16)).toBe(true);
    expectValidPath(g, from, path);
  });

  it('burchakni kesib o\'tmaydi', () => {
    const g = new Grid();
    // (6,5) va (5,6) yopiq: (5,5) → (6,6) diagonal qadam taqiqlanadi
    block(g, 6, 5);
    block(g, 5, 6);
    const from = { tx: 5, ty: 5 };
    const path = findPath(g, from, { tx: 6, ty: 6 });
    // (5,5) ikki tomondan yopilgan burchakda — boshqa yo'l bilan aylanib boradi, to'g'ridan-to'g'ri emas
    expect(path).not.toBeNull();
    expect(path.length).toBeGreaterThan(1);
    expectValidPath(g, from, path);
  });

  it("bitta yon yopiq bo'lsa ham diagonal taqiqlanadi", () => {
    const g = new Grid();
    block(g, 6, 5);
    const from = { tx: 5, ty: 5 };
    const path = findPath(g, from, { tx: 6, ty: 6 });
    expect(path).toEqual([{ tx: 5, ty: 6 }, { tx: 6, ty: 6 }]);
  });

  it("yo'l yo'q bo'lsa — null", () => {
    const g = new Grid();
    // (20,20) atrofi butunlay suv bilan o'ralgan
    for (let y = 18; y <= 22; y++) for (let x = 18; x <= 22; x++) {
      if (Math.max(Math.abs(x - 20), Math.abs(y - 20)) === 2) block(g, x, y);
    }
    expect(findPath(g, { tx: 5, ty: 5 }, { tx: 20, ty: 20 })).toBeNull();
    expect(findPath(g, { tx: 20, ty: 20 }, { tx: 5, ty: 5 })).toBeNull();
  });

  it("from xaritadan tashqarida — null", () => {
    expect(findPath(new Grid(), { tx: -1, ty: 0 }, { tx: 3, ty: 3 })).toBeNull();
  });
});

describe("findPath: nishon o'tib bo'lmaydigan joyda", () => {
  it('bino ichiga — eng yaqin o\'tiladigan plitkagacha', () => {
    const g = new Grid();
    g.occupy(20, 20, 4, 4, 7); // bino 20..23
    const from = { tx: 10, ty: 21 };
    const path = findPath(g, from, { tx: 21, ty: 21 });
    const end = path.at(-1);
    expect(end).toEqual(g.nearestPassable(21, 21));
    expect(g.passable(end.tx, end.ty)).toBe(true);
    expectValidPath(g, from, path);
  });

  it("nishon xaritadan tashqarida — chetdagi eng yaqin plitkagacha", () => {
    const g = new Grid();
    const path = findPath(g, { tx: g.width - 30, ty: 10 }, { tx: g.width + 60, ty: 10 });
    expect(path.at(-1)).toEqual({ tx: g.width - 1, ty: 10 });
  });

  it("bino ostida qolgan birlik (from yopiq) ham chiqib keta oladi", () => {
    const g = new Grid();
    g.occupy(10, 10, 3, 3, 9);
    const path = findPath(g, { tx: 11, ty: 11 }, { tx: 20, ty: 11 });
    expect(path).not.toBeNull();
    expect(path.at(-1)).toEqual({ tx: 20, ty: 11 });
  });
});

describe('findPath: determinizm va haqiqiy xarita', () => {
  it('bir xil kirishga har doim bir xil yo\'l', () => {
    const g = new Grid();
    for (let y = 3; y <= 30; y++) block(g, 15, y);
    const a = findPath(g, { tx: 5, ty: 10 }, { tx: 25, ty: 12 });
    const b = findPath(g, { tx: 5, ty: 10 }, { tx: 25, ty: 12 });
    expect(b).toEqual(a);
  });

  it('MapGen xaritasida baza burchagidan markazga yo\'l topiladi', () => {
    const sim = new Simulation({ seed: 7 });
    const grid = sim.world.grid;
    // Xarita o'lchami va zona joyi o'zgarishi mumkin (xarita.js) — qotirmaymiz
    const o = grid.baseOrigin('usa');
    const from = grid.nearestPassable(o.tx + BASE_SIZE, o.ty + BASE_SIZE); // zonaning markazga qaragan burchagi
    const center = MAP_TILES / 2;
    const path = findPath(grid, from, { tx: center, ty: center }); // markazda ko'l — eng yaqin qirg'oqqa
    expect(path).not.toBeNull();
    expectValidPath(grid, from, path);
  });
});

describe("Yo'l navbati", () => {
  // Markazda ko'l bor — joylarni o'tiladigan plitkalardan olamiz
  function setup(n) {
    const sim = new Simulation({ seed: 1 });
    const g = sim.world.grid;
    const start = g.tileToWorld(...Object.values(g.nearestPassable(30, 30)));
    const units = [];
    for (let i = 0; i < n; i++) units.push(createUnit(sim.world, 'usa', 'infantry', start.x, start.y));
    return { world: sim.world, units, goal: g.nearestPassable(60, 30), goal2: g.nearestPassable(62, 34) };
  }

  it(`bir tikda ko'pi bilan ${UNIT_TUNING.PATHS_PER_TICK} ta yo'l, qolgani keyingi tikka`, () => {
    const extra = 5;
    const { world, units, goal } = setup(UNIT_TUNING.PATHS_PER_TICK + extra);
    for (const u of units) requestPath(world, u, goal);

    expect(processPathQueue(world)).toBe(UNIT_TUNING.PATHS_PER_TICK);
    expect(units.filter((u) => u.pathPending)).toHaveLength(extra);
    expect(units[0].path.at(-1)).toEqual(goal);
    expect(units[0].pathIndex).toBe(0);

    expect(processPathQueue(world)).toBe(extra);
    expect(units.every((u) => !u.pathPending && u.path.length > 0)).toBe(true);
    expect(processPathQueue(world)).toBe(0);
  });

  it('navbatdagi birlik takrorlanmaydi — oxirgi nishon yutadi', () => {
    const { world, units, goal, goal2 } = setup(1);
    requestPath(world, units[0], goal);
    requestPath(world, units[0], goal2);
    expect(world.units.pathQueue).toHaveLength(1);
    processPathQueue(world);
    expect(units[0].path.at(-1)).toEqual(goal2);
  });

  it("o'lgan birlik tashlab ketiladi va limitga kirmaydi", () => {
    const { world, units, goal } = setup(UNIT_TUNING.PATHS_PER_TICK + 1);
    for (const u of units) requestPath(world, u, goal);
    units[0].hp = 0;
    expect(processPathQueue(world)).toBe(UNIT_TUNING.PATHS_PER_TICK);
    expect(world.units.pathQueue).toHaveLength(0);
  });

  it("yo'l topilmasa: path = [], noPath = true", () => {
    const { world, units } = setup(1);
    const g = world.grid;
    const { tx, ty } = g.worldToTile(units[0].x, units[0].y);
    // birlik atrofini to'liq yopamiz
    for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) {
      if (x !== tx || y !== ty) block(g, x, y);
    }
    requestPath(world, units[0], { tx: 5, ty: 5 });
    processPathQueue(world);
    expect(units[0].path).toEqual([]);
    expect(units[0].noPath).toBe(true);
  });
});

describe('formationSlots: guruh nishon atrofida joylashadi', () => {
  it('turli, o\'tiladigan, markazga yaqin plitkalar', () => {
    const g = new Grid();
    const slots = formationSlots(g, { tx: 30, ty: 30 }, 9);
    expect(slots).toHaveLength(9);
    expect(slots[0]).toEqual({ tx: 30, ty: 30 });
    expect(new Set(slots.map((s) => `${s.tx},${s.ty}`)).size).toBe(9);
    // 9 ta = markaz + 1-halqa (3×3)
    for (const s of slots) expect(Math.max(Math.abs(s.tx - 30), Math.abs(s.ty - 30))).toBeLessThanOrEqual(1);
  });

  it("to'siqlarni o'tkazib yuboradi va yopiq markazda eng yaqin plitkadan boshlaydi", () => {
    const g = new Grid();
    g.occupy(29, 29, 3, 3, 5);
    const slots = formationSlots(g, { tx: 30, ty: 30 }, 6);
    expect(slots).toHaveLength(6);
    for (const s of slots) expect(g.passable(s.tx, s.ty)).toBe(true);
    expect(slots[0]).toEqual(g.nearestPassable(30, 30));
  });

  it('deterministik va count ≤ 0 da bo\'sh', () => {
    const g = new Grid();
    expect(formationSlots(g, { tx: 10, ty: 10 }, 12)).toEqual(formationSlots(g, { tx: 10, ty: 10 }, 12));
    expect(formationSlots(g, { tx: 10, ty: 10 }, 0)).toEqual([]);
  });
});
