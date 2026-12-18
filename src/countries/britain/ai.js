// ai.js — Britaniyaning o'z AI'si (egasi: Salohiddin). zona.js → createAI orqali ulanadi (CONTRACTS §9.4, §8.4).
//
// Uslub "TEZ VA AYYOR" (docs/tz/salohiddin.md):
//   1) KUCHLI IQTISOD — har ta'minot markaziga 3 ta yig'uvchi (standart 2), zavoddan keyin darhol 2-markaz
//      (ombor tugashini kutmaydi), har quduqqa 2 ta piyoda (tezroq egallaydi va ushlab turadi).
//   2) REYD — 3 ta "Chaqmoq" dushmanning ta'minot omboriga yashirincha boradi va uning yig'uvchi/quruvchilarini
//      otadi (dushman puli kamayadi). Shikastlansa — uyga qaytadi.
//   3) AYYOR HUJUM — asosiy to'lqin avval ORQA ESHIK, keyin QANOT, oxirida markaz yo'lidan kiradi; kirishda
//      kamuflyaj (qo'shin ko'rinmas bo'lib minoralar yonidan o'tadi).
//
// Qonun qoidalari (06-ai-taktika) umumiy AI bilan BIR XIL: 2 s qurish sikli, 30 s qayta qurish, xavfsiz joy 10 plitka,
// kengayish formulasi, dushman 5 s da baholanadi, nishon usuli qiyinlik bo'yicha, pul 400 dan oshsa sarflanadi.
// Qiyinlik pul/jon/zarar bermaydi. Math.random yo'q — tasodif faqat urug'li Rng (turnir har safar bir xil).
// Import: faqat o'z papkasi, constants.js va Rng.js (CONTRACTS §9). Shuning uchun yadrodagi kichik yordamchilar
// (joy tekshiruvi, zinapoya, masofa) shu yerda qayta yozilgan — qoidasi yadrodagi bilan aynan bir xil.
import {
  AI, AI_DIFFICULTIES, TILE_SIZE, TICKS_PER_SECOND, MAP_PX, BASE_SIZE, BUILDING_STATS, UNIT_STATS,
  PRODUCTION_QUEUE_MAX, UNIT_CAP, COUNTRY_IDS, WORKER_TYPES, SUPPLY_CENTER_GAP, BASE_WALLS, TERRAIN, FOG, BALANCE,
} from '../../sim/core/constants.js';
// Q3/Q4 dagi yangi narsalar (tadqiqot) hali hamma versiyada yo'q: nomli import xato beradi, shuning uchun to'plam
// sifatida o'qiymiz — bor bo'lsa ishlatiladi, yo'q bo'lsa AI eski qoida bilan o'ynayveradi (qonun 07: hech kim kutmaydi).
import * as K from '../../sim/core/constants.js';
import { Rng } from '../../sim/core/Rng.js';
import base from './base.js';

/** Yuqori pog'ona binolari (qonun 03, 1-band; Q4): yadroda bo'lsa — rejaga qo'shiladi. */
const UPPER_TIER = Object.freeze(['techCenter', 'incomeBuilding', 'superweapon']);
/** Tadqiqot tartibi (qonun 03, 3-band): "egallash"dan keyin — kuchli o'q, zirh, tajriba. */
const RESEARCH_ORDER = Object.freeze(['ammunition', 'composite', 'training']);

/**
 * Birlik turi ochiqmi (qonun 03, 2-band: masalan artilleriya — texnologiya markazi). Talab — qurib bo'lingan o'z binosi.
 * @param {object} [stats=UNIT_STATS] — test uchun
 */
export function unitUnlocked(view, owner, type, stats = UNIT_STATS) {
  const reqs = stats[type]?.requires ?? [];
  if (reqs.length === 0) return true;
  const have = new Set();
  for (const e of view.entities) {
    if (e.kind === 'building' && e.owner === owner && e.completed && e.hp > 0) have.add(e.type);
  }
  return reqs.every((r) => have.has(r));
}

// ---------------------------------------------------------------------------
// Britaniya AI'sining o'z uslub raqamlari (qoida emas — uslub; qoidalar constants.js → AI)
// ---------------------------------------------------------------------------

export const BRITAIN_AI = Object.freeze({
  THINK_SECONDS: 1, // ishlab chiqarish, qo'shin, reyd va qobiliyat qarorlari shu oraliqda
  QUEUE_TARGET: 2, // har bino navbatida odatda shuncha birlik (pul MONEY_FLOAT dan oshsa — to'liq navbat)
  BUILDERS: 2, // quruvchilar soni
  COLLECTORS_PER_CENTER: 3, // IQTISOD: har markazga 3 yig'uvchi (standart AI — 2)
  EARLY_SECOND_CENTER: true, // IQTISOD: zavod qurilgach 2-markazni ombor tugashini kutmay quradi
  EXPAND_SUPPLY_TILES: 12, // eng yaqin qutili ombor markazlardan shundan uzoq bo'lsa — uning yoniga yangi markaz
  WELL_GUARDS: 2, // IQTISOD: har nishondagi quduqqa 2 ta piyoda (standart — 1)
  FACTORY_CYCLE: Object.freeze(['special', 'tank', 'special', 'tank', 'artillery']), // zavod navbati aylanmasi
  RALLY_DISTANCE: 4, // plitka: yig'ilish nuqtasi shtabdan xarita markazi tomonga
  RETREAT_RATIO: 0.3, // UR-QOCH: qo'shin qiymati to'lqin boshidagining shu ulushidan tushsa — orqaga (qo'shinni asraymiz)
  HOME_RECALL_THREATS: 8, // hujum paytida bazaga shuncha dushman jangchisi kelsa — qo'shin uyga, mudofaaga
  ENGAGE_RADIUS: 8, // plitka: birlik atrofidagi ko'rinib turgan dushmanga nishon beriladi
  GATHER_RADIUS: 5, // plitka: to'planish nuqtasida "yig'ilgan" hisoblanadi
  ENTRY_RADIUS: 4, // plitka: kirish nuqtasiga shuncha yaqin kelsa — bazaga kirgan
  PLACE_MARGIN: 1, // plitka: avtomatik joylangan bino atrofida bo'sh joy (yo'l yopilmasin)
  // REYD (ayyor): "Chaqmoq"lar dushmanning yaqindagi kengayish markazini va yig'uvchilarini ovlaydi
  RAID_SIZE: 3, // reyd guruhi — shuncha "Chaqmoq"
  RAID_MAX_TILES: 90, // nishon (dushman ta'minot markazi) shtabimizdan shu radiusda bo'lsa
  RAID_ARRIVE_TILES: 7, // nishonga shuncha yaqin kelsa — "yetib keldi", ov boshlanadi
  RAID_SCAN_TILES: 9, // ov radiusi (nishon atrofida)
  RAID_LINGER_SECONDS: 20, // shuncha vaqt o'lja ko'rinmasa — keyingi nishonga
  RAID_HP_RETREAT: 0.45, // guruh joni shu ulushdan tushsa — uyga
  RAID_COOLDOWN_SECONDS: 30, // reyd tugagach keyingisigacha
  RAID_RECALL_THREATS: 12, // bazaga shuncha dushman jangchisi kelsa — reyd qaytariladi (faqat katta hujumda)
});

