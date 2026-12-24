import { releasePassengers, syncPassengers, updateTransport } from '../units/Transport.js';
// Simulation.js — simulyatsiya sikli (egasi: Savron).
// Har step() = 1 tik (100 ms o'yin vaqti). Tizimlar CONTRACTS.md dagi qat'iy tartibda chaqiriladi.
import { updateSuperweapons } from '../economy/Superweapon.js';
import { updateMines } from '../economy/Mines.js';
import { updateGarrison } from '../units/Garrison.js';
import {
  COUNTRY_IDS, BUILDING_STATS, MAX_GAME_TICKS, WELL_SCORE, START_WITH, BASE_WALLS, hasTag,
  ONLINE, TICKS_PER_SECOND,
} from './constants.js';
import { World, refillUnlimitedMoney } from './World.js';
import { generateMap } from './MapGen.js';
import { EVENTS } from './Events.js';
import { processCommand } from './Commands.js';
import { isHidden } from './geometry.js';
import { initVision, updateVision, isVisibleTo, ghostsOf } from './Vision.js';
import { COUNTRIES as DEFAULT_COUNTRIES } from '../../countries/index.js';
import { updateEconomy } from '../economy/Economy.js';
import { updateProduction, createBuilding, spawnPoint, hasRadar } from '../economy/Building.js';
import { createUnit } from '../units/Unit.js';
import { updateAbilities } from '../economy/Abilities.js';
import { updateGeneralPowers, creditRankXp } from '../economy/GeneralPowers.js';
import { updateMovement } from '../units/Unit.js';
import { creditVeterancy } from '../units/Veterancy.js';
import { updateCombat } from '../units/Combat.js';
import { updateProjectiles } from '../units/Projectile.js';
import { validateCountry } from '../balance/validateCountry.js';

export class Simulation {
  /**
   * @param {object} [opts]
   * @param {number} [opts.seed=1] — urug'
   * @param {object} [opts.countries] — id → {config, base, drawSpecial}. Standart: src/countries/index.js
   * @param {object} [opts.controllers] — id → boshqaruvchi ({onTick(view) → cmd[]}) yoki null (odam o'yinchi)
   */
  constructor({ seed = 1, countries = DEFAULT_COUNTRIES, controllers = {} } = {}) {
    // 1) Har davlatni validator bilan tekshiramiz: qoidaga zid davlat bilan o'yin boshlanmaydi
    const ids = COUNTRY_IDS.filter((id) => countries[id]);
    for (const id of ids) {
      const { ok, errors } = validateCountry(countries[id].config, countries[id].base);
      if (!ok) throw new Error(`Davlat '${id}' qoidalarga mos emas:\n- ${errors.join('\n- ')}`);
    }

    // 2) Xarita va dunyo
    this.seed = seed;
    this.world = new World({ seed, map: generateMap(seed) });
    this.events = this.world.events;
    /** Ko'rinish uchun tezlik (simulyatsiya buni ishlatmaydi, GameScene o'qiydi). */
    this.speed = 1;
    /** Navbatdagi buyruqlar: keyingi step() boshida bajariladi. */
    this.commandQueue = [];

    // 3) Davlatlar va ularning bazalari
    for (const id of ids) {
      this.world.addCountry(id, countries[id].config, controllers[id] ?? null);
      this.loadBase(id, countries[id].base);
      // Uy qudug'i boshidan shu davlatniki (Generals'dagi baza yonidagi resurs)
      for (const w of this.world.wells) if (w.home === id) w.owner = id;
    }
    // 4) Tuman: boshlanishda har davlat faqat o'z zonasi atrofini ko'radi
    initVision(this.world);
    this.updateScores();
    /** Oxirgi binosini kim buzdi (yengilish kimdan ekanini yozish uchun). */
    this.lastBuildingKiller = {};
    this.trackStats();
  }

