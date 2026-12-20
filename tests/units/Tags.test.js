// Tags.test.js — birlik teglari (manba-kod R-1; Generals KindOf analogi)
import { it, expect } from 'vitest';
import { UNIT_TAGS, UNIT_TAG_NAMES, UNIT_TYPES, hasTag } from '../../src/sim/core/constants.js';
import { getUnitStats } from '../../src/sim/units/unitTypes.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { damageMultiplier } from '../../src/sim/units/Combat.js';
import { makeSim } from '../economy/helpers.js';

it('har standart turning teglari bor va faqat ro\'yxatdagi nomlardan', () => {
  for (const type of UNIT_TYPES) {
    if (type === 'special') continue; // davlat sozlamasidan
    expect(UNIT_TAGS[type], type).toBeTruthy();
    for (const t of UNIT_TAGS[type]) expect(UNIT_TAG_NAMES, `${type}: ${t}`).toContain(t);
  }
  expect(UNIT_TAGS.infantry).toEqual(expect.arrayContaining(['infantry', 'capturer', 'garrison']));
  expect(UNIT_TAGS.rocket).toEqual(expect.arrayContaining(['infantry', 'garrison']));
  expect(UNIT_TAGS.rocket).not.toContain('capturer');
  expect(UNIT_TAGS.tank).toEqual(expect.arrayContaining(['vehicle', 'heavy', 'crusher']));
  expect(UNIT_TAGS.builder).toEqual(expect.arrayContaining(['worker', 'builder']));
  expect(UNIT_TAGS.collector).toEqual(expect.arrayContaining(['worker', 'harvester']));
  expect(UNIT_TAGS.fighter).toEqual(expect.arrayContaining(['air', 'jet']));
  expect(UNIT_TAGS.ship).toEqual(expect.arrayContaining(['naval', 'heavy']));
  expect(UNIT_TAGS.submarine).toContain('submarine');
  expect(UNIT_TAGS.abrams).toEqual(expect.arrayContaining(['heavy', 'crusher']));
  expect(hasTag('zenit', 'heavy')).toBe(false);
});

it('maxsus birlik teglari sozlamadan: hero, heavy, archetype; birlikda tags maydoni', () => {
  const sim = makeSim();
  const w = sim.world;
  const s = getUnitStats(w, 'usa', 'special');
  expect(s.tags).toEqual(expect.arrayContaining(['hero', 'heavy', w.countries.usa.config.special.archetype]));
  expect(s.tags).not.toContain('garrison');
  const u = createUnit(w, 'usa', 'tank', 100, 100);
  expect(u.tags).toBe(UNIT_TAGS.tank);
  expect(hasTag(u, 'crusher')).toBe(true);
  expect(u.crusher).toBe(2);
  const hq = w.buildingsOf('usa')[0];
  expect(hasTag(hq, 'heavy')).toBe(false);
});

it('zirh turi tegdan: heavy → tank qatori, boshqa texnika → yengil', () => {
  const sim = makeSim();
  const w = sim.world;
  const tank = createUnit(w, 'russia', 'tank', 100, 100);
  const zenit = createUnit(w, 'russia', 'zenit', 100, 100);
  const infantry = createUnit(w, 'russia', 'infantry', 100, 100);
  // Piyoda o'qi (bullet): tankka 0,25, yengil texnikaga 0,5, piyodaga 1
  expect(damageMultiplier(w, 'usa', 'infantry', tank)).toBe(0.25);
  expect(damageMultiplier(w, 'usa', 'infantry', zenit)).toBe(0.5);
  expect(damageMultiplier(w, 'usa', 'infantry', infantry)).toBe(1);
});
