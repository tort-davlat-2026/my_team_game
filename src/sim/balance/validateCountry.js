// validateCountry.js — davlat qoidalarini tekshirish (yadro; TZ "Balans tizimi", kontrakt §9.1–9.2).
// Qoidaga mos kelmaydigan davlat bilan o'yin boshlanmaydi (Simulation), CI da `npm run validate` yiqiladi.
// Har xato — aniq, o'zbekcha, qaysi maydon va nima kerakligi bilan.
import {
  SUPERWEAPONS, COUNTRY_IDS, BALANCE, EMBLEMS, ABILITY_TYPES, ABILITY_TEMPLATES, UNIT_TYPES, BUILDING_TYPES, BUILDING_STATS,
  BASE_SIZE, BASE_RULES, GENERAL_POWERS,
} from '../core/constants.js';
import { powerRatio } from './costFormula.js';

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isInt = (v) => Number.isInteger(v);
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;
/** _template papkasi ham tekshiriladi (namuna doim to'g'ri bo'lishi kerak). */
const ALLOWED_IDS = [...COUNTRY_IDS, 'template'];

/**
 * Davlat config.js va base.js ni Balans tizimi qoidalariga tekshiradi.
 * @returns {{ok:boolean, errors:string[]}} errors — har biri aniq, o'zbekcha sabab
 */
export function validateCountry(config, base) {
  const errors = [];
  if (!config || typeof config !== 'object') return { ok: false, errors: ["config.js obyekt eksport qilmayapti"] };
  checkIdentity(config, errors);
  if (typeof config.superweapon !== 'string' || !Object.hasOwn(SUPERWEAPONS, config.superweapon)) {
    errors.push('superweapon: nur, zalp yoki bomba tanlang');
  }
  checkModifiers(config.modifiers, errors);
  checkSpecial(config.special, errors);
  checkAbility(config.ability, errors);
  checkPersonality(config.aiPersonality, errors);
  if (!base || typeof base !== 'object') errors.push("base.js obyekt eksport qilmayapti");
  else checkBase(base, errors);
  return { ok: errors.length === 0, errors };
}

// ---------------------------------------------------------------------------
// config.js
// ---------------------------------------------------------------------------

function checkIdentity(c, errors) {
  if (!ALLOWED_IDS.includes(c.id)) errors.push(`id '${c.id}' noto'g'ri: ${COUNTRY_IDS.join(', ')} dan biri bo'lishi kerak`);
  if (typeof c.name !== 'string' || c.name.trim() === '') errors.push("name (davlat nomi) bo'sh");
  for (const key of ['primary', 'secondary']) {
    if (!COLOR_RE.test(c.colors?.[key] ?? '')) errors.push(`colors.${key} '#rrggbb' ko'rinishida bo'lishi kerak`);
  }
  if (!EMBLEMS.includes(c.emblem)) errors.push(`emblem '${c.emblem}' noto'g'ri: ${EMBLEMS.join(', ')} dan biri`);
}

/** Bitta modifier ballari: foydali +5% (narxda −5%) = +1, zararli = −1. */
export function modifierPoints(stat, percent) {
  const steps = percent / BALANCE.MOD_STEP;
  return stat === 'cost' ? -steps : steps;
}

function checkModifiers(mods, errors) {
  if (mods === undefined) return;
  if (!mods || typeof mods !== 'object') {
    errors.push('modifiers obyekt bo\'lishi kerak');
    return;
  }
  let points = 0;
  for (const [unit, stats] of Object.entries(mods)) {
    if (!BALANCE.MODIFIABLE_UNITS.includes(unit)) {
      errors.push(`modifiers.${unit}: faqat ${BALANCE.MODIFIABLE_UNITS.join(', ')} o'zgartiriladi`);
      continue;
    }
    for (const [stat, v] of Object.entries(stats ?? {})) {
      const where = `modifiers.${unit}.${stat}`;
      if (!BALANCE.MODIFIABLE_STATS.includes(stat)) {
        errors.push(`${where}: faqat ${BALANCE.MODIFIABLE_STATS.join(', ')} o'zgartiriladi`);
        continue;
      }
      if (!isNum(v)) {
        errors.push(`${where}: son bo'lishi kerak`);
        continue;
      }
      if (v < BALANCE.MOD_MIN || v > BALANCE.MOD_MAX) {
        errors.push(`${where} = ${v}%: ${BALANCE.MOD_MIN}..+${BALANCE.MOD_MAX}% oralig'ida bo'lishi kerak`);
      }
      if (v % BALANCE.MOD_STEP !== 0) errors.push(`${where} = ${v}%: ${BALANCE.MOD_STEP} ga karrali bo'lishi kerak`);
      points += modifierPoints(stat, v);
    }
  }
  if (points > BALANCE.POINT_BUDGET) errors.push(`ball byudjeti oshib ketdi: ${points} > ${BALANCE.POINT_BUDGET}`);
}

