// Q2 — Generals iqtisodi: quruvchi, radiussiz qurish, zinapoya, energiya, sotish, ta'mir, ta'minot va yig'uvchi
// (qonun 01, 03; 07-bosqichlar Q2; kontrakt §6, §8.2).
import { describe, it, expect } from 'vitest';
import { COMMANDS, REJECT } from '../../src/sim/core/Commands.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import {
  createBuilding, placeBuilding, queueUnit, cancelUnit, sellBuilding, powerRate, unlockProblem,
} from '../../src/sim/economy/Building.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { supplyGridId } from '../../src/sim/core/World.js';
import {
  BUILDING_STATS, UNIT_STATS, TILE_SIZE, FOG, SUPPLY, SELL_SECONDS, SELL_REFUND_RATIO, REPAIR_RATE, POWER,
  COUNTRY_IDS, MAP_TILES,
} from '../../src/sim/core/constants.js';
import { makeSim, hqOf, freeSpotNear, collect, run } from './helpers.js';

const builderOf = (w, owner) => w.unitsOf(owner).find((u) => u.type === 'builder');

/** Quruvchini bino yoniga qo'yadi (yo'l vaqtisiz). */
function parkNear(u, b) {
  u.x = b.x;
  u.y = (b.ty + b.h + 0.5) * TILE_SIZE;
  u.order = null;
  u.path = null;
}

/** Qurib bo'lingan bino (talab tekshirilmaydi). */
function ready(w, owner, type) {
  const { tx, ty } = freeSpotNear(w, owner, type);
  return createBuilding(w, owner, type, tx, ty, true);
}

describe('Quruvchi va boshlanish (qonun 01, 1–2-band)', () => {
  it('har davlat shtab va 1 quruvchi bilan boshlaydi; quruvchi qurolsiz, shtabda chiqadi', () => {
    const sim = makeSim();
    for (const id of COUNTRY_IDS) {
      const units = sim.world.unitsOf(id);
      expect(units.map((u) => u.type)).toEqual(['builder']);
      expect(units[0].damage).toBe(0);
    }
    expect(BUILDING_STATS.hq.produces).toContain('builder');
    expect(UNIT_STATS.builder).toMatchObject({ cost: 250, hp: 250, speed: 1.4, buildTime: 10 });
  });

  it("quruvchi yo'q bo'lsa — noBuilder; builderId boshqa birlik bo'lsa ham noBuilder", () => {
    const sim = makeSim();
    const w = sim.world;
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    const inf = createUnit(w, 'usa', 'infantry', 100, 100);
    expect(placeBuilding(w, 'usa', 'barracks', tx, ty, inf.id).reason).toBe(REJECT.NO_BUILDER);
    w.removeEntity(builderOf(w, 'usa').id);
    expect(placeBuilding(w, 'usa', 'barracks', tx, ty).reason).toBe(REJECT.NO_BUILDER);
  });

  it('BUILD quruvchiga vazifa beradi va uni joyga yuboradi; qurilish faqat u yonida bo\'lganda o\'sadi', () => {
    const sim = makeSim();
    const w = sim.world;
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    const b = placeBuilding(w, 'usa', 'barracks', tx, ty).building;
    const u = builderOf(w, 'usa');
    expect(u.task).toMatchObject({ type: 'build', buildingId: b.id });
    expect(u.order.type).toBe('move');
    // Quruvchini uzoqqa olib ketamiz — o'sish to'xtaydi
    sim.issueCommand('usa', { type: COMMANDS.MOVE, unitIds: [u.id], x: 200, y: 200 });
    run(sim, 20);
    expect(u.task).toBe(null);
    const p0 = b.buildProgress;
    run(sim, 20);
    expect(b.buildProgress).toBe(p0);
    // REPAIR bilan istalgan quruvchi davom ettiradi (qonun 01, 5-band)
    sim.issueCommand('usa', { type: COMMANDS.REPAIR, buildingId: b.id });
    sim.step();
    expect(u.task).toMatchObject({ type: 'build', buildingId: b.id });
    parkNear(u, b);
    run(sim, 10);
    expect(b.buildProgress).toBeGreaterThan(p0);
  });

  it("chala bino: quruvchi ketib qolsa, REPAIR (builderId bilan) — u o'zi yurib boradi va qurib bitiradi", () => {
    const sim = makeSim();
    const w = sim.world;
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    const b = placeBuilding(w, 'usa', 'barracks', tx, ty).building;
    const u = builderOf(w, 'usa');
    run(sim, 80);
    sim.issueCommand('usa', { type: COMMANDS.MOVE, unitIds: [u.id], x: u.x + 10 * TILE_SIZE, y: u.y + 10 * TILE_SIZE });
    run(sim, 100);
    const p0 = b.buildProgress;
    expect(b.completed).toBe(false);
    // O'yinchi quruvchi bilan chala binoga o'ng tugma bosdi (Selection.repairClick)
    sim.issueCommand('usa', { type: COMMANDS.REPAIR, buildingId: b.id, builderId: u.id });
    run(sim, 300);
    expect(b.buildProgress).toBeGreaterThan(p0);
    run(sim, 1500);
    expect(b.completed).toBe(true);
  });

  it("quruvchi yetib bora olmasa — noPath (devor bilan o'ralgan)", () => {
    const sim = makeSim();
    const w = sim.world;
    const u = builderOf(w, 'usa');
    const t = w.grid.worldToTile(u.x, u.y);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) if (dx || dy) createBuilding(w, 'usa', 'wall', t.tx + dx, t.ty + dy, true);
    }
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    expect(placeBuilding(w, 'usa', 'barracks', tx, ty).reason).toBe(REJECT.NO_PATH);
  });
});

