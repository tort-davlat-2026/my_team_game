// Kontrakt testi: CONTRACTS.md dagi eksportlar bor va to'g'ri shaklda.
// Stub'ni almashtirganda shu test o'tishi SHART (nom yoki parametr soni o'zgarmasin).
import { describe, it, expect } from 'vitest';
import * as Unit from '../src/sim/units/Unit.js';
import * as Pathfinding from '../src/sim/units/Pathfinding.js';
import * as Combat from '../src/sim/units/Combat.js';
import * as Projectile from '../src/sim/units/Projectile.js';
import * as unitTypes from '../src/sim/units/unitTypes.js';
import * as Economy from '../src/sim/economy/Economy.js';
import * as Building from '../src/sim/economy/Building.js';
import * as buildingTypes from '../src/sim/economy/buildingTypes.js';
import * as Abilities from '../src/sim/economy/Abilities.js';
import * as validate from '../src/sim/balance/validateCountry.js';
import * as costFormula from '../src/sim/balance/costFormula.js';
import { AIController } from '../src/sim/ai/AIController.js';
import { COUNTRIES, TEMPLATE_COUNTRY } from '../src/countries/index.js';
import { COUNTRY_IDS, BASE_SIZE, BUILDING_STATS, EMBLEMS, ABILITY_TYPES } from '../src/sim/core/constants.js';

const fns = [
  [Unit, 'createUnit', 5], [Unit, 'updateMovement', 1],
  [Pathfinding, 'findPath', 3], [Combat, 'updateCombat', 1], [Projectile, 'updateProjectiles', 1],
  [unitTypes, 'getUnitStats', 3],
  [Economy, 'updateEconomy', 1],
  [Building, 'createBuilding', 5], [Building, 'placeBuilding', 5], [Building, 'queueUnit', 4],
  [Building, 'cancelUnit', 4], [Building, 'updateProduction', 1],
  [buildingTypes, 'getBuildingStats', 1],
  [Abilities, 'useAbility', 4], [Abilities, 'updateAbilities', 1],
  [validate, 'validateCountry', 2],
  [costFormula, 'powerRatio', 1], [costFormula, 'specialUnitCost', 1], [costFormula, 'abilityCooldownSeconds', 1],
];

describe('Kontrakt: modul funksiyalari', () => {
  it.each(fns.map(([m, name, n]) => [name, m, n]))('%s eksport qilingan va parametrlari to\'g\'ri', (name, mod, n) => {
    expect(typeof mod[name]).toBe('function');
    // createBuilding da completed ixtiyoriy (standart qiymatli) — length 5 dan kam bo'lishi mumkin
    expect(mod[name].length).toBeLessThanOrEqual(n);
  });

  it('AIController: constructor(countryId, personality, difficulty) va onTick(view) → massiv', () => {
    const ai = new AIController('usa', COUNTRIES.usa.config.aiPersonality, 'easy');
    expect(ai.countryId).toBe('usa');
    expect(Array.isArray(ai.onTick({ tick: 0, entities: [], countries: {}, wells: [] }))).toBe(true);
  });

  it("findPath massiv yoki null qaytaradi (null — yo'l yo'q)", () => {
    const r = Pathfinding.findPath({ passable: () => false }, { tx: 0, ty: 0 }, { tx: 1, ty: 1 });
    expect(r === null || Array.isArray(r)).toBe(true);
  });
});

describe('Kontrakt: davlatlar sxemasi', () => {
  const all = [...COUNTRY_IDS.map((id) => [id, COUNTRIES[id]]), ['_template', TEMPLATE_COUNTRY]];

  it('4 davlat qotirilgan va id lar mos', () => {
    expect(Object.keys(COUNTRIES)).toEqual(COUNTRY_IDS);
    for (const id of COUNTRY_IDS) expect(COUNTRIES[id].config.id).toBe(id);
  });

  it.each(all)('%s: config, base, drawSpecial shakli', (_id, c) => {
    const { config, base, drawSpecial } = c;
    expect(typeof config.name).toBe('string');
    expect(config.colors.primary).toMatch(/^#[0-9a-f]{6}$/i);
    expect(config.colors.secondary).toMatch(/^#[0-9a-f]{6}$/i);
    expect(EMBLEMS).toContain(config.emblem);
    expect(ABILITY_TYPES).toContain(config.ability.type);
    expect(config.special).toMatchObject({ archetype: expect.any(String), producedAt: expect.any(String) });
    expect(config.aiPersonality.preferredUnits).toBeInstanceOf(Array);
    expect(typeof drawSpecial).toBe('function');
    // Bazadagi barcha binolar 0..23 ichida
    for (const b of base.buildings) {
      const s = BUILDING_STATS[b.type];
      expect(s).toBeDefined();
      expect(b.tx).toBeGreaterThanOrEqual(0);
      expect(b.ty).toBeGreaterThanOrEqual(0);
      expect(b.tx + s.w).toBeLessThanOrEqual(BASE_SIZE);
      expect(b.ty + s.h).toBeLessThanOrEqual(BASE_SIZE);
    }
    for (const [x, y] of base.walls) {
      expect(x >= 0 && y >= 0 && x < BASE_SIZE && y < BASE_SIZE).toBe(true);
    }
  });

  it.each(all)('%s: drawSpecial faqat ruxsat etilgan metodlarni chaqiradi', (_id, c) => {
    const allowed = new Set(['fillStyle', 'fillRect', 'fillCircle', 'fillTriangle']);
    const called = new Set();
    const g = new Proxy({}, { get: (_t, prop) => { called.add(prop); return () => {}; } });
    c.drawSpecial(g, { primary: 0xffffff, secondary: 0 });
    for (const m of called) expect(allowed.has(m)).toBe(true);
  });
});
