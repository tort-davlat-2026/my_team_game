// GeneralPowers.js — general unvoni va kuchlari (yadro; qonun 03, 4–6-band; manba-kod 03 §5–6).
// Unvon: davlat tajribasi faqat dushman birlik/binolarini yo'q qilishdan (xpValue). Har unvon ochko beradi,
// ochko bilan kuch sotib olinadi (BUY_POWER), kuch nuqtaga ishlatiladi (USE_POWER {power, x, y}).
// Taymer davlatga bitta (har kuch alohida), kam energiyada to'xtaydi; shtab yo'q — kuch ishlatilmaydi.
import { EVENTS } from '../core/Events.js';
import { REJECT } from '../core/Commands.js';
import { secondsToTicks, healEntity } from '../core/World.js';
import { distanceTo } from '../core/geometry.js';
import { RANK, GENERAL_POWERS, POWER_REVEAL, TILE_SIZE, TICKS_PER_SECOND, UNLOCK_ALL, unitCapOf } from '../core/constants.js';
import { useAbility, scheduleStrike } from './Abilities.js';
import { hasPower } from './Building.js';
import { xpValueOf } from '../units/Veterancy.js';
import { createUnit } from '../units/Unit.js';

/** Kuch darajasi: UNLOCK_ALL dagi davlatda hammasi eng yuqori (qonun 03, 12-band). `powers` — country.powers yoki view.me.powers. */
export function powerLevelOf(countryId, powers, power) {
  const spec = GENERAL_POWERS[power];
  if (!spec) return 0;
  if (UNLOCK_ALL.countries.includes(countryId)) return spec.levels;
  return powers?.[power] ?? 0;
}

export function powerLevel(world, owner, power) {
  return powerLevelOf(owner, world.countries[owner]?.powers, power);
}

/** Davlatning tirik birliklari + navbatdagilar (UNIT_CAP uchun). */
function unitsWithQueued(world, owner) {
  let n = 0;
  for (const e of world.entities.values()) {
    if (e.owner !== owner) continue;
    if (e.kind === 'unit' && e.hp > 0) n += 1;
    else if (e.kind === 'building' && e.queue) n += e.queue.length;
  }
  return n;
}

/**
 * Qurbon yo'q qilinganda o'ldirgan davlatga tajriba (qonun 03, 4-band). Faqat dushman, qurilayotgan bino emas.
 * removeDead har qurbon uchun bir marta chaqiradi. Unvon oshsa `countryPromoted`.
 * @returns {number} berilgan tajriba
 */
export function creditRankXp(world, victim) {
  const killer = world.countries[victim.lastAttackerOwner];
  if (!killer || !killer.alive || victim.owner === killer.id || !world.countries[victim.owner]) return 0;
  const gain = victim.kind === 'building' && victim.type === 'superweapon' && victim.completed
    ? RANK.SUPERWEAPON_XP : xpValueOf(victim);
  if (!(gain > 0)) return 0;
  killer.rankXp = Math.round((killer.rankXp + gain) * 1000) / 1000;
  while (killer.rank < RANK.XP.length && killer.rankXp >= RANK.XP[killer.rank]) {
    killer.rank += 1;
    killer.powerPoints += RANK.POINTS[killer.rank - 1];
    world.emit(EVENTS.COUNTRY_PROMOTED, { countryId: killer.id, rank: killer.rank, powerPoints: killer.powerPoints });
  }
  return gain;
}

/** BUY_POWER: 1 ochkoga keyingi daraja. @returns {{ok:boolean, reason?:string}} */
export function buyPower(world, owner, power) {
  const country = world.countries[owner];
  const spec = GENERAL_POWERS[power];
  if (!country || !spec) return { ok: false, reason: REJECT.UNKNOWN_COMMAND };
  const level = powerLevel(world, owner, power);
  if (level >= spec.levels) return { ok: false, reason: REJECT.LIMIT_REACHED };
  if (country.rank < spec.rank) return { ok: false, reason: REJECT.RANK_TOO_LOW };
  if (country.powerPoints < 1) return { ok: false, reason: REJECT.NO_POWER_POINTS };
  country.powerPoints -= 1;
  country.powers[power] = level + 1;
  world.emit(EVENTS.POWER_BOUGHT, { countryId: owner, power, level: level + 1 });
  return { ok: true };
}

/** Nuqta atrofidagi halqa plitkalaridan o'tiladigan joy (desant uchun). */
function dropSpot(world, x, y, i, n) {
  const grid = world.grid;
  const a = (Math.PI * 2 * i) / Math.max(1, n);
  const r = i === 0 ? 0 : 1 + Math.floor(i / 8);
  const tx = Math.floor(x / TILE_SIZE + Math.cos(a) * r);
  const ty = Math.floor(y / TILE_SIZE + Math.sin(a) * r);
  const t = grid.nearestPassable(tx, ty, 6);
  return t ? { x: (t.tx + 0.5) * TILE_SIZE, y: (t.ty + 0.5) * TILE_SIZE } : null;
}

