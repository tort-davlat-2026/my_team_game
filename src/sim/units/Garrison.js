// Garrison.js — garnizon (qonun 02, 8-band; 05, 5-band). Egasi: yadro (o'qituvchi).
// Generals'da: fuqaro binolariga piyoda kiradi va ichidan otadi; bino 35 % jondan tushsa hamma chiqariladi.
// Bizda: markaz atrofidagi xarobalar (world.ruins) — GARRISON.SLOTS tagacha piyoda, ichidan masofa + RANGE_BONUS_TILES,
// ichidagilar nishon bo'lmaydi (dushman xarobani otadi), xaroba EVICT_HP_RATIO dan tushsa hamma chiqadi va kirish yopiladi.
// Bir xarobada bir vaqtda bitta davlat. Har qanday harakat buyrug'i (MOVE, ATTACK, STOP...) ichidagini chiqaradi.
import { healEntity } from '../core/World.js';
import { GARRISON, TACTICS, TICKS_PER_SECOND, TILE_SIZE, hasTag } from '../core/constants.js';
import { EVENTS } from '../core/Events.js';
import { distanceTo } from '../core/geometry.js';

/** Xarobaga kirsa bo'ladimi (jon chegarasi, bo'sh joy, egasi). Sabab qaytaradi yoki null. */
export function garrisonProblem(ruin, owner) {
  if (!ruin || ruin.kind !== 'ruin' || ruin.hp <= ruin.maxHp * GARRISON.EVICT_HP_RATIO) return 'badTarget';
  if (ruin.owner && ruin.owner !== owner) return 'badTarget'; // boshqa davlat ichida
  if (ruin.garrison.length >= GARRISON.SLOTS) return 'limitReached';
  return null;
}

/** Xaroba chetidan eng yaqin o'tiladigan plitka markazi (piksel) — kirish uchun yurish nuqtasi. */
export function approachPoint(world, ruin) {
  const t = world.grid.nearestPassable(ruin.tx + Math.floor(ruin.w / 2), ruin.ty + Math.floor(ruin.h / 2), ruin.w + ruin.h)
    ?? { tx: ruin.tx, ty: ruin.ty };
  return { x: (t.tx + 0.5) * TILE_SIZE, y: (t.ty + 0.5) * TILE_SIZE };
}

/** Xaroba atrofidagi bo'sh plitkalar (halqa bo'yicha, yaqinidan uzog'iga) — chiqishda joylash uchun. */
function exitSpots(world, ruin, count) {
  const spots = [];
  for (let r = 1; spots.length < count && r <= ruin.w + ruin.h + 2; r++) {
    for (let y = ruin.ty - r; y < ruin.ty + ruin.h + r && spots.length < count; y++) {
      for (let x = ruin.tx - r; x < ruin.tx + ruin.w + r && spots.length < count; x++) {
        const onRing = x === ruin.tx - r || x === ruin.tx + ruin.w + r - 1 || y === ruin.ty - r || y === ruin.ty + ruin.h + r - 1;
        if (onRing && world.grid.passable(x, y)) spots.push({ x: (x + 0.5) * TILE_SIZE, y: (y + 0.5) * TILE_SIZE });
      }
    }
  }
  return spots;
}

function clearMovement(u) {
  u.order = null;
  u.plannedOrder = null;
  u.targetId = null;
  u.inRange = false;
  u.path = null;
  u.moveGoal = null;
  u.chaseGoal = null;
  u.autoChase = null;
  u.arrivedKey = null;
  u.noPath = false;
}

/** Piyoda xarobaga kiradi: markazda turadi, buyruqlari tozalanadi. */
export function enterGarrison(world, u, ruin) {
  clearMovement(u);
  u.garrisonId = ruin.id;
  u.x = ruin.x;
  u.y = ruin.y;
  ruin.garrison.push(u.id);
  ruin.owner = u.owner;
  world.emit(EVENTS.GARRISON_ENTERED, { unitId: u.id, owner: u.owner, ruinId: ruin.id });
}

/** Birlik xarobadan chiqadi (buyruq, chiqarish yoki vayrona). spot — qo'yiladigan nuqta (bo'lmasa topiladi). */
export function leaveGarrison(world, u, reason = 'order', spot = null) {
  const ruin = world.getEntity(u.garrisonId);
  u.garrisonId = null;
  if (!ruin) return;
  const i = ruin.garrison.indexOf(u.id);
  if (i >= 0) ruin.garrison.splice(i, 1);
  if (ruin.garrison.length === 0) ruin.owner = null;
  const p = spot ?? exitSpots(world, ruin, 1)[0] ?? approachPoint(world, ruin);
  u.x = p.x;
  u.y = p.y;
  world.emit(EVENTS.GARRISON_LEFT, { unitId: u.id, owner: u.owner, ruinId: ruin.id, reason });
}

/** Hammani chiqarish (jon chegarasi yoki vayrona). */
export function evictAll(world, ruin, reason) {
  const ids = [...ruin.garrison];
  const spots = exitSpots(world, ruin, ids.length);
  ids.forEach((id, k) => {
    const u = world.getEntity(id);
    if (u) leaveGarrison(world, u, reason, spots[k] ?? null);
  });
  ruin.garrison = [];
  ruin.owner = null;
}

/** Har tik: o'lganlarni ro'yxatdan olish, jon chegarasi, 'enter' buyrug'i bilan kelganlarni kiritish. */
export function updateGarrison(world) {
  for (const ruin of world.ruins) {
    if (ruin.garrison.length) {
      ruin.garrison = ruin.garrison.filter((id) => {
        const u = world.getEntity(id);
        return u && u.hp > 0 && u.garrisonId === ruin.id;
      });
      if (ruin.garrison.length === 0) ruin.owner = null;
    }
    if (ruin.garrison.length && ruin.hp <= ruin.maxHp * GARRISON.EVICT_HP_RATIO) {
      evictAll(world, ruin, ruin.hp <= 0 ? 'destroyed' : 'evicted');
    }
  }
  const enterPx = GARRISON.ENTER_TILES * TILE_SIZE;
  for (const u of world.entities.values()) {
    if (u.kind !== 'unit' || u.hp <= 0 || u.order?.type !== 'enter') continue;
    const ruin = world.getEntity(u.order.ruinId);
    if (garrisonProblem(ruin, u.owner)) {
      u.order = null; // joy yo'q, egasi boshqa yoki xaroba yaroqsiz — buyruq tugaydi
      continue;
    }
    if (distanceTo(u.x, u.y, { kind: 'building', tx: ruin.tx, ty: ruin.ty, w: ruin.w, h: ruin.h }) <= enterPx) enterGarrison(world, u, ruin);
  }
  for (const r of world.ruins) {
    if (!r.owner || r.style !== 'garage' || !r.garrison.length) continue;
    for (const u of world.entities.values()) {
      if (u.kind !== 'unit' || u.owner !== r.owner || u.airborne || u.naval || !hasTag(u, 'vehicle') || u.hp >= u.maxHp) continue;
      if (u.lastDamageTick != null && u.lastDamageTick >= 0 && world.tick - u.lastDamageTick < TACTICS.SAFE_SECONDS * TICKS_PER_SECOND) continue;
      if (Math.hypot(u.x - r.x, u.y - r.y) <= TACTICS.GARAGE_RADIUS * TILE_SIZE) {
        healEntity(u, u.maxHp * TACTICS.REPAIR_PER_SECOND / TICKS_PER_SECOND, world.tick);
      }
    }
  }
}
