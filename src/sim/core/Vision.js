// Vision.js — tuman (fog of war): har davlat nimani ko'radi (egasi: Savron; qoida — o'qituvchining xarita rejasi).
// Har davlat uchun plitkalar massivi: FOG.HIDDEN (hali ko'rilmagan), FOG.EXPLORED (ilgari ko'rilgan),
// FOG.VISIBLE (hozir o'z birlik/binolari ko'rib turibdi). Qoida hamma davlat uchun bir xil.
// FOG.ENABLED = false bo'lsa (xarita.js: fogOfWar: false) — hamma hamma narsani ko'radi.
import { FOG, TILE_SIZE, BASE_SIZE, MAPGEN } from './constants.js';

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
  const size = world.grid.width * world.grid.height;
  for (const id of Object.keys(world.countries)) {
    world.vision[id] = new Uint8Array(size);
    world.visionLit[id] = [];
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
  return Math.max(FOG.UNIT_SIGHT_MIN, Math.ceil((entity.range ?? 0) + FOG.UNIT_SIGHT_BONUS));
}

/**
 * Har tik oxirida: "hozir ko'rinadi" → "ilgari ko'rilgan", keyin har birlik, bino va o'z qudug'i atrofini "ko'rinadi" qiladi.
 */
export function updateVision(world) {
  if (!world.vision) return;
  for (const [id, lit] of Object.entries(world.visionLit)) {
    const map = world.vision[id];
    for (const i of lit) map[i] = FOG.EXPLORED;
    lit.length = 0;
  }
  for (const e of world.entities.values()) {
    if (!world.vision[e.owner] || e.hp <= 0) continue;
    const r = sightOf(e);
    // Ko'rish markazi: birlik — o'zi, bino — markazi (bino chetidan ham ko'rsin deb radiusga yarim o'lcham qo'shiladi)
    const cx = e.x / TILE_SIZE;
    const cy = e.y / TILE_SIZE;
    const extra = e.kind === 'building' ? Math.max(e.w ?? 1, e.h ?? 1) / 2 : 0;
    light(world, e.owner, cx, cy, r + extra);
  }
  // O'z quduqlari atrofi ham ko'rinadi (uy qudug'i va egallangan quduqlar)
  for (const w of world.wells) {
    if (w.owner && world.vision[w.owner]) light(world, w.owner, w.tx + 0.5, w.ty + 0.5, FOG.WELL_SIGHT);
  }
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
