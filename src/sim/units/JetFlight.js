// JetFlight.js — reaktiv samolyot parvozi (yadro; o'qituvchi qarori 2026-12-18; qonun 02, 15-band).
// Samolyot yerdagi birlikdek yo'l topmaydi va to'xtamaydi: har tik burun yo'nalishi (unit.angle) cheklangan tezlikda
// buriladi va oldinga uchadi. Holatlar (unit.flight.mode):
//   'cruise' — nishonga yo'naladi yoki nuqta atrofida aylanadi;
//   'extend' — zarbadan keyin to'g'ri uchib o'tib ketadi, keyin qaytib yangi o'tish qiladi;
//   'rtb'    — o'q-dori tugadi, eng yaqin bo'sh aerodromga (Aviazavod yoki Ford) qaytadi;
//   'rearm'  — aerodromda: o'q-dori to'ldiriladi, jon tiklanadi, keyin avvalgi joyiga qaytadi.
// Otish qarorini Combat.js (updateJetCombat) qiladi; bu fayl faqat harakat va holatni boshqaradi.
// Tasodif yo'q: hamma narsa joy, burchak va tikdan — o'yin determinik.
import { JET, TILE_SIZE, TICKS_PER_SECOND, MAP_PX } from '../core/constants.js';
import { healEntity } from '../core/World.js';

const TURN_PER_TICK = (JET.TURN_DEG_PER_SEC * Math.PI) / 180 / TICKS_PER_SECOND;
const REARM_TICKS = Math.round(JET.REARM_SECONDS_PER_SHOT * TICKS_PER_SECOND);
const ORBIT_PX = JET.ORBIT_TILES * TILE_SIZE;
const ORBIT_LEAD = 0.5; // aylanishda oldinga qarash burchagi (radian)

/** Burchakni (-π, π] oralig'iga keltiradi. */
export function wrapAngle(a) {
  let r = a % (2 * Math.PI);
  if (r > Math.PI) r -= 2 * Math.PI;
  if (r <= -Math.PI) r += 2 * Math.PI;
  return r;
}

/** Yangi reaktiv samolyotning parvoz holati (createUnit chaqiradi). */
export function newFlight(x, y) {
  return {
    mode: 'cruise',
    passShots: 0, // shu o'tishda otilgan raketalar
    extendLeft: 0, // 'extend' da qolgan masofa (px)
    anchorX: x, // buyruqsiz aylanadigan nuqta
    anchorY: y,
    padId: null, // qo'ngan aerodrom
    slot: 0, // aerodromdagi o'rin
    timer: 0, // to'ldirish hisoblagichi (tik)
    orderRef: null, // oxirgi ko'rilgan buyruq (yangi buyruqni sezish uchun)
  };
}

/** Burunni (tx, ty) tomon ko'pi bilan TURN_PER_TICK ga buradi. */
function steer(u, tx, ty) {
  const want = Math.atan2(ty - u.y, tx - u.x);
  const diff = wrapAngle(want - u.angle);
  u.angle = wrapAngle(u.angle + Math.max(-TURN_PER_TICK, Math.min(TURN_PER_TICK, diff)));
}

/** Oldinga uchadi; xarita chetidan chiqmaydi. */
function advance(u, step) {
  const m = JET.EDGE_MARGIN_TILES * TILE_SIZE;
  u.x = Math.max(m, Math.min(MAP_PX - m, u.x + Math.cos(u.angle) * step));
  u.y = Math.max(m, Math.min(MAP_PX - m, u.y + Math.sin(u.angle) * step));
}

/** (cx, cy) atrofida ORBIT radiusida aylanish uchun yo'naltiradi. */
function orbit(u, cx, cy) {
  const phi = Math.atan2(u.y - cy, u.x - cx);
  steer(u, cx + Math.cos(phi + ORBIT_LEAD) * ORBIT_PX, cy + Math.sin(phi + ORBIT_LEAD) * ORBIT_PX);
}

/** Aerodrom bo'la oladimi: o'z qurilgan Aviazavodi yoki tirik Ford kemasi. */
function isPad(e, owner) {
  if (!e || e.owner !== owner || e.hp <= 0) return false;
  if (e.kind === 'building') return (e.type === 'techCenter' || e.type === 'airfield') && e.completed && !e.selling;
  return e.kind === 'unit' && e.type === 'ford';
}

/** Aerodromdagi band o'rinlar (shu tikda qo'ngan samolyotlar). */
function usedSlots(world, padId, self) {
  const used = new Set();
  for (const e of world.entities.values()) {
    if (e !== self && e.jet && e.hp > 0 && e.flight.mode === 'rearm' && e.flight.padId === padId) used.add(e.flight.slot);
  }
  return used;
}

/** Eng yaqin bo'sh o'rinli aerodrom (teng masofada — id kichigi). */
function nearestPad(world, u) {
  let best = null;
  let bestD = Infinity;
  for (const e of world.entities.values()) {
    if (!isPad(e, u.owner) || usedSlots(world, e.id, u).size >= JET.PAD_SLOTS) continue;
    const d = Math.hypot(e.x - u.x, e.y - u.y);
    if (d < bestD || (d === bestD && e.id < best.id)) {
      best = e;
      bestD = d;
    }
  }
  return best;
}

/** Aerodromdagi o'rin joyi: 4 o'rin bino/kema markazi atrofida. */
function slotPoint(pad, slot) {
  const ang = (slot / JET.PAD_SLOTS) * 2 * Math.PI;
  const r = 0.6 * TILE_SIZE;
  return { x: pad.x + Math.cos(ang) * r, y: pad.y + Math.sin(ang) * r };
}

