// DefenseRing.test.js — mudofaa aylanasi (qonun 06, 8-band; manba-kod A-11)
import { it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { AIController } from '../../src/sim/ai/AIController.js';
import { COUNTRIES } from '../../src/countries/index.js';
import { AI } from '../../src/sim/core/constants.js';

function hqCenter(ctx) {
  return { x: ctx.home.tx + Math.floor(ctx.home.w / 2), y: ctx.home.ty + Math.floor(ctx.home.h / 2) };
}

it('base.js minoralari yetmasa reja DEFENSE_TOWERS gacha to\'ldiradi; ularsiz — hammasi avtomatik', () => {
  const sim = new Simulation({ seed: 1 });
  const withBase = new AIController('usa', COUNTRIES.usa.config.aiPersonality, 'normal', COUNTRIES.usa.base);
  const view = sim.getView('usa');
  const planned = withBase.plan(view).filter((s) => s.type === 'tower');
  expect(planned.length).toBe(Math.max(AI.DEFENSE_TOWERS, COUNTRIES.usa.base.buildings.filter((b) => b.type === 'tower').length));
  const noBase = new AIController('usa', COUNTRIES.usa.config.aiPersonality, 'normal', { buildings: [{ type: 'hq', tx: 5, ty: 5 }], walls: [] });
  const auto = noBase.plan(view).filter((s) => s.type === 'tower');
  expect(auto.length).toBe(AI.DEFENSE_TOWERS);
  expect(auto.every((s) => s.auto)).toBe(true);
});

it('avtomatik minora aylanada, kirish yo\'li (approaches center) tomonga; keyingisi boshqa yo\'nalishga', () => {
  const sim = new Simulation({ seed: 1 });
  const ai = new AIController('usa', COUNTRIES.usa.config.aiPersonality, 'normal', { buildings: [{ type: 'hq', tx: 5, ty: 5 }], walls: [] });
  const view = sim.getView('usa');
  const ctx = ai.readView(view);
  const c = hqCenter(ctx);
  const entry = view.approaches.usa.center.entry;
  const spot = ai.findSpot(view, ctx, 'tower');
  expect(spot).toBeTruthy();
  const dist = Math.hypot(spot.tx + 1 - c.x, spot.ty + 1 - c.y);
  expect(dist).toBeGreaterThanOrEqual(AI.DEFENSE_RING_TILES - AI.DEFENSE_SEARCH_TILES - 1);
  expect(dist).toBeLessThanOrEqual(AI.DEFENSE_RING_TILES + AI.DEFENSE_SEARCH_TILES + 1);
  // Yo'nalish: kirish tomonga (skalyar ko'paytma musbat)
  const dot = (spot.tx - c.x) * (entry.tx - c.x) + (spot.ty - c.y) * (entry.ty - c.y);
  expect(dot).toBeGreaterThan(0);
  expect(view.grid.isInBaseArea('usa', spot.tx, spot.ty)).toBe(true);
  // Birinchi minora bor deb hisoblasak — ikkinchisi side1 tomonga (boshqa joy)
  const ctx2 = { ...ctx, ownBuildings: [...ctx.ownBuildings, { type: 'tower', tx: spot.tx, ty: spot.ty, w: 2, h: 2 }] };
  const spot2 = ai.findSpot(view, ctx2, 'tower');
  expect(spot2).toBeTruthy();
  expect(spot2.tx === spot.tx && spot2.ty === spot.ty).toBe(false);
  const e1 = view.approaches.usa.side1.entry;
  const dot2 = (spot2.tx - c.x) * (e1.tx - c.x) + (spot2.ty - c.y) * (e1.ty - c.y);
  expect(dot2).toBeGreaterThan(0);
});