  /** Natija jadvali uchun 7 raqam (qonun 03, 11-band): hodisalardan hisoblanadi. Devor binolar soniga kirmaydi. */
  trackStats() {
    const stats = (id) => this.world.countries[id]?.stats;
    // Boshlang'ich baza ham hisobga kiradi (aks holda "yo'qotdi" "chiqardi" dan ko'p bo'lib qolardi)
    for (const e of this.world.entities.values()) {
      const s = stats(e.owner);
      if (!s) continue;
      if (e.kind === 'unit') s.unitsBuilt += 1;
      else if (e.type !== 'wall' && e.completed) s.buildingsBuilt += 1;
    }
    const lostAndKilled = (owner, killerOwner, lost, killed) => {
      const s = stats(owner);
      if (s) s[lost] += 1;
      const k = killerOwner && killerOwner !== owner ? stats(killerOwner) : null;
      if (k) k[killed] += 1;
    };
    this.events.on(EVENTS.UNIT_CREATED, (e) => {
      const s = stats(e.owner);
      if (s) s.unitsBuilt += 1;
    });
    this.events.on(EVENTS.BUILDING_COMPLETED, (e) => {
      const s = stats(e.owner);
      if (s && e.type !== 'wall') s.buildingsBuilt += 1;
    });
    this.events.on(EVENTS.UNIT_KILLED, (e) => lostAndKilled(e.owner, e.killerOwner, 'unitsLost', 'unitsKilled'));
    this.events.on(EVENTS.BUILDING_DESTROYED, (e) => {
      if (e.type !== 'wall') lostAndKilled(e.owner, e.killerOwner, 'buildingsLost', 'buildingsKilled');
    });
  }

  /** Joriy tik. */
  get tick() {
    return this.world.tick;
  }

  /** O'yin tugadimi. */
  get isOver() {
    return this.world.over;
  }

  /** G'olib davlat ID'si (tugamagan yoki g'olibsiz bo'lsa null). */
  get winner() {
    return this.world.winner;
  }

  /**
   * base.js ni (mahalliy koordinata 0..23) davlat burchagiga aks ettirib joylaydi.
   * START_WITH = 'shtab' (Generals'dagidek) bo'lsa — faqat shtab qo'yiladi, qolgan bazani o'yinchi o'zi quradi.
   * Joy band yoki xaritadan tashqari bo'lsa — xato (validator buni oldinroq ushlashi kerak).
   */
  loadBase(owner, base) {
    const grid = this.world.grid;
    const place = (type, lx, ly) => {
      const s = BUILDING_STATS[type];
      if (!s) throw new Error(`Baza '${owner}': noma'lum bino turi '${type}'`);
      const { tx, ty } = grid.localToMap(owner, lx, ly, s.w, s.h);
      const b = createBuilding(this.world, owner, type, tx, ty, true);
      if (!b) throw new Error(`Baza '${owner}': ${type} (${lx},${ly}) joyi band yoki xaritadan tashqarida`);
      return b;
    };
    const onlyHq = START_WITH === 'shtab';
    let hq = null;
    for (const b of base.buildings) {
      if (onlyHq && b.type !== 'hq') continue;
      const built = place(b.type, b.tx, b.ty);
      if (b.type === 'hq') hq = built;
    }
    if (!onlyHq && BASE_WALLS) for (const [lx, ly] of base.walls ?? []) place('wall', lx, ly);
    // Shtab + 1 quruvchi bilan boshlanadi (qonun 01, 1-band)
    const p = hq ? spawnPoint(this.world, hq) : null;
    if (p) createUnit(this.world, owner, 'builder', p.x, p.y);
    this.world.countries[owner].decor = (base.decor ?? []).map((d) => {
      const w = d.w ?? 1;
      const h = d.h ?? 1;
      return { ...d, w, h, ...grid.localToMap(owner, d.tx, d.ty, w, h) };
    });
  }

  /**
   * Buyruq yuborish. Darhol bajarilmaydi: keyingi step() boshida navbat tartibida bajariladi.
   * Natija: rad etilsa 'commandRejected' hodisasi.
   */
  issueCommand(countryId, cmd) {
    if (this.replay?.playing) return false;
    this.commandQueue.push({ countryId, cmd });
    return true;
  }

