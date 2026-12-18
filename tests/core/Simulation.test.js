import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { COMMANDS, REJECT } from '../../src/sim/core/Commands.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import {
  COUNTRY_IDS, MAX_GAME_TICKS, START_MONEY, WELL_SCORE, BASE_SIZE, MAP_TILES, TILE_SIZE, ZONE_OFFSET, WELL_COUNT, START_WITH, UNLIMITED_MONEY,
} from '../../src/sim/core/constants.js';
import { updateVision } from '../../src/sim/core/Vision.js';

// Uzoq simulyatsiya (tuman bilan 15000 tik) sekin kompyuterda 5 s ga sig'maydi
const LONG_SIM_TIMEOUT_MS = 30000;

/** Hodisalarni yig'ib boruvchi yordamchi. */
function collect(sim, name) {
  const list = [];
  sim.events.on(name, (e) => list.push(e));
  return list;
}

/** Uy quduqlari boshidan egasiniki: ularning ochkosi (xarita rejasiga bog'liq, 0 bo'lishi ham mumkin). */
const homeScore = (sim, id) => sim.world.wells.filter((w) => w.home === id).length * WELL_SCORE;
/** Uy qudug'i bo'lmagan quduqlar. */
const openWells = (sim) => sim.world.wells.filter((w) => w.home === null);

const hqOf = (sim, id) => [...sim.world.entities.values()].find((e) => e.type === 'hq' && e.owner === id);

/** Dunyo holatini solishtirish uchun matnga aylantirish. */
function snapshot(sim) {
  const w = sim.world;
  return JSON.stringify({
    tick: w.tick,
    rng: w.rng.state,
    entities: [...w.entities.values()],
    countries: Object.values(w.countries).map(({ controller: _c, config: _cfg, ...rest }) => rest),
    wells: w.wells,
  });
}

/** Test boshqaruvchisi: urug'li tasodif bilan birlik yaratib, buyruq beradi. */
class ChaosController {
  constructor(sim, id) {
    this.sim = sim;
    this.id = id;
  }

  onTick(view) {
    const world = this.sim.world;
    const mine = view.entities.filter((e) => e.kind === 'unit' && e.owner === this.id);
    if (view.tick % 50 === 0 && mine.length < 10) {
      const hq = view.entities.find((e) => e.type === 'hq' && e.owner === this.id);
      createUnit(world, this.id, world.rng.pick(['infantry', 'tank', 'artillery']), hq.x + world.rng.int(-60, 60), hq.y + 80);
    }
    if (mine.length > 0 && view.tick % 7 === 0) {
      const u = world.rng.pick(mine);
      return [{ type: COMMANDS.MOVE, unitIds: [u.id], x: world.rng.int(0, 3000), y: world.rng.int(0, 3000) }];
    }
    return [];
  }
}

describe('Simulation: yaratish va bazalar', () => {
  it('4 davlat, boshlang\'ich pul va shtab bor', () => {
    const sim = new Simulation({ seed: 1 });
    expect(Object.keys(sim.world.countries)).toEqual(COUNTRY_IDS);
    for (const id of COUNTRY_IDS) {
      // Germaniya puli cheksiz (qonun 01, 20-band): UNLIMITED_MONEY.amount bilan boshlaydi
      expect(sim.world.countries[id].money).toBe(sim.world.countries[id].unlimitedMoney ? UNLIMITED_MONEY.amount : START_MONEY);
      expect(sim.world.countries[id].alive).toBe(true);
      expect(hqOf(sim, id)).toBeDefined();
    }
    expect(sim.tick).toBe(0);
    expect(sim.isOver).toBe(false);
    expect(sim.winner).toBeNull();
  });

  it("4 baza xarita ichida, o'z burchagida va bir-biriga tegmaydi", () => {
    const sim = new Simulation({ seed: 7 });
    const grid = sim.world.grid;
    const used = new Map();
    for (const b of sim.world.entities.values()) {
      if (b.kind !== 'building') continue;
      for (let y = b.ty; y < b.ty + b.h; y++) {
        for (let x = b.tx; x < b.tx + b.w; x++) {
          expect(grid.inBounds(x, y)).toBe(true);
          expect(grid.isInBaseArea(b.owner, x, y)).toBe(true);
          expect(used.has(`${x},${y}`)).toBe(false);
          used.set(`${x},${y}`, b.id);
          expect(grid.occupantAt(x, y)).toBe(b.id);
        }
      }
    }
  });

  it("AQSh bazasi: shtab (5,5), devorlar boshlanish rejimiga qarab, bezaklar xarita koordinatasida", () => {
    const sim = new Simulation({ seed: 3 });
    const usa = [...sim.world.entities.values()].filter((e) => e.owner === 'usa');
    // 'shtab' (Generals'dagidek) — faqat shtab; 'baza' — base.js dagi 38 devor bilan
    // Shtab + 1 quruvchi (qonun 01, 1-band)
    if (START_WITH === 'shtab') expect(usa.map((e) => e.type)).toEqual(['hq', 'builder']);
    else expect(usa.filter((e) => e.type === 'wall')).toHaveLength(38);
    expect(hqOf(sim, 'usa')).toMatchObject({ tx: ZONE_OFFSET + 5, ty: ZONE_OFFSET + 5 });
    // O'zbekiston (janubi-sharq) shtabi aks ettirilgan
    expect(hqOf(sim, 'uzbekistan').tx).toBeGreaterThanOrEqual(MAP_TILES - ZONE_OFFSET - BASE_SIZE);
    expect(sim.world.countries.usa.decor.length).toBeGreaterThan(0);
  });

  it('kamroq davlat bilan ham ishlaydi (testlar uchun)', async () => {
    const { COUNTRIES } = await import('../../src/countries/index.js');
    const sim = new Simulation({ seed: 1, countries: { usa: COUNTRIES.usa, russia: COUNTRIES.russia } });
    expect(Object.keys(sim.world.countries)).toEqual(['usa', 'russia']);
  });
});

