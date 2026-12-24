// Commands.js — buyruqlarni tekshirish va bajarish (egasi: Savron).
// Simulyatsiyani o'zgartirishning yagona yo'li: sim.issueCommand(countryId, cmd) → shu yerda bajariladi.
// Noto'g'ri buyruq rad etiladi va 'commandRejected' hodisasi chiqadi (sabab bilan).
import { TILE_SIZE, TICKS_PER_SECOND, UPGRADES, MAP_PX, BUILDING_TYPES, UNIT_TYPES, hasTag } from './constants.js';
import { EVENTS } from './Events.js';
import { isHidden } from './geometry.js';
import { isVisibleTo } from './Vision.js';
import {
  placeBuilding, queueUnit, cancelUnit, sellBuilding, repairBuilding, setRally,
} from '../economy/Building.js';
import { usePower } from '../economy/Superweapon.js';
import { buyPower, useGeneralPower } from '../economy/GeneralPowers.js';
import { maneuver, canEscort } from '../units/Tactics.js';
import { boardTruck, unloadTruck } from '../units/Transport.js';
import { garrisonProblem, approachPoint, leaveGarrison } from '../units/Garrison.js';

/** Buyruq turlari. */
export const COMMANDS = Object.freeze({
  SCATTER: 'SCATTER',
  LINE: 'LINE',
  ESCORT: 'ESCORT',
  BOARD: 'BOARD',
  UNLOAD: 'UNLOAD',
  RESEARCH: 'RESEARCH',
  CANCEL_RESEARCH: 'CANCEL_RESEARCH',
  CAPTURE: 'CAPTURE',
  FORCE_FIRE: 'FORCE_FIRE',
  GUARD: 'GUARD', // {type, unitIds, x, y}
  MOVE: 'MOVE', // {type, unitIds, x, y}
  ATTACK_MOVE: 'ATTACK_MOVE', // {type, unitIds, x, y} — yo'lda uchragan dushmanga hujum qilib boradi
  ATTACK: 'ATTACK', // {type, unitIds, targetId}
  HUNT: 'HUNT', // {type, unitIds} — xarita bo'ylab eng yaqin ko'rinadigan dushmanga, o'lsa keyingisiga (qonun 02, 4-band)
  STOP: 'STOP', // {type, unitIds}
  BUILD: 'BUILD', // {type, buildingType, tx, ty, builderId?} — builderId bo'lmasa eng yaqin bo'sh quruvchi
  PRODUCE: 'PRODUCE', // {type, buildingId, unitType}
  CANCEL: 'CANCEL', // {type, buildingId, index?} — index bo'lmasa navbatdagi oxirgisi
  SELL: 'SELL', // {type, buildingId} — 50% narx SELL_SECONDS dan keyin; qurilayotgan bino — darhol 100%
  REPAIR: 'REPAIR', // {type, buildingId, builderId?} — quruvchi ta'mirlaydi yoki chala binoni quradi
  SET_RALLY: 'SET_RALLY', // {type, buildingId, x, y} — yig'ilish nuqtasi (piksel); x,y null — o'chirish (qonun 01, 14-band)
  USE_POWER: 'USE_POWER', // {type, x, y} — strategik qurol; {type, power, x, y} — general kuchi (qonun 03, 5-band)
  ABILITY: 'ABILITY', // {type, x, y} — davlat kuchi (= USE_POWER {power: 'ability'})
  BUY_POWER: 'BUY_POWER', // {type, power} — general kuchini 1 ochkoga sotib olish (qonun 03, 5–6-band)
  ENTER: 'ENTER', // {type, unitIds, ruinId} — piyodalar xarobaga kiradi (garnizon, qonun 02, 8-band)
  EXIT: 'EXIT', // {type, unitIds} yoki {type, ruinId} — garnizondan chiqish
});

