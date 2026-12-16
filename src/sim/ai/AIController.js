// AIController.js — umumiy (standart) AI raqib (yadro; qonun 06-ai-taktika, Q1; kontrakt §8.4).
// Davlat zona.js da o'z createAI sini bermasa — shu ishlaydi. Faqat view ni o'qiydi va buyruq qaytaradi,
// odam bilan bir xil buyruqlar. AI ALDAMAYDI: qiyinlik pul, jon, zarar yoki tezlik qo'shmaydi — faqat nishon usuli.
import {
  AI, AI_DIFFICULTIES, DEFAULT_AI, TILE_SIZE, TICKS_PER_SECOND, MAP_PX, BASE_SIZE, BUILDING_STATS,
  PRODUCTION_QUEUE_MAX, UNIT_CAP, COUNTRY_IDS,
} from '../core/constants.js';
import { Rng } from '../core/Rng.js';
import { COMMANDS } from '../core/Commands.js';
import { distanceTo } from '../core/geometry.js';
import { isInTerritory } from '../economy/Building.js';
import { getUnitStats } from '../units/unitTypes.js';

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
    this.attacking = false;
    this.nextBuildTick = 0;
    this.nextThinkTick = 0;
    this.nextEnemyTick = 0;
    this.costCache = new Map();
  }

  /**
   * Har tik chaqiriladi.
   * @param {object} view — sim.getView(countryId) (CONTRACTS §8.5)
   * @returns {object[]} buyruqlar (CONTRACTS §6)
   */
  onTick(view) {
    if (!view?.me?.alive) return [];
    const ctx = this.readView(view);
    if (!ctx.hq) return [];
    const cmds = [];
    if (view.tick >= this.nextBuildTick) {
      this.nextBuildTick = view.tick + ticks(AI.BUILD_PASS_SECONDS);
      this.buildPass(view, ctx, cmds);
    }
    if (view.tick >= this.nextThinkTick) {
      this.nextThinkTick = view.tick + ticks(DEFAULT_AI.THINK_SECONDS);
      if (view.tick >= this.nextEnemyTick) {
        this.nextEnemyTick = view.tick + ticks(AI.ENEMY_REASSESS_SECONDS);
        this.chooseEnemy(view);
      }
      this.produce(view, ctx, cmds);
      this.captureWells(view, ctx, cmds);
      this.commandArmy(view, ctx, cmds);
      this.useAbility(view, ctx, cmds);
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
    for (const e of view.entities) {
      if (e.owner === me) (e.kind === 'unit' ? ownUnits : ownBuildings).push(e);
      else if (e.hp > 0) enemies.push(e);
    }
    const hq = ownBuildings.find((b) => b.type === 'hq') ?? null;
    const enemyFighters = enemies.filter((e) => e.kind === 'unit' && e.damage > 0);
    // Xavf: o'z binolarimizdan SAFE_RADIUS ichidagi ko'rinib turgan dushman jangchilari
    const threats = enemyFighters.filter((e) => ownBuildings.some((b) => tilesToRect(e.x, e.y, b) <= AI.SAFE_RADIUS));
    return { ownUnits, ownBuildings, enemies, enemyFighters, threats, hq, money: view.me.money };
  }

  // -------------------------------------------------------------------------
  // 06, 1–2-band: baza shabloni va qurish sikli
  // -------------------------------------------------------------------------

  /** base.js → xarita koordinatasidagi qurish ro'yxati; kazarma/zavod yo'q bo'lsa — avtomatik joy bilan qo'shiladi. */
  plan(view) {
    if (this.buildPlan) return this.buildPlan;
    const grid = view.grid;
    const me = this.countryId;
    const out = [];
    const at = (type, lx, ly) => {
      const s = BUILDING_STATS[type];
      if (!s) return;
      out.push({ type, ...grid.localToMap(me, lx, ly, s.w, s.h), w: s.w, h: s.h });
    };
    for (const b of this.base?.buildings ?? []) if (b.type !== 'hq') at(b.type, b.tx, b.ty);
    // Qonun 06, 9-band (Q1): kazarma → minora → zavod. Shablonda yo'g'i — avtomatik joyga
    for (const type of ['barracks', 'factory']) {
      if (!out.some((s) => s.type === type)) out.push({ type, auto: true, w: BUILDING_STATS[type].w, h: BUILDING_STATS[type].h });
    }
    for (const [lx, ly] of this.base?.walls ?? []) at('wall', lx, ly);
    this.buildPlan = out;
    return out;
  }

  /** Ro'yxatdagi birinchi qurilmagan va xavfsiz joydagi bino: pul yetsa quriladi, yetmasa — bu safar hech narsa. */
  buildPass(view, ctx, cmds) {
    const tick = view.tick;
    this.reserve = 0;
    for (const slot of this.plan(view)) {
      let place = slot;
      if (slot.auto) {
        if (ctx.ownBuildings.some((b) => b.type === slot.type)) continue;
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
        if (!view.grid.isAreaFree(slot.tx, slot.ty, slot.w, slot.h)) continue;
        if (!isInTerritory(view.entities, this.countryId, slot)) continue;
      }
      if (!this.isSafe(ctx, place)) continue;
      const cost = BUILDING_STATS[slot.type].cost;
      if (ctx.money < cost) {
        this.reserve = cost;
        return;
      }
      cmds.push({ type: COMMANDS.BUILD, buildingType: slot.type, tx: place.tx, ty: place.ty });
      ctx.money -= cost;
      return;
    }
  }

  /** Joy xavfsizmi: SAFE_RADIUS ichida ko'rinib turgan dushman jangchisi yo'q. */
  isSafe(ctx, area) {
    return !ctx.enemyFighters.some((e) => tilesToRect(e.x, e.y, area) <= AI.SAFE_RADIUS);
  }

  /** Shtab atrofida halqalab: o'z zonasi ichida, atrofida PLACE_MARGIN bo'sh joy bilan, hududdagi birinchi joy. */
  findSpot(view, ctx, type) {
    const grid = view.grid;
    const { w, h } = BUILDING_STATS[type];
    const m = DEFAULT_AI.PLACE_MARGIN;
    const cx = ctx.hq.tx + Math.floor(ctx.hq.w / 2);
    const cy = ctx.hq.ty + Math.floor(ctx.hq.h / 2);
    const planned = this.plan(view).filter((s) => !s.auto); // base.js dagi joylar (devor, darvoza yonidagi minora) band qilinmaydi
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
          if (isInTerritory(view.entities, this.countryId, area)) return area;
        }
      }
    }
    return null;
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
    const list = [...(BUILDING_STATS[b.type]?.produces ?? [])];
    if (view.config?.special?.producedAt === b.type) list.push('special');
    const pref = this.personality.preferredUnits ?? [];
    return [...pref.filter((t) => list.includes(t)), ...list.filter((t) => !pref.includes(t))];
  }

  /** Binoning navbatdagi birlik turi (aylanma tartibda). */
  nextType(view, b) {
    const types = this.producible(view, b);
    return types[(this.typeCursor.get(b.id) ?? 0) % types.length];
  }

  produce(view, ctx, cmds) {
    let units = ctx.ownUnits.length;
    for (const b of ctx.ownBuildings) units += b.queue?.length ?? 0;
    // Pul MONEY_FLOAT dan oshsa — navbat to'liq to'ldiriladi (qonun 06, 10-band)
    const target = ctx.money > AI.MONEY_FLOAT ? PRODUCTION_QUEUE_MAX : DEFAULT_AI.QUEUE_TARGET;
    // Navbati bo'shroq bino birinchi. Navbatdagi birlikka pul yetmasa — bu safar hech kim sotib olmaydi:
    // aks holda arzon piyoda tank uchun pul to'planishiga hech qachon yo'l qo'ymaydi (aralash qo'shin, 06, 10-band).
    const producers = ctx.ownBuildings
      .filter((b) => b.completed && this.producible(view, b).length > 0)
      .sort((a, b) => a.queue.length - b.queue.length
        || this.unitCost(view, this.nextType(view, b)) - this.unitCost(view, this.nextType(view, a)) || a.id - b.id);
    for (const b of producers) {
      let queued = b.queue.length;
      while (queued < target && units < UNIT_CAP) {
        const cursor = this.typeCursor.get(b.id) ?? 0;
        const type = this.nextType(view, b);
        const cost = this.unitCost(view, type);
        if (ctx.money - cost < this.reserve) return;
        cmds.push({ type: COMMANDS.PRODUCE, buildingId: b.id, unitType: type });
        this.typeCursor.set(b.id, cursor + 1);
        ctx.money -= cost;
        queued += 1;
        units += 1;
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
      const dOwn = tilesBetween(ctx.hq.x, ctx.hq.y, wx, wy);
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
        if (!g.order && tilesBetween(g.x, g.y, t.x, t.y) > 1) {
          cmds.push({ type: COMMANDS.MOVE, unitIds: [g.id], x: t.x, y: t.y });
        }
      }
      for (let i = guards.length; i < DEFAULT_AI.WELL_GUARDS; i++) {
        const free = ctx.ownUnits
          .filter((u) => u.archetype === 'infantry' && !busy.has(u.id) && !u.order)
          .sort((a, b) => tilesBetween(a.x, a.y, t.x, t.y) - tilesBetween(b.x, b.y, t.x, t.y) || a.id - b.id)[0];
        if (!free) return;
        this.wellGuards.set(free.id, t.well.id);
        busy.add(free.id);
        cmds.push({ type: COMMANDS.MOVE, unitIds: [free.id], x: t.x, y: t.y });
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
    const dx = MAP_PX / 2 - ctx.hq.x;
    const dy = MAP_PX / 2 - ctx.hq.y;
    const len = Math.hypot(dx, dy) || 1;
    const dist = (Math.max(ctx.hq.w, ctx.hq.h) / 2 + DEFAULT_AI.RALLY_DISTANCE) * TILE_SIZE;
    return { x: ctx.hq.x + (dx / len) * dist, y: ctx.hq.y + (dy / len) * dist };
  }

  /** Hujum nuqtasi: dushman shtabi ko'rinsa — u, aks holda dushman bazasi markazi. */
  objective(view, ctx) {
    const hq = ctx.enemies.find((e) => e.owner === this.enemy && e.type === 'hq');
    if (hq) return { x: hq.x, y: hq.y };
    return this.enemyBaseCenters(view).find((b) => b.id === this.enemy) ?? null;
  }

  commandArmy(view, ctx, cmds) {
    const army = ctx.ownUnits.filter((u) => !this.wellGuards.has(u.id));
    if (army.length === 0) return;
    const value = army.reduce((s, u) => s + (u.cost ?? 0), 0);
    const threshold = this.personality.attackWhenArmyValue ?? Infinity;

    if (!this.attacking && this.enemy && value >= threshold) this.attacking = true;
    if (this.attacking && (value < threshold * DEFAULT_AI.RETREAT_RATIO || !this.enemy)) {
      this.attacking = false;
      const rally = this.rallyPoint(ctx);
      cmds.push({ type: COMMANDS.MOVE, unitIds: army.map((u) => u.id), x: rally.x, y: rally.y });
      return;
    }

    let goal = null;
    if (ctx.threats.length > 0 && !this.attacking) {
      // Mudofaa: shtabga eng yaqin xavf tomon
      goal = [...ctx.threats].sort((a, b) => tilesBetween(a.x, a.y, ctx.hq.x, ctx.hq.y)
        - tilesBetween(b.x, b.y, ctx.hq.x, ctx.hq.y) || a.id - b.id)[0];
    } else if (this.attacking) {
      goal = this.objective(view, ctx);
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
    const ability = view.config?.ability;
    if (!ability || view.me.abilityCooldown > 0) return;
    let at = null;
    switch (ability.type) {
      case 'airStrike':
      case 'freeze': {
        // Eng ko'p dushman birligi to'plangan nuqta
        const r = ability.radius;
        const units = ctx.enemies.filter((e) => e.kind === 'unit');
        let best = 0;
        for (const c of units) {
          const n = units.filter((e) => tilesBetween(e.x, e.y, c.x, c.y) <= r).length;
          if (n > best) {
            best = n;
            at = c;
          }
        }
        if (best < DEFAULT_AI.ABILITY_MIN_TARGETS) at = null;
        break;
      }
      case 'camouflage': {
        // Hujum paytida qo'shin markazida
        const army = ctx.ownUnits.filter((u) => !this.wellGuards.has(u.id));
        if (this.attacking && army.length) {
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
        if (hurt && ctx.threats.length) at = ctx.hq;
        break;
      }
      default:
        break;
    }
    if (at) cmds.push({ type: COMMANDS.ABILITY, x: at.x, y: at.y });
  }
}
