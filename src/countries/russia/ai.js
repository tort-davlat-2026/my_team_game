// ai.js — Rossiyaning o'z AI'si (egasi: Sardor). zona.js → createAI orqali ulanadi (CONTRACTS §9.4).
//
// Uslub (TZ): "ommaviy qo'shin va artilleriya" — arzon piyoda ko'p, orqadan artilleriya va raketa bosimi.
// Har DECISION_TICKS tikda bir marta qaror qabul qiladi (har tik emas — o'yin tez ishlashi uchun):
//   1) qurilish: base.js dagi "Qal'a" rejasi bo'yicha (shtabdan boshlansa ham qal'a o'yin davomida quriladi);
//   2) ishlab chiqarish: kerakli tarkibga eng ko'p yetishmayotgan birlik;
//   3) quduqlar: kichik piyoda guruhlari eng yaqin begona quduqlarni egallaydi;
//   4) mudofaa: dushman shtab yoniga kelsa — butun qo'shin unga;
//   5) hujum: qo'shin yetarli bo'lsa eng yaqin dushman shtabiga, oldinda piyoda/tank, orqada artilleriya/raketa;
//      ko'p yo'qotsa — chekinadi;
//   6) muzlatish (freeze): dushman to'dasiga.
// Qoidalar: Math.random / Date.now yo'q (turnir har safar bir xil), faqat o'z papkasi va constants.js dan import.
import {
  BUILDING_STATS, UNIT_STATS, UNIT_CAP, BASE_SIZE, TILE_SIZE, PRODUCTION_QUEUE_MAX,
} from '../../sim/core/constants.js';
import base from './base.js';
import config from './config.js';

// ---------------------------------------------------------------------------
// Sozlamalar (AI'ning o'z raqamlari — faqat shu fayl ishlatadi)
// ---------------------------------------------------------------------------

/** Qiyinlik: qaror oralig'i (tik) va hujum chegarasi ko'paytuvchisi. */
export const DIFFICULTY = Object.freeze({
  easy: Object.freeze({ decisionTicks: 20, attackFactor: 1.3 }),
  normal: Object.freeze({ decisionTicks: 10, attackFactor: 1 }),
  hard: Object.freeze({ decisionTicks: 5, attackFactor: 0.8 }),
});

/** Kerakli qo'shin tarkibi (ulush). Rossiya: piyoda ko'p, artilleriya va raketa — asosiy zarba. */
export const ARMY_MIX = Object.freeze({ infantry: 0.5, artillery: 0.25, special: 0.15, tank: 0.1 });

export const AI_TUNING = Object.freeze({
  QUEUE_TARGET: 2, // har binoda navbatda shuncha birlik ushlab turiladi (pul bir joyga qotib qolmasin)
  BUILD_RETRY_TICKS: 50, // BUILD yuborilgan joyga qayta yuborishdan oldin kutish (5 s)
  WALL_MONEY_RESERVE: 400, // devorlar faqat shuncha pul ortib qolganda quriladi (avval qo'shin)
  WALLS_PER_DECISION: 2, // bir qarorda nechta devor
  DEFENSE_RADIUS_TILES: 14, // dushman shtabdan shu masofada bo'lsa — mudofaa
  WELL_SQUAD_SIZE: 4, // quduq egallash guruhi (piyoda)
  MAX_WELL_SQUADS: 3, // expandPriority = 1 bo'lsa shuncha guruh
  ATTACK_REISSUE_TICKS: 50, // hujum buyrug'i yangilanadi (yangi birliklar qo'shilsin, orqa saf ergashsin)
  BACKLINE_TILES: 5, // artilleriya va raketa oldingi safdan shuncha orqada
  RETREAT_RATIO: 0.35, // hujum boshidagi qo'shin qiymatining shu ulushi qolsa — chekinish
  REGROUP_TILES: 6, // bo'sh birlik yig'ilish nuqtasidan shuncha uzoq bo'lsa — qaytariladi
  RALLY_LOCAL: 3, // yig'ilish nuqtasi: zonaning markazga qaragan burchagidan shuncha ichkarida (plitka)
  FREEZE_MIN_TARGETS: 4, // muzlatish kamida shuncha dushman birligiga tegsa ishlatiladi
  FREEZE_NEAR_ARMY_TILES: 12, // va to'da o'z qo'shinimizdan shuncha yaqin bo'lsa
});

