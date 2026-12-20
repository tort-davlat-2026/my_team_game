// Building.js — binolar: qo'yish, qurilish, ishlab chiqarish navbati, sotish, ta'mir, energiya (yadro; qonun 01, 03; Q2).
// Qoidalar CONTRACTS §6, §8.2:
// - bino QURUVCHI bilan quriladi, qurilish radiusi yo'q: ochilgan, bo'sh, quruvchi yetib boradigan joy (01, 2–3, 5-band);
// - narx oldindan olinadi (01, 4-band), qurilayotgan bino bekor/sotilsa 100% (01, 6-band), qurilgan bino 50% (01, 15-band);
// - bino zinapoyasi requires, turga chegara limit (03, 1- va 9-band);
// - energiya kamomadi qurilish va ishlab chiqarishni sekinlashtiradi (01, 13-band);
// - navbat PRODUCTION_QUEUE_MAX (9), CANCEL istalgan o'rindan (01, 14-band).
import { distanceTo } from '../core/geometry.js';
import { EVENTS } from '../core/Events.js';
import { REJECT } from '../core/Commands.js';
import { getBuildingStats } from './buildingTypes.js';
import { getUnitStats } from '../units/unitTypes.js';
import { createUnit } from '../units/Unit.js';
import { promoteUnit } from '../units/Veterancy.js';
import { powerLevel } from './GeneralPowers.js';
import { findPath } from '../units/Pathfinding.js';
import { secondsToTicks, healEntity } from '../core/World.js';
import {
  UPGRADES, UNIT_STATS, TILE_SIZE, MAP_PX, BUILD_TIME_DIVISOR, CANCEL_REFUND_RATIO, PRODUCTION_QUEUE_MAX, FOG,
  SUPPLY_CENTER_GAP, SELL_REFUND_RATIO, SELL_SECONDS, REPAIR_RATE, REPAIR_REACH, TICKS_PER_SECOND, POWER, TERRAIN, PORT_SHORE_MIN_WATER, UNLOCK_ALL, unitCapOf, GENERAL_POWERS, JET, hasTag } from '../core/constants.js';
import { assignBuilderTask, approachTile, updateBuilders } from './Workers.js';

/** Yangi birlik uchun bo'sh plitka qidirish radiusi (plitka). */
const SPAWN_SEARCH_RADIUS = 6;

/**
 * Bino entity'sini yaratadi va plitkalarni band qiladi. Hech narsa tekshirmaydi (pul, talab) — faqat joy bo'shligini.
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
    // Qurilish 1 jondan boshlanadi (qonun 01, 5-band)
    hp: completed ? s.hp : 1, maxHp: s.hp,
    completed, buildProgress: completed ? 1 : 0,
    upgrades: new Set(),
    queue: [], produceProgress: 0,
    rallyX: null, rallyY: null,
    armor: 0, cooldown: 0, targetId: null,
    selling: null, // {untilTick} — sotilyapti (qonun 01, 15-band)
  });
  world.grid.occupy(tx, ty, s.w, s.h, b.id);
  world.emit(EVENTS.BUILDING_PLACED, { buildingId: b.id, owner, type, tx, ty });
  if (completed) world.emit(EVENTS.BUILDING_COMPLETED, { buildingId: b.id, owner, type });
  return b;
}

/** Ikki to'rtburchak (plitkada) orasidagi eng qisqa masofa, plitka. Ustma-ust bo'lsa 0. */
export function rectGap(a, b) {
  const dx = Math.max(a.tx - (b.tx + b.w), 0, b.tx - (a.tx + a.w));
  const dy = Math.max(a.ty - (b.ty + b.h), 0, b.ty - (a.ty + a.h));
  return Math.hypot(dx, dy);
}

