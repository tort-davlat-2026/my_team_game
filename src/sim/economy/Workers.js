// Workers.js — ishchilar: quruvchi (qurish, ta'mir) va yig'uvchi (ta'minot sikli) (yadro; qonun 01, 2-, 5-, 7–9-, 16-band).
// Ishchi vazifasi unit.task da: buyruq (MOVE, STOP, ...) uni bekor qiladi (Commands.js), harakatni Unit.js yuritadi —
// bu yer faqat "qayerga borish" (unit.order = move) va "yetib kelganda nima qilish"ni hal qiladi.
import {
  TILE_SIZE, BUILDER_REACH, SUPPLY, WORKER_RETRIES, BUILDER_BORED_SECONDS, BUILDER_BORED_TILES,
} from '../core/constants.js';
import { secondsToTicks, supplyGridId, earn } from '../core/World.js';
import { isVisibleTo } from '../core/Vision.js';

/** Qo'shni plitka qidirish halqalari (bino/ombor chetidan, plitka). */
const APPROACH_RINGS = 3;

/** Nuqtadan to'rtburchakkacha (plitka koordinatada berilgan) masofa, piksel. Ichida — 0. */
export function distanceToRectPx(x, y, r) {
  const left = r.tx * TILE_SIZE;
  const top = r.ty * TILE_SIZE;
  const dx = Math.max(left - x, 0, x - (left + r.w * TILE_SIZE));
  const dy = Math.max(top - y, 0, y - (top + r.h * TILE_SIZE));
  return Math.hypot(dx, dy);
}

/** Ishchi to'rtburchak yonidami (BUILDER_REACH ichida). */
export function isNear(unit, rect) {
  return distanceToRectPx(unit.x, unit.y, rect) <= BUILDER_REACH * TILE_SIZE;
}

/**
 * To'rtburchak atrofidagi (1..APPROACH_RINGS halqa) o'tiladigan plitkalardan (x, y) ga eng yaqini.
 * @returns {{tx:number, ty:number}|null}
 */
export function approachTile(grid, rect, x, y) {
  for (let ring = 1; ring <= APPROACH_RINGS; ring++) {
    let best = null;
    let bestD = Infinity;
    for (let ty = rect.ty - ring; ty < rect.ty + rect.h + ring; ty++) {
      for (let tx = rect.tx - ring; tx < rect.tx + rect.w + ring; tx++) {
        const onRing = tx === rect.tx - ring || tx === rect.tx + rect.w + ring - 1
          || ty === rect.ty - ring || ty === rect.ty + rect.h + ring - 1;
        if (!onRing || !grid.inBounds(tx, ty) || !grid.passable(tx, ty)) continue;
        const d = Math.hypot((tx + 0.5) * TILE_SIZE - x, (ty + 0.5) * TILE_SIZE - y);
        if (d < bestD) {
          best = { tx, ty };
          bestD = d;
        }
      }
    }
    if (best) return best;
  }
  return null;
}

/** Ishchini plitkaga yuborish (harakatni Unit.js yuritadi). */
function moveTo(unit, tile) {
  unit.order = { type: 'move', x: (tile.tx + 0.5) * TILE_SIZE, y: (tile.ty + 0.5) * TILE_SIZE };
  unit.path = null;
  unit.targetId = null;
}

/** Joyida to'xtash (yetib keldi). */
function halt(unit) {
  if (unit.order) {
    unit.order = null;
    unit.path = null;
  }
}

/** Quruvchiga vazifa: 'build' (chala binoni qurish) yoki 'repair' (ta'mir), goal — yetib boriladigan qo'shni plitka. */
export function assignBuilderTask(builder, type, buildingId, goal) {
  builder.task = { type, buildingId, tries: 0 };
  builder.targetId = null;
  moveTo(builder, goal);
}

// ---------------------------------------------------------------------------
// Quruvchi
// ---------------------------------------------------------------------------

/**
 * Har tik (updateProduction boshida): quruvchilar binosiga boradi; yonida bo'lsa to'xtaydi va ishlaydi.
 * @returns {Map<number, 'build'|'repair'>} qaysi binoning yonida ishlayotgan quruvchi bor (bir nechtasi tezlatmaydi)
 */
