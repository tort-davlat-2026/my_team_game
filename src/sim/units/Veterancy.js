import { UPGRADES, VETERANCY, hasTag } from '../core/constants.js';
import { healEntity } from '../core/World.js';
import { EVENTS } from '../core/Events.js';

/** Qurbonning tajriba qiymati (qonun 02, 5-band): birlik — cost ÷ 10 × daraja ko'paytmasi; bino — 50 / 25; devor va chala bino — 0. */
export function xpValueOf(victim) {
  if (victim.kind === 'unit') {
    return victim.cost / 10 * VETERANCY.levels[victim.veterancy ?? 0].reward;
  }
  if (!victim.completed || victim.type === 'wall') return 0;
  return ['hq', 'factory', 'tower'].includes(victim.type) ? 50 : 25;
}

/** Birlikni shu darajaga ko'taradi (jon nisbati saqlanadi, zarar ko'payadi), `unitPromoted` chiqaradi. Pastga tushirmaydi. */
export function promoteUnit(world, u, level) {
  const levels = VETERANCY.levels;
  level = Math.min(level, levels.length - 1);
  if (level <= u.veterancy) return false;
  const old = levels[u.veterancy];
  const next = levels[level];
  const fraction = u.hp / u.maxHp;
  u.maxHp = u.maxHp / old.hp * next.hp;
  u.hp = fraction * u.maxHp;
  u.damage = u.damage / old.damage * next.damage;
  u.veterancy = level;
  world.emit(EVENTS.UNIT_PROMOTED, { unitId: u.id, owner: u.owner, level });
  return true;
}

// removeDead har bir qurbon uchun bir marta chaqiradi.
export function creditVeterancy(world, victim) {
  const u = world.entities.get(victim.lastAttackerId);
  if (u?.kind !== 'unit' || u.hp <= 0 || u.owner !== victim.lastAttackerOwner ||
      !world.countries[victim.owner] || u.owner === victim.owner ||
      hasTag(u, 'worker') || !(u.cost > 0)) return;
  const gain = xpValueOf(victim) * (world.countries[u.owner]?.upgrades?.has('training') ? UPGRADES.training.xp : 1);
  if (!(gain > 0)) return;
  // Narx modifikatorlaridan qoladigan kasr xatosi chegaraga yetishni kechiktirmasin.
  u.xp = Math.round((u.xp + gain) * 1000) / 1000;
  const levels = VETERANCY.levels;
  let level = u.veterancy;
  while (level + 1 < levels.length && u.xp >= u.cost * levels[level + 1].threshold / 10) level++;
  promoteUnit(world, u, level);
}

export function regenerate(u, tick) {
  if (u.veterancy >= 2 && u.hp > 0 && u.hp < u.maxHp &&
      (u.lastDamageTick == null || tick - u.lastDamageTick >= VETERANCY.healDelay)) {
    healEntity(u, VETERANCY.healPerTick, tick); // boshqa manba shu tikda tuzatgan bo'lsa — qo'shilmaydi
  }
}