/**
 * Joy bu binoga yaroqlimi — quruvchi, talab va puldan tashqari hamma shart (qonun 01, 3-band). Yadro ham, AI ham
 * (view.grid, view.fog, view.supplies bilan), BuildMenu ham shu funksiyani ishlatadi — qoida bitta joyda.
 * @param {{grid:object, fog:Uint8Array|null, supplies:object[]}} map — grid, shu davlatning tumani (yoki null), omborlar
 * @returns {string|null} REJECT sababi yoki null (joy yaroqli)
 */
export function placementProblem(map, type, tx, ty) {
  const s = getBuildingStats(type);
  const { grid, fog, supplies, exits } = map;
  if (!s) return REJECT.BAD_BUILDING;
  if (!grid.inBounds(tx, ty) || !grid.inBounds(tx + s.w - 1, ty + s.h - 1)) return REJECT.OUT_OF_BOUNDS;
  // (a) hamma plitkalar o't va bo'sh (ko'prik ustiga bino qurilmaydi)
  if (!grid.isAreaFree(tx, ty, s.w, s.h)) return REJECT.BLOCKED;
  for (let y = ty; y < ty + s.h; y++) for (let x = tx; x < tx + s.w; x++) if (grid.terrainAt(x, y) === TERRAIN.BRIDGE) return REJECT.BLOCKED;
  // (a2) eshiklar (I-3): yangi bino o'z binolarining chiqish plitkasini (map.exits, ixtiyoriy) bosmaydi
  const inArea = (p) => p.tx >= tx && p.tx < tx + s.w && p.ty >= ty && p.ty < ty + s.h;
  if (exits?.some(inArea)) return REJECT.BLOCKED;
  // (b) hech biri "hali ko'rilmagan" emas
  if (fog) {
    for (let y = ty; y < ty + s.h; y++) {
      for (let x = tx; x < tx + s.w; x++) if (fog[y * grid.width + x] === FOG.HIDDEN) return REJECT.NOT_EXPLORED;
    }
  }
  // (c) port — qirg'oqda: bino chetiga kamida PORT_SHORE_MIN_WATER suv plitkasi tegib turadi
  if (type === 'port' && shoreWater(grid, tx, ty, s.w, s.h) < PORT_SHORE_MIN_WATER) return REJECT.NOT_SHORE;
  // (d) ta'minot markazi ombordan uzoqda
  if (type === 'supplyCenter') {
    const area = { tx, ty, w: s.w, h: s.h };
    for (const sp of supplies ?? []) if (rectGap(area, sp) < SUPPLY_CENTER_GAP) return REJECT.NEAR_SUPPLY;
  }
  return null;
}

/**
 * Eshikli (birlik chiqaradigan) yangi binoning o'z eshigi bo'sh bo'lishi kerak (I-3) — aks holda `blocked`.
 * Port eshigi suvda — tekshirilmaydi. `placeBuilding` va AI `canPlace` `placementProblem` dan keyin chaqiradi.
 */
export function doorProblem(grid, type, tx, ty) {
  const s = getBuildingStats(type);
  if (!s || !(s.produces?.length > 0) || s.produces.every((t) => UNIT_STATS[t]?.naval)) return null;
  const door = exitTile({ tx, ty, w: s.w, h: s.h });
  return grid.passable(door.tx, door.ty) ? null : REJECT.BLOCKED;
}

/** To'rtburchak chetiga (4 tomondan) tegib turgan suv plitkalari soni. */
export function shoreWater(grid, tx, ty, w, h) {
  let n = 0;
  const water = (x, y) => (grid.terrainAt(x, y) === TERRAIN.WATER ? 1 : 0);
  for (let x = tx; x < tx + w; x++) n += water(x, ty - 1) + water(x, ty + h);
  for (let y = ty; y < ty + h; y++) n += water(tx - 1, y) + water(tx + w, y);
  return n;
}

/**
 * Bino zinapoyasi va chegara (qonun 03, 1- va 9-band).
 * @param {Iterable<object>} entities — world.entities.values() yoki view.entities
 * @returns {string|null} REJECT.NOT_UNLOCKED, REJECT.LIMIT_REACHED yoki null
 */
