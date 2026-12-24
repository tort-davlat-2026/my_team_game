// Combat.js — jang: nishon tanlash, zarar, minoralar otishi (egasi: Sardor).
// Shartnoma: CONTRACTS.md §8.1 (updateCombat, zarar ko'paytuvchilari, zirh, masofa, ko'rinmas birliklar), §4.4 (o'q).
import { EVENTS } from '../core/Events.js';
import { wrapAngle } from './JetFlight.js';
import {
  UPGRADES, TILE_SIZE, UNIT_STATS, UNIT_TUNING, ARMOR_TABLE, DAMAGE_TYPES, ARMOR_MAX, BUILDING_STATS, VETERANCY, CHASE_MAX_SECONDS, CHASE_MAX_TILES, JET, TICKS_PER_SECOND, ANTI_AIR, CAMOUFLAGE_BREAK, GARRISON, hasTag,
  RETALIATE_TILES, RETALIATE_SECONDS, AI,
} from '../core/constants.js';
import { secondsToTicks } from '../core/World.js';
import { distanceTo, isHidden } from '../core/geometry.js';
import { isVisibleTo } from '../core/Vision.js';
import { getUnitStats } from './unitTypes.js';
import { hasPower } from '../economy/Building.js';
import { SpatialHash } from './SpatialHash.js';
import { regenerate } from './Veterancy.js';

/** Zarbalar oralig'i (tik). */
const ATTACK_INTERVAL_TICKS = secondsToTicks(UNIT_TUNING.ATTACK_INTERVAL_SECONDS);

/**
 * Bino markazidan uning eng uzoq burchagigacha bo'lgan eng katta masofa (px).
 * Binolar xeshda markazi bo'yicha turadi, masofa esa chetigacha o'lchanadi (distanceTo):
 * shuning uchun bino qidirganda radiusga shu qo'shiladi, aks holda katta bino chetini "ko'rmay" qolamiz.
 */
const BUILDING_REACH_PX = Math.max(
  ...Object.values(BUILDING_STATS).map((s) => Math.hypot(s.w, s.h) * TILE_SIZE / 2),
);

// ---------------------------------------------------------------------------
// Zarar
// ---------------------------------------------------------------------------

function armorType(target) {
  if (target.kind === 'ruin') return GARRISON.DAMAGE_TYPE; // garnizon xarobasi (qonun 02, 8-band)
  if (target.kind === 'building') {
    if (target.type === 'hq') return 'hqStructure';
    return target.type === 'tower' ? 'defense' : 'structure';
  }
  if (target.archetype === 'infantry') return 'infantry';
  return hasTag(target, 'heavy') ? 'tank' : 'lightVehicle'; // teglar (R-1): kema, og'ir tank, tank, maxsus birlik
}

export function damageMultiplier(world, sourceOwner, sourceType, target) {
  const row = ARMOR_TABLE[armorType(target)];
  if (sourceType === 'special') {
    const type = world.countries[sourceOwner]?.config?.special?.damageType;
    if (type) return Object.hasOwn(row, type) ? row[type] : 1;
    // Eski davlat sozlamalari damageType tanlaguncha o'z balansini saqlaydi.
    const s = getUnitStats(world, sourceOwner, 'special');
    if (target.kind === 'building') return s.vsBuilding;
    return target.archetype === 'infantry' ? s.vsInfantry : s.vsVehicle;
  }
  return row[DAMAGE_TYPES[sourceType]] ?? 1;
}

/** Zirh ulushi (faqat binolarda: armor + fortify bonusi, ko'pi bilan ARMOR_MAX). */
function armorOf(target) {
  if (target.kind === 'ruin') return GARRISON.ARMOR;
  if (target.kind !== 'building') return 0;
  return Math.min(ARMOR_MAX, (target.armor ?? 0) + (target.effects?.armor?.bonus ?? 0));
}

/**
 * Nishonga zarar berish: ko'paytuvchi × (1 − zirh). lastAttacker* yoziladi (ochko uchun).
 * Entity O'CHIRILMAYDI — hp ≤ 0 bo'lganini Yadro (removeDead) tozalaydi.
 * @returns {number} berilgan zarar
 */
