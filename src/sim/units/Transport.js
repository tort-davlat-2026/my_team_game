import { TACTICS, TILE_SIZE, hasTag } from '../core/constants.js';

function truckOf(world, owner, id) {
  const t = world.entities.get(id);
  return t?.type === 'collector' && t.hp > 0 && t.owner === owner ? t : null;
}

function stop(u) {
  u.order = u.path = u.plannedOrder = u.moveGoal = u.targetId = u.autoChase = u.chaseGoal = null;
  u.noPath = u.inRange = false;
}

export function boardTruck(world, owner, cmd) {
  const truck = truckOf(world, owner, cmd.targetId);
  if (!truck) return { ok: false, reason: 'badTarget' };
  const candidates = Array.isArray(cmd.unitIds) ? [...new Set(cmd.unitIds)].map(id => world.entities.get(id))
    .filter(u => u?.owner === owner && u.hp > 0 && hasTag(u, 'garrison') && u.garrisonId == null) : [];
  if (!candidates.length) return { ok: false, reason: 'noUnits' };
  const reserved = world.unitsOf(owner).filter(u => u.order?.boardId === truck.id && !candidates.includes(u));
  const seats = TACTICS.SEATS - (truck.passengers?.length ?? 0) - reserved.length;
  if (seats <= 0) return { ok: false, reason: 'limitReached' };
  stop(truck);
  truck.task = null; // ortilgan qutilar saqlanadi
  truck.order = { type: 'loading' };
  for (const u of candidates.slice(0, seats)) {
    stop(u);
    u.order = { type: 'move', x: truck.x, y: truck.y, boardId: truck.id };
  }
  return { ok: true };
}

export function releasePassengers(world, truck) {
  const grid = world.grid;
  const tile = grid.worldToTile(truck.x, truck.y);
  const places = [];
  for (let y = tile.ty - 1; y <= tile.ty + 1; y++) {
    for (let x = tile.tx - 1; x <= tile.tx + 1; x++) {
      if ((x !== tile.tx || y !== tile.ty) && grid.passable(x, y)
        && grid.regionOf(x, y) === grid.regionOf(tile.tx, tile.ty)) places.push(grid.tileToWorld(x, y));
    }
  }
  for (const id of truck.passengers ?? []) {
    const u = world.entities.get(id);
    if (u?.garrisonId !== truck.id) continue;
    u.garrisonId = null;
    const pos = places.shift() ?? truck;
    u.x = u.prevX = pos.x;
    u.y = u.prevY = pos.y;
  }
  truck.passengers = [];
}

export function unloadTruck(world, owner, cmd) {
  const truck = truckOf(world, owner, cmd.targetId);
  if (!truck || !truck.passengers?.length) return { ok: false, reason: 'badTarget' };
  stop(truck);
  releasePassengers(world, truck);
  return { ok: true };
}

// Ijobiy garrisonId — transport, manfiy — xaritadagi garnizon.
export function updateTransport(world) {
  const waiting = new Set();
  for (const u of world.entities.values()) {
    if (u.order?.boardId == null || u.hp <= 0) continue;
    const truck = truckOf(world, u.owner, u.order.boardId);
    if (truck?.order?.type !== 'loading' || truck.passengers?.length >= TACTICS.SEATS) {
      stop(u);
      continue;
    }
    if (Math.hypot(u.x - truck.x, u.y - truck.y) > TACTICS.BOARD_TILES * TILE_SIZE) {
      waiting.add(truck.id);
      continue;
    }
    stop(u);
    u.garrisonId = truck.id;
    (truck.passengers ??= []).push(u.id);
  }
  for (const t of world.entities.values()) {
    if (t.type !== 'collector') continue;
    if (t.order?.type === 'loading' && !waiting.has(t.id)) stop(t);
  }
}

export function syncPassengers(world) {
  for (const t of world.entities.values()) {
    if (!t.passengers?.length) continue;
    for (const id of t.passengers) {
      const u = world.entities.get(id);
      if (u) { u.x = t.x; u.y = t.y; }
    }
  }
}
