// AI yo'llari (qonun 05, 8-band) va to'lqinlar (qonun 06, 4-band).
import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { AIController } from '../../src/sim/ai/AIController.js';
import { AI, COUNTRY_IDS, MAP_TILES } from '../../src/sim/core/constants.js';
import { COMMANDS } from '../../src/sim/core/Commands.js';
import { createUnit } from '../../src/sim/units/Unit.js';

describe("AI yo'llari (05, 8-band)", () => {
  it("har davlatga 3 yo'l: entry va gather o'tiladigan plitkada, 4 burchakka simmetrik", () => {
    const sim = new Simulation({ seed: 4 });
    const ap = sim.world.approaches;
    const last = MAP_TILES - 1;
    for (const id of COUNTRY_IDS) {
      expect(Object.keys(ap[id]).sort()).toEqual(['center', 'side1', 'side2']);
      for (const a of Object.values(ap[id])) {
        expect(sim.world.grid.passable(a.entry.tx, a.entry.ty)).toBe(true);
        expect(sim.world.grid.passable(a.gather.tx, a.gather.ty)).toBe(true);
      }
    }
    // AQSh (chap-yuqori) va O'zbekiston (o'ng-past) markaz yo'llari bir-birining aksi
    const u = ap.usa.center.gather;
    const z = ap.uzbekistan.center.gather;
    expect(u.tx + z.tx).toBe(last);
    expect(u.ty + z.ty).toBe(last);
    // view orqali ham beriladi va o'zgartirib bo'lmaydi
    const v = sim.getView('usa').approaches;
    expect(v.russia.center.entry).toEqual(ap.russia.center.entry);
    expect(Object.isFrozen(v.russia.center.entry)).toBe(true);
  });
});

describe("To'lqinlar (06, 4-band)", () => {
  it("chegara har to'lqinda o'sadi va WAVE_MAX da to'xtaydi; qiyinlikka bog'liq", () => {
    const ai = new AIController('usa', { attackWhenArmyValue: 1000 }, 'easy');
    const at = (n) => {
      ai.wave = n;
      return ai.waveThreshold();
    };
    expect(at(0)).toBe(1000);
    expect(at(1)).toBe(1000 * (1 + AI.WAVE_GROWTH));
    expect(at(AI.WAVE_MAX.easy - 1)).toBe(at(10));
    const hard = new AIController('usa', { attackWhenArmyValue: 1000 }, 'hard');
    hard.wave = 10;
    expect(hard.waveThreshold()).toBeGreaterThan(at(10));
  });

  it("yo'llar tartibi: markaz, qanot (o'zimizga yaqin yon), orqa eshik", () => {
    const sim = new Simulation({ seed: 4 });
    const ai = new AIController('usa', { attackWhenArmyValue: 100 });
    const view = sim.getView('usa');
    const ctx = ai.readView(view);
    const routes = ai.routesTo(view, ctx, 'uzbekistan');
    expect(routes.map((r) => r.name)).toEqual(['center', 'flank', 'backdoor']);
    const d = (r) => Math.hypot(r.gather.x - ctx.home.x, r.gather.y - ctx.home.y);
    expect(d(routes[1])).toBeLessThanOrEqual(d(routes[2]));
  });

  it("qo'shin yetarli bo'lsa yo'l boshida to'planadi, 60 s dan keyin kirish nuqtasiga hujum qiladi", () => {
    const sim = new Simulation({ seed: 4 });
    const ai = new AIController('usa', { attackWhenArmyValue: 100 });
    ai.enemy = 'russia';
    const hq = sim.world.buildingsOf('usa')[0];
    for (let i = 0; i < 4; i++) createUnit(sim.world, 'usa', 'infantry', hq.x + 100 + i * 20, hq.y + 100);
    let cmds = [];
    const view = sim.getView('usa');
    ai.commandArmy(view, ai.readView(view), cmds);
    expect(ai.phase).toBe('gathering');
    expect(ai.route.name).toBe('center');
    expect(cmds[0]).toMatchObject({ type: COMMANDS.MOVE, x: ai.route.gather.x, y: ai.route.gather.y });
    // 60 s o'tdi (birliklar joyida qoldi) — hujum
    sim.world.tick += AI.TEAM_WAIT_SECONDS * 10;
    cmds = [];
    const v2 = sim.getView('usa');
    ai.commandArmy(v2, ai.readView(v2), cmds);
    expect(ai.phase).toBe('attacking');
    expect(cmds[0]).toMatchObject({ type: COMMANDS.ATTACK_MOVE, x: ai.route.entry.x, y: ai.route.entry.y });
    // Qo'shin yo'qoldi — to'lqin tugadi, keyingisi boshqa yo'ldan
    for (const u of sim.world.unitsOf('usa')) if (u.type === 'infantry') u.cost = 1;
    const v3 = sim.getView('usa');
    ai.commandArmy(v3, ai.readView(v3), []);
    expect(ai.phase).toBe('idle');
    expect(ai.wave).toBe(1);
  });
});