/** Soniya → tik. */
const ticks = (seconds) => Math.max(1, Math.round(seconds * TICKS_PER_SECOND));
/** Ikki nuqta orasidagi masofa, plitka. */
const tilesBetween = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by) / TILE_SIZE;
/** Nuqtadan entity'gacha masofa, piksel (bino — to'rtburchak chetigacha). Yadrodagi distanceTo bilan bir xil. */
function distanceTo(x, y, t) {
  if (t.kind === 'building' || t.w !== undefined) {
    const left = t.tx * TILE_SIZE;
    const top = t.ty * TILE_SIZE;
    const dx = Math.max(left - x, 0, x - (left + t.w * TILE_SIZE));
    const dy = Math.max(top - y, 0, y - (top + t.h * TILE_SIZE));
    return Math.hypot(dx, dy);
  }
  return Math.hypot(t.x - x, t.y - y);
}
/** Nuqtadan to'rtburchakkacha (plitkada berilgan) masofa, plitka. */
const tilesToRect = (x, y, r) => distanceTo(x, y, { kind: 'building', tx: r.tx, ty: r.ty, w: r.w, h: r.h }) / TILE_SIZE;
/** Ikki to'rtburchak ustma-ust tushadimi (plitka). */
const overlaps = (a, b) => a.tx < b.tx + b.w && b.tx < a.tx + a.w && a.ty < b.ty + b.h && b.ty < a.ty + a.h;
/** Ikki to'rtburchak orasidagi bo'shliq, plitka (yadrodagi rectGap bilan bir xil). */
function rectGap(a, b) {
  const dx = Math.max(a.tx - (b.tx + b.w), 0, b.tx - (a.tx + a.w));
  const dy = Math.max(a.ty - (b.ty + b.h), 0, b.ty - (a.ty + a.h));
  return Math.hypot(dx, dy);
}
/** Guruh markazi. */
const centroid = (units) => ({
  x: units.reduce((s, u) => s + u.x, 0) / units.length,
  y: units.reduce((s, u) => s + u.y, 0) / units.length,
});
/** Matndan butun son urug'. */
function seedOf(text) {
  let h = 11;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/**
 * Joy qoidaga mosmi (quruvchi, talab va puldan tashqari) — yadrodagi placementProblem bilan bir xil qoida
 * (qonun 01, 3-band): xaritada, bo'sh, ko'prik emas, ko'rilgan, ta'minot markazi ombordan uzoq. Port bu AI'da qurilmaydi.
 */
export function canPlace(view, type, tx, ty) {
  const s = BUILDING_STATS[type];
  const grid = view.grid;
  if (!s || type === 'port') return false;
  if (!grid.inBounds(tx, ty) || !grid.inBounds(tx + s.w - 1, ty + s.h - 1)) return false;
  if (!grid.isAreaFree(tx, ty, s.w, s.h)) return false;
  for (let y = ty; y < ty + s.h; y++) {
    for (let x = tx; x < tx + s.w; x++) {
      if (grid.terrainAt(x, y) === TERRAIN.BRIDGE) return false;
      if (view.fog && view.fog[y * grid.width + x] === FOG.HIDDEN) return false;
    }
  }
  if (type === 'supplyCenter') {
    const area = { tx, ty, w: s.w, h: s.h };
    for (const sp of view.supplies ?? []) if (rectGap(area, sp) < SUPPLY_CENTER_GAP) return false;
  }
  return true;
}

/** Bino zinapoyasi ochiqmi (qonun 03, 1- va 9-band): talab qilingan binolar qurib bo'lingan, chegara to'lmagan. */
export function isUnlocked(view, owner, type) {
  const s = BUILDING_STATS[type];
  if (!s) return false;
  const have = new Set();
  let count = 0;
  for (const e of view.entities) {
    if (e.kind !== 'building' || e.owner !== owner || e.hp <= 0) continue;
    if (e.type === type) count += 1;
    if (e.completed) have.add(e.type);
  }
  if ((s.requires ?? []).some((r) => !have.has(r))) return false;
  return s.limit === undefined || count < s.limit;
}

export class BritainAI {
  /**
   * @param {string} countryId
   * @param {object} personality — config.aiPersonality
   * @param {'easy'|'normal'|'hard'} [difficulty='normal']
   */
  constructor(countryId, personality, difficulty = 'normal') {
    this.countryId = countryId;
    this.personality = personality ?? {};
    this.difficulty = AI_DIFFICULTIES.includes(difficulty) ? difficulty : 'normal';
    this.targeting = AI.TARGETING[this.difficulty];
    this.rng = new Rng(seedOf(`${countryId}:${this.difficulty}:britain`));

    this.buildPlan = null;
    this.slotSeen = new Set();
    this.slotGoneAt = new Map();
    this.reserve = 0;
    this.typeCursor = new Map();
    this.wellGuards = new Map(); // birlik id → quduq id
    this.raiders = new Set(); // reyd guruhidagi birlik id'lari
    this.raid = null; // {enemyId, target:{x,y,supplyId}, arrived, lastPreyTick, triedSupplies:Set}
    this.nextRaidTick = 0;
    this.enemy = null;
    this.phase = 'idle'; // idle → gathering → attacking
    this.wave = 0;
    this.route = null;
    this.routeEnemy = null;
    this.gatherSince = 0;
    this.waveStartValue = 0; // to'lqin boshidagi qo'shin qiymati (chekinish uchun)
    this.nextBuildTick = 0;
    this.nextThinkTick = 0;
    this.nextEnemyTick = 0;
    this.specialCost = null; // "Chaqmoq" narxi — birinchisi chiqqanda aniq bilinadi
    this.hqSpot = null;
  }

  onTick(view) {
    if (!view?.me?.alive) return [];
    const ctx = this.readView(view);
    if (!ctx.home) return [];
    if (ctx.hq && !this.hqSpot) this.hqSpot = { tx: ctx.home.tx, ty: ctx.home.ty };
    const cmds = [];
    if (view.tick >= this.nextBuildTick) {
      this.nextBuildTick = view.tick + ticks(AI.BUILD_PASS_SECONDS);
      this.buildPass(view, ctx, cmds);
    }
    if (view.tick >= this.nextThinkTick) {
      this.nextThinkTick = view.tick + ticks(BRITAIN_AI.THINK_SECONDS);
      if (view.tick >= this.nextEnemyTick) {
        this.nextEnemyTick = view.tick + ticks(AI.ENEMY_REASSESS_SECONDS);
        this.chooseEnemy(view);
      }
      this.produce(view, ctx, cmds);
      this.research(view, ctx, cmds);
      this.captureWells(view, ctx, cmds);
      this.commandRaid(view, ctx, cmds);
      this.commandArmy(view, ctx, cmds);
      this.useAbility(view, ctx, cmds);
      this.fireSuperweapon(view, ctx, cmds);
    } else if (ctx.money > AI.MONEY_FLOAT) {
      // Qonun 06, 10-band: pul MONEY_FLOAT dan oshsa — kutmasdan sarflaymiz (birlik o'lib, o'rin bo'shagan bo'lishi mumkin)
      this.produce(view, ctx, cmds);
    }
    return cmds;
  }

  // -------------------------------------------------------------------------
  // Ko'rinish (view) dan kerakli ro'yxatlar
  // -------------------------------------------------------------------------

  readView(view) {
    const me = this.countryId;
    const ownUnits = [];
    const ownBuildings = [];
    const enemies = [];
    const builders = [];
    const collectors = [];
    const ships = [];
    for (const e of view.entities) {
      if (e.owner === me) {
        if (e.kind === 'building') ownBuildings.push(e);
        else if (e.type === 'builder') builders.push(e);
        else if (e.type === 'collector') collectors.push(e);
        else if (e.naval) ships.push(e);
        else ownUnits.push(e);
      } else if (e.hp > 0 && !(e.effects?.hidden?.untilTick > view.tick)) enemies.push(e); // ko'rinmasni nishon qilmaymiz
    }
    // "Chaqmoq" narxini birinchi chiqqanidan bilib olamiz (taxmin emas)
    const special = ownUnits.find((u) => u.type === 'special');
    if (special?.cost) this.specialCost = special.cost;
    const hq = ownBuildings.find((b) => b.type === 'hq') ?? null;
    const home = hq ?? ownBuildings.find((b) => b.type !== 'wall') ?? null;
    const enemyFighters = enemies.filter((e) => e.kind === 'unit' && e.damage > 0);
    const threats = enemyFighters.filter((e) => ownBuildings.some((b) => tilesToRect(e.x, e.y, b) <= AI.SAFE_RADIUS));
    return { ownUnits, ownBuildings, builders, collectors, ships, enemies, enemyFighters, threats, hq, home, money: view.me.money };
  }

  // -------------------------------------------------------------------------
  // Qurilish (qonun 06, 1–2-band; 01, 13-band; 03, 1-band)
  // -------------------------------------------------------------------------

  /**
   * Qurish ro'yxati: energiya → ta'minot markazi → base.js tartibi ("Qal'a": kazarma, minora, zavod, minora).
   * Har binodan oldin talabi va energiyasi yetmasa — stansiya avtomatik qo'shiladi.
   */
  plan(view) {
    if (this.buildPlan) return this.buildPlan;
    const grid = view.grid;
    const me = this.countryId;
    const out = [];
    const power = { produced: 0, used: 0 };
    const nth = (type) => out.filter((s) => s.type === type).length + 1;
    const push = (slot) => {
      const s = BUILDING_STATS[slot.type];
      for (const req of s.requires ?? []) if (!out.some((x) => x.type === req)) push({ type: req, auto: true });
      if (s.power < 0 && power.used - s.power > power.produced) push({ type: 'powerPlant', auto: true });
      if (s.power > 0) power.produced += s.power;
      else power.used -= s.power;
      out.push({ ...slot, w: s.w, h: s.h, ...(slot.auto ? { nth: nth(slot.type) } : {}) });
    };
    const at = (type, lx, ly) => {
      const s = BUILDING_STATS[type];
      if (s) push({ type, ...grid.localToMap(me, lx, ly, s.w, s.h) });
    };
    push({ type: 'powerPlant', auto: true });
    push({ type: 'supplyCenter', auto: true });
    for (const b of base.buildings) if (b.type !== 'hq') at(b.type, b.tx, b.ty);
    for (const type of ['barracks', 'factory']) if (!out.some((s) => s.type === type)) push({ type, auto: true });
    // Q4: texnologiya markazi (artilleriyani ochadi), daromad binosi (ko'proq pul), strategik qurol — yadroda bo'lsa
    for (const type of UPPER_TIER) if (BUILDING_STATS[type] && !out.some((s) => s.type === type)) push({ type, auto: true });
    if (BASE_WALLS) for (const [lx, ly] of base.walls ?? []) at('wall', lx, ly);
    this.buildPlan = out;
    return out;
  }

  buildPass(view, ctx, cmds) {
    const tick = view.tick;
    this.reserve = 0;
    const idle = ctx.builders.filter((u) => !u.task);
    // Avval chala qolgan binolar (qonun 01, 5-band)
    for (const b of ctx.ownBuildings) {
      if (b.completed || idle.length === 0) continue;
      if (ctx.builders.some((u) => u.task?.buildingId === b.id)) continue;
      cmds.push({ type: 'REPAIR', buildingId: b.id, builderId: idle.shift().id });
    }
    if (idle.length === 0) return;
    const builder = idle[0];
    if (!ctx.hq) {
      this.rebuildHq(view, ctx, cmds, builder);
      return;
    }
    for (const slot of this.plan(view)) {
      let place = slot;
      if (slot.auto) {
        if (ctx.ownBuildings.filter((b) => b.type === slot.type).length >= slot.nth) continue;
        if (!isUnlocked(view, this.countryId, slot.type)) {
          // Talabi qurilayotgan bo'lsa — pulni shunga saqlaymiz (qonun 06, 9-band)
          const reqs = BUILDING_STATS[slot.type].requires ?? [];
          if (reqs.length && reqs.every((r) => ctx.ownBuildings.some((b) => b.type === r))) {
            this.reserve = BUILDING_STATS[slot.type].cost;
            return;
          }
          continue;
        }
        place = this.findSpot(view, ctx, slot.type);
        if (!place) continue;
      } else {
        const key = `${slot.type}:${slot.tx}:${slot.ty}`;
        const present = ctx.ownBuildings.some((b) => b.type === slot.type && b.tx === slot.tx && b.ty === slot.ty);
        if (present) {
          this.slotSeen.add(key);
          this.slotGoneAt.delete(key);
          continue;
        }
        if (this.slotSeen.has(key)) {
          if (!this.slotGoneAt.has(key)) this.slotGoneAt.set(key, tick);
          if (tick - this.slotGoneAt.get(key) < ticks(AI.REBUILD_DELAY_SECONDS)) continue;
        }
        if (!canPlace(view, slot.type, slot.tx, slot.ty)) continue;
        if (!isUnlocked(view, this.countryId, slot.type)) continue;
      }
      if (!this.isSafe(ctx, place)) continue;
      const cost = BUILDING_STATS[slot.type].cost;
      if (ctx.money < cost) {
        this.reserve = cost;
        return;
      }
      cmds.push({ type: 'BUILD', buildingType: slot.type, tx: place.tx, ty: place.ty, builderId: builder.id });
      ctx.money -= cost;
      return;
    }
    // Ro'yxat tugadi: avval iqtisod (2-markaz / kengayish), keyin ortiqcha pulga qo'shimcha zavod/kazarma
    if (this.expand(view, ctx, cmds, builder)) return;
    if (ctx.money > AI.MONEY_FLOAT) this.buildExtra(view, ctx, cmds, builder);
  }

  /** Pul MONEY_FLOAT dan ko'p — kami bor turdan qo'shimcha ishlab chiqaruvchi bino (qonun 06, 10-band). */
  buildExtra(view, ctx, cmds, builder) {
    const count = (type) => ctx.ownBuildings.filter((b) => b.type === type).length;
    const types = ['factory', 'barracks'].filter((t) => isUnlocked(view, this.countryId, t))
      .sort((a, b) => count(a) - count(b));
    const { produced, used } = view.me.power ?? { produced: 0, used: 0 };
    const need = Math.max(0, ...types.map((t) => -BUILDING_STATS[t].power));
    if (used + need > produced) types.unshift('powerPlant');
    for (const type of types) {
      const place = this.findSpot(view, ctx, type, true);
      if (!place) continue;
      cmds.push({ type: 'BUILD', buildingType: type, tx: place.tx, ty: place.ty, builderId: builder.id });
      ctx.money -= BUILDING_STATS[type].cost;
      return true;
    }
    return false;
  }

  /**
   * IQTISOD (qonun 01, 7-band; 06, 3-band): yangi ta'minot markazi.
   *  - uy ombori tugagan bo'lsa (eng yaqin qutili ombor markazlardan uzoq) — o'sha ombor yoniga (standart qoida);
   *  - Britaniya: zavod qurilgach, 2-markaz kutmasdan — bazaga eng yaqin, hali band bo'lmagan xavfsiz omborga.
   * @returns {boolean} buyruq berildi yoki pul yig'ilyapti
   */
  expand(view, ctx, cmds, builder) {
    const centers = ctx.ownBuildings.filter((b) => b.type === 'supplyCenter');
    if (centers.length === 0 || centers.some((b) => !b.completed)) return false;
    const served = (s) => centers.some((c) => tilesToRect(c.x, c.y, s) <= BRITAIN_AI.EXPAND_SUPPLY_TILES);
    const candidates = (view.supplies ?? [])
      .filter((s) => s.boxes > 0 && !served(s) && !this.tooRisky(view, s))
      .sort((a, b) => tilesToRect(ctx.home.x, ctx.home.y, a) - tilesToRect(ctx.home.x, ctx.home.y, b) || a.id - b.id);
    const homeEmpty = !(view.supplies ?? []).some((s) => s.boxes > 0 && served(s));
    const early = BRITAIN_AI.EARLY_SECOND_CENTER && centers.length < 2
      && ctx.ownBuildings.some((b) => b.type === 'factory' && b.completed);
    if (!homeEmpty && !early) return false;
    const supply = candidates[0];
    if (!supply) return false;
    const { produced, used } = view.me.power ?? { produced: 0, used: 0 };
    if (used - BUILDING_STATS.supplyCenter.power > produced) return this.buildExtraPower(view, ctx, cmds, builder);
    const cost = BUILDING_STATS.supplyCenter.cost;
    if (ctx.money < cost) {
      this.reserve = cost;
      return true;
    }
    const place = this.spotNearSupply(view, supply);
    if (!place || !this.isSafe(ctx, place)) return false;
    cmds.push({ type: 'BUILD', buildingType: 'supplyCenter', tx: place.tx, ty: place.ty, builderId: builder.id });
    ctx.money -= cost;
    return true;
  }

  /** Shtab yo'q: eski joyida (bo'lmasa xavfsiz joyda) qayta qurish (qonun 03, 10-band). */
  rebuildHq(view, ctx, cmds, builder) {
    const cost = BUILDING_STATS.hq.cost;
    if (ctx.money < cost) {
      this.reserve = cost;
      return;
    }
    const spot = this.hqSpot && canPlace(view, 'hq', this.hqSpot.tx, this.hqSpot.ty)
      ? this.hqSpot
      : this.findSpot(view, ctx, 'hq', true);
    if (!spot) return;
    cmds.push({ type: 'BUILD', buildingType: 'hq', tx: spot.tx, ty: spot.ty, builderId: builder.id });
    ctx.money -= cost;
  }

  buildExtraPower(view, ctx, cmds, builder) {
    const cost = BUILDING_STATS.powerPlant.cost;
    if (ctx.money < cost) {
      this.reserve = cost;
      return true;
    }
    const place = this.findSpot(view, ctx, 'powerPlant', true);
    if (!place) return false;
    cmds.push({ type: 'BUILD', buildingType: 'powerPlant', tx: place.tx, ty: place.ty, builderId: builder.id });
    ctx.money -= cost;
    return true;
  }

  /** Qutisi bor, (x, y) ga eng yaqin ombor. */
  nearestSupply(view, x, y) {
    let best = null;
    let bestD = Infinity;
    for (const s of view.supplies ?? []) {
      if (s.boxes <= 0) continue;
      const d = tilesToRect(x, y, s);
      if (d < bestD) {
        best = s;
        bestD = d;
      }
    }
    return best;
  }

  /** Ombor dushman bazasiga o'zimizdan yaqinroqmi (kengayish formulasi, qonun 06, 3-band). */
  tooRisky(view, supply) {
    const cx = (supply.tx + supply.w / 2) * TILE_SIZE;
    const cy = (supply.ty + supply.h / 2) * TILE_SIZE;
    const o = view.grid.baseOrigin(this.countryId);
    const dOwn = tilesBetween(cx, cy, (o.tx + BASE_SIZE / 2) * TILE_SIZE, (o.ty + BASE_SIZE / 2) * TILE_SIZE);
    let dEnemy = Infinity;
    for (const c of this.enemyBaseCenters(view)) dEnemy = Math.min(dEnemy, tilesBetween(cx, cy, c.x, c.y));
    return AI.EXPAND_OWN_WEIGHT * dOwn * dOwn > AI.EXPAND_ENEMY_WEIGHT * dEnemy * dEnemy;
  }

  /** Ombor atrofida halqalab: SUPPLY_CENTER_GAP dan uzoq, qoidaga mos, atrofida bo'sh joyli birinchi joy. */
  spotNearSupply(view, supply) {
    const grid = view.grid;
    const { w, h } = BUILDING_STATS.supplyCenter;
    const m = BRITAIN_AI.PLACE_MARGIN;
    const cx = supply.tx + Math.floor(supply.w / 2) - Math.floor(w / 2);
    const cy = supply.ty + Math.floor(supply.h / 2) - Math.floor(h / 2);
    for (let r = SUPPLY_CENTER_GAP; r <= BASE_SIZE; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const tx = cx + dx;
          const ty = cy + dy;
          if (!grid.inBounds(tx - m, ty - m) || !grid.inBounds(tx + w - 1 + m, ty + h - 1 + m)) continue;
          if (!grid.isAreaFree(tx - m, ty - m, w + 2 * m, h + 2 * m)) continue;
          if (canPlace(view, 'supplyCenter', tx, ty)) return { tx, ty, w, h };
        }
      }
    }
    return null;
  }

  /** Joy xavfsizmi: SAFE_RADIUS ichida ko'rinib turgan dushman jangchisi yo'q (qonun 06, 2-band). */
  isSafe(ctx, area) {
    return !ctx.enemyFighters.some((e) => tilesToRect(e.x, e.y, area) <= AI.SAFE_RADIUS);
  }

  /** Shtab atrofida halqalab: o'z zonasi ichida, atrofida bo'sh joy bilan, base.js joylarini band qilmay. */
  findSpot(view, ctx, type, safeOnly = false) {
    if (type === 'supplyCenter') {
      const supply = this.nearestSupply(view, ctx.home.x, ctx.home.y);
      return supply ? this.spotNearSupply(view, supply) : null;
    }
    const grid = view.grid;
    const { w, h } = BUILDING_STATS[type];
    const m = BRITAIN_AI.PLACE_MARGIN;
    const cx = ctx.home.tx + Math.floor(ctx.home.w / 2);
    const cy = ctx.home.ty + Math.floor(ctx.home.h / 2);
    const planned = this.plan(view).filter((s) => !s.auto);
    for (let r = 1; r <= BASE_SIZE; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const tx = cx + dx;
          const ty = cy + dy;
          if (!grid.isInBaseArea(this.countryId, tx, ty) || !grid.isInBaseArea(this.countryId, tx + w - 1, ty + h - 1)) continue;
          if (!grid.inBounds(tx - m, ty - m) || !grid.inBounds(tx + w - 1 + m, ty + h - 1 + m)) continue;
          if (!grid.isAreaFree(tx - m, ty - m, w + 2 * m, h + 2 * m)) continue;
          const area = { tx, ty, w, h };
          if (planned.some((s) => overlaps(s, { tx: tx - m, ty: ty - m, w: w + 2 * m, h: h + 2 * m }))) continue;
          if (safeOnly && !this.isSafe(ctx, area)) continue;
          if (canPlace(view, type, tx, ty)) return area;
        }
      }
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // Ishlab chiqarish
  // -------------------------------------------------------------------------

  /**
   * Birlik narxi: oddiy birlik — asosiy narx × modifier (yadrodagi getUnitStats kabi); "Chaqmoq" — birinchisi chiqqach
   * aniq narxi, unga qadar eng yuqori chegara (tank × SPECIAL_POWER_MAX_RATIO) — pul hech qachon kam hisoblanmaydi.
   */
  unitCost(view, type) {
    if (type === 'special') {
      return this.specialCost ?? Math.ceil(UNIT_STATS.tank.cost * BALANCE.SPECIAL_POWER_MAX_RATIO);
    }
    const mod = view.config?.modifiers?.[type]?.cost ?? 0;
    return (UNIT_STATS[type].cost * (100 + mod)) / 100;
  }

  /** Bino chiqaradigan jangovar turlar (ishchilar va kemalarsiz). */
  producible(view, b) {
    const open = (t) => unitUnlocked(view, this.countryId, t); // yopiq tur (masalan texnologiya markazisiz artilleriya) — yo'q
    if (b.type === 'factory') {
      return BRITAIN_AI.FACTORY_CYCLE.filter((t) => (t !== 'special' || view.config?.special?.producedAt === 'factory') && open(t));
    }
    // Kazarma: piyoda va (Q3 dan) raketachi. Ishchilar va kemalar — alohida
    const list = (BUILDING_STATS[b.type]?.produces ?? [])
      .filter((t) => !WORKER_TYPES.includes(t) && !UNIT_STATS[t]?.naval && t !== 'ship' && open(t));
    if (view.config?.special?.producedAt === b.type) list.push('special');
    return list;
  }

  /**
   * Tadqiqot (qonun 03, 3-band; yadroda bo'lsa). "Egallash" — captureWells da. Qolganlari birinchi to'lqindan keyin,
   * faqat ortiqcha puldan (qo'shin pulini yemaydi).
   */
  research(view, ctx, cmds) {
    const upgrades = view.me.upgrades;
    if (!K.UPGRADES || !upgrades?.has?.('capture') || view.me.research) return;
    if (this.wave === 0 && this.phase !== 'attacking') return;
    for (const name of RESEARCH_ORDER) {
      const spec = K.UPGRADES[name];
      if (!spec || upgrades.has(name)) continue;
      const site = ctx.ownBuildings.find((b) => b.type === spec.building && b.completed && !b.selling);
      if (!site) continue;
      if (ctx.money - this.reserve < spec.cost + AI.MONEY_FLOAT / 2) return;
      cmds.push({ type: 'RESEARCH', buildingId: site.id, upgrade: name });
      ctx.money -= spec.cost;
      return;
    }
  }

  /** Strategik qurol (qonun 03, 7-band; yadroda bo'lsa): tayyor bo'lsa — dushman strategik quroli, shtabi yoki birinchi ko'ringan nishon. */
  fireSuperweapon(view, ctx, cmds) {
    if (!view.superweapons?.some((s) => s.ownerId === this.countryId && s.ready && !s.paused)) return;
    const target = ctx.enemies.find((e) => e.type === 'superweapon') ?? ctx.enemies.find((e) => e.type === 'hq')
      ?? ctx.enemies.find((e) => e.kind === 'building') ?? ctx.enemies[0];
    if (target) cmds.push({ type: 'USE_POWER', x: target.x, y: target.y });
  }

  nextType(view, b) {
    const types = this.producible(view, b);
    return types[(this.typeCursor.get(b.id) ?? 0) % types.length];
  }

  /** Ishchilar birinchi: 2 quruvchi, har markazga 3 yig'uvchi (IQTISOD). */
  produceWorkers(view, ctx, cmds, counter) {
    const queuedOf = (type) => ctx.ownBuildings.reduce((n, b) => n + (b.queue ?? []).filter((q) => q === type).length, 0);
    const order = (building, type) => {
      if (counter.units >= UNIT_CAP) return false;
      const cost = this.unitCost(view, type);
      if (ctx.money < cost) {
        this.reserve = Math.max(this.reserve, cost);
        return false;
      }
      cmds.push({ type: 'PRODUCE', buildingId: building.id, unitType: type });
      ctx.money -= cost;
      counter.units += 1;
      return true;
    };
    if (ctx.builders.length + queuedOf('builder') < BRITAIN_AI.BUILDERS && ctx.hq?.completed && !ctx.hq.selling) {
      if (!order(ctx.hq, 'builder')) return;
    }
    const centers = ctx.ownBuildings.filter((b) => b.type === 'supplyCenter' && b.completed && !b.selling);
    const want = centers.length * BRITAIN_AI.COLLECTORS_PER_CENTER;
    let have = ctx.collectors.length + queuedOf('collector');
    for (const c of centers.sort((a, b) => a.queue.length - b.queue.length || a.id - b.id)) {
      if (have >= want) break;
      if (!order(c, 'collector')) return;
      have += 1;
    }
  }

  produce(view, ctx, cmds) {
    let units = ctx.ownUnits.length + ctx.ships.length + ctx.builders.length + ctx.collectors.length;
    for (const b of ctx.ownBuildings) units += b.queue?.length ?? 0;
    const counter = { units };
    this.produceWorkers(view, ctx, cmds, counter);
    const target = ctx.money > AI.MONEY_FLOAT ? PRODUCTION_QUEUE_MAX : BRITAIN_AI.QUEUE_TARGET;
    const producers = ctx.ownBuildings
      .filter((b) => b.completed && !b.selling && this.producible(view, b).length > 0)
      .sort((a, b) => a.queue.length - b.queue.length
        || this.unitCost(view, this.nextType(view, b)) - this.unitCost(view, this.nextType(view, a)) || a.id - b.id);
    for (const b of producers) {
      let queued = b.queue.length;
      while (queued < target && counter.units < UNIT_CAP) {
        const cursor = this.typeCursor.get(b.id) ?? 0;
        const type = this.nextType(view, b);
        const cost = this.unitCost(view, type);
        if (ctx.money - cost < this.reserve) return;
        cmds.push({ type: 'PRODUCE', buildingId: b.id, unitType: type });
        this.typeCursor.set(b.id, cursor + 1);
        ctx.money -= cost;
        queued += 1;
        counter.units += 1;
      }
    }
  }

  // -------------------------------------------------------------------------
  // Quduqlar (qonun 06, 3-band; 01, 10-band): har nishonga 2 ta piyoda
  // -------------------------------------------------------------------------

  enemyBaseCenters(view) {
    const out = [];
    for (const id of COUNTRY_IDS) {
      if (id === this.countryId || !view.countries[id]?.alive) continue;
      const o = view.grid.baseOrigin(id);
      out.push({ id, x: (o.tx + BASE_SIZE / 2) * TILE_SIZE, y: (o.ty + BASE_SIZE / 2) * TILE_SIZE });
    }
    return out;
  }

  targetWells(view, ctx) {
    const enemies = this.enemyBaseCenters(view);
    const list = [];
    for (const w of view.wells) {
      if (w.owner === this.countryId) continue;
      const wx = (w.tx + 0.5) * TILE_SIZE;
      const wy = (w.ty + 0.5) * TILE_SIZE;
      const dOwn = tilesBetween(ctx.home.x, ctx.home.y, wx, wy);
      let dEnemy = Infinity;
      for (const e of enemies) dEnemy = Math.min(dEnemy, tilesBetween(e.x, e.y, wx, wy));
      if (AI.EXPAND_OWN_WEIGHT * dOwn * dOwn > AI.EXPAND_ENEMY_WEIGHT * dEnemy * dEnemy) continue;
      list.push({ well: w, x: wx, y: wy, d: dOwn });
    }
    list.sort((a, b) => a.d - b.d || a.well.id - b.well.id);
    const n = Math.max(1, Math.round((this.personality.expandPriority ?? 0) * list.length));
    return list.slice(0, n);
  }

  captureWells(view, ctx, cmds) {
    const alive = new Map(ctx.ownUnits.map((u) => [u.id, u]));
    const targets = this.targetWells(view, ctx);
    // Q3 (qonun 02, 9-band): egallash uchun kazarmada "egallash" tadqiqoti kerak — yadroda bo'lsa, avval shu (IQTISOD)
    const capture = K.UPGRADES?.capture;
    if (capture && view.me.upgrades && !view.me.upgrades.has('capture')) {
      const b = ctx.ownBuildings.find((x) => x.type === capture.building && x.completed && !x.selling);
      if (b && targets.length && !view.me.research && ctx.money >= capture.cost) {
        cmds.push({ type: 'RESEARCH', buildingId: b.id, upgrade: 'capture' });
        ctx.money -= capture.cost;
      }
      return;
    }
    const targetIds = new Set(targets.map((t) => t.well.id));
    for (const [uid, wid] of [...this.wellGuards]) {
      if (!alive.has(uid) || !targetIds.has(wid)) this.wellGuards.delete(uid);
    }
    const busy = new Set([...this.wellGuards.keys(), ...this.raiders]);
    // Q3 yadrosida (tadqiqot bor) — CAPTURE buyrug'i, egallay oladigani faqat oddiy piyoda; aks holda yonida turish (MOVE)
    const byCommand = Boolean(capture);
    const canCapture = (u) => (byCommand ? u.type === 'infantry' : u.archetype === 'infantry');
    const send = (u, t) => (byCommand
      ? { type: 'CAPTURE', unitIds: [u.id], wellId: t.well.id }
      : { type: 'MOVE', unitIds: [u.id], x: t.x, y: t.y });
    for (const t of targets) {
      const guards = [...this.wellGuards].filter(([, wid]) => wid === t.well.id).map(([uid]) => alive.get(uid));
      for (const g of guards) {
        // Yetib bormagan va to'xtab qolgan qo'riqchini qayta yuboramiz
        if (!g.order && (byCommand || tilesBetween(g.x, g.y, t.x, t.y) > 1)) cmds.push(send(g, t));
      }
      for (let i = guards.length; i < BRITAIN_AI.WELL_GUARDS; i++) {
        const free = ctx.ownUnits
          .filter((u) => canCapture(u) && !busy.has(u.id) && !u.order)
          .sort((a, b) => tilesBetween(a.x, a.y, t.x, t.y) - tilesBetween(b.x, b.y, t.x, t.y) || a.id - b.id)[0];
        if (!free) return;
        this.wellGuards.set(free.id, t.well.id);
        busy.add(free.id);
        cmds.push(send(free, t));
      }
    }
  }

  // -------------------------------------------------------------------------
  // REYD (ayyor): "Chaqmoq"lar dushman yig'uvchilarini ovlaydi
  // -------------------------------------------------------------------------

  /**
   * Reyd nishoni (AYYOR): dushmanning KENGAYISH ta'minot markazi — hozir ko'rinib turgani yoki tumandagi arvohi
   * (qonun 02, 12-band: ilgari ko'rilgan bino) — o'z shtabimizdan RAID_MAX_TILES ichidagi eng yaqini. Uzoq dushman
   * bazasiga reyd qilinmaydi: xarita katta, yo'lda guruh jon yo'qotadi. Nishon yo'q — "Chaqmoq"lar asosiy qo'shinda.
   * tried — sinab ko'rilgan bino id'lari.
   * @returns {{enemyId:string, supplyId:number, x:number, y:number}|null}
   */
  raidTarget(view, ctx, tried) {
    const seen = new Map();
    for (const b of [...(view.ghosts ?? []), ...ctx.enemies]) {
      if (b.type !== 'supplyCenter' || tried.has(b.id) || !view.countries[b.owner]?.alive) continue;
      seen.set(b.id, b);
    }
    let best = null;
    for (const b of seen.values()) {
      const d = tilesBetween(ctx.home.x, ctx.home.y, b.x, b.y);
      if (d > BRITAIN_AI.RAID_MAX_TILES) continue;
      if (!best || d < best.d || (d === best.d && b.id < best.supplyId)) {
        best = { enemyId: b.owner, supplyId: b.id, x: b.x, y: b.y, d };
      }
    }
    return best;
  }

  endRaid(view, ctx, raiders, cmds) {
    if (raiders.length) {
      const rally = this.rallyPoint(ctx);
      cmds.push({ type: 'MOVE', unitIds: raiders.map((u) => u.id), x: rally.x, y: rally.y });
    }
    this.raiders.clear();
    this.raid = null;
    this.nextRaidTick = view.tick + ticks(BRITAIN_AI.RAID_COOLDOWN_SECONDS);
  }

  commandRaid(view, ctx, cmds) {
    const alive = new Map(ctx.ownUnits.map((u) => [u.id, u]));
    for (const id of [...this.raiders]) if (!alive.has(id)) this.raiders.delete(id);
    const raiders = [...this.raiders].map((id) => alive.get(id));

    if (!this.raid) {
      // Yangi reyd: yetarli bo'sh "Chaqmoq", dushman tanlangan, bazaga xavf yo'q, hujum to'lqini to'planmayapti
      if (view.tick < this.nextRaidTick || ctx.threats.length > 0 || this.phase === 'gathering') return;
      const free = ctx.ownUnits.filter((u) => u.type === 'special' && !this.wellGuards.has(u.id)
        && (!u.order || u.order.type === 'move'));
      if (free.length < BRITAIN_AI.RAID_SIZE) return;
      const tried = new Set();
      const target = this.raidTarget(view, ctx, tried);
      if (!target) return;
      const group = free.sort((a, b) => a.id - b.id).slice(0, BRITAIN_AI.RAID_SIZE);
      for (const u of group) this.raiders.add(u.id);
      this.raid = { enemyId: target.enemyId, target, arrived: false, lastPreyTick: view.tick, tried, startHp: 0 };
      this.raid.startHp = group.reduce((s, u) => s + u.maxHp, 0);
      // MOVE (ATTACK_MOVE emas): yo'lda qo'shin bilan urushmay, to'g'ri omborga
      cmds.push({ type: 'MOVE', unitIds: group.map((u) => u.id), x: target.x, y: target.y });
      return;
    }

    // Reyd tugash shartlari: guruh yo'q, shikastlangan, dushman o'ldi, bazaga katta hujum
    const hp = raiders.reduce((s, u) => s + u.hp, 0);
    if (raiders.length === 0 || hp < this.raid.startHp * BRITAIN_AI.RAID_HP_RETREAT
      || !view.countries[this.raid.enemyId]?.alive || ctx.threats.length >= BRITAIN_AI.RAID_RECALL_THREATS) {
      this.endRaid(view, ctx, raiders, cmds);
      return;
    }
    const t = this.raid.target;
    const mid = centroid(raiders);
    if (!this.raid.arrived) {
      if (tilesBetween(mid.x, mid.y, t.x, t.y) <= BRITAIN_AI.RAID_ARRIVE_TILES) {
        this.raid.arrived = true;
        this.raid.lastPreyTick = view.tick;
      } else {
        const lost = raiders.filter((u) => !u.order);
        if (lost.length) cmds.push({ type: 'MOVE', unitIds: lost.map((u) => u.id), x: t.x, y: t.y });
        return;
      }
    }
    // Ov: avval yig'uvchi va quruvchilar, keyin ta'minot markazi
    const near = (e) => tilesBetween(e.x, e.y, t.x, t.y) <= BRITAIN_AI.RAID_SCAN_TILES;
    const prey = ctx.enemies.filter((e) => e.owner === this.raid.enemyId && near(e)
      && (e.type === 'collector' || e.type === 'builder'))
      .sort((a, b) => distanceTo(mid.x, mid.y, a) - distanceTo(mid.x, mid.y, b) || a.id - b.id)[0]
      ?? ctx.enemies.filter((e) => e.owner === this.raid.enemyId && near(e) && e.type === 'supplyCenter')
        .sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
    if (prey) {
      this.raid.lastPreyTick = view.tick;
      const ids = raiders.filter((u) => u.targetId !== prey.id).map((u) => u.id);
      if (ids.length) cmds.push({ type: 'ATTACK', unitIds: ids, targetId: prey.id });
      return;
    }
    if (view.tick - this.raid.lastPreyTick >= ticks(BRITAIN_AI.RAID_LINGER_SECONDS)) {
      // O'lja yo'q — keyingi omborga
      this.raid.tried.add(t.supplyId);
      const next = this.raidTarget(view, ctx, this.raid.tried);
      if (!next) {
        this.endRaid(view, ctx, raiders, cmds);
        return;
      }
      this.raid.target = next;
      this.raid.enemyId = next.enemyId;
      this.raid.arrived = false;
      cmds.push({ type: 'MOVE', unitIds: raiders.map((u) => u.id), x: next.x, y: next.y });
    }
  }

  // -------------------------------------------------------------------------
  // Dushman tanlash (qonun 06, 5-band)
  // -------------------------------------------------------------------------

  chooseEnemy(view) {
    const cur = this.enemy ? view.countries[this.enemy] : null;
    if (cur?.alive && cur.armyValue > 0) return;
    const myOrigin = view.grid.baseOrigin(this.countryId);
    let best = null;
    for (const b of this.enemyBaseCenters(view)) {
      const o = view.grid.baseOrigin(b.id);
      let score = Math.hypot(o.tx - myOrigin.tx, o.ty - myOrigin.ty);
      const targeted = view.entities.some((e) => e.kind === 'unit' && e.owner !== this.countryId && e.owner !== b.id
        && view.grid.isInBaseArea(b.id, Math.floor(e.x / TILE_SIZE), Math.floor(e.y / TILE_SIZE)));
      if (targeted) score += AI.ENEMY_TARGETED_PENALTY;
      const noUnits = view.countries[b.id].armyValue <= 0;
      if (!best || noUnits < best.noUnits || (noUnits === best.noUnits && score < best.score)) best = { id: b.id, score, noUnits };
    }
    this.enemy = best?.id ?? null;
  }

  // -------------------------------------------------------------------------
  // Asosiy qo'shin: to'lqinlar (qonun 06, 4-band), AYYOR yo'l tartibi
  // -------------------------------------------------------------------------

  rallyPoint(ctx) {
    const dx = MAP_PX / 2 - ctx.home.x;
    const dy = MAP_PX / 2 - ctx.home.y;
    const len = Math.hypot(dx, dy) || 1;
    const d = (Math.max(ctx.home.w, ctx.home.h) / 2 + BRITAIN_AI.RALLY_DISTANCE) * TILE_SIZE;
    return { x: ctx.home.x + (dx / len) * d, y: ctx.home.y + (dy / len) * d };
  }

  objective(view, ctx) {
    const hq = ctx.enemies.find((e) => e.owner === this.enemy && e.type === 'hq');
    if (hq) return { x: hq.x, y: hq.y };
    const near = (list) => list
      .filter((b) => b.owner === this.enemy && b.type !== 'wall')
      .sort((p, q) => tilesBetween(p.x, p.y, ctx.home.x, ctx.home.y) - tilesBetween(q.x, q.y, ctx.home.x, ctx.home.y) || p.id - q.id)[0];
    const seen = near(ctx.enemies.filter((e) => e.kind === 'building'));
    if (seen) return { x: seen.x, y: seen.y };
    const ghost = near(view.ghosts ?? []);
    if (ghost) return { x: ghost.x, y: ghost.y };
    return this.enemyBaseCenters(view).find((b) => b.id === this.enemy) ?? null;
  }

  waveThreshold() {
    const b = this.personality.attackWhenArmyValue ?? Infinity;
    const n = Math.min(this.wave, AI.WAVE_MAX[this.difficulty] - 1);
    return b * (1 + AI.WAVE_GROWTH * n);
  }

  /** AYYOR: yo'llar tartibi — orqa eshik, qanot, markaz (dushman kutmagan tomondan). */
  routesTo(view, ctx, enemyId) {
    const set = view.approaches?.[enemyId];
    if (!set) return [];
    const px = (p) => ({ x: (p.tx + 0.5) * TILE_SIZE, y: (p.ty + 0.5) * TILE_SIZE });
    const make = (name, a) => ({ name, entry: px(a.entry), gather: px(a.gather) });
    const sides = [set.side1, set.side2].filter(Boolean)
      .map((a) => ({ a, d: tilesBetween(ctx.home.x, ctx.home.y, px(a.gather).x, px(a.gather).y) }))
      .sort((p, q) => p.d - q.d);
    const out = [];
    if (sides[1]) out.push(make('backdoor', sides[1].a));
    if (sides[0]) out.push(make('flank', sides[0].a));
    if (set.center) out.push(make('center', set.center));
    return out;
  }

  endWave(ctx, army, cmds) {
    if (this.phase === 'attacking') this.wave += 1;
    this.phase = 'idle';
    this.route = null;
    const rally = this.rallyPoint(ctx);
    cmds.push({ type: 'MOVE', unitIds: army.map((u) => u.id), x: rally.x, y: rally.y });
  }

  commandArmy(view, ctx, cmds) {
    const army = ctx.ownUnits.filter((u) => !this.wellGuards.has(u.id) && !this.raiders.has(u.id));
    if (army.length === 0) return;
    const value = army.reduce((s, u) => s + (u.cost ?? 0), 0);
    const threshold = this.waveThreshold();

    // To'lqin tugaydi: qo'shin kamaydi (ur-qoch), dushman almashdi yoki BAZAGA HUJUM (uyni bo'sh qoldirmaymiz)
    if (this.phase !== 'idle'
      && (value < this.waveStartValue * BRITAIN_AI.RETREAT_RATIO || !this.enemy || this.routeEnemy !== this.enemy
        || ctx.threats.length >= BRITAIN_AI.HOME_RECALL_THREATS)) {
      this.endWave(ctx, army, cmds);
      return;
    }
    if (this.phase === 'idle' && this.enemy && value >= threshold && ctx.threats.length === 0) {
      const routes = this.routesTo(view, ctx, this.enemy);
      this.route = routes.length ? routes[this.wave % routes.length] : null;
      this.routeEnemy = this.enemy;
      this.phase = this.route ? 'gathering' : 'attacking';
      this.gatherSince = view.tick;
      this.waveStartValue = value;
    }
    if (this.phase === 'gathering' && ctx.threats.length > 0) {
      this.phase = 'idle';
      this.route = null;
    }
    if (this.phase === 'gathering') {
      const g = this.route.gather;
      const far = army.filter((u) => tilesBetween(u.x, u.y, g.x, g.y) > BRITAIN_AI.GATHER_RADIUS);
      const waited = view.tick - this.gatherSince >= ticks(AI.TEAM_WAIT_SECONDS);
      if (far.length === 0 || waited) {
        this.phase = 'attacking';
        this.waveStartValue = Math.max(this.waveStartValue, value);
        this.justEntered = true; // kamuflyaj shu lahzada (useAbility)
        cmds.push({ type: 'ATTACK_MOVE', unitIds: army.map((u) => u.id), x: this.route.entry.x, y: this.route.entry.y });
        return;
      }
      const lost = far.filter((u) => !u.order || u.order.type !== 'move');
      if (lost.length) cmds.push({ type: 'MOVE', unitIds: lost.map((u) => u.id), x: g.x, y: g.y });
      this.engage(ctx, army, cmds);
      return;
    }

    let goal = null;
    if (this.phase === 'attacking') {
      const entered = !this.route
        || army.some((u) => tilesBetween(u.x, u.y, this.route.entry.x, this.route.entry.y) <= BRITAIN_AI.ENTRY_RADIUS);
      goal = entered ? this.objective(view, ctx) : this.route.entry;
    } else if (ctx.threats.length > 0) {
      goal = [...ctx.threats].sort((a, b) => tilesBetween(a.x, a.y, ctx.home.x, ctx.home.y)
        - tilesBetween(b.x, b.y, ctx.home.x, ctx.home.y) || a.id - b.id)[0];
    }
    if (goal) {
      const idle = army.filter((u) => !u.order || u.order.type === 'move');
      if (idle.length) cmds.push({ type: 'ATTACK_MOVE', unitIds: idle.map((u) => u.id), x: goal.x, y: goal.y });
      this.engage(ctx, army, cmds);
    } else {
      const rally = this.rallyPoint(ctx);
      const far = army.filter((u) => !u.order && tilesBetween(u.x, u.y, rally.x, rally.y) > BRITAIN_AI.RALLY_DISTANCE);
      if (far.length) cmds.push({ type: 'MOVE', unitIds: far.map((u) => u.id), x: rally.x, y: rally.y });
    }
  }

  /** Nishon tanlash (qonun 06, 6-band): easy — tasodifiy, normal — eng yaqin, hard — hammasi bitta nishonga. */
  engage(ctx, army, cmds) {
    const visible = new Set(ctx.enemies.map((e) => e.id));
    const near = (u) => {
      const inRange = ctx.enemies.filter((e) => distanceTo(u.x, u.y, e) / TILE_SIZE <= BRITAIN_AI.ENGAGE_RADIUS);
      const fighters = inRange.filter((e) => e.kind === 'unit' && e.damage > 0);
      return fighters.length ? fighters : inRange;
    };
    const byTarget = new Map();
    const assign = (u, t) => {
      if (!t || u.targetId === t.id) return;
      if (!byTarget.has(t.id)) byTarget.set(t.id, []);
      byTarget.get(t.id).push(u.id);
    };
    if (this.targeting === 'focus') {
      const pool = new Map();
      for (const u of army) for (const e of near(u)) pool.set(e.id, e);
      const focus = [...pool.values()].sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
      if (!focus) return;
      for (const u of army) if (distanceTo(u.x, u.y, focus) / TILE_SIZE <= BRITAIN_AI.ENGAGE_RADIUS) assign(u, focus);
    } else {
      for (const u of army) {
        if (u.targetId && visible.has(u.targetId)) continue;
        const options = near(u);
        if (options.length === 0) continue;
        if (this.targeting === 'random') assign(u, this.rng.pick(options));
        else assign(u, options.sort((a, b) => distanceTo(u.x, u.y, a) - distanceTo(u.x, u.y, b) || a.id - b.id)[0]);
      }
    }
    for (const [targetId, unitIds] of byTarget) cmds.push({ type: 'ATTACK', unitIds, targetId });
  }

  // -------------------------------------------------------------------------
  // Kamuflyaj (config.ability): asosiy qo'shin bazaga kirayotganda, bo'lmasa — reyd ov boshlaganda
  // -------------------------------------------------------------------------

  useAbility(view, ctx, cmds) {
    const ability = view.config?.ability;
    if (!ability || ability.type !== 'camouflage' || view.me.abilityCooldown > 0 || !ctx.hq?.completed) {
      this.justEntered = false;
      return;
    }
    let at = null;
    const army = ctx.ownUnits.filter((u) => !this.wellGuards.has(u.id) && !this.raiders.has(u.id));
    if (this.justEntered && army.length) {
      at = centroid(army);
    } else if (this.raid?.arrived) {
      const raiders = ctx.ownUnits.filter((u) => this.raiders.has(u.id));
      if (raiders.length) at = centroid(raiders);
    }
    this.justEntered = false;
    if (at) cmds.push({ type: 'ABILITY', x: at.x, y: at.y });
  }
}

/** zona.js uchun: (countryId, personality, difficulty) → AI (CONTRACTS §9.4). */
export function createBritainAI(countryId, personality, difficulty) {
  return new BritainAI(countryId, personality, difficulty);
}