export function applyDamage(world, target, baseDamage, sourceId, sourceOwner, sourceType, forced = false) {
  if (target?.garrisonId > 0) return 0;
  if (target.hp <= 0 || (!forced && target.owner === sourceOwner)) return 0;
  const strong = (sourceType === 'infantry' || sourceType === 'tower') && world.countries[sourceOwner]?.upgrades?.has('ammunition');
  const armored = sourceType !== 'crush' && target.kind === 'unit' && target.archetype === 'vehicle' &&
    world.countries[target.owner]?.upgrades?.has('composite');
  const factor = (strong ? UPGRADES.ammunition.damage : 1) * (armored ? UPGRADES.composite.damageTaken : 1);
  const dmg = factor * Math.max(0, baseDamage) * damageMultiplier(world, sourceOwner, sourceType, target) * (1 - armorOf(target));
  if (dmg <= 0) return 0;
  target.hp -= dmg;
  if (target.kind === 'building' && target.type !== 'wall' && target.owner !== sourceOwner && target.lastDamageTick !== world.tick) {
    world.emit(EVENTS.BASE_HIT, { owner: target.owner, buildingId: target.id, x: target.x, y: target.y });
  }
  target.lastDamageTick = world.tick;
  target.lastAttackerId = sourceId;
  target.lastAttackerOwner = sourceOwner;
  // Zarar olgan birlik ham recloakSeconds davomida qayta yashirina olmaydi (02, 10-band; bor kamuflyaj saqlanadi)
  if (target.kind === 'unit') target.exposedUntilTick = world.tick + secondsToTicks(CAMOUFLAGE_BREAK.recloakSeconds);
  return dmg;
}

// ---------------------------------------------------------------------------
// Qurol (kim qanday otadi)
// ---------------------------------------------------------------------------

/** Otuvchining qurol ko'rsatkichlari (masofalar piksellarda). */
function weaponOf(world, shooter) {
  if (shooter.kind === 'building') {
    const s = BUILDING_STATS[shooter.type];
    return {
      sourceType: shooter.type, damage: s.damage, rangePx: s.range * TILE_SIZE,
      minRangePx: 0, splash: 0, projectiles: 1,
    };
  }
  const s = getUnitStats(world, shooter.owner, shooter.type);
  const garrisonBonus = shooter.garrisonId != null ? GARRISON.RANGE_BONUS_TILES * TILE_SIZE : 0; // ichidan uzoqroq otadi
  return {
    sourceType: shooter.type,
    damage: shooter.damage, // entity maydoni (kontrakt §4.2) — getUnitStats dan
    rangePx: shooter.range * TILE_SIZE + garrisonBonus,
    minRangePx: (s.minRange ?? 0) * TILE_SIZE,
    splash: s.splash ?? 0,
    projectiles: s.projectiles ?? 1,
  };
}

export function hitPoint(world, x, y, damage, sourceId, owner, type) {
  let hit = null;
  let best = Infinity;
  for (const e of [...world.entities.values(), ...world.ruins]) {
    if (e.hp <= 0 || e.id === sourceId || e.garrisonId != null) continue;
    if (e.kind === 'ruin' && !e.owner) continue; // bo'sh xaroba zarar olmaydi
    const radius = e.kind === 'building' || e.kind === 'ruin' ? 0 : UNIT_TUNING.RADIUS_PX[e.archetype];
    const d = distanceTo(x, y, e);
    if (d <= radius && d < best) {
      hit = e;
      best = d;
    }
  }
  if (hit) applyDamage(world, hit, damage, sourceId, owner, type, true);
}

/**
 * Otish. Piyoda — darhol tegadi (o'q uchmaydi). Qolganlari — world.projectiles ga o'q:
 * splash'li (artilleriya, raketa) — yerga, nishon turgan nuqtaga (harakatdagi nishon chetlab qolishi mumkin);
 * splash'siz (tank, minora) — nishonni kuzatib boradi.
 * Bir zarbada bir nechta snaryad bo'lsa (Rossiya: 3), zarar ular orasida teng bo'linadi va
 * snaryadlar nishon atrofida splash radiusidagi aylanaga teng tarqaladi (har biri markazni ham qamraydi).
 */
