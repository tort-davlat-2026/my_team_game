import { UPGRADES, VETERANCY, WORKER_TYPES } from '../core/constants.js';
import { EVENTS } from '../core/Events.js';

function reward(victim) {
  if (victim.kind === 'unit') {
    return victim.cost / 10 * VETERANCY.levels[victim.veterancy ?? 0].reward;
  }
  if (!victim.completed || victim.type === 'wall') return 0;
  return ['hq', 'factory', 'tower'].includes(victim.type) ? 50 : 25;
}

// removeDead har bir qurbon uchun bir marta chaqiradi.
export function creditVeterancy(world, victim) {
  const u = world.entities.get(victim.lastAttackerId);
  if (u?.kind !== 'unit' || u.hp <= 0 || u.owner !== victim.lastAttackerOwner ||
      !world.countries[victim.owner] || u.owner === victim.owner ||
      WORKER_TYPES.includes(u.type) || !(u.cost > 0)) return;
  const gain = reward(victim) * (world.countries[u.owner]?.upgrades?.has('training') ? UPGRADES.training.xp : 1);
  if (!(gain > 0)) return;
  // Narx modifikatorlaridan qoladigan kasr xatosi chegaraga yetishni kechiktirmasin.
  u.xp = Math.round((u.xp + gain) * 1000) / 1000;
  const levels = VETERANCY.levels;
  let level = u.veterancy;
  while (level + 1 < levels.length && u.xp >= u.cost * levels[level + 1].threshold / 10) level++;
  if (level === u.veterancy) return;

  const old = levels[u.veterancy];
  const next = levels[level];
  const fraction = u.hp / u.maxHp;
  u.maxHp = u.maxHp / old.hp * next.hp;
  u.hp = fraction * u.maxHp;
  u.damage = u.damage / old.damage * next.damage;
  u.veterancy = level;
  world.emit(EVENTS.UNIT_PROMOTED, { unitId: u.id, owner: u.owner, level });
}

export function regenerate(u, tick) {
  if (u.veterancy >= 2 && u.hp > 0 && u.hp < u.maxHp &&
      (u.lastDamageTick == null || tick - u.lastDamageTick >= VETERANCY.healDelay)) {
    u.hp = Math.min(u.maxHp, u.hp + VETERANCY.healPerTick);
  }
}
