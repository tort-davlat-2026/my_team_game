// Qobiliyatlar: 5 shablon, qayta tiklanish, ta'sirlar muddati (TZ "Qobiliyatlar", kontrakt §4.1, §7).
import { describe, it, expect } from 'vitest';
import { REJECT } from '../../src/sim/core/Commands.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { useAbility, updateAbilities } from '../../src/sim/economy/Abilities.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { abilityCooldownSeconds } from '../../src/sim/balance/costFormula.js';
import { TILE_SIZE, TICKS_PER_SECOND, ABILITY_TEMPLATES, ABILITY_MIN_COOLDOWN_SECONDS, UNIT_CAP } from '../../src/sim/core/constants.js';
import { makeSim, hqOf, collect } from './helpers.js';

/** Davlatga shu qobiliyatni beradi (config nusxasi). */
function withAbility(world, owner, ability) {
  world.countries[owner].config = { ...world.countries[owner].config, ability };
}

/** Ta'sirlar muddati va zarbalar uchun tikni qo'lda suramiz (boshqa tizimlarsiz). */
function tickTo(world, t) {
  world.tick = t;
  updateAbilities(world);
}

describe('Havo zarbasi (airStrike)', () => {
  it('3 s dan keyin radius ichidagi DUSHMANga zarar; qayta tiklanish; abilityUsed', () => {
    const sim = makeSim();
    const w = sim.world;
    const used = collect(sim, EVENTS.ABILITY_USED);
    withAbility(w, 'usa', { type: 'airStrike', radius: 3, damage: 180 });
    const enemy = createUnit(w, 'russia', 'tank', 1000, 1000);
    const own = createUnit(w, 'usa', 'tank', 1000 + TILE_SIZE, 1000);
    const far = createUnit(w, 'russia', 'tank', 1000 + 5 * TILE_SIZE, 1000);
    expect(useAbility(w, 'usa', 1000, 1000)).toEqual({ ok: true });
    expect(used[0]).toMatchObject({ owner: 'usa', ability: 'airStrike', x: 1000, y: 1000 });
    expect(w.countries.usa.abilityCooldown).toBe(abilityCooldownSeconds({ type: 'airStrike', radius: 3, damage: 180 }) * TICKS_PER_SECOND);
    expect(w.countries.usa.abilityCooldown).toBeGreaterThanOrEqual(ABILITY_MIN_COOLDOWN_SECONDS * TICKS_PER_SECOND);
    const delay = ABILITY_TEMPLATES.airStrike.delaySeconds * TICKS_PER_SECOND;
    tickTo(w, delay - 1);
    expect(enemy.hp).toBe(enemy.maxHp);
    tickTo(w, delay);
    expect(enemy.hp).toBe(enemy.maxHp - 180);
    expect(enemy.lastAttackerOwner).toBe('usa');
    expect(own.hp).toBe(own.maxHp);
    expect(far.hp).toBe(far.maxHp);
    expect(useAbility(w, 'usa', 0, 0).reason).toBe(REJECT.ABILITY_COOLDOWN);
  });

  it('qayta tiklanish har tik kamayadi va 0 da yana ishlaydi', () => {
    const sim = makeSim();
    const w = sim.world;
    withAbility(w, 'usa', { type: 'airStrike', radius: 2, damage: 100 });
    useAbility(w, 'usa', 0, 0);
    const cd = w.countries.usa.abilityCooldown;
    for (let i = 1; i <= cd; i++) tickTo(w, i);
    expect(w.countries.usa.abilityCooldown).toBe(0);
    expect(useAbility(w, 'usa', 0, 0).ok).toBe(true);
  });
});