describe('Simulation: determinizm', () => {
  it("bir xil urug' bilan ikki simulyatsiya 1000 tikdan keyin aynan bir xil", () => {
    const run = (seed) => {
      const sim = new Simulation({ seed });
      for (const id of COUNTRY_IDS) sim.world.countries[id].controller = new ChaosController(sim, id);
      for (let i = 0; i < 1000; i++) sim.step();
      return snapshot(sim);
    };
    const a = run(2026);
    const b = run(2026);
    expect(a).toBe(b);
    expect(run(2027)).not.toBe(a);
  }, LONG_SIM_TIMEOUT_MS);
});

describe('Simulation: buyruqlar', () => {
  it('buyruq darhol emas, keyingi step() da bajariladi', () => {
    const sim = new Simulation({ seed: 1 });
    const hq = hqOf(sim, 'usa');
    const u = createUnit(sim.world, 'usa', 'infantry', hq.x, hq.y + 100);
    sim.issueCommand('usa', { type: COMMANDS.MOVE, unitIds: [u.id], x: 500, y: 600 });
    expect(u.order).toBeNull();
    sim.step();
    expect(u.order).toEqual({ type: 'move', x: 500, y: 600 });
  });

  it('ATTACK va STOP buyruqlari', () => {
    const sim = new Simulation({ seed: 1 });
    const u = createUnit(sim.world, 'usa', 'tank', 300, 900);
    const enemy = hqOf(sim, 'russia');
    // Tuman: dushman shtabi ko'rinishi uchun yoniga razvedkachi qo'yamiz
    createUnit(sim.world, 'usa', 'infantry', enemy.x - 3 * TILE_SIZE, enemy.y + 4 * TILE_SIZE);
    updateVision(sim.world);
    sim.issueCommand('usa', { type: COMMANDS.ATTACK, unitIds: [u.id], targetId: enemy.id });
    sim.step();
    expect(u.order).toEqual({ type: 'attack', targetId: enemy.id });
    expect(u.targetId).toBe(enemy.id);
    sim.issueCommand('usa', { type: COMMANDS.STOP, unitIds: [u.id] });
    sim.step();
    expect(u.order).toBeNull();
    expect(u.targetId).toBeNull();
  });

  it("noto'g'ri buyruqlar rad etiladi va sabab bilan commandRejected chiqadi", () => {
    const sim = new Simulation({ seed: 1 });
    const rejected = collect(sim, EVENTS.COMMAND_REJECTED);
    const myUnit = createUnit(sim.world, 'usa', 'infantry', 300, 900);
    const enemyUnit = createUnit(sim.world, 'russia', 'infantry', 2800, 900);
    const myHq = hqOf(sim, 'usa');

    sim.issueCommand('usa', { type: 'FLY' });
    sim.issueCommand('usa', null);
    sim.issueCommand('usa', { type: COMMANDS.MOVE, unitIds: [enemyUnit.id], x: 10, y: 10 });
    sim.issueCommand('usa', { type: COMMANDS.MOVE, unitIds: [myUnit.id], x: -5, y: 10 });
    sim.issueCommand('usa', { type: COMMANDS.ATTACK, unitIds: [myUnit.id], targetId: myHq.id });
    sim.issueCommand('usa', { type: COMMANDS.ATTACK, unitIds: [myUnit.id], targetId: 99999 });
    sim.issueCommand('usa', { type: COMMANDS.BUILD, buildingType: 'castle', tx: 10, ty: 10 });
    sim.issueCommand('usa', { type: COMMANDS.BUILD, buildingType: 'hq', tx: 10, ty: 10 }); // shtab qurilishi mumkin, joy band
    sim.issueCommand('usa', { type: COMMANDS.BUILD, buildingType: 'tower', tx: MAP_TILES + 10, ty: 10 });
    sim.issueCommand('usa', { type: COMMANDS.PRODUCE, buildingId: hqOf(sim, 'russia').id, unitType: 'tank' });
    sim.issueCommand('usa', { type: COMMANDS.PRODUCE, buildingId: myHq.id, unitType: 'dragon' });
    sim.issueCommand('usa', { type: COMMANDS.ABILITY, x: 99999, y: 0 });
    sim.step();

    expect(rejected.map((r) => r.reason)).toEqual([
      REJECT.UNKNOWN_COMMAND, REJECT.UNKNOWN_COMMAND, REJECT.NO_UNITS, REJECT.OUT_OF_BOUNDS,
      REJECT.BAD_TARGET, REJECT.BAD_TARGET, REJECT.BAD_BUILDING, REJECT.BLOCKED,
      REJECT.OUT_OF_BOUNDS, REJECT.BAD_BUILDING, REJECT.BAD_UNIT_TYPE, REJECT.OUT_OF_BOUNDS,
    ]);
    expect(rejected[0]).toMatchObject({ countryId: 'usa', cmd: { type: 'FLY' }, tick: 0 });
  });

  it("o'yindan chiqqan davlat buyrug'i rad etiladi", () => {
    const sim = new Simulation({ seed: 1 });
    const rejected = collect(sim, EVENTS.COMMAND_REJECTED);
    hqOf(sim, 'britain').hp = 0;
    sim.step();
    sim.issueCommand('britain', { type: COMMANDS.STOP, unitIds: [] });
    sim.step();
    expect(rejected.at(-1).reason).toBe(REJECT.COUNTRY_DEAD);
  });
});