function fire(world, shooter, target, w, forced = false) {
  const bonus = target.airborne && ANTI_AIR[w.sourceType] ? ANTI_AIR[w.sourceType] // havoga otadigan qurol (#73)
    : UNIT_STATS[shooter.type]?.submarine && target.naval ? 1.6
    : shooter.type === 'b21' && target.kind === 'building' ? 1.5 : 1;
  const strike = shooter.jet ? JET.STRIKE_MULT : 1; // reaktiv: o'q-dori kam, raketa kuchli (qonun 02, 15-band)
  const damage = w.damage * UNIT_TUNING.ATTACK_INTERVAL_SECONDS * bonus * strike; // damage — soniyasiga
  shooter.lastShotTick = world.tick; // UnitRenderer uchun (otishda chaqnash)
  if (CAMOUFLAGE_BREAK.onFire && shooter.effects?.hidden) delete shooter.effects.hidden; // otish kamuflyajni buzadi (qonun 02, 10-band)
  shooter.exposedUntilTick = world.tick + secondsToTicks(CAMOUFLAGE_BREAK.recloakSeconds); // qayta yashirinish kechikadi
  if (w.sourceType === 'infantry') {
    if (forced) hitPoint(world, target.x, target.y, damage, shooter.id, shooter.owner, w.sourceType);
    else applyDamage(world, target, damage, shooter.id, shooter.owner, w.sourceType);
    return;
  }
  const n = Math.max(1, w.projectiles);
  const speed = w.splash > 0 ? UNIT_TUNING.ARTILLERY_PROJECTILE_SPEED : UNIT_TUNING.PROJECTILE_SPEED;
  for (let i = 0; i < n; i++) {
    let tx = target.x;
    let ty = target.y;
    if (n > 1 && w.splash > 0) {
      const ang = (2 * Math.PI * i) / n;
      tx += Math.cos(ang) * w.splash * TILE_SIZE;
      ty += Math.sin(ang) * w.splash * TILE_SIZE;
    }
    world.projectiles.push({
      id: world.nextId++,
      owner: shooter.owner,
      sourceId: shooter.id,
      sourceType: w.sourceType,
      x: shooter.x,
      y: shooter.y,
      prevX: shooter.x,
      prevY: shooter.y,
      ...(forced ? { forced: true } : {}),
      targetId: forced || w.splash > 0 ? null : target.id,
      tx,
      ty,
      speed,
      damage: damage / n,
      splash: w.splash,
    });
  }
}

// ---------------------------------------------------------------------------
// Nishon tanlash
// ---------------------------------------------------------------------------

/** Nishon yaroqlimi: bor, tirik, dushman, ko'rinadigan; garnizondagi piyoda nishon bo'lmaydi (xarobasi otiladi). */
function validTarget(world, owner, t) {
  return Boolean(t) && t.hp > 0 && t.owner !== owner && !isHidden(t, world.tick) && t.garrisonId == null;
}

/**
 * Eng yaqin dushman: avval birliklar, ular bo'lmasa binolar (TZ). `maxPx` ichida va `minPx` dan uzoq.
 * Teng masofada — id kichigi (determinizm).
 */
function acquire(world, shooter, hash, buildingHash, maxPx, minPx) {
  let best = null;
  let bestD = Infinity;
  for (const e of hash.query(shooter.x, shooter.y, maxPx)) {
    if (e.id === shooter.ignoredTarget || !validTarget(world, shooter.owner, e)) continue;
    const d = distanceTo(shooter.x, shooter.y, e);
    if (d > maxPx || d < minPx) continue;
    if (d < bestD || (d === bestD && e.id < best.id)) {
      best = e;
      bestD = d;
    }
  }
  if (best) return best;
  // Binolar: faqat yaqindagi kataklar (hamma binoni har tik ko'rib chiqmaymiz — devorlar ko'p)
  for (const b of buildingHash.query(shooter.x, shooter.y, maxPx + BUILDING_REACH_PX)) {
    if (b.id === shooter.ignoredTarget || !validTarget(world, shooter.owner, b)) continue;
    const d = distanceTo(shooter.x, shooter.y, b);
    if (d > maxPx || d < minPx) continue;
    if (d < bestD || (d === bestD && b.id < best.id)) {
      best = b;
      bestD = d;
    }
  }
  return best;
}

