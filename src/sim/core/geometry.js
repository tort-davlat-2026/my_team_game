// geometry.js — umumiy geometriya qoidalari (egasi: Savron). Jang, AI va qobiliyatlar BIR XIL qoidani ishlatsin.
import { TILE_SIZE } from './constants.js';

/**
 * (x,y) nuqtadan entity'gacha masofa, piksel.
 * Birlikkacha — markazdan markazgacha. Binogacha — bino to'rtburchagining ENG YAQIN nuqtasigacha
 * (ichida bo'lsa 0). Masalan, piyoda (range 4) shtabga uning chetidan 4 plitkada otadi.
 */
export function distanceTo(x, y, target) {
  if (target.kind === 'building' || target.kind === 'ruin') {
    const left = target.tx * TILE_SIZE;
    const top = target.ty * TILE_SIZE;
    const right = left + target.w * TILE_SIZE;
    const bottom = top + target.h * TILE_SIZE;
    const dx = Math.max(left - x, 0, x - right);
    const dy = Math.max(top - y, 0, y - bottom);
    return Math.hypot(dx, dy);
  }
  return Math.hypot(target.x - x, target.y - y);
}

/** Entity hozir ko'rinmasmi (camouflage: effects.hidden.untilTick hali o'tmagan). */
export function isHidden(entity, tick) {
  const h = entity.effects?.hidden;
  return Boolean(h) && h.untilTick > tick;
}
