// Building.js — binolar: qo'yish, qurilish, ishlab chiqarish navbati (yadro; qonun 01-iqtisod, Q1).
// Qoidalar CONTRACTS §6, §8.2: narx oldindan olinadi (01, 4-band), bekor qilinsa 100% qaytadi (01, 6-band),
// qurilish vaqti = narx ÷ 20 s (01, 5-band), navbat PRODUCTION_QUEUE_MAX (01, 14-band).
import { EVENTS } from '../core/Events.js';
import { REJECT } from '../core/Commands.js';
import { getBuildingStats } from './buildingTypes.js';
import { getUnitStats } from '../units/unitTypes.js';
import { createUnit } from '../units/Unit.js';
import { secondsToTicks } from '../core/World.js';
import {
  TILE_SIZE, MAP_PX, BUILD_RADIUS, BUILD_TIME_DIVISOR, CANCEL_REFUND_RATIO, PRODUCTION_QUEUE_MAX, UNIT_CAP,
} from '../core/constants.js';

/** Yangi birlik uchun bo'sh plitka qidirish radiusi (plitka). */
const SPAWN_SEARCH_RADIUS = 6;

/**
 * Bino entity'sini yaratadi va plitkalarni band qiladi. Hech narsa tekshirmaydi (pul, hudud) — faqat joy bo'shligini.
 * Yadro boshlang'ich bazani shu bilan yuklaydi (completed=true).
 * @returns {object|null} bino yoki joy band bo'lsa null
 */
