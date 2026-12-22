// Qobiliyatlar: 5 shablon, qayta tiklanish, ta'sirlar muddati (TZ "Qobiliyatlar", kontrakt §4.1, §7).
import { describe, it, expect } from 'vitest';
import { REJECT } from '../../src/sim/core/Commands.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { useAbility, updateAbilities, detectHidden } from '../../src/sim/economy/Abilities.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { createBuilding } from '../../src/sim/economy/Building.js';
import { updateCombat } from '../../src/sim/units/Combat.js';
import { abilityCooldownSeconds } from '../../src/sim/balance/costFormula.js';
import { TILE_SIZE, TICKS_PER_SECOND, ABILITY_TEMPLATES, ABILITY_MIN_COOLDOWN_SECONDS, UNIT_CAP, CAMOUFLAGE_BREAK, FOG } from '../../src/sim/core/constants.js';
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
    const enemy = createUnit(w, 'russia', 'tank', 2000, 2000);
    const own = createUnit(w, 'usa', 'tank', 2000, 2000);
    useAbility(w, 'usa', 2000, 2000);
    expect(enemy.effects.slow).toEqual({ factor: 0.6, untilTick: 5 * TICKS_PER_SECOND });
    expect(own.effects.slow).toBeUndefined();
    tickTo(w, 5 * TICKS_PER_SECOND - 1);
    expect(enemy.effects.slow).toBeDefined();
    tickTo(w, 5 * TICKS_PER_SECOND);
    expect(enemy.effects.slow).toBeUndefined();
  });
});

describe('Muzlatish — EMP naqshi (ABILITY_TEMPLATES.freeze.affects)', () => {
  it("piyodaga ta'sir qilmaydi, havodagi reaktivni yiqitadi (o'ldirgan — ishlatgan davlat)", () => {
    const sim = makeSim();
    const w = sim.world;
    withAbility(w, 'usa', { type: 'freeze', radius: 3, slow: 40, duration: 5 });
    const inf = createUnit(w, 'russia', 'infantry', 2000, 2000);
    const jet = createUnit(w, 'russia', 'fighter', 2000, 2000);
    const tank = createUnit(w, 'russia', 'tank', 2000, 2000);
    expect(ABILITY_TEMPLATES.freeze.affects).toEqual({ infantry: false, jet: 'kill' });
    useAbility(w, 'usa', 2000, 2000);
    expect(inf.effects.slow).toBeUndefined();
    expect(jet.hp).toBe(0);
    expect(jet.lastAttackerOwner).toBe('usa');
    expect(tank.effects.slow).toBeDefined();
  });
});