describe("Simulation: o'lim, ochko, g'alaba", () => {
  it("o'lgan birlik o'chadi, unitKilled chiqadi, o'ldirganga ochko yoziladi", () => {
    const sim = new Simulation({ seed: 1 });
    const killed = collect(sim, EVENTS.UNIT_KILLED);
    const victim = createUnit(sim.world, 'russia', 'tank', 1000, 1000);
    const killer = createUnit(sim.world, 'usa', 'tank', 1100, 1000);
    victim.hp = 0;
    victim.lastAttackerId = killer.id;
    victim.lastAttackerOwner = 'usa';
    sim.step();
    expect(sim.world.entities.has(victim.id)).toBe(false);
    expect(killed).toHaveLength(1);
    // Narx — davlat modifierlari bilan (getUnitStats), masalan AQSh tanki +15%
    expect(killed[0]).toMatchObject({ unitId: victim.id, owner: 'russia', type: 'tank', killerId: killer.id, killerOwner: 'usa', value: victim.cost });
    expect(sim.world.countries.usa.killValue).toBe(victim.cost);
    // Ochko = tirik qo'shin (killer tank) + o'ldirilganlar (victim tank)
    expect(sim.world.countries.usa.score).toBe(killer.cost + victim.cost + homeScore(sim, 'usa'));
  });

  it('har egallangan quduq uchun +50 ochko', () => {
    const sim = new Simulation({ seed: 1 });
    const [a, b] = openWells(sim);
    a.owner = 'britain';
    b.owner = 'britain';
    sim.step();
    const home = homeScore(sim, 'britain') / WELL_SCORE;
    expect(sim.world.countries.britain.wells).toBe(2 + home);
    expect(sim.world.countries.britain.score).toBe((2 + home) * WELL_SCORE);
  });

  it("shtab yo'q qilinsa davlat chiqadi: binolari, birliklari yo'qoladi, quduqlari bo'shaydi", () => {
    const sim = new Simulation({ seed: 1 });
    const eliminated = collect(sim, EVENTS.COUNTRY_ELIMINATED);
    const destroyed = collect(sim, EVENTS.BUILDING_DESTROYED);
    createUnit(sim.world, 'russia', 'infantry', 2900, 300);
    sim.world.wells[3].owner = 'russia';
    const hq = hqOf(sim, 'russia');
    hq.hp = 0;
    hq.lastAttackerOwner = 'usa';
    sim.step();
    expect(sim.world.countries.russia.alive).toBe(false);
    expect([...sim.world.entities.values()].some((e) => e.owner === 'russia')).toBe(false);
    expect(sim.world.wells[3].owner).toBeNull();
    expect(eliminated).toEqual([expect.objectContaining({ countryId: 'russia', byCountryId: 'usa' })]);
    expect(destroyed[0]).toMatchObject({ type: 'hq', owner: 'russia', killerOwner: 'usa' });
    // Bazaning plitkalari bo'shadi
    expect(sim.world.grid.occupantAt(hq.tx, hq.ty)).toBe(0);
    expect(sim.isOver).toBe(false);
  });

  it("oxirgi qolgan davlat g'olib, gameOver bir marta chiqadi", () => {
    const sim = new Simulation({ seed: 1 });
    const over = collect(sim, EVENTS.GAME_OVER);
    for (const id of COUNTRY_IDS.filter(id => id !== 'britain')) hqOf(sim, id).hp = 0;
    sim.step();
    expect(sim.isOver).toBe(true);
    expect(sim.winner).toBe('britain');
    expect(over).toHaveLength(1);
    expect(over[0]).toMatchObject({ winner: 'britain', reason: 'conquest' });
    const tick = sim.tick;
    sim.step(); // tugagan o'yin yurmaydi
    expect(sim.tick).toBe(tick);
    expect(over).toHaveLength(1);
  });

  it("25 daqiqa (15000 tik) o'tsa eng ko'p ochkoli davlat g'olib", () => {
    const sim = new Simulation({ seed: 1 });
    const over = collect(sim, EVENTS.GAME_OVER);
    sim.world.countries.uzbekistan.killValue = 500;
    sim.world.countries.russia.killValue = 300;
    while (!sim.isOver) sim.step();
    expect(sim.tick).toBe(MAX_GAME_TICKS);
    expect(sim.winner).toBe('uzbekistan');
    expect(over[0]).toMatchObject({ winner: 'uzbekistan', reason: 'timeout' });
    expect(over[0].scores).toMatchObject({
      uzbekistan: 500 + homeScore(sim, 'uzbekistan'),
      russia: 300 + homeScore(sim, 'russia'),
      usa: homeScore(sim, 'usa'),
      britain: homeScore(sim, 'britain'),
    }, LONG_SIM_TIMEOUT_MS);
  }, LONG_SIM_TIMEOUT_MS);

  it("ochko teng bo'lsa COUNTRY_IDS tartibida birinchisi g'olib", () => {
    const sim = new Simulation({ seed: 1 });
    sim.world.countries.britain.killValue = 100;
    sim.world.countries.russia.killValue = 100;
    sim.world.tick = MAX_GAME_TICKS - 1;
    sim.step();
    expect(sim.winner).toBe('russia');
  });
});

