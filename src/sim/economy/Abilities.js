// Abilities.js — maxsus qobiliyatlar: 5 shablon (yadro; TZ "Qobiliyatlar", CONTRACTS §4.1 effects, §9).
// Qonun 03, 5-band: Q4 da bu qobiliyat general kuchlarining 1-unvondagi "davlat kuchi"ga aylanadi.
// Hammasi faqat DUSHMANga (havo zarbasi, muzlatish) yoki faqat O'ZIGA (kamuflyaj, safarbarlik, mudofaa) ta'sir qiladi.
import { EVENTS } from '../core/Events.js';
import { REJECT } from '../core/Commands.js';
import { secondsToTicks } from '../core/World.js';
import { distanceTo } from '../core/geometry.js';
import { UPGRADES, TILE_SIZE, ARMOR_MAX, ABILITY_TEMPLATES, unitCapOf, CAMOUFLAGE_BREAK, FOG } from '../core/constants.js';
import { abilityCooldownSeconds } from '../balance/costFormula.js';
import { createUnit } from '../units/Unit.js';
import { spawnPoint } from './Building.js';

/** world.economy ichidagi qobiliyat holati (kechikkan zarbalar). */
function state(world) {
  if (!world.economy.strikes) world.economy.strikes = [];
  return world.economy;
}

/** Davlatning tirik birliklari + navbatdagilar (UNIT_CAP uchun, queueUnit bilan bir xil qoida). */
function unitsWithQueued(world, owner) {
  let n = 0;
  for (const e of world.entities.values()) {
    if (e.owner !== owner) continue;
    if (e.kind === 'unit' && e.hp > 0) n += 1;
    else if (e.kind === 'building' && e.queue) n += e.queue.length;
  }
  return n;
}

/** Zirh formulasi (CONTRACTS §8.1): zarar × (1 − min(ARMOR_MAX, armor + effects.armor.bonus)). */
function applyDamage(world, target, amount, owner) {
  if (target.kind === 'unit' && target.archetype === 'vehicle' && world.countries[target.owner]?.upgrades?.has('composite')) {
    amount *= UPGRADES.composite.damageTaken;
  }
  const armor = Math.min(ARMOR_MAX, (target.armor ?? 0) + (target.effects?.armor?.bonus ?? 0));
  target.hp -= amount * (1 - armor);
  target.lastDamageTick = world.tick;
  target.lastAttackerOwner = owner;
  target.lastAttackerId = null;
}

/** Kechikkan zarba (general kuchlari ham ishlatadi): delaySeconds dan keyin radius ichidagi DUSHMANga zarar. */
export function scheduleStrike(world, owner, x, y, radius, damage, delaySeconds) {
  state(world).strikes.push({ owner, x, y, radius, damage, atTick: world.tick + secondsToTicks(delaySeconds) });
}

/**
 * ABILITY buyrug'i (Q tugmasi): config.ability bo'yicha qobiliyatni (x,y) nuqtaga ishlatadi.
 * Qayta tiklanish: country.abilityCooldown (tiklarda). Muvaffaqiyatda 'abilityUsed' hodisasi.
 * @returns {{ok:boolean, reason?:string}}
 */
export function activeAbility(world, owner) {
  const config = world.countries[owner]?.config;
  if (config?.strategicStrike && world.buildingsOf(owner).some(b =>
    b.type === 'techCenter' && b.completed && b.hp > 0 && !b.selling)) return config.strategicStrike;
  return config?.ability;
}

