// Combat.js — jang: nishon tanlash, zarar, minoralar otishi (egasi: Sardor).
// Shartnoma: CONTRACTS.md §8.1 (updateCombat, zarar ko'paytuvchilari, zirh, masofa, ko'rinmas birliklar), §4.4 (o'q).
import {
  TILE_SIZE, UNIT_TUNING, DAMAGE_MULTIPLIERS, ARMOR_MAX, BUILDING_STATS,
} from '../core/constants.js';
import { secondsToTicks } from '../core/World.js';
import { distanceTo, isHidden } from '../core/geometry.js';
import { getUnitStats } from './unitTypes.js';
import { hasPower } from '../economy/Building.js';
import { SpatialHash } from './SpatialHash.js';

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

/**
 * Zarar ko'paytuvchisi: kim (sourceType, egasi) kimga (nishon turi) uradi. Kontrakt §8.1.
 * Maxsus birlikda — config.special dagi vsInfantry / vsVehicle / vsBuilding.
 */
export function damageMultiplier(world, sourceOwner, sourceType, target) {
  const isBuilding = target.kind === 'building';
  const isInfantry = !isBuilding && target.archetype === 'infantry';
  if (sourceType === 'special') {
    const s = getUnitStats(world, sourceOwner, 'special');
    if (isBuilding) return s.vsBuilding;
    return isInfantry ? s.vsInfantry : s.vsVehicle;
  }
  if (sourceType === 'tank' && isInfantry) return DAMAGE_MULTIPLIERS.TANK_VS_INFANTRY;
  if (sourceType === 'infantry' && !isBuilding && !isInfantry) return DAMAGE_MULTIPLIERS.INFANTRY_VS_VEHICLE;
  if (sourceType === 'artillery' && isBuilding) return DAMAGE_MULTIPLIERS.ARTILLERY_VS_BUILDING;
  return 1;
}

/** Zirh ulushi (faqat binolarda: armor + fortify bonusi, ko'pi bilan ARMOR_MAX). */
function armorOf(target) {
  if (target.kind !== 'building') return 0;
  return Math.min(ARMOR_MAX, (target.armor ?? 0) + (target.effects?.armor?.bonus ?? 0));
}

/**
 * Nishonga zarar berish: ko'paytuvchi × (1 − zirh). lastAttacker* yoziladi (ochko uchun).
 * Entity O'CHIRILMAYDI — hp ≤ 0 bo'lganini Yadro (removeDead) tozalaydi.
 * @returns {number} berilgan zarar
 */
export function applyDamage(world, target, baseDamage, sourceId, sourceOwner, sourceType) {
  if (target.hp <= 0 || target.owner === sourceOwner) return 0; // o'zlariga zarar yo'q
  const dmg = baseDamage * damageMultiplier(world, sourceOwner, sourceType, target) * (1 - armorOf(target));
  target.hp -= dmg;
  target.lastAttackerId = sourceId;
  target.lastAttackerOwner = sourceOwner;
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
  return {
    sourceType: shooter.type,
    damage: shooter.damage, // entity maydoni (kontrakt §4.2) — getUnitStats dan
    rangePx: shooter.range * TILE_SIZE,
    minRangePx: (s.minRange ?? 0) * TILE_SIZE,
    splash: s.splash ?? 0,
    projectiles: s.projectiles ?? 1,
  };
}

/**
 * Otish. Piyoda — darhol tegadi (o'q uchmaydi). Qolganlari — world.projectiles ga o'q:
 * splash'li (artilleriya, raketa) — yerga, nishon turgan nuqtaga (harakatdagi nishon chetlab qolishi mumkin);
 * splash'siz (tank, minora) — nishonni kuzatib boradi.
 * Bir zarbada bir nechta snaryad bo'lsa (Rossiya: 3), zarar ular orasida teng bo'linadi va
 * snaryadlar nishon atrofida splash radiusidagi aylanaga teng tarqaladi (har biri markazni ham qamraydi).
 */
function fire(world, shooter, target, w) {
  const damage = w.damage * UNIT_TUNING.ATTACK_INTERVAL_SECONDS; // damage — soniyasiga
  shooter.lastShotTick = world.tick; // UnitRenderer uchun (otishda chaqnash)
  if (w.sourceType === 'infantry') {
    applyDamage(world, target, damage, shooter.id, shooter.owner, w.sourceType);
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
      targetId: w.splash > 0 ? null : target.id,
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

/** Nishon yaroqlimi: bor, tirik, dushman, ko'rinadigan. */
function validTarget(world, owner, t) {
  return Boolean(t) && t.hp > 0 && t.owner !== owner && !isHidden(t, world.tick);
}

/**
 * Eng yaqin dushman: avval birliklar, ular bo'lmasa binolar (TZ). `maxPx` ichida va `minPx` dan uzoq.
 * Teng masofada — id kichigi (determinizm).
 */
function acquire(world, shooter, hash, buildingHash, maxPx, minPx) {
  let best = null;
  let bestD = Infinity;
  for (const e of hash.query(shooter.x, shooter.y, maxPx)) {
    if (!validTarget(world, shooter.owner, e)) continue;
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
    if (!validTarget(world, shooter.owner, b)) continue;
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
 * Bitta birlikning jang qarori.
 * - 'move': jang qilmaydi (targetId = null).
 * - 'attack': buyruqdagi nishon; masofasiz cheklovsiz quvadi. Nishon o'lsa/ko'rinmas bo'lsa — buyruq tugaydi.
 * - null (turgan) va 'attackMove': eng yaqin dushmanni (range + AUTO_ACQUIRE_BONUS) ichida sezadi va quvadi;
 *   shu masofadan uzoqlashsa — tashlab, o'z ishiga qaytadi.
 * Natija: unit.targetId, unit.inRange (harakat tizimi keyingi tikda shunga qarab quvadi yoki turadi).
 */
function updateUnit(world, u, hash, buildingHash) {
  if (u.cooldown > 0) u.cooldown -= 1;
  // Qurolsiz (ishchi) birlik otmaydi (qonun 01, 2-, 8-band)
  if (!(u.damage > 0)) {
    u.targetId = null;
    u.inRange = false;
    return;
  }
  const order = u.order;
  if (order?.type === 'move') {
    u.targetId = null;
    u.inRange = false;
    return;
  }
  const w = weaponOf(world, u);
  const leashPx = w.rangePx + UNIT_TUNING.AUTO_ACQUIRE_BONUS * TILE_SIZE;
  let t = null;

  if (order?.type === 'attack') {
    t = world.getEntity(order.targetId);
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
    if (!t) t = acquire(world, u, hash, buildingHash, leashPx, w.minRangePx);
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
  if (u.cooldown <= 0) {
    fire(world, u, t, w);
    u.cooldown = ATTACK_INTERVAL_TICKS;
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
    if (e.kind === 'unit') units.push(e);
    else buildings.push(e);
  }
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
  for (const u of units) updateUnit(world, u, hash, buildingHash);
  for (const b of buildings) {
    if (b.type === 'tower') updateTower(world, b, hash, buildingHash);
  }
}