function checkSpecial(s, errors) {
  if (!s || typeof s !== 'object') {
    errors.push("special (maxsus birlik) yo'q");
    return;
  }
  if (typeof s.name !== 'string' || s.name.trim() === '') errors.push("special.name bo'sh");
  if (!BALANCE.SPECIAL_ARCHETYPES.includes(s.archetype)) {
    errors.push(`special.archetype '${s.archetype}': ${BALANCE.SPECIAL_ARCHETYPES.join(' yoki ')} bo'lishi kerak`);
  }
  if (!BALANCE.SPECIAL_PRODUCED_AT.includes(s.producedAt)) {
    errors.push(`special.producedAt '${s.producedAt}': ${BALANCE.SPECIAL_PRODUCED_AT.join(' yoki ')} bo'lishi kerak`);
  }
  let numbersOk = true;
  for (const key of ['hp', 'damage', 'range', 'speed', 'buildTime']) {
    if (!isNum(s[key]) || s[key] <= 0) {
      errors.push(`special.${key} musbat son bo'lishi kerak`);
      numbersOk = false;
    }
  }
  for (const key of ['vsInfantry', 'vsVehicle', 'vsBuilding']) {
    if (s[key] !== undefined && (!isNum(s[key]) || s[key] <= 0)) {
      errors.push(`special.${key} musbat son bo'lishi kerak`);
      numbersOk = false;
    }
  }
  for (const key of ['minRange', 'splash']) {
    if (s[key] !== undefined && (!isNum(s[key]) || s[key] < 0)) {
      errors.push(`special.${key} manfiy bo'lmagan son bo'lishi kerak`);
      numbersOk = false;
    }
  }
  // Magazin (qonun 02, 3-band): clip — 0 yoki butun son, reloadSeconds — manfiy emas; clip > 0 bo'lsa reloadSeconds > 0
  if (s.clip !== undefined && (!isInt(s.clip) || s.clip < 0)) errors.push("special.clip 0 yoki musbat butun son bo'lishi kerak");
  if (s.reloadSeconds !== undefined && (!isNum(s.reloadSeconds) || s.reloadSeconds < 0)) errors.push("special.reloadSeconds manfiy bo'lmagan son bo'lishi kerak");
  if (s.clip > 0 && !(s.reloadSeconds > 0)) errors.push("special.clip berilsa reloadSeconds > 0 bo'lishi kerak");
  if (s.projectiles !== undefined && (!isInt(s.projectiles) || s.projectiles < 1)) {
    errors.push("special.projectiles 1 yoki undan katta butun son bo'lishi kerak");
  }
  if (isNum(s.minRange) && isNum(s.range) && s.minRange >= s.range) {
    errors.push(`special.minRange (${s.minRange}) range (${s.range}) dan kichik bo'lishi kerak`);
  }
  if (numbersOk) {
    const p = powerRatio(s);
    if (p > BALANCE.SPECIAL_POWER_MAX_RATIO) {
      errors.push(`maxsus birlik juda kuchli: kuch ${p.toFixed(2)} × tank > ${BALANCE.SPECIAL_POWER_MAX_RATIO}`);
    }
  }
}

function checkAbility(a, errors) {
  if (!a || typeof a !== 'object') {
    errors.push("ability (maxsus qobiliyat) yo'q");
    return;
  }
  const template = ABILITY_TEMPLATES[a.type];
  if (!ABILITY_TYPES.includes(a.type) || !template) {
    errors.push(`ability.type '${a.type}': ${ABILITY_TYPES.join(', ')} dan biri`);
    return;
  }
  for (const [key, range] of Object.entries(template)) {
    if (!Array.isArray(range)) continue; // qat'iy qiymat — davlat bermaydi
    const [min, max] = range;
    const v = a[key];
    if (!isNum(v)) errors.push(`ability.${key} (${a.type}) kerak: ${min}..${max}`);
    else if (v < min || v > max) errors.push(`ability.${key} = ${v}: ${a.type} uchun ${min}..${max} oralig'ida`);
  }
  for (const key of Object.keys(a)) {
    if (key !== 'type' && !Array.isArray(template[key])) errors.push(`ability.${key}: ${a.type} shablonida bunday parametr yo'q`);
  }
}