  /** Bitta tik. Tizimlar tartibi CONTRACTS.md da — o'zgartirilmaydi. */
  step() {
    const world = this.world;
    if (world.over) return;

    // Interpolyatsiya uchun oldingi joylar
    for (const e of world.entities.values()) {
      e.prevX = e.x;
      e.prevY = e.y;
    }

    this.replay?.beforeStep(world.tick, this.commandQueue);
    // 0) Boshqaruvchilardan buyruqlar (COUNTRY_IDS tartibida)
    for (const id of COUNTRY_IDS) {
      const c = world.countries[id];
      if (!c || !c.alive || !c.controller) continue;
      const cmds = c.controller.onTick(this.getView(id)) ?? [];
      // To'g'ridan-to'g'ri navbatga: onlayn Match issueCommand'ni o'rasa ham AI buyruqlari hamma joyda bir xil o'tadi
      for (const cmd of cmds) this.commandQueue.push({ countryId: id, cmd });
    }

    // 1) Buyruqlar
    const queue = this.commandQueue;
    this.commandQueue = [];
    for (const { countryId, cmd } of queue) processCommand(world, countryId, cmd);

    // 2) Iqtisod → 3) qurilish/ishlab chiqarish → 4) qobiliyatlar
    updateEconomy(world);
    updateProduction(world);
    updateAbilities(world);
    updateGeneralPowers(world);
    updateSuperweapons(world);
    updateMines(world);
    updateGarrison(world); // garnizon: kirish, chiqarish (qonun 02, 8-band)
    // 5) Harakat → 6) jang → 7) o'qlar
    updateTransport(world);
    updateMovement(world);
    syncPassengers(world);
    updateCombat(world);
    updateProjectiles(world);
    // 8) O'liklarni tozalash → tuman (kim nimani ko'radi)
    this.removeDead();
    updateVision(world);
    // Cheksiz pulli davlat: sarflangan pul qayta to'ldiriladi ("yig'ilgan pul" statistikasiga kirmaydi)
    refillUnlimitedMoney(world);
    // 9) Ochko va g'alaba tekshiruvi
    world.tick += 1;
    // Onlayn nazorat yig'indisi (R-2): har ONLINE.CHECKSUM_SECONDS da
    if (world.tick % (ONLINE.CHECKSUM_SECONDS * TICKS_PER_SECOND) === 0) world.emit(EVENTS.CHECKSUM, { checksum: world.checksum() });
    this.updateScores();
    this.checkVictory();
  }

  /** hp ≤ 0 bo'lgan entity'larni o'chiradi, hodisa chiqaradi, o'ldirganga ochko yozadi. */
  removeDead() {
    const world = this.world;
    const dead = [];
    for (const e of world.entities.values()) if (e.hp <= 0) dead.push(e);

    for (const e of dead) {
      if (!world.entities.has(e.id)) continue; // davlat chiqib ketganda allaqachon o'chgan
      const killerOwner = e.lastAttackerOwner;
      creditRankXp(world, e); // general unvoni (qonun 03, 4-band)
      creditVeterancy(world, e);
      if (e.kind === 'unit') {
        if (e.passengers?.length) releasePassengers(world, e);
        const value = e.cost ?? 0;
        world.removeEntity(e.id);
        this.creditKill(killerOwner, e.owner, value);
        world.emit(EVENTS.UNIT_KILLED, {
          unitId: e.id, owner: e.owner, type: e.type, x: e.x, y: e.y,
          killerId: e.lastAttackerId, killerOwner, value,
        });
      } else {
        const value = BUILDING_STATS[e.type]?.cost ?? 0;
        world.removeEntity(e.id);
        this.creditKill(killerOwner, e.owner, value);
        world.emit(EVENTS.BUILDING_DESTROYED, {
          buildingId: e.id, owner: e.owner, type: e.type, tx: e.tx, ty: e.ty, killerOwner, value,
        });
        if (e.type !== 'wall' && killerOwner && killerOwner !== e.owner) this.lastBuildingKiller[e.owner] = killerOwner;
      }
    }
    this.checkEliminations();
  }

