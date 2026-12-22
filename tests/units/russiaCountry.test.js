// Rossiya davlati (2-vazifa): config, base va special qoidalarga mosligi (egasi: Sardor).
// Salohiddinning validateCountry hali stub, shuning uchun asosiy qoidalarni shu yerda tekshiramiz.
import { describe, it, expect } from 'vitest';
import config from '../../src/countries/russia/config.js';
import base from '../../src/countries/russia/base.js';
import { drawSpecial } from '../../src/countries/russia/special.js';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { COMMANDS } from '../../src/sim/core/Commands.js';
import {
  BALANCE, ABILITY_TEMPLATES, EMBLEMS, BUILDING_STATS, UNIT_STATS, TILE_SIZE, TICKS_PER_SECOND, BASE_SIZE, BASE_RULES,
} from '../../src/sim/core/constants.js';
import { getUnitStats } from '../../src/sim/units/unitTypes.js';

// Zona o'lchami xarita rejasidan (o'qituvchining xarita.js) — qotirmaymiz
const BASE_TILES = BASE_SIZE;

/** Ballar: foydali +5% (yoki cost −5%) = +1, zararli = −1. */
function points(mods) {
  let sum = 0;
  for (const unit of Object.values(mods)) {
    for (const [stat, p] of Object.entries(unit)) sum += (stat === 'cost' ? -p : p) / BALANCE.MOD_STEP;
  }
  return sum;
}

/** CONTRACTS §8.3 dagi tavsiya etilgan kuch formulasi (tank = 1). */
function powerRatio(s) {
  const t = UNIT_STATS.tank;
  const vs = ((s.vsInfantry ?? 1) + (s.vsVehicle ?? 1) + (s.vsBuilding ?? 1)) / 3;
  return Math.sqrt((s.hp / t.hp) * (s.damage / t.damage)) * (0.5 + 0.25 * (s.speed / t.speed) + 0.25 * (s.range / t.range)) * vs;
}

/** Bazaning band plitkalari (mahalliy). */
function occupied() {
  const cells = new Map();
  const put = (x, y, what) => {
    const k = `${x},${y}`;
    expect(cells.has(k), `${what} (${x},${y}) boshqa narsa ustida`).toBe(false);
    cells.set(k, what);
  };
  for (const b of base.buildings) {
    const { w, h } = BUILDING_STATS[b.type];
    for (let y = b.ty; y < b.ty + h; y++) for (let x = b.tx; x < b.tx + w; x++) put(x, y, b.type);
  }
  for (const [x, y] of base.walls) put(x, y, 'wall');
  return cells;
}

/** Shtab yonidan baza chegarasidan tashqariga (markaz tomoni) yo'l bormi; extra — qo'shimcha to'siqlar. */
function canLeave(extra = []) {
  const blocked = new Set(occupied().keys());
  for (const [x, y] of extra) blocked.add(`${x},${y}`);
  const hq = base.buildings.find((b) => b.type === 'hq');
  const start = [hq.tx + BUILDING_STATS.hq.w, hq.ty];
  const seen = new Set([start.join(',')]);
  const queue = [start];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x >= BASE_TILES || y >= BASE_TILES) return true; // bazadan chiqdi (o'ng yoki past — markaz tomoni)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || seen.has(k) || blocked.has(k)) continue;
      seen.add(k);
      queue.push([nx, ny]);
    }
  }
  return false;
}

