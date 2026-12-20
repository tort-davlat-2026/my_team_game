// Pathfinding.js — A* yo'l topish, yo'l navbati va guruh joylashuvi (egasi: Sardor).
// Shartnoma: CONTRACTS.md §8.1 (findPath). Qolgan eksportlar — birliklar tizimining ichki yordamchilari.
import { UNIT_TUNING, TERRAIN } from '../core/constants.js';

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
let dirOf = null; // Int8Array: shu plitkaga qaysi yo'nalishda kelingan (burilish jarimasi uchun), −1 — boshlanish
let searchId = 0;

function ensureScratch(size) {
  if (size === scratchSize) return;
  scratchSize = size;
  gScore = new Float64Array(size);
  cameFrom = new Int32Array(size);
  seenStamp = new Uint32Array(size);
  closedStamp = new Uint32Array(size);
  dirOf = new Int8Array(size);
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
export function findPath(grid, from, to, costAt = null) {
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
    const rest = findPath(grid, exit, goal, costAt);
    return rest === null ? null : [exit, ...rest];
  }

  // Yo'l hududlari (qonun 02, 14-band; A-1): boshlanish va manzil bog'lanmagan bo'lsa — darhol yo'q, A* ishlamaydi
  if (typeof grid.regionOf === 'function' && grid.regionOf(from.tx, from.ty) !== grid.regionOf(goal.tx, goal.ty)) return null;

  // Daryo bilan ajralgan boshqa "orol"ga — ko'priklar orqali bo'lakma-bo'lak (butun xaritani qidirmaslik uchun)
  const routed = routeViaBridges(grid, from, goal, costAt);
  if (routed) return routed;
  return astar(grid, from, goal, costAt);
}

/**
 * Oddiy A* (from va goal o'tiladigan, har xil plitka). Narx: qadam + burilish jarimasi (UNIT_TUNING.TURN_COST, yo'nalish
 * o'zgarsa) + costAt(idx) (ixtiyoriy, masalan bekor turgan ittifoqchi plitkasi). Burilish jarimasi plitka bo'yicha
 * (holat emas) hisoblanadi — taxminiy, lekin deterministik va arzon.
 */
function astar(grid, from, goal, costAt = null) {
  const w = grid.width;
  ensureScratch(w * grid.height);
  searchId += 1;
  const startIdx = from.ty * w + from.tx;
  const goalIdx = goal.ty * w + goal.tx;

  const open = new OpenHeap();
  gScore[startIdx] = 0;
  cameFrom[startIdx] = -1;
  dirOf[startIdx] = -1;
  seenStamp[startIdx] = searchId;
  open.push(startIdx, heuristic(from.tx, from.ty, goal.tx, goal.ty), 0);

  while (open.size > 0) {
    const { node } = open.pop();
    if (closedStamp[node] === searchId) continue; // eskirgan yozuv (arzonroq yo'l allaqachon topilgan)
    if (node === goalIdx) return buildPath(goalIdx, startIdx, w);
    closedStamp[node] = searchId;

    const x = node % w;
    const y = (node - x) / w;
    const prevDir = dirOf[node];
    for (let k = 0; k < DIRECTIONS.length; k++) {
      const [dx, dy] = DIRECTIONS[k];
      const nx = x + dx;
      const ny = y + dy;
      if (!grid.passable(nx, ny)) continue;
      // Burchak kesilmaydi: diagonal faqat ikkala yon plitka ham ochiq bo'lsa
      if (dx !== 0 && dy !== 0 && (!grid.passable(x + dx, y) || !grid.passable(x, y + dy))) continue;
      const ni = ny * w + nx;
      if (closedStamp[ni] === searchId) continue;
      const g = gScore[node] + (dx !== 0 && dy !== 0 ? DIAGONAL_COST : STRAIGHT_COST)
        + (prevDir >= 0 && prevDir !== k ? UNIT_TUNING.TURN_COST : 0) + (costAt ? costAt(ni) : 0);
      if (seenStamp[ni] === searchId && g >= gScore[ni]) continue;
      seenStamp[ni] = searchId;
      gScore[ni] = g;
      cameFrom[ni] = node;
      dirOf[ni] = k;
      const h = heuristic(nx, ny, goal.tx, goal.ty);
      open.push(ni, g + h, h);
    }
  }
  return null; // nishonga yo'l yo'q (masalan, o'rab olingan joy)
}

// ---------------------------------------------------------------------------
// Daryo orollari va ko'priklar (quruqlik qatlami): relyef o'zgarmaydi, bir marta hisoblanadi
// ---------------------------------------------------------------------------

/**
 * Quruqlikni ko'priksiz bog'langan qismlarga (orollarga) ajratadi va har ko'prikning markazi va qo'shni orollarini topadi.
 * Faqat quruqlik grid'i uchun (kema qatlamida null). Natija grid'da keshlanadi.
 * @returns {{label:Int32Array, bridgeOf:Int32Array, bridges:{tx:number, ty:number, regions:number[]}[]}|null}
 */