export function updateBuilders(world) {
  const working = new Map();
  const bored = [];
  for (const u of world.entities.values()) {
    if (u.kind !== 'unit' || u.type !== 'builder' || u.hp <= 0) continue;
    if (!u.task) {
      // Bekor quruvchi (qonun 01, 16-band; I-4): buyruqsiz va vazifasiz turgan vaqtini sanaymiz
      u.idleTicks = u.order === null && u.garrisonId == null ? (u.idleTicks ?? 0) + 1 : 0;
      if (u.idleTicks >= secondsToTicks(BUILDER_BORED_SECONDS)) bored.push(u);
      continue;
    }
    u.idleTicks = 0;
    const b = world.entities.get(u.task.buildingId);
    const done = !b || b.owner !== u.owner || b.hp <= 0 || b.selling
      || (u.task.type === 'build' && b.completed) || (u.task.type === 'repair' && b.hp >= b.maxHp);
    if (done) {
      u.task = null;
      continue;
    }
    if (isNear(u, b)) {
      halt(u);
      working.set(b.id, u.task.type);
      continue;
    }
    // Yo'lda. To'xtab qolgan bo'lsa (yetdi-yu, yon emas yoki yo'l yo'q) — qayta yuboramiz, bir necha martadan keyin voz kechamiz
    if (u.order === null) {
      u.task.tries += 1;
      const goal = u.task.tries <= WORKER_RETRIES ? approachTile(world.grid, b, u.x, u.y) : null;
      if (goal) moveTo(u, goal);
      else u.task = null;
    }
  }
  for (const u of bored) boredRepair(world, u, working);
  return working;
}

/**
 * Bekor quruvchi yaqinidagi (BUILDER_BORED_TILES, bino chetidan) shikastlangan, bitgan o'z binosini o'zi ta'mirlaydi —
 * boshqa quruvchi ishlamayotgan yoki yuborilmagan bo'lsa. Eng yaqini; teng bo'lsa kichik id (determinizm).
 */
function boredRepair(world, u, working) {
  const reachPx = BUILDER_BORED_TILES * TILE_SIZE;
  let best = null;
  let bestD = Infinity;
  for (const b of world.entities.values()) {
    if (b.kind !== 'building' || b.owner !== u.owner || b.hp <= 0 || b.hp >= b.maxHp || !b.completed || b.selling) continue;
    if (working.has(b.id)) continue;
    const d = distanceToRectPx(u.x, u.y, b);
    if (d > reachPx || d > bestD || (d === bestD && b.id >= best.id)) continue;
    best = b;
    bestD = d;
  }
  if (!best) return;
  for (const o of world.entities.values()) {
    if (o.kind === 'unit' && o.type === 'builder' && o.task?.buildingId === best.id) return; // boshqasi yo'lda
  }
  const goal = approachTile(world.grid, best, u.x, u.y);
  if (!goal) return;
  assignBuilderTask(u, 'repair', best.id, goal);
  u.idleTicks = 0;
}

// ---------------------------------------------------------------------------
// Yig'uvchi (qonun 01, 8-band)
// ---------------------------------------------------------------------------

/** Yig'uvchi sikli: ombor → yuklash → markaz → tushirish. Buyruqsiz (order = null) qolgan yig'uvchi o'zi boshlaydi. */
export function updateCollectors(world) {
  const loadTicks = Math.max(1, secondsToTicks(SUPPLY.BOX_LOAD_SECONDS));
  const unloadTicks = Math.max(1, secondsToTicks(SUPPLY.UNLOAD_SECONDS));
  for (const u of world.entities.values()) {
    if (u.kind !== 'unit' || u.type !== 'collector' || u.hp <= 0 || u.passengers?.length) continue;
    if (!u.task) {
      if (u.order !== null) continue; // o'yinchi buyrug'i bajarilyapti
      u.task = { type: 'collect', state: 'toSupply', supplyId: null, centerId: null, timer: 0, tries: 0 };
    }
    const t = u.task;
    if (t.state === 'toSupply') {
      if (u.carry >= SUPPLY.COLLECTOR_BOXES) {
        setState(t, 'toCenter');
        continue;
      }
      const s = pickSupply(world, u, t);
      if (!s) {
        if (u.carry > 0) setState(t, 'toCenter'); // ombor qolmadi — borini olib ketadi
        continue;
      }
      if (!goNear(world, u, t, s)) continue;
      // Bir vaqtda bitta yig'uvchi yuklaydi, qolganlari kutadi (qonun 01, 7-band)
      if (!loaderBusy(world, s, u)) {
        s.loaderId = u.id;
        setState(t, 'loading');
      }
    } else if (t.state === 'loading') {
      const s = world.supplies.find((x) => x.id === t.supplyId);
      if (!s || s.boxes <= 0) {
        setState(t, u.carry > 0 ? 'toCenter' : 'toSupply');
        t.supplyId = null;
        continue;
      }
      t.timer += 1;
      if (t.timer < loadTicks) continue;
      t.timer = 0;
      s.boxes -= 1;
      u.carry += 1;
      if (s.boxes <= 0) deplete(world, s);
      if (u.carry >= SUPPLY.COLLECTOR_BOXES || s.boxes <= 0) {
        if (s.loaderId === u.id) s.loaderId = null;
        setState(t, 'toCenter');
      }
    } else if (t.state === 'toCenter') {
      const c = pickCenter(world, u, t);
      if (!c) continue; // markaz yo'q — kutadi
      if (!goNear(world, u, t, c)) continue;
      setState(t, 'unloading');
    } else if (t.state === 'unloading') {
      const c = world.entities.get(t.centerId);
      if (!c || c.hp <= 0 || c.selling || !isNear(u, c)) {
        setState(t, 'toCenter');
        t.centerId = null;
        continue;
      }
      t.timer += 1;
      if (t.timer < unloadTicks) continue;
      // Pul bir harakatda, shu zahoti (qonun 01, 8-band)
      const country = world.countries[u.owner];
      if (country) earn(country, u.carry * SUPPLY.BOX_VALUE);
      u.carry = 0;
      setState(t, 'toSupply');
    }
  }
}

