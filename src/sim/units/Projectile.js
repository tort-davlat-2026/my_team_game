// Projectile.js — uchayotgan o'qlar va artilleriya snaryadlari (egasi: Sardor).
// O'q shakli (kontrakt §4.4): {id, owner, sourceId, sourceType, x, y, prevX, prevY, targetId|null, tx, ty, speed, damage, splash}
import { TILE_SIZE, TICKS_PER_SECOND } from '../core/constants.js';
import { distanceTo } from '../core/geometry.js';
import { applyDamage, hitPoint } from './Combat.js';

/** O'q tekkanda: splash bo'lsa — radiusdagi barcha dushmanlarga (ko'rinmaslarga ham), aks holda — faqat nishonga. */
function impact(world, p) {
  if (p.splash > 0) {
    const r = p.splash * TILE_SIZE;
    for (const e of world.entities.values()) {
      if (e.hp <= 0 || (!p.forced && e.owner === p.owner)) continue;
      if (distanceTo(p.x, p.y, e) <= r) applyDamage(world, e, p.damage, p.sourceId, p.owner, p.sourceType, p.forced);
    }
    return;
  }
  if (p.forced) return hitPoint(world, p.x, p.y, p.damage, p.sourceId, p.owner, p.sourceType);
  const t = p.targetId !== null ? world.getEntity(p.targetId) : null;
  if (t && t.hp > 0) applyDamage(world, t, p.damage, p.sourceId, p.owner, p.sourceType);
  // Nishon o'q yetguncha o'lgan bo'lsa — o'q bekorga ketadi
}

/**
 * Har tik: world.projectiles dagi o'qlarni siljitadi, yetganda zarar beradi (splash bilan) va ro'yxatdan o'chiradi.
 * Nishonli o'q (targetId) nishonni kuzatib boradi; nishon o'lsa, oxirgi ma'lum nuqtaga uchib, yo'qoladi.
 * prevX/prevY ni shu yerda yozadi (kontrakt §4.4).
 */
export function updateProjectiles(world) {
  const alive = [];
  for (const p of world.projectiles) {
    p.prevX = p.x;
    p.prevY = p.y;
    const t = p.targetId !== null ? world.getEntity(p.targetId) : null;
    if (t && t.hp > 0) {
      p.tx = t.x;
      p.ty = t.y;
    }
    const step = (p.speed * TILE_SIZE) / TICKS_PER_SECOND;
    const dx = p.tx - p.x;
    const dy = p.ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d <= step) {
      p.x = p.tx;
      p.y = p.ty;
      impact(world, p);
      continue; // ro'yxatdan chiqadi
    }
    p.x += (dx / d) * step;
    p.y += (dy / d) * step;
    alive.push(p);
  }
  world.projectiles.length = 0;
  for (const p of alive) world.projectiles.push(p);
}