/** Oldingi saf va orqa saf. */
const FRONT_TYPES = new Set(['infantry', 'tank']);

/**
 * Qurilish rejasi: base.js dagi binolar (shtabdan tashqari) + zavod va ikkinchi kazarma uchun bo'sh joylar.
 * Tartib — muhimlik: avval kazarma (piyoda), keyin zavod (artilleriya, raketa), minoralar, ikkinchi kazarma.
 */
export const BUILD_PLAN = Object.freeze([
  ...base.buildings.filter((b) => b.type === 'barracks'),
  { type: 'factory', tx: 10, ty: 3 }, // base.js izohidagi zavod joyi (4×3)
  ...base.buildings.filter((b) => b.type === 'tower'),
  { type: 'barracks', tx: 3, ty: 11 }, // ikkinchi kazarma — shtab yonida, qal'a ichida
].map((b) => Object.freeze({ ...b })));

// ---------------------------------------------------------------------------
// Yordamchilar
// ---------------------------------------------------------------------------

const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

/** Birlik narxi modifier bilan (maxsus birlik narxini Salohiddinning formulasi beradi — taxminan tank narxi). */
export function estimateCost(type) {
  if (type === 'special') return UNIT_STATS.tank.cost;
  const mod = config.modifiers?.[type]?.cost ?? 0;
  return Math.round((UNIT_STATS[type].cost * (100 + mod)) / 100);
}

/** Qaysi binoda chiqariladi. */
function producedAt(type) {
  if (type === 'special') return config.special.producedAt;
  return Object.keys(BUILDING_STATS).find((b) => BUILDING_STATS[b].produces.includes(type));
}

/** Nuqtalar o'rtasi. */
function centroid(list) {
  let x = 0;
  let y = 0;
  for (const e of list) {
    x += e.x;
    y += e.y;
  }
  return { x: x / list.length, y: y / list.length };
}

// ---------------------------------------------------------------------------
// AI
// ---------------------------------------------------------------------------

export class RussiaAI {
  /**
   * @param {string} countryId
   * @param {{aggression:number, expandPriority:number, preferredUnits:string[], attackWhenArmyValue:number}} personality
   * @param {'easy'|'normal'|'hard'} [difficulty='normal']
   */
  constructor(countryId, personality, difficulty = 'normal') {
    this.countryId = countryId;
    this.personality = personality ?? config.aiPersonality;
    this.level = DIFFICULTY[difficulty] ?? DIFFICULTY.normal;
    /** "binoTuri:tx,ty" → BUILD yuborilgan tik (qayta-qayta yubormaslik uchun). */
    this.buildSent = new Map();
    /** quduq id → shu quduqqa yuborilgan birlik id'lari. */
    this.wellSquads = new Map();
    this.attacking = false;
    this.attackStartValue = 0;
    this.lastAttackTick = -Infinity;
  }

  /** Har tik chaqiriladi; qaror faqat har decisionTicks da. */
  onTick(view) {
    if (!view?.me?.alive) return [];
    if (view.tick % this.level.decisionTicks !== 0) return [];
    const s = this.readState(view);
    if (!s.hq) return [];
    const cmds = [];
    this.planBuildings(view, s, cmds);
    this.planProduction(view, s, cmds);
    this.planAbility(view, s, cmds);
    this.planArmy(view, s, cmds);
    return cmds;
  }

  /** View'dan kerakli ro'yxatlar. */
  readState(view) {
    const id = this.countryId;
    const myUnits = [];
    const myBuildings = [];
    const enemyUnits = [];
    const enemyBuildings = [];
    for (const e of view.entities) {
      if (e.hp <= 0) continue;
      const mine = e.owner === id;
      if (e.kind === 'unit') (mine ? myUnits : enemyUnits).push(e);
      else (mine ? myBuildings : enemyBuildings).push(e);
    }
    myUnits.sort((a, b) => a.id - b.id);
    const hq = myBuildings.find((b) => b.type === 'hq') ?? null;
    const queued = myBuildings.reduce((n, b) => n + (b.queue?.length ?? 0), 0);
    return {
      myUnits, myBuildings, enemyUnits, enemyBuildings, hq,
      money: view.me.money,
      queued,
      rally: this.rallyPoint(view),
    };
  }