describe('Rossiya config.js', () => {
  it('nom, ranglar va emblem TZ bo\'yicha', () => {
    expect(config.id).toBe('russia');
    expect(config.name).toBe('Rossiya');
    expect(config.colors).toEqual({ primary: '#ef4444', secondary: '#7f1d1d' });
    expect(EMBLEMS).toContain(config.emblem);
    expect(config.emblem).toBe('shield');
  });

  it('modifierlar: −20..+20, 5 ga karrali, faqat ruxsat etilgan ko\'rsatkichlar, jami 8 ball', () => {
    for (const [unit, stats] of Object.entries(config.modifiers)) {
      expect(BALANCE.MODIFIABLE_UNITS).toContain(unit);
      for (const [stat, p] of Object.entries(stats)) {
        expect(BALANCE.MODIFIABLE_STATS).toContain(stat);
        expect(p).toBeGreaterThanOrEqual(BALANCE.MOD_MIN);
        expect(p).toBeLessThanOrEqual(BALANCE.MOD_MAX);
        expect(Math.abs(p % BALANCE.MOD_STEP)).toBe(0);
      }
    }
    expect(points(config.modifiers)).toBe(BALANCE.POINT_BUDGET);
  });

  it("uslub \"Og'ir zirh\": tank joni va zarari eng yuqori chegarada, piyoda zaifroq", () => {
    expect(config.modifiers.tank.hp).toBe(BALANCE.MOD_MAX);
    expect(config.modifiers.tank.damage).toBe(BALANCE.MOD_MAX);
    expect(config.modifiers.tank.speed).toBeGreaterThan(0);
    expect(config.modifiers.infantry.hp).toBeLessThan(0);
  });

  it('maxsus birlik "RT-13 Yashin" (raketali tank): zavodda, 3 raketa, splash 1, kuchi ≤ tank × 1.6', () => {
    const s = config.special;
    expect(s.archetype).toBe('vehicle');
    expect(s.producedAt).toBe('factory');
    expect(s.projectiles).toBe(3);
    expect(s.splash).toBe(1);
    expect(s.range).toBeGreaterThan(UNIT_STATS.artillery.range); // juda uzoq
    expect(s.speed).toBe(UNIT_STATS.infantry.speed); // piyoda tezligida yuradi
    expect(s.hp).toBeLessThan(UNIT_STATS.tank.hp); // joni kam
    expect(powerRatio(s)).toBeLessThanOrEqual(BALANCE.SPECIAL_POWER_MAX_RATIO);
  });

  it('qobiliyat freeze: radius 4, 50%, 8 s va ruxsat etilgan oraliqda', () => {
    const a = config.ability;
    expect(a).toEqual({ type: 'freeze', radius: 4, slow: 50, duration: 8 });
    for (const key of ['radius', 'slow', 'duration']) {
      const [lo, hi] = ABILITY_TEMPLATES.freeze[key];
      expect(a[key]).toBeGreaterThanOrEqual(lo);
      expect(a[key]).toBeLessThanOrEqual(hi);
    }
  });

  it("AI xarakteri: og'ir zirh — tank birinchi", () => {
    expect(config.aiPersonality).toEqual({
      aggression: 0.7, expandPriority: 0.6, preferredUnits: ['tank', 'special', 'artillery'], attackWhenArmyValue: 1000,
    });
  });
});

describe('Rossiya base.js "Qal\'a"', () => {
  it("shtab 1, kazarma 1, minora 2; boshlang'ich binolar narxi ≤ START_BUILDINGS_BUDGET; hammasi zona ichida; ustma-ust yo'q", () => {
    const count = (t) => base.buildings.filter((b) => b.type === t).length;
    expect(count('hq')).toBe(BASE_RULES.HQ_COUNT);
    expect(count('barracks')).toBe(1);
    expect(count('tower')).toBe(2);
    // Adolat qoidasi (CONTRACTS §9): shtabdan tashqari binolar + devorlar narxi
    const cost = base.buildings.filter((b) => b.type !== 'hq').reduce((sum, b) => sum + BUILDING_STATS[b.type].cost, 0)
      + base.walls.length * BUILDING_STATS.wall.cost;
    expect(cost).toBe(780); // kazarma 150 + 2 minora 240 + 39 devor 390
    expect(cost).toBeLessThanOrEqual(BASE_RULES.START_BUILDINGS_BUDGET);
    for (const k of occupied().keys()) {
      const [x, y] = k.split(',').map(Number);
      expect(x >= 0 && x < BASE_TILES && y >= 0 && y < BASE_TILES, `(${k}) baza tashqarisida`).toBe(true);
    }
  });

  it('markazga 2 ta darvoza: istalgan bittasi yopilsa ham chiqsa bo\'ladi, ikkalasi yopilsa — yo\'q', () => {
    const east = [[18, 8], [18, 9], [18, 10]];
    const south = [[8, 18], [9, 18], [10, 18]];
    expect(canLeave()).toBe(true);
    expect(canLeave(east)).toBe(true);
    expect(canLeave(south)).toBe(true);
    expect(canLeave([...east, ...south])).toBe(false); // boshqa teshik yo'q — qal'a yopiq
  });

  it('darvozalar 3 plitka keng (har birida bo\'sh 3 plitka)', () => {
    const cells = occupied();
    const gates = [[[18, 8], [18, 9], [18, 10]], [[8, 18], [9, 18], [10, 18]]];
    expect(gates.length).toBeGreaterThanOrEqual(BASE_RULES.MIN_GATES);
    for (const gate of gates) {
      expect(gate.length).toBeGreaterThanOrEqual(BASE_RULES.GATE_WIDTH);
      for (const [x, y] of gate) expect(cells.has(`${x},${y}`)).toBe(false);
    }
  });
});

