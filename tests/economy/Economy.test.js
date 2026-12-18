// Daromad va quduq egallash (qonun 01, 10–11-band, Q2; kontrakt §3.2, §8.2).
import { describe, it, expect } from 'vitest';
import { EVENTS } from '../../src/sim/core/Events.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { updateEconomy } from '../../src/sim/economy/Economy.js';
import {
  HQ_INCOME_PER_SEC, WELL_CAPTURE_SECONDS, WELL_CAPTURE_RADIUS, TILE_SIZE, TICKS_PER_SECOND,
  WELL_CAPTURE_BONUS, WELL_PAYOUT, WELL_PAYOUT_SECONDS,
} from '../../src/sim/core/constants.js';
import { makeSim, collect, run } from './helpers.js';

const wellCenter = (w) => ({ x: (w.tx + 0.5) * TILE_SIZE, y: (w.ty + 0.5) * TILE_SIZE });

function capture(sim, well, x, y) {
  const w = sim.world;
  w.countries.usa.upgrades.add('capture');
  const u = createUnit(w, 'usa', 'infantry', x, y);
  sim.issueCommand('usa', { type: 'CAPTURE', wellId: well.id, unitIds: [u.id] });
}

describe('Daromad', () => {
  it("shtab pul bermaydi; quduq har 12 s da +50 (qonun 01, 10–11-band)", () => {
    expect(HQ_INCOME_PER_SEC).toBe(0);
    const sim = makeSim();
    const w = sim.world;
    const wells = w.wells.filter((x) => x.owner === 'usa').length; // uy qudug'i
    const m0 = w.countries.usa.money;
    const period = WELL_PAYOUT_SECONDS * 10;
    run(sim, period); // tik 0..period−1 — to'lov yo'q
    expect(w.countries.usa.money).toBe(m0);
    sim.step(); // tik = period — to'lov
    expect(w.countries.usa.money).toBe(m0 + wells * WELL_PAYOUT);
  });

  it('quduq egallanganda bir martalik +250', () => {
    const sim = makeSim();
    const w = sim.world;
    const well = w.wells.find((x) => !x.owner);
    const c = wellCenter(well);
    capture(sim, well, c.x, c.y);
    const home = w.wells.filter(v => v.owner === 'usa').length;
    const m0 = w.countries.usa.money;
    run(sim, WELL_CAPTURE_SECONDS * 10 + 1);
    expect(well.owner).toBe('usa');
    expect(w.countries.usa.money).toBe(m0 + WELL_CAPTURE_BONUS + 2 * home * WELL_PAYOUT);
  });

  it("o'yindan chiqqan davlat pul olmaydi", () => {
    const sim = makeSim();
    const w = sim.world;
    sim.eliminate('usa', null);
    const m0 = w.countries.usa.money;
    updateEconomy(w);
    expect(w.countries.usa.money).toBe(m0);
  });
});

describe('Quduq egallash', () => {
  it("piyoda 2 plitka ichida 25 s tursa — quduq uniki, wellCaptured chiqadi", () => {
    const sim = makeSim();
    const w = sim.world;
    const captured = collect(sim, EVENTS.WELL_CAPTURED);
    const well = w.wells.find((x) => x.owner === null);
    const c = wellCenter(well);
    capture(sim, well, c.x + (WELL_CAPTURE_RADIUS - 0.5) * TILE_SIZE, c.y);
    run(sim, WELL_CAPTURE_SECONDS * TICKS_PER_SECOND - 1);
    expect(well.owner).toBe(null);
    expect(well.captureOwner).toBe('usa');
    sim.step();
    expect(well.owner).toBe('usa');
    expect(captured[0]).toMatchObject({ wellId: well.id, owner: 'usa', prevOwner: null });
  });

  it('yaqinida dushman bo\'lsa egallanmaydi; texnika egallay olmaydi', () => {
    const sim = makeSim();
    const w = sim.world;
    const [a, b] = w.wells.filter((x) => x.owner === null);
    const ca = wellCenter(a);
    capture(sim, a, ca.x, ca.y);
    createUnit(w, 'russia', 'tank', ca.x + TILE_SIZE, ca.y).cooldown = 1e9;
    const cb = wellCenter(b);
    createUnit(w, 'usa', 'tank', cb.x, cb.y);
    run(sim, WELL_CAPTURE_SECONDS * TICKS_PER_SECOND + 5);
    expect(a.owner).toBe(null);
    expect(a.captureProgress).toBe(0);
    expect(b.owner).toBe(null);
  });

  it('dushman quduqini qayta egallash mumkin (prevOwner bilan)', () => {
    const sim = makeSim();
    const w = sim.world;
    const captured = collect(sim, EVENTS.WELL_CAPTURED);
    const well = w.wells.find((x) => x.owner === null);
    well.owner = 'russia';
    const c = wellCenter(well);
    capture(sim, well, c.x, c.y);
    run(sim, WELL_CAPTURE_SECONDS * TICKS_PER_SECOND);
    expect(well.owner).toBe('usa');
    expect(captured[0].prevOwner).toBe('russia');
  });
});
