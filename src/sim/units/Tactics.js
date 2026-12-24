import { TACTICS, TILE_SIZE, hasTag } from '../core/constants.js';

// Tor joylarda eng yaqin o'tiladigan plitka tanlanadi. Yo'lni odatdagi qidiruv topadi.
export function maneuver(world, units, destination) {
  const cx = units.reduce((sum, u) => sum + u.x, 0) / units.length;
  const cy = units.reduce((sum, u) => sum + u.y, 0) / units.length;
  const heading = destination ? Math.atan2(destination.y - cy, destination.x - cx) : 0;
  const dx = -Math.sin(heading), dy = Math.cos(heading);
  units.sort((a, b) => (a.x - b.x) * dx + (a.y - b.y) * dy || a.id - b.id);
  const speed = Math.min(...units.map(u => u.speed));
  for (const [i, u] of units.entries()) {
    let x, y;
    if (destination) {
      const offset = (i - (units.length - 1) / 2) * TILE_SIZE * TACTICS.LINE_GAP;
      x = destination.x + dx * offset;
      y = destination.y + dy * offset;
    } else {
      const angle = u.x === cx && u.y === cy ? i * 2 * Math.PI / units.length : Math.atan2(u.y - cy, u.x - cx);
      x = u.x + Math.cos(angle) * TACTICS.SCATTER_TILES * TILE_SIZE;
      y = u.y + Math.sin(angle) * TACTICS.SCATTER_TILES * TILE_SIZE;
    }
    const grid = world.grid.layerFor(u);
    const { tx, ty } = grid.worldToTile(x, y);
    const goal = grid.nearestPassable(Math.max(0, Math.min(grid.width - 1, tx)), Math.max(0, Math.min(grid.height - 1, ty)));
    u.order = goal ? { type: 'move', ...grid.tileToWorld(goal.tx, goal.ty), lineSpeed: destination ? speed : null } : null;
  }
}

export function canEscort(u) {
  return u.kind === 'unit' && !hasTag(u, 'worker') && !u.jet && !u.naval && u.garrisonId == null;
}

// Har qadamda yo'lni qayta qidirmaymiz. Qo'riqchi yetib kelgach odatdagi GUARD ishlaydi.
export function followEscort(world, u) {
  const o = u.order;
  const target = world.entities.get(o.escortId);
  if (!target || target.hp <= 0 || target.owner !== u.owner || target.garrisonId != null) {
    u.order = null;
    u.path = u.plannedOrder = u.targetId = null;
    return;
  }
  if (Math.hypot((o.anchorX ?? o.x) - target.x, (o.anchorY ?? o.y) - target.y) < TACTICS.FOLLOW_TILES * TILE_SIZE) return;
  u.order = { type: 'guard', escortId: target.id, x: target.x, y: target.y };
  u.path = u.targetId = u.autoChase = null;
  u.inRange = false;
}
