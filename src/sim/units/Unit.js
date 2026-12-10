// Unit.js — birlik yaratish va harakati (egasi: Sardor).
import { EVENTS } from '../core/Events.js';
import { getUnitStats } from './unitTypes.js';

/**
 * Yangi birlik yaratadi va 'unitCreated' hodisasini chiqaradi.
 * 60 birlik chegarasini CHAQIRUVCHI tekshiradi (economy/queueUnit).
 * @returns {object} yaratilgan entity
 */
export function createUnit(world, owner, type, x, y) {
  // STUB: Sardor almashtiradi (hozircha oddiy birlik, harakatsiz)
  const s = getUnitStats(world, owner, type);
  const unit = world.addEntity({
    kind: 'unit', type, owner, x, y,
    hp: s.hp, maxHp: s.hp,
    archetype: s.archetype, cost: s.cost, damage: s.damage, range: s.range, speed: s.speed,
    order: null, path: null, targetId: null, cooldown: 0, angle: 0,
  });
  world.emit(EVENTS.UNIT_CREATED, { unitId: unit.id, owner, type, x, y });
  return unit;
}

/** Har tik: buyruq bo'yicha yurish (A* yo'l, itarilish, tiqilsa qayta hisoblash). */
export function updateMovement(world) {
  // STUB: Sardor almashtiradi
  void world;
}
