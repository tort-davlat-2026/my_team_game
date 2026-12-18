// Balans yadrosi: validateCountry va costFormula (TZ "Balans tizimi", kontrakt §8.3, §9).
import { describe, it, expect } from 'vitest';
import { validateCountry, modifierPoints } from '../../src/sim/balance/validateCountry.js';
import { powerRatio, specialUnitCost, abilityCooldownSeconds } from '../../src/sim/balance/costFormula.js';
import { COUNTRIES, TEMPLATE_COUNTRY } from '../../src/countries/index.js';
import { UNIT_STATS, BALANCE, ABILITY_MIN_COOLDOWN_SECONDS } from '../../src/sim/core/constants.js';

const tpl = TEMPLATE_COUNTRY;
/** Namuna nusxasi + o'zgarish. */
const cfg = (patch) => ({ ...tpl.config, ...patch });
const errorsOf = (config, base = tpl.base) => validateCountry(config, base).errors;

describe('Hamma davlat va namuna qoidaga mos', () => {
  for (const [id, c] of [...Object.entries(COUNTRIES), ['template', tpl]]) {
    it(id, () => expect(validateCountry(c.config, c.base)).toEqual({ ok: true, errors: [] }));
  }
});

describe('config.js: ball byudjeti va modifierlar', () => {
  it('foydali +5% = +1, narx −5% = +1, zararli = −1', () => {
    expect(modifierPoints('hp', 20)).toBe(4);
    expect(modifierPoints('cost', -10)).toBe(2);
    expect(modifierPoints('cost', 15)).toBe(-3);
    expect(modifierPoints('speed', -10)).toBe(-2);
  });

  it('8 balldan oshsa — xato', () => {
    const modifiers = { tank: { hp: 20, damage: 20 }, infantry: { cost: -5 } }; // 4 + 4 + 1 = 9
    expect(errorsOf(cfg({ modifiers }))).toContain('ball byudjeti oshib ketdi: 9 > 8');
  });

  it('chegaradan tashqari, 5 ga karrali emas, noma\'lum birlik/ko\'rsatkich — xato', () => {
    const e = errorsOf(cfg({ modifiers: { tank: { hp: 25, speed: 7, armor: 5 }, special: { hp: 5 } } }));
    expect(e.some((x) => x.includes('modifiers.tank.hp = 25%'))).toBe(true);
    expect(e.some((x) => x.includes('modifiers.tank.speed = 7%') && x.includes('karrali'))).toBe(true);
    expect(e.some((x) => x.startsWith('modifiers.tank.armor'))).toBe(true);
    expect(e.some((x) => x.startsWith('modifiers.special'))).toBe(true);
  });

  it("noto'g'ri id, rang, emblem", () => {
    const e = errorsOf(cfg({ id: 'france', colors: { primary: 'red', secondary: '#000000' }, emblem: 'eagle' }));
    expect(e.some((x) => x.startsWith("id 'france'"))).toBe(true);
    expect(e.some((x) => x.startsWith('colors.primary'))).toBe(true);
    expect(e.some((x) => x.startsWith("emblem 'eagle'"))).toBe(true);
  });
});

describe('Maxsus birlik', () => {
  it('kuch 1.6 × tankdan oshsa — xato', () => {
    const special = { ...tpl.config.special, hp: 2000, damage: 100 };
    expect(errorsOf(cfg({ special })).some((x) => x.startsWith('maxsus birlik juda kuchli'))).toBe(true);
  });

  it("archetype, producedAt, musbat sonlar, minRange < range", () => {
    const special = { ...tpl.config.special, archetype: 'air', producedAt: 'hq', speed: 0, minRange: 9, range: 5 };
    const e = errorsOf(cfg({ special }));
    expect(e.some((x) => x.startsWith('special.archetype'))).toBe(true);
    expect(e.some((x) => x.startsWith('special.producedAt'))).toBe(true);
    expect(e.some((x) => x.startsWith('special.speed'))).toBe(true);
    expect(e.some((x) => x.startsWith('special.minRange'))).toBe(true);
  });
});

describe('Qobiliyat', () => {
  it('parametr oraliqdan tashqarida yoki yetishmasa — xato', () => {
    expect(errorsOf(cfg({ ability: { type: 'airStrike', radius: 5, damage: 100 } })))
      .toContain('ability.radius = 5: airStrike uchun 2..4 oralig\'ida');
    expect(errorsOf(cfg({ ability: { type: 'freeze', radius: 4, slow: 40 } })).some((x) => x.startsWith('ability.duration'))).toBe(true);
  });

  it("shablonda yo'q parametr va noma'lum tur — xato", () => {
    expect(errorsOf(cfg({ ability: { type: 'mobilize', soldiers: 6, tanks: 2 } })).some((x) => x.startsWith('ability.tanks'))).toBe(true);
    expect(errorsOf(cfg({ ability: { type: 'nuke' } })).some((x) => x.startsWith("ability.type 'nuke'"))).toBe(true);
  });
});