function checkPersonality(p, errors) {
  if (!p || typeof p !== 'object') {
    errors.push("aiPersonality yo'q");
    return;
  }
  for (const key of ['aggression', 'expandPriority']) {
    if (!isNum(p[key]) || p[key] < 0 || p[key] > 1) errors.push(`aiPersonality.${key} 0..1 oralig'idagi son bo'lishi kerak`);
  }
  if (!Array.isArray(p.preferredUnits) || p.preferredUnits.some((t) => !UNIT_TYPES.includes(t))) {
    errors.push(`aiPersonality.preferredUnits faqat ${UNIT_TYPES.join(', ')} dan iborat ro'yxat bo'lishi kerak`);
  }
  if (p.teams !== undefined) {
    // Jamoa shablonlari (qonun 06, 4-band; manba-kod A-10): [{units: {tur: soni}}], tur — UNIT_TYPES yoki 'special'
    const okType = (t) => UNIT_TYPES.includes(t) || t === 'special';
    const bad = !Array.isArray(p.teams) || p.teams.length === 0 || p.teams.some((team) => !team || typeof team.units !== 'object'
      || Object.keys(team.units).length === 0
      || Object.entries(team.units).some(([t, n]) => !okType(t) || !Number.isInteger(n) || n <= 0));
    if (bad) errors.push("aiPersonality.teams — [{units: {tur: musbat butun son}}] ro'yxati bo'lishi kerak (tur — birlik turi yoki 'special')");
  }
  if (!isNum(p.attackWhenArmyValue) || p.attackWhenArmyValue <= 0) {
    errors.push("aiPersonality.attackWhenArmyValue musbat son bo'lishi kerak");
  }
  // General kuchlari tartibi (qonun 06, 7-band) — ixtiyoriy
  if (p.powerOrder !== undefined && (!Array.isArray(p.powerOrder) || p.powerOrder.some((k) => !Object.hasOwn(GENERAL_POWERS, k)))) {
    errors.push(`aiPersonality.powerOrder faqat ${Object.keys(GENERAL_POWERS).join(', ')} dan iborat ro'yxat bo'lishi kerak`);
  }
}

// ---------------------------------------------------------------------------
// base.js (mahalliy koordinata 0..BASE_SIZE−1, chap-yuqori burchak; markaz — o'ng-past tomonda)
// ---------------------------------------------------------------------------

function checkBase(base, errors) {
  const buildings = Array.isArray(base.buildings) ? base.buildings : null;
  if (!buildings) {
    errors.push("base.buildings ro'yxat bo'lishi kerak");
    return;
  }
  const walls = base.walls ?? [];
  if (!Array.isArray(walls)) {
    errors.push("base.walls ro'yxat bo'lishi kerak");
    return;
  }
  const occupied = new Map(); // "x,y" → nima
  let budget = 0;
  let ok = true;
  const place = (what, type, tx, ty) => {
    const s = BUILDING_STATS[type];
    if (!isInt(tx) || !isInt(ty) || tx < 0 || ty < 0 || tx + s.w > BASE_SIZE || ty + s.h > BASE_SIZE) {
      errors.push(`${what} (${tx},${ty}) zonadan chiqib ketgan: to'liq 0..${BASE_SIZE - 1} ichida bo'lishi kerak`);
      ok = false;
      return;
    }
    for (let y = ty; y < ty + s.h; y++) {
      for (let x = tx; x < tx + s.w; x++) {
        const key = `${x},${y}`;
        if (occupied.has(key)) {
          errors.push(`${what} (${tx},${ty}) ${occupied.get(key)} bilan ustma-ust tushgan`);
          ok = false;
          return;
        }
        occupied.set(key, what);
      }
    }
  };

  let hqCount = 0;
  let hq = null;
  for (const b of buildings) {
    if (!BUILDING_TYPES.includes(b?.type)) {
      errors.push(`base.buildings: noma'lum bino turi '${b?.type}'`);
      ok = false;
      continue;
    }
    if (b.type === 'hq') {
      hqCount += 1;
      hq = b;
    } else {
      budget += BUILDING_STATS[b.type].cost;
    }
    place(b.type, b.type, b.tx, b.ty);
  }
  for (const w of walls) {
    if (!Array.isArray(w) || w.length !== 2) {
      errors.push("base.walls: har devor [tx, ty] ko'rinishida bo'lishi kerak");
      ok = false;
      continue;
    }
    budget += BUILDING_STATS.wall.cost;
    place('devor', 'wall', w[0], w[1]);
  }
  if (hqCount !== BASE_RULES.HQ_COUNT) errors.push(`shtab aynan ${BASE_RULES.HQ_COUNT} ta bo'lishi kerak (hozir ${hqCount})`);
  if (budget > BASE_RULES.START_BUILDINGS_BUDGET) {
    errors.push(`boshlang'ich binolar narxi ${budget} > ${BASE_RULES.START_BUILDINGS_BUDGET} (shtabsiz binolar va devorlar)`);
  }
  for (const d of base.decor ?? []) {
    if (typeof d?.kind !== 'string' || !isInt(d.tx) || !isInt(d.ty)) errors.push("base.decor: har bezak {kind, tx, ty} bo'lishi kerak");
  }
  if (ok && hqCount === 1 && !hasGates(occupied, hq)) {
    errors.push(`markazga kamida ${BASE_RULES.MIN_GATES} ta, har biri kamida ${BASE_RULES.GATE_WIDTH} plitka keng chiqish yo'li kerak`);
  }
}