/**
 * Ov nishoni: butun xaritadagi eng yaqin ko'rinadigan dushman (birlik, bino yoki garnizonli xaroba); teng masofada kichik id.
 * Ko'rinmaydigan (tumandagi) dushman olinmaydi — ATTACK buyrug'i kabi.
 */
function huntTarget(world, u) {
  let best = null;
  let bestD = Infinity;
  const consider = (e) => {
    if (!validTarget(world, u.owner, e) || !isVisibleTo(world, u.owner, e)) return;
    const d = distanceTo(u.x, u.y, e);
    if (d < bestD || (d === bestD && e.id < best.id)) {
      best = e;
      bestD = d;
    }
  };
  for (const e of world.entities.values()) consider(e);
  for (const r of world.ruins) if (r.owner) consider(r);
  return best;
}

/**
 * Javob hujumi nishoni: RETALIATE_TILES ichida oxirgi RETALIATE_SECONDS da zarar olgan o'z birligi yoki binosi bo'lsa,
 * uning hujumchisi (tirik, ko'rinadigan, dushman). Eng yaqin jabrlanuvchiniki olinadi; teng bo'lsa kichik id (determinizm).
 */
function retaliationTarget(world, u, hash, buildingHash) {
  const radiusPx = RETALIATE_TILES * TILE_SIZE;
  const since = world.tick - secondsToTicks(RETALIATE_SECONDS);
  let best = null;
  let bestD = Infinity;
  const consider = (victim) => {
    if (victim.owner !== u.owner || victim.hp <= 0 || victim.lastDamageTick == null || victim.lastDamageTick < since) return;
    if (victim.lastAttackerOwner === u.owner) return; // o'z zarari (ezish, kuch) — javob yo'q
    const d = distanceTo(u.x, u.y, victim);
    if (d > radiusPx || d > bestD || (d === bestD && victim.id >= best.id)) return;
    const attacker = world.getEntity(victim.lastAttackerId);
    if (!validTarget(world, u.owner, attacker)) return;
    best = victim;
    bestD = d;
  };
  for (const e of hash.query(u.x, u.y, radiusPx)) consider(e);
  for (const b of buildingHash.query(u.x, u.y, radiusPx + BUILDING_REACH_PX)) consider(b);
  return best ? world.getEntity(best.lastAttackerId) : null;
}

/**
 * Bitta birlikning jang qarori.
 * - 'move': jang qilmaydi (targetId = null).
 * - 'attack': buyruqdagi nishon; masofasiz cheklovsiz quvadi. Nishon o'lsa/ko'rinmas bo'lsa — buyruq tugaydi.
 * - null (turgan) va 'attackMove': eng yaqin dushmanni (range + AUTO_ACQUIRE_BONUS) ichida sezadi va quvadi;
 *   shu masofadan uzoqlashsa — tashlab, o'z ishiga qaytadi.
 * Natija: unit.targetId, unit.inRange (harakat tizimi keyingi tikda shunga qarab quvadi yoki turadi).
 */
