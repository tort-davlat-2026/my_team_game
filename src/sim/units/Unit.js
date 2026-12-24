// Unit.js — birlik yaratish va harakati (egasi: Sardor).
import { followEscort } from './Tactics.js';
import { newFlight, updateJetMovement } from './JetFlight.js';
import { applyDamage } from './Combat.js';
import { EVENTS } from '../core/Events.js';
import { HEALTH_STATES, TILE_SIZE, TICKS_PER_SECOND, REPATH_SECONDS, UNIT_TUNING, JET, hasTag } from '../core/constants.js';
import { secondsToTicks } from '../core/World.js';
import { getUnitStats } from './unitTypes.js';
import { requestPath, processPathQueue, formationSlots } from './Pathfinding.js';
import { SpatialHash } from './SpatialHash.js';
import { STUCK_MIN_MOVE_TILES, STUCK_MAX_REPATHS } from './tuning.js';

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
    xp: 0,
    veterancy: 0,
    lastDamageTick: null,
    archetype: s.archetype,
    tags: s.tags, // teglar (kontrakt §4.2, R-1): 'infantry'|'vehicle', 'air', 'naval', 'worker', 'heavy', 'capturer'...
    crusher: hasTag(s.tags ? { tags: s.tags } : type, 'crusher') ? 2 : type === 'special' ? (world.countries[owner]?.config?.special?.crusher ?? 0) : 0,
    crushable: s.archetype === 'infantry' ? 0 : 2,
    airborne: !!s.airborne,
    jet: !!s.jet, // reaktiv samolyot: JetFlight.js uchiradi (qonun 02, 15-band)
    flight: s.jet ? newFlight(x, y) : null, // parvoz holati (faqat reaktivda)
    naval: s.naval === true, // kema: faqat suvda yuradi (grid.layerFor)
    cost: s.cost,
    damage: s.damage,
    range: s.range,
    speed: s.speed,
    order: null, // buyruq: null | {type:'move'|'attackMove'|'guard', x, y, waypoints?} | {type:'attack', targetId} | {type:'hunt'}
    path: null, // [{tx,ty}, ...] — null bo'lsa harakat tizimi qayta hisoblaydi
    targetId: null,
    cooldown: 0, // keyingi zarbagacha tiklar
    // Magazin (qonun 02, 3-band): clip — o'qdon hajmi (0 — cheksiz; reaktivda JET.AMMO), ammo — qolgan o'q,
    // reloadUntilTick — bo'shagach shu tikgacha qayta yuklanadi (reaktiv faqat aerodromda to'ldiradi)
    clip: s.clip ?? (s.jet ? JET.AMMO : 0),
    ammo: s.clip ?? (s.jet ? JET.AMMO : 0),
    reloadTicks: secondsToTicks(s.reloadSeconds ?? 0),
    reloadUntilTick: 0,
    healedTick: -1, // oxirgi tuzatilgan tik (davolash manbalari qo'shilmaydi — HEALING.STACK)
    angle: 0, // qarash burchagi (radian), faqat chizish uchun
    // Sardorning ichki maydonlari (kontrakt §4.2 ruxsat beradi, boshqalar ishlatmaydi).
    // HAMMASI shu yerda boshlang'ich qiymat bilan: keyinroq birma-bir qo'shilsa, JS dvigateli obyektni
    // "sekin rejim"ga o'tkazadi va nusxalash (getView) bir necha barobar sekinlashadi.
    pathIndex: 0, // path ichida navbatdagi plitka
    stuckTicks: 0, // oxirgi tiqilish tekshiruvidan beri o'tgan tiklar
    stuckX: x, // oxirgi tiqilish tekshiruvidagi joy
    stuckY: y,
    repaths: 0, // ketma-ket qayta hisoblashlar
    pathPending: false, // yo'l navbatda
    noPath: false, // yo'l topilmadi
    plannedOrder: null, // qaysi buyruq uchun yo'l rejalangan
    moveGoal: null, // guruhdagi joy {tx, ty}
    formationRadius: 0, // guruh joylashuvi radiusi (px)
    arrivedKey: null, // qaysi guruhda yetib kelgan
    chaseGoal: null, // quvilayotgan nishon plitkasi
    inRange: false, // nishon otish masofasidami (Combat yozadi)
    lastShotTick: null, // oxirgi otish tiki (UnitRenderer chaqnash uchun)
    exposedUntilTick: 0, // shu tikgacha qayta yashirina olmaydi (otdi/zarar oldi; CAMOUFLAGE_BREAK.recloakSeconds)
    groupSpeed: null, // guruh bilan yurganda eng sekin a'zo tezligi (UNIT_TUNING.GROUP_SPEED), yolg'iz — null
    garrisonId: null, // ichida turgan xaroba id'si (garnizon, qonun 02, 8-band) yoki null
    // Ishchilar (yadro, economy/Workers.js): vazifa va yuk. Hamma birlikda bor (yashirin klass o'zgarmasin)
    task: null, // null | {type:'build'|'repair', buildingId, tries} | {type:'collect', state, supplyId, centerId, timer, tries}
    carry: 0, // yig'uvchidagi quti soni
  });
  world.emit(EVENTS.UNIT_CREATED, { unitId: unit.id, owner, type, x, y });
  return unit;
}