function setState(task, state) {
  task.state = state;
  task.timer = 0;
  task.tries = 0;
}

/**
 * Maqsad yonigacha borish. Yonida bo'lsa to'xtaydi va true. Aks holda yo'lga chiqaradi; ko'p marta yetolmasa
 * maqsad unutiladi (keyingi tikda boshqasi tanlanadi).
 */
function goNear(world, u, task, rect) {
  if (isNear(u, rect)) {
    halt(u);
    return true;
  }
  if (u.order === null) {
    task.tries += 1;
    const goal = task.tries <= WORKER_RETRIES ? approachTile(world.grid, rect, u.x, u.y) : null;
    if (goal) {
      moveTo(u, goal);
    } else {
      task.supplyId = null;
      task.centerId = null;
      task.tries = 0;
    }
  }
  return false;
}

/**
 * Ombor: avval tanlangani (hali bo'sh bo'lmasa), aks holda qutisi bor eng yaqini; xavfli ombor (yonida ko'rinib turgan
 * dushman jangchisi, SUPPLY.AVOID_ENEMY_TILES) — faqat xavfsizi qolmaganda (qonun 01, 8-band; manba-kod I-1).
 */
function pickSupply(world, u, task) {
  let s = task.supplyId !== null ? world.supplies.find((x) => x.id === task.supplyId) : null;
  if (s && s.boxes > 0) return s;
  s = null;
  let bestD = Infinity;
  let bestSafe = false;
  const threats = enemyFighters(world, u.owner);
  for (const x of world.supplies) {
    if (x.boxes <= 0) continue;
    const safe = !supplyThreatened(x, threats);
    if (bestSafe && !safe) continue; // xavfsizi bor — xavflisi qaralmaydi
    const d = distanceToRectPx(u.x, u.y, x);
    if ((safe && !bestSafe) || d < bestD) {
      s = x;
      bestD = d;
      bestSafe = safe;
    }
  }
  task.supplyId = s ? s.id : null;
  return s;
}

/** Shu davlatga ko'rinib turgan dushman jangchilari (qurolli, tirik, garnizonda emas). */
function enemyFighters(world, owner) {
  const out = [];
  for (const e of world.entities.values()) {
    if (e.kind !== 'unit' || e.owner === owner || e.hp <= 0 || !(e.damage > 0) || e.garrisonId != null) continue;
    if (isVisibleTo(world, owner, e)) out.push(e);
  }
  return out;
}

/** Ombor yonida (chetidan SUPPLY.AVOID_ENEMY_TILES ichida) dushman jangchisi bormi. */
function supplyThreatened(supply, threats) {
  const r = SUPPLY.AVOID_ENEMY_TILES * TILE_SIZE;
  return threats.some((e) => distanceToRectPx(e.x, e.y, supply) <= r);
}

/** Eng yaqin o'z (qurib bo'lingan, sotilmayotgan) ta'minot markazi. */
function pickCenter(world, u, task) {
  const cur = task.centerId !== null ? world.entities.get(task.centerId) : null;
  if (cur && cur.hp > 0 && cur.completed && !cur.selling) return cur;
  let best = null;
  let bestD = Infinity;
  for (const b of world.entities.values()) {
    if (b.kind !== 'building' || b.type !== 'supplyCenter' || b.owner !== u.owner || !b.completed || b.hp <= 0 || b.selling) continue;
    const d = distanceToRectPx(u.x, u.y, b);
    if (d < bestD) {
      best = b;
      bestD = d;
    }
  }
  task.centerId = best ? best.id : null;
  return best;
}

/** Omborni boshqa (tirik, hozir shu omborda yuklayotgan) yig'uvchi band qilganmi. */
function loaderBusy(world, supply, me) {
  if (supply.loaderId === null || supply.loaderId === me.id) return false;
  const other = world.entities.get(supply.loaderId);
  const busy = other && other.hp > 0 && other.task?.state === 'loading' && other.task.supplyId === supply.id;
  if (!busy) supply.loaderId = null;
  return Boolean(busy);
}

/** Ombor tugadi: uyum yo'qoladi (plitka bo'shaydi), katta ombor bo'sh holda qoladi (qonun 01, 7-band). */
function deplete(world, supply) {
  if (supply.kind === 'big') return;
  world.grid.release(supply.tx, supply.ty, supply.w, supply.h, supplyGridId(supply));
  world.supplies = world.supplies.filter((s) => s !== supply);
}
