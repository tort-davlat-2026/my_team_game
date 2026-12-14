// Unit.js — birlik yaratish va harakati (egasi: Sardor).
import { EVENTS } from '../core/Events.js';
import { getUnitStats } from './unitTypes.js';

/**
 * Yangi birlik yaratadi va 'unitCreated' hodisasini chiqaradi (CONTRACTS.md §4.2, §8.1).
 * 60 birlik chegarasini (UNIT_CAP) CHAQIRUVCHI tekshiradi: economy/queueUnit (navbat bilan),
 * mobilize qobiliyati; spawnStressArmy — sinov, istisno. Shuning uchun bu yerda tekshiruv yo'q.
 * @param {object} world
 * @param {string} owner — davlat ID
 * @param {'infantry'|'tank'|'artillery'|'special'} type
 * @param {number} x — piksel (markaz)
 * @param {number} y — piksel (markaz)
 * @returns {object} yaratilgan entity
 */
export function createUnit(world, owner, type, x, y) {
  const s = getUnitStats(world, owner, type);
  const unit = world.addEntity({
    kind: 'unit',
    type,
    owner,
    x,
    y,
    hp: s.hp,
    maxHp: s.hp,
    archetype: s.archetype,
    cost: s.cost,
    damage: s.damage,
    range: s.range,
    speed: s.speed,
    order: null, // buyruq: null | {type:'move'|'attackMove', x, y} | {type:'attack', targetId}
    path: null, // [{tx,ty}, ...] — null bo'lsa harakat tizimi qayta hisoblaydi
    targetId: null,
    cooldown: 0, // keyingi zarbagacha tiklar
    angle: 0, // qarash burchagi (radian), faqat chizish uchun
    // Sardorning ichki maydonlari (kontrakt §4.2 ruxsat beradi, boshqalar ishlatmaydi):
    pathIndex: 0, // path ichida navbatdagi plitka
    stuckTicks: 0, // tiqilib turgan tiklar (3 s → yo'lni qayta hisoblash)
  });
  world.emit(EVENTS.UNIT_CREATED, { unitId: unit.id, owner, type, x, y });
  return unit;
}

/** Har tik: buyruq bo'yicha yurish (A* yo'l, itarilish, tiqilsa qayta hisoblash). */
export function updateMovement(world) {
  // STUB: Sardor 3-qadamda almashtiradi
  void world;
}
