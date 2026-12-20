// Reaktiv samolyot parvozi (qonun 02, 15-band; o'qituvchi qarori 2026-12-18):
// to'xtamaydi, nishonga o'tish bilan zarba beradi, o'q-dori tugasa aerodromga qo'nib to'ldiradi.
import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { COMMANDS } from '../../src/sim/core/Commands.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { createBuilding } from '../../src/sim/economy/Building.js';
import { JET, TILE_SIZE, UNIT_STATS, ARSENAL } from '../../src/sim/core/constants.js';

/** Germaniya Aviazavodi, undan 6 plitka narida samolyot va 20 plitka narida "o'lmas" dushman tanki. */
function scene(seed = 5) {
  const sim = new Simulation({ seed });
  const w = sim.world;
  const home = w.grid.baseOrigin('germany');
  const pad = createBuilding(w, 'germany', 'techCenter', home.tx + 4, home.ty + 10, true);
  const jet = createUnit(w, 'germany', 'typhoon', pad.x + 6 * TILE_SIZE, pad.y);
  const tank = createUnit(w, 'usa', 'tank', pad.x + 20 * TILE_SIZE, pad.y + 6 * TILE_SIZE);
  tank.hp = tank.maxHp = 1e6;
  tank.damage = 0; // samolyotni urmasin — faqat parvozni tekshiramiz
  return { sim, w, pad, jet, tank };
}

/** Holatlar ketma-ketligi (bir xil holat takrorlanmaydi). */
function run(sim, jet, ticks) {
  const modes = [];
  for (let i = 0; i < ticks; i++) {
    sim.step();
    if (modes[modes.length - 1] !== jet.flight.mode) modes.push(jet.flight.mode);
  }
  return modes;
}

describe('Reaktiv samolyot: turlari', () => {
  it('Typhoon va arsenaldagi qiruvchi/bombardimonchilar reaktiv, CH-53 vertolyot emas', () => {
    expect(UNIT_STATS.typhoon.jet).toBe(true);
    for (const id of ['f22', 'f35', 'su57', 'j20', 'b21']) expect(ARSENAL[id].jet, id).toBe(true);
    expect(UNIT_STATS.ch53.jet).toBeFalsy();
  });

  it('yangi samolyotda parvoz holati bor, oddiy birlikda yo\'q', () => {
    const { w, jet } = scene();
    expect(jet.flight).toMatchObject({ mode: 'cruise', passShots: 0 });
    expect(jet.ammo).toBe(JET.AMMO); // magazin — unit.ammo (J-3)
    expect(createUnit(w, 'germany', 'tank', 100, 100).flight).toBe(null);
  });
});

describe('Reaktiv samolyot: parvoz', () => {
  it('buyruqsiz to\'xtamaydi — o\'z nuqtasi atrofida aylanadi', () => {
    const { sim, jet } = scene();
    const tankFar = sim.world.unitsOf('usa').find((u) => u.type === 'tank');
    sim.world.removeEntity(tankFar.id);
    const ax = jet.flight.anchorX;
    const ay = jet.flight.anchorY;
    let maxR = 0;
    for (let i = 0; i < 200; i++) {
      const before = { x: jet.x, y: jet.y };
      sim.step();
      expect(Math.hypot(jet.x - before.x, jet.y - before.y)).toBeGreaterThan(0); // har tik uchadi
      if (i > 60) maxR = Math.max(maxR, Math.hypot(jet.x - ax, jet.y - ay));
    }
    expect(maxR).toBeLessThan((JET.ORBIT_TILES + 2) * TILE_SIZE);
  });

  it('nishonga o\'tish qiladi: bir o\'tishda ko\'pi bilan SHOTS_PER_PASS, keyin o\'tib ketib qaytadi', () => {
    const { sim, jet, tank } = scene();
    sim.issueCommand('germany', { type: COMMANDS.ATTACK_MOVE, unitIds: [jet.id], x: tank.x, y: tank.y });
    let maxPass = 0;
    const modes = [];
    for (let i = 0; i < 80; i++) {
      sim.step();
      maxPass = Math.max(maxPass, jet.flight.passShots);
      if (modes[modes.length - 1] !== jet.flight.mode) modes.push(jet.flight.mode);
    }
    expect(maxPass).toBe(JET.SHOTS_PER_PASS);
    expect(modes.slice(0, 3)).toEqual(['cruise', 'extend', 'cruise']);
    expect(tank.hp).toBeLessThan(tank.maxHp);
  });

  it('o\'q-dori tugasa aerodromga qo\'nadi, to\'ldiradi va yana uchadi', () => {
    const { sim, jet, tank, pad } = scene();
    sim.issueCommand('germany', { type: COMMANDS.ATTACK_MOVE, unitIds: [jet.id], x: tank.x, y: tank.y });
    const modes = run(sim, jet, 400);
    expect(modes).toEqual(expect.arrayContaining(['rtb', 'rearm']));
    expect(modes.indexOf('rearm')).toBeGreaterThan(modes.indexOf('rtb'));
    // Qo'ngandan keyin yana parvozga chiqdi, o'q-dori to'la bo'lgan
    expect(modes.lastIndexOf('cruise')).toBeGreaterThan(modes.indexOf('rearm'));
    expect(tank.maxHp - tank.hp).toBeGreaterThan(0);
    expect(pad.hp).toBeGreaterThan(0);
  });

  it('aerodrom bo\'lmasa — o\'q-dorisiz aylanib kutadi, otmaydi', () => {
    const { sim, jet, tank, pad } = scene();
    sim.world.removeEntity(pad.id);
    sim.issueCommand('germany', { type: COMMANDS.ATTACK_MOVE, unitIds: [jet.id], x: tank.x, y: tank.y });
    run(sim, jet, 300);
    expect(jet.ammo).toBe(0);
    expect(jet.flight.mode).toBe('rtb');
    const hp = tank.hp;
    run(sim, jet, 50);
    expect(tank.hp).toBe(hp);
  });

  it('bitta aerodromda ko\'pi bilan PAD_SLOTS samolyot qo\'nadi', () => {
    const { sim, w, pad, tank } = scene();
    const jets = [];
    for (let i = 0; i < JET.PAD_SLOTS + 2; i++) {
      const j = createUnit(w, 'germany', 'typhoon', pad.x, pad.y + (i + 2) * TILE_SIZE);
      j.ammo = 0; // hammasi darhol qo'nishga
      jets.push(j);
    }
    let maxLanded = 0;
    for (let i = 0; i < 200; i++) {
      sim.step();
      const landed = jets.filter((j) => j.flight.mode === 'rearm' && j.flight.padId === pad.id);
      maxLanded = Math.max(maxLanded, landed.length);
      expect(new Set(landed.map((j) => j.flight.slot)).size).toBe(landed.length); // o'rinlar takrorlanmaydi
    }
    expect(maxLanded).toBe(JET.PAD_SLOTS);
    expect(tank.hp).toBe(tank.maxHp);
  });

  it('determinik: bir xil urug\' — bir xil parvoz', () => {
    const trace = () => {
      const { sim, jet, tank } = scene(11);
      sim.issueCommand('germany', { type: COMMANDS.ATTACK_MOVE, unitIds: [jet.id], x: tank.x, y: tank.y });
      run(sim, jet, 300);
      return [jet.x, jet.y, jet.angle, jet.flight.mode, jet.ammo, tank.hp].join('|');
    };
    expect(trace()).toBe(trace());
  });
});
