// Vision.js — tuman (fog of war): har davlat nimani ko'radi (egasi: Savron; qoida — o'qituvchining xarita rejasi).
// Har davlat uchun plitkalar massivi: FOG.HIDDEN (hali ko'rilmagan), FOG.EXPLORED (ilgari ko'rilgan),
// FOG.VISIBLE (hozir o'z birlik/binolari ko'rib turibdi). Qoida hamma davlat uchun bir xil.
// FOG.ENABLED = false bo'lsa (xarita.js: fogOfWar: false) — hamma hamma narsani ko'radi.
// Q2 (qonun 02, 12-band): joy FOG.LINGER_SECONDS ochiq turadi; qurilayotgan bino faqat o'z maydonini ochadi;
// yengilgan davlatga hamma joy ochiq; tumandagi dushman binosi "arvoh" bo'lib qoladi (world.ghosts).
import { TACTICS, SUPERWEAPON_REVEAL, FOG, TILE_SIZE, BASE_SIZE, MAPGEN, TICKS_PER_SECOND, UNIT_STATS } from './constants.js';

const LINGER_TICKS = Math.round(FOG.LINGER_SECONDS * TICKS_PER_SECOND);

/**
 * Dunyoga tuman massivlarini qo'shadi. Simulation konstruktori chaqiradi.
 * world.vision: id → Uint8Array(width*height) yoki null (tuman o'chiq).
 */
export function initVision(world) {
  if (!FOG.ENABLED) {
    world.vision = null;
    return;
  }
  world.vision = {};
  // Hozir "ko'rinadi" bo'lgan plitkalar ro'yxati: keyingi tikda faqat shularni "ilgari ko'rilgan" qilamiz
  // (butun xaritani har tik aylanib chiqmaslik uchun — tezlik)
  world.visionLit = {};
  // Plitka qaysi tikgacha ochiq turadi (oxirgi marta ko'rilgan tik + LINGER_TICKS)
  world.visionUntil = {};
  // Arvohlar: kuzatuvchi → Map(binoId → oxirgi ko'ringan holati)
  world.ghosts = {};
  const size = world.grid.width * world.grid.height;
  for (const id of Object.keys(world.countries)) {
    world.vision[id] = new Uint8Array(size);
    world.visionLit[id] = [];
    world.visionUntil[id] = new Int32Array(size);
    world.ghosts[id] = new Map();
    // Xarita boshidan ochiq bo'lsa — hammasi "ilgari ko'rilgan", aks holda faqat o'z hududi
    if (FOG.START_EXPLORED) world.vision[id].fill(FOG.EXPLORED);
    else revealHome(world, id);
  }
  updateVision(world);
}

/**
 * O'yin boshida o'z hududi (zona va tepalik — qoyasi bilan) "ilgari ko'rilgan" bo'ladi:
 * Generals'dagidek o'yinchi o'z bazasi joyini biladi, lekin u yerdagi dushmanni faqat ko'rib turganda ko'radi.
 */
function revealHome(world, id) {
  const map = world.vision[id];
  const { width, height } = world.grid;
  const o = world.grid.baseOrigin(id);
  const m = MAPGEN.PLATEAU ? MAPGEN.CLIFF_DISTANCE + MAPGEN.CLIFF_THICKNESS : MAPGEN.BASE_CLEAR_MARGIN;
  for (let ty = Math.max(0, o.ty - m); ty <= Math.min(height - 1, o.ty + BASE_SIZE - 1 + m); ty++) {
    for (let tx = Math.max(0, o.tx - m); tx <= Math.min(width - 1, o.tx + BASE_SIZE - 1 + m); tx++) {
      map[ty * width + tx] = FOG.EXPLORED;
    }
  }
}

/** Doira ichidagi plitkalarni shu davlat uchun "hozir ko'rinadi" qiladi (cx, cy, rr — plitkada). */
function light(world, owner, cx, cy, rr) {
  const map = world.vision[owner];
  const lit = world.visionLit[owner];
  const until = world.visionUntil[owner];
  const keep = world.tick + LINGER_TICKS;
  const { width, height } = world.grid;
  const x0 = Math.max(0, Math.floor(cx - rr));
  const x1 = Math.min(width - 1, Math.floor(cx + rr));
  const y0 = Math.max(0, Math.floor(cy - rr));
  const y1 = Math.min(height - 1, Math.floor(cy + rr));
  const rr2 = rr * rr;
  for (let ty = y0; ty <= y1; ty++) {
    const dy = ty + 0.5 - cy;
    for (let tx = x0; tx <= x1; tx++) {
      const dx = tx + 0.5 - cx;
      if (dx * dx + dy * dy > rr2) continue;
      const i = ty * width + tx;
      until[i] = keep;
      if (map[i] !== FOG.VISIBLE) {
        map[i] = FOG.VISIBLE;
        lit.push(i);
      }
    }
  }
}