  /** Yig'ilish nuqtasi: zonaning markazga qaragan burchagi yaqinida (mahalliy koordinatadan). */
  rallyPoint(view) {
    const l = BASE_SIZE - 1 - AI_TUNING.RALLY_LOCAL;
    const { tx, ty } = view.grid.localToMap(this.countryId, l, l);
    return view.grid.tileToWorld(tx, ty);
  }

  // --- 1) Qurilish -------------------------------------------------------

  planBuildings(view, s, cmds) {
    let money = s.money;
    // Rejadagi har joy: o'sha turdagi o'z binomiz shu joyda bo'lsa — tayyor
    for (const slot of BUILD_PLAN) {
      const st = BUILDING_STATS[slot.type];
      const { tx, ty } = view.grid.localToMap(this.countryId, slot.tx, slot.ty, st.w, st.h);
      const built = s.myBuildings.some((b) => b.type === slot.type && b.tx === tx && b.ty === ty);
      if (built) continue;
      // Navbatdagi bino: puli yetmasa — kutamiz (keyingi binolarga o'tib ketmaymiz: tartib muhim)
      if (money < st.cost) return;
      if (this.trySend(view, slot.type, tx, ty, st, cmds)) money -= st.cost;
      return; // bir qarorda bitta bino
    }
    // Hamma binolar tayyor: ortiqcha pulga qal'a devorlari
    if (money - AI_TUNING.WALL_MONEY_RESERVE < BUILDING_STATS.wall.cost) return;
    let sent = 0;
    for (const [lx, ly] of base.walls) {
      if (sent >= AI_TUNING.WALLS_PER_DECISION) break;
      const { tx, ty } = view.grid.localToMap(this.countryId, lx, ly);
      if (!view.grid.passable(tx, ty)) continue; // allaqachon devor (yoki boshqa narsa) bor
      if (this.trySend(view, 'wall', tx, ty, BUILDING_STATS.wall, cmds)) sent += 1;
    }
  }

  /** BUILD yuboradi (joy bo'sh va yaqinda yuborilmagan bo'lsa). */
  trySend(view, type, tx, ty, st, cmds) {
    const key = `${type}:${tx},${ty}`;
    const last = this.buildSent.get(key);
    if (last !== undefined && view.tick - last < AI_TUNING.BUILD_RETRY_TICKS) return false;
    if (!view.grid.isAreaFree(tx, ty, st.w, st.h)) return false;
    this.buildSent.set(key, view.tick);
    cmds.push({ type: 'BUILD', buildingType: type, tx, ty });
    return true;
  }

  // --- 2) Ishlab chiqarish ----------------------------------------------

  planProduction(view, s, cmds) {
    let money = s.money;
    let total = s.myUnits.length + s.queued;
    // Hozirgi tarkib (navbatdagilar ham)
    const have = { infantry: 0, tank: 0, artillery: 0, special: 0 };
    for (const u of s.myUnits) have[u.type] = (have[u.type] ?? 0) + 1;
    for (const b of s.myBuildings) for (const q of b.queue ?? []) have[q] = (have[q] ?? 0) + 1; // navbat: ['tank', ...]

    const producers = s.myBuildings
      .filter((b) => b.completed && BUILDING_STATS[b.type]?.produces?.length)
      .sort((a, b) => a.id - b.id);
    for (const b of producers) {
      if (total >= UNIT_CAP) return;
      const queueLen = b.queue?.length ?? 0;
      if (queueLen >= Math.min(AI_TUNING.QUEUE_TARGET, PRODUCTION_QUEUE_MAX)) continue;
      const type = this.pickUnit(b.type, have, total);
      if (!type) continue;
      const cost = estimateCost(type);
      if (money < cost) continue;
      cmds.push({ type: 'PRODUCE', buildingId: b.id, unitType: type });
      money -= cost;
      have[type] += 1;
      total += 1;
    }
  }