  /**
   * Yengilish (qonun 03, 10-band): devordan boshqa birorta ham binosi (qurilayotgani ham) qolmagan davlat chiqadi.
   * Shtab yo'qligi yengilish emas — boshqa quruvchi uni qayta qurishi mumkin.
   */
  checkEliminations() {
    const world = this.world;
    const counted = new Set();
    for (const e of world.entities.values()) {
      if (e.kind === 'building' && e.type !== 'wall' && e.hp > 0) counted.add(e.owner);
    }
    for (const id of COUNTRY_IDS) {
      const c = world.countries[id];
      if (c && c.alive && !counted.has(id)) this.eliminate(id, this.lastBuildingKiller[id] ?? null);
    }
  }

  /** O'ldirgan davlatga yo'q qilingan dushman qiymatini yozadi. */
  creditKill(killerOwner, victimOwner, value) {
    if (!killerOwner || killerOwner === victimOwner) return;
    const k = this.world.countries[killerOwner];
    if (k) k.killValue += value;
  }

  /** Davlatni o'yindan chiqaradi: barcha birlik/binolari yo'qoladi, quduqlari bo'shaydi. */
  eliminate(countryId, byCountryId) {
    const world = this.world;
    const c = world.countries[countryId];
    if (!c || !c.alive) return;
    c.alive = false;
    c.abilityCooldown = 0;
    c.powerCooldowns = {};
    for (const e of [...world.entities.values()]) if (e.owner === countryId) world.removeEntity(e.id);
    world.projectiles = world.projectiles.filter((p) => p.owner !== countryId);
    for (const w of world.wells) {
      if (w.owner === countryId) w.owner = null;
      if (w.captureOwner === countryId) {
        w.captureOwner = null;
        w.captureProgress = 0;
      }
    }
    world.emit(EVENTS.COUNTRY_ELIMINATED, { countryId, byCountryId: byCountryId ?? null });
  }

  /** Ochko = tirik qo'shin (jangchilar) qiymati + yo'q qilingan dushman qiymati + har quduq uchun 50. */
  updateScores() {
    const world = this.world;
    const army = {};
    const wells = {};
    for (const id of Object.keys(world.countries)) {
      army[id] = 0;
      wells[id] = 0;
    }
    for (const e of world.entities.values()) {
      // Qo'shin qiymati — faqat jangchilar (ishchilar qurolsiz, qo'shin emas)
      if (e.kind === 'unit' && army[e.owner] !== undefined && !hasTag(e, 'worker')) army[e.owner] += e.cost ?? 0;
    }
    for (const w of world.wells) if (w.owner && wells[w.owner] !== undefined) wells[w.owner] += 1;
    for (const [id, c] of Object.entries(world.countries)) {
      c.armyValue = c.alive ? army[id] : 0;
      c.wells = c.alive ? wells[id] : 0;
      c.score = c.armyValue + c.killValue + c.wells * WELL_SCORE;
    }
  }

  /** Bitta davlat qolsa — g'alaba; 25 daqiqa o'tsa — ochko bo'yicha g'olib. */
  checkVictory() {
    const world = this.world;
    if (world.over) return;
    const ids = COUNTRY_IDS.filter((id) => world.countries[id]);
    const alive = ids.filter((id) => world.countries[id].alive);

    if (alive.length <= 1) {
      this.finish(alive[0] ?? null, 'conquest');
    } else if (world.tick >= MAX_GAME_TICKS) {
      // Teng ochkoda COUNTRY_IDS tartibida birinchisi (aniq va takrorlanadigan qoida)
      let best = alive[0];
      for (const id of alive) if (world.countries[id].score > world.countries[best].score) best = id;
      this.finish(best, 'timeout');
    }
  }

  finish(winner, reason) {
    const world = this.world;
    world.over = true;
    world.winner = winner;
    const scores = {};
    const stats = {};
    for (const [id, c] of Object.entries(world.countries)) {
      scores[id] = c.score;
      stats[id] = { ...c.stats };
    }
    world.emit(EVENTS.GAME_OVER, { winner, reason, scores, stats });
  }

