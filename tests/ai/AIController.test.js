// Standart AI (qonun 06, Q1; kontrakt §8.4): baza shabloni, buyruqlar to'g'ri, determinizm, qiyinlik bonus bermaydi.
import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { COMMANDS } from '../../src/sim/core/Commands.js';
import { AIController } from '../../src/sim/ai/AIController.js';
import { createAI } from '../../src/countries/createAI.js';
import { COUNTRIES } from '../../src/countries/index.js';
import { COUNTRY_IDS, AI, TILE_SIZE, UNIT_CAP } from '../../src/sim/core/constants.js';

function aiGame(difficulty = 'normal', seed = 3, ticks = 2400) {
  const controllers = {};
  for (const id of COUNTRY_IDS) controllers[id] = createAI(id, difficulty);
  const sim = new Simulation({ seed, controllers });
  const rejected = [];
  const completed = [];
  const created = [];
  const killed = [];
  sim.events.on(EVENTS.COMMAND_REJECTED, (e) => rejected.push(e));
  sim.events.on(EVENTS.BUILDING_COMPLETED, (e) => completed.push(e));
  sim.events.on(EVENTS.UNIT_CREATED, (e) => created.push(e));
  sim.events.on(EVENTS.UNIT_KILLED, (e) => killed.push(e));
  for (let i = 0; i < ticks && !sim.isOver; i++) sim.step();
  return { sim, rejected, completed, created, killed, controllers };
}

/** Holatning qisqa izi (determinizm uchun). */
function fingerprint(sim) {
  const parts = [];
  for (const e of sim.world.entities.values()) parts.push(`${e.id}:${e.owner}:${e.type}:${Math.round(e.x)}:${Math.round(e.y)}`);
  for (const id of COUNTRY_IDS) parts.push(`${id}:${sim.world.countries[id].money}`);
  return parts.join('|');
}

describe('Standart AI o\'yini (4 davlat, 4 daqiqa)', () => {
  // Haqiqiy jang bor: binolar buzilishi mumkin, shuning uchun "qurdimi / chiqardimi" hodisalar bo'yicha tekshiriladi
  const { sim, rejected, completed, created, killed, controllers } = aiGame();

  it('hamma buyruqlari qoidaga mos — birorta ham rad etilmaydi', () => {
    expect(rejected).toEqual([]);
  });

  it('base.js shablonini quradi, kazarma va zavod ham quriladi', () => {
    for (const id of COUNTRY_IDS) {
      const types = completed.filter((e) => e.owner === id).map((e) => e.type);
      expect(types).toContain('barracks');
      expect(types).toContain('factory');
      // Shablondagi har bino o'z joyida
      for (const b of COUNTRIES[id].base.buildings) {
        if (b.type === 'hq') continue;
        expect(types).toContain(b.type);
      }
    }
  });

  it('aralash qo\'shin chiqaradi (piyoda va texnika)', () => {
    for (const id of COUNTRY_IDS) {
      const types = new Set(created.filter((e) => e.owner === id).map((e) => e.type));
      expect(types.has('infantry')).toBe(true);
      expect(types.has('tank') || types.has('artillery') || types.has('special')).toBe(true);
    }
  });

  it('hujumga boradi: jang bo\'ladi (birliklar halok bo\'ladi)', () => {
    expect(killed.length).toBeGreaterThan(0);
  });

  it('pulni to\'plab o\'tirmaydi (MONEY_FLOAT)', () => {
    for (const id of COUNTRY_IDS) {
      // Birlik chegarasiga (UNIT_CAP) yetgan davlat sotib ololmaydi — u pul yig'ishi to'g'ri (katta xaritada jang kech boshlanadi)
      // (navbatdagilar ham chegaraga kiradi — Building.unitsWithQueued bilan bir xil hisob)
      const units = [...sim.world.entities.values()].filter((e) => e.kind === 'unit' && e.owner === id).length
        + sim.world.buildingsOf(id).reduce((n, b) => n + (b.queue?.length ?? 0), 0);
      // Cheksiz pulli davlat (qonun 01, 20-band) har doim to'la — tekshirilmaydi
      if (sim.world.countries[id].unlimitedMoney) continue;
      // Qimmat bino (strategik qurol, 1 250) uchun ataylab yig'ayotgan AI — bu to'plab o'tirish emas (qonun 06, 2-band)
      const ai = controllers[id].inner ?? controllers[id];
      if ((ai.reserve ?? 0) > AI.MONEY_FLOAT) continue;
      if (sim.world.countries[id].alive && units < UNIT_CAP) expect(sim.world.countries[id].money).toBeLessThan(AI.MONEY_FLOAT * 2);
    }
  });
});