describe('base.js', () => {
  const hq = { type: 'hq', tx: 5, ty: 5 };
  /** 2..13 to'rtburchak devor; gates — ochiq qoladigan plitkalar. */
  const ring = (gates) => {
    const open = new Set(gates.map(([x, y]) => `${x},${y}`));
    const walls = [];
    for (let i = 2; i <= 13; i++) {
      for (const [x, y] of [[i, 2], [i, 13], [2, i], [13, i]]) {
        const k = `${x},${y}`;
        if (!open.has(k) && !walls.some(([a, b]) => a === x && b === y)) walls.push([x, y]);
      }
    }
    return walls;
  };
  const EAST = [[13, 7], [13, 8], [13, 9]];
  const SOUTH = [[7, 13], [8, 13], [9, 13]];
  const gateError = (base) => errorsOf(tpl.config, base).some((x) => x.startsWith('markazga kamida'));

  it('2 ta 3 plitkalik darvoza — mos; 1 ta yoki hech — xato', () => {
    expect(gateError({ buildings: [hq], walls: ring([...EAST, ...SOUTH]) })).toBe(false);
    expect(gateError({ buildings: [hq], walls: ring(EAST) })).toBe(true);
    expect(gateError({ buildings: [hq], walls: ring([]) })).toBe(true);
  });

  it('darvoza 2 plitka keng bo\'lsa — hisob emas', () => {
    expect(gateError({ buildings: [hq], walls: ring([...EAST, [7, 13], [8, 13]]) })).toBe(true);
  });

  it('devorsiz ochiq baza — mos', () => {
    expect(gateError({ buildings: [hq], walls: [] })).toBe(false);
  });

  it('shtab aynan 1 ta; ustma-ust; zonadan tashqari; byudjet', () => {
    const e1 = errorsOf(tpl.config, { buildings: [hq, { type: 'hq', tx: 15, ty: 15 }], walls: [] });
    expect(e1.some((x) => x.startsWith('shtab aynan 1 ta'))).toBe(true);
    const e2 = errorsOf(tpl.config, { buildings: [hq, { type: 'tower', tx: 6, ty: 6 }], walls: [] });
    expect(e2.some((x) => x.includes('ustma-ust'))).toBe(true);
    const e3 = errorsOf(tpl.config, { buildings: [hq, { type: 'factory', tx: 22, ty: 0 }], walls: [] });
    expect(e3.some((x) => x.includes('zonadan chiqib ketgan'))).toBe(true);
    const many = [hq, { type: 'factory', tx: 12, ty: 0 }, { type: 'factory', tx: 17, ty: 0 }, { type: 'factory', tx: 12, ty: 10 }];
    const e4 = errorsOf(tpl.config, { buildings: many, walls: [] });
    expect(e4.some((x) => x.startsWith("boshlang'ich binolar narxi 900"))).toBe(true);
  });
});

describe('costFormula', () => {
  it('tank = 1, narxi tank narxi', () => {
    expect(powerRatio(UNIT_STATS.tank)).toBeCloseTo(1, 10);
    expect(specialUnitCost(UNIT_STATS.tank)).toBe(UNIT_STATS.tank.cost);
  });

  it('splash kuchni oshiradi, minRange kamaytiradi; artilleriya ≈ tank', () => {
    const base = { ...UNIT_STATS.tank };
    expect(powerRatio({ ...base, splash: 1 })).toBeCloseTo(1 + BALANCE.SPLASH_POWER_PER_TILE, 10);
    expect(powerRatio({ ...base, minRange: 2 })).toBeCloseTo(1 - 2 * BALANCE.MIN_RANGE_POWER_PER_TILE, 10);
    expect(powerRatio(UNIT_STATS.artillery)).toBeGreaterThan(0.9);
    expect(powerRatio(UNIT_STATS.artillery)).toBeLessThan(1.1);
  });

  it('narx COST_ROUND ga karrali va kuch bilan o\'sadi', () => {
    const weak = specialUnitCost({ ...UNIT_STATS.tank, hp: 300 });
    const strong = specialUnitCost({ ...UNIT_STATS.tank, hp: 700 });
    expect(weak % BALANCE.COST_ROUND).toBe(0);
    expect(strong).toBeGreaterThan(weak);
  });

  it('qobiliyat tiklanishi: eng kuchsiz — 60 s, eng kuchli — 120 s, o\'rtasi — orasida', () => {
    expect(abilityCooldownSeconds({ type: 'airStrike', radius: 2, damage: 100 })).toBe(ABILITY_MIN_COOLDOWN_SECONDS);
    expect(abilityCooldownSeconds({ type: 'airStrike', radius: 4, damage: 250 })).toBe(2 * ABILITY_MIN_COOLDOWN_SECONDS);
    const mid = abilityCooldownSeconds({ type: 'freeze', radius: 4, slow: 45, duration: 7 });
    expect(mid).toBeGreaterThan(ABILITY_MIN_COOLDOWN_SECONDS);
    expect(mid).toBeLessThan(2 * ABILITY_MIN_COOLDOWN_SECONDS);
    expect(abilityCooldownSeconds({ type: 'mobilize', soldiers: 4 })).toBe(ABILITY_MIN_COOLDOWN_SECONDS);
  });
});
