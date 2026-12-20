// GeneralPowers.test.js — general unvoni va kuchlari (qonun 03, 4–6-band)
import { describe, it, expect } from 'vitest';
import { EVENTS } from '../../src/sim/core/Events.js';
import { COMMANDS, REJECT } from '../../src/sim/core/Commands.js';
import { RANK, GENERAL_POWERS, POWER_REVEAL, FOG, TILE_SIZE, TICKS_PER_SECOND, UNLOCK_ALL } from '../../src/sim/core/constants.js';
import { buyPower, useGeneralPower, creditRankXp, powerLevel, updateGeneralPowers } from '../../src/sim/economy/GeneralPowers.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { createBuilding, queueUnit } from '../../src/sim/economy/Building.js';
import { isVisibleTo } from '../../src/sim/core/Vision.js';
import { makeSim, hqOf, freeSpotNear, collect } from './helpers.js';

const px = (t) => (t + 0.5) * TILE_SIZE;

/** Shtab yonidagi bo'sh nuqta (piksel). */
function nearHq(w, owner, dx = 6, dy = 6) {
  const hq = hqOf(w, owner);
  return { x: px(hq.tx + dx), y: px(hq.ty + dy) };
}

describe('Unvon va tajriba (RANK)', () => {
  it("boshlang'ich: 1-unvon, 1 ochko, kuchlar yopiq", () => {
    const w = makeSim().world;
    const c = w.countries.usa;
    expect(c.rank).toBe(1);
    expect(c.powerPoints).toBe(RANK.POINTS[0]);
    expect(powerLevel(w, 'usa', 'special')).toBe(0);
  });

  it("dushman birligini yo'q qilish tajriba beradi, chegarada unvon oshadi va ochko beriladi", () => {
    const sim = makeSim();
    const w = sim.world;
    const promoted = collect(sim, EVENTS.COUNTRY_PROMOTED);
    const victim = createUnit(w, 'russia', 'tank', 500, 500);
    victim.lastAttackerOwner = 'usa';
    const gain = creditRankXp(w, victim);
    expect(gain).toBeGreaterThan(0);
    expect(w.countries.usa.rankXp).toBe(gain);
    // Chegaragacha to'ldiramiz
    w.countries.usa.rankXp = RANK.XP[1] - 1;
    creditRankXp(w, victim);
    expect(w.countries.usa.rank).toBe(2);
    expect(w.countries.usa.powerPoints).toBe(RANK.POINTS[0] + RANK.POINTS[1]);
    expect(promoted).toHaveLength(1);
    expect(promoted[0]).toMatchObject({ countryId: 'usa', rank: 2, powerPoints: 2 });
  });

  it("o'z birligi, o'lik davlat yoki chala bino — tajriba yo'q", () => {
    const w = makeSim().world;
    const own = createUnit(w, 'usa', 'tank', 500, 500);
    own.lastAttackerOwner = 'usa';
    expect(creditRankXp(w, own)).toBe(0);
    const { tx, ty } = freeSpotNear(w, 'russia', 'barracks');
    const b = createBuilding(w, 'russia', 'barracks', tx, ty, false);
    b.lastAttackerOwner = 'usa';
    expect(creditRankXp(w, b)).toBe(0);
  });

  it('5-unvon 3 ochko beradi; undan yuqori yo\'q', () => {
    const w = makeSim().world;
    const c = w.countries.usa;
    const victim = createUnit(w, 'russia', 'tank', 500, 500);
    victim.lastAttackerOwner = 'usa';
    c.rankXp = RANK.XP[4] - 1;
    creditRankXp(w, victim);
    expect(c.rank).toBe(5);
    expect(c.powerPoints).toBe(RANK.POINTS.reduce((a, b) => a + b, 0));
    creditRankXp(w, victim);
    expect(c.rank).toBe(5);
  });

  it("o'yinda: dushman birligi halok bo'lsa o'ldirgan davlatga tajriba yoziladi (removeDead)", () => {
    const sim = makeSim();
    const w = sim.world;
    const victim = createUnit(w, 'russia', 'infantry', 500, 500);
    victim.hp = 0;
    victim.lastAttackerOwner = 'usa';
    sim.step();
    expect(w.countries.usa.rankXp).toBeGreaterThan(0);
  });
});