  /** Shu bino chiqara oladigan turlardan kerakli tarkibga eng ko'p yetishmayotgani. */
  pickUnit(buildingType, have, total) {
    let best = null;
    let bestGap = -Infinity;
    for (const [type, share] of Object.entries(ARMY_MIX)) {
      if (producedAt(type) !== buildingType) continue;
      const gap = share * (total + 1) - have[type];
      if (gap > bestGap) {
        best = type;
        bestGap = gap;
      }
    }
    return best;
  }

  // --- 3) Muzlatish -----------------------------------------------------

  planAbility(view, s, cmds) {
    const ability = config.ability;
    if (!ability || ability.type !== 'freeze' || (view.me.abilityCooldown ?? 0) > 0) return;
    if (!s.enemyUnits.length || !s.myUnits.length) return;
    const r = ability.radius * TILE_SIZE;
    const near = AI_TUNING.FREEZE_NEAR_ARMY_TILES * TILE_SIZE;
    let best = null;
    let bestCount = 0;
    for (const e of s.enemyUnits) {
      if (!s.myUnits.some((u) => dist(u.x, u.y, e.x, e.y) <= near)) continue;
      const count = s.enemyUnits.filter((o) => dist(o.x, o.y, e.x, e.y) <= r).length;
      if (count > bestCount) {
        best = e;
        bestCount = count;
      }
    }
    if (best && bestCount >= AI_TUNING.FREEZE_MIN_TARGETS) cmds.push({ type: 'ABILITY', x: best.x, y: best.y });
  }

  // --- 4-5) Qo'shin: quduqlar, mudofaa, hujum ---------------------------

  planArmy(view, s, cmds) {
    const free = this.updateWellSquads(view, s, cmds);
    const freeUnits = s.myUnits.filter((u) => free.has(u.id));

    // Mudofaa: shtab yonidagi dushman hamma narsadan muhim
    const defR = AI_TUNING.DEFENSE_RADIUS_TILES * TILE_SIZE;
    const threats = s.enemyUnits.filter((e) => dist(e.x, e.y, s.hq.x, s.hq.y) <= defR);
    if (threats.length) {
      const c = centroid(threats);
      if (freeUnits.length) cmds.push({ type: 'ATTACK_MOVE', unitIds: freeUnits.map((u) => u.id), x: c.x, y: c.y });
      return;
    }

    const armyValue = view.me.armyValue ?? 0;
    const threshold = this.personality.attackWhenArmyValue * this.level.attackFactor;
    if (!this.attacking && armyValue >= threshold) {
      this.attacking = true;
      this.attackStartValue = armyValue;
      this.lastAttackTick = -Infinity;
    }
    if (this.attacking && armyValue < this.attackStartValue * AI_TUNING.RETREAT_RATIO) {
      // Chekinish: qo'shin saqlanib qolsin, yig'ilish nuqtasida qayta to'planadi
      this.attacking = false;
      if (freeUnits.length) cmds.push({ type: 'MOVE', unitIds: freeUnits.map((u) => u.id), x: s.rally.x, y: s.rally.y });
      return;
    }

    if (this.attacking) {
      if (view.tick - this.lastAttackTick < AI_TUNING.ATTACK_REISSUE_TICKS) return;
      const target = this.attackTarget(view, s);
      if (!target) {
        this.attacking = false;
        return;
      }
      this.lastAttackTick = view.tick;
      this.sendAttack(s, freeUnits, target, cmds);
      return;
    }

    // Tinchlik: bo'sh birliklar yig'ilish nuqtasiga
    const regroup = AI_TUNING.REGROUP_TILES * TILE_SIZE;
    const idle = freeUnits.filter((u) => !u.order && dist(u.x, u.y, s.rally.x, s.rally.y) > regroup);
    if (idle.length) cmds.push({ type: 'MOVE', unitIds: idle.map((u) => u.id), x: s.rally.x, y: s.rally.y });
  }