// ---------------------------------------------------------------------------
// Harakat
// ---------------------------------------------------------------------------

/** Tiqilish tekshiruvi oralig'i (tik). */
const STUCK_CHECK_TICKS = secondsToTicks(REPATH_SECONDS);
/** Shu tekshiruvda shundan kam yurgan birlik tiqilgan (px). */
const STUCK_MIN_MOVE_PX = STUCK_MIN_MOVE_TILES * TILE_SIZE;

/** Harakat buyrug'imi (nuqtaga yurish). */
function isMoveOrder(order) {
  if (!order) return false;
  if (order.type === 'guard') return !order.posted;
  if (order.type === 'forceFire' || order.type === 'capture') return !order.hold;
  return order.type === 'move' || order.type === 'attackMove' || order.type === 'enter';
}

/**
 * Jangdami: nishoni bor (targetId — Combat.js yozadi) va oddiy 'move' buyrug'ida emas.
 * Jangdagi birlik o'z yo'lini to'xtatib, nishonni quvadi yoki (masofada bo'lsa — unit.inRange) turib otadi.
 */
function isEngaged(unit) {
  return unit.targetId !== null && unit.targetId !== undefined && unit.order?.type !== 'move';
}

/** Hozir haqiqatan yuryaptimi (itarilishda ustunlik uchun). */
function isActivelyMoving(unit) {
  return isEngaged(unit) ? !unit.inRange : isMoveOrder(unit.order);
}

/** Birlik radiusi (px): itarilish va tanlash uchun. */
function radiusOf(unit) {
  return UNIT_TUNING.RADIUS_PX[unit.archetype] ?? UNIT_TUNING.RADIUS_PX.infantry;
}

/** Joriy tezlik ko'paytuvchisi: effects.slow (freeze) amal qilayotgan bo'lsa factor, aks holda 1. */
function slowFactor(unit, tick) {
  const slow = unit.effects?.slow;
  return slow && slow.untilTick > tick ? slow.factor : 1;
}

/** Guruh kaliti: bir egasi va bir nuqtaga yuborilgan birliklar bitta guruh. */
function groupKey(unit, order) {
  return `${unit.owner}:${order.x}:${order.y}:${unit.airborne ? 'a' : unit.naval ? 'n' : 'g'}`; // kema va quruqlik — alohida guruh
}

/** Birlik guruh joylashuvi doirasidami: nishondan (barcha joylar radiusi + 1 plitka) ichida. */
function insideFormation(unit) {
  const r = (unit.formationRadius ?? 0) + TILE_SIZE;
  return Math.hypot(unit.x - unit.order.x, unit.y - unit.order.y) <= r;
}

/** Birlik maqsadiga yetdi: to'xtaydi va qaysi guruhda yetganini eslab qoladi (guruh a'zolari unga tegib to'xtaydi). */
function arrive(unit) {
  const key = groupKey(unit, unit.order);
  const { type, waypoints, escortId, x, y } = unit.order;
  makeIdle(unit);
  if (waypoints?.length) {
    unit.order = { type: 'move', ...waypoints.shift(), waypoints };
    return;
  }
  if (type === 'guard') {
    unit.order = { type, x: unit.x, y: unit.y, posted: true };
    if (escortId != null) Object.assign(unit.order, { escortId, anchorX: x, anchorY: y });
  }
  unit.arrivedKey = key;
}

