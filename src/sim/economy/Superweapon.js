// Qonun 03, 7–8. Taymer bino bilan birga yashaydi.
import { SUPERWEAPONS, SUPERWEAPON_KILLS_SUPERWEAPON, TILE_SIZE, TICKS_PER_SECOND } from '../core/constants.js';
import { EVENTS } from '../core/Events.js';
import { REJECT } from '../core/Commands.js';
import { distanceTo } from '../core/geometry.js';
import { applyDamage } from '../units/Combat.js';
import { hasPower, updatePower } from './Building.js';

/** Raqib strategik qurolini bitta zarbada yo'q qilish (#96): jon 0, kim urgani ochko uchun yoziladi. */
function destroyRival(world, target, shot) {
  target.hp = 0;
  target.lastDamageTick = world.tick;
  target.lastAttackerId = shot.buildingId;
  target.lastAttackerOwner = shot.owner;
}

function strike(world, shot, damage, radius = SUPERWEAPONS[shot.weapon].radius, ground = false) {
  for (const target of world.entities.values()) {
    if (target.hp <= 0 || target.owner === shot.owner) continue;
    if (ground && target.airborne) continue; // yonib turgan zona havodagiga tegmaydi
    const d = distanceTo(shot.x, shot.y, target) / TILE_SIZE;
    if (d > radius) continue;
    if (SUPERWEAPON_KILLS_SUPERWEAPON && target.type === 'superweapon' && target.kind === 'building') destroyRival(world, target, shot);
    else applyDamage(world, target, damage(d), shot.buildingId, shot.owner, 'superweapon');
  }
}

export function usePower(world, owner, x, y) {
  const slot = world.superweapons.find(s => s.ownerId === owner);
  const b = world.entities.get(slot?.buildingId);
  if (!b?.completed || b.hp <= 0 || b.selling || b.owner !== owner) return { ok: false, reason: REJECT.BAD_BUILDING };
  updatePower(world);
  if (!hasPower(world.countries[owner])) return { ok: false, reason: REJECT.NO_POWER };
  if (!slot.ready || world.tick < slot.readyTick) return { ok: false, reason: REJECT.ABILITY_COOLDOWN };
  const { weapon, buildingId } = slot;
  const spec = SUPERWEAPONS[weapon];
  slot.ready = false;
  slot.readyTick = world.tick + spec.seconds * TICKS_PER_SECOND;
  const shot = { owner, weapon, buildingId, x, y };
  if (weapon === 'nur') {
    world.beams.push({ ...shot, end: world.tick + spec.duration * TICKS_PER_SECOND });
  } else if (weapon === 'zalp') {
    shot.impacts = [];
    for (let i = 0; i < spec.count; i++) {
      const a = world.rng.next() * Math.PI * 2;
      const r = Math.sqrt(world.rng.next()) * spec.spread * TILE_SIZE;
      const point = { x: x + r * Math.cos(a), y: y + r * Math.sin(a) };
      shot.impacts.push(point);
      strike(world, { ...shot, ...point }, d => spec.splash + (d <= spec.inner ? spec.damage : 0));
    }
  } else {
    strike(world, shot, d => spec.damage - (spec.damage - spec.edge) * d / spec.radius);
    // Yonib turgan zona (#84): bomba tushgan joyda spec.fire.seconds turadi
    if (spec.fire) world.fires.push({ owner, buildingId, x, y, end: world.tick + spec.fire.seconds * TICKS_PER_SECOND });
  }
  world.emit(EVENTS.SUPERWEAPON_FIRED, shot);
  return { ok: true };
}

export function updateSuperweapons(world) {
  const now = world.tick + 1;
  for (const b of world.entities.values()) {
    if (b.type !== 'superweapon' || !b.completed || b.hp <= 0 || b.selling) continue;
    const owner = b.owner;
    const weapon = world.countries[owner].config.superweapon;
    const spec = SUPERWEAPONS[weapon];
    if (!spec) continue;
    const paused = !hasPower(world.countries[owner]);
    const slot = world.superweapons.find(s => s.buildingId === b.id);
    const event = { owner, buildingId: b.id, weapon };
    if (!slot) {
      world.superweapons.push({ ownerId: owner, buildingId: b.id, weapon, paused, ready: false,
        readyTick: now + spec.seconds * TICKS_PER_SECOND });
      world.emit(EVENTS.SUPERWEAPON_BUILT, event);
    } else {
      slot.paused = paused;
      if (paused && !slot.ready) slot.readyTick++;
      if (!paused && !slot.ready && now >= slot.readyTick) {
        slot.ready = true;
        world.emit(EVENTS.SUPERWEAPON_READY, event);
      }
    }
  }
  for (const beam of world.beams) strike(world, beam, () => SUPERWEAPONS.nur.dps / TICKS_PER_SECOND);
  if (world.beams.length) world.beams = world.beams.filter(beam => now < beam.end);
  const fire = SUPERWEAPONS.bomba.fire;
  for (const f of world.fires) {
    strike(world, { ...f, weapon: 'bomba' }, () => fire.dps / TICKS_PER_SECOND, fire.radius, true);
  }
  if (world.fires.length) world.fires = world.fires.filter(f => now < f.end);
}