describe('Qurish joyi (qonun 01, 3-band)', () => {
  it("radius yo'q: shtabdan uzoq, lekin ochilgan joyga qurish mumkin", () => {
    const sim = makeSim();
    const w = sim.world;
    const hq = hqOf(w, 'usa');
    // Shtabdan 25+ plitka uzoqdagi bo'sh joy
    let spot = null;
    for (let d = 25; d < 50 && !spot; d++) {
      if (w.grid.isAreaFree(hq.tx + d, hq.ty + d, 3, 3)) spot = { tx: hq.tx + d, ty: hq.ty + d };
    }
    const r = placeBuilding(w, 'usa', 'barracks', spot.tx, spot.ty);
    expect(r.ok).toBe(true);
  });

  it("hali ko'rilmagan joy — notExplored", () => {
    const sim = makeSim();
    const w = sim.world;
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    w.vision.usa[ty * MAP_TILES + tx] = FOG.HIDDEN;
    expect(placeBuilding(w, 'usa', 'barracks', tx, ty).reason).toBe(REJECT.NOT_EXPLORED);
  });

  it('ta\'minot markazi omborga juda yaqin — nearSupply', () => {
    const sim = makeSim();
    const w = sim.world;
    ready(w, 'usa', 'powerPlant');
    const s = w.supplies.find((x) => x.home === 'usa');
    // Ombor o'ng yonida (1 plitka bo'shliq) — 3 dan yaqin
    expect(placeBuilding(w, 'usa', 'supplyCenter', s.tx + s.w + 1, s.ty).reason).toBe(REJECT.NEAR_SUPPLY);
  });
});

describe('Zinapoya va chegara (qonun 03, 1-, 9-band)', () => {
  it("talab qurilmagan bo'lsa — notUnlocked; qurilgach ochiladi", () => {
    const sim = makeSim();
    const w = sim.world;
    w.countries.usa.money = 5000;
    const t = freeSpotNear(w, 'usa', 'tower');
    expect(placeBuilding(w, 'usa', 'tower', t.tx, t.ty).reason).toBe(REJECT.NOT_UNLOCKED);
    const f = freeSpotNear(w, 'usa', 'factory');
    expect(placeBuilding(w, 'usa', 'factory', f.tx, f.ty).reason).toBe(REJECT.NOT_UNLOCKED);
    // Qurilayotgan (chala) stansiya hali ochmaydi
    const pp = freeSpotNear(w, 'usa', 'powerPlant');
    const plant = placeBuilding(w, 'usa', 'powerPlant', pp.tx, pp.ty).building;
    expect(unlockProblem(w.entities.values(), 'usa', 'tower')).toBe(REJECT.NOT_UNLOCKED);
    plant.completed = true;
    expect(unlockProblem(w.entities.values(), 'usa', 'tower')).toBe(null);
  });

  it('shtab — bitta (limit)', () => {
    const sim = makeSim();
    expect(unlockProblem(sim.world.entities.values(), 'usa', 'hq')).toBe(REJECT.LIMIT_REACHED);
  });
});