/** Birlikni to'xtatish (buyruq tugadi yoki yo'l yo'q). */
function makeIdle(unit) {
  unit.arrivedKey = null;
  unit.groupSpeed = null;
  unit.order = null;
  unit.path = null;
  unit.pathIndex = 0;
  unit.plannedOrder = null;
  unit.moveGoal = null;
  unit.repaths = 0;
  unit.noPath = false;
  unit.stuckTicks = 0;
  unit.chaseGoal = null;
}

/** Bir tikda birlik nechta piksel yuradi. */
function stepPx(unit, tick) {
  const critical = unit.hp / unit.maxHp < HEALTH_STATES.reallyDamaged;
  const mobility = critical ? (HEALTH_STATES.slowFactor[unit.archetype] ?? HEALTH_STATES.slowFactor.vehicle) : 1;
  // Guruh tezligi: faqat buyruq bo'yicha yurganda (jangga kirgan birlik o'z tezligida)
  const grouped = unit.groupSpeed !== null && isMoveOrder(unit.order) && !isEngaged(unit);
  const speed = grouped ? Math.min(unit.speed, unit.groupSpeed) : unit.speed;
  return (speed * mobility * TILE_SIZE * slowFactor(unit, tick)) / TICKS_PER_SECOND;
}

/**
 * (x, y) ga siljitish, lekin o'tib bo'lmaydigan plitkaga kirmasdan: kerak bo'lsa devor bo'ylab sirpanadi
 * (faqat x yoki faqat y). Hech biri bo'lmasa joyida qoladi.
 */
function moveWithCollision(grid, unit, nx, ny) {
  const passableAt = (x, y) => {
    const t = grid.worldToTile(x, y);
    return grid.passable(t.tx, t.ty);
  };
  if (passableAt(nx, ny)) {
    unit.x = nx;
    unit.y = ny;
  } else if (passableAt(nx, unit.y)) {
    unit.x = nx;
  } else if (passableAt(unit.x, ny)) {
    unit.y = ny;
  }
}

/** Bino ostida (yoki o'tib bo'lmaydigan joyda) qolgan birlikni eng yaqin o'tiladigan plitkaga chiqarish (kontrakt §8.1). */
function ejectFromBlocked(world, unit) {
  const grid = world.grid.layerFor(unit);
  const t = grid.worldToTile(unit.x, unit.y);
  if (grid.passable(t.tx, t.ty)) return;
  const free = grid.nearestPassable(Math.min(Math.max(t.tx, 0), grid.width - 1), Math.min(Math.max(t.ty, 0), grid.height - 1));
  if (!free) return;
  const c = grid.tileToWorld(free.tx, free.ty);
  unit.x = c.x;
  unit.y = c.y;
  unit.path = null; // eski yo'l endi to'g'ri emas
}

/**
 * Yangi buyruq olgan birliklarga nishon plitkasi (guruh joylashuvi bilan) va yo'l so'rovi.
 * Bir tikda bir xil nuqtaga buyruq olgan birliklar (bir egasi, bir nuqta) bitta guruh:
 * nishonga yaqinrog'i markazga yaqin joyni oladi.
 */
