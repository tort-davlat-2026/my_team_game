// Economy.js — energiya, yig'uvchilar, daromad va quduqlarni egallash (yadro; qonun 01-iqtisod, Q2).
// Pul: yig'uvchi ombordan tashiydi (01, 7–9-band); quduq egallanganda bir martalik WELL_CAPTURE_BONUS va har
// WELL_PAYOUT_SECONDS da WELL_PAYOUT (01, 10-band); shtab pul bermaydi — HQ_INCOME_PER_SEC = 0 (01, 11-band).
import { EVENTS } from '../core/Events.js';
import {
  TILE_SIZE, TICKS_PER_SECOND, HQ_INCOME_PER_SEC, WELL_CAPTURE_RADIUS, WELL_CAPTURE_SECONDS,
  UPGRADES, INCOME_BUILDING_INTERVAL, INCOME_BUILDING_PAYOUT, WELL_CAPTURE_BONUS, WELL_PAYOUT, WELL_PAYOUT_SECONDS,
  CAPTURE_RESEARCH, hasTag,
} from '../core/constants.js';
import { secondsToTicks, earn } from '../core/World.js';
import { distanceTo } from '../core/geometry.js';
import { updatePower } from './Building.js';
import { updateCollectors } from './Workers.js';

/**
 * Har tik: shtab va quduqlardan daromad, quduq egallash jarayoni
 * (well.captureOwner, well.captureProgress → well.owner, 'wellCaptured' hodisasi).
 * country.wells sonini Yadro o'zi hisoblaydi — bu yerda faqat well.owner o'zgartiriladi.
 */
export function updateEconomy(world) {
  for (const c of Object.values(world.countries)) {
    if (!c.research) continue;
    const b = world.entities.get(c.research.buildingId);
    if (!c.alive || !b || b.hp <= 0 || b.selling || b.owner !== c.id) c.research = null;
    else if (--c.research.remaining <= 0) {
      const scope = UPGRADES[c.research.upgrade].local ? b : c;
      scope.upgrades.add(c.research.upgrade);
      c.research = null;
    }
  }
  updatePower(world);
  updateCollectors(world);
  // Har bir bino qurib bitganidan keyin to'liq davr uchun to'laydi.
  for (const b of world.entities.values()) {
    if (b.type !== 'incomeBuilding' || !b.completed || b.selling || b.hp <= 0) continue;
    const owner = world.countries[b.owner];
    if (!owner?.alive) continue;
    b.incomeTicks = (b.incomeTicks ?? 0) + 1;
    if (b.incomeTicks >= secondsToTicks(INCOME_BUILDING_INTERVAL)) {
      earn(owner, INCOME_BUILDING_PAYOUT);
      b.incomeTicks = 0;
    }
  }
  updateWellCapture(world);
  updateBuildingCapture(world);
  // Shtab puli (Q2 dan 0) har soniyada, quduq to'lovi har WELL_PAYOUT_SECONDS da (butun son, kasr to'planmaydi)
  if (world.tick % TICKS_PER_SECOND === 0) payHqIncome(world);
  if (world.tick > 0 && world.tick % secondsToTicks(WELL_PAYOUT_SECONDS) === 0) payWells(world);
}

/** Har egallangan quduq egasiga WELL_PAYOUT. */
function payWells(world) {
  for (const w of world.wells) {
    const c = w.owner ? world.countries[w.owner] : null;
    if (c && c.alive) earn(c, WELL_PAYOUT);
  }
}

/** Har soniya: shtabi (qurib bo'lingan) bor davlatga HQ_INCOME_PER_SEC (Q2 dan 0 — qonun 01, 11-band). */
function payHqIncome(world) {
  if (HQ_INCOME_PER_SEC === 0) return;
  const hasHq = new Set();
  for (const e of world.entities.values()) {
    if (e.kind === 'building' && e.type === 'hq' && e.completed && e.hp > 0) hasHq.add(e.owner);
  }
  for (const [id, c] of Object.entries(world.countries)) {
    if (!c.alive) continue;
    if (hasHq.has(id)) earn(c, HQ_INCOME_PER_SEC);
  }
}

/**
 * Quduq egallash: o'z PIYODAng quduqdan WELL_CAPTURE_RADIUS ichida WELL_CAPTURE_SECONDS tursa va o'sha doirada
 * boshqa davlatning birligi bo'lmasa — quduq sizniki. Doira bo'shasa yoki talash bo'lsa — jarayon noldan.
 */
/**
 * Dushman binosini egallash (qonun 02, 9-band; manba-kod J-11): `capture` yaxshilashi bor piyoda bino chetidan
 * `buildingRadius` plitka ichida `buildingSeconds` tursa — bino egasi almashadi. Bir vaqtda bir nechta davlat egallasa —
 * hech kimga. Navbat bekor (pul qaytmaydi), rally va sotish o'chadi, strategik qurol o'rni yangi egaga o'tadi.
 */