export function createBuilding(world, owner, type, tx, ty, completed = false) {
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

/** Ikki to'rtburchak (plitkada) orasidagi eng qisqa masofa, plitka. Ustma-ust bo'lsa 0. */
function rectGap(a, b) {
  const dx = Math.max(a.tx - (b.tx + b.w), 0, b.tx - (a.tx + a.w));
  const dy = Math.max(a.ty - (b.ty + b.h), 0, b.ty - (a.ty + a.h));
  return Math.hypot(dx, dy);
}

/**
 * Joy davlat hududidami: shtab yoki o'z QURIB BO'LINGAN binosidan BUILD_RADIUS ichida (qonun 01, 3-band).
 * Devor hudud bermaydi — aks holda devor zanjiri bilan butun xaritaga "o'rmalab" borish mumkin bo'lardi.
 * Umumiy qoida: Yadro ham, AI ham (view.entities bilan) shu funksiyani ishlatadi.
 * @param {Iterable<object>} entities — world.entities.values() yoki view.entities
 * @param {string} owner
 * @param {{tx:number, ty:number, w:number, h:number}} area
 */
export function isInTerritory(entities, owner, area) {
  for (const b of entities) {
    if (b.kind !== 'building' || b.owner !== owner || b.hp <= 0 || !b.completed || b.type === 'wall') continue;
    if (rectGap(area, b) <= BUILD_RADIUS) return true;
  }
  return false;
}

/**
 * BUILD buyrug'i: joy xaritada, bo'sh va o'tiladigan, hududda, pul yetarli → pul yechiladi, qurilish boshlanadi.
 * @returns {{ok:boolean, reason?:string, building?:object}}
 */
export function placeBuilding(world, owner, type, tx, ty) {
  const s = getBuildingStats(type);
  const country = world.countries[owner];
  if (!s || type === 'hq' || !country) return { ok: false, reason: REJECT.BAD_BUILDING };
  if (!world.grid.inBounds(tx, ty) || !world.grid.inBounds(tx + s.w - 1, ty + s.h - 1)) {
    return { ok: false, reason: REJECT.OUT_OF_BOUNDS };
  }
  if (!world.grid.isAreaFree(tx, ty, s.w, s.h)) return { ok: false, reason: REJECT.BLOCKED };
  if (!isInTerritory(world.entities.values(), owner, { tx, ty, w: s.w, h: s.h })) return { ok: false, reason: REJECT.NOT_IN_TERRITORY };
  if (country.money < s.cost) return { ok: false, reason: REJECT.NOT_ENOUGH_MONEY };

  // Narx to'liq va oldindan olinadi (qonun 01, 4-band)
  country.money -= s.cost;
  const building = createBuilding(world, owner, type, tx, ty, false);
  return { ok: true, building };
}

/** Bu bino shu davlat uchun qaysi birliklarni chiqaradi (maxsus birlik — config.special.producedAt). */
export function producesOf(world, building) {
  const list = [...(getBuildingStats(building.type)?.produces ?? [])];
  const special = world.countries[building.owner]?.config?.special;
  if (special && special.producedAt === building.type) list.push('special');
  return list;
}

/** Davlatning tirik birliklari + hamma navbatdagi birliklar soni (UNIT_CAP uchun). */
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
 * PRODUCE buyrug'i: bino qurilgan, bu turni chiqaradi, navbat to'lmagan, 60 chegarasi, pul → navbatga, pul yechiladi.
 * @returns {{ok:boolean, reason?:string}}
 */
export function queueUnit(world, owner, buildingId, unitType) {
  const b = world.entities.get(buildingId);
  const country = world.countries[owner];
  if (!b || b.kind !== 'building' || b.owner !== owner || !country) return { ok: false, reason: REJECT.BAD_BUILDING };
  if (!b.completed) return { ok: false, reason: REJECT.NOT_COMPLETED };
  if (!producesOf(world, b).includes(unitType)) return { ok: false, reason: REJECT.BAD_UNIT_TYPE };
  if (b.queue.length >= PRODUCTION_QUEUE_MAX) return { ok: false, reason: REJECT.QUEUE_FULL };
  if (unitsWithQueued(world, owner) >= UNIT_CAP) return { ok: false, reason: REJECT.UNIT_CAP };
  const { cost } = getUnitStats(world, owner, unitType);
  if (country.money < cost) return { ok: false, reason: REJECT.NOT_ENOUGH_MONEY };

  // Narx navbatga qo'yilganda olinadi (qonun 01, 14-band)
  country.money -= cost;
  b.queue.push(unitType);
  return { ok: true };
}

/**
 * CANCEL buyrug'i: navbatdagi OXIRGI birlikni bekor qiladi, pul CANCEL_REFUND_RATIO (100%) bilan qaytadi.
 * @returns {{ok:boolean, reason?:string}}
 */
export function cancelUnit(world, owner, buildingId) {
  const b = world.entities.get(buildingId);
  const country = world.countries[owner];
  if (!b || b.kind !== 'building' || b.owner !== owner || !country) return { ok: false, reason: REJECT.BAD_BUILDING };
  if (!b.queue || b.queue.length === 0) return { ok: false, reason: REJECT.QUEUE_EMPTY };
  const unitType = b.queue.pop();
  country.money += getUnitStats(world, owner, unitType).cost * CANCEL_REFUND_RATIO;
  // Birinchi (tayyorlanayotgan) birlik bekor qilinsa, jarayon noldan
  if (b.queue.length === 0) b.produceProgress = 0;
  return { ok: true };
}

/**
 * Yangi birlik joyi: binoning xarita markaziga qaragan tomonidagi qo'shni plitkadan eng yaqin o'tiladigan plitka.
 * @returns {{x:number, y:number}|null} piksel (plitka markazi) yoki joy topilmasa null
 */
export function spawnPoint(world, b) {
  const dx = MAP_PX / 2 - b.x;
  const dy = MAP_PX / 2 - b.y;
  let tx;
  let ty;
  if (Math.abs(dx) >= Math.abs(dy)) {
    tx = dx > 0 ? b.tx + b.w : b.tx - 1;
    ty = b.ty + Math.floor(b.h / 2);
  } else {
    tx = b.tx + Math.floor(b.w / 2);
    ty = dy > 0 ? b.ty + b.h : b.ty - 1;
  }
  const t = world.grid.nearestPassable(tx, ty, SPAWN_SEARCH_RADIUS);
  if (!t) return null;
  return { x: (t.tx + 0.5) * TILE_SIZE, y: (t.ty + 0.5) * TILE_SIZE };
}

/** Qurilish davomiyligi, tiklarda (narx ÷ BUILD_TIME_DIVISOR soniya, kamida 1 tik). */
export function constructionTicks(type) {
  return Math.max(1, secondsToTicks((getBuildingStats(type)?.cost ?? 0) / BUILD_TIME_DIVISOR));
}

/** Har tik: qurilish jarayoni va navbatdagi birliklarni tayyorlash (tayyor bo'lsa createUnit). */
export function updateProduction(world) {
  for (const b of [...world.entities.values()]) {
    if (b.kind !== 'building' || b.hp <= 0) continue;
    if (!b.completed) {
      advanceConstruction(world, b);
      continue;
    }
    if (b.queue.length > 0) advanceQueue(world, b);
  }
}

/** Qurilish: har tik progress va jon teng ulushda o'sadi (olingan zarar saqlanadi). */
function advanceConstruction(world, b) {
  const total = constructionTicks(b.type);
  b.buildProgress = Math.min(1, b.buildProgress + 1 / total);
  b.hp = Math.min(b.maxHp, b.hp + b.maxHp / total);
  if (b.buildProgress >= 1 - 1e-9) {
    b.buildProgress = 1;
    b.completed = true;
    world.emit(EVENTS.BUILDING_COMPLETED, { buildingId: b.id, owner: b.owner, type: b.type });
  }
}

/** Navbat: birinchi birlik buildTime soniyada tayyor bo'ladi; joy topilmasa keyingi tikda yana urinadi. */
function advanceQueue(world, b) {
  const unitType = b.queue[0];
  const need = Math.max(1, secondsToTicks(getUnitStats(world, b.owner, unitType).buildTime));
  if (b.produceProgress < need) b.produceProgress += 1;
  if (b.produceProgress < need) return;
  const p = spawnPoint(world, b);
  if (!p) return; // atrof to'la — kutadi
  const unit = createUnit(world, b.owner, unitType, p.x, p.y);
  if (b.rallyX !== null && b.rallyY !== null) unit.order = { type: 'move', x: b.rallyX, y: b.rallyY };
  b.queue.shift();
  b.produceProgress = 0;
}
