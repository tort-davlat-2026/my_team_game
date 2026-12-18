// britainAI.test.js — Britaniyaning o'z AI'si (egasi: Salohiddin): ulanishi, qoidaga mosligi (yadro bilan bir xil
// joy va zinapoya tekshiruvi), determinizm, iqtisod uslubi (3 yig'uvchi, 2-markaz), reyd nishoni.
import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { createAI } from '../../src/countries/createAI.js';
import { placementProblem, unlockProblem } from '../../src/sim/economy/Building.js';
import { specialUnitCost } from '../../src/sim/balance/costFormula.js';
import { BritainAI, BRITAIN_AI, canPlace, isUnlocked, unitUnlocked } from '../../src/countries/britain/ai.js';
import zona from '../../src/countries/britain/zona.js';
import config from '../../src/countries/britain/config.js';
import { COUNTRY_IDS, BUILDING_TYPES, TILE_SIZE, START_MONEY } from '../../src/sim/core/constants.js';

/** 4 ta AI bilan o'yin (har biri zona.js dagi o'z AI'si yoki umumiy AI). */
function aiGame(seed, ticks) {
  const controllers = {};
  for (const id of COUNTRY_IDS) controllers[id] = createAI(id, 'normal');
  const sim = new Simulation({ seed, controllers });
  // Bu testlar Britaniya AI uslubini tekshiradi: Germaniyaning cheksiz puli (qonun 01, 20-band) o'yinni
  // boshqa yo'lga burib yubormasligi uchun bu yerda Germaniyaga oddiy pul qoidasi qo'llanadi (o'qituvchi, 2026-12-18)
  const de = sim.world.countries.germany;
  if (de) Object.assign(de, { unlimitedMoney: false, money: START_MONEY });
  const rejected = [];
  sim.events.on(EVENTS.COMMAND_REJECTED, (e) => { if (e.countryId === 'britain') rejected.push(e); });
  for (let i = 0; i < ticks && !sim.isOver; i++) sim.step();
  return { sim, rejected, ai: controllers.britain.inner };
}

const own = (sim, type) => [...sim.world.entities.values()].filter((e) => e.owner === 'britain' && e.type === type);

describe('Britaniya AI: ulanish', () => {
  it('zona.createAI — BritainAI, createAI("britain") shuni ishlatadi', () => {
    expect(typeof zona.createAI).toBe('function');
    const ai = createAI('britain', 'normal');
    expect(ai.inner).toBeInstanceOf(BritainAI);
    expect(ai.inner.personality).toBe(config.aiPersonality);
  });

  it('noma\'lum qiyinlik — normal; tirik bo\'lmasa buyruq yo\'q', () => {
    const ai = new BritainAI('britain', config.aiPersonality, 'juda-qiyin');
    expect(ai.difficulty).toBe('normal');
    expect(ai.onTick({ me: { alive: false } })).toEqual([]);
  });
});

