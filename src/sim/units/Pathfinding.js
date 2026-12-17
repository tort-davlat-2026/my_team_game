// Pathfinding.js — A* yo'l topish, yo'l navbati va guruh joylashuvi (egasi: Sardor).
// Shartnoma: CONTRACTS.md §8.1 (findPath). Qolgan eksportlar — birliklar tizimining ichki yordamchilari.
import { UNIT_TUNING } from '../core/constants.js';

/** To'g'ri qadam narxi (1 plitka). */
const STRAIGHT_COST = 1;
/** Diagonal qadam narxi (√2 plitka). */
const DIAGONAL_COST = Math.SQRT2;

/** 8 yo'nalish: avval 4 ta to'g'ri, keyin 4 ta diagonal (tartib determinizm uchun qotirilgan). */
const DIRECTIONS = Object.freeze([
  [0, -1], [1, 0], [0, 1], [-1, 0],
  [1, -1], [1, 1], [-1, 1], [-1, -1],
]);

// --- Qayta ishlatiladigan xotira (har chaqiruvda yangi massiv ochmaslik uchun) ---
// stamp — "shu qidiruvda ko'rilganmi" belgisi: har yangi qidiruvda searchId oshadi, massivni tozalash shart emas.
let scratchSize = 0;
let gScore = null; // Float64Array: boshidan shu plitkagacha eng arzon yo'l
let cameFrom = null; // Int32Array: qaysi plitkadan kelgan
let seenStamp = null; // Uint32Array: open'ga qo'shilganmi (searchId bilan)
let closedStamp = null; // Uint32Array: yopilganmi (searchId bilan)
let searchId = 0;

function ensureScratch(size) {
  if (size === scratchSize) return;
  scratchSize = size;
  gScore = new Float64Array(size);
  cameFrom = new Int32Array(size);
  seenStamp = new Uint32Array(size);
  closedStamp = new Uint32Array(size);
  searchId = 0;
}

/** Oktil evristika: 8 yo'nalishli panjarada aniq eng qisqa masofa (to'siqsiz). */
function heuristic(ax, ay, bx, by) {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  return STRAIGHT_COST * Math.max(dx, dy) + (DIAGONAL_COST - STRAIGHT_COST) * Math.min(dx, dy);
}

/**
 * Kichik binar uyum (min-heap). Tartib: f, keyin h (nishonga yaqinrog'i), keyin qo'shilish tartibi.
 * Oxirgi kalit tufayli natija har doim bir xil (determinizm).
 */
class OpenHeap {
  constructor() {
    this.items = [];
    this.seq = 0;
  }
  get size() {
    return this.items.length;
  }
  push(node, f, h) {
    this.items.push({ node, f, h, seq: this.seq++ });
    this.up(this.items.length - 1);
  }
  pop() {
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length > 0) {
      this.items[0] = last;
      this.down(0);
    }
    return top;
  }
  less(a, b) {
    if (a.f !== b.f) return a.f < b.f;
    if (a.h !== b.h) return a.h < b.h;
    return a.seq < b.seq;
  }
  up(i) {
    const it = this.items;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(it[i], it[p])) break;
      [it[i], it[p]] = [it[p], it[i]];
      i = p;
    }
  }
  down(i) {
    const it = this.items;
    const n = it.length;
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let m = i;
      if (l < n && this.less(it[l], it[m])) m = l;
      if (r < n && this.less(it[r], it[m])) m = r;
      if (m === i) break;
      [it[i], it[m]] = [it[m], it[i]];
      i = m;
    }
  }
}

/**
 * from plitkadan to plitkagacha yo'l (8 yo'nalishli A*, burchak kesilmaydi).
 * @param {import('../core/Grid.js').Grid} grid
 * @param {{tx:number, ty:number}} from
 * @param {{tx:number, ty:number}} to
 * @returns {{tx:number, ty:number}[]|null} plitkalar ketma-ketligi (from kirmaydi, to kiradi).
 *   from va to bir xil plitka bo'lsa — [] (allaqachon yetgan). Yo'l yo'q bo'lsa — null.
 *   to o'tib bo'lmaydigan bo'lsa (bino, ko'l) — unga eng yaqin o'tiladigan plitkagacha yo'l.
 */