function planNewOrders(world, units) {
  const groups = new Map(); // "owner:x:y" → birliklar
  for (const u of units) {
    if (!isMoveOrder(u.order) || isEngaged(u)) continue;
    if (u.plannedOrder === u.order) {
      // Buyruq o'sha, lekin yo'l yo'q (tiqilib qayta hisoblash) — o'sha nishonga qayta so'rov
      if (u.path === null && !u.pathPending && u.moveGoal) requestPath(world, u, u.moveGoal);
      continue;
    }
    const key = groupKey(u, u.order);
    let g = groups.get(key);
    if (!g) {
      g = [];
      groups.set(key, g);
    }
    g.push(u);
  }
  for (const g of groups.values()) {
    const { x, y } = g[0].order;
    // Nishonga yaqinrog'i birinchi; teng bo'lsa id bo'yicha (determinizm)
    g.sort((a, b) => ((a.x - x) ** 2 + (a.y - y) ** 2) - ((b.x - x) ** 2 + (b.y - y) ** 2) || a.id - b.id);
    const slots = formationSlots(world.grid.layerFor(g[0]), world.grid.worldToTile(x, y), g.length);
    // Guruh kelayotgan tomondan eng uzoq joylar birinchi: oldin yetgan birlik orqadagilarning yo'lini to'smaydi
    const cx = g.reduce((s, u) => s + u.x, 0) / g.length;
    const cy = g.reduce((s, u) => s + u.y, 0) / g.length;
    const farFirst = slots
      .map((s, i) => {
        const c = world.grid.tileToWorld(s.tx, s.ty);
        return { s, i, d: (c.x - cx) ** 2 + (c.y - cy) ** 2 };
      })
      .sort((a, b) => b.d - a.d || a.i - b.i)
      .map((e) => e.s);
    slots.splice(0, slots.length, ...farFirst);
    // Joylashuv doirasi radiusi (px): nishondan eng uzoq joy markazigacha
    const formationRadius = slots.reduce((m, s) => {
      const c = world.grid.tileToWorld(s.tx, s.ty);
      return Math.max(m, Math.hypot(c.x - x, c.y - y));
    }, 0);
    // Guruh tezligi (qonun 02, 14-band): hamma eng sekin a'zo tezligida — birga yetib boradi; reaktiv guruhga kirmaydi
    const groupSpeed = UNIT_TUNING.GROUP_SPEED && g.length > 1 ? Math.min(...g.filter((u) => !u.jet).map((u) => u.speed)) : null;
    g.forEach((u, i) => {
      u.formationRadius = formationRadius;
      u.groupSpeed = u.order.lineSpeed ?? (Number.isFinite(groupSpeed) ? groupSpeed : null);
      // Joy yetmasa (juda tor joy) — oxirgi topilgan plitka; itarilish ularni ajratadi
      const goal = slots[Math.min(i, slots.length - 1)];
      u.plannedOrder = u.order;
      u.repaths = 0;
      u.stuckTicks = 0;
      u.stuckX = u.x;
      u.stuckY = u.y;
      if (!goal) {
        makeIdle(u);
        return;
      }
      u.moveGoal = goal;
      u.path = null;
      requestPath(world, u, goal);
    });
  }
}

/**
 * Yo'l bo'ylab bir tik yurish. Oddiy rejimda oxirgi plitka markaziga yetsa — buyruq tugaydi.
 * Quvish rejimida (chase) yo'l tugasa shunchaki to'xtaydi — buyruqni jang tizimi boshqaradi.
 */
function followPath(world, unit, chase = false) {
  if (unit.noPath) {
    if (chase) {
      unit.noPath = false; // nishonga yo'l yo'q — turib qoladi (nishon joyi o'zgarsa qayta so'raladi)
      return;
    }
    makeIdle(unit);
    return;
  }
  if (!Array.isArray(unit.path)) return; // yo'l hali navbatda
  const grid = world.grid.layerFor(unit);
  let budget = stepPx(unit, world.tick);
  if (chase && unit.autoChase) budget = Math.min(budget, unit.autoChase.remaining);
  while (budget > 0) {
    if (unit.pathIndex >= unit.path.length) {
      if (chase) return;
      // Yo'l tugadi: maqsad plitka markaziga yetib olish
      const goal = unit.moveGoal ? grid.tileToWorld(unit.moveGoal.tx, unit.moveGoal.ty) : { x: unit.x, y: unit.y };
      const d = Math.hypot(goal.x - unit.x, goal.y - unit.y);
      if (d <= UNIT_TUNING.ARRIVE_DISTANCE_PX) {
        arrive(unit);
        return;
      }
      const s = Math.min(budget, d);
      unit.angle = Math.atan2(goal.y - unit.y, goal.x - unit.x);
      moveWithCollision(grid, unit, unit.x + ((goal.x - unit.x) / d) * s, unit.y + ((goal.y - unit.y) / d) * s);
      return;
    }
    const wp = unit.path[unit.pathIndex];
    // Oraliq plitkaga kirdi — o'tildi, markazga borish shart emas: itarilgan birliklar plitkaning
    // istalgan qismidan o'tadi, shunda tor joydan bir qator emas, bir necha qator bo'lib o'tishadi.
    // Oxirgi plitkada esa markazga boradi (pastdagi "yo'l tugadi" bo'limi).
    if (unit.pathIndex < unit.path.length - 1) {
      const cur = grid.worldToTile(unit.x, unit.y);
      if (cur.tx === wp.tx && cur.ty === wp.ty) {
        unit.pathIndex += 1;
        continue;
      }
    }
    const c = grid.tileToWorld(wp.tx, wp.ty);
    const dx = c.x - unit.x;
    const dy = c.y - unit.y;
    const d = Math.hypot(dx, dy);
    if (d <= budget) {
      // Shu plitka markaziga yetdi — qolgan masofa bilan keyingisiga
      moveWithCollision(grid, unit, c.x, c.y);
      if (unit.x !== c.x || unit.y !== c.y) return; // devor to'sdi
      budget -= d;
      unit.pathIndex += 1;
      continue;
    }
    unit.angle = Math.atan2(dy, dx);
    moveWithCollision(grid, unit, unit.x + (dx / d) * budget, unit.y + (dy / d) * budget);
    return;
  }
}

