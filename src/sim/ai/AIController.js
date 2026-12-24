// AIController.js — umumiy (standart) AI raqib (yadro; qonun 06-ai-taktika, Q1–Q2; kontrakt §8.4).
// Q2: bino quruvchi bilan, zinapoya (requires) va energiya hisobga olinadi, pul yig'uvchilar tashiydi.
// Davlat zona.js da o'z createAI sini bermasa — shu ishlaydi. Faqat view ni o'qiydi va buyruq qaytaradi,
// odam bilan bir xil buyruqlar. AI ALDAMAYDI: qiyinlik pul, jon, zarar yoki tezlik qo'shmaydi — faqat nishon usuli.
import {
  AI, FOG, GARRISON, TACTICS, AI_DIFFICULTIES, DEFAULT_AI, TILE_SIZE, TICKS_PER_SECOND, MAP_PX, BASE_SIZE, BUILDING_STATS, UNIT_STATS,
  PRODUCTION_QUEUE_MAX, COUNTRY_IDS, SUPPLY_CENTER_GAP,
  BASE_WALLS, TERRAIN, UPGRADES, CAPTURE_RESEARCH, UNIT_CAP, GENERAL_POWERS, SUPERWEAPONS, JET, MAP_TILES, hasTag } from '../core/constants.js';
import { Rng } from '../core/Rng.js';
import { COMMANDS } from '../core/Commands.js';
import { distanceTo } from '../core/geometry.js';
import { missingUnitRequirement, placementProblem, unlockProblem, producerExits, doorProblem } from '../economy/Building.js';
import { getUnitStats } from '../units/unitTypes.js';
import { nextPowerPurchase, viewPowerLevel } from './powers.js';

/** Soniya → tik. */
const ticks = (seconds) => Math.max(1, Math.round(seconds * TICKS_PER_SECOND));
/** Ikki nuqta orasidagi masofa, plitka. */
const tilesBetween = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by) / TILE_SIZE;
/** Nuqtadan to'rtburchakkacha (plitkada berilgan) masofa, plitka. */
const tilesToRect = (x, y, r) => distanceTo(x, y, { kind: 'building', tx: r.tx, ty: r.ty, w: r.w, h: r.h }) / TILE_SIZE;

/** Ikki to'rtburchak (plitkada) ustma-ust tushadimi. */
const overlaps = (a, b) => a.tx < b.tx + b.w && b.tx < a.tx + a.w && a.ty < b.ty + b.h && b.ty < a.ty + a.h;