export function findPath(grid, from, to) {
  // Nishon o'tib bo'lmaydigan bo'lsa — eng yaqin o'tiladigan plitka (kontrakt §8.1)
  let goal = { tx: to.tx, ty: to.ty };
  if (!grid.passable(goal.tx, goal.ty)) {
    if (typeof grid.nearestPassable !== 'function') return null; // to'liq bo'lmagan grid (masalan, soxta test grid'i)
    const cx = Math.min(Math.max(goal.tx, 0), grid.width - 1);
    const cy = Math.min(Math.max(goal.ty, 0), grid.height - 1);
    goal = grid.nearestPassable(cx, cy);
    if (!goal) return null;
  }
  if (!grid.inBounds(from.tx, from.ty)) return null;
  if (from.tx === goal.tx && from.ty === goal.ty) return [];

  // Start o'tib bo'lmaydigan joyda (masalan, birlik ustiga bino qurilgan) — avval eng yaqin
  // o'tiladigan plitkaga chiqadi, yo'l o'sha plitkadan davom etadi (kontrakt §8.1 "Bino ostida qolgan birlik")
  if (!grid.passable(from.tx, from.ty)) {
    const exit = grid.nearestPassable(from.tx, from.ty);
    if (!exit) return null;
    const rest = findPath(grid, exit, goal);
    return rest === null ? null : [exit, ...rest];
  }

  const w = grid.width;
  ensureScratch(w * grid.height);
  searchId += 1;
  const startIdx = from.ty * w + from.tx;
  const goalIdx = goal.ty * w + goal.tx;

  const open = new OpenHeap();
  gScore[startIdx] = 0;
  cameFrom[startIdx] = -1;
  seenStamp[startIdx] = searchId;
  open.push(startIdx, heuristic(from.tx, from.ty, goal.tx, goal.ty), 0);

  while (open.size > 0) {
    const { node } = open.pop();
    if (closedStamp[node] === searchId) continue; // eskirgan yozuv (arzonroq yo'l allaqachon topilgan)
    if (node === goalIdx) return buildPath(goalIdx, startIdx, w);
    closedStamp[node] = searchId;

    const x = node % w;
    const y = (node - x) / w;
    for (const [dx, dy] of DIRECTIONS) {
      const nx = x + dx;
      const ny = y + dy;
      if (!grid.passable(nx, ny)) continue;
      // Burchak kesilmaydi: diagonal faqat ikkala yon plitka ham ochiq bo'lsa
      if (dx !== 0 && dy !== 0 && (!grid.passable(x + dx, y) || !grid.passable(x, y + dy))) continue;
      const ni = ny * w + nx;
      if (closedStamp[ni] === searchId) continue;
      const g = gScore[node] + (dx !== 0 && dy !== 0 ? DIAGONAL_COST : STRAIGHT_COST);
      if (seenStamp[ni] === searchId && g >= gScore[ni]) continue;
      seenStamp[ni] = searchId;
      gScore[ni] = g;
      cameFrom[ni] = node;
      const h = heuristic(nx, ny, goal.tx, goal.ty);
      open.push(ni, g + h, h);
    }
  }
  return null; // nishonga yo'l yo'q (masalan, o'rab olingan joy)
}

/** cameFrom zanjiridan yo'lni tiklash (from kirmaydi, to kiradi). */
function buildPath(goalIdx, startIdx, w) {
  const path = [];
  for (let i = goalIdx; i !== startIdx; i = cameFrom[i]) {
    path.push({ tx: i % w, ty: Math.floor(i / w) });
  }
  return path.reverse();
}

// ---------------------------------------------------------------------------
// Yo'l navbati: bir tikda ko'pi bilan UNIT_TUNING.PATHS_PER_TICK ta yo'l hisoblanadi
// ---------------------------------------------------------------------------

/** world.units.pathQueue ni (kerak bo'lsa yaratib) qaytaradi. Faqat birliklar tizimi ishlatadi. */
function pathQueue(world) {
  if (!world.units.pathQueue) world.units.pathQueue = [];
  return world.units.pathQueue;
}