describe('Energiya (qonun 01, 13-band)', () => {
  it("faqat qurilgan binolar hisoblanadi; o'zgarsa powerChanged", () => {
    const sim = makeSim();
    const w = sim.world;
    const changed = collect(sim, EVENTS.POWER_CHANGED);
    ready(w, 'usa', 'powerPlant');
    ready(w, 'usa', 'supplyCenter');
    sim.step();
    expect(w.countries.usa.power).toEqual({ produced: 5, used: 1 });
    expect(changed.find((e) => e.countryId === 'usa')).toMatchObject({ produced: 5, used: 1 });
    expect(powerRate(w.countries.usa)).toBe(1);
  });

  it('kamomadda tezlik = produced/used, 0,5..0,8; stansiyasiz — 0,5', () => {
    expect(powerRate({ power: { produced: 0, used: 3 } })).toBe(POWER.MIN_RATE);
    expect(powerRate({ power: { produced: 5, used: 6 } })).toBe(POWER.MAX_RATE);
    expect(powerRate({ power: { produced: 5, used: 7 } })).toBeCloseTo(5 / 7, 9);
    expect(powerRate({ power: { produced: 5, used: 5 } })).toBe(1);
  });

  it("kamomadda ishlab chiqarish sekinlashadi va minora otmaydi", () => {
    const sim = makeSim();
    const w = sim.world;
    const tower = ready(w, 'usa', 'tower'); // −3, stansiya yo'q → kamomad
    const f = ready(w, 'usa', 'barracks');
    w.countries.usa.money = 1000;
    queueUnit(w, 'usa', f.id, 'infantry');
    const enemy = createUnit(w, 'russia', 'infantry', tower.x + TILE_SIZE * 2, tower.y);
    const need = UNIT_STATS.infantry.buildTime * 10;
    run(sim, need + 1);
    expect(f.queue).toEqual(['infantry']); // 0,5 tezlikda hali tayyor emas
    expect(f.produceProgress).toBeCloseTo((need + 1) * POWER.MIN_RATE, 6);
    expect(enemy.hp).toBe(enemy.maxHp);
  });
});

describe('Sotish va bekor qilish (qonun 01, 6-, 14-, 15-band)', () => {
  it('qurilayotgan bino sotilsa darhol 100%', () => {
    const sim = makeSim();
    const w = sim.world;
    const sold = collect(sim, EVENTS.BUILDING_SOLD);
    const m0 = w.countries.usa.money;
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    const b = placeBuilding(w, 'usa', 'barracks', tx, ty).building;
    expect(sellBuilding(w, 'usa', b.id)).toEqual({ ok: true });
    expect(w.countries.usa.money).toBe(m0);
    expect(w.entities.has(b.id)).toBe(false);
    expect(sold[0]).toMatchObject({ buildingId: b.id, refund: BUILDING_STATS.barracks.cost });
  });

  it('qurilgan bino: navbat darhol 100% qaytadi, 6 s dan keyin 50%; shtab sotilmaydi; ikki marta — alreadySelling', () => {
    const sim = makeSim();
    const w = sim.world;
    const b = ready(w, 'usa', 'barracks');
    w.countries.usa.money = 1000;
    queueUnit(w, 'usa', b.id, 'infantry');
    sim.issueCommand('usa', { type: COMMANDS.SELL, buildingId: b.id });
    sim.step();
    expect(w.countries.usa.money).toBe(1000);
    expect(b.queue).toEqual([]);
    expect(sellBuilding(w, 'usa', b.id).reason).toBe(REJECT.ALREADY_SELLING);
    expect(queueUnit(w, 'usa', b.id, 'infantry').reason).toBe(REJECT.BAD_BUILDING);
    run(sim, SELL_SECONDS * 10);
    expect(w.entities.has(b.id)).toBe(false);
    expect(w.countries.usa.money).toBe(1000 + BUILDING_STATS.barracks.cost * SELL_REFUND_RATIO);
    expect(sellBuilding(w, 'usa', hqOf(w, 'usa').id).reason).toBe(REJECT.BAD_BUILDING);
  });

  it("CANCEL index: navbatning istalgan o'rnidan; navbat 9", () => {
    const sim = makeSim();
    const w = sim.world;
    const b = ready(w, 'usa', 'factory');
    w.countries.usa.money = 10000;
    queueUnit(w, 'usa', b.id, 'tank');
    ready(w, 'usa', 'techCenter');
    expect(queueUnit(w, 'usa', b.id, 'artillery').ok).toBe(true);
    queueUnit(w, 'usa', b.id, 'tank');
    expect(cancelUnit(w, 'usa', b.id, 1)).toEqual({ ok: true });
    expect(b.queue).toEqual(['tank', 'tank']);
    expect(cancelUnit(w, 'usa', b.id, 5).reason).toBe(REJECT.QUEUE_EMPTY);
    for (let i = 0; i < 7; i++) expect(queueUnit(w, 'usa', b.id, 'tank').ok).toBe(true);
    expect(queueUnit(w, 'usa', b.id, 'tank').reason).toBe(REJECT.QUEUE_FULL); // 9 ta
  });
});