/** Buyruq o'zgarganini sezadi: STOP — shu joyda aylanadi; nuqtali buyruq — o'sha tomon. */
function syncOrder(u) {
  const f = u.flight;
  if (u.order === f.orderRef) return;
  f.orderRef = u.order;
  if (!u.order) {
    f.anchorX = u.x;
    f.anchorY = u.y;
  }
  if (f.mode === 'extend') f.mode = 'cruise';
}

/** Nuqtali buyruqqa yetib keldi: shu yerda aylanadi; yo'l nuqtalari bo'lsa — keyingisi. */
function arrive(u) {
  const f = u.flight;
  const { type, x, y, waypoints } = u.order;
  f.anchorX = x;
  f.anchorY = y;
  if (waypoints?.length) u.order = { type: 'move', ...waypoints.shift(), waypoints };
  else if (type === 'guard') u.order = { type, x, y, posted: true };
  else u.order = null;
  f.orderRef = u.order;
}

/** Nishon nuqtasi: forceFire — buyruq nuqtasi, aks holda Combat tanlagan targetId. */
function targetOf(world, u) {
  if (u.order?.type === 'forceFire') return u.order;
  if (u.targetId === null || u.targetId === undefined) return null;
  const t = world.getEntity(u.targetId);
  return t && t.hp > 0 ? t : null;
}

/** Qo'ngan samolyot: o'q-dori va jon to'ladi, keyin yana parvozga. */
function rearm(world, u) {
  const f = u.flight;
  const pad = world.getEntity(f.padId);
  if (!isPad(pad, u.owner)) {
    // Aerodrom yo'qoldi — havoga ko'tariladi
    f.mode = u.ammo > 0 ? 'cruise' : 'rtb';
    f.padId = null;
    return;
  }
  const p = slotPoint(pad, f.slot);
  u.x = p.x;
  u.y = p.y;
  f.timer += 1;
  if (f.timer >= REARM_TICKS && u.ammo < u.clip) {
    u.ammo += 1; // magazin faqat aerodromda to'ladi (qonun 02, 15-band)
    f.timer = 0;
  }
  healEntity(u, (u.maxHp * JET.REPAIR_PER_SECOND) / TICKS_PER_SECOND, world.tick); // aerodrom ta'miri — bitta manba
  if (u.ammo >= u.clip && u.hp >= u.maxHp) {
    f.mode = 'cruise';
    f.padId = null;
    f.passShots = 0;
    f.timer = 0;
  }
}

/** Aerodromga qaytish; bo'sh aerodrom yo'q bo'lsa — o'z nuqtasi atrofida aylanib kutadi. */
function returnToBase(world, u, step) {
  const f = u.flight;
  const pad = nearestPad(world, u);
  if (!pad) {
    orbit(u, f.anchorX, f.anchorY);
    advance(u, step);
    return;
  }
  const used = usedSlots(world, pad.id, u);
  let slot = 0;
  while (used.has(slot)) slot += 1;
  const p = slotPoint(pad, slot);
  if (Math.hypot(p.x - u.x, p.y - u.y) <= JET.LAND_TILES * TILE_SIZE + step) {
    f.mode = 'rearm';
    f.padId = pad.id;
    f.slot = slot;
    f.timer = 0;
    u.x = p.x;
    u.y = p.y;
    return;
  }
  steer(u, p.x, p.y);
  advance(u, step);
}

/**
 * Har tik: hamma reaktiv samolyotlarni uchiradi (Unit.updateMovement chaqiradi).
 * @param {object} world
 * @param {object[]} jets — tirik reaktiv samolyotlar (id tartibida)
 * @param {(u:object, tick:number)=>number} stepPx — bir tikdagi masofa (Unit.js dan)
 */
export function updateJetMovement(world, jets, stepPx) {
  for (const u of jets) {
    const f = u.flight;
    syncOrder(u);
    if (f.mode === 'rearm') {
      rearm(world, u);
      continue;
    }
    const step = stepPx(u, world.tick);
    if (u.ammo <= 0 && f.mode !== 'extend') f.mode = 'rtb';
    if (f.mode === 'rtb') {
      returnToBase(world, u, step);
      continue;
    }
    const t = targetOf(world, u);
    if (t) {
      const d = Math.hypot(t.x - u.x, t.y - u.y);
      if (f.mode === 'extend') {
        // Zarbadan keyin to'g'ri uchib o'tib ketadi
        f.extendLeft -= step;
        if (f.extendLeft <= 0) {
          f.mode = u.ammo > 0 ? 'cruise' : 'rtb';
          f.passShots = 0;
        }
      } else {
        steer(u, t.x, t.y);
        const spent = f.passShots >= JET.SHOTS_PER_PASS || u.ammo <= 0;
        if (d <= JET.BREAK_TILES * TILE_SIZE || spent) {
          f.mode = 'extend';
          f.extendLeft = (spent ? d : 0) + JET.EXTEND_TILES * TILE_SIZE;
        }
      }
      advance(u, step);
      continue;
    }
    if (f.mode === 'extend') {
      f.mode = u.ammo > 0 ? 'cruise' : 'rtb';
      f.passShots = 0;
    }
    const o = u.order;
    const goTo = o && o.x !== undefined && !(o.type === 'guard' && o.posted) && o.type !== 'forceFire';
    if (goTo) {
      if (Math.hypot(o.x - u.x, o.y - u.y) <= ORBIT_PX) arrive(u);
      else steer(u, o.x, o.y);
    } else {
      orbit(u, f.anchorX, f.anchorY);
    }
    advance(u, step);
  }
}