describe('Determinizm va adolat', () => {
  it('bir xil urug\' — bir xil o\'yin', () => {
    expect(fingerprint(aiGame('hard', 5, 900).sim)).toBe(fingerprint(aiGame('hard', 5, 900).sim));
  }, 20000); // ikki to'liq o'yin: kompyuter band bo'lsa 5 s ga sig'may qoladi (natija emas, vaqt muammosi)

  it('qiyinlik pul bermaydi: jangsiz davrda easy va hard bir xil pul va binoga ega', () => {
    const a = aiGame('easy', 9, 600).sim;
    const b = aiGame('hard', 9, 600).sim;
    for (const id of COUNTRY_IDS) {
      expect(a.world.countries[id].money).toBe(b.world.countries[id].money);
      expect(a.world.buildingsOf(id).length).toBe(b.world.buildingsOf(id).length);
    }
  });

  it("noma'lum qiyinlik 'normal' bo'ladi; o'lik davlat uchun buyruq yo'q", () => {
    const ai = new AIController('usa', COUNTRIES.usa.config.aiPersonality, 'nightmare');
    expect(ai.targeting).toBe(AI.TARGETING.normal);
    expect(ai.onTick({ me: { alive: false } })).toEqual([]);
  });
});

describe('Nishon tanlash (06, 6-band)', () => {
  const unit = (id, x, extra = {}) => ({ id, kind: 'unit', x, y: 0, hp: 100, damage: 10, targetId: null, ...extra });
  const army = [unit(1, 0), unit(2, 6 * TILE_SIZE)];
  const enemies = [unit(10, 2 * TILE_SIZE, { hp: 90 }), unit(11, 7 * TILE_SIZE, { hp: 20 })];
  const ctx = { enemies };

  it("normal — har kim eng yaqiniga", () => {
    const ai = new AIController('usa', {}, 'normal');
    const cmds = [];
    ai.engage(ctx, army, cmds);
    const byTarget = Object.fromEntries(cmds.map((c) => [c.targetId, c.unitIds]));
    expect(byTarget[10]).toEqual([1]);
    expect(byTarget[11]).toEqual([2]);
    expect(cmds.every((c) => c.type === COMMANDS.ATTACK)).toBe(true);
  });

  it('hard — hammasi bitta (eng zaif) nishonga', () => {
    const ai = new AIController('usa', {}, 'hard');
    const cmds = [];
    ai.engage(ctx, army, cmds);
    expect(cmds).toEqual([{ type: COMMANDS.ATTACK, unitIds: [1, 2], targetId: 11 }]);
  });

  it("easy — tasodifiy, lekin urug'li (takrorlanadi)", () => {
    const pick = () => {
      const ai = new AIController('usa', {}, 'easy');
      const cmds = [];
      ai.engage(ctx, army, cmds);
      return JSON.stringify(cmds);
    };
    expect(pick()).toBe(pick());
  });
});

describe('Kengayish (06, 3-band)', () => {
  it("dushman bazasiga aniq yaqinroq quduq tanlanmaydi", () => {
    const sim = new Simulation({ seed: 1 });
    const view = sim.getView('usa');
    const ai = new AIController('usa', { expandPriority: 1 }, 'normal');
    const ctx = ai.readView(view);
    const enemies = ai.enemyBaseCenters(view);
    for (const t of ai.targetWells(view, ctx)) {
      const dEnemy = Math.min(...enemies.map((e) => Math.hypot(e.x - t.x, e.y - t.y) / TILE_SIZE));
      expect(AI.EXPAND_OWN_WEIGHT * t.d * t.d).toBeLessThanOrEqual(AI.EXPAND_ENEMY_WEIGHT * dEnemy * dEnemy);
    }
  });
});