function updateUnit(world, u, hash, buildingHash) {
  // O'nlik tiklarda hisoblaymiz. Uzluksiz otishda ortgan ulush keyingi o'qqa o'tadi.
  const rate = VETERANCY.levels[u.veterancy ?? 0].rate;
  const remaining = u.cooldown > 0 ? Math.round(u.cooldown * 10) - rate * 10 : 0;
  u.cooldown = Math.max(0, remaining / 10);
  // Qurolsiz (ishchi) birlik otmaydi (qonun 01, 2-, 8-band)
  if (!(u.damage > 0)) {
    u.targetId = null;
    u.inRange = false;
    return;
  }
  const order = u.order;
  if (order?.type === 'capture' || order?.type === 'enter' || order?.type === 'move' || (order?.type === 'guard' && !order.posted && order.escortId == null)) {
    u.targetId = null;
    u.inRange = false;
    return;
  }
  const w = weaponOf(world, u);
  // Garnizondagi piyoda joyidan qimirlamaydi: faqat o'q yetadigan dushmanni oladi
  // AI birligi (qiyinlik bo'yicha) kengroq sezadi — AI.ACQUIRE_FACTOR (manba-kod A-7); odam va zona AI'si (difficulty yo'q) ×1
  const acquireFactor = AI.ACQUIRE_FACTOR[world.countries[u.owner]?.controller?.difficulty] ?? 1;
  const leashPx = u.garrisonId != null ? w.rangePx : (w.rangePx + UNIT_TUNING.AUTO_ACQUIRE_BONUS * TILE_SIZE) * acquireFactor;
  let t = null;

  if (order?.type === 'forceFire') {
    u.targetId = null;
    order.hold = distanceTo(u.x, u.y, order) <= w.rangePx;
    t = order;
  } else if (order?.type === 'hunt') {
    // Ov (manba-kod A-5): joriy nishon tirik bo'lsa — davom, aks holda xaritadagi eng yaqin ko'rinadigan dushman; masofa cheklovi yo'q
    t = u.targetId != null ? world.getEntity(u.targetId) : null;
    if (!validTarget(world, u.owner, t)) t = huntTarget(world, u);
  } else if (order?.type === 'attack') {
    t = world.getEntity(order.targetId);
    // Javob hujumi o'z boshlang'ich joyidan CHASE_MAX_TILES dan uzoq quvmaydi (02, 4-band: "artilleriya ortidan ketmasin")
    if (order.retaliate && Math.hypot(u.x - order.origin.x, u.y - order.origin.y) > CHASE_MAX_TILES * TILE_SIZE) t = null;
    if (!validTarget(world, u.owner, t)) {
      // Nishon o'ldi, yo'qoldi yoki ko'rinmas bo'ldi — buyruq tugadi (kontrakt §8.1: targetId → null)
      u.order = null;
      u.targetId = null;
      u.inRange = false;
      return;
    }
  } else {
    t = u.targetId !== null && u.targetId !== undefined ? world.getEntity(u.targetId) : null;
    if (t && (!validTarget(world, u.owner, t) || distanceTo(u.x, u.y, t) > leashPx)) t = null;
    // Chegarada tashlangan dushman yana o'q yetadigan joyga kirsa yoki uzoqlashsa, cheklov tugaydi.
    if (u.ignoredTarget != null) {
      const prev = world.getEntity(u.ignoredTarget);
      const d = prev ? distanceTo(u.x, u.y, prev) : Infinity;
      if (!validTarget(world, u.owner, prev) || d <= w.rangePx || d > leashPx) u.ignoredTarget = null;
    }
    if (!t) t = acquire(world, u, hash, buildingHash, leashPx, w.minRangePx);
    // Javob hujumi (manba-kod A-6): bekor turgan birlik yaqinda zarar olgan o'zinikini ko'rsa, hujumchiga buyruqsiz qarshi chiqadi
    if (!t && !order && u.garrisonId == null) {
      const attacker = retaliationTarget(world, u, hash, buildingHash);
      if (attacker) {
        u.order = { type: 'attack', targetId: attacker.id, retaliate: true, origin: { x: u.x, y: u.y } };
        u.path = null;
        u.plannedOrder = null;
        t = attacker;
      }
    }
    if (t && distanceTo(u.x, u.y, t) > w.rangePx) {
      u.autoChase ??= { start: world.tick, remaining: CHASE_MAX_TILES * TILE_SIZE };
      if (world.tick - u.autoChase.start >= secondsToTicks(CHASE_MAX_SECONDS) || u.autoChase.remaining < 1e-6) {
        u.ignoredTarget = t.id;
        t = null;
      }
    }
    if (!t) {
      u.autoChase = null;
      if (order?.type === 'guard' && order.posted && Math.hypot(u.x - order.x, u.y - order.y) > UNIT_TUNING.ARRIVE_DISTANCE_PX) {
        order.posted = false;
        u.plannedOrder = null;
      }
    }
  }

  u.targetId = t ? t.id : null;
  if (!t) {
    u.inRange = false;
    return;
  }
  const d = distanceTo(u.x, u.y, t);
  u.inRange = d <= w.rangePx && d >= w.minRangePx;
  if (!u.inRange) return;
  u.angle = Math.atan2(t.y - u.y, t.x - u.x);
  // Magazin (qonun 02, 3-band): o'qdon bo'shagan — reloadTicks kutadi (nishonni ushlab turadi), keyin to'la o'qdon
  if (u.clip > 0 && u.ammo <= 0) {
    if (world.tick < u.reloadUntilTick) return;
    u.ammo = u.clip;
  }
  if (u.cooldown <= 0) {
    fire(world, u, t, w, order?.type === 'forceFire');
    u.cooldown = ATTACK_INTERVAL_TICKS + remaining / 10;
    if (u.clip > 0) {
      u.ammo -= 1;
      if (u.ammo <= 0) u.reloadUntilTick = world.tick + u.reloadTicks;
    }
  }
}