/**
 * Nishonni quvish: nishon turgan plitkaga yo'l (nishon boshqa plitkaga o'tsa — qayta so'rov).
 * Quvish tugagach (nishon o'ldi yoki uzoqlashdi) attackMove o'z nuqtasiga qayta rejalanadi.
 */
function chase(world, unit) {
  const target = world.getEntity(unit.targetId);
  if (!target) return;
  const goal = world.grid.worldToTile(target.x, target.y);
  unit.plannedOrder = null; // quvish tugagach planNewOrders attackMove'ni qaytadan rejalaydi
  if (!unit.chaseGoal) unit.path = null; // quvish endi boshlandi — eski yo'l bilan ketmasin
  if (!unit.chaseGoal || unit.chaseGoal.tx !== goal.tx || unit.chaseGoal.ty !== goal.ty) {
    unit.chaseGoal = goal;
    requestPath(world, unit, goal);
  }
  const { x, y } = unit;
  followPath(world, unit, true);
  if (unit.autoChase) unit.autoChase.remaining -= Math.hypot(unit.x - x, unit.y - y);
}

/**
 * Ustma-ustlikning qancha qismini `a` oladi (qolgani `b` ga).
 * Yurayotgan birlik turganni joyidan surmaydi — o'zi chetlab o'tadi.
 * Ikkalasi yursa yoki ikkalasi tursa — teng bo'lishadi.
 * (Sinab ko'rildi: "orqadagi yo'l beradi" qoidasi tor darvozada o'tishni sekinlashtirdi — qo'shilmadi.)
 */
function pushShare(a, b) {
  const aMoving = isActivelyMoving(a);
  const bMoving = isActivelyMoving(b);
  if (aMoving !== bMoving) return aMoving ? 1 : 0;
  return 1 / 2;
}

/**
 * `mover` guruh joylashuvi doirasida va o'z guruhining yetib kelgan a'zosiga tegdi — u ham yetdi.
 * Sabab: joylar oldindan taqsimlanadi, lekin birliklar boshqa tartibda keladi va yetib kelganlar
 * keyingilarning joyini to'sib qo'yishi mumkin. Shunda guruh joylar atrofida to'da bo'lib to'xtaydi.
 */
function arriveByContact(mover, other) {
  if (!isMoveOrder(mover.order) || isEngaged(mover) || isActivelyMoving(other)) return;
  if (other.arrivedKey !== groupKey(mover, mover.order) || !insideFormation(mover)) return;
  arrive(mover);
}

/**
 * Birliklarni bir-biridan itarish: ustma-ust tushganlar ajratiladi (kim qancha surilishi — pushShare).
 * Juft (a, b) bir marta ko'riladi (a.id < b.id). Butunlay bir joyda turganlar id bo'yicha ajratiladi.
 */
function separate(world, units, hash, advancing) {
  const grid = world.grid;
  const maxR = Math.max(...Object.values(UNIT_TUNING.RADIUS_PX));
  for (const a of units) {
    const ra = radiusOf(a);
    for (const b of hash.query(a.x, a.y, ra + maxR)) {
      if (b.id <= a.id) continue;
      if (a.airborne !== b.airborne || a.naval !== b.naval) continue; // kema va quruqlik birligi bir-birini itarmaydi (boshqa qatlam)
      const minD = ra + radiusOf(b);
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let d = Math.hypot(dx, dy);
      if (d >= minD || a.hp <= 0 || b.hp <= 0) continue;
      if (a.owner !== b.owner) {
        const heavy = a.crusher > b.crushable ? a : b;
        const victim = heavy === a ? b : a;
        const move = advancing.get(heavy);
        if (move && heavy.crusher > victim.crushable &&
            move.dx * (victim.x - heavy.x) + move.dy * (victim.y - heavy.y) > 0) {
          applyDamage(world, victim, victim.hp * 2, heavy.id, heavy.owner, 'crush');
          continue;
        }
      }
      if (d === 0) {
        // Aynan bir nuqtada: kichik id chapga, kattasi o'ngga (tasodif yo'q — determinizm).
        // Keyingi tiklarda ular orasida masofa paydo bo'ladi va oddiy itarilish ishlaydi.
        dx = 1;
        dy = 0;
        d = 1;
      }
      // Guruhning yetib kelgan a'zosiga tekkan birlik o'z plitkasida bo'lsa — u ham yetdi (tirband joylashuv)
      arriveByContact(a, b);
      arriveByContact(b, a);
      const overlap = minD - Math.min(d, minD);
      const ux = dx / d;
      const uy = dy / d;
      const shareA = pushShare(a, b);
      if (shareA > 0) moveWithCollision(grid.layerFor(a), a, a.x - ux * overlap * shareA, a.y - uy * overlap * shareA);
      if (shareA < 1) moveWithCollision(grid.layerFor(b), b, b.x + ux * overlap * (1 - shareA), b.y + uy * overlap * (1 - shareA));
    }
  }
}