/** Rad etish sabablari. Boshqa matn ishlatilmaydi (yangisi kerak bo'lsa — Savronga SO'ROV). */
export const REJECT = Object.freeze({
  UNKNOWN_COMMAND: 'unknownCommand', // buyruq turi noma'lum yoki shakli buzuq
  COUNTRY_DEAD: 'countryDead', // davlat o'yindan chiqqan
  NO_UNITS: 'noUnits', // unitIds ichida o'zingizning tirik birligingiz yo'q
  OUT_OF_BOUNDS: 'outOfBounds', // nuqta yoki plitka xaritadan tashqarida
  BAD_TARGET: 'badTarget', // nishon yo'q, o'lgan, o'zingizniki yoki ko'rinmas
  BAD_BUILDING: 'badBuilding', // bino turi noma'lum, bino yo'q yoki sizniki emas
  BAD_UNIT_TYPE: 'badUnitType', // birlik turi noma'lum yoki bu bino chiqarmaydi
  NOT_ENOUGH_MONEY: 'notEnoughMoney',
  BLOCKED: 'blocked', // joy band yoki o'tib bo'lmaydigan plitka
  UNIT_CAP: 'unitCap', // 60 birlik chegarasi
  QUEUE_FULL: 'queueFull',
  QUEUE_EMPTY: 'queueEmpty',
  NOT_COMPLETED: 'notCompleted', // bino hali qurilmagan
  NO_POWER: 'noPower',
  ABILITY_COOLDOWN: 'abilityCooldown',
  NO_HQ: 'noHq', // shtab yo'q — general kuchi ishlatilmaydi (qonun 03, 10-band)
  RANK_TOO_LOW: 'rankTooLow', // kuch uchun unvon yetmaydi (qonun 03, 6-band)
  NO_POWER_POINTS: 'noPowerPoints', // sotib olish ochkosi yo'q (qonun 03, 4-band)
  POWER_LOCKED: 'powerLocked', // kuch hali sotib olinmagan (qonun 03, 5-band)
  NOT_EXPLORED: 'notExplored', // joy hali ko'rilmagan (tumanda) — avval razvedka (qonun 01, 3-band)
  NO_PATH: 'noPath', // quruvchi u yerga yetib bora olmaydi
  NO_BUILDER: 'noBuilder', // tirik quruvchi yo'q (yoki builderId quruvchi emas)
  ALREADY_RESEARCHED: 'alreadyResearched', // bu yaxshilash allaqachon olingan (qonun 03, 3-band — bir martalik)
  NEAR_SUPPLY: 'nearSupply', // ta'minot markazi omborga SUPPLY_CENTER_GAP dan yaqin
  NOT_SHORE: 'notShore', // port qirg'oqda emas (chetiga PORT_SHORE_MIN_WATER suv plitkasi tegmaydi)
  NOT_UNLOCKED: 'notUnlocked', // kerakli bino (requires) qurilmagan (qonun 03, 1-band)
  LIMIT_REACHED: 'limitReached', // turga chegara (qonun 03, 9-band)
  NOTHING_TO_REPAIR: 'nothingToRepair', // bino butun
  ALREADY_SELLING: 'alreadySelling',
  NOT_IMPLEMENTED: 'notImplemented', // stub hali almashtirilmagan
});

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const inMapPx = (x, y) => isNum(x) && isNum(y) && x >= 0 && y >= 0 && x < MAP_PX && y < MAP_PX;

/** Ishchi (quruvchi/yig'uvchi) — qurolsiz birlik. */
const isWorker = (u) => hasTag(u, 'worker');

/** Yangi buyruq ishchining vazifasini (qurish, yig'ish) bekor qiladi. */
function dropTask(u) {
  if ('task' in u) u.task = null;
}

function resetMovement(u) {
  u.autoChase = null;
  u.ignoredTarget = null;
  u.chaseGoal = null;
  u.inRange = false;
  u.path = null;
  u.arrivedKey = null;
  u.noPath = false;
}

/** unitIds dan shu davlatning tirik birliklarini ajratadi. Garnizondagi birlik har qanday buyruqda avval chiqadi. */
function ownUnits(world, countryId, unitIds) {
  if (!Array.isArray(unitIds)) return [];
  const out = [];
  for (const id of new Set(unitIds)) {
    const e = world.entities.get(id);
    if (e && e.kind === 'unit' && e.owner === countryId && e.hp > 0) {
      if (e.garrisonId > 0) continue; // mashinadan faqat UNLOAD chiqaradi
      if (e.garrisonId != null) leaveGarrison(world, e, 'order');
      out.push(e);
    }
  }
  return out;
}

/**
 * Bitta buyruqni bajaradi.
 * @returns {{ok:boolean, reason?:string}}
 */
export function processCommand(world, countryId, cmd) {
  const result = execute(world, countryId, cmd);
  if (!result.ok) {
    world.emit(EVENTS.COMMAND_REJECTED, { countryId, cmd, reason: result.reason });
  }
  return result;
}