function islands(grid) {
  if (grid.air === grid || grid.naval === grid || typeof grid.terrainAt !== 'function' || !grid.terrain) return null; // kema qatlami yoki soxta grid
  if (Object.prototype.hasOwnProperty.call(grid, 'islandCache')) return grid.islandCache;
  const w = grid.width;
  const n = w * grid.height;
  const label = new Int32Array(n).fill(-1);
  const bridgeOf = new Int32Array(n).fill(-1);
  const flood = (start, kind, out, id) => {
    const tiles = [];
    const q = [start];
    out[start] = id;
    for (let h = 0; h < q.length; h++) {
      const i = q[h];
      tiles.push(i);
      const x = i % w;
      const y = (i - x) / w;
      for (const [dx, dy] of DIRECTIONS.slice(0, 4)) {
        const nx = x + dx;
        const ny = y + dy;
        if (!grid.inBounds(nx, ny)) continue;
        const ni = ny * w + nx;
        if (out[ni] !== -1 || grid.terrain[ni] !== kind) continue;
        out[ni] = id;
        q.push(ni);
      }
    }
    return tiles;
  };
  let regions = 0;
  for (let i = 0; i < n; i++) if (label[i] === -1 && grid.terrain[i] === TERRAIN.GRASS) flood(i, TERRAIN.GRASS, label, regions++);
  const bridges = [];
  for (let i = 0; i < n; i++) {
    if (bridgeOf[i] !== -1 || grid.terrain[i] !== TERRAIN.BRIDGE) continue;
    const tiles = flood(i, TERRAIN.BRIDGE, bridgeOf, bridges.length);
    const near = new Set();
    let sx = 0;
    let sy = 0;
    for (const t of tiles) {
      const x = t % w;
      const y = (t - x) / w;
      sx += x;
      sy += y;
      for (const [dx, dy] of DIRECTIONS.slice(0, 4)) {
        if (grid.inBounds(x + dx, y + dy) && label[(y + dy) * w + x + dx] >= 0) near.add(label[(y + dy) * w + x + dx]);
      }
    }
    // Markaz — o'rtachaga eng yaqin ko'prik plitkasi
    const cx = sx / tiles.length;
    const cy = sy / tiles.length;
    let best = tiles[0];
    for (const t of tiles) if (Math.hypot(t % w - cx, Math.floor(t / w) - cy) < Math.hypot(best % w - cx, Math.floor(best / w) - cy)) best = t;
    bridges.push({ tx: best % w, ty: Math.floor(best / w), regions: [...near].sort((a, b) => a - b) });
  }
  grid.islandCache = { label, bridgeOf, bridges };
  return grid.islandCache;
}

/**
 * Boshqa orolga yo'l: ko'priklar grafida (Dijkstra, masofa — to'g'ri chiziq) ko'priklar ketma-ketligi tanlanadi,
 * so'ng har bo'lak (orol ichida) A* bilan. Bir orolda bo'lsa yoki yo'l chiqmasa — null (oddiy A* ishlaydi).
 */
function routeViaBridges(grid, from, goal, costAt = null) {
  const isl = islands(grid);
  if (!isl || isl.bridges.length === 0) return null;
  const w = grid.width;
  const fi = from.ty * w + from.tx;
  const gi = goal.ty * w + goal.tx;
  const ra = isl.label[fi];
  const rb = isl.label[gi];
  if (ra >= 0 && ra === rb) return null; // bir orol
  const B = isl.bridges;
  const touches = (b, r) => B[b].regions.includes(r);
  const startOk = (b) => (ra >= 0 ? touches(b, ra) : isl.bridgeOf[fi] === b);
  const goalOk = (b) => (rb >= 0 ? touches(b, rb) : isl.bridgeOf[gi] === b);
  // Dijkstra (ko'priklar soni kichik — oddiy massiv yetadi; teng narxda kichik indeks — determinizm)
  const dist = B.map((b, i) => (startOk(i) ? Math.hypot(b.tx - from.tx, b.ty - from.ty) : Infinity));
  const prev = B.map(() => -1);
  const done = B.map(() => false);
  let bestEnd = -1;
  let bestCost = Infinity;
  for (;;) {
    let u = -1;
    for (let i = 0; i < B.length; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0) break;
    done[u] = true;
    if (goalOk(u)) {
      const c = dist[u] + Math.hypot(goal.tx - B[u].tx, goal.ty - B[u].ty);
      if (c < bestCost) {
        bestCost = c;
        bestEnd = u;
      }
    }
    for (let v = 0; v < B.length; v++) {
      if (done[v] || !B[u].regions.some((r) => touches(v, r))) continue;
      const c = dist[u] + Math.hypot(B[v].tx - B[u].tx, B[v].ty - B[u].ty);
      if (c < dist[v]) {
        dist[v] = c;
        prev[v] = u;
      }
    }
  }
  if (bestEnd < 0) return null;
  const chain = [];
  for (let b = bestEnd; b >= 0; b = prev[b]) chain.unshift(B[b]);
  const points = [from, ...chain, goal];
  const out = [];
  for (let k = 0; k + 1 < points.length; k++) {
    const a = points[k];
    const b = points[k + 1];
    if (a.tx === b.tx && a.ty === b.ty) continue;
    if (!grid.passable(b.tx, b.ty)) return null; // ko'prik ustida bino/birlik to'sig'i — oddiy A*
    const part = astar(grid, a, b, costAt);
    if (!part) return null;
    out.push(...part);
  }
  return out;
}