const JET_SHOT_GAP_TICKS = Math.round(JET.SHOT_GAP_SECONDS * TICKS_PER_SECOND);
const JET_CONE = (JET.FIRE_CONE_DEG * Math.PI) / 180;

/**
 * Reaktiv samolyotning jang qarori (qonun 02, 15-band). Harakatni JetFlight.js boshqaradi; bu yerda:
 * nishon tanlash (yerdagidek, lekin kengroq sezish), otish — faqat nishon burun oldidagi FIRE_CONE ichida,
 * o'q-dori va bir o'tishdagi raketalar soni bilan. Aerodromga qaytayotgan/qo'ngan samolyot otmaydi.
 */
function updateJetCombat(world, u, hash, buildingHash) {
  if (u.cooldown > 0) u.cooldown -= 1;
  const f = u.flight;
  const order = u.order;
  if (f.mode === 'rtb' || f.mode === 'rearm' || u.ammo <= 0 || order?.type === 'move' || order?.type === 'capture') {
    u.targetId = null;
    u.inRange = false;
    return;
  }
  const w = weaponOf(world, u);
  let t = null;
  if (order?.type === 'forceFire') {
    t = order;
  } else if (order?.type === 'hunt') {
    // Ov (manba-kod A-5): joriy nishon tirik bo'lsa — davom, aks holda xaritadagi eng yaqin ko'rinadigan dushman; masofa cheklovi yo'q
    t = u.targetId != null ? world.getEntity(u.targetId) : null;
    if (!validTarget(world, u.owner, t)) t = huntTarget(world, u);
  } else if (order?.type === 'attack') {
    t = world.getEntity(order.targetId);
    // Javob hujumi o'z boshlang'ich joyidan CHASE_MAX_TILES dan uzoq quvmaydi (02, 4-band: "artilleriya ortidan ketmasin")
    if (order.retaliate && Math.hypot(u.x - order.origin.x, u.y - order.origin.y) > CHASE_MAX_TILES * TILE_SIZE) t = null;
    if (!validTarget(world, u.owner, t)) {
      u.order = null;
      u.targetId = null;
      u.inRange = false;
      return;
    }
  } else {
    const sightPx = w.rangePx + JET.SIGHT_BONUS_TILES * TILE_SIZE;
    t = u.targetId !== null && u.targetId !== undefined ? world.getEntity(u.targetId) : null;
    // Nishon o'lsa, yashirinsa yoki juda uzoqlashsa (2 × sezish) — boshqasini izlaydi
    if (t && (!validTarget(world, u.owner, t) || distanceTo(u.x, u.y, t) > 2 * sightPx)) t = null;
    if (!t) t = acquire(world, u, hash, buildingHash, sightPx, 0);
  }
  u.targetId = t && t.id !== undefined ? t.id : null;
  if (!t) {
    u.inRange = false;
    return;
  }
  const d = distanceTo(u.x, u.y, t);
  const off = Math.abs(wrapAngle(Math.atan2(t.y - u.y, t.x - u.x) - u.angle));
  u.inRange = d <= w.rangePx;
  if (u.inRange && off <= JET_CONE && u.cooldown <= 0 && f.passShots < JET.SHOTS_PER_PASS && f.mode === 'cruise') {
    fire(world, u, t, w, order?.type === 'forceFire');
    u.ammo -= 1;
    f.passShots += 1;
    u.cooldown = JET_SHOT_GAP_TICKS;
  }
}