describe('Rossiya special.js', () => {
  it('faqat ruxsat etilgan chizish buyruqlari, ~32×32 ichida', () => {
    const calls = [];
    const pts = [];
    const g = {
      fillStyle: (c, a) => calls.push(['fillStyle', c, a]),
      fillRect: (x, y, w, h) => { calls.push(['fillRect']); pts.push([x, y], [x + w, y + h]); },
      fillCircle: (x, y, r) => { calls.push(['fillCircle']); pts.push([x - r, y - r], [x + r, y + r]); },
      fillTriangle: (...p) => { calls.push(['fillTriangle']); for (let i = 0; i < 6; i += 2) pts.push([p[i], p[i + 1]]); },
    };
    drawSpecial(g, { primary: 0xef4444, secondary: 0x7f1d1d });
    expect(calls.length).toBeGreaterThan(0);
    for (const [x, y] of pts) {
      expect(Math.abs(x)).toBeLessThanOrEqual(16);
      expect(Math.abs(y)).toBeLessThanOrEqual(16);
    }
  });
});

describe('Rossiya o\'yinda', () => {
  it("shtab yonidagi 20 piyoda zonadan (zona eni / tezlik × 1.5) s da chiqadi va zona oldidagi nuqtaga yetadi", () => {
    // O'yin faqat shtab bilan, devorsiz boshlanadi (xarita.js: startWith 'shtab', baseWalls false)
    const sim = new Simulation({ seed: 11 });
    const world = sim.world;
    const hq = [...world.entities.values()].find((e) => e.type === 'hq' && e.owner === 'russia');
    const ids = [];
    for (let i = 0; i < 20; i++) {
      const u = createUnit(world, 'russia', 'infantry', hq.x + ((i % 5) - 2) * 14, hq.y + Math.floor(i / 5) * 14 + 60);
      ids.push(u.id);
    }
    const units = ids.map((id) => world.entities.get(id));
    // Nishon: zonadan markaz tomonga ZONE_STEP plitka (daryolardan oldin), xarita o'lchamini qotirmaymiz
    const ZONE_STEP = 10;
    const ARRIVE_TILES = 6; // 20 birlikli to'da kengligi
    const o = world.grid.baseOrigin('russia');
    const half = world.grid.width / 2;
    const towards = (v) => (v + BASE_TILES / 2 < half ? v + BASE_TILES + ZONE_STEP : v - ZONE_STEP);
    const goal = world.grid.nearestPassable(towards(o.tx), towards(o.ty));
    const { x: gx, y: gy } = world.grid.tileToWorld(goal.tx, goal.ty);
    const startTiles = Math.max(...units.map((u) => Math.hypot(u.x - gx, u.y - gy))) / TILE_SIZE;
    const speed = getUnitStats(world, 'russia', 'infantry').speed; // plitka/soniya
    const EXIT_SECONDS = Math.ceil((BASE_TILES / speed) * 1.5); // zona eni + 50% zaxira (to'da, burilish)
    const ARRIVE_SECONDS = Math.ceil(((startTiles - ARRIVE_TILES) / speed) * 1.5); // aylanib o'tish uchun 50% zaxira
    sim.issueCommand('russia', { type: COMMANDS.MOVE, unitIds: ids, x: gx, y: gy });
    const inBase = (u) => {
      const tx = Math.floor(u.x / TILE_SIZE);
      const ty = Math.floor(u.y / TILE_SIZE);
      return tx >= o.tx && tx < o.tx + BASE_TILES && ty >= o.ty && ty < o.ty + BASE_TILES;
    };
    let t = 0;
    for (; t < EXIT_SECONDS * TICKS_PER_SECOND && units.some(inBase); t++) sim.step();
    expect(units.some(inBase), `${EXIT_SECONDS} s da zonadan chiqmadi`).toBe(false);
    const arrived = () => units.every((u) => Math.hypot(u.x - gx, u.y - gy) < ARRIVE_TILES * TILE_SIZE);
    for (; t < ARRIVE_SECONDS * TICKS_PER_SECOND && !arrived(); t++) sim.step();
    expect(arrived(), `${ARRIVE_SECONDS} s da nishonga yetmadi`).toBe(true);
  });

  it('maxsus birlik 3 ta raketa otadi', () => {
    const sim = new Simulation({ seed: 12 });
    const world = sim.world;
    const mid = world.grid.width * TILE_SIZE / 2;
    const r = createUnit(world, 'russia', 'special', mid, mid);
    const target = createUnit(world, 'usa', 'tank', mid + 8 * TILE_SIZE, mid);
    expect(target).toBeTruthy();
    let fired = 0;
    for (let i = 0; i < 30 && fired === 0; i++) {
      sim.step();
      fired = world.projectiles.filter((p) => p.ownerId === r.id || p.sourceId === r.id).length;
    }
    expect(fired).toBe(3);
  });
});
