// Repair.test.js — bo'sh quruvchi shikastlangan binoni tuzatadi (qonun 06, 2-band; manba-kod A-13)
import { it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { AIController } from '../../src/sim/ai/AIController.js';
import { COUNTRIES } from '../../src/countries/index.js';
import { AI } from '../../src/sim/core/constants.js';
import { COMMANDS as CMDS } from '../../src/sim/core/Commands.js';

it('joni REPAIR_BELOW dan tushgan bitgan bino uchun REPAIR buyrug\'i; xavf bo\'lsa — yo\'q', () => {
  const ai = new AIController('usa', COUNTRIES.usa.config.aiPersonality, 'normal', COUNTRIES.usa.base);
  const sim = new Simulation({ seed: 1, controllers: { usa: ai } });
  const w = sim.world;
  const hq = w.buildingsOf('usa').find((b) => b.type === 'hq');
  hq.hp = hq.maxHp * (AI.REPAIR_BELOW - 0.1);
  const view = sim.getView('usa');
  const ctx = ai.readView(view);
  const cmds = [];
  ai.buildPass(view, ctx, cmds);
  const repair = cmds.find((c) => c.type === CMDS.REPAIR && c.buildingId === hq.id);
  expect(repair).toBeTruthy();
  expect(ctx.builders.some((u) => u.id === repair.builderId)).toBe(true);
  // Xavf bor — avval jang/qurilish, ta'mir yo'q
  const cmds2 = [];
  ai.buildPass(view, { ...ctx, threats: [{ id: 1, x: hq.x, y: hq.y }] }, cmds2);
  expect(cmds2.some((c) => c.type === CMDS.REPAIR && c.buildingId === hq.id)).toBe(false);
});