export function unlockProblem(entities, owner, type) {
  const s = getBuildingStats(type);
  if (!s) return REJECT.BAD_BUILDING;
  const have = new Set();
  let count = 0;
  for (const e of entities) {
    if (e.kind !== 'building' || e.owner !== owner || e.hp <= 0) continue;
    if (e.type === type) count += 1;
    if (e.completed) have.add(e.type);
  }
  // UNLOCK_ALL dagi davlatga zinapoya talabi yo'q (qonun 03, 12-band)
  if (!UNLOCK_ALL.countries.includes(owner)) for (const req of s.requires ?? []) if (!have.has(req)) return REJECT.NOT_UNLOCKED;
  if (s.limit !== undefined && count >= s.limit) return REJECT.LIMIT_REACHED;
  return null;
}

/**
 * Quruvchini tanlash: builderId berilsa — o'sha (o'z tirik quruvchisi bo'lsin), aks holda vazifasiz quruvchilardan,
 * ular yo'q bo'lsa hammasidan (x, y) ga eng yaqini. Teng masofada — birinchisi (id tartibi).
 * @returns {object|null}
 */
export function chooseBuilder(world, owner, builderId, x, y) {
  if (builderId !== null && builderId !== undefined) {
    const u = world.entities.get(builderId);
    return u && u.kind === 'unit' && hasTag(u, 'builder') && u.owner === owner && u.hp > 0 ? u : null;
  }
  let best = null;
  let bestKey = Infinity;
  for (const u of world.entities.values()) {
    if (u.kind !== 'unit' || u.type !== 'builder' || u.owner !== owner || u.hp <= 0) continue;
    const busy = u.task ? 1 : 0;
    const key = busy * MAP_PX * 4 + Math.hypot(u.x - x, u.y - y);
    if (key < bestKey) {
      best = u;
      bestKey = key;
    }
  }
  return best;
}

/** Quruvchi to'rtburchak yoniga yetib bora oladimi. @returns {{tx,ty}|null} yetib boradigan qo'shni plitka */
function reachableApproach(world, builder, area) {
  const goal = approachTile(world.grid, area, builder.x, builder.y);
  if (!goal) return null;
  const from = world.grid.worldToTile(builder.x, builder.y);
  return findPath(world.grid, from, goal) ? goal : null;
}

/**
 * BUILD buyrug'i. Tekshiruv tartibi: badBuilding → outOfBounds → blocked → notExplored → nearSupply → notUnlocked →
 * limitReached → noBuilder → noPath → notEnoughMoney. Muvaffaqiyatda pul yechiladi, 1 jonli "skelet" qo'yiladi va
 * quruvchi unga yuboriladi.
 * @returns {{ok:boolean, reason?:string, building?:object}}
 */
export function placeBuilding(world, owner, type, tx, ty, builderId = null) {
  const s = getBuildingStats(type);
  const country = world.countries[owner];
  if (!s || !country) return { ok: false, reason: REJECT.BAD_BUILDING }; // shtab ham — faqat eskisi yo'q bo'lsa (limit)
  const problem = placementProblem(
    { grid: world.grid, fog: world.vision?.[owner] ?? null, supplies: world.supplies, exits: producerExits(world.entities.values(), owner) },
    type, tx, ty,
  );
  if (problem) return { ok: false, reason: problem };
  const door = doorProblem(world.grid, type, tx, ty);
  if (door) return { ok: false, reason: door };
  const locked = unlockProblem(world.entities.values(), owner, type);
  if (locked) return { ok: false, reason: locked };
  const area = { tx, ty, w: s.w, h: s.h };
  const builder = chooseBuilder(world, owner, builderId, (tx + s.w / 2) * TILE_SIZE, (ty + s.h / 2) * TILE_SIZE);
  if (!builder) return { ok: false, reason: REJECT.NO_BUILDER };
  const goal = reachableApproach(world, builder, area);
  if (!goal) return { ok: false, reason: REJECT.NO_PATH };
  if (country.money < s.cost) return { ok: false, reason: REJECT.NOT_ENOUGH_MONEY };

  // Narx to'liq va oldindan olinadi (qonun 01, 4-band)
  country.money -= s.cost;
  const building = createBuilding(world, owner, type, tx, ty, false);
  assignBuilderTask(builder, 'build', building.id, goal);
  return { ok: true, building };
}

