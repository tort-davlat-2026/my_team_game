// Targeting.test.js — AI "eng qimmat nuqta" (qonun 06, 7-band; manba-kod A-12)
import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { AIController } from '../../src/sim/ai/AIController.js';
import { COUNTRIES } from '../../src/countries/index.js';
import { AI, TILE_SIZE, BUILDING_STATS } from '../../src/sim/core/constants.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { createBuilding } from '../../src/sim/economy/Building.js';

function setup() {
  const ai = new AIController('usa', COUNTRIES.usa.config.aiPersonality, 'normal', COUNTRIES.usa.base);
  const sim = new Simulation({ seed: 1, controllers: { usa: ai } });
  const w = sim.world;
  const hq = w.buildingsOf('usa').find((b) => b.type === 'hq');
  return { ai, sim, w, hq };
}

describe('richestPoint', () => {
  it('3 ta tank to\'plami bitta piyodadan qimmat; havodagi birlik hisob emas; kam qiymat — null', () => {
    const { ai, sim, w, hq } = setup();
    const a = { x: hq.x + 4 * TILE_SIZE, y: hq.y };
    const b = { x: hq.x - 4 * TILE_SIZE, y: hq.y };
    for (let i = 0; i < 3; i++) createUnit(w, 'russia', 'tank', a.x + i * 8, a.y);
    createUnit(w, 'russia', 'infantry', b.x, b.y);
    for (let i = 0; i < 4; i++) createUnit(w, 'russia', 'fighter', b.x, b.y + i * 8); // havoda — hisob emas
    sim.step();
    const view = sim.getView('usa');
    const ctx = ai.readView(view);
    const at = ai.richestPoint(view, ctx, 2);
    expect(at).toBeTruthy();
    expect(Math.abs(at.x - a.x) < TILE_SIZE).toBe(true);
    // Faqat bitta piyoda — MIN_VALUE dan kam
    const only = { ...ctx, enemies: ctx.enemies.filter((e) => e.type === 'infantry') };
    expect(ai.richestPoint({ ...view, ghosts: [] }, only, 2)).toBeNull();
  });

  it('dushman strategik quroli (arvoh ham) eng qimmat nishon', () => {
    const { ai, sim, w, hq } = setup();
    const tx = hq.tx + 8;
    const sw = createBuilding(w, 'russia', 'superweapon', tx, hq.ty, true);
    for (let i = 0; i < 3; i++) createUnit(w, 'russia', 'tank', hq.x - 4 * TILE_SIZE + i * 8, hq.y);
    sim.step();
    const view = sim.getView('usa');
    const ctx = ai.readView(view);
    const at = ai.richestPoint(view, ctx, 2);
    expect(Math.hypot(at.x - sw.x, at.y - sw.y) < TILE_SIZE).toBe(true);
    expect(at.score).toBeGreaterThanOrEqual(BUILDING_STATS.superweapon.cost * AI.VALUE_TARGET.SUPERWEAPON_WEIGHT);
  });
});