function execute(world, countryId, cmd) {
  const country = world.countries[countryId];
  if (!country || !cmd || typeof cmd !== 'object') return { ok: false, reason: REJECT.UNKNOWN_COMMAND };
  if (!country.alive) return { ok: false, reason: REJECT.COUNTRY_DEAD };

  switch (cmd.type) {
    case COMMANDS.RESEARCH: {
      const b = world.entities.get(cmd.buildingId);
      if (typeof cmd.upgrade !== 'string' || !Object.hasOwn(UPGRADES, cmd.upgrade)) return { ok: false, reason: REJECT.UNKNOWN_COMMAND };
      const spec = UPGRADES[cmd.upgrade];
      if (b?.kind !== 'building' || b.type !== spec.building || b.owner !== countryId || b.hp <= 0 || b.selling)
        return { ok: false, reason: REJECT.BAD_BUILDING };
      if (!b.completed) return { ok: false, reason: REJECT.NOT_COMPLETED };
      const scope = spec.local ? b : country;
      if (scope.upgrades.has(cmd.upgrade)) return { ok: false, reason: REJECT.ALREADY_RESEARCHED }; // bir martalik (manba-kod T-2)
      if (country.research) return { ok: false, reason: REJECT.LIMIT_REACHED }; // bir vaqtda bitta tadqiqot
      if (country.money < spec.cost) return { ok: false, reason: REJECT.NOT_ENOUGH_MONEY };
      country.money -= spec.cost;
      country.research = { buildingId: b.id, upgrade: cmd.upgrade, remaining: spec.seconds * TICKS_PER_SECOND };
      return { ok: true };
    }
    case COMMANDS.CANCEL_RESEARCH: {
      const job = country.research;
      if (!job || job.buildingId !== cmd.buildingId || job.upgrade !== cmd.upgrade)
        return { ok: false, reason: REJECT.QUEUE_EMPTY };
      const b = world.entities.get(job.buildingId);
      if (!b || b.hp <= 0 || b.owner !== countryId || b.selling) return { ok: false, reason: REJECT.BAD_BUILDING };
      country.money += UPGRADES[job.upgrade].cost;
      country.research = null;
      return { ok: true };
    }
    case COMMANDS.CAPTURE: {
      if (!country.upgrades.has('capture')) return { ok: false, reason: REJECT.NOT_UNLOCKED };
      if (cmd.buildingId !== undefined) {
        // Dushman binosini egallash (qonun 02, 9-band): bitgan, sotilmayotgan, ko'rinayotgan, devor emas
        const b = world.entities.get(cmd.buildingId);
        if (!b || b.kind !== 'building' || b.owner === countryId || b.hp <= 0 || b.type === 'wall') return { ok: false, reason: REJECT.BAD_TARGET };
        if (!b.completed || b.selling) return { ok: false, reason: REJECT.NOT_COMPLETED };
        if (!isVisibleTo(world, countryId, b)) return { ok: false, reason: REJECT.BAD_TARGET };
        const units = ownUnits(world, countryId, cmd.unitIds).filter(u => hasTag(u, 'capturer'));
        if (!units.length) return { ok: false, reason: REJECT.NO_UNITS };
        // Bino ichiga yo'l yo'q — markazga eng yaqin o'tiladigan plitka (bino cheti)
        const t = world.grid.nearestPassable(b.tx + Math.floor(b.w / 2), b.ty + Math.floor(b.h / 2), b.w + b.h) ?? { tx: b.tx, ty: b.ty };
        for (const u of units) {
          resetMovement(u);
          u.targetId = null;
          u.order = { type: 'capture', buildingId: b.id, x: (t.tx + 0.5) * TILE_SIZE, y: (t.ty + 0.5) * TILE_SIZE };
        }
        return { ok: true };
      }
      const well = world.wells.find(w => w.id === cmd.wellId);
      if (!well || well.owner === countryId) return { ok: false, reason: REJECT.BAD_TARGET };
      const units = ownUnits(world, countryId, cmd.unitIds).filter(u => hasTag(u, 'capturer'));
      if (!units.length) return { ok: false, reason: REJECT.NO_UNITS };
      for (const u of units) {
        resetMovement(u);
        u.targetId = null;
        u.order = { type: 'capture', wellId: well.id, x: (well.tx + 0.5) * TILE_SIZE, y: (well.ty + 0.5) * TILE_SIZE };
      }
      return { ok: true };
    }
    case COMMANDS.BOARD:
      return boardTruck(world, countryId, cmd);
    case COMMANDS.UNLOAD:
      return unloadTruck(world, countryId, cmd);
    case COMMANDS.ESCORT:
    case COMMANDS.SCATTER:
    case COMMANDS.LINE: {
      const line = cmd.type === COMMANDS.LINE;
      if (line && !inMapPx(cmd.x, cmd.y)) return { ok: false, reason: REJECT.OUT_OF_BOUNDS };
      const target = cmd.type === COMMANDS.ESCORT ? world.entities.get(cmd.targetId) : null;
      if (cmd.type === COMMANDS.ESCORT && (!target || target.kind !== 'unit' || target.owner !== countryId
        || target.hp <= 0 || target.naval || target.airborne || target.garrisonId != null)) {
        return { ok: false, reason: REJECT.BAD_TARGET };
      }
      const units = Array.isArray(cmd.unitIds) ? [...new Set(cmd.unitIds)].map(id => world.entities.get(id))
        .filter(u => u && u !== target && u.owner === countryId && u.hp > 0 && canEscort(u)) : [];
      if (!units.length) return { ok: false, reason: REJECT.NO_UNITS };
      for (const u of units) {
        resetMovement(u);
        u.targetId = null;
        if (target) u.order = { type: 'guard', escortId: target.id, x: target.x, y: target.y };
      }
      if (!target) maneuver(world, units, line ? cmd : null);
      return { ok: true };
    }
    case COMMANDS.FORCE_FIRE:
    case COMMANDS.GUARD:
    case COMMANDS.MOVE:
    case COMMANDS.ATTACK_MOVE: {
      if (!inMapPx(cmd.x, cmd.y)) return { ok: false, reason: REJECT.OUT_OF_BOUNDS };
      const force = cmd.type === COMMANDS.FORCE_FIRE;
      const guard = cmd.type === COMMANDS.GUARD;
      const units = ownUnits(world, countryId, cmd.unitIds).filter(u => !(guard || force) || !isWorker(u));
      if (units.length === 0) return { ok: false, reason: REJECT.NO_UNITS };
      const orderType = force ? 'forceFire' : guard ? 'guard' : cmd.type === COMMANDS.MOVE ? 'move' : 'attackMove';
      for (const u of units) {
        if (cmd.append === true && cmd.type === COMMANDS.MOVE &&
            (u.order?.type === 'move' || u.order?.type === 'attackMove')) {
          (u.order.waypoints ??= []).push({ x: cmd.x, y: cmd.y });
          continue;
        }
        dropTask(u);
        u.order = { type: orderType, x: cmd.x, y: cmd.y };
        u.targetId = null;
        resetMovement(u); // units/ yangi yo'lni o'zi hisoblaydi
      }
      return { ok: true };
    }
    case COMMANDS.HUNT: {
      // Ov (manba-kod A-5): qurolsiz ishchi va reaktiv samolyot (o'z parvoz mantig'i) kirmaydi
      const units = ownUnits(world, countryId, cmd.unitIds).filter((u) => !isWorker(u) && !u.jet);
      if (units.length === 0) return { ok: false, reason: REJECT.NO_UNITS };
      for (const u of units) {
        u.order = { type: 'hunt' };
        u.targetId = null;
        resetMovement(u);
      }
      return { ok: true };
    }
    case COMMANDS.ATTACK: {
      const target = world.getEntity(cmd.targetId); // bino, birlik yoki garnizonli xaroba (manfiy id)
      if (!target || target.owner === countryId || target.hp <= 0 || target.garrisonId != null) return { ok: false, reason: REJECT.BAD_TARGET };
      if (target.kind === 'ruin' && !target.owner) return { ok: false, reason: REJECT.BAD_TARGET }; // bo'sh xaroba — nishon emas
      // Ko'rinmas (camouflage) dushmanni nishonga olib bo'lmaydi
      if (isHidden(target, world.tick)) return { ok: false, reason: REJECT.BAD_TARGET };
      // Tumandagi (ko'rinmayotgan) dushmanga ham hujum buyrug'i berilmaydi
      if (!isVisibleTo(world, countryId, target)) return { ok: false, reason: REJECT.BAD_TARGET };
      // Ishchilar qurolsiz — hujumga yuborilmaydi
      const units = ownUnits(world, countryId, cmd.unitIds).filter((u) => !isWorker(u));
      if (units.length === 0) return { ok: false, reason: REJECT.NO_UNITS };
      for (const u of units) {
        u.order = { type: 'attack', targetId: target.id };
        u.targetId = target.id;
        resetMovement(u);
      }
      return { ok: true };
    }
    case COMMANDS.ENTER: {
      // Garnizon (qonun 02, 8-band): faqat piyoda; xaroba yaroqli, bo'sh joy bor, boshqa davlat ichida emas
      const ruin = world.getEntity(cmd.ruinId);
      const problem = garrisonProblem(ruin, countryId);
      if (problem) return { ok: false, reason: problem === 'limitReached' ? REJECT.LIMIT_REACHED : REJECT.BAD_TARGET };
      const units = ownUnits(world, countryId, cmd.unitIds).filter((u) => hasTag(u, 'garrison'));
      if (!units.length) return { ok: false, reason: REJECT.NO_UNITS };
      const p = approachPoint(world, ruin);
      for (const u of units) {
        dropTask(u);
        resetMovement(u);
        u.targetId = null;
        u.order = { type: 'enter', ruinId: ruin.id, x: p.x, y: p.y };
      }
      return { ok: true };
    }
    case COMMANDS.EXIT: {
      const ids = Array.isArray(cmd.unitIds) ? cmd.unitIds
        : (world.getEntity(cmd.ruinId)?.garrison ?? []).filter((id) => world.entities.get(id)?.owner === countryId);
      const inside = ids.filter((id) => world.entities.get(id)?.garrisonId < 0 && world.entities.get(id)?.owner === countryId);
      if (!inside.length) return { ok: false, reason: REJECT.NO_UNITS };
      const units = ownUnits(world, countryId, inside); // ownUnits o'zi chiqaradi
      for (const u of units) {
        u.order = null;
        resetMovement(u);
      }
      return { ok: true };
    }
    case COMMANDS.STOP: {
      const units = ownUnits(world, countryId, cmd.unitIds);
      if (units.length === 0) return { ok: false, reason: REJECT.NO_UNITS };
      for (const u of units) {
        dropTask(u);
        u.order = null;
        u.targetId = null;
        resetMovement(u);
      }
      return { ok: true };
    }
    case COMMANDS.BUILD: {
      if (!BUILDING_TYPES.includes(cmd.buildingType)) {
        return { ok: false, reason: REJECT.BAD_BUILDING };
      }
      if (!Number.isInteger(cmd.tx) || !Number.isInteger(cmd.ty) || !world.grid.inBounds(cmd.tx, cmd.ty)) {
        return { ok: false, reason: REJECT.OUT_OF_BOUNDS };
      }
      const r = placeBuilding(world, countryId, cmd.buildingType, cmd.tx, cmd.ty, cmd.builderId ?? null);
      return r.ok ? { ok: true } : { ok: false, reason: r.reason };
    }
    case COMMANDS.PRODUCE: {
      const b = world.entities.get(cmd.buildingId);
      if (!b || b.kind !== 'building' || b.owner !== countryId) return { ok: false, reason: REJECT.BAD_BUILDING };
      if (!UNIT_TYPES.includes(cmd.unitType)) return { ok: false, reason: REJECT.BAD_UNIT_TYPE };
      const r = queueUnit(world, countryId, cmd.buildingId, cmd.unitType);
      return r.ok ? { ok: true } : { ok: false, reason: r.reason };
    }
    case COMMANDS.CANCEL: {
      const b = world.entities.get(cmd.buildingId);
      if (!b || b.kind !== 'building' || b.owner !== countryId) return { ok: false, reason: REJECT.BAD_BUILDING };
      if (cmd.index !== undefined && !Number.isInteger(cmd.index)) return { ok: false, reason: REJECT.UNKNOWN_COMMAND };
      const r = cancelUnit(world, countryId, cmd.buildingId, cmd.index);
      return r.ok ? { ok: true } : { ok: false, reason: r.reason };
    }
    case COMMANDS.SELL: {
      const r = sellBuilding(world, countryId, cmd.buildingId);
      return r.ok ? { ok: true } : { ok: false, reason: r.reason };
    }
    case COMMANDS.REPAIR: {
      const r = repairBuilding(world, countryId, cmd.buildingId, cmd.builderId ?? null);
      return r.ok ? { ok: true } : { ok: false, reason: r.reason };
    }
    case COMMANDS.SET_RALLY: {
      const clear = cmd.x === null || cmd.x === undefined;
      if (!clear && !inMapPx(cmd.x, cmd.y)) return { ok: false, reason: REJECT.OUT_OF_BOUNDS };
      return setRally(world, countryId, cmd.buildingId, clear ? null : cmd.x, clear ? null : cmd.y);
    }
    case COMMANDS.USE_POWER:
      if (!inMapPx(cmd.x, cmd.y)) return { ok: false, reason: REJECT.OUT_OF_BOUNDS };
      if (cmd.power !== undefined) return useGeneralPower(world, countryId, cmd.power, cmd.x, cmd.y);
      return usePower(world, countryId, cmd.x, cmd.y);
    case COMMANDS.ABILITY:
      if (!inMapPx(cmd.x, cmd.y)) return { ok: false, reason: REJECT.OUT_OF_BOUNDS };
      return useGeneralPower(world, countryId, 'ability', cmd.x, cmd.y);
    case COMMANDS.BUY_POWER:
      return buyPower(world, countryId, cmd.power);
    default:
      return { ok: false, reason: REJECT.UNKNOWN_COMMAND };
  }
}