/**
 * Birlik uchun yo'l so'rovini navbatga qo'yadi. Navbatda turgan birlik qayta qo'shilmaydi —
 * faqat nishoni yangilanadi (oxirgi buyruq yutadi).
 * @param {object} world
 * @param {object} unit
 * @param {{tx:number, ty:number}} to
 */
export function requestPath(world, unit, to) {
  const queue = pathQueue(world);
  if (unit.pathPending) {
    const item = queue.find((q) => q.unitId === unit.id);
    if (item) {
      item.to = { tx: to.tx, ty: to.ty };
      return;
    }
  }
  queue.push({ unitId: unit.id, to: { tx: to.tx, ty: to.ty } });
  unit.pathPending = true;
}

/**
 * Navbatdan ko'pi bilan PATHS_PER_TICK ta yo'lni hisoblaydi (qolgani keyingi tikka).
 * Natija: unit.path = [{tx,ty}...], unit.pathIndex = 0. Yo'l topilmasa unit.path = [] va unit.noPath = true —
 * nima qilishni harakat tizimi (updateMovement) hal qiladi.
 * O'lgan yoki o'chirilgan birlik navbatdan jimgina tashlab ketiladi (limitga kirmaydi).
 * @returns {number} shu tikda hisoblangan yo'llar soni
 */
export function processPathQueue(world) {
  const queue = pathQueue(world);
  let done = 0;
  let i = 0;
  while (i < queue.length && done < UNIT_TUNING.PATHS_PER_TICK) {
    const { unitId, to } = queue[i++];
    const unit = world.getEntity(unitId);
    if (!unit || unit.hp <= 0) continue;
    const from = world.grid.worldToTile(unit.x, unit.y);
    const path = findPath(world.grid, from, to);
    unit.path = path ?? [];
    unit.pathIndex = 0;
    unit.noPath = path === null;
    unit.pathPending = false;
    done++;
  }
  queue.splice(0, i);
  return done;
}

// ---------------------------------------------------------------------------
// Guruh joylashuvi: bitta nuqtaga yuborilgan birliklar ustma-ust turmasligi uchun
// ---------------------------------------------------------------------------

/**
 * Nishon atrofida `count` ta turli o'tiladigan plitka — markazdan boshlab halqama-halqa,
 * har halqada yaqinrog'i birinchi (teng bo'lsa yuqoridan pastga, chapdan o'ngga). Deterministik.
 * Nishon o'tib bo'lmaydigan bo'lsa, markaz sifatida unga eng yaqin o'tiladigan plitka olinadi.
 * Joy yetmasa — topilganicha qaytaradi.
 * @param {import('../core/Grid.js').Grid} grid
 * @param {{tx:number, ty:number}} center
 * @param {number} count
 * @returns {{tx:number, ty:number}[]}
 */
export function formationSlots(grid, center, count) {
  const slots = [];
  if (count <= 0) return slots;
  const cx = Math.min(Math.max(center.tx, 0), grid.width - 1);
  const cy = Math.min(Math.max(center.ty, 0), grid.height - 1);
  const c = grid.passable(cx, cy) ? { tx: cx, ty: cy } : grid.nearestPassable(cx, cy);
  if (!c) return slots;
  const maxR = Math.max(grid.width, grid.height);
  for (let r = 0; r <= maxR && slots.length < count; r++) {
    const ring = [];
    for (let y = c.ty - r; y <= c.ty + r; y++) {
      for (let x = c.tx - r; x <= c.tx + r; x++) {
        if (Math.max(Math.abs(x - c.tx), Math.abs(y - c.ty)) !== r) continue; // faqat halqa chegarasi
        if (!grid.passable(x, y)) continue;
        ring.push({ tx: x, ty: y, d: (x - c.tx) ** 2 + (y - c.ty) ** 2 });
      }
    }
    // Barqaror saralash: teng masofada qo'shilish tartibi (yuqoridan pastga, chapdan o'ngga) saqlanadi
    ring.sort((a, b) => a.d - b.d);
    for (const s of ring) {
      if (slots.length >= count) break;
      slots.push({ tx: s.tx, ty: s.ty });
    }
  }
  return slots;
}