  /**
   * Quduq guruhlari: o'lganlarni chiqaradi, egallangan quduq guruhini bo'shatadi,
   * yangi begona quduqlarga bo'sh piyodadan guruh yuboradi. Qaytaradi: guruhga kirmagan birliklar id'lari.
   */
  updateWellSquads(view, s, cmds) {
    const alive = new Set(s.myUnits.map((u) => u.id));
    for (const [wellId, ids] of this.wellSquads) {
      const well = view.wells.find((w) => w.id === wellId);
      const left = ids.filter((id) => alive.has(id));
      if (!well || well.owner === this.countryId || !left.length) this.wellSquads.delete(wellId);
      else this.wellSquads.set(wellId, left);
    }
    const busy = new Set([...this.wellSquads.values()].flat());
    const maxSquads = Math.round(this.personality.expandPriority * AI_TUNING.MAX_WELL_SQUADS);
    if (!this.attacking && this.wellSquads.size < maxSquads) {
      const targets = view.wells
        .filter((w) => w.owner !== this.countryId && !this.wellSquads.has(w.id))
        .map((w) => ({ w, p: view.grid.tileToWorld(w.tx, w.ty) }))
        .sort((a, b) => dist(a.p.x, a.p.y, s.hq.x, s.hq.y) - dist(b.p.x, b.p.y, s.hq.x, s.hq.y) || a.w.id - b.w.id);
      for (const { w, p } of targets) {
        if (this.wellSquads.size >= maxSquads) break;
        const squad = s.myUnits
          .filter((u) => u.type === 'infantry' && !busy.has(u.id))
          .slice(0, AI_TUNING.WELL_SQUAD_SIZE);
        if (squad.length < AI_TUNING.WELL_SQUAD_SIZE) break;
        const ids = squad.map((u) => u.id);
        for (const id of ids) busy.add(id);
        this.wellSquads.set(w.id, ids);
        cmds.push({ type: 'ATTACK_MOVE', unitIds: ids, x: p.x, y: p.y });
      }
    }
    return new Set(s.myUnits.filter((u) => !busy.has(u.id)).map((u) => u.id));
  }

  /** Hujum nishoni: ko'ringan dushman binosi (eng yaqini), bo'lmasa — eng yaqin tirik dushman shtabi joyi. */
  attackTarget(view, s) {
    if (s.enemyBuildings.length) {
      let best = null;
      for (const b of s.enemyBuildings) {
        if (!best || dist(b.x, b.y, s.hq.x, s.hq.y) < dist(best.x, best.y, s.hq.x, s.hq.y)) best = b;
      }
      return { x: best.x, y: best.y };
    }
    let best = null;
    for (const [id, c] of Object.entries(view.countries)) {
      if (id === this.countryId || !c.alive) continue;
      const o = view.grid.baseOrigin(id);
      const p = view.grid.tileToWorld(o.tx + BASE_SIZE / 2, o.ty + BASE_SIZE / 2);
      if (!best || dist(p.x, p.y, s.hq.x, s.hq.y) < dist(best.x, best.y, s.hq.x, s.hq.y)) best = p;
    }
    return best;
  }

  /** Oldingi saf nishonga, orqa saf (artilleriya, raketa) oldingi safdan BACKLINE_TILES orqada. */
  sendAttack(s, units, target, cmds) {
    if (!units.length) return;
    const front = units.filter((u) => FRONT_TYPES.has(u.type));
    const back = units.filter((u) => !FRONT_TYPES.has(u.type));
    if (front.length) cmds.push({ type: 'ATTACK_MOVE', unitIds: front.map((u) => u.id), x: target.x, y: target.y });
    if (!back.length) return;
    const from = front.length ? centroid(front) : s.rally;
    const dx = target.x - from.x;
    const dy = target.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    const backOff = AI_TUNING.BACKLINE_TILES * TILE_SIZE;
    const bx = target.x - (dx / len) * backOff;
    const by = target.y - (dy / len) * backOff;
    cmds.push({ type: 'ATTACK_MOVE', unitIds: back.map((u) => u.id), x: bx, y: by });
  }
}

/** zona.js uchun: (countryId, personality, difficulty) → AI. */
export function createRussiaAI(countryId, personality, difficulty) {
  return new RussiaAI(countryId, personality, difficulty);
}