/** Entity'ning ko'rish radiusi, plitkada. */
export function sightOf(entity) {
  if (entity.kind === 'building') return FOG.BUILDING_SIGHT[entity.type] ?? FOG.UNIT_SIGHT_MIN;
  // UNIT_STATS.sight — o'zi ko'rish radiusi berilgan birlik (razvedka droni, #73)
  const own = UNIT_STATS[entity.type]?.sight;
  if (own) return own;
  return Math.max(FOG.UNIT_SIGHT_MIN, Math.ceil((entity.range ?? 0) + FOG.UNIT_SIGHT_BONUS));
}

/**
 * Har tik oxirida: "hozir ko'rinadi" → "ilgari ko'rilgan", keyin har birlik, bino va o'z qudug'i atrofini "ko'rinadi" qiladi.
 */
export function updateVision(world) {
  if (!world.vision) return;
  const tick = world.tick;
  for (const [id, lit] of Object.entries(world.visionLit)) {
    const map = world.vision[id];
    // Yengilgan davlat kuzatuvchi bo'ladi — butun xarita ochiq (qonun 02, 12-band, 6)
    if (world.countries[id] && !world.countries[id].alive) {
      if (map[0] !== FOG.VISIBLE || lit.length > 0) map.fill(FOG.VISIBLE);
      lit.length = 0;
      continue;
    }
    // Muddati o'tgan plitkalar tumanga qaytadi, qolganlari ochiq turadi (5 s kechikish)
    const until = world.visionUntil[id];
    let n = 0;
    for (const i of lit) {
      if (until[i] > tick) lit[n++] = i;
      else map[i] = FOG.EXPLORED;
    }
    lit.length = n;
  }
  for (const e of world.entities.values()) {
    if (e.garrisonId > 0 || !world.vision[e.owner] || e.hp <= 0 || !world.countries[e.owner]?.alive) continue;
    const cx = e.x / TILE_SIZE;
    const cy = e.y / TILE_SIZE;
    if (e.type === 'superweapon') {
      for (const id of Object.keys(world.visionLit)) light(world, id, cx, cy, SUPERWEAPON_REVEAL + e.w / 2);
    }
    // Qurilayotgan bino faqat o'z maydonini ochadi (qonun 02, 12-band, 4)
    if (e.kind === 'building' && !e.completed) {
      light(world, e.owner, cx, cy, Math.max(e.w ?? 1, e.h ?? 1) / 2);
      continue;
    }
    const r = sightOf(e) * FOG.CLEAR_FACTOR;
    // Ko'rish markazi: birlik — o'zi, bino — markazi (bino chetidan ham ko'rsin deb radiusga yarim o'lcham qo'shiladi)
    const extra = e.kind === 'building' ? Math.max(e.w ?? 1, e.h ?? 1) / 2 : 0;
    light(world, e.owner, cx, cy, r + extra);
  }
  for (const r of world.ruins ?? []) {
    if (r.style === 'relay' && r.owner && r.garrison.length && world.vision[r.owner]) {
      light(world, r.owner, r.x / TILE_SIZE, r.y / TILE_SIZE, TACTICS.POST_RADIUS);
    }
  }
  // O'z quduqlari atrofi ham ko'rinadi (uy qudug'i va egallangan quduqlar)
  for (const w of world.wells) {
    if (w.owner && world.vision[w.owner]) light(world, w.owner, w.tx + 0.5, w.ty + 0.5, FOG.WELL_SIGHT * FOG.CLEAR_FACTOR);
  }
  // Vaqtli ochish (general kuchlari: razvedka, kuch ishlatilgan nuqta — qonun 03, 5–6-band)
  if (world.reveals?.length) {
    world.reveals = world.reveals.filter((r) => r.end > tick);
    for (const r of world.reveals) {
      if (world.vision[r.owner] && world.countries[r.owner]?.alive) light(world, r.owner, r.x / TILE_SIZE, r.y / TILE_SIZE, r.radius);
    }
  }
  updateGhosts(world);
}