function updateBuildingCapture(world) {
  const need = secondsToTicks(CAPTURE_RESEARCH.buildingSeconds);
  const radiusPx = CAPTURE_RESEARCH.buildingRadius * TILE_SIZE;
  const capturers = new Map(); // buildingId → Set(owner)
  for (const u of world.entities.values()) {
    if (u.kind !== 'unit' || u.hp <= 0 || u.order?.type !== 'capture' || u.order.buildingId === undefined) continue;
    const b = world.entities.get(u.order.buildingId);
    if (!b || b.hp <= 0 || b.owner === u.owner || !b.completed || b.selling || !world.countries[u.owner]?.upgrades.has('capture')) {
      u.order = null;
      continue;
    }
    const near = distanceTo(u.x, u.y, b) <= radiusPx;
    u.order.hold = near;
    if (!near || !hasTag(u, 'capturer')) continue;
    let set = capturers.get(b.id);
    if (!set) {
      set = new Set();
      capturers.set(b.id, set);
    }
    set.add(u.owner);
  }
  for (const b of world.entities.values()) {
    if (b.kind !== 'building') continue;
    const owners = capturers.get(b.id);
    const candidate = owners && owners.size === 1 ? [...owners][0] : null;
    if (!candidate) {
      if (b.capture) b.capture = null;
      continue;
    }
    if (b.capture?.owner !== candidate) b.capture = { owner: candidate, progress: 0 };
    b.capture.progress += 1;
    if (b.capture.progress >= need) captureBuilding(world, b, candidate);
  }
}

/** Bino egasini almashtirish (egallash tugadi). */
export function captureBuilding(world, b, newOwner) {
  const prevOwner = b.owner;
  b.owner = newOwner;
  b.capture = null;
  b.queue = [];
  b.rallyX = null;
  b.rallyY = null;
  b.selling = null;
  b.lastAttackerId = null;
  b.lastAttackerOwner = null;
  const slot = world.superweapons.find((s) => s.buildingId === b.id);
  if (slot) slot.ownerId = newOwner;
  for (const u of world.entities.values()) {
    if (u.order?.type === 'capture' && u.order.buildingId === b.id) u.order = null;
  }
  world.emit(EVENTS.BUILDING_CAPTURED, { buildingId: b.id, owner: newOwner, prevOwner, type: b.type });
}

function updateWellCapture(world) {
  const radiusPx = WELL_CAPTURE_RADIUS * TILE_SIZE;
  const need = secondsToTicks(WELL_CAPTURE_SECONDS);
  for (const w of world.wells) {
    const wx = (w.tx + 0.5) * TILE_SIZE;
    const wy = (w.ty + 0.5) * TILE_SIZE;
    const infantryOwners = new Set(); // piyodasi bor davlatlar
    const anyOwners = new Set(); // har qanday birligi bor davlatlar
    for (const e of world.entities.values()) {
      if (e.kind !== 'unit' || e.hp <= 0) continue;
      const near = Math.hypot(e.x - wx, e.y - wy) <= radiusPx;
      const capturing = e.order?.type === 'capture' && e.order.wellId === w.id;
      if (capturing) {
        if (e.owner === w.owner) e.order = null;
        else e.order.hold = near;
      }
      if (!near) continue;
      anyOwners.add(e.owner);
      if (capturing && hasTag(e, 'capturer') && world.countries[e.owner]?.upgrades.has('capture')) infantryOwners.add(e.owner);
    }
    const candidate = infantryOwners.size === 1 ? [...infantryOwners][0] : null;
    const contested = anyOwners.size > 1;
    if (!candidate || contested || candidate === w.owner) {
      w.captureOwner = null;
      w.captureProgress = 0;
      continue;
    }
    if (w.captureOwner !== candidate) {
      w.captureOwner = candidate;
      w.captureProgress = 0;
    }
    w.captureProgress += 1;
    if (w.captureProgress >= need) {
      const prevOwner = w.owner;
      w.owner = candidate;
      for (const u of world.entities.values()) {
        if (u.owner === candidate && u.order?.type === 'capture' && u.order.wellId === w.id) u.order = null;
      }
      w.captureOwner = null;
      w.captureProgress = 0;
      // Bir martalik pul (qonun 01, 10-band)
      const c = world.countries[candidate];
      if (c && c.alive) earn(c, WELL_CAPTURE_BONUS);
      world.emit(EVENTS.WELL_CAPTURED, { wellId: w.id, owner: candidate, prevOwner });
    }
  }
}
