// Building.js — binolar: qo'yish, qurilish, ishlab chiqarish navbati (egasi: Salohiddin).
import { EVENTS } from '../core/Events.js';
import { getBuildingStats } from './buildingTypes.js';
import { TILE_SIZE } from '../core/constants.js';

const NOT_IMPLEMENTED = { ok: false, reason: 'notImplemented' };

/**
 * Bino entity'sini yaratadi va plitkalarni band qiladi. Hech narsa tekshirmaydi (pul, hudud) — faqat joy bo'shligini.
 * Yadro boshlang'ich bazani shu bilan yuklaydi (completed=true).
 * @returns {object|null} bino yoki joy band bo'lsa null
 */
export function createBuilding(world, owner, type, tx, ty, completed = false) {
  // STUB: Salohiddin almashtirishi mumkin (shu shakl va xatti-harakat saqlanadi)
  const s = getBuildingStats(type);
  if (!s || !world.grid.inBounds(tx, ty) || !world.grid.inBounds(tx + s.w - 1, ty + s.h - 1)) return null;
  if (!world.grid.isAreaFree(tx, ty, s.w, s.h)) return null;
  const center = { x: (tx + s.w / 2) * TILE_SIZE, y: (ty + s.h / 2) * TILE_SIZE };
  const b = world.addEntity({
    kind: 'building', type, owner,
    x: center.x, y: center.y,
    tx, ty, w: s.w, h: s.h,
    hp: completed ? s.hp : 1, maxHp: s.hp,
    completed, buildProgress: completed ? 1 : 0,
    queue: [], produceProgress: 0,
    rallyX: null, rallyY: null,
    armor: 0, cooldown: 0, targetId: null,
  });
  world.grid.occupy(tx, ty, s.w, s.h, b.id);
  world.emit(EVENTS.BUILDING_PLACED, { buildingId: b.id, owner, type, tx, ty });
  if (completed) world.emit(EVENTS.BUILDING_COMPLETED, { buildingId: b.id, owner, type });
  return b;
}

/**
 * BUILD buyrug'i: hudud (shtab/o'z binosidan 10 plitka), joy bo'sh va o'tiladigan, pul yetarli → pul yechiladi, qurilish boshlanadi.
 * @returns {{ok:boolean, reason?:string, building?:object}}
 */
export function placeBuilding(world, owner, type, tx, ty) {
  // STUB: Salohiddin almashtiradi
  void world; void owner; void type; void tx; void ty;
  return NOT_IMPLEMENTED;
}

/**
 * PRODUCE buyrug'i: bino qurilgan, bu turni chiqaradi, pul va 60 chegarasi yetarli → navbatga qo'shiladi, pul yechiladi.
 * @returns {{ok:boolean, reason?:string}}
 */
export function queueUnit(world, owner, buildingId, unitType) {
  // STUB: Salohiddin almashtiradi
  void world; void owner; void buildingId; void unitType;
  return NOT_IMPLEMENTED;
}

/**
 * CANCEL buyrug'i: navbatdagi OXIRGI birlikni bekor qiladi, pul qaytariladi.
 * @returns {{ok:boolean, reason?:string}}
 */
export function cancelUnit(world, owner, buildingId) {
  // STUB: Salohiddin almashtiradi
  void world; void owner; void buildingId;
  return NOT_IMPLEMENTED;
}

/** Har tik: qurilish jarayoni va navbatdagi birliklarni tayyorlash (tayyor bo'lsa createUnit). */
export function updateProduction(world) {
  // STUB: Salohiddin almashtiradi
  void world;
}
