// Vision.js — tuman (fog of war): har davlat nimani ko'radi (egasi: Savron; qoida — o'qituvchining xarita rejasi).
// Har davlat uchun plitkalar massivi: FOG.HIDDEN (hali ko'rilmagan), FOG.EXPLORED (ilgari ko'rilgan),
// FOG.VISIBLE (hozir o'z birlik/binolari ko'rib turibdi). Qoida hamma davlat uchun bir xil.
// FOG.ENABLED = false bo'lsa (xarita.js: fogOfWar: false) — hamma hamma narsani ko'radi.
import { FOG, TILE_SIZE } from './constants.js';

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
  }
  updateVision(world);
}

/** Entity'ning ko'rish radiusi, plitkada. */
export function sightOf(entity) {
  if (entity.kind === 'building') return FOG.BUILDING_SIGHT[entity.type] ?? FOG.UNIT_SIGHT_MIN;
  return Math.max(FOG.UNIT_SIGHT_MIN, Math.ceil((entity.range ?? 0) + FOG.UNIT_SIGHT_BONUS));
}

/**
 * Har tik oxirida: "hozir ko'rinadi" → "ilgari ko'rilgan", keyin har birlik va bino atrofini "ko'rinadi" qiladi.
 */
export function updateVision(world) {
  if (!world.vision) return;
  const { width, height } = world.grid;
  for (const [id, lit] of Object.entries(world.visionLit)) {
    const map = world.vision[id];
    for (const i of lit) map[i] = FOG.EXPLORED;
    lit.length = 0;
  }
  for (const e of world.entities.values()) {
    const map = world.vision[e.owner];
    if (!map || e.hp <= 0) continue;
    const lit = world.visionLit[e.owner];
    const r = sightOf(e);
    // Ko'rish markazi: birlik — o'zi, bino — markazi (bino chetidan ham ko'rsin deb radiusga yarim o'lcham qo'shiladi)
    const cx = e.x / TILE_SIZE;
    const cy = e.y / TILE_SIZE;
    const extra = e.kind === 'building' ? Math.max(e.w ?? 1, e.h ?? 1) / 2 : 0;
    const rr = r + extra;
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