/** Bino maydonining biror plitkasi shu kuzatuvchiga hozir ko'rinadimi. */
function areaVisible(world, viewerId, a) {
  for (let ty = a.ty; ty < a.ty + a.h; ty++) {
    for (let tx = a.tx; tx < a.tx + a.w; tx++) if (tileVisibleTo(world, viewerId, tx, ty)) return true;
  }
  return false;
}

/**
 * Arvohlar (qonun 02, 12-band, 2): ko'rinib turgan dushman binosining holati yoziladi; joy qayta ko'rilganda bino
 * yo'q bo'lsa arvoh o'chadi. Tumanda arvoh "oxirgi ko'ringan holatda" qoladi (keyingi shikast bilinmaydi).
 */
function updateGhosts(world) {
  for (const [viewerId, ghosts] of Object.entries(world.ghosts)) {
    if (!world.countries[viewerId]?.alive) {
      ghosts.clear();
      continue;
    }
    for (const e of world.entities.values()) {
      if (e.kind !== 'building' || e.owner === viewerId || e.hp <= 0) continue;
      if (!areaVisible(world, viewerId, e)) continue;
      const g = ghosts.get(e.id) ?? {};
      g.id = e.id; g.owner = e.owner; g.type = e.type;
      g.tx = e.tx; g.ty = e.ty; g.w = e.w; g.h = e.h; g.x = e.x; g.y = e.y;
      g.hp = e.hp; g.maxHp = e.maxHp; g.completed = e.completed; g.buildProgress = e.buildProgress;
      ghosts.set(e.id, g);
    }
    for (const [id, g] of ghosts) {
      const e = world.entities.get(id);
      if ((!e || e.hp <= 0) && areaVisible(world, viewerId, g)) ghosts.delete(id);
    }
  }
}

/** Shu kuzatuvchining tumandagi (hozir ko'rinmaydigan) dushman bino arvohlari. */
export function ghostsOf(world, viewerId) {
  const ghosts = world.ghosts?.[viewerId];
  if (!ghosts) return [];
  const out = [];
  for (const g of ghosts.values()) {
    const e = world.entities.get(g.id);
    if (e && e.hp > 0 && isVisibleTo(world, viewerId, e)) continue; // hozir ko'rinadi — o'zi chiziladi
    out.push(g);
  }
  return out;
}

/** Plitka shu davlatga hozir ko'rinadimi. Tuman o'chiq yoki noma'lum kuzatuvchi — true. */
export function tileVisibleTo(world, viewerId, tx, ty) {
  const map = world.vision?.[viewerId];
  if (!map) return true;
  if (!world.grid.inBounds(tx, ty)) return false;
  return map[ty * world.grid.width + tx] === FOG.VISIBLE;
}

/** Plitka shu davlatga ma'lummi (hozir yoki ilgari ko'rilgan). */
export function tileExploredBy(world, viewerId, tx, ty) {
  const map = world.vision?.[viewerId];
  if (!map) return true;
  if (!world.grid.inBounds(tx, ty)) return false;
  return map[ty * world.grid.width + tx] !== FOG.HIDDEN;
}

/**
 * Entity shu davlatga hozir ko'rinadimi (tuman bo'yicha). O'ziniki — doim.
 * Bino — biror plitkasi ko'rinsa. Birlik — turgan plitkasi ko'rinsa.
 * Eslatma: camouflage (isHidden) alohida qoida, u ham tekshirilishi kerak.
 */
export function isVisibleTo(world, viewerId, entity) {
  if (!world.vision || !viewerId || entity.owner === viewerId) return true;
  if (!world.vision[viewerId]) return true;
  if (entity.kind === 'building') {
    for (let ty = entity.ty; ty < entity.ty + entity.h; ty++) {
      for (let tx = entity.tx; tx < entity.tx + entity.w; tx++) if (tileVisibleTo(world, viewerId, tx, ty)) return true;
    }
    return false;
  }
  return tileVisibleTo(world, viewerId, Math.floor(entity.x / TILE_SIZE), Math.floor(entity.y / TILE_SIZE));
}