export function useAbility(world, owner, x, y) {
  const country = world.countries[owner];
  const ability = activeAbility(world, owner);
  if (!country || !ability || !ABILITY_TEMPLATES[ability.type]) return { ok: false, reason: REJECT.UNKNOWN_COMMAND };
  // Shtab (qurib bo'lingan) yo'q — general kuchi yo'q (qonun 03, 10-band)
  if (!world.buildingsOf(owner).some((b) => b.type === 'hq' && b.completed && b.hp > 0)) {
    return { ok: false, reason: REJECT.NO_HQ };
  }
  if (country.abilityCooldown > 0) return { ok: false, reason: REJECT.ABILITY_COOLDOWN };

  const tick = world.tick;
  switch (ability.type) {
    case 'airStrike':
      // Zarba ABILITY_TEMPLATES.airStrike.delaySeconds dan keyin tushadi (dushman qochishga ulgurishi mumkin)
      state(world).strikes.push({
        owner, x, y, radius: ability.radius, damage: ability.damage,
        atTick: tick + secondsToTicks(ABILITY_TEMPLATES.airStrike.delaySeconds),
      });
      break;
    case 'freeze': {
      // EMP naqshi (ABILITY_TEMPLATES.freeze.affects): piyodaga ta'sir yo'q, havodagi reaktiv yiqiladi, qolgani sekinlashadi
      const r = ability.radius * TILE_SIZE;
      const affects = ABILITY_TEMPLATES.freeze.affects;
      const effect = { factor: 1 - ability.slow / 100, untilTick: tick + secondsToTicks(ability.duration) };
      for (const e of world.entities.values()) {
        if (e.kind !== 'unit' || e.owner === owner || e.hp <= 0 || Math.hypot(e.x - x, e.y - y) > r) continue;
        if (e.archetype === 'infantry' && affects.infantry === false) continue;
        if (e.jet && affects.jet === 'kill') {
          e.hp = 0;
          e.lastAttackerOwner = owner;
          e.lastAttackerId = null;
          continue;
        }
        e.effects.slow = { ...effect };
      }
      break;
    }
    case 'camouflage': {
      // Nuqtaga eng yaqin `units` ta o'z birligi ko'rinmas bo'ladi; yaqinda otgan yoki zarar olgan (exposedUntilTick)
      // birlik hali yashirina olmaydi — o'tkazib yuboriladi (qonun 02, 10-band; CAMOUFLAGE_BREAK.recloakSeconds)
      const own = world.unitsOf(owner).filter((u) => u.hp > 0 && !(u.exposedUntilTick > tick));
      own.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y) || a.id - b.id);
      const untilTick = tick + secondsToTicks(ability.duration);
      for (const u of own.slice(0, ability.units)) u.effects.hidden = { untilTick };
      break;
    }
    case 'mobilize': {
      // Shtab yonida bepul piyodalar; 60 chegarasidan oshganini yaratmaydi; ular (x,y) ga yo'l oladi
      const hq = world.buildingsOf(owner).find((b) => b.type === 'hq' && b.hp > 0);
      if (!hq) return { ok: false, reason: REJECT.BAD_BUILDING };
      const free = Math.max(0, unitCapOf(owner, !world.countries[owner]?.controller) - unitsWithQueued(world, owner));
      for (let i = 0; i < Math.min(ability.soldiers, free); i++) {
        const p = spawnPoint(world, hq);
        if (!p) break;
        const u = createUnit(world, owner, 'infantry', p.x, p.y);
        u.order = { type: 'move', x, y };
      }
      break;
    }
    case 'fortify': {
      // Hamma o'z binolari: jonning repair% i tiklanadi, ABILITY_TEMPLATES.fortify.duration soniya zirh +armor%
      const untilTick = tick + secondsToTicks(ABILITY_TEMPLATES.fortify.duration);
      for (const b of world.buildingsOf(owner)) {
        if (b.hp <= 0) continue;
        b.hp = Math.min(b.maxHp, b.hp + b.maxHp * (ability.repair / 100));
        b.effects.armor = { bonus: ability.armor / 100, untilTick };
      }
      break;
    }
    default:
      return { ok: false, reason: REJECT.UNKNOWN_COMMAND };
  }
  country.abilityCooldown = secondsToTicks(abilityCooldownSeconds(ability));
  world.emit(EVENTS.ABILITY_USED, { owner, ability: ability.type, x, y, ...(ability.name ? { name: ability.name, radius: ability.radius } : {}) });
  return { ok: true };
}

/** Har tik: kechikkan havo zarbalari, muddati o'tgan ta'sirlarni o'chirish, cooldown kamayishi. */
export function updateAbilities(world) {
  const tick = world.tick;
  const s = state(world);
  // 1) Vaqti kelgan havo zarbalari: radius ichidagi DUSHMAN birlik va binolariga zarar
  const due = s.strikes.filter((st) => st.atTick <= tick);
  if (due.length) {
    s.strikes = s.strikes.filter((st) => st.atTick > tick);
    for (const st of due) {
      const r = st.radius * TILE_SIZE;
      for (const e of world.entities.values()) {
        if (e.owner === st.owner || e.hp <= 0) continue;
        if (distanceTo(st.x, st.y, e) <= r) applyDamage(world, e, st.damage, st.owner);
      }
    }
  }
  // 2) Muddati o'tgan ta'sirlar
  for (const e of world.entities.values()) {
    const fx = e.effects;
    if (!fx) continue;
    for (const key of ['slow', 'hidden', 'armor']) {
      if (fx[key] && fx[key].untilTick <= tick) delete fx[key];
    }
  }
  // 3) Qayta tiklanish
  for (const c of Object.values(world.countries)) {
    if (c.abilityCooldown > 0) c.abilityCooldown -= 1;
  }
  // 4) Aniqlovchi binolar ko'rinmaslarni ochadi (qonun 02, 10-band)
  if (tick % secondsToTicks(CAMOUFLAGE_BREAK.intervalSeconds) === 0) detectHidden(world, tick);
}

/**
 * Aniqlovchi (CAMOUFLAGE_BREAK.detectors, hozir minora) o'z ko'rish radiusidagi (FOG.BUILDING_SIGHT) dushman
 * ko'rinmas birligining kamuflyajini ochadi. Hamma davlat uchun bir xil; raqamlar constants.js da.
 */
export function detectHidden(world, tick = world.tick) {
  const hidden = [];
  for (const e of world.entities.values()) {
    if (e.kind === 'unit' && e.hp > 0 && e.effects?.hidden && e.effects.hidden.untilTick > tick) hidden.push(e);
  }
  if (hidden.length === 0) return 0;
  let revealed = 0;
  for (const b of world.entities.values()) {
    if (b.kind !== 'building' || b.hp <= 0 || !b.completed || !CAMOUFLAGE_BREAK.detectors.includes(b.type)) continue;
    const radiusPx = (FOG.BUILDING_SIGHT[b.type] ?? 0) * TILE_SIZE;
    for (const u of hidden) {
      if (u.owner === b.owner || !u.effects.hidden) continue;
      if (distanceTo(u.x, u.y, b) <= radiusPx) {
        delete u.effects.hidden;
        revealed += 1;
      }
    }
  }
  return revealed;
}