/** Matndan butun son urug' (AI'ning o'z Rng i uchun, deterministik). */
function seedOf(text) {
  let h = 7;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

export class AIController {
  /**
   * @param {string} countryId
   * @param {{aggression:number, expandPriority:number, preferredUnits:string[], attackWhenArmyValue:number}} personality
   * @param {'easy'|'normal'|'hard'} [difficulty='normal']
   * @param {{buildings:{type:string,tx:number,ty:number}[], walls?:number[][]}|null} [base=null] — davlatning
   *   base.js i: qurish shabloni (qonun 06, 1-band; tartib = qurish tartibi). null — faqat kerakli zavodlar.
   */
  constructor(countryId, personality, difficulty = 'normal', base = null) {
    this.countryId = countryId;
    this.personality = personality ?? {};
    this.difficulty = AI_DIFFICULTIES.includes(difficulty) ? difficulty : 'normal';
    this.targeting = AI.TARGETING[this.difficulty];
    this.base = base;
    this.rng = new Rng(seedOf(`${countryId}:${this.difficulty}`));

    this.buildPlan = null; // [{type, tx, ty} | {type, auto:true}] — birinchi chaqiruvda tuziladi
    this.slotSeen = new Set(); // qachondir qurilgan joylar (yo'qolsa — yo'q qilingan)
    this.slotGoneAt = new Map(); // joy → yo'q bo'lgan tik (REBUILD_DELAY uchun)
    this.reserve = 0; // navbatdagi bino uchun saqlanayotgan pul
    this.typeCursor = new Map(); // bino id → navbatdagi birlik turi indeksi (aralash qo'shin)
    this.wellGuards = new Map(); // birlik id → quduq id
    this.enemy = null;
    // To'lqin (qonun 06, 4-band): idle → gathering (yo'l boshida to'planish) → attacking
    this.phase = 'idle';
    this.wave = 0; // nechanchi to'lqin (0 dan)
    this.route = null; // joriy yo'l {name, entry, gather} (px)
    this.routeEnemy = null;
    this.gatherSince = 0;
    this.nextBuildTick = 0;
    this.nextThinkTick = 0;
    this.nextEnemyTick = 0;
    this.costCache = new Map();
    this.portSpots = null; // asosiy daryo qirg'og'idagi port joylari (shtabga yaqinidan), bir marta hisoblanadi
  }

  /**
   * Har tik chaqiriladi.
   * @param {object} view — sim.getView(countryId) (CONTRACTS §8.5)
   * @returns {object[]} buyruqlar (CONTRACTS §6)
   */
  onTick(view) {
    if (!view?.me?.alive) return [];
    const ctx = this.readView(view);
    if (!ctx.home) return [];
    // Shtab joyini eslab qolamiz — yo'q qilinsa shu yerda qayta quriladi (qonun 03, 10-band)
    if (ctx.hq && !this.hqSpot) this.hqSpot = { tx: ctx.home.tx, ty: ctx.home.ty };
    const cmds = [];
    if (view.tick >= this.nextBuildTick) {
      this.nextBuildTick = view.tick + ticks(AI.BUILD_PASS_SECONDS);
      this.buildPass(view, ctx, cmds);
    }
    if (view.tick >= this.nextThinkTick) {
      // Sur'at puldan (06, 2-band; A-8): kambag'al — sekinroq, boy — tezroq o'ylaydi
      this.nextThinkTick = view.tick + Math.max(1, Math.round(ticks(DEFAULT_AI.THINK_SECONDS) / this.paceFactor(ctx.money)));
      if (view.tick >= this.nextEnemyTick) {
        this.nextEnemyTick = view.tick + ticks(AI.ENEMY_REASSESS_SECONDS);
        this.chooseEnemy(view);
      }
      this.produce(view, ctx, cmds);
      this.captureWells(view, ctx, cmds);
      this.commandArmy(view, ctx, cmds);
      this.commandFleet(view, ctx, cmds);
      this.buyPowers(view, cmds);
      this.useAbility(view, ctx, cmds);
      this.usePowers(view, ctx, cmds);
      if (view.superweapons?.some(s => s.ownerId === this.countryId && s.ready && !s.paused)) {
        // Strategik qurol — "eng qimmat nuqta" (qonun 06, 7-band); hech narsa ko'rinmasa — dushman shtabi arvohi
        const radius = SUPERWEAPONS[view.config?.superweapon]?.radius ?? 3;
        const target = this.richestPoint(view, ctx, radius) ?? ctx.enemies.find(e => e.type === 'hq') ?? ctx.enemies[0];
        if (target) cmds.push({ type: COMMANDS.USE_POWER, x: target.x, y: target.y });
      }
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
        else if (hasTag(e, 'builder')) builders.push(e);
        else if (hasTag(e, 'harvester')) collectors.push(e);
        else if (e.naval) ships.push(e); // flot — alohida boshqariladi (quruqlikka chiqa olmaydi)
        else ownUnits.push(e); // jangchilar (qo'shin)
      } else if (e.hp > 0) enemies.push(e);
    }
    const hq = ownBuildings.find((b) => b.type === 'hq') ?? null;
    // Tayanch nuqta: shtab, u yo'q bo'lsa — devordan boshqa birinchi bino (shtabsiz ham davlat o'ynayveradi)
    const home = hq ?? ownBuildings.find((b) => b.type !== 'wall') ?? null;
    const enemyFighters = enemies.filter((e) => e.kind === 'unit' && e.damage > 0);
    // Xavf: o'z binolarimizdan SAFE_RADIUS ichidagi ko'rinib turgan dushman jangchilari
    const threats = enemyFighters.filter((e) => ownBuildings.some((b) => tilesToRect(e.x, e.y, b) <= AI.SAFE_RADIUS));
    return { ownUnits, ownBuildings, builders, collectors, ships, enemies, enemyFighters, threats, hq, home, money: view.me.money };
  }

  // -------------------------------------------------------------------------
  // 06, 1–2-band: baza shabloni va qurish sikli
  // -------------------------------------------------------------------------

  /**
   * base.js → xarita koordinatasidagi qurish ro'yxati. Ochilish (qonun 01, 13-band; 03, 1-band): energiya stansiyasi →
   * ta'minot markazi (ombor yonida). Keyin base.js tartibi; har binodan oldin uning talabi (requires) va energiyasi
   * yetmasa yangi stansiya avtomatik qo'shiladi. Kazarma/zavod shablonda bo'lmasa — oxirida avtomatik joyga.
   * Avtomatik joy (auto) — shu turdagi nechanchi bino ekani (nth) bilan.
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
      // Talablar oldinroq bo'lsin
      for (const req of s.requires ?? []) if (!out.some((x) => x.type === req)) push({ type: req, auto: true });
      // Energiya yetmasa — oldin stansiya
      while (s.power < 0 && power.used - s.power > power.produced) push({ type: 'powerPlant', auto: true });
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
    for (const b of this.base?.buildings ?? []) if (b.type !== 'hq') at(b.type, b.tx, b.ty);
    for (const type of ['barracks', 'factory', 'techCenter', 'incomeBuilding', 'superweapon']) if (!out.some((s) => s.type === type)) push({ type, auto: true });
    // Mudofaa aylanasi (qonun 06, 8-band): base.js minoralari yetmasa, qolgani avtomatik — kirish yo'llari tomonga
    for (let k = out.filter((s) => s.type === 'tower').length; k < AI.DEFENSE_TOWERS; k++) push({ type: 'tower', auto: true });
    // Devor rejasi faqat xarita ruxsat bersa (xarita.js → baseWalls); aks holda baza ochiq qoladi
    if (BASE_WALLS) for (const [lx, ly] of this.base?.walls ?? []) at('wall', lx, ly);
    this.buildPlan = out;
    return out;
  }

  /** Joy qoidaga mosmi (quruvchi va puldan tashqari) — Yadro bilan bir xil funksiya. */
  canPlace(view, type, tx, ty) {
    return placementProblem({
      grid: view.grid, fog: view.fog, supplies: view.supplies ?? [], exits: producerExits(view.entities, this.countryId),
    }, type, tx, ty) === null && doorProblem(view.grid, type, tx, ty) === null;
  }

  /** Ro'yxatdagi birinchi qurilmagan va xavfsiz joydagi bino: pul yetsa quriladi, yetmasa — bu safar hech narsa. */
  buildPass(view, ctx, cmds) {
    const tick = view.tick;
    this.reserve = 0;
    // Vazifasiz quruvchilar. Avval chala qolgan (quruvchisi o'lgan) binolarni tugatamiz (qonun 01, 5-band)
    const idle = ctx.builders.filter((u) => !u.task);
    for (const b of ctx.ownBuildings) {
      if (b.completed || idle.length === 0) continue;
      if (ctx.builders.some((u) => u.task?.buildingId === b.id)) continue;
      cmds.push({ type: COMMANDS.REPAIR, buildingId: b.id, builderId: idle.shift().id });
    }
    // Xavf bo'lmasa bo'sh quruvchi shikastlangan bitgan binoni tuzatadi (qonun 06, 2-band; AI.REPAIR_BELOW) — bittasi
    if (idle.length > 0 && ctx.threats.length === 0) {
      const hurt = ctx.ownBuildings.find((b) => b.completed && !b.selling && b.type !== 'wall' && b.hp < b.maxHp * AI.REPAIR_BELOW
        && !ctx.builders.some((u) => u.task?.buildingId === b.id));
      if (hurt) cmds.push({ type: COMMANDS.REPAIR, buildingId: hurt.id, builderId: idle.shift().id });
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
        if (unlockProblem(view.entities, this.countryId, slot.type)) {
          // Ochilish tartibi (qonun 06, 9-band): talabi qurilayotgan bo'lsa — keyingi binoga o'tmay, pulni shunga saqlaymiz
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
          // Yo'q qilingan bino REBUILD_DELAY_SECONDS dan keyin qayta quriladi
          if (!this.slotGoneAt.has(key)) this.slotGoneAt.set(key, tick);
          if (tick - this.slotGoneAt.get(key) < ticks(AI.REBUILD_DELAY_SECONDS)) continue;
        }
        if (!this.canPlace(view, slot.type, slot.tx, slot.ty)) continue;
        if (unlockProblem(view.entities, this.countryId, slot.type)) continue;
      }
      if (!this.isSafe(ctx, place)) continue;
      const cost = BUILDING_STATS[slot.type].cost;
      if (ctx.money < cost) {
        this.reserve = cost;
        return;
      }
      cmds.push({ type: COMMANDS.BUILD, buildingType: slot.type, tx: place.tx, ty: place.ty, builderId: builder.id });
      ctx.money -= cost;
      return;
    }
    if (this.buildPort(view, ctx, cmds, builder)) return;
    if (ctx.money > AI.MONEY_FLOAT && this.buildExtra(view, ctx, cmds, builder)) return;
    this.expand(view, ctx, cmds, builder);
  }

  /**
   * Pul MONEY_FLOAT dan ko'p, ro'yxat tugagan (yoki joylari xavfli) — qo'shimcha ishlab chiqaruvchi bino xavfsiz joyga
   * (qonun 06, 10-band: pul to'plab o'tirmaslik). Kami bor turdan: kazarma yoki zavod.
   */
  buildExtra(view, ctx, cmds, builder) {
    const count = (type) => ctx.ownBuildings.filter((b) => b.type === type).length;
    const types = ['barracks', 'factory'].filter((t) => !unlockProblem(view.entities, this.countryId, t))
      .sort((a, b) => count(a) - count(b));
    // Energiya yetmay qolsa — avval stansiya (qonun 01, 13-band)
    const { produced, used } = view.me.power ?? { produced: 0, used: 0 };
    const need = Math.max(0, ...types.map((t) => -BUILDING_STATS[t].power));
    if (used + need > produced) types.unshift('powerPlant');
    for (const type of types) {
      const place = this.findSpot(view, ctx, type, true);
      if (!place) continue;
      cmds.push({ type: COMMANDS.BUILD, buildingType: type, tx: place.tx, ty: place.ty, builderId: builder.id });
      ctx.money -= BUILDING_STATS[type].cost;
      return true;
    }
    return false;
  }

  // -------------------------------------------------------------------------
  // Port va flot (o'qituvchi qarori 2026-12-17: daryolar va kemalar)
  // -------------------------------------------------------------------------

  /**
   * Asosiy suv (eng katta bog'langan suv qismi — daryolar va ko'l) plitkalari. Hovuzdagi kema dushmanga yetolmaydi,
   * shuning uchun port faqat shu suv qirg'og'ida. Natija: Uint8Array (1 — asosiy suv). Relyef o'zgarmaydi — bir marta.
   */
  mainWater(view) {
    if (this.mainWaterMask) return this.mainWaterMask;
    const grid = view.grid;
    const W = grid.width;
    const n = W * grid.height;
    const isWater = (i) => {
      const t = grid.terrainAt(i % W, Math.floor(i / W));
      return t === TERRAIN.WATER || t === TERRAIN.BRIDGE;
    };
    const label = new Int32Array(n).fill(-1);
    let best = -1;
    let bestSize = 0;
    for (let s = 0, id = 0; s < n; s++) {
      if (label[s] !== -1 || !isWater(s)) continue;
      const q = [s];
      label[s] = id;
      for (let h = 0; h < q.length; h++) {
        const x = q[h] % W;
        const y = (q[h] - x) / W;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (!grid.inBounds(x + dx, y + dy)) continue;
          const j = (y + dy) * W + x + dx;
          if (label[j] !== -1 || !isWater(j)) continue;
          label[j] = id;
          q.push(j);
        }
      }
      if (q.length > bestSize) {
        bestSize = q.length;
        best = id;
      }
      id += 1;
    }
    const mask = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (label[i] === best && best >= 0) mask[i] = 1;
    this.mainWaterMask = mask;
    return mask;
  }

  /** Shtabdan PORT_SEARCH_TILES ichidagi, asosiy suvga tegib turgan port joylari — yaqinidan uzog'iga. */
  portCandidates(view, ctx) {
    if (this.portSpots) return this.portSpots;
    const grid = view.grid;
    const W = grid.width;
    const mask = this.mainWater(view);
    const { w, h } = BUILDING_STATS.port;
    const cx = ctx.home.tx + Math.floor(ctx.home.w / 2);
    const cy = ctx.home.ty + Math.floor(ctx.home.h / 2);
    const R = DEFAULT_AI.PORT_SEARCH_TILES;
    const main = (x, y) => (grid.inBounds(x, y) ? mask[y * W + x] : 0);
    const out = [];
    for (let ty = cy - R; ty <= cy + R; ty++) {
      for (let tx = cx - R; tx <= cx + R; tx++) {
        if (!grid.inBounds(tx, ty) || !grid.inBounds(tx + w - 1, ty + h - 1)) continue;
        let touch = 0;
        for (let x = tx; x < tx + w; x++) touch += main(x, ty - 1) + main(x, ty + h);
        for (let y = ty; y < ty + h; y++) touch += main(tx - 1, y) + main(tx + w, y);
        if (touch === 0) continue;
        out.push({ tx, ty, w, h, d: Math.hypot(tx - cx, ty - cy) });
      }
    }
    out.sort((a, b) => a.d - b.d || a.ty - b.ty || a.tx - b.tx);
    this.portSpots = out;
    return out;
  }

  /** Zavod bor, port yo'q va pul yetadi — asosiy daryo qirg'og'iga port (eng yaqin xavfsiz joy). */
  buildPort(view, ctx, cmds, builder) {
    if (!BUILDING_STATS.port || ctx.ownBuildings.some((b) => b.type === 'port')) return false;
    if (unlockProblem(view.entities, this.countryId, 'port')) return false;
    const cost = BUILDING_STATS.port.cost;
    if (ctx.money < cost) return false;
    for (const spot of this.portCandidates(view, ctx)) {
      if (!this.canPlace(view, 'port', spot.tx, spot.ty) || !this.isSafe(ctx, spot)) continue;
      cmds.push({ type: COMMANDS.BUILD, buildingType: 'port', tx: spot.tx, ty: spot.ty, builderId: builder.id });
      ctx.money -= cost;
      return true;
    }
    return false;
  }

  /** Dushman bazasiga eng yaqin asosiy suv plitkasi (flot nishoni), px. */
  fleetGoal(view) {
    const centers = this.enemyBaseCenters(view);
    if (!centers.length || !this.enemy) return null;
    const grid = view.grid;
    const W = grid.width;
    const mask = this.mainWater(view);
    const c = centers.find((p) => p.id === this.enemy) ?? centers[0];
    const ctx = Math.floor(c.x / TILE_SIZE);
    const cty = Math.floor(c.y / TILE_SIZE);
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) continue;
      const d = Math.hypot((i % W) - ctx, Math.floor(i / W) - cty);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best < 0) return null;
    return { x: ((best % W) + 0.5) * TILE_SIZE, y: (Math.floor(best / W) + 0.5) * TILE_SIZE };
  }

  /** Flot: FLEET_MIN kema yig'ilsa — dushman bazasi yonidagi suvga hujum yurishi; yo'lda duch kelganni otadi. */
  commandFleet(view, ctx, cmds) {
    const idle = ctx.ships.filter((u) => !u.order);
    if (ctx.ships.length < DEFAULT_AI.FLEET_MIN || idle.length === 0) return;
    const goal = this.fleetGoal(view);
    if (!goal) return;
    cmds.push({ type: COMMANDS.ATTACK_MOVE, unitIds: idle.map((u) => u.id), x: goal.x, y: goal.y });
  }

  /**
   * Kengayish (qonun 06, 3-band; 01, 7-band): qutisi bor eng yaqin ombor hamma markazlardan EXPAND_SUPPLY_TILES dan
   * uzoq bo'lsa (uy ombori tugagan) — o'sha ombor yoniga yangi ta'minot markazi.
   */
  expand(view, ctx, cmds, builder) {
    const centers = ctx.ownBuildings.filter((b) => b.type === 'supplyCenter');
    if (centers.length === 0 || centers.some((b) => !b.completed)) return;
    const supply = this.nearestSupply(view, ctx.home.x, ctx.home.y);
    if (!supply) return;
    const near = centers.some((b) => tilesToRect(b.x, b.y, supply) <= DEFAULT_AI.EXPAND_SUPPLY_TILES);
    if (near || this.tooRisky(view, supply)) return;
    // Yangi markaz energiya yeydi: yetmasa — avval stansiya (qonun 01, 13-band)
    const { produced, used } = view.me.power ?? { produced: 0, used: 0 };
    if (used - BUILDING_STATS.supplyCenter.power > produced) {
      this.buildExtraPower(view, ctx, cmds, builder);
      return;
    }
    const cost = BUILDING_STATS.supplyCenter.cost;
    if (ctx.money < cost) {
      this.reserve = cost;
      return;
    }
    const place = this.spotNearSupply(view, supply);
    if (!place) return;
    cmds.push({ type: COMMANDS.BUILD, buildingType: 'supplyCenter', tx: place.tx, ty: place.ty, builderId: builder.id });
    ctx.money -= cost;
  }

  /** Shtab yo'q: eski joyida (bo'lmasa xavfsiz joyda) qayta qurish; pul yetmasa — zaxira (qonun 03, 10-band). */
  rebuildHq(view, ctx, cmds, builder) {
    const cost = BUILDING_STATS.hq.cost;
    if (ctx.money < cost) {
      this.reserve = cost;
      return;
    }
    const spot = this.hqSpot && this.canPlace(view, 'hq', this.hqSpot.tx, this.hqSpot.ty)
      ? this.hqSpot
      : this.findSpot(view, ctx, 'hq', true);
    if (!spot) return;
    cmds.push({ type: COMMANDS.BUILD, buildingType: 'hq', tx: spot.tx, ty: spot.ty, builderId: builder.id });
    ctx.money -= cost;
  }

  /** Qo'shimcha energiya stansiyasi xavfsiz joyga (pul yetmasa — zaxira). */
  buildExtraPower(view, ctx, cmds, builder) {
    const cost = BUILDING_STATS.powerPlant.cost;
    if (ctx.money < cost) {
      this.reserve = cost;
      return;
    }
    const place = this.findSpot(view, ctx, 'powerPlant', true);
    if (!place) return;
    cmds.push({ type: COMMANDS.BUILD, buildingType: 'powerPlant', tx: place.tx, ty: place.ty, builderId: builder.id });
    ctx.money -= cost;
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

  /** Ombor dushman bazasiga o'z bazamizdan yaqinroqmi (kengayish formulasi, qonun 06, 3-band). */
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
    const m = DEFAULT_AI.PLACE_MARGIN;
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
          if (this.canPlace(view, 'supplyCenter', tx, ty)) return { tx, ty, w, h };
        }
      }
    }
    return null;
  }

  /** Joy xavfsizmi: SAFE_RADIUS ichida ko'rinib turgan dushman jangchisi yo'q. */
  isSafe(ctx, area) {
    return !ctx.enemyFighters.some((e) => tilesToRect(e.x, e.y, area) <= AI.SAFE_RADIUS);
  }

  /** Shtab atrofida halqalab: o'z zonasi ichida, atrofida PLACE_MARGIN bo'sh joy bilan, hududdagi birinchi joy. */
  findSpot(view, ctx, type, safeOnly = false) {
    // Ta'minot markazi — uy omboriga (shtabga eng yaqin qutili ombor) yaqin
    if (type === 'supplyCenter') {
      const supply = this.nearestSupply(view, ctx.home.x, ctx.home.y);
      return supply ? this.spotNearSupply(view, supply) : null;
    }
    const cx = ctx.home.tx + Math.floor(ctx.home.w / 2);
    const cy = ctx.home.ty + Math.floor(ctx.home.h / 2);
    // Minora — mudofaa aylanasida, kirish yo'li tomonga (qonun 06, 8-band); joy topilmasa — oddiy spiral
    if (type === 'tower') {
      const spot = this.defenseSpot(view, ctx, cx, cy, safeOnly);
      if (spot) return spot;
    }
    return this.spotAround(view, ctx, type, cx, cy, BASE_SIZE, safeOnly);
  }

  /** Markaz atrofida halqama-halqa (r = 1..maxR) birinchi mos joy: baza hududida, bo'sh (chetida PLACE_MARGIN), rejadagi joylarga tegmaydi. */
  spotAround(view, ctx, type, cx, cy, maxR, safeOnly) {
    const grid = view.grid;
    const { w, h } = BUILDING_STATS[type];
    const m = DEFAULT_AI.PLACE_MARGIN;
    const planned = this.plan(view).filter((s) => !s.auto); // base.js dagi joylar (devor, darvoza yonidagi minora) band qilinmaydi
    for (let r = 0; r <= maxR; r++) {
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
          if (this.canPlace(view, type, tx, ty)) return area;
        }
      }
    }
    return null;
  }

  /**
   * Mudofaa aylanasidagi minora joyi (qonun 06, 8-band; Generals: aylana = baza radiusi + qo'shimcha, "old" — kirish
   * yo'li yo'nalishi, keyin navbatma-navbat). Yo'nalishlar: approaches center → side1 → side2 (xarita 05-8), ular
   * bo'lmasa — xarita markazi. Nechanchi minora ekani (mavjud minoralar soni) yo'nalishni tanlaydi; aylanadagi nuqta
   * atrofida DEFENSE_SEARCH_TILES radiusda eng yaqin bo'sh joy.
   */
  defenseSpot(view, ctx, cx, cy, safeOnly) {
    const dirs = [];
    const set = view.approaches?.[this.countryId];
    for (const name of ['center', 'side1', 'side2']) {
      const p = set?.[name]?.entry;
      if (p) dirs.push({ dx: p.tx - cx, dy: p.ty - cy });
    }
    if (!dirs.length) dirs.push({ dx: MAP_TILES / 2 - cx, dy: MAP_TILES / 2 - cy });
    const k = ctx.ownBuildings.filter((b) => b.type === 'tower').length;
    const d = dirs[k % dirs.length];
    const len = Math.hypot(d.dx, d.dy) || 1;
    const tx = Math.round(cx + (d.dx / len) * AI.DEFENSE_RING_TILES);
    const ty = Math.round(cy + (d.dy / len) * AI.DEFENSE_RING_TILES);
    return this.spotAround(view, ctx, 'tower', tx, ty, AI.DEFENSE_SEARCH_TILES, safeOnly);
  }

  // -------------------------------------------------------------------------
  // Ishlab chiqarish: aralash qo'shin (06, 10-band), pul to'plab o'tirmaslik
  // -------------------------------------------------------------------------

  unitCost(view, type) {
    if (!this.costCache.has(type)) {
      const fakeWorld = { countries: { [this.countryId]: { config: view.config } } };
      this.costCache.set(type, getUnitStats(fakeWorld, this.countryId, type).cost);
    }
    return this.costCache.get(type);
  }

  /** Bino chiqaradigan turlar: avval personality.preferredUnits tartibida, keyin qolganlari. */
  producible(view, b) {
    // Ishchilar (quruvchi, yig'uvchi) qo'shin aylanmasiga kirmaydi — ular produceWorkers da
    const available = [...(BUILDING_STATS[b.type]?.produces ?? []), ...(view.config?.extraProduction?.[b.type] ?? [])];
    const jetsFull = this.jetsFull(view);
    const list = available.filter((t) => !hasTag(t, 'worker') && !missingUnitRequirement(view.entities, this.countryId, t)
      && !(jetsFull && UNIT_STATS[t]?.jet)); // reaktivlar aerodrom o'rinlari bilan chegaralangan (qonun 02, 15-band)
    // Maxsus birlik — faqat kuchi sotib olingach (qonun 03, 6-band)
    if (view.config?.special?.producedAt === b.type && viewPowerLevel(view, 'special') > 0) list.push('special');
    const pref = this.personality.preferredUnits ?? [];
    return [...pref.filter((t) => list.includes(t)), ...list.filter((t) => !pref.includes(t))];
  }

  /** Yana nechta reaktiv olish mumkin: qo'nish joylari × JET.PAD_SLOTS − (tirik + navbatdagi) (Building.jetCapOf bilan bir xil hisob). */
  jetBudget(view) {
    let pads = 0;
    let jets = 0;
    for (const e of view.entities) {
      if (e.owner !== this.countryId) continue;
      if (e.kind === 'building') {
        if ((e.type === 'airfield' || e.type === 'techCenter') && e.completed && !e.selling && e.hp > 0) pads += 1;
        if (e.queue) jets += e.queue.filter((t) => UNIT_STATS[t]?.jet).length;
      } else if (e.jet && e.hp > 0) jets += 1;
    }
    return pads * JET.PAD_SLOTS - jets;
  }

  jetsFull(view) {
    return this.jetBudget(view) <= 0;
  }

  /** AI sur'ati puldan (AI.PACE): kambag'al ×POOR_FACTOR, boy ×WEALTHY_FACTOR, oraliq ×1. */
  paceFactor(money) {
    if (money < AI.PACE.POOR_MONEY) return AI.PACE.POOR_FACTOR;
    if (money > AI.PACE.WEALTHY_MONEY) return AI.PACE.WEALTHY_FACTOR;
    return 1;
  }

  /** Joriy to'lqinning jamoa shabloni (`aiPersonality.teams`, qonun 06, 4-band; manba-kod A-10) yoki null. */
  currentTeam() {
    const teams = this.personality.teams;
    if (!Array.isArray(teams) || teams.length === 0) return null;
    return teams[this.wave % teams.length] ?? null;
  }

  /**
   * Binoning navbatdagi birlik turi. Shablon bo'lsa — shu bino chiqara oladigan shablon turlaridan
   * (tirik + navbatdagi) ÷ kerak nisbati eng kichigi (teng bo'lsa shablon tartibi); tur "nusxa" chegarasiga
   * (kerak × (tugallangan nusxalar + 1)) yetgan bo'lsa olinmaydi — oldinda ketgan tur orqadagilarni kutadi.
   * Shablonda bu bino turi bo'lmasa (yoki hammasi chegarada) — null: bino qo'shin uchun hech narsa chiqarmaydi.
   * Shablon bo'lmasa — aylanma tartib (preferredUnits birinchi).
   */
  nextType(view, b, ctx = null) {
    const types = this.producible(view, b);
    const team = this.currentTeam();
    if (team?.units && ctx) {
      const copies = this.teamCopies(view, ctx, team);
      let best = null;
      let bestRatio = Infinity;
      for (const [type, want] of Object.entries(team.units)) {
        if (!(want > 0) || !types.includes(type)) continue;
        const have = ctx.typeCounts.get(type) ?? 0;
        if (have >= want * (copies + 1)) continue;
        const ratio = have / want;
        if (ratio < bestRatio) {
          best = type;
          bestRatio = ratio;
        }
      }
      return best;
    }
    return types[(this.typeCursor.get(b.id) ?? 0) % types.length];
  }

  /** Shablonning tugallangan nusxalari: chiqarsa bo'ladigan turlar bo'yicha min(bor ÷ kerak) (butun). */
  teamCopies(view, ctx, team) {
    let copies = Infinity;
    for (const [type, want] of Object.entries(team.units)) {
      if (!(want > 0)) continue;
      if (!ctx.ownBuildings.some((b) => b.completed && !b.selling && this.producible(view, b).includes(type))) continue; // hali chiqarib bo'lmaydi — hisobga kirmaydi
      copies = Math.min(copies, Math.floor((ctx.typeCounts.get(type) ?? 0) / want));
    }
    return copies === Infinity ? 0 : copies;
  }

  /** Har turdan nechta bor: tirik o'z birliklari + hamma navbatdagilar (shablon nisbati uchun). */
  typeCounts(view) {
    const counts = new Map();
    for (const e of view.entities) {
      if (e.owner !== this.countryId || e.hp <= 0) continue;
      if (e.kind === 'unit') counts.set(e.type, (counts.get(e.type) ?? 0) + 1);
      else for (const t of e.queue ?? []) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return counts;
  }

  /** Ishchilar: DEFAULT_AI.BUILDERS quruvchi (shtabda), har markazga COLLECTORS_PER_CENTER yig'uvchi. Qo'shindan oldin. */
  produceWorkers(view, ctx, cmds) {
    const queuedOf = (type) => ctx.ownBuildings.reduce((n, b) => n + (b.queue ?? []).filter((q) => q === type).length, 0);
    // UNIT_CAP: tirik birliklar + navbatdagilar (queueUnit bilan bir xil hisob)
    let units = ctx.ownUnits.length + ctx.ships.length + ctx.builders.length + ctx.collectors.length;
    for (const b of ctx.ownBuildings) units += b.queue?.length ?? 0;
    const order = (building, type) => {
      if (units >= UNIT_CAP) return false;
      const cost = this.unitCost(view, type);
      if (ctx.money < cost) {
        this.reserve = Math.max(this.reserve, cost);
        return false;
      }
      cmds.push({ type: COMMANDS.PRODUCE, buildingId: building.id, unitType: type });
      ctx.money -= cost;
      units += 1;
      return true;
    };
    if (ctx.builders.length + queuedOf('builder') < DEFAULT_AI.BUILDERS && ctx.hq?.completed && !ctx.hq.selling) {
      if (!order(ctx.hq, 'builder')) return;
    }
    const centers = ctx.ownBuildings.filter((b) => b.type === 'supplyCenter' && b.completed && !b.selling);
    const want = centers.length * DEFAULT_AI.COLLECTORS_PER_CENTER;
    let have = ctx.collectors.length + queuedOf('collector');
    for (const c of centers.sort((a, b) => a.queue.length - b.queue.length || a.id - b.id)) {
      if (have >= want) break;
      if (!order(c, 'collector')) return;
      have += 1;
    }
  }

  /** Navbatdagi kemalar soni (hamma binolarda). */
  queuedShips(ctx) {
    return ctx.ownBuildings.reduce((n, b) => n + (b.queue ?? []).filter((q) => UNIT_STATS[q]?.naval).length, 0);
  }

  research(view, ctx, cmds) {
    // Birinchi hujum uchun qo'shin yig'ilmaguncha ishlab chiqarish ustun.
    if (this.wave === 0 && this.phase !== 'attacking') return;
    if (view.me.research || !view.me.upgrades?.has('capture')) return;
    const priority = ['ammunition', 'training', 'composite', 'mines'];
    const power = view.me.power;
    if (power && power.produced - power.used < 2) priority.unshift('boost');
    for (const upgrade of priority) {
      if (view.me.upgrades.has(upgrade)) continue;
      const spec = UPGRADES[upgrade];
      const site = ctx.ownBuildings.find(b => b.type === spec.building && b.completed && !b.selling &&
        !b.upgrades?.has(upgrade));
      if (!site) continue;
      if (ctx.money - this.reserve < spec.cost) {
        // Bazani himoya qiladigan qo'shin bo'lsa, keyingi tadqiqot uchun pul yig'amiz.
        if (ctx.ownUnits.length >= 6 && !ctx.threats.length) return spec.cost;
        return;
      }
      cmds.push({ type: COMMANDS.RESEARCH, buildingId: site.id, upgrade });
      ctx.money -= spec.cost;
      return;
    }
  }

  produce(view, ctx, cmds) {
    this.produceWorkers(view, ctx, cmds);
    const researchBudget = this.research(view, ctx, cmds) ?? 0;
    // Shu qadamda buyurtma qilingan ishchilar hali bino navbatida ko'rinmaydi.
    const workers = cmds.filter(c => c.type === COMMANDS.PRODUCE).length;
    let units = workers + ctx.ownUnits.length + ctx.ships.length + ctx.builders.length + ctx.collectors.length;
    for (const b of ctx.ownBuildings) units += b.queue?.length ?? 0;
    // Pul MONEY_FLOAT dan oshsa — navbat to'liq to'ldiriladi (qonun 06, 10-band); kambag'al — qisqaroq navbat (A-8)
    const target = ctx.money > AI.MONEY_FLOAT ? PRODUCTION_QUEUE_MAX
      : Math.min(PRODUCTION_QUEUE_MAX, Math.max(1, Math.round(DEFAULT_AI.QUEUE_TARGET * this.paceFactor(ctx.money))));
    // Navbati bo'shroq bino birinchi. Navbatdagi birlikka pul yetmasa — bu safar hech kim sotib olmaydi:
    // aks holda arzon piyoda tank uchun pul to'planishiga hech qachon yo'l qo'ymaydi (aralash qo'shin, 06, 10-band).
    ctx.typeCounts = this.typeCounts(view); // jamoa shabloni nisbati uchun (A-10)
    const producers = ctx.ownBuildings
      .filter((b) => b.completed && !b.selling && this.producible(view, b).length > 0 && this.nextType(view, b, ctx) !== null)
      .sort((a, b) => a.queue.length - b.queue.length
        || this.unitCost(view, this.nextType(view, b, ctx)) - this.unitCost(view, this.nextType(view, a, ctx)) || a.id - b.id);
    let savingForHeavy = false;
    let shipsPlanned = ctx.ships.length + this.queuedShips(ctx);
    let jetsFree = this.jetBudget(view); // bir o'tishda ham chegaradan oshmaymiz
    for (const b of producers) {
      let queued = b.queue.length;
      while (queued < target && units < UNIT_CAP) {
        const cursor = this.typeCursor.get(b.id) ?? 0;
        const type = this.nextType(view, b, ctx);
        if (type === null) break; // shablonda bu bino turi yo'q
        // Kemalar soni chegaralangan (DEFAULT_AI.MAX_SHIPS) — chegarada port bu safar hech narsa chiqarmaydi
        if (UNIT_STATS[type]?.naval && shipsPlanned >= DEFAULT_AI.MAX_SHIPS) break;
        if (UNIT_STATS[type]?.jet && jetsFree <= 0) break;
        const cost = this.unitCost(view, type);
        const available = ctx.money - this.reserve - researchBudget;
        // Keep one other idle line working while saving for costly aircraft or ships.
        if (available < cost) {
          if (available <= AI.MONEY_FLOAT || cost <= AI.MONEY_FLOAT) return;
          savingForHeavy = true;
          break;
        }
        if (savingForHeavy && (queued > 0 || available - cost < AI.MONEY_FLOAT)) break;
        cmds.push({ type: COMMANDS.PRODUCE, buildingId: b.id, unitType: type });
        if (UNIT_STATS[type]?.naval) shipsPlanned += 1;
        if (UNIT_STATS[type]?.jet) jetsFree -= 1;
        this.typeCursor.set(b.id, cursor + 1);
        ctx.typeCounts.set(type, (ctx.typeCounts.get(type) ?? 0) + 1);
        ctx.money -= cost;
        queued += 1;
        units += 1;
        if (savingForHeavy) return;
      }
    }
  }

  // -------------------------------------------------------------------------
  // 06, 3-band: quduqlarni egallash (eng yaqin, dushmanga aniq yaqinroq bo'lmagan)
  // -------------------------------------------------------------------------

  /** Dushman bazalarining markazlari (bazaning joyi ma'lum — xarita ochiq, qonun 05, 9-band). */
  enemyBaseCenters(view) {
    const out = [];
    for (const id of COUNTRY_IDS) {
      if (id === this.countryId || !view.countries[id]?.alive) continue;
      const o = view.grid.baseOrigin(id);
      out.push({ id, x: (o.tx + BASE_SIZE / 2) * TILE_SIZE, y: (o.ty + BASE_SIZE / 2) * TILE_SIZE });
    }
    return out;
  }

  /** Egallashga arziydigan quduqlar, o'z shtabiga yaqinidan uzog'iga. */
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
    // expandPriority: bir vaqtda nechta quduqqa intiladi (kamida 1)
    const n = Math.max(1, Math.round((this.personality.expandPriority ?? 0) * list.length));
    return list.slice(0, n);
  }

  captureWells(view, ctx, cmds) {
    const alive = new Map(ctx.ownUnits.map((u) => [u.id, u]));
    const targets = this.targetWells(view, ctx);
    if (!view.me.upgrades?.has('capture')) {
      const b = ctx.ownBuildings.find(b => b.type === 'barracks' && b.completed && !b.selling);
      if (b && targets.length && !view.me.research && ctx.money >= CAPTURE_RESEARCH.cost) {
        cmds.push({ type: COMMANDS.RESEARCH, buildingId: b.id, upgrade: 'capture' });
        ctx.money -= CAPTURE_RESEARCH.cost;
      }
      return;
    }
    const targetIds = new Set(targets.map((t) => t.well.id));
    // O'lgan yoki vazifasi tugagan qo'riqchilarni bo'shatamiz
    for (const [uid, wid] of [...this.wellGuards]) {
      if (!alive.has(uid) || !targetIds.has(wid)) this.wellGuards.delete(uid);
    }
    const busy = new Set(this.wellGuards.keys());
    for (const t of targets) {
      const guards = [...this.wellGuards].filter(([, wid]) => wid === t.well.id).map(([uid]) => alive.get(uid));
      // Yetib bormagan va to'xtab qolgan qo'riqchini qayta yuboramiz
      for (const g of guards) {
        if (!g.order) {
          cmds.push({ type: COMMANDS.CAPTURE, unitIds: [g.id], wellId: t.well.id });
        }
      }
      for (let i = guards.length; i < DEFAULT_AI.WELL_GUARDS; i++) {
        const free = ctx.ownUnits
          .filter((u) => hasTag(u, 'capturer') && u.garrisonId == null && !busy.has(u.id) && !u.order)
          .sort((a, b) => tilesBetween(a.x, a.y, t.x, t.y) - tilesBetween(b.x, b.y, t.x, t.y) || a.id - b.id)[0];
        if (!free) return;
        this.wellGuards.set(free.id, t.well.id);
        busy.add(free.id);
        cmds.push({ type: COMMANDS.CAPTURE, unitIds: [free.id], wellId: t.well.id });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 06, 5-band: dushman tanlash
  // -------------------------------------------------------------------------

  chooseEnemy(view) {
    const cur = this.enemy ? view.countries[this.enemy] : null;
    // Joriy dushman faqat o'yindan chiqsa yoki birligi qolmasa almashtiriladi
    if (cur?.alive && cur.armyValue > 0) return;
    const myOrigin = view.grid.baseOrigin(this.countryId);
    const bases = this.enemyBaseCenters(view);
    let best = null;
    for (const b of bases) {
      const o = view.grid.baseOrigin(b.id);
      let score = Math.hypot(o.tx - myOrigin.tx, o.ty - myOrigin.ty);
      // Boshqa davlat allaqachon hujum qilayotgan dushmanga jarima (AI'lar bittasiga yopirilmasin)
      const targeted = view.entities.some((e) => e.kind === 'unit' && e.owner !== this.countryId && e.owner !== b.id
        && view.grid.isInBaseArea(b.id, Math.floor(e.x / TILE_SIZE), Math.floor(e.y / TILE_SIZE)));
      if (targeted) score += AI.ENEMY_TARGETED_PENALTY;
      const noUnits = view.countries[b.id].armyValue <= 0; // birligi yo'q dushman — oxiriga
      if (!best || noUnits < best.noUnits || (noUnits === best.noUnits && score < best.score)) {
        best = { id: b.id, score, noUnits };
      }
    }
    this.enemy = best?.id ?? null;
  }

  // -------------------------------------------------------------------------
  // Qo'shin: mudofaa, hujum (attackWhenArmyValue), nishon tanlash (06, 6-band)
  // -------------------------------------------------------------------------

  rallyPoint(ctx) {
    const dx = MAP_PX / 2 - ctx.home.x;
    const dy = MAP_PX / 2 - ctx.home.y;
    const len = Math.hypot(dx, dy) || 1;
    const dist = (Math.max(ctx.home.w, ctx.home.h) / 2 + DEFAULT_AI.RALLY_DISTANCE) * TILE_SIZE;
    return { x: ctx.home.x + (dx / len) * dist, y: ctx.home.y + (dy / len) * dist };
  }

  /**
   * Hujum nuqtasi: dushman shtabi ko'rinsa — u; aks holda ko'rinib turgan eng yaqin binosi; aks holda tumandagi
   * arvohi (ilgari ko'rilgan bino, qonun 02, 12-band); hech biri bo'lmasa — dushman bazasi markazi.
   * Devor nishon emas: g'alaba uchun hisobga olinadigan binolar (qonun 03, 10-band).
   */
  objective(view, ctx) {
    const hq = ctx.enemies.find((e) => e.owner === this.enemy && e.type === 'hq');
    if (hq) return { x: hq.x, y: hq.y };
    const near = (list) => list
      .filter((b) => b.owner === this.enemy && b.type !== 'wall')
      .sort((p, q) => tilesBetween(p.x, p.y, ctx.home.x, ctx.home.y) - tilesBetween(q.x, q.y, ctx.home.x, ctx.home.y)
        || p.id - q.id)[0];
    const seen = near(ctx.enemies.filter((e) => e.kind === 'building'));
    if (seen) return { x: seen.x, y: seen.y };
    const ghost = near(view.ghosts ?? []);
    if (ghost) return { x: ghost.x, y: ghost.y };
    return this.enemyBaseCenters(view).find((b) => b.id === this.enemy) ?? null;
  }

  /** Joriy to'lqin uchun qo'shin qiymati chegarasi: har to'lqin kattaroq, WAVE_MAX gacha (qonun 06, 4-band). */
  waveThreshold() {
    const base = this.personality.attackWhenArmyValue ?? Infinity;
    const n = Math.min(this.wave, AI.WAVE_MAX[this.difficulty] - 1);
    return base * (1 + AI.WAVE_GROWTH * n);
  }

  /**
   * Dushman bazasiga 3 yo'l tartibda: markaz, qanot (o'z bazamizga yaqinroq yon kirish), orqa eshik (05, 8-band).
   * Yo'llar bo'lmasa — bo'sh ro'yxat.
   */
  routesTo(view, ctx, enemyId) {
    const set = view.approaches?.[enemyId];
    if (!set) return [];
    const px = (p) => ({ x: (p.tx + 0.5) * TILE_SIZE, y: (p.ty + 0.5) * TILE_SIZE });
    const make = (name, a) => ({ name, entry: px(a.entry), gather: px(a.gather) });
    const sides = [set.side1, set.side2].filter(Boolean)
      .map((a) => ({ a, d: tilesBetween(ctx.home.x, ctx.home.y, px(a.gather).x, px(a.gather).y) }))
      .sort((p, q) => p.d - q.d);
    const out = [];
    if (set.center) out.push(make('center', set.center));
    if (sides[0]) out.push(make('flank', sides[0].a));
    if (sides[1]) out.push(make('backdoor', sides[1].a));
    return out;
  }

  /** To'lqinni orqaga qaytarish: keyingi to'lqin kattaroq va boshqa yo'ldan. */
  endWave(ctx, army, cmds) {
    if (this.phase === 'attacking') this.wave += 1;
    this.phase = 'idle';
    this.route = null;
    const rally = this.rallyPoint(ctx);
    cmds.push({ type: COMMANDS.MOVE, unitIds: army.map((u) => u.id), x: rally.x, y: rally.y });
  }

  // Faqat hozir ko'rinayotgan bo'sh postga yaqin piyodani ajratamiz.
  occupyPost(view, ctx, army, cmds) {
    if (ctx.threats.length || army.length < TACTICS.OUTPOST_MIN || !view.ruins?.length) return;
    for (const u of army) {
      if (!hasTag(u, 'garrison') || u.order || u.targetId != null) continue;
      const post = view.ruins.filter(r => {
        if (r.style !== 'relay' && r.style !== 'garage') return false;
        const { tx, ty } = view.grid.worldToTile(r.x, r.y);
        if (view.fog && view.fog[ty * view.grid.width + tx] !== FOG.VISIBLE) return false;
        return !r.owner && r.hp > r.maxHp * GARRISON.EVICT_HP_RATIO
          && tilesBetween(u.x, u.y, r.x, r.y) <= TACTICS.OUTPOST_RANGE
          && !view.entities.some(e => e.owner === u.owner && e.order?.ruinId === r.id);
      }).sort((a, b) => tilesBetween(u.x, u.y, a.x, a.y) - tilesBetween(u.x, u.y, b.x, b.y))[0];
      if (!post) continue;
      cmds.push({ type: COMMANDS.ENTER, unitIds: [u.id], ruinId: post.id });
      army.splice(army.indexOf(u), 1);
      return;
    }
  }

  launchWave(view, ctx, army, cmds) {
    const side = this.difficulty !== 'easy' && army.length >= TACTICS.FLANK_MIN
      ? this.routesTo(view, ctx, this.enemy).find(r => r.name !== this.route.name && r.name !== 'center') : null;
    const flank = side ? [...army].sort((a, b) => b.speed - a.speed || a.id - b.id).slice(0, Math.floor(army.length * TACTICS.FLANK_SHARE)) : [];
    const send = (group, route) => cmds.push({ type: COMMANDS.ATTACK_MOVE, unitIds: group.map(u => u.id), ...route.entry });
    send(army.filter(u => !flank.includes(u)), this.route);
    if (flank.length) send(flank, side);
  }

  commandArmy(view, ctx, cmds) {
    const army = ctx.ownUnits.filter(u => u.garrisonId == null && u.order?.type !== 'enter' && !this.wellGuards.has(u.id));
    this.occupyPost(view, ctx, army, cmds);
    if (army.length === 0) return;
    const value = army.reduce((s, u) => s + (u.cost ?? 0), 0);
    const threshold = this.waveThreshold();

    // Qo'shin kamayib ketdi yoki dushman yo'q / almashdi — to'lqin tugaydi
    if (this.phase !== 'idle'
      && (value < threshold * DEFAULT_AI.RETREAT_RATIO || !this.enemy || this.routeEnemy !== this.enemy)) {
      this.endWave(ctx, army, cmds);
      return;
    }
    // Yangi to'lqin: qo'shin yetarli va bazaga xavf yo'q — yo'l tanlab, uning boshida to'planamiz
    if (this.phase === 'idle' && this.enemy && value >= threshold && ctx.threats.length === 0) {
      const routes = this.routesTo(view, ctx, this.enemy);
      this.route = routes.length ? routes[this.wave % routes.length] : null;
      this.routeEnemy = this.enemy;
      this.phase = this.route ? 'gathering' : 'attacking';
      this.gatherSince = view.tick;
    }

    // To'planish paytida bazaga xavf — to'lqin bekor (raqami o'smaydi), qo'shin mudofaaga
    if (this.phase === 'gathering' && ctx.threats.length > 0) {
      this.phase = 'idle';
      this.route = null;
    }
    if (this.phase === 'gathering') {
      const g = this.route.gather;
      const far = army.filter((u) => tilesBetween(u.x, u.y, g.x, g.y) > DEFAULT_AI.GATHER_RADIUS);
      const waited = view.tick - this.gatherSince >= ticks(AI.TEAM_WAIT_SECONDS);
      if (far.length === 0 || waited) {
        // Hamma yig'ildi yoki 60 s o'tdi — birga kiramiz
        this.phase = 'attacking';
        this.launchWave(view, ctx, army, cmds);
        return;
      }
      const lost = far.filter((u) => !u.order || u.order.type !== 'move');
      if (lost.length) cmds.push({ type: COMMANDS.MOVE, unitIds: lost.map((u) => u.id), x: g.x, y: g.y });
      this.engage(ctx, army, cmds);
      return;
    }

    let goal = null;
    if (this.phase === 'attacking') {
      // Avval kirish nuqtasigacha, kimdir kirgach — bazaning o'ziga
      const entered = !this.route
        || army.some((u) => tilesBetween(u.x, u.y, this.route.entry.x, this.route.entry.y) <= DEFAULT_AI.ENTRY_RADIUS);
      goal = entered ? this.objective(view, ctx) : this.route.entry;
    } else if (ctx.threats.length > 0) {
      // Mudofaa: shtabga eng yaqin xavf tomon
      goal = [...ctx.threats].sort((a, b) => tilesBetween(a.x, a.y, ctx.home.x, ctx.home.y)
        - tilesBetween(b.x, b.y, ctx.home.x, ctx.home.y) || a.id - b.id)[0];
    }

    if (goal) {
      const idle = army.filter((u) => !u.order || u.order.type === 'move');
      if (idle.length) cmds.push({ type: COMMANDS.ATTACK_MOVE, unitIds: idle.map((u) => u.id), x: goal.x, y: goal.y });
      this.engage(ctx, army, cmds);
    } else {
      // Tinch payt: bo'sh birliklar yig'ilish nuqtasiga
      const rally = this.rallyPoint(ctx);
      const far = army.filter((u) => !u.order && tilesBetween(u.x, u.y, rally.x, rally.y) > DEFAULT_AI.RALLY_DISTANCE);
      if (far.length) cmds.push({ type: COMMANDS.MOVE, unitIds: far.map((u) => u.id), x: rally.x, y: rally.y });
      // Ishlab chiqaruvchi binolarning yig'ilish nuqtasi ham shu yerga (SET_RALLY, qonun 01, 14-band) — yangi birlik o'zi keladi
      for (const b of ctx.ownBuildings) {
        if (!b.completed || b.selling || !this.producible(view, b).length) continue;
        if (b.rallyX !== null && tilesBetween(b.rallyX, b.rallyY, rally.x, rally.y) <= DEFAULT_AI.RALLY_DISTANCE) continue;
        cmds.push({ type: COMMANDS.SET_RALLY, buildingId: b.id, x: rally.x, y: rally.y });
      }
    }
  }

  /** Nishon tanlash: easy — tasodifiy, normal — eng yaqin, hard — hammasi bitta nishonga. */
  engage(ctx, army, cmds) {
    const visible = new Set(ctx.enemies.map((e) => e.id));
    const near = (u) => {
      const inRange = ctx.enemies.filter((e) => distanceTo(u.x, u.y, e) / TILE_SIZE <= DEFAULT_AI.ENGAGE_RADIUS);
      const fighters = inRange.filter((e) => e.kind === 'unit' && e.damage > 0);
      return fighters.length ? fighters : inRange; // avval jangchilar, keyin qolganlari
    };
    const byTarget = new Map();
    const assign = (u, t) => {
      if (!t || u.targetId === t.id) return;
      if (!byTarget.has(t.id)) byTarget.set(t.id, []);
      byTarget.get(t.id).push(u.id);
    };

    if (this.targeting === 'focus') {
      // Qo'shin yaqinidagi eng zaif (jon kam) nishon — hamma unga
      const pool = new Map();
      for (const u of army) for (const e of near(u)) pool.set(e.id, e);
      const focus = [...pool.values()].sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
      if (!focus) return;
      for (const u of army) if (distanceTo(u.x, u.y, focus) / TILE_SIZE <= DEFAULT_AI.ENGAGE_RADIUS) assign(u, focus);
    } else {
      for (const u of army) {
        if (u.targetId && visible.has(u.targetId)) continue; // nishoni bor — tegmaymiz
        const options = near(u);
        if (options.length === 0) continue;
        if (this.targeting === 'random') {
          assign(u, this.rng.pick(options));
        } else {
          assign(u, options.sort((a, b) => distanceTo(u.x, u.y, a) - distanceTo(u.x, u.y, b) || a.id - b.id)[0]);
        }
      }
    }
    for (const [targetId, unitIds] of byTarget) cmds.push({ type: COMMANDS.ATTACK, unitIds, targetId });
  }

  // -------------------------------------------------------------------------
  // Qobiliyat (TZ: 5 shablon; qonun 06, 7-band — Q4 da general kuchlari bilan almashadi)
  // -------------------------------------------------------------------------

  useAbility(view, ctx, cmds) {
    const ability = view.config?.strategicStrike && ctx.ownBuildings.some(b =>
      b.type === 'techCenter' && b.completed && b.hp > 0 && !b.selling)
      ? view.config.strategicStrike : view.config?.ability;
    // Shtab (qurib bo'lingan) yo'q — general kuchi yo'q (qonun 03, 10-band); kuch sotib olinmagan — yo'q (03, 5-band)
    if (!ability || view.me.abilityCooldown > 0 || !ctx.hq?.completed || viewPowerLevel(view, 'ability') === 0) return;
    let at = null;
    switch (ability.type) {
      case 'airStrike':
        at = this.richestPoint(view, ctx, ability.radius); // eng qimmat nuqta (qonun 06, 7-band)
        break;
      case 'freeze':
        at = this.densestEnemyPoint(ctx, ability.radius, DEFAULT_AI.ABILITY_MIN_TARGETS);
        break;
      case 'camouflage': {
        // Hujum paytida qo'shin markazida
        const army = ctx.ownUnits.filter((u) => !this.wellGuards.has(u.id));
        if (this.phase === 'attacking' && army.length) {
          at = { x: army.reduce((s, u) => s + u.x, 0) / army.length, y: army.reduce((s, u) => s + u.y, 0) / army.length };
        }
        break;
      }
      case 'mobilize':
        // Bazaga hujum bo'lsa — askarlar xavf tomon
        if (ctx.threats.length) at = ctx.threats[0];
        break;
      case 'fortify': {
        const hurt = ctx.ownBuildings.some((b) => b.completed && b.hp < b.maxHp * DEFAULT_AI.FORTIFY_HP_RATIO);
        if (hurt && ctx.threats.length) at = ctx.home;
        break;
      }
      default:
        break;
    }
    if (at) cmds.push({ type: COMMANDS.ABILITY, x: at.x, y: at.y });
  }

  /** Eng ko'p dushman birligi to'plangan nuqta (radius plitka); kamida `min` ta bo'lmasa null. */
  densestEnemyPoint(ctx, radius, min) {
    const units = ctx.enemies.filter((e) => e.kind === 'unit');
    let best = 0;
    let at = null;
    for (const c of units) {
      const n = units.filter((e) => tilesBetween(e.x, e.y, c.x, c.y) <= radius).length;
      if (n > best) {
        best = n;
        at = c;
      }
    }
    return best >= min ? at : null;
  }

  /**
   * "Eng qimmat nuqta" (qonun 06, 7-band; manba-kod A-12): nomzodlar — ko'rinayotgan dushman obyektlari va arvoh
   * binolar; ball = radiusdagi obyektlar narxi × vazn (markazda 1, chetda EDGE_WEIGHT), havodagi birlik hisob emas,
   * dushman strategik quroli SUPERWEAPON_WEIGHT. Ball MIN_VALUE dan kam bo'lsa null. Teng bo'lsa — kichik id.
   */
  richestPoint(view, ctx, radiusTiles) {
    const r = radiusTiles * TILE_SIZE;
    const objects = [];
    for (const e of ctx.enemies) {
      if (e.kind === 'unit' && e.airborne) continue;
      objects.push(e);
    }
    const seen = new Set(objects.map((e) => e.id));
    for (const g of view.ghosts ?? []) {
      if (!seen.has(g.id) && g.owner !== this.countryId) objects.push(g);
    }
    const valueOf = (o) => {
      const base = o.kind === 'unit' ? (o.cost ?? UNIT_STATS[o.type]?.cost ?? 0) : (BUILDING_STATS[o.type]?.cost ?? 0);
      return o.type === 'superweapon' ? base * AI.VALUE_TARGET.SUPERWEAPON_WEIGHT : base;
    };
    let best = null;
    let bestScore = 0;
    for (const c of objects) {
      let score = 0;
      for (const o of objects) {
        const d = Math.hypot(o.x - c.x, o.y - c.y);
        if (d > r) continue;
        score += valueOf(o) * (1 - (1 - AI.VALUE_TARGET.EDGE_WEIGHT) * d / r);
      }
      if (score > bestScore || (score === bestScore && best && c.id < best.id)) {
        bestScore = score;
        best = c;
      }
    }
    return bestScore >= AI.VALUE_TARGET.MIN_VALUE ? { x: best.x, y: best.y, score: bestScore } : null;
  }

  // -------------------------------------------------------------------------
  // General kuchlari (qonun 03, 4–6-band; qonun 06, 7-band)
  // -------------------------------------------------------------------------

  /** Ochko bo'lsa — `aiPersonality.powerOrder` (yo'q bo'lsa DEFAULT_AI.POWER_ORDER) tartibida bitta kuch sotib oladi. */
  buyPowers(view, cmds) {
    const buy = nextPowerPurchase(view, this.personality.powerOrder);
    if (buy) cmds.push(buy);
  }

  /** Sotib olingan faol kuchlardan bittasini ishlatadi (tayyor bo'lsa va nishon bo'lsa). */
  usePowers(view, ctx, cmds) {
    if (!ctx.hq?.completed) return;
    const ready = (p) => viewPowerLevel(view, p) > 0 && !(view.me.powerCooldowns?.[p] > 0);
    const push = (power, at) => cmds.push({ type: COMMANDS.USE_POWER, power, x: at.x, y: at.y });
    // Og'ir zarba: dushman strategik quroli yoki shtabi, bo'lmasa katta to'plam
    if (ready('heavyStrike')) {
      const at = this.richestPoint(view, ctx, GENERAL_POWERS.heavyStrike.radius);
      if (at) return push('heavyStrike', at);
    }
    if (ready('strike')) {
      const at = this.richestPoint(view, ctx, GENERAL_POWERS.strike.radius + GENERAL_POWERS.strike.scatter);
      if (at) return push('strike', at);
    }
    // Desant: bazaga xavf bo'lsa — xavf ustiga; hujumda — ko'rinib turgan dushman binosi yoniga
    if (ready('paradrop')) {
      const at = ctx.threats[0] ?? (this.phase === 'attacking' ? ctx.enemies.find((e) => e.kind === 'building' && e.type !== 'wall') : null);
      if (at) return push('paradrop', at);
    }
    // Shoshilinch ta'mir: joni yarmidan tushgan o'z binosi ustiga
    if (ready('repair')) {
      const hurt = ctx.ownBuildings.find((b) => b.completed && b.type !== 'wall' && b.hp < b.maxHp * DEFAULT_AI.REPAIR_POWER_HP_RATIO);
      if (hurt) return push('repair', hurt);
    }
    // Razvedka: to'planish paytida dushman bazasi markazi
    if (ready('scout') && this.phase === 'gathering' && this.enemy && view.grid?.baseOrigin) {
      const o = view.grid.baseOrigin(this.enemy);
      if (o) return push('scout', { x: (o.tx + BASE_SIZE / 2) * TILE_SIZE, y: (o.ty + BASE_SIZE / 2) * TILE_SIZE });
    }
  }
}