describe('BUY_POWER', () => {
  it('1 ochkoga daraja; ochko tugasa rad; unvon yetmasa rad; chegarada rad', () => {
    const sim = makeSim();
    const w = sim.world;
    const bought = collect(sim, EVENTS.POWER_BOUGHT);
    expect(buyPower(w, 'usa', 'strike').reason).toBe(REJECT.RANK_TOO_LOW);
    expect(buyPower(w, 'usa', 'special').ok).toBe(true);
    expect(w.countries.usa.powers.special).toBe(1);
    expect(w.countries.usa.powerPoints).toBe(0);
    expect(buyPower(w, 'usa', 'ability').reason).toBe(REJECT.NO_POWER_POINTS);
    w.countries.usa.powerPoints = 1;
    expect(buyPower(w, 'usa', 'special').reason).toBe(REJECT.LIMIT_REACHED);
    expect(buyPower(w, 'usa', 'yoq').reason).toBe(REJECT.UNKNOWN_COMMAND);
    expect(bought).toHaveLength(1);
    expect(bought[0]).toMatchObject({ countryId: 'usa', power: 'special', level: 1 });
  });

  it('buyruq orqali (issueCommand) va rad etilganda commandRejected', () => {
    const sim = makeSim();
    const rejected = collect(sim, EVENTS.COMMAND_REJECTED);
    sim.issueCommand('usa', { type: COMMANDS.BUY_POWER, power: 'drill' });
    sim.issueCommand('usa', { type: COMMANDS.BUY_POWER, power: 'ability' });
    sim.step();
    expect(sim.world.countries.usa.powers.drill).toBe(1);
    expect(sim.world.countries.usa.powers.ability).toBeUndefined();
    expect(rejected.map((r) => r.reason)).toEqual([REJECT.NO_POWER_POINTS]);
  });

  it('UNLOCK_ALL davlatida hamma kuch eng yuqori darajada', () => {
    const w = makeSim().world;
    const id = UNLOCK_ALL.countries[0];
    for (const [power, spec] of Object.entries(GENERAL_POWERS)) expect(powerLevel(w, id, power)).toBe(spec.levels);
  });
});

describe('Passiv kuchlar', () => {
  it("maxsus birlik kuchsiz navbatga qo'yilmaydi", () => {
    const sim = makeSim();
    const w = sim.world;
    w.countries.usa.money = 10000;
    const at = w.countries.usa.config.special.producedAt;
    const { tx, ty } = freeSpotNear(w, 'usa', at);
    const f = createBuilding(w, 'usa', at, tx, ty, true);
    expect(queueUnit(w, 'usa', f.id, 'special').reason).toBe(REJECT.NOT_UNLOCKED);
    buyPower(w, 'usa', 'special');
    expect(queueUnit(w, 'usa', f.id, 'special').ok).toBe(true);
  });

  it('"Tayyorgarlik": piyoda tajribali chiqadi, texnika — yo\'q', () => {
    const sim = makeSim();
    const w = sim.world;
    w.countries.usa.money = 10000;
    buyPower(w, 'usa', 'drill');
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    const b = createBuilding(w, 'usa', 'barracks', tx, ty, true);
    expect(queueUnit(w, 'usa', b.id, 'infantry').ok).toBe(true);
    const before = new Set(w.unitsOf('usa').map((u) => u.id));
    for (let i = 0; i < 60 * TICKS_PER_SECOND && b.queue.length; i++) sim.step();
    const fresh = w.unitsOf('usa').find((u) => !before.has(u.id) && u.type === 'infantry');
    expect(fresh).toBeTruthy();
    expect(fresh.veterancy).toBe(GENERAL_POWERS.drill.veterancy);
  });
});

