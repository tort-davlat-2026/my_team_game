// Daromad va quduq egallash (qonun 01, 10–11-band; kontrakt §3.2, §8.2).
import { describe, it, expect } from 'vitest';
import { EVENTS } from '../../src/sim/core/Events.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { updateEconomy } from '../../src/sim/economy/Economy.js';
import {
  HQ_INCOME_PER_SEC, WELL_INCOME_PER_SEC, WELL_CAPTURE_SECONDS, WELL_CAPTURE_RADIUS, TILE_SIZE, TICKS_PER_SECOND,
} from '../../src/sim/core/constants.js';
import { makeSim, collect, run } from './helpers.js';

const wellCenter = (w) => ({ x: (w.tx + 0.5) * TILE_SIZE, y: (w.ty + 0.5) * TILE_SIZE });

describe('Daromad', () => {
  it('har soniyada: shtab +4, har egallangan quduq +2', () => {
    const sim = makeSim();
    const w = sim.world;
    const wells = w.wells.filter((x) => x.owner === 'usa').length;
    const m0 = w.countries.usa.money;
    sim.step(); // tik 0 — soniya boshi, to'lov
    const perSec = HQ_INCOME_PER_SEC + wells * WELL_INCOME_PER_SEC;
    expect(w.countries.usa.money).toBe(m0 + perSec);
    run(sim, TICKS_PER_SECOND - 1); // shu soniyaning qolgan tiklari — to'lov yo'q
    expect(w.countries.usa.money).toBe(m0 + perSec);
    sim.step();
    expect(w.countries.usa.money).toBe(m0 + 2 * perSec);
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
  it("piyoda 2 plitka ichida 8 s tursa — quduq uniki, wellCaptured chiqadi", () => {
    const sim = makeSim();
    const w = sim.world;
    const captured = collect(sim, EVENTS.WELL_CAPTURED);
    const well = w.wells.find((x) => x.owner === null);
    const c = wellCenter(well);
    createUnit(w, 'usa', 'infantry', c.x + (WELL_CAPTURE_RADIUS - 0.5) * TILE_SIZE, c.y);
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
    createUnit(w, 'usa', 'infantry', ca.x, ca.y);
    createUnit(w, 'russia', 'infantry', ca.x + TILE_SIZE, ca.y);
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
    createUnit(w, 'usa', 'infantry', c.x, c.y);
    run(sim, WELL_CAPTURE_SECONDS * TICKS_PER_SECOND);
    expect(well.owner).toBe('usa');
    expect(captured[0].prevOwner).toBe('russia');
  });
});