/** Tiqilish: har REPATH_SECONDS da tekshiradi; kam yurgan bo'lsa yo'lni qayta hisoblaydi, ko'p marta bo'lsa to'xtaydi. */
function checkStuck(unit) {
  if (!isMoveOrder(unit.order) || isEngaged(unit) || !Array.isArray(unit.path)) return;
  unit.stuckTicks += 1;
  if (unit.stuckTicks < STUCK_CHECK_TICKS) return;
  const moved = Math.hypot(unit.x - (unit.stuckX ?? unit.x), unit.y - (unit.stuckY ?? unit.y));
  unit.stuckTicks = 0;
  unit.stuckX = unit.x;
  unit.stuckY = unit.y;
  if (moved >= STUCK_MIN_MOVE_PX) {
    unit.repaths = 0; // yurdi — hisob qaytadan ("2 marta ketma-ket yurmasa" — TZ)
    return;
  }
  if ((unit.repaths ?? 0) >= STUCK_MAX_REPATHS) {
    makeIdle(unit);
    return;
  }
  unit.repaths = (unit.repaths ?? 0) + 1;
  unit.path = null; // planNewOrders keyingi tikda shu nishonga qayta so'raydi
}

/**
 * Har tik: buyruq bo'yicha yurish (CONTRACTS.md §8.1).
 * Tartib: bino ostidan chiqarish → yangi buyruqlarni rejalash → yo'l navbati (20/tik) → yurish/quvish → itarilish → tiqilish.
 * Jangdagi birlik (targetId bor): masofada bo'lsa turadi, aks holda nishonni quvadi.
 * targetId va inRange ni jang tizimi (Combat.js) oldingi tikda yozgan.
 */
export function updateMovement(world) {
  const all = [];
  const units = []; // yerdagi, suvdagi va vertolyot — yo'l topish bilan
  const jets = []; // reaktiv samolyotlar — o'z parvozi bilan (JetFlight.js)
  for (const e of world.entities.values()) {
    if (e.kind !== 'unit' || e.hp <= 0 || e.garrisonId != null) continue; // garnizondagi qimirlamaydi, itarilmaydi
    all.push(e);
    (e.jet ? jets : units).push(e);
  }
  updateJetMovement(world, jets, stepPx);
  for (const u of units) {
    if (u.order?.escortId != null) followEscort(world, u);
    ejectFromBlocked(world, u);
    if (!isEngaged(u) && u.chaseGoal) {
      // Quvish tugadi: quvish yo'lini tashlaymiz (attackMove bo'lsa — o'z nuqtasiga qayta rejalanadi)
      u.chaseGoal = null;
      u.path = null;
    }
  }
  planNewOrders(world, units);
  processPathQueue(world);
  const advancing = new Map();
  for (const u of units) {
    const { x, y } = u;
    if (isEngaged(u)) {
      if (!u.inRange) chase(world, u);
    } else if (isMoveOrder(u.order)) {
      followPath(world, u);
    }
    if (u.crusher && (u.x !== x || u.y !== y)) advancing.set(u, { dx: u.x - x, dy: u.y - y });
  }
  if (!world.units.spatialHash) world.units.spatialHash = new SpatialHash();
  world.units.spatialHash.rebuild(all);
  separate(world, units, world.units.spatialHash, advancing);
  for (const u of units) checkStuck(u);
}