/**
 * REPAIR buyrug'i: quruvchi chala binoni qurishni davom ettiradi yoki butunini bepul ta'mirlaydi (qonun 01, 5-, 16-band).
 * @returns {{ok:boolean, reason?:string}}
 */
export function repairBuilding(world, owner, buildingId, builderId = null) {
  const b = world.entities.get(buildingId);
  if (!b || b.kind !== 'building' || b.owner !== owner || b.hp <= 0 || b.selling) return { ok: false, reason: REJECT.BAD_BUILDING };
  if (b.completed && b.hp >= b.maxHp) return { ok: false, reason: REJECT.NOTHING_TO_REPAIR };
  const builder = chooseBuilder(world, owner, builderId, b.x, b.y);
  if (!builder) return { ok: false, reason: REJECT.NO_BUILDER };
  const goal = reachableApproach(world, builder, b);
  if (!goal) return { ok: false, reason: REJECT.NO_PATH };
  assignBuilderTask(builder, b.completed ? 'repair' : 'build', b.id, goal);
  return { ok: true };
}

/**
 * SELL buyrug'i: qurilayotgan bino — darhol 100%; qurilgan — navbatdagi pul darhol 100% qaytadi, bino ishlamay
 * qoladi va SELL_SECONDS dan keyin narxning SELL_REFUND_RATIO ulushi to'lanadi (qonun 01, 6-, 14-, 15-band).
 * Shtab sotilmaydi: hozir shtab yo'qolsa davlat chiqadi (g'alaba qoidasi — qonun 03, 10-band — keyin).
 */
export function sellBuilding(world, owner, buildingId) {
  const b = world.entities.get(buildingId);
  const country = world.countries[owner];
  if (!b || b.kind !== 'building' || b.owner !== owner || b.hp <= 0 || !country || b.type === 'hq') {
    return { ok: false, reason: REJECT.BAD_BUILDING };
  }
  if (b.selling) return { ok: false, reason: REJECT.ALREADY_SELLING };
  const cost = getBuildingStats(b.type).cost;
  if (!b.completed) {
    const refund = cost * CANCEL_REFUND_RATIO;
    country.money += refund;
    world.removeEntity(b.id);
    world.emit(EVENTS.BUILDING_SOLD, { buildingId: b.id, owner, type: b.type, refund });
    return { ok: true };
  }
  refundQueue(world, b);
  b.selling = { untilTick: world.tick + secondsToTicks(SELL_SECONDS) };
  return { ok: true };
}

/** Navbatdagi hamma birliklar puli 100% qaytadi. */
function refundQueue(world, b) {
  const country = world.countries[b.owner];
  for (const unitType of b.queue) country.money += getUnitStats(world, b.owner, unitType).cost * CANCEL_REFUND_RATIO;
  b.queue = [];
  b.produceProgress = 0;
}

/** Bu bino shu davlat uchun qaysi birliklarni chiqaradi (maxsus birlik — config.special.producedAt). */
/**
 * Yig'ilish nuqtasi (qonun 01, 14-band; manba-kod I-5): faqat o'z, tirik, birlik chiqaradigan binoga.
 * x,y null — o'chirish. @returns {{ok:boolean, reason?:string}}
 */