/** Minora: qurilgan bo'lsa, masofadagi eng yaqin dushmanga otadi (masofa minora markazidan — distanceTo). */
function updateTower(world, tower, hash, buildingHash) {
  if (tower.cooldown > 0) tower.cooldown -= 1;
  // Energiya yetmasa minora o'chadi (qonun 01, 13-band); sotilayotgan bino ishlamaydi (15-band)
  if (!tower.completed || tower.selling || !hasPower(world.countries[tower.owner])) {
    tower.targetId = null;
    return;
  }
  const w = weaponOf(world, tower);
  let t = tower.targetId ? world.getEntity(tower.targetId) : null;
  if (t && (!validTarget(world, tower.owner, t) || distanceTo(tower.x, tower.y, t) > w.rangePx)) t = null;
  if (!t) t = acquire(world, tower, hash, buildingHash, w.rangePx, 0);
  tower.targetId = t ? t.id : null;
  if (t && tower.cooldown <= 0) {
    fire(world, tower, t, w);
    tower.cooldown = ATTACK_INTERVAL_TICKS;
  }
}

/**
 * Har tik: birliklar va minoralar nishonga zarar beradi yoki o'q chiqaradi (world.projectiles).
 * Zarar berganda nishonning lastAttackerId/lastAttackerOwner maydonlarini yozadi (ochko uchun).
 * hp ≤ 0 bo'lgan entity'ni O'CHIRMAYDI — buni Yadro (removeDead) qiladi.
 */
export function updateCombat(world) {
  const units = [];
  const buildings = [];
  for (const e of world.entities.values()) {
    if (e.hp <= 0) continue;
    if (e.kind === 'unit') {
      if (e.garrisonId > 0) continue;
      regenerate(e, world.tick);
      units.push(e);
    }
    else buildings.push(e);
  }
  // Garnizonli xarobalar — dushman uchun bino kabi nishon (qonun 02, 8-band)
  for (const r of world.ruins) if (r.owner && r.hp > 0) buildings.push(r);
  if (!world.units.combatHash) world.units.combatHash = new SpatialHash();
  if (!world.units.buildingHash) world.units.buildingHash = new SpatialHash();
  const hash = world.units.combatHash;
  const buildingHash = world.units.buildingHash;
  hash.rebuild(units);
  // Binolar kam o'zgaradi: xeshni faqat binolar ro'yxati o'zgarganda qayta quramiz.
  // Imzo = soni + id'lar yig'indisi (id'lar takrorlanmaydi va o'sib boradi: bittasi yo'qolib,
  // boshqasi qo'shilsa ham yig'indi o'zgaradi). Binolar joyidan siljimaydi.
  let idSum = 0;
  for (const b of buildings) idSum += b.id;
  const signature = `${buildings.length}:${idSum}`;
  if (world.units.buildingHashSignature !== signature) {
    buildingHash.rebuild(buildings);
    world.units.buildingHashSignature = signature;
  }
  for (const u of units) {
    if (u.jet) updateJetCombat(world, u, hash, buildingHash);
    else updateUnit(world, u, hash, buildingHash);
  }
  for (const b of buildings) {
    if (b.type === 'tower') updateTower(world, b, hash, buildingHash);
  }
}