describe("Ta'mir (qonun 01, 16-band)", () => {
  it("quruvchi soniyasiga 2% bepul ta'mirlaydi; butun bino — nothingToRepair", () => {
    const sim = makeSim();
    const w = sim.world;
    const b = ready(w, 'usa', 'barracks');
    expect(sim.world.countries.usa.money).toBeGreaterThan(0);
    const m0 = w.countries.usa.money;
    sim.issueCommand('usa', { type: COMMANDS.REPAIR, buildingId: b.id });
    const rejected = collect(sim, EVENTS.COMMAND_REJECTED);
    sim.step();
    expect(rejected[0].reason).toBe(REJECT.NOTHING_TO_REPAIR);
    b.hp = b.maxHp / 2;
    sim.issueCommand('usa', { type: COMMANDS.REPAIR, buildingId: b.id });
    sim.step();
    parkNear(builderOf(w, 'usa'), b);
    run(sim, 10);
    expect(b.hp).toBeCloseTo(b.maxHp / 2 + b.maxHp * REPAIR_RATE, 6);
    expect(w.countries.usa.money).toBe(m0);
  });
});

describe("Ta'minot va yig'uvchi (qonun 01, 7–9-band; 05, 3-band)", () => {
  it('har davlatda 3 ta ombor, simmetrik; omborlar plitkani band qiladi', () => {
    const sim = makeSim();
    const w = sim.world;
    for (const id of COUNTRY_IDS) {
      const own = w.supplies.filter((s, i) => Math.floor(i / 3) === COUNTRY_IDS.indexOf(id));
      expect(own.map((s) => s.kind).sort()).toEqual(['big', 'big', 'small']);
      expect(own.filter((s) => s.home === id)).toHaveLength(1);
    }
    const s = w.supplies[0];
    expect(s.boxes).toBe(SUPPLY.BOXES[s.kind]);
    expect(w.grid.passable(s.tx, s.ty)).toBe(false);
    expect(w.grid.occupantAt(s.tx, s.ty)).toBe(supplyGridId(s));
  });

  it("markaz qurilganda bepul yig'uvchi; u ombordan pul tashiydi (4 quti = 80)", () => {
    const sim = makeSim();
    const w = sim.world;
    ready(w, 'usa', 'powerPlant');
    const home = w.supplies.find((x) => x.home === 'usa');
    // Markazni ombor yonida (GAP masofada) quramiz va quruvchini yoniga qo'yamiz
    let center = null;
    for (let d = 3; d < 10 && !center; d++) {
      for (const [dx, dy] of [[home.w + d, 0], [0, -d - 3], [-d - 3, 0], [0, home.h + d]]) {
        const r = placeBuilding(w, 'usa', 'supplyCenter', home.tx + dx, home.ty + dy);
        if (r.ok) {
          center = r.building;
          break;
        }
      }
    }
    expect(center).not.toBe(null);
    parkNear(builderOf(w, 'usa'), center);
    const created = collect(sim, EVENTS.UNIT_CREATED);
    run(sim, (BUILDING_STATS.supplyCenter.cost / 20) * 10 + 1);
    expect(center.completed).toBe(true);
    expect(created.map((e) => e.type)).toContain('collector');
    for (const wl of w.wells) if (wl.owner === 'usa') wl.owner = null; // quduq to'lovi hisobni buzmasin
    const m0 = w.countries.usa.money;
    const boxes0 = home.boxes;
    run(sim, 600); // 1 daqiqa
    const gained = w.countries.usa.money - m0;
    expect(gained).toBeGreaterThan(0);
    expect(gained % (SUPPLY.COLLECTOR_BOXES * SUPPLY.BOX_VALUE)).toBe(0);
    expect(boxes0 - home.boxes).toBeGreaterThanOrEqual(gained / SUPPLY.BOX_VALUE);
  });

  it("kichik uyum tugasa yo'qoladi va plitkasi bo'shaydi; katta ombor qoladi", () => {
    const sim = makeSim();
    const w = sim.world;
    const pile = w.supplies.find((s) => s.kind === 'small');
    pile.boxes = 1;
    const c = createUnit(w, 'usa', 'collector', (pile.tx - 0.5) * TILE_SIZE, (pile.ty + 0.5) * TILE_SIZE);
    run(sim, 20);
    expect(c.carry).toBe(1);
    expect(w.supplies.includes(pile)).toBe(false);
    expect(w.grid.occupantAt(pile.tx, pile.ty)).toBe(0);
  });

  it('bir omborda bir vaqtda bitta yig\'uvchi yuklaydi', () => {
    const sim = makeSim();
    const w = sim.world;
    const s = w.supplies.find((x) => x.home === 'usa');
    const a = createUnit(w, 'usa', 'collector', (s.tx - 0.5) * TILE_SIZE, (s.ty + 0.5) * TILE_SIZE);
    const b = createUnit(w, 'usa', 'collector', (s.tx - 0.5) * TILE_SIZE, (s.ty + 1.5) * TILE_SIZE);
    run(sim, 3);
    const loading = [a, b].filter((u) => u.task?.state === 'loading');
    expect(loading).toHaveLength(1);
    expect(s.loaderId).toBe(loading[0].id);
  });
});