/**
 * USE_POWER {power, x, y}. `ability` — davlat kuchi (Abilities.useAbility, o'z taymeri `abilityCooldown`).
 * @returns {{ok:boolean, reason?:string}}
 */
export function useGeneralPower(world, owner, power, x, y) {
  const country = world.countries[owner];
  const spec = GENERAL_POWERS[power];
  if (!country || !spec || spec.passive) return { ok: false, reason: REJECT.UNKNOWN_COMMAND };
  const level = powerLevel(world, owner, power);
  if (level === 0) return { ok: false, reason: REJECT.POWER_LOCKED };
  if (!world.buildingsOf(owner).some((b) => b.type === 'hq' && b.completed && b.hp > 0)) return { ok: false, reason: REJECT.NO_HQ };
  if (power === 'ability') {
    const r = useAbility(world, owner, x, y);
    if (r.ok) world.emit(EVENTS.POWER_USED, { owner, power, level, x, y });
    return r;
  }
  if ((country.powerCooldowns[power] ?? 0) > 0) return { ok: false, reason: REJECT.ABILITY_COOLDOWN };
  const tick = world.tick;
  switch (power) {
    case 'paradrop': {
      // Nuqtaga piyodalar tushadi (UNIT_CAP chegarasigacha)
      const n = spec.soldiers[level - 1];
      const free = Math.max(0, unitCapOf(owner, !country.controller) - unitsWithQueued(world, owner));
      const count = Math.min(n, free);
      for (let i = 0; i < count; i++) {
        const p = dropSpot(world, x, y, i, count);
        if (p) createUnit(world, owner, spec.unitType, p.x, p.y);
      }
      break;
    }
    case 'strike': {
      // 1/2/3 portlash: birinchisi nuqtada, qolganlari `scatter` plitka ichida tasodifiy (world.rng)
      const blasts = spec.blasts[level - 1];
      for (let i = 0; i < blasts; i++) {
        let px = x;
        let py = y;
        if (i > 0) {
          const a = world.rng.next() * Math.PI * 2;
          const r = world.rng.next() * spec.scatter * TILE_SIZE;
          px += Math.cos(a) * r;
          py += Math.sin(a) * r;
        }
        scheduleStrike(world, owner, px, py, spec.radius, spec.damage, spec.delaySeconds);
      }
      break;
    }
    case 'heavyStrike':
      scheduleStrike(world, owner, x, y, spec.radius, spec.damage, spec.delaySeconds);
      break;
    case 'repair': {
      // Radiusdagi o'z texnikasi va binolari `seconds` davomida har soniya maxHp ning n % i
      const r = spec.radius * TILE_SIZE;
      const heal = { perTick: spec.percentPerSecond[level - 1] / 100 / TICKS_PER_SECOND, untilTick: tick + secondsToTicks(spec.seconds) };
      for (const e of world.entities.values()) {
        if (e.owner !== owner || e.hp <= 0) continue;
        if (e.kind === 'unit' && e.archetype !== 'vehicle') continue;
        if (e.kind === 'building' && !e.completed) continue;
        if (distanceTo(x, y, e) <= r) e.effects.heal = { ...heal };
      }
      break;
    }
    case 'scout':
      (world.reveals ??= []).push({ owner, x, y, radius: spec.radius, end: tick + secondsToTicks(spec.seconds) });
      break;
    default:
      return { ok: false, reason: REJECT.UNKNOWN_COMMAND };
  }
  country.powerCooldowns[power] = secondsToTicks(spec.cooldownSeconds);
  // Nishon atrofi 30 s ko'rinib turadi (qonun 03, 5-band)
  (world.reveals ??= []).push({ owner, x, y, radius: POWER_REVEAL.radius, end: tick + secondsToTicks(POWER_REVEAL.seconds) });
  world.emit(EVENTS.POWER_USED, { owner, power, level, x, y });
  return { ok: true };
}

/** Har tik: taymerlar (kam energiyada to'xtaydi — strategik qurol kabi), shoshilinch ta'mir ta'siri. */
export function updateGeneralPowers(world) {
  const tick = world.tick;
  for (const c of Object.values(world.countries)) {
    if (!c.alive || !hasPower(c)) continue;
    for (const key of Object.keys(c.powerCooldowns)) {
      if (c.powerCooldowns[key] > 0) c.powerCooldowns[key] -= 1;
    }
  }
  for (const e of world.entities.values()) {
    const heal = e.effects?.heal;
    if (!heal) continue;
    if (heal.untilTick <= tick || e.hp <= 0) {
      delete e.effects.heal;
      continue;
    }
    healEntity(e, e.maxHp * heal.perTick, tick); // bitta manba (qonun 01, 16-band)
  }
}
