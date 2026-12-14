// CONTRACTS.md v1.2 qo'shimchalari (Sardorning PR #6 dagi 8 bandi).
import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { COMMANDS, REJECT } from '../../src/sim/core/Commands.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { Grid } from '../../src/sim/core/Grid.js';
import { distanceTo, isHidden } from '../../src/sim/core/geometry.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { TILE_SIZE, ARMOR_MAX } from '../../src/sim/core/constants.js';

describe('distanceTo: masofa qoidasi', () => {
  it('birlikkacha — markazdan markazgacha', () => {
    expect(distanceTo(0, 0, { kind: 'unit', x: 30, y: 40 })).toBe(50);
  });

  it("binogacha — to'rtburchakning eng yaqin nuqtasigacha, ichida 0", () => {
    const hq = { kind: 'building', tx: 10, ty: 10, w: 4, h: 4 };
    // Chap chetidan 4 plitka chapda
    expect(distanceTo((10 - 4) * TILE_SIZE, 12 * TILE_SIZE, hq)).toBe(4 * TILE_SIZE);
    // Burchakdan diagonal
    expect(distanceTo(14 * TILE_SIZE + 30, 14 * TILE_SIZE + 40, hq)).toBe(50);
    // Ichida
    expect(distanceTo(12 * TILE_SIZE, 12 * TILE_SIZE, hq)).toBe(0);
  });
});

describe('isHidden', () => {
  it('untilTick o\'tguncha ko\'rinmas', () => {
    const e = { effects: { hidden: { untilTick: 50 } } };
    expect(isHidden(e, 49)).toBe(true);
    expect(isHidden(e, 50)).toBe(false);
    expect(isHidden({ effects: {} }, 0)).toBe(false);
  });
});

describe('Grid.nearestPassable', () => {
  it("o'tiladigan bo'lsa — o'zi; band bo'lsa — eng yaqini; hech narsa yo'q bo'lsa — null", () => {
    const g = new Grid();
    expect(g.nearestPassable(5, 5)).toEqual({ tx: 5, ty: 5 });
    g.occupy(4, 4, 3, 3, 7); // 4..6 band
    const p = g.nearestPassable(5, 5);
    expect(g.passable(p.tx, p.ty)).toBe(true);
    expect(Math.max(Math.abs(p.tx - 5), Math.abs(p.ty - 5))).toBe(2);
    expect(g.nearestPassable(5, 5)).toEqual(p); // determinizm
    expect(g.nearestPassable(5, 5, 1)).toBeNull();
  });
});

describe("Ko'rinmas birliklar (camouflage)", () => {
  it('ko\'rinmas dushmanga ATTACK badTarget bilan rad etiladi', () => {
    const sim = new Simulation({ seed: 1 });
    const rejected = [];
    sim.events.on(EVENTS.COMMAND_REJECTED, (e) => rejected.push(e.reason));
    const mine = createUnit(sim.world, 'usa', 'tank', 400, 900);
    const enemy = createUnit(sim.world, 'russia', 'infantry', 600, 900);
    enemy.effects.hidden = { untilTick: 100 };
    sim.issueCommand('usa', { type: COMMANDS.ATTACK, unitIds: [mine.id], targetId: enemy.id });
    sim.step();
    expect(rejected).toEqual([REJECT.BAD_TARGET]);
    expect(mine.order).toBeNull();
  });

  it("getView dushmanning ko'rinmas birligini ko'rsatmaydi, o'zinikini ko'rsatadi", () => {
    const sim = new Simulation({ seed: 1 });
    const u = createUnit(sim.world, 'russia', 'infantry', 600, 900);
    u.effects.hidden = { untilTick: 100 };
    expect(sim.getView('usa').entities.some((e) => e.id === u.id)).toBe(false);
    expect(sim.getView('russia').entities.some((e) => e.id === u.id)).toBe(true);
  });
});

describe('Zirh chegarasi', () => {
  it('ARMOR_MAX 0..1 oralig\'ida', () => {
    expect(ARMOR_MAX).toBeGreaterThan(0);
    expect(ARMOR_MAX).toBeLessThan(1);
  });
});