describe('Kamuflyaj (camouflage)', () => {
  it("yaqinda otgan yoki zarar olgan birlik recloakSeconds ichida yashirinmaydi, keyin yashirinadi", () => {
    const sim = makeSim();
    const w = sim.world;
    withAbility(w, 'usa', { type: 'camouflage', units: 2, duration: 8 });
    const shooter = createUnit(w, 'usa', 'infantry', 1000, 1000);
    const hurt = createUnit(w, 'usa', 'infantry', 1000 + TILE_SIZE, 1000);
    const calm = createUnit(w, 'usa', 'infantry', 1000 + 2 * TILE_SIZE, 1000);
    const far = createUnit(w, 'usa', 'infantry', 1000 + 3 * TILE_SIZE, 1000);
    const recloak = CAMOUFLAGE_BREAK.recloakSeconds * TICKS_PER_SECOND;
    shooter.exposedUntilTick = w.tick + recloak; // Combat.fire shunday yozadi
    hurt.exposedUntilTick = w.tick + recloak; // Combat.applyDamage shunday yozadi
    useAbility(w, 'usa', 1000, 1000);
    expect(shooter.effects.hidden).toBeUndefined();
    expect(hurt.effects.hidden).toBeUndefined();
    expect(calm.effects.hidden).toBeDefined();
    expect(far.effects.hidden).toBeDefined();
    // Muddat o'tdi — endi yashirinadi
    w.countries.usa.abilityCooldown = 0;
    tickTo(w, recloak);
    useAbility(w, 'usa', 1000, 1000);
    expect(shooter.effects.hidden).toBeDefined();
  });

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

/** Minora uchun bo'sh plitka (ko'l/o'rmon/baza bo'lmagan joy), atrofida 12 plitka joy bilan. */
function freeTowerSpot(world) {
  for (let ty = 12; ty < world.grid.height - 14; ty++) {
    for (let tx = 12; tx < world.grid.width - 14; tx++) {
      if (world.grid.isAreaFree(tx, ty, 1, 1)) return { tx, ty };
    }
  }
  throw new Error("bo'sh plitka topilmadi");
}

describe("Kamuflyajni buzish (qonun 02, 10-band; #81)", () => {
  it("otish ko'rinmaslikni buzadi", () => {
    const sim = makeSim();
    const w = sim.world;
    const shooter = createUnit(w, 'usa', 'infantry', 1000, 1000);
    createUnit(w, 'russia', 'infantry', 1000 + TILE_SIZE, 1000);
    shooter.effects.hidden = { untilTick: 1000 };
    for (let i = 0; i < 30 && shooter.effects.hidden; i++) {
      w.tick += 1;
      updateCombat(w);
    }
    expect(CAMOUFLAGE_BREAK.onFire).toBe(true);
    expect(shooter.effects.hidden).toBeUndefined();
    expect(shooter.lastShotTick).toBeGreaterThan(0);
  });

  it("minora o'z ko'rish radiusidagi dushman ko'rinmasini ochadi, o'zinikiga va uzoqdagiga tegmaydi", () => {
    const sim = makeSim();
    const w = sim.world;
    const spot = freeTowerSpot(w);
    const tower = createBuilding(w, 'russia', 'tower', spot.tx, spot.ty, true);
    expect(tower).not.toBeNull();
    const cx = (tower.tx + 0.5) * TILE_SIZE;
    const cy = (tower.ty + 0.5) * TILE_SIZE;
    const sight = FOG.BUILDING_SIGHT.tower * TILE_SIZE;
    const near = createUnit(w, 'usa', 'infantry', cx + sight * 0.5, cy);
    const far = createUnit(w, 'usa', 'infantry', cx + sight + 3 * TILE_SIZE, cy);
    const own = createUnit(w, 'russia', 'infantry', cx + TILE_SIZE, cy);
    for (const u of [near, far, own]) u.effects.hidden = { untilTick: 1000 };
    expect(detectHidden(w, 1)).toBe(1);
    expect(near.effects.hidden).toBeUndefined();
    expect(far.effects.hidden).toBeDefined();
    expect(own.effects.hidden).toBeDefined();
  });

  it("qurilib bitmagan minora aniqlamaydi; updateAbilities har intervalSeconds da tekshiradi", () => {
    const sim = makeSim();
    const w = sim.world;
    const spot = freeTowerSpot(w);
    const tower = createBuilding(w, 'russia', 'tower', spot.tx, spot.ty, false);
    const u = createUnit(w, 'usa', 'infantry', (tower.tx + 2) * TILE_SIZE, (tower.ty + 0.5) * TILE_SIZE);
    u.effects.hidden = { untilTick: 1000 };
    expect(detectHidden(w, 1)).toBe(0);
    tower.completed = true;
    tickTo(w, TICKS_PER_SECOND * CAMOUFLAGE_BREAK.intervalSeconds + 1); // interval orasida — hali emas
    expect(u.effects.hidden).toBeDefined();
    tickTo(w, TICKS_PER_SECOND * CAMOUFLAGE_BREAK.intervalSeconds * 2); // interval nuqtasida — ochiladi
    expect(u.effects.hidden).toBeUndefined();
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