describe('Britaniya AI: yadro qoidasi bilan bir xil tekshiruv', () => {
  const sim = new Simulation({ seed: 7 });
  sim.step();
  const view = sim.getView('britain');

  it('canPlace — yadrodagi placementProblem bilan har joyda bir xil (portdan tashqari)', () => {
    const map = { grid: view.grid, fog: view.fog, supplies: view.supplies };
    let checked = 0;
    for (const type of BUILDING_TYPES.filter((t) => t !== 'port')) {
      for (let ty = 0; ty < view.grid.height; ty += 7) {
        for (let tx = 0; tx < view.grid.width; tx += 7) {
          expect(canPlace(view, type, tx, ty), `${type} ${tx},${ty}`).toBe(placementProblem(map, type, tx, ty) === null);
          checked += 1;
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it('isUnlocked — yadrodagi unlockProblem bilan bir xil', () => {
    for (const type of BUILDING_TYPES) {
      expect(isUnlocked(view, 'britain', type), type).toBe(unlockProblem(view.entities, 'britain', type) === null);
    }
  });

  it('unitUnlocked: talabi bor birlik (masalan artilleriya → texnologiya markazi) faqat bino qurib bo\'lingach ochiq', () => {
    const stats = { artillery: { requires: ['techCenter'] }, infantry: {} };
    const tech = { kind: 'building', type: 'techCenter', owner: 'britain', hp: 100, completed: false };
    const v = { entities: [...view.entities, tech] };
    expect(unitUnlocked(v, 'britain', 'infantry', stats)).toBe(true);
    expect(unitUnlocked(v, 'britain', 'artillery', stats)).toBe(false); // hali qurilmoqda
    tech.completed = true;
    expect(unitUnlocked(v, 'britain', 'artillery', stats)).toBe(true);
    expect(unitUnlocked(v, 'russia', 'artillery', stats)).toBe(false); // boshqaning binosi hisob emas
  });

  it('"Chaqmoq" narxi taxmini haqiqiy narxdan kam emas (pul hech qachon kam hisoblanmaydi)', () => {
    const ai = new BritainAI('britain', config.aiPersonality);
    expect(ai.unitCost(view, 'special')).toBeGreaterThanOrEqual(specialUnitCost(config.special));
  });
});

describe('Britaniya AI o\'yinda (4 davlat, 5 daqiqa)', () => {
  const { sim, rejected, ai } = aiGame(3, 3000);

  it('buyruqlari qoidaga mos — rad etilganlar deyarli yo\'q', () => {
    // Bir tikda boshqa davlat joyni egallab qo'yishi mumkin — bitta-ikkita rad bo'lishi tabiiy
    expect(rejected.length).toBeLessThanOrEqual(3);
  });

  it('IQTISOD: 2 ta ta\'minot markazi va har biriga ko\'proq yig\'uvchi', () => {
    expect(own(sim, 'supplyCenter').length).toBeGreaterThanOrEqual(2);
    expect(own(sim, 'collector').length).toBeGreaterThan(4); // standart AI: 2 markaz × 2 = 4
    expect(BRITAIN_AI.COLLECTORS_PER_CENTER).toBeGreaterThan(2);
  });

  it('quduqlarni egallaydi va qo\'shin chiqaradi (piyoda, tank, "Chaqmoq")', () => {
    expect(sim.world.wells.filter((w) => w.owner === 'britain').length).toBeGreaterThanOrEqual(3);
    for (const type of ['infantry', 'special']) expect(own(sim, type).length, type).toBeGreaterThan(0);
    expect(ai.phase).not.toBe(undefined);
  });

  it('determinizm: bir xil urug\' — bir xil natija', () => {
    const a = aiGame(5, 1200).sim;
    const b = aiGame(5, 1200).sim;
    const print = (s) => [...s.world.entities.values()].filter((e) => e.owner === 'britain')
      .map((e) => `${e.id}:${e.type}:${Math.round(e.x)}:${Math.round(e.y)}`).join('|') + s.world.countries.britain.money;
    expect(print(a)).toBe(print(b));
  }, 30000); // 2 ta o'yin: parallel testlar bilan 5 s yetmaydi (standart AI determinizm testi kabi)
});

describe('Britaniya AI: reyd nishoni (ayyor)', () => {
  const sim = new Simulation({ seed: 7 });
  sim.step();
  const view = sim.getView('britain');
  const ai = new BritainAI('britain', config.aiPersonality);
  const ctx = ai.readView(view);
  const enemyId = COUNTRY_IDS.find((id) => id !== 'britain');
  const center = (tiles) => ({
    id: 9000 + tiles, kind: 'building', type: 'supplyCenter', owner: enemyId,
    x: ctx.home.x + tiles * TILE_SIZE, y: ctx.home.y, tx: 0, ty: 0, w: 3, h: 3, hp: 1000,
  });

  it('dushman ta\'minot markazi ko\'rilmagan — reyd yo\'q', () => {
    expect(ai.raidTarget({ ...view, ghosts: [] }, { ...ctx, enemies: [] }, new Set())).toBe(null);
  });

  it('yaqin markazni tanlaydi, RAID_MAX_TILES dan uzog\'ini emas; sinalganini qayta tanlamaydi', () => {
    const near = center(30);
    const far = center(BRITAIN_AI.RAID_MAX_TILES + 20);
    const v = { ...view, ghosts: [far, near] };
    const t = ai.raidTarget(v, { ...ctx, enemies: [] }, new Set());
    expect(t.supplyId).toBe(near.id);
    expect(t.enemyId).toBe(enemyId);
    expect(ai.raidTarget(v, { ...ctx, enemies: [] }, new Set([near.id]))).toBe(null);
  });
});
