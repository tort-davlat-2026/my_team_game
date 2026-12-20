// Teams.test.js — jamoa shablonlari (A-10), yig'uvchi soni va xavfsiz ombor (A-9); qonun 06, 3–4-band
import { it, expect } from 'vitest';
import { AIController } from '../../src/sim/ai/AIController.js';
import { createBuilding } from '../../src/sim/economy/Building.js';
import { validateCountry } from '../../src/sim/balance/validateCountry.js';
import { COUNTRIES } from '../../src/countries/index.js';
import { DEFAULT_AI, AI, BASE_SIZE, TILE_SIZE } from '../../src/sim/core/constants.js';
import { makeSim, freeSpotNear } from '../economy/helpers.js';

const PERSONALITY = { aggression: 0.5, expandPriority: 0.5, preferredUnits: ['tank', 'infantry'], attackWhenArmyValue: 1500 };

function prepared() {
  const sim = makeSim();
  const w = sim.world;
  w.countries.usa.money = 100000;
  const b = freeSpotNear(w, 'usa', 'barracks');
  createBuilding(w, 'usa', 'barracks', b.tx, b.ty, true);
  const f = freeSpotNear(w, 'usa', 'factory');
  createBuilding(w, 'usa', 'factory', f.tx, f.ty, true);
  for (const u of [...w.entities.values()]) if (u.kind === 'unit' && u.owner === 'usa') u.hp = 0; // boshlang'ich qo'shin hisobga kirmasin
  sim.step();
  return sim;
}

/** AI bir o'ylash o'tishida bergan PRODUCE buyruqlari turlari. */
function produced(ai, sim) {
  const cmds = ai.onTick(sim.getView('usa'));
  return cmds.filter((c) => c.type === 'PRODUCE' && !['builder', 'collector'].includes(c.unitType)).map((c) => c.unitType);
}

it('shablon: tank 1, piyoda 3 — kazarma 3 piyoda, zavod 1 tank nisbatida; shablonda yo\'q tur chiqarilmaydi', () => {
  const sim = prepared();
  const ai = new AIController('usa', { ...PERSONALITY, teams: [{ units: { tank: 1, infantry: 3 } }] }, 'normal');
  const types = produced(ai, sim);
  expect(types.length).toBeGreaterThan(0);
  expect(types.every((t) => t === 'tank' || t === 'infantry')).toBe(true);
  // Nusxa chegarasi: oldinda ketgan tur orqadagilarni kutadi — bir o'tishda 3 piyoda, ko'pi bilan 2 tank
  const tanks = types.filter((t) => t === 'tank').length;
  const inf = types.filter((t) => t === 'infantry').length;
  expect(inf).toBeGreaterThanOrEqual(3);
  expect(tanks).toBeGreaterThan(0);
  expect(Math.abs(inf - 3 * tanks)).toBeLessThanOrEqual(3); // bir nusxadan ortiq farq yo'q
});

it('shablonda faqat piyoda — zavod qo\'shin chiqarmaydi; shablon yo\'q — eski aylanma tartib (tank ham bor)', () => {
  const sim = prepared();
  const onlyInf = new AIController('usa', { ...PERSONALITY, teams: [{ units: { infantry: 2 } }] }, 'normal');
  const a = produced(onlyInf, sim);
  expect(a.length).toBeGreaterThan(0);
  expect(a.every((t) => t === 'infantry')).toBe(true);
  const plain = new AIController('usa', PERSONALITY, 'normal');
  const b = produced(plain, sim);
  expect(b).toContain('tank');
});

it('validateCountry: teams shakli tekshiriladi', () => {
  const { config, base } = COUNTRIES.usa;
  expect(validateCountry(config, base).ok).toBe(true);
  const ok = { ...config, aiPersonality: { ...config.aiPersonality, teams: [{ units: { tank: 2, special: 1 } }] } };
  expect(validateCountry(ok, base)).toEqual({ ok: true, errors: [] });
  const bad = { ...config, aiPersonality: { ...config.aiPersonality, teams: [{ units: { dragon: 2 } }] } };
  expect(validateCountry(bad, base).errors.some((e) => e.includes('teams'))).toBe(true);
  const bad2 = { ...config, aiPersonality: { ...config.aiPersonality, teams: [{ units: { tank: 0.5 } }] } };
  expect(validateCountry(bad2, base).ok).toBe(false);
});

it('A-9: har markazga COLLECTORS_PER_CENTER yig\'uvchi; ombor dushmanga aniq yaqin bo\'lsa xavfli', () => {
  const sim = makeSim();
  const w = sim.world;
  w.countries.usa.money = 100000;
  const c = freeSpotNear(w, 'usa', 'supplyCenter');
  const center2 = createBuilding(w, 'usa', 'supplyCenter', c.tx, c.ty, true);
  sim.step();
  const ai = new AIController('usa', PERSONALITY, 'normal');
  let view = sim.getView('usa');
  const centers = view.entities.filter((e) => e.owner === 'usa' && e.kind === 'building' && e.type === 'supplyCenter' && e.completed);
  expect(centers.map((e) => e.id)).toContain(center2.id);
  // Har o'tishda har markaz bittadan buyuradi — bir necha o'tishdan keyin tirik + navbatdagi = markaz × 2
  for (let pass = 0; pass < 4; pass++) {
    for (const c of ai.onTick(view)) if (c.type === 'PRODUCE' && c.unitType === 'collector') sim.issueCommand('usa', c);
    for (let i = 0; i < 10; i++) sim.step();
    view = sim.getView('usa');
  }
  const alive = view.entities.filter((e) => e.owner === 'usa' && e.kind === 'unit' && e.type === 'collector').length;
  const queued = view.entities.filter((e) => e.owner === 'usa' && e.kind === 'building').reduce((n, b) => n + (b.queue ?? []).filter((t) => t === 'collector').length, 0);
  expect(alive + queued).toBe(centers.length * DEFAULT_AI.COLLECTORS_PER_CENTER);
  // Xavf formulasi (qonun 06, 3-band): o'z bazasi yonidagi ombor — xavfsiz, dushman bazasi yonidagi — xavfli
  const own = view.grid.baseOrigin('usa');
  const enemy = view.grid.baseOrigin('russia');
  const near = (o) => ({ tx: o.tx + BASE_SIZE / 2, ty: o.ty + BASE_SIZE / 2, w: 2, h: 2 });
  expect(ai.tooRisky(view, near(own))).toBe(false);
  expect(ai.tooRisky(view, near(enemy))).toBe(true);
  expect(AI.EXPAND_OWN_WEIGHT * 0 > AI.EXPAND_ENEMY_WEIGHT * TILE_SIZE).toBe(false);
});