/**
 * Darvozalar qoidasi: shtabdan zonaning markazga qaragan chetiga (o'ng yoki past) GATE_WIDTH kenglikdagi yo'l bor,
 * va bitta GATE_WIDTH×GATE_WIDTH to'siq qo'yib hamma yo'lni yopib bo'lmaydi — ya'ni kamida 2 ta mustaqil chiqish.
 * (MIN_GATES = 2 uchun. Keng yo'l — GATE_WIDTH×GATE_WIDTH kvadrat sig'adigan yo'l.)
 */
function hasGates(occupied, hq) {
  const G = BASE_RULES.GATE_WIDTH;
  const n = BASE_SIZE - G + 1; // kvadratning chap-yuqori burchagi 0..n−1
  const hqS = BUILDING_STATS.hq;
  const free = (x, y, blocked) => !occupied.has(`${x},${y}`) && !blocked.has(`${x},${y}`);
  const fits = (ax, ay, blocked) => {
    for (let y = ay; y < ay + G; y++) for (let x = ax; x < ax + G; x++) if (!free(x, y, blocked)) return false;
    return true;
  };
  // Shtabga tegib turgan kvadratlar — boshlanish; o'ng yoki past chetga tegib turganlari — maqsad
  const touchesHq = (ax, ay) => ax <= hq.tx + hqS.w && ax + G >= hq.tx && ay <= hq.ty + hqS.h && ay + G >= hq.ty;
  const route = (blocked) => {
    const prev = new Map();
    const queue = [];
    for (let ay = 0; ay < n; ay++) {
      for (let ax = 0; ax < n; ax++) {
        if (touchesHq(ax, ay) && fits(ax, ay, blocked)) {
          prev.set(ay * n + ax, -1);
          queue.push(ay * n + ax);
        }
      }
    }
    for (let i = 0; i < queue.length; i++) {
      const cur = queue[i];
      const ax = cur % n;
      const ay = Math.floor(cur / n);
      if (ax === n - 1 || ay === n - 1) {
        const path = [];
        for (let c = cur; c !== -1; c = prev.get(c)) path.push(c);
        return path;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = ax + dx;
        const ny = ay + dy;
        if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        const k = ny * n + nx;
        if (prev.has(k) || !fits(nx, ny, blocked)) continue;
        prev.set(k, cur);
        queue.push(k);
      }
    }
    return null;
  };

  const empty = new Set();
  const path = route(empty);
  if (!path) return false;
  if (BASE_RULES.MIN_GATES < 2) return true;
  // Yo'l bo'yidagi har bir G×G joyni to'sib ko'ramiz: shunda ham yo'l qolsa — chiqish yagona emas
  const tried = new Set();
  for (const k of path) {
    const px = k % n;
    const py = Math.floor(k / n);
    for (let by = py - G + 1; by <= py + G - 1; by++) {
      for (let bx = px - G + 1; bx <= px + G - 1; bx++) {
        const key = `${bx},${by}`;
        if (tried.has(key)) continue;
        tried.add(key);
        const blocked = new Set();
        for (let y = by; y < by + G; y++) for (let x = bx; x < bx + G; x++) blocked.add(`${x},${y}`);
        // Shtabning o'zini to'sish hisob emas (u darvoza emas)
        if (!route(blocked)) {
          const coversHqSide = bx <= hq.tx + hqS.w && bx + G >= hq.tx && by <= hq.ty + hqS.h && by + G >= hq.ty;
          if (!coversHqSide) return false;
        }
      }
    }
  }
  return true;
}
