// Commands.js — buyruqlarni tekshirish va bajarish (egasi: Savron).
// Simulyatsiyani o'zgartirishning yagona yo'li: sim.issueCommand(countryId, cmd) → shu yerda bajariladi.
// Noto'g'ri buyruq rad etiladi va 'commandRejected' hodisasi chiqadi (sabab bilan).
import { MAP_PX, BUILDING_TYPES, UNIT_TYPES } from './constants.js';
import { EVENTS } from './Events.js';
import { isHidden } from './geometry.js';
import { isVisibleTo } from './Vision.js';
import { placeBuilding, queueUnit, cancelUnit } from '../economy/Building.js';
import { useAbility } from '../economy/Abilities.js';

/** Buyruq turlari. */
export const COMMANDS = Object.freeze({
  MOVE: 'MOVE', // {type, unitIds, x, y}
  ATTACK_MOVE: 'ATTACK_MOVE', // {type, unitIds, x, y} — yo'lda uchragan dushmanga hujum qilib boradi
  ATTACK: 'ATTACK', // {type, unitIds, targetId}
  STOP: 'STOP', // {type, unitIds}
  BUILD: 'BUILD', // {type, buildingType, tx, ty}
  PRODUCE: 'PRODUCE', // {type, buildingId, unitType}
  CANCEL: 'CANCEL', // {type, buildingId}
  ABILITY: 'ABILITY', // {type, x, y}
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
  NOT_IN_TERRITORY: 'notInTerritory', // shtab/binolaringizdan 10 plitkadan uzoq
  BLOCKED: 'blocked', // joy band yoki o'tib bo'lmaydigan plitka
  UNIT_CAP: 'unitCap', // 60 birlik chegarasi
  QUEUE_FULL: 'queueFull',
  QUEUE_EMPTY: 'queueEmpty',
  NOT_COMPLETED: 'notCompleted', // bino hali qurilmagan
  ABILITY_COOLDOWN: 'abilityCooldown',
  NOT_IMPLEMENTED: 'notImplemented', // stub hali almashtirilmagan
});

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const inMapPx = (x, y) => isNum(x) && isNum(y) && x >= 0 && y >= 0 && x < MAP_PX && y < MAP_PX;

/** unitIds dan shu davlatning tirik birliklarini ajratadi. */
function ownUnits(world, countryId, unitIds) {
  if (!Array.isArray(unitIds)) return [];
  const out = [];
  for (const id of unitIds) {
    const e = world.entities.get(id);
    if (e && e.kind === 'unit' && e.owner === countryId && e.hp > 0) out.push(e);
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
    case COMMANDS.MOVE:
    case COMMANDS.ATTACK_MOVE: {
      if (!inMapPx(cmd.x, cmd.y)) return { ok: false, reason: REJECT.OUT_OF_BOUNDS };
      const units = ownUnits(world, countryId, cmd.unitIds);
      if (units.length === 0) return { ok: false, reason: REJECT.NO_UNITS };
      const orderType = cmd.type === COMMANDS.MOVE ? 'move' : 'attackMove';
      for (const u of units) {
        u.order = { type: orderType, x: cmd.x, y: cmd.y };
        u.targetId = null;
        u.path = null; // units/ yangi yo'lni o'zi hisoblaydi
      }
      return { ok: true };
    }
    case COMMANDS.ATTACK: {
      const target = world.entities.get(cmd.targetId);
      if (!target || target.owner === countryId || target.hp <= 0) return { ok: false, reason: REJECT.BAD_TARGET };
      // Ko'rinmas (camouflage) dushmanni nishonga olib bo'lmaydi
      if (isHidden(target, world.tick)) return { ok: false, reason: REJECT.BAD_TARGET };
      // Tumandagi (ko'rinmayotgan) dushmanga ham hujum buyrug'i berilmaydi
      if (!isVisibleTo(world, countryId, target)) return { ok: false, reason: REJECT.BAD_TARGET };
      const units = ownUnits(world, countryId, cmd.unitIds);
      if (units.length === 0) return { ok: false, reason: REJECT.NO_UNITS };
      for (const u of units) {
        u.order = { type: 'attack', targetId: target.id };
        u.targetId = target.id;
        u.path = null;
      }
      return { ok: true };
    }
    case COMMANDS.STOP: {
      const units = ownUnits(world, countryId, cmd.unitIds);
      if (units.length === 0) return { ok: false, reason: REJECT.NO_UNITS };
      for (const u of units) {
        u.order = null;
        u.targetId = null;
        u.path = null;
      }
      return { ok: true };
    }
    case COMMANDS.BUILD: {
      if (!BUILDING_TYPES.includes(cmd.buildingType) || cmd.buildingType === 'hq') {
        return { ok: false, reason: REJECT.BAD_BUILDING };
      }
      if (!Number.isInteger(cmd.tx) || !Number.isInteger(cmd.ty) || !world.grid.inBounds(cmd.tx, cmd.ty)) {
        return { ok: false, reason: REJECT.OUT_OF_BOUNDS };
      }
      const r = placeBuilding(world, countryId, cmd.buildingType, cmd.tx, cmd.ty);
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
      const r = cancelUnit(world, countryId, cmd.buildingId);
      return r.ok ? { ok: true } : { ok: false, reason: r.reason };
    }
    case COMMANDS.ABILITY: {
      if (!inMapPx(cmd.x, cmd.y)) return { ok: false, reason: REJECT.OUT_OF_BOUNDS };
      const r = useAbility(world, countryId, cmd.x, cmd.y);
      return r.ok ? { ok: true } : { ok: false, reason: r.reason };
    }
    default:
      return { ok: false, reason: REJECT.UNKNOWN_COMMAND };
  }
}