describe('Simulation: getView', () => {
  it("nusxa qaytaradi: uni o'zgartirish dunyoga ta'sir qilmaydi", () => {
    const sim = new Simulation({ seed: 1 });
    const view = sim.getView('usa');
    expect(view.countryId).toBe('usa');
    expect(view.me.money).toBe(START_MONEY);
    expect(view.config.id).toBe('usa');
    expect(view.wells).toHaveLength(WELL_COUNT);
    expect(view.baseOrigin).toEqual({ tx: ZONE_OFFSET, ty: ZONE_OFFSET });
    const hq = view.entities.find((e) => e.type === 'hq' && e.owner === 'usa');
    hq.hp = 1;
    view.me.money = 1e9;
    const open = openWells(sim)[0];
    view.wells.find((w) => w.id === open.id).owner = 'usa';
    expect(hqOf(sim, 'usa').hp).toBe(2000);
    expect(sim.world.countries.usa.money).toBe(START_MONEY);
    expect(open.owner).toBeNull();
  });

  it('boshqaruvchi har tik view oladi va buyruqlari bajariladi', () => {
    const seen = [];
    const controller = { onTick: (view) => { seen.push(view.tick); return [{ type: 'NOPE' }]; } };
    const sim = new Simulation({ seed: 1, controllers: { russia: controller } });
    const rejected = collect(sim, EVENTS.COMMAND_REJECTED);
    for (let i = 0; i < 3; i++) sim.step();
    expect(seen).toEqual([0, 1, 2]);
    expect(rejected).toHaveLength(3);
    expect(rejected[0].countryId).toBe('russia');
  });

  it('interpolyatsiya uchun prevX/prevY har tik yangilanadi', () => {
    const sim = new Simulation({ seed: 1 });
    const u = createUnit(sim.world, 'usa', 'infantry', 100, 100);
    expect(u.prevX).toBe(100);
    u.x = 140;
    sim.step();
    expect(u.prevX).toBe(140);
    expect(TILE_SIZE).toBeGreaterThan(0);
  });
});