describe('Muzlatish (freeze)', () => {
  it('dushmanni sekinlashtiradi (factor = 1 − slow%), muddat o\'tgach ta\'sir o\'chadi', () => {
    const sim = makeSim();
    const w = sim.world;
    withAbility(w, 'usa', { type: 'freeze', radius: 3, slow: 40, duration: 5 });
    const enemy = createUnit(w, 'russia', 'infantry', 2000, 2000);
    const own = createUnit(w, 'usa', 'infantry', 2000, 2000);
    useAbility(w, 'usa', 2000, 2000);
    expect(enemy.effects.slow).toEqual({ factor: 0.6, untilTick: 5 * TICKS_PER_SECOND });
    expect(own.effects.slow).toBeUndefined();
    tickTo(w, 5 * TICKS_PER_SECOND - 1);
    expect(enemy.effects.slow).toBeDefined();
    tickTo(w, 5 * TICKS_PER_SECOND);
    expect(enemy.effects.slow).toBeUndefined();
  });
});

describe('Kamuflyaj (camouflage)', () => {
  it('nuqtaga eng yaqin `units` ta o\'z birligi ko\'rinmas bo\'ladi', () => {
    const sim = makeSim();
    const w = sim.world;
    withAbility(w, 'usa', { type: 'camouflage', units: 5, duration: 8 });
    const units = [];
    for (let i = 0; i < 7; i++) units.push(createUnit(w, 'usa', 'infantry', 1000 + i * TILE_SIZE, 1000));
    useAbility(w, 'usa', 1000, 1000);
    expect(units.slice(0, 5).every((u) => u.effects.hidden?.untilTick === 8 * TICKS_PER_SECOND)).toBe(true);
    expect(units.slice(5).every((u) => !u.effects.hidden)).toBe(true);
  });
});

describe('Safarbarlik (mobilize)', () => {
  it('shtab yonida bepul piyoda, (x,y) ga yo\'l oladi; 60 chegarasidan oshmaydi', () => {
    const sim = makeSim();
    const w = sim.world;
    withAbility(w, 'usa', { type: 'mobilize', soldiers: 6 });
    const m0 = w.countries.usa.money;
    const created = collect(sim, EVENTS.UNIT_CREATED);
    expect(useAbility(w, 'usa', 1500, 1500).ok).toBe(true);
    expect(created).toHaveLength(6);
    expect(w.countries.usa.money).toBe(m0);
    const hq = hqOf(w, 'usa');
    for (const e of created) {
      const u = w.getEntity(e.unitId);
      expect(u.type).toBe('infantry');
      expect(u.order).toEqual({ type: 'move', x: 1500, y: 1500 });
      expect(Math.hypot(u.x - hq.x, u.y - hq.y) / TILE_SIZE).toBeLessThan(10);
    }

    const sim2 = makeSim();
    const w2 = sim2.world;
    withAbility(w2, 'usa', { type: 'mobilize', soldiers: 10 });
    for (let i = 0; i < UNIT_CAP - 3; i++) createUnit(w2, 'usa', 'infantry', 50, 50);
    useAbility(w2, 'usa', 0, 0);
    expect(w2.unitsOf('usa')).toHaveLength(UNIT_CAP);
  });
});

describe('Mustahkam mudofaa (fortify)', () => {
  it('binolarni repair% ga ta\'mirlaydi va 10 s zirh beradi', () => {
    const sim = makeSim();
    const w = sim.world;
    withAbility(w, 'usa', { type: 'fortify', repair: 30, armor: 25 });
    const hq = hqOf(w, 'usa');
    hq.hp = hq.maxHp * 0.5;
    useAbility(w, 'usa', hq.x, hq.y);
    expect(hq.hp).toBeCloseTo(hq.maxHp * 0.8, 6);
    const until = ABILITY_TEMPLATES.fortify.duration * TICKS_PER_SECOND;
    expect(hq.effects.armor).toEqual({ bonus: 0.25, untilTick: until });
    // Zirh havo zarbasi zararini kamaytiradi
    withAbility(w, 'russia', { type: 'airStrike', radius: 2, damage: 200 });
    useAbility(w, 'russia', hq.x, hq.y);
    const before = hq.hp;
    tickTo(w, ABILITY_TEMPLATES.airStrike.delaySeconds * TICKS_PER_SECOND);
    expect(before - hq.hp).toBeCloseTo(200 * 0.75, 6);
    tickTo(w, until);
    expect(hq.effects.armor).toBeUndefined();
  });
});