export function setRally(world, owner, buildingId, x, y) {
  const b = world.entities.get(buildingId);
  if (!b || b.kind !== 'building' || b.owner !== owner || b.hp <= 0) return { ok: false, reason: REJECT.BAD_BUILDING };
  if (!producesOf(world, b).length) return { ok: false, reason: REJECT.BAD_BUILDING };
  b.rallyX = x;
  b.rallyY = y;
  return { ok: true };
}

export function producesOf(world, building) {
  const list = [...(getBuildingStats(building.type)?.produces ?? [])];
  const config = world.countries[building.owner]?.config;
  const special = config?.special;
  list.push(...(config?.extraProduction?.[building.type] ?? []));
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

/** Reaktiv samolyotlar chegarasi: qo'nish joylari (aerodrom, texnologiya markazi — bitgan, sotilmayotgan) × JET.PAD_SLOTS. */
export function jetCapOf(world, owner) {
  let pads = 0;
  for (const b of world.buildingsOf(owner)) {
    if ((b.type === 'airfield' || b.type === 'techCenter') && b.completed && !b.selling && b.hp > 0) pads += 1;
  }
  return pads * JET.PAD_SLOTS;
}

/** Tirik reaktivlar + navbatdagi reaktivlar. */
export function jetsWithQueued(world, owner) {
  let n = 0;
  for (const e of world.entities.values()) {
    if (e.owner !== owner) continue;
    if (e.kind === 'unit' && e.jet && e.hp > 0) n += 1;
    else if (e.kind === 'building' && e.queue) n += e.queue.filter((t) => UNIT_STATS[t]?.jet).length;
  }
  return n;
}

export function missingUnitRequirement(buildings, owner, unitType) {
  const requirements = UNIT_STATS[unitType]?.requires;
  if (!requirements || UNLOCK_ALL.countries.includes(owner)) return null; // qonun 03, 12-band
  return requirements.find(type => !buildings.some(b => b.kind === 'building' && b.owner === owner &&
    b.type === type && b.completed && b.hp > 0 && !b.selling)) ?? null;
}

/**
 * PRODUCE buyrug'i: bino qurilgan va sotilmayapti, bu turni chiqaradi, navbat to'lmagan, 60 chegarasi, pul →
 * navbatga, pul yechiladi.
 * @returns {{ok:boolean, reason?:string}}
 */
export function queueUnit(world, owner, buildingId, unitType) {
  const b = world.entities.get(buildingId);
  const country = world.countries[owner];
  if (!b || b.kind !== 'building' || b.owner !== owner || !country || b.selling) return { ok: false, reason: REJECT.BAD_BUILDING };
  if (!b.completed) return { ok: false, reason: REJECT.NOT_COMPLETED };
  if (!producesOf(world, b).includes(unitType)) return { ok: false, reason: REJECT.BAD_UNIT_TYPE };
  if (missingUnitRequirement(world.buildingsOf(owner), owner, unitType)) return { ok: false, reason: REJECT.NOT_UNLOCKED };
  // Maxsus birlik — 1-unvon general kuchi bilan ochiladi (qonun 03, 6-band)
  if (unitType === 'special' && powerLevel(world, owner, 'special') === 0) return { ok: false, reason: REJECT.NOT_UNLOCKED };
  if (b.queue.length >= PRODUCTION_QUEUE_MAX) return { ok: false, reason: REJECT.QUEUE_FULL };
  if (unitsWithQueued(world, owner) >= unitCapOf(owner, !world.countries[owner]?.controller)) return { ok: false, reason: REJECT.UNIT_CAP };
  // Reaktiv samolyot soni aerodrom o'rinlari bilan chegaralangan (qonun 02, 15-band): har qo'nish joyi JET.PAD_SLOTS
  if (UNIT_STATS[unitType]?.jet && jetsWithQueued(world, owner) >= jetCapOf(world, owner)) return { ok: false, reason: REJECT.LIMIT_REACHED };
  const { cost } = getUnitStats(world, owner, unitType);
  if (country.money < cost) return { ok: false, reason: REJECT.NOT_ENOUGH_MONEY };

  // Narx navbatga qo'yilganda olinadi (qonun 01, 14-band)
  country.money -= cost;
  b.queue.push(unitType);
  return { ok: true };
}

/**
 * CANCEL buyrug'i: navbatdagi index-o'rindagi (berilmasa oxirgi) birlik bekor, pul 100% qaytadi (qonun 01, 14-band).
 * @returns {{ok:boolean, reason?:string}}
 */
export function cancelUnit(world, owner, buildingId, index) {
  const b = world.entities.get(buildingId);
  const country = world.countries[owner];
  if (!b || b.kind !== 'building' || b.owner !== owner || !country) return { ok: false, reason: REJECT.BAD_BUILDING };
  if (!b.queue || b.queue.length === 0) return { ok: false, reason: REJECT.QUEUE_EMPTY };
  const i = index === undefined || index === null ? b.queue.length - 1 : index;
  if (i < 0 || i >= b.queue.length) return { ok: false, reason: REJECT.QUEUE_EMPTY };
  const [unitType] = b.queue.splice(i, 1);
  country.money += getUnitStats(world, owner, unitType).cost * CANCEL_REFUND_RATIO;
  // Birinchi (tayyorlanayotgan) birlik bekor qilinsa, jarayon noldan
  if (i === 0) b.produceProgress = 0;
  return { ok: true };
}

/**
 * Yangi birlik joyi: binoning xarita markaziga qaragan tomonidagi qo'shni plitkadan eng yaqin o'tiladigan plitka.
 * @returns {{x:number, y:number}|null} piksel (plitka markazi) yoki joy topilmasa null
 */
/**
 * Binoning chiqish plitkasi (eshigi): xarita markaziga qaragan tomon o'rtasi (qonun 01, 3-band; manba-kod I-3).
 * Yangi birlik shu yerda (yoki eng yaqin bo'sh plitkada) paydo bo'ladi; birlik chiqaradigan binoning eshigi oldiga
 * bino qurilmaydi (`placementProblem` → `blocked`). `b` da tx, ty, w, h bo'lishi yetarli (view dagi bino ham).
 */
export function exitTile(b) {
  const cx = (b.tx + b.w / 2) * TILE_SIZE;
  const cy = (b.ty + b.h / 2) * TILE_SIZE;
  const dx = MAP_PX / 2 - cx;
  const dy = MAP_PX / 2 - cy;
  if (Math.abs(dx) >= Math.abs(dy)) return { tx: dx > 0 ? b.tx + b.w : b.tx - 1, ty: b.ty + Math.floor(b.h / 2) };
  return { tx: b.tx + Math.floor(b.w / 2), ty: dy > 0 ? b.ty + b.h : b.ty - 1 };
}

/** Birlik chiqaradigan (eshikli) o'z binolarining chiqish plitkalari — `placementProblem` uchun `exits`. */
export function producerExits(buildings, owner) {
  const out = [];
  for (const b of buildings) {
    if (b.kind !== 'building' || b.owner !== owner || b.hp <= 0 || !(getBuildingStats(b.type)?.produces?.length > 0)) continue;
    out.push(exitTile(b));
  }
  return out;
}

export function spawnPoint(world, b, naval = false) {
  if (naval) {
    // Kema: bino atrofidagi eng yaqin suv plitkasi (port qirg'oqda)
    const g = world.grid.navalView();
    const t = g.nearestPassable(b.tx + Math.floor(b.w / 2), b.ty + Math.floor(b.h / 2), SPAWN_SEARCH_RADIUS);
    return t ? { x: (t.tx + 0.5) * TILE_SIZE, y: (t.ty + 0.5) * TILE_SIZE } : null;
  }
  const { tx, ty } = exitTile(b);
  const t = world.grid.nearestPassable(tx, ty, SPAWN_SEARCH_RADIUS);
  if (!t) return null;
  return { x: (t.tx + 0.5) * TILE_SIZE, y: (t.ty + 0.5) * TILE_SIZE };
}

/** Qurilish davomiyligi, tiklarda (narx ÷ BUILD_TIME_DIVISOR soniya, kamida 1 tik), energiya to'liq bo'lganda. */
export function constructionTicks(type) {
  return Math.max(1, secondsToTicks((getBuildingStats(type)?.cost ?? 0) / BUILD_TIME_DIVISOR));
}

// ---------------------------------------------------------------------------
// Energiya (qonun 01, 13-band)
// ---------------------------------------------------------------------------

/**
 * Har davlatning energiyasini qayta hisoblaydi: faqat QURIB BO'LINGAN binolar. Qiymat o'zgarsa 'powerChanged'.
 * Natija: country.power = {produced, used}.
 */
export function updatePower(world) {
  const sums = {};
  for (const id of Object.keys(world.countries)) sums[id] = { produced: 0, used: 0 };
  for (const b of world.entities.values()) {
    if (b.kind !== 'building' || !b.completed || b.hp <= 0 || !sums[b.owner]) continue;
    const p = getBuildingStats(b.type)?.power ?? 0;
    if (p > 0) sums[b.owner].produced += p + (b.upgrades?.has('boost') ? UPGRADES.boost.power : 0);
    else sums[b.owner].used -= p;
  }
  for (const [id, c] of Object.entries(world.countries)) {
    const s = sums[id];
    if (!c.power) c.power = { produced: 0, used: 0 };
    if (c.power.produced === s.produced && c.power.used === s.used) continue;
    c.power = s;
    world.emit(EVENTS.POWER_CHANGED, { countryId: id, produced: s.produced, used: s.used });
  }
}

/** Energiya yetadimi (iste'mol ≤ ishlab chiqarish). */
export function hasPower(country) {
  const p = country?.power;
  return !p || p.used <= p.produced;
}

/**
 * Radar (minimap) bormi (qonun 02, 13-band): qurib bo'lingan shtab bor va energiya yetadi. Hamma davlatga bir xil.
 */
export function hasRadar(world, owner) {
  const country = world.countries[owner];
  if (!country?.alive) return false;
  const hq = world.buildingsOf(owner).some((b) => b.type === 'hq' && b.completed && b.hp > 0);
  return hq && hasPower(country);
}

/**
 * Qurilish va ishlab chiqarish tezligi: energiya yetsa 1, aks holda produced/used ∈ [MIN_RATE, MAX_RATE].
 * Stansiyasi yo'q (produced = 0) davlat — MIN_RATE.
 */
export function powerRate(country) {
  if (hasPower(country)) return 1;
  const { produced, used } = country.power;
  return Math.min(POWER.MAX_RATE, Math.max(POWER.MIN_RATE, produced / used));
}

// ---------------------------------------------------------------------------
// Har tik
// ---------------------------------------------------------------------------

/** Har tik: quruvchilar, qurilish jarayoni, ta'mir, sotish va navbatdagi birliklarni tayyorlash. */
export function updateProduction(world) {
  const stations = new Map();
  const working = updateBuilders(world); // Map(buildingId → 'build'|'repair') — yonida ishlayotgan quruvchi bor
  for (const b of [...world.entities.values()]) {
    if (b.kind !== 'building' || b.hp <= 0) continue;
    if (b.selling) {
      if (world.tick >= b.selling.untilTick) finishSale(world, b);
      continue;
    }
    const rate = powerRate(world.countries[b.owner]);
    if (!b.completed) {
      if (working.get(b.id) === 'build') advanceConstruction(world, b, rate);
      continue;
    }
    if (working.get(b.id) === 'repair') healEntity(b, (b.maxHp * REPAIR_RATE) / TICKS_PER_SECOND, world.tick);
    if (b.type === 'barracks' || b.type === 'factory') {
      if (!stations.has(b.owner)) stations.set(b.owner, { infantry: [], vehicle: [] });
      const group = b.type === 'barracks' ? 'infantry' : 'vehicle';
      stations.get(b.owner)[group].push(b);
    }
    if (b.queue.length > 0) advanceQueue(world, b, rate);
  }
  // Bir necha bino qamrovi ustma-ust tushsa ham tiklanish tezligi bir xil.
  if (!stations.size) return;
  for (const u of world.entities.values()) {
    if (u.kind !== 'unit' || u.hp <= 0 || u.hp >= u.maxHp || u.naval) continue;
    const nearby = stations.get(u.owner)?.[u.archetype];
    if (nearby?.some(b => distanceTo(u.x, u.y, b) <= REPAIR_REACH * TILE_SIZE)) {
      healEntity(u, u.maxHp * REPAIR_RATE / TICKS_PER_SECOND, world.tick);
    }
  }
}

function finishSale(world, b) {
  const refund = getBuildingStats(b.type).cost * SELL_REFUND_RATIO;
  const country = world.countries[b.owner];
  if (country) country.money += refund;
  world.removeEntity(b.id);
  world.emit(EVENTS.BUILDING_SOLD, { buildingId: b.id, owner: b.owner, type: b.type, refund });
}

/** Qurilish: progress va jon teng ulushda o'sadi (olingan zarar saqlanadi), tezlik — energiya bo'yicha. */
function advanceConstruction(world, b, rate) {
  const total = constructionTicks(b.type);
  b.buildProgress = Math.min(1, b.buildProgress + rate / total);
  b.hp = Math.min(b.maxHp, b.hp + (b.maxHp * rate) / total);
  if (b.buildProgress >= 1 - 1e-9) {
    b.buildProgress = 1;
    b.completed = true;
    world.emit(EVENTS.BUILDING_COMPLETED, { buildingId: b.id, owner: b.owner, type: b.type });
    // Har yangi ta'minot markazi bitta bepul yig'uvchi bilan keladi (qonun 01, 8-band)
    if (b.type === 'supplyCenter' && unitsWithQueued(world, b.owner) < unitCapOf(b.owner, !world.countries[b.owner]?.controller)) {
      const p = spawnPoint(world, b);
      if (p) createUnit(world, b.owner, 'collector', p.x, p.y);
    }
  }
}

/** Navbat: birinchi birlik buildTime soniyada (energiya kamomadida sekinroq) tayyor bo'ladi; joy topilmasa kutadi. */
function advanceQueue(world, b, rate) {
  const unitType = b.queue[0];
  const need = Math.max(1, secondsToTicks(getUnitStats(world, b.owner, unitType).buildTime));
  if (b.produceProgress < need) b.produceProgress = Math.min(need, b.produceProgress + rate);
  if (b.produceProgress < need - 1e-9) return;
  const p = spawnPoint(world, b, getUnitStats(world, b.owner, unitType).naval === true);
  if (!p) return; // atrof to'la — kutadi
  const unit = createUnit(world, b.owner, unitType, p.x, p.y);
  // "Tayyorgarlik" kuchi (qonun 03, 6-band): piyoda tajribali bo'lib chiqadi
  if (unit.archetype === 'infantry' && powerLevel(world, b.owner, 'drill') > 0) promoteUnit(world, unit, GENERAL_POWERS.drill.veterancy);
  if (b.rallyX !== null && b.rallyY !== null) unit.order = { type: 'move', x: b.rallyX, y: b.rallyY };
  b.queue.shift();
  b.produceProgress = 0;
  // Ford carries one fighter. Respect slots reserved by other production queues.
  if (unitType === 'ford' && unitsWithQueued(world, b.owner) < unitCapOf(b.owner, !world.countries[b.owner]?.controller)) {
    const fighter = createUnit(world, b.owner, 'f35', p.x, p.y);
    if (unit.order) fighter.order = { ...unit.order };
  }
}
