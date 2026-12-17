// Rossiya AI'si (src/countries/russia/ai.js) — soxta view berib, qaytgan buyruqlarni tekshiramiz (egasi: Sardor).
import { describe, it, expect } from 'vitest';
import { RussiaAI, BUILD_PLAN, AI_TUNING, DIFFICULTY, estimateCost } from '../../src/countries/russia/ai.js';
import zona from '../../src/countries/russia/zona.js';
import config from '../../src/countries/russia/config.js';
import base from '../../src/countries/russia/base.js';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { BUILDING_STATS, BASE_SIZE, TILE_SIZE, UNIT_CAP } from '../../src/sim/core/constants.js';

const ID = 'russia';
const TICK = DIFFICULTY.normal.decisionTicks; // qaror tiki

/** Haqiqiy xarita grid'i, lekin hamma joy bo'sh (shtabdan boshlangan o'yin kabi). */
function emptyGrid() {
  const sim = new Simulation({ seed: 1 });
  const grid = Object.create(sim.world.grid);
  grid.isAreaFree = () => true;
  grid.passable = () => true;
  return grid;
}

const GRID = emptyGrid();
let nextId = 1000;

function hqEntity() {
  const st = BUILDING_STATS.hq;
  const hq = base.buildings.find((b) => b.type === 'hq');
  const { tx, ty } = GRID.localToMap(ID, hq.tx, hq.ty, st.w, st.h);
  return {
    id: 1, kind: 'building', type: 'hq', owner: ID, tx, ty, hp: st.hp, completed: true, queue: [],
    x: (tx + st.w / 2) * TILE_SIZE, y: (ty + st.h / 2) * TILE_SIZE,
  };
}

function building(type, local, extra = {}) {
  const st = BUILDING_STATS[type];
  const { tx, ty } = GRID.localToMap(ID, local.tx, local.ty, st.w, st.h);
  return {
    id: nextId++, kind: 'building', type, owner: ID, tx, ty, hp: st.hp, completed: true, queue: [],
    x: (tx + st.w / 2) * TILE_SIZE, y: (ty + st.h / 2) * TILE_SIZE, ...extra,
  };
}

function unit(type, x, y, owner = ID) {
  return { id: nextId++, kind: 'unit', type, owner, x, y, hp: 100, order: null };
}

function makeView({ tick = TICK, money = 1090, armyValue = 0, entities = [hqEntity()], wells = [], abilityCooldown = 0 } = {}) {
  const me = { id: ID, money, alive: true, armyValue, abilityCooldown };
  return {
    tick, countryId: ID, me,
    countries: { russia: me, usa: { id: 'usa', alive: true }, britain: { id: 'britain', alive: true }, uzbekistan: { id: 'uzbekistan', alive: true } },
    entities, wells, grid: GRID,
  };
}

const ofType = (cmds, type) => cmds.filter((c) => c.type === type);