describe('USE_POWER {power}', () => {
  /** 3-unvon va kerakli kuch bilan tayyor davlat. */
  function ready(power, level = 1) {
    const sim = makeSim();
    const w = sim.world;
    const c = w.countries.usa;
    c.rank = 5;
    c.powerPoints = 10;
    for (let i = 0; i < level; i++) expect(buyPower(w, 'usa', power).ok).toBe(true);
    return { sim, w, c };
  }

  it("sotib olinmagan kuch — powerLocked; shtab yo'q — noHq; passiv kuch — unknownCommand", () => {
    const sim = makeSim();
    const w = sim.world;
    const p = nearHq(w, 'usa');
    expect(useGeneralPower(w, 'usa', 'strike', p.x, p.y).reason).toBe(REJECT.POWER_LOCKED);
    expect(useGeneralPower(w, 'usa', 'special', p.x, p.y).reason).toBe(REJECT.UNKNOWN_COMMAND);
    w.countries.usa.rank = 3;
    w.countries.usa.powerPoints = 1;
    buyPower(w, 'usa', 'strike');
    w.removeEntity(hqOf(w, 'usa').id);
    expect(useGeneralPower(w, 'usa', 'strike', p.x, p.y).reason).toBe(REJECT.NO_HQ);
  });

  it('havo zarbasi: kechikib dushmanga zarar, taymer boshlanadi, nuqta ochiladi, powerUsed', () => {
    const { sim, w, c } = ready('strike');
    const used = collect(sim, EVENTS.POWER_USED);
    const p = nearHq(w, 'russia', 4, 4);
    const enemy = createUnit(w, 'russia', 'infantry', p.x, p.y);
    const hpBefore = enemy.hp;
    sim.issueCommand('usa', { type: COMMANDS.USE_POWER, power: 'strike', x: p.x, y: p.y });
    sim.step();
    expect(c.powerCooldowns.strike).toBeGreaterThan(0);
    expect(used).toHaveLength(1);
    expect(used[0]).toMatchObject({ owner: 'usa', power: 'strike', level: 1 });
    for (let i = 0; i < GENERAL_POWERS.strike.delaySeconds * TICKS_PER_SECOND + 2; i++) sim.step();
    expect(enemy.hp).toBeLessThan(hpBefore);
    // Nishon atrofi ko'rinadi
    expect(isVisibleTo(w, 'usa', enemy)).toBe(true);
    // Ikkinchi marta — taymer
    expect(useGeneralPower(w, 'usa', 'strike', p.x, p.y).reason).toBe(REJECT.ABILITY_COOLDOWN);
  });

  it('3-daraja zarba 3 portlash beradi (world.rng, determinizm)', () => {
    const { w } = ready('strike', 3);
    const p = nearHq(w, 'usa');
    useGeneralPower(w, 'usa', 'strike', p.x, p.y);
    expect(w.economy.strikes.filter((s) => s.owner === 'usa')).toHaveLength(3);
  });

  it('desant: nuqtaga 4/8/16 piyoda tushadi', () => {
    const { sim, w } = ready('paradrop', 2);
    const p = nearHq(w, 'usa', 8, 8);
    const before = w.unitsOf('usa').length;
    sim.issueCommand('usa', { type: COMMANDS.USE_POWER, power: 'paradrop', x: p.x, y: p.y });
    sim.step();
    expect(w.unitsOf('usa').length - before).toBe(GENERAL_POWERS.paradrop.soldiers[1]);
  });

  it("shoshilinch ta'mir: radiusdagi o'z texnikasi va binolari 10 s davomida tuzaladi", () => {
    const { sim, w } = ready('repair', 3);
    const hq = hqOf(w, 'usa');
    hq.hp = hq.maxHp * 0.2;
    const p = nearHq(w, 'usa', 1, 1);
    const tank = createUnit(w, 'usa', 'tank', p.x, p.y);
    tank.hp = tank.maxHp * 0.2;
    const inf = createUnit(w, 'usa', 'infantry', p.x, p.y);
    inf.hp = inf.maxHp * 0.2;
    expect(useGeneralPower(w, 'usa', 'repair', p.x, p.y).ok).toBe(true);
    for (let i = 0; i < GENERAL_POWERS.repair.seconds * TICKS_PER_SECOND + 1; i++) sim.step();
    const expected = GENERAL_POWERS.repair.percentPerSecond[2] / 100 * GENERAL_POWERS.repair.seconds;
    expect(tank.hp / tank.maxHp).toBeGreaterThan(0.2 + expected * 0.9);
    expect(hq.hp / hq.maxHp).toBeGreaterThan(0.2 + expected * 0.9);
    expect(inf.hp / inf.maxHp).toBeLessThan(0.2 + expected * 0.5); // piyoda tuzalmaydi
    expect(tank.effects.heal).toBeUndefined();
  });

  it('razvedka: nuqta atrofi 30 s ko\'rinadi, keyin yopiladi', () => {
    const { sim, w } = ready('scout');
    const p = nearHq(w, 'russia', 2, 2);
    const enemy = createUnit(w, 'russia', 'tank', p.x, p.y);
    expect(isVisibleTo(w, 'usa', enemy)).toBe(false);
    useGeneralPower(w, 'usa', 'scout', p.x, p.y);
    sim.step();
    expect(isVisibleTo(w, 'usa', enemy)).toBe(true);
    // Ochish muddati + joy yana FOG.LINGER_SECONDS ochiq turadi (qonun 02, 12-band)
    for (let i = 0; i < (Math.max(GENERAL_POWERS.scout.seconds, POWER_REVEAL.seconds) + FOG.LINGER_SECONDS) * TICKS_PER_SECOND + 5; i++) sim.step();
    expect(isVisibleTo(w, 'usa', enemy)).toBe(false);
  });

  it("og'ir zarba 1000 zarar beradi, taymer 360 s", () => {
    const { sim, w, c } = ready('heavyStrike');
    const p = nearHq(w, 'russia', 3, 3);
    const enemy = createUnit(w, 'russia', 'tank', p.x, p.y);
    useGeneralPower(w, 'usa', 'heavyStrike', p.x, p.y);
    expect(c.powerCooldowns.heavyStrike).toBe(GENERAL_POWERS.heavyStrike.cooldownSeconds * TICKS_PER_SECOND);
    for (let i = 0; i < GENERAL_POWERS.heavyStrike.delaySeconds * TICKS_PER_SECOND + 2; i++) sim.step();
    expect(enemy.hp).toBeLessThanOrEqual(0);
  });

  it('ABILITY buyrug\'i kuch sotib olinmaguncha powerLocked, keyin ishlaydi', () => {
    const sim = makeSim();
    const w = sim.world;
    const rejected = collect(sim, EVENTS.COMMAND_REJECTED);
    const p = nearHq(w, 'usa');
    sim.issueCommand('usa', { type: COMMANDS.ABILITY, x: p.x, y: p.y });
    sim.step();
    expect(rejected.map((r) => r.reason)).toEqual([REJECT.POWER_LOCKED]);
    buyPower(w, 'usa', 'ability');
    expect(useGeneralPower(w, 'usa', 'ability', p.x, p.y).ok).toBe(true);
    expect(w.countries.usa.abilityCooldown).toBeGreaterThan(0);
  });

  it('taymer kam energiyada to\'xtaydi (qonun 03, 5-band)', () => {
    const { w, c } = ready('scout');
    c.powerCooldowns.scout = 100;
    c.power = { produced: 0, used: 10 };
    updateGeneralPowers(w);
    expect(c.powerCooldowns.scout).toBe(100);
    c.power = { produced: 20, used: 10 };
    updateGeneralPowers(w);
    expect(c.powerCooldowns.scout).toBe(99);
  });

  it("getView: unvon, ochko, kuchlar va taymerlar ko'rinishda", () => {
    const { sim } = ready('scout');
    const me = sim.getView('usa').me ?? sim.getView('usa').countries.usa;
    expect(me.rank).toBe(5);
    expect(me.powers.scout).toBe(1);
    expect(me.powerCooldowns).toEqual({});
  });
});
