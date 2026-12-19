// britain.test.js — Britaniya zonasi (egasi: Salohiddin): config, base va skin qoidaga mosmi va boshqalardan farqlimi.
import { describe, it, expect } from 'vitest';
import config from '../../src/countries/britain/config.js';
import base from '../../src/countries/britain/base.js';
import zona from '../../src/countries/britain/zona.js';
import { drawSpecial } from '../../src/countries/britain/special.js';
import { validateCountry, modifierPoints } from '../../src/sim/balance/validateCountry.js';
import { powerRatio, specialUnitCost, abilityCooldownSeconds } from '../../src/sim/balance/costFormula.js';
import { checkSkin, resolveSkin } from '../../src/view/media/library.js';
import { BALANCE, BASE_RULES, BUILDING_STATS, COUNTRY_IDS } from '../../src/sim/core/constants.js';
import { COUNTRIES } from '../../src/countries/index.js';

describe('Britaniya: config.js', () => {
  it('validatordan xatosiz o\'tadi', () => {
    const res = validateCountry(config, base);
    expect(res.errors).toEqual([]);
    expect(res.ok).toBe(true);
  });

  it('8 ballik byudjet to\'liq ishlatilgan (ortiq emas)', () => {
    let points = 0;
    for (const unit of Object.values(config.modifiers)) {
      for (const [stat, percent] of Object.entries(unit)) points += modifierPoints(stat, percent);
    }
    expect(points).toBe(BALANCE.POINT_BUDGET);
  });

  it('uslub "tez va ayyor": piyoda va tank tezroq, artilleriya joni kamroq', () => {
    expect(config.modifiers.infantry.speed).toBeGreaterThan(0);
    expect(config.modifiers.tank.speed).toBeGreaterThan(0);
    expect(config.modifiers.artillery.hp).toBeLessThan(0);
  });

  it('"Chaqmoq" kuchi ≤ tank × 1.6, tankdan tezroq va narxi formuladan', () => {
    const ratio = powerRatio(config.special);
    expect(ratio).toBeLessThanOrEqual(BALANCE.SPECIAL_POWER_MAX_RATIO);
    expect(ratio).toBeGreaterThan(1.5); // byudjetdan deyarli to'liq foydalanilgan
    expect(config.special.speed).toBeGreaterThan(1.2);
    expect(specialUnitCost(config.special)).toBeGreaterThan(200);
  });

  it('qobiliyat — kamuflyaj, qayta tiklanish 60..120 s', () => {
    expect(config.ability.type).toBe('camouflage');
    const cd = abilityCooldownSeconds(config.ability);
    expect(cd).toBeGreaterThanOrEqual(60);
    expect(cd).toBeLessThanOrEqual(120);
  });
});

describe('Britaniya: base.js', () => {
  it('shtab bitta, boshqa binolar byudjet ichida', () => {
    expect(base.buildings.filter((b) => b.type === 'hq')).toHaveLength(1);
    const cost = base.buildings.filter((b) => b.type !== 'hq').reduce((s, b) => s + BUILDING_STATS[b.type].cost, 0)
      + (base.walls ?? []).length * BUILDING_STATS.wall.cost;
    expect(cost).toBeLessThanOrEqual(BASE_RULES.START_BUILDINGS_BUDGET);
  });

  it('qurish tartibida kazarma, zavod va kamida 2 minora bor', () => {
    const types = base.buildings.map((b) => b.type);
    expect(types).toContain('barracks');
    expect(types).toContain('factory');
    expect(types.filter((t) => t === 'tower').length).toBeGreaterThanOrEqual(2);
  });
});

describe('Britaniya: ko\'rinish (zona.skin)', () => {
  it('kutubxonadagi nomlardan tanlangan (checkSkin toza)', () => {
    expect(checkSkin(zona.skin)).toEqual([]);
  });

  it('kamuflyaj boshqa hech bir davlatda yo\'q; tank — kutubxonadagi "zamonaviy" (#79)', () => {
    const mine = resolveSkin('britain', zona.skin);
    // Salohiddin taklifi #79 (o'qituvchi qarori 2026-12-19): zamonaviy asosiy tank, o'ziyurar gaubitsa va
    // piyoda jangovar mashinasi ko'rinishlari kutubxonaga qo'shildi va Britaniyaga berildi.
    expect(mine.units.tank).toBe('zamonaviy');
    expect(mine.units.artillery).toBe('gaubitsa');
    expect(mine.units.special).toBe('piyoda-mashina');
    for (const id of COUNTRY_IDS) {
      if (id === 'britain') continue;
      const other = resolveSkin(id, COUNTRIES[id].zona?.skin ?? null);
      expect(other.camo).not.toBe(mine.camo);
      // Tank birga bo'yoq bilan: "orta" + jigarrang faqat bizda
      expect(`${other.units.tank}${other.camo}`).not.toBe(`${mine.units.tank}${mine.camo}`);
      // Binolar bo'yalmaydi: kazarma + minora birikmasi ham faqat bizda bo'lsin
      expect(`${other.buildings.barracks}+${other.buildings.tower}`).not.toBe(`${mine.buildings.barracks}+${mine.buildings.tower}`);
    }
  });

  it('zaxira rasm (drawSpecial) faqat ruxsat etilgan chizish funksiyalarini chaqiradi', () => {
    const calls = new Set();
    const g = {};
    for (const fn of ['fillStyle', 'fillRect', 'fillCircle', 'fillTriangle']) g[fn] = () => calls.add(fn);
    drawSpecial(g, { primary: 0xa855f7, secondary: 0x4c1d95 });
    expect(calls.has('fillRect')).toBe(true);
  });
});