describe('Rossiya AI', () => {
  it("zona.js AI'ni beradi va u onTick'li obyekt", () => {
    const ai = zona.createAI(ID, config.aiPersonality, 'normal');
    expect(typeof ai.onTick).toBe('function');
  });

  it('qurilish rejasi joylari zona ichida va base.js devorlari/binolari bilan ustma-ust emas', () => {
    const taken = new Set(base.walls.map(([x, y]) => `${x},${y}`));
    for (const b of base.buildings) {
      if (BUILD_PLAN.some((p) => p.type === b.type && p.tx === b.tx && p.ty === b.ty)) continue;
      const st = BUILDING_STATS[b.type];
      for (let dx = 0; dx < st.w; dx++) for (let dy = 0; dy < st.h; dy++) taken.add(`${b.tx + dx},${b.ty + dy}`);
    }
    for (const p of BUILD_PLAN) {
      const st = BUILDING_STATS[p.type];
      expect(p.tx + st.w).toBeLessThanOrEqual(BASE_SIZE);
      expect(p.ty + st.h).toBeLessThanOrEqual(BASE_SIZE);
      for (let dx = 0; dx < st.w; dx++) {
        for (let dy = 0; dy < st.h; dy++) expect(taken.has(`${p.tx + dx},${p.ty + dy}`)).toBe(false);
      }
    }
  });

  it('qaror tiki bo\'lmasa va davlat o\'lgan bo\'lsa — buyruq yo\'q', () => {
    const ai = new RussiaAI(ID, config.aiPersonality);
    expect(ai.onTick(makeView({ tick: TICK + 1 }))).toEqual([]);
    const dead = makeView();
    dead.me.alive = false;
    expect(ai.onTick(dead)).toEqual([]);
  });

  it('faqat shtab bilan boshlanganda birinchi bo\'lib kazarma quradi', () => {
    const ai = new RussiaAI(ID, config.aiPersonality);
    const builds = ofType(ai.onTick(makeView()), 'BUILD');
    expect(builds).toHaveLength(1);
    const first = BUILD_PLAN[0];
    const st = BUILDING_STATS[first.type];
    expect(builds[0]).toEqual({ type: 'BUILD', buildingType: 'barracks', ...GRID.localToMap(ID, first.tx, first.ty, st.w, st.h) });
  });

  it('bir joyga BUILD ni har qarorda qayta yubormaydi (BUILD_RETRY_TICKS kutadi)', () => {
    const ai = new RussiaAI(ID, config.aiPersonality);
    expect(ofType(ai.onTick(makeView({ tick: TICK })), 'BUILD')).toHaveLength(1);
    expect(ofType(ai.onTick(makeView({ tick: TICK * 2 })), 'BUILD')).toHaveLength(0);
    const later = TICK * Math.ceil((TICK + AI_TUNING.BUILD_RETRY_TICKS) / TICK);
    expect(ofType(ai.onTick(makeView({ tick: later })), 'BUILD')).toHaveLength(1);
  });

  it('pul yetmasa qurmaydi', () => {
    const ai = new RussiaAI(ID, config.aiPersonality);
    expect(ofType(ai.onTick(makeView({ money: BUILDING_STATS.barracks.cost - 1 })), 'BUILD')).toHaveLength(0);
  });

  it('kazarma tayyor bo\'lsa piyoda, zavod tayyor bo\'lsa artilleriya yoki maxsus birlik buyuradi', () => {
    const ai = new RussiaAI(ID, config.aiPersonality);
    const barracks = building('barracks', BUILD_PLAN[0]);
    const factory = building('factory', BUILD_PLAN.find((p) => p.type === 'factory'));
    const cmds = ai.onTick(makeView({ money: 5000, entities: [hqEntity(), barracks, factory] }));
    const produce = ofType(cmds, 'PRODUCE');
    expect(produce.find((c) => c.buildingId === barracks.id).unitType).toBe('infantry');
    expect(['artillery', 'special']).toContain(produce.find((c) => c.buildingId === factory.id).unitType);
  });

  it("navbat to'la yoki UNIT_CAP ga yetganda buyurmaydi", () => {
    const ai = new RussiaAI(ID, config.aiPersonality);
    const full = building('barracks', BUILD_PLAN[0], { queue: Array(AI_TUNING.QUEUE_TARGET).fill('infantry') });
    expect(ofType(ai.onTick(makeView({ money: 5000, entities: [hqEntity(), full] })), 'PRODUCE')).toHaveLength(0);
    const b = building('barracks', BUILD_PLAN[0]);
    const army = Array.from({ length: UNIT_CAP }, () => unit('infantry', 0, 0));
    expect(ofType(ai.onTick(makeView({ money: 5000, entities: [hqEntity(), b, ...army] })), 'PRODUCE')).toHaveLength(0);
  });

  it('tarkib: piyoda ko\'p bo\'lsa zavod artilleriya beradi', () => {
    const ai = new RussiaAI(ID, config.aiPersonality);
    const factory = building('factory', BUILD_PLAN.find((p) => p.type === 'factory'));
    const inf = Array.from({ length: 10 }, () => unit('infantry', 0, 0));
    const cmds = ai.onTick(makeView({ money: 5000, entities: [hqEntity(), factory, ...inf] }));
    expect(ofType(cmds, 'PRODUCE')[0].unitType).toBe('artillery');
  });

  it("dushman shtab yonida — hamma bo'sh birlik unga ATTACK_MOVE", () => {
    const ai = new RussiaAI(ID, config.aiPersonality);
    const hq = hqEntity();
    const mine = [unit('infantry', hq.x + 40, hq.y), unit('tank', hq.x - 40, hq.y)];
    const enemy = unit('tank', hq.x + 5 * TILE_SIZE, hq.y, 'usa');
    const cmds = ai.onTick(makeView({ money: 0, entities: [hq, ...mine, enemy] }));
    const am = ofType(cmds, 'ATTACK_MOVE');
    expect(am).toHaveLength(1);
    expect(am[0].unitIds.sort()).toEqual(mine.map((u) => u.id).sort());
    expect(am[0].x).toBeCloseTo(enemy.x);
  });

  it("qo'shin yetarli bo'lsa hujum: oldingi saf nishonga, artilleriya orqada", () => {
    const ai = new RussiaAI(ID, { ...config.aiPersonality, expandPriority: 0 });
    const hq = hqEntity();
    const front = [unit('infantry', hq.x, hq.y), unit('tank', hq.x, hq.y)];
    const back = [unit('artillery', hq.x, hq.y)];
    const enemyHq = { id: 9, kind: 'building', type: 'hq', owner: 'usa', x: hq.x + 60 * TILE_SIZE, y: hq.y, hp: 100 };
    const view = makeView({
      money: 0, armyValue: config.aiPersonality.attackWhenArmyValue, entities: [hq, ...front, ...back, enemyHq],
    });
    const am = ofType(ai.onTick(view), 'ATTACK_MOVE');
    expect(am).toHaveLength(2);
    expect(am[0].unitIds).toEqual(front.map((u) => u.id));
    expect([am[0].x, am[0].y]).toEqual([enemyHq.x, enemyHq.y]);
    expect(am[1].unitIds).toEqual(back.map((u) => u.id));
    const backDist = Math.hypot(am[1].x - enemyHq.x, am[1].y - enemyHq.y);
    expect(backDist).toBeCloseTo(AI_TUNING.BACKLINE_TILES * TILE_SIZE);
  });

  it("qo'shin kuchli yo'qotsa — yig'ilish nuqtasiga chekinadi", () => {
    const ai = new RussiaAI(ID, { ...config.aiPersonality, expandPriority: 0 });
    const hq = hqEntity();
    const u = unit('infantry', hq.x + 50 * TILE_SIZE, hq.y);
    const v = config.aiPersonality.attackWhenArmyValue;
    ai.onTick(makeView({ tick: TICK, money: 0, armyValue: v, entities: [hq, u] }));
    expect(ai.attacking).toBe(true);
    const cmds = ai.onTick(makeView({ tick: TICK * 2, money: 0, armyValue: v * AI_TUNING.RETREAT_RATIO - 1, entities: [hq, u] }));
    expect(ai.attacking).toBe(false);
    expect(ofType(cmds, 'MOVE')[0].unitIds).toEqual([u.id]);
  });

  it("begona quduqqa 4 piyodalik guruh yuboradi, o'zinikiga yubormaydi", () => {
    const ai = new RussiaAI(ID, config.aiPersonality);
    const hq = hqEntity();
    const inf = Array.from({ length: AI_TUNING.WELL_SQUAD_SIZE }, () => unit('infantry', hq.x, hq.y));
    const wells = [{ id: 1, tx: 40, ty: 40, owner: ID }, { id: 2, tx: 50, ty: 50, owner: null }];
    const am = ofType(ai.onTick(makeView({ money: 0, entities: [hq, ...inf], wells })), 'ATTACK_MOVE');
    expect(am).toHaveLength(1);
    expect(am[0].unitIds).toHaveLength(AI_TUNING.WELL_SQUAD_SIZE);
    const p = GRID.tileToWorld(50, 50);
    expect([am[0].x, am[0].y]).toEqual([p.x, p.y]);
  });

  it("muzlatish: to'da yaqin va tiklangan bo'lsa ABILITY", () => {
    const ai = new RussiaAI(ID, config.aiPersonality);
    const hq = hqEntity();
    const far = hq.x + 40 * TILE_SIZE;
    const mine = unit('infantry', far - 5 * TILE_SIZE, hq.y);
    const enemies = Array.from({ length: AI_TUNING.FREEZE_MIN_TARGETS }, (_, i) => unit('infantry', far + i * 10, hq.y, 'usa'));
    const cmds = ai.onTick(makeView({ money: 0, entities: [hq, mine, ...enemies] }));
    expect(ofType(cmds, 'ABILITY')).toHaveLength(1);
    const cooling = new RussiaAI(ID, config.aiPersonality);
    expect(ofType(cooling.onTick(makeView({ money: 0, abilityCooldown: 5, entities: [hq, mine, ...enemies] })), 'ABILITY')).toHaveLength(0);
  });

  it('maxsus birlik narxi taxmini musbat, piyoda narxi modifier bilan', () => {
    expect(estimateCost('special')).toBeGreaterThan(0);
    expect(estimateCost('infantry')).toBeGreaterThan(0);
  });

  it("deterministik: bir xil o'yin ikki marta — bir xil natija (simulyatsiyada xatosiz ishlaydi)", () => {
    const run = () => {
      const sim = new Simulation({ seed: 3, controllers: { russia: zona.createAI(ID, config.aiPersonality, 'normal') } });
      for (let i = 0; i < 300; i++) sim.step();
      return JSON.stringify([...sim.world.entities.values()].map((e) => [e.id, e.type, e.owner, Math.round(e.x), Math.round(e.y)]));
    };
    expect(run()).toBe(run());
  });
});