/** cameFrom zanjiridan yo'lni tiklash (from kirmaydi, to kiradi). */
function buildPath(goalIdx, startIdx, w) {
  const path = [];
  for (let i = goalIdx; i !== startIdx; i = cameFrom[i]) {
    path.push({ tx: i % w, ty: Math.floor(i / w) });
  }
  return path.reverse();
}

/**
 * Ikki plitka markazi orasidagi to'g'ri chiziq ochiqmi: yo'l bo'ylab har yarim plitkada tekshiriladi, diagonal o'tishda
 * ikkala yon plitka ham ochiq bo'lishi kerak (A* dagi burchak qoidasi bilan bir xil).
 */
export function lineClear(grid, a, b) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b.tx - a.tx), Math.abs(b.ty - a.ty)) * 2));
  let px = a.tx;
  let py = a.ty;
  for (let i = 1; i <= steps; i++) {
    const tx = Math.round(a.tx + ((b.tx - a.tx) * i) / steps);
    const ty = Math.round(a.ty + ((b.ty - a.ty) * i) / steps);
    if (!grid.passable(tx, ty)) return false;
    if (tx !== px && ty !== py && (!grid.passable(tx, py) || !grid.passable(px, ty))) return false;
    px = tx;
    py = ty;
  }
  return true;
}

/**
 * Yo'lni tekislash (string-pulling, manba-kod A-2): ko'rinadigan eng uzoq nuqtagacha oraliq plitkalar tashlanadi —
 * birlik zinapoya emas, to'g'ri chiziq bo'ylab yuradi. Oxirgi plitka saqlanadi. Deterministik.
 */
export function smoothPath(grid, from, path) {
  if (!Array.isArray(path) || path.length < 2) return path;
  const out = [];
  let cur = from;
  let i = 0;
  while (i < path.length) {
    let j = path.length - 1;
    while (j > i && !lineClear(grid, cur, path[j])) j--;
    out.push(path[j]);
    cur = path[j];
    i = j + 1;
  }
  return out;
}

/**
 * Bekor turgan (buyruqsiz, yo'lsiz) o'z birliklari turgan plitkalar — egasi va qatlami bo'yicha (A-2 ittifoqchi jarimasi).
 * @returns {Map<string, Set<number>>} "owner:naval" → plitka indekslari
 */
function idleAllyTiles(world) {
  const map = new Map();
  const w = world.grid.width;
  for (const e of world.entities.values()) {
    if (e.kind !== 'unit' || e.hp <= 0 || e.jet || e.airborne || e.garrisonId != null || e.order !== null || e.pathPending) continue;
    if (Array.isArray(e.path) && e.pathIndex < e.path.length) continue; // hali yuryapti
    const key = `${e.owner}:${e.naval ? 1 : 0}`;
    const t = world.grid.worldToTile(e.x, e.y);
    if (!world.grid.inBounds(t.tx, t.ty)) continue;
    if (!map.has(key)) map.set(key, new Set());
    map.get(key).add(t.ty * w + t.tx);
  }
  return map;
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
  let allies = null; // bekor ittifoqchilar — faqat kerak bo'lganda, bir marta
  while (i < queue.length && done < UNIT_TUNING.PATHS_PER_TICK) {
    const { unitId, to } = queue[i++];
    const unit = world.getEntity(unitId);
    if (!unit || unit.hp <= 0) continue;
    const grid = world.grid.layerFor(unit); // kema — suv qatlami
    const from = grid.worldToTile(unit.x, unit.y);
    let costAt = null;
    if (UNIT_TUNING.ALLY_COST > 0 && !unit.airborne) {
      allies ??= idleAllyTiles(world);
      const tiles = allies.get(`${unit.owner}:${unit.naval ? 1 : 0}`);
      const selfIdx = from.ty * grid.width + from.tx;
      if (tiles && tiles.size > (tiles.has(selfIdx) ? 1 : 0)) costAt = (idx) => (idx !== selfIdx && tiles.has(idx) ? UNIT_TUNING.ALLY_COST : 0);
    }
    let path = findPath(grid, from, to, costAt);
    if (path && UNIT_TUNING.SMOOTH_PATH) path = smoothPath(grid, from, path);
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