  /**
   * Boshqaruvchi (AI) uchun dunyoning nusxasi. Faqat o'qish uchun: o'zgartirish ta'sir qilmaydi.
   * @param {string} countryId
   */
  getView(countryId) {
    const world = this.world;
    const countries = {};
    for (const [id, c] of Object.entries(world.countries)) {
      countries[id] = {
        upgrades: new Set(c.upgrades), research: c.research && { ...c.research },
        id, money: c.money, unlimitedMoney: Boolean(c.unlimitedMoney), alive: c.alive, score: c.score, wells: c.wells,
        armyValue: c.armyValue, killValue: c.killValue, abilityCooldown: c.abilityCooldown,
        rank: c.rank, rankXp: c.rankXp, powerPoints: c.powerPoints, powers: { ...c.powers }, powerCooldowns: { ...c.powerCooldowns },
        power: { ...(c.power ?? { produced: 0, used: 0 }) },
        stats: { ...c.stats },
      };
    }
    const entities = [];
    for (const e of world.entities.values()) {
      // Dushmanning ko'rinmas (camouflage) va tumandagi birlik/binolari AI ga ko'rsatilmaydi
      if (e.owner !== countryId && isHidden(e, world.tick)) continue;
      if (e.owner !== countryId && e.garrisonId != null) continue; // garnizondagi dushman ko'rinmaydi (xarobasi ko'rinadi)
      if (!isVisibleTo(world, countryId, e)) continue;
      const copy = { ...e };
      if (e.upgrades) copy.upgrades = new Set(e.upgrades);
      if (e.passengers) copy.passengers = e.owner === countryId ? [...e.passengers] : [];
      if (e.queue) copy.queue = [...e.queue];
      if (e.order) copy.order = { ...e.order };
      if (e.task) copy.task = { ...e.task };
      if (e.selling) copy.selling = { ...e.selling };
      if (e.path) copy.path = null; // yo'l ichki ma'lumot, AI ga kerak emas
      copy.effects = { ...e.effects };
      entities.push(copy);
    }
    return {
      tick: world.tick,
      countryId,
      me: countries[countryId] ?? null,
      config: world.countries[countryId]?.config ?? null,
      countries,
      entities,
      superweapons: world.superweapons.map(s => ({ ...s })),
      wells: world.wells.map((w) => ({ ...w })),
      ruins: world.ruins.map((r) => ({ ...r, garrison: [...r.garrison] })), // garnizon xarobalari (qonun 02, 8-band)
      supplies: world.supplies.map((s) => ({ ...s })),
      approaches: this.approachesView(), // AI yo'llari (qonun 05, 8-band): id → {center, side1, side2} // ta'minot omborlari (xarita obyekti, tumanda ham ko'rinadi)
      grid: world.grid, // faqat o'qish uchun (passable, worldToTile, ...)
      baseOrigin: world.countries[countryId] ? world.grid.baseOrigin(countryId) : null,
      // Tuman: Uint8Array (FOG.HIDDEN/EXPLORED/VISIBLE), indeks ty * grid.width + tx. Tuman o'chiq — null. Faqat o'qish.
      fog: world.vision?.[countryId] ?? null,
      // Tumandagi dushman binolarining oxirgi ko'ringan holati (qonun 02, 12-band) — nusxa
      ghosts: ghostsOf(world, countryId).map((g) => ({ ...g })),
      hasRadar: hasRadar(world, countryId), // minimap ishlaydimi (qonun 02, 13-band)
    };
  }

  /** AI yo'llari nusxasi (o'zgarmaydi — bir marta tuziladi). */
  approachesView() {
    if (!this.cachedApproaches) {
      const copy = JSON.parse(JSON.stringify(this.world.approaches ?? {}));
      for (const set of Object.values(copy)) {
        for (const a of Object.values(set)) {
          Object.freeze(a.entry);
          Object.freeze(a.gather);
          Object.freeze(a);
        }
        Object.freeze(set);
      }
      this.cachedApproaches = Object.freeze(copy);
    }
    return this.cachedApproaches;
  }

  /** Sahna yopilganda: obunalarni tozalash. */
  destroy() {
    this.events.clear();
    this.commandQueue = [];
  }
}
