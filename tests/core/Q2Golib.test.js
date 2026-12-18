// Q2: g'alaba/yengilish (qonun 03, 10-band), statistika (03, 11-band), tuman va arvohlar (02, 12-band), radar (02, 13-band).
import { describe, it, expect } from 'vitest';
import { COMMANDS, REJECT } from '../../src/sim/core/Commands.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { createBuilding, placeBuilding, sellBuilding, hasRadar } from '../../src/sim/economy/Building.js';
import { useAbility } from '../../src/sim/economy/Abilities.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { STAT_KEYS } from '../../src/sim/core/World.js';
import { updateVision, ghostsOf, tileVisibleTo } from '../../src/sim/core/Vision.js';
import { BUILDING_STATS, FOG, TILE_SIZE, WELL_CAPTURE_BONUS, WELL_CAPTURE_SECONDS } from '../../src/sim/core/constants.js';
import { makeSim, hqOf, freeSpotNear, collect, run } from '../economy/helpers.js';

/** Binoni "o'ldiradi": keyingi step() da removeDead uni o'chiradi. */
function kill(e, by = null) {
  e.hp = 0;
  e.lastAttackerOwner = by;
}

function ready(w, owner, type) {
  const { tx, ty } = freeSpotNear(w, owner, type);
  return createBuilding(w, owner, type, tx, ty, true);
}

describe("Yengilish (qonun 03, 10-band)", () => {
  it("shtab yo'q qilinsa, boshqa binosi bor davlat o'ynayveradi", () => {
    const sim = makeSim();
    const w = sim.world;
    ready(w, 'usa', 'barracks');
    const out = collect(sim, EVENTS.COUNTRY_ELIMINATED);
    kill(hqOf(w, 'usa'), 'russia');
    sim.step();
    expect(w.countries.usa.alive).toBe(true);
    expect(out).toHaveLength(0);
  });

  it("devordan boshqa binosi qolmasa — chiqadi, birliklari yo'qoladi; kim buzgani yoziladi", () => {
    const sim = makeSim();
    const w = sim.world;
    const wall = ready(w, 'usa', 'wall');
    const out = collect(sim, EVENTS.COUNTRY_ELIMINATED);
    kill(hqOf(w, 'usa'), 'russia');
    sim.step();
    expect(w.countries.usa.alive).toBe(false);
    expect(out[0]).toMatchObject({ countryId: 'usa', byCountryId: 'russia' });
    expect(w.entities.has(wall.id)).toBe(false);
    expect(w.unitsOf('usa')).toHaveLength(0);
  });

  it("qurilayotgan bino ham hisobga olinadi", () => {
    const sim = makeSim();
    const w = sim.world;
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    expect(placeBuilding(w, 'usa', 'barracks', tx, ty).ok).toBe(true);
    kill(hqOf(w, 'usa'), 'russia');
    sim.step();
    expect(w.countries.usa.alive).toBe(true);
  });

  it("oxirgi binosini sotgan davlat ham chiqadi (hech kim yengmagan)", () => {
    const sim = makeSim();
    const w = sim.world;
    const b = ready(w, 'usa', 'barracks');
    const out = collect(sim, EVENTS.COUNTRY_ELIMINATED);
    kill(hqOf(w, 'usa'));
    sim.step();
    expect(sellBuilding(w, 'usa', b.id).ok).toBe(true);
    run(sim, 61);
    expect(out[0]).toMatchObject({ countryId: 'usa', byCountryId: null });
  });

  it("shtab yo'q bo'lsa qayta quriladi (500); bor bo'lsa — limitReached", () => {
    const sim = makeSim();
    const w = sim.world;
    ready(w, 'usa', 'barracks');
    const spot = freeSpotNear(w, 'usa', 'hq');
    expect(placeBuilding(w, 'usa', 'hq', spot.tx, spot.ty).reason).toBe(REJECT.LIMIT_REACHED);
    kill(hqOf(w, 'usa'), 'russia');
    sim.step();
    w.countries.usa.money = 1000;
    const r = placeBuilding(w, 'usa', 'hq', spot.tx, spot.ty);
    expect(r.ok).toBe(true);
    expect(w.countries.usa.money).toBe(1000 - BUILDING_STATS.hq.cost);
    expect(BUILDING_STATS.hq.cost).toBe(500);
  });

  it("shtab yo'q — general kuchi yo'q (noHq)", () => {
    const sim = makeSim();
    const w = sim.world;
    ready(w, 'usa', 'barracks');
    kill(hqOf(w, 'usa'), 'russia');
    sim.step();
    expect(useAbility(w, 'usa', 500, 500).reason).toBe(REJECT.NO_HQ);
  });
});

describe('Statistika (qonun 03, 11-band)', () => {
  it("7 raqam: chiqarilgan/yo'qotilgan/yo'q qilingan birlik va bino, topilgan pul", () => {
    const sim = makeSim();
    const w = sim.world;
    expect(Object.keys(w.countries.usa.stats)).toEqual([...STAT_KEYS]);
    // Boshlang'ich baza ham kiradi: shtab (1 bino) va quruvchi (1 birlik)
    expect(w.countries.usa.stats).toMatchObject({ unitsBuilt: 1, buildingsBuilt: 1 });
    const enemy = createUnit(w, 'russia', 'infantry', 100, 100);
    expect(w.countries.russia.stats.unitsBuilt).toBe(2);
    kill(enemy, 'usa');
    const b = ready(w, 'russia', 'barracks');
    expect(w.countries.russia.stats.buildingsBuilt).toBe(2);
    kill(b, 'usa');
    ready(w, 'russia', 'wall'); // devor bino soniga kirmaydi
    sim.step();
    expect(w.countries.russia.stats).toMatchObject({ unitsLost: 1, buildingsBuilt: 2, buildingsLost: 1 });
    expect(w.countries.usa.stats).toMatchObject({ unitsKilled: 1, buildingsKilled: 1 });
  });

  it("topilgan pul: quduq bonusi kiradi, sotishdan qaytgan pul kirmaydi", () => {
    const sim = makeSim();
    const w = sim.world;
    const well = w.wells.find((x) => !x.owner);
    w.countries.usa.upgrades.add('capture');
    const soldier = createUnit(w, 'usa', 'infantry', (well.tx + 0.5) * TILE_SIZE, (well.ty + 0.5) * TILE_SIZE);
    sim.issueCommand('usa', { type: COMMANDS.CAPTURE, unitIds: [soldier.id], wellId: well.id });
    run(sim, WELL_CAPTURE_SECONDS * 10 - 1);
    const before = w.countries.usa.stats.moneyCollected;
    sim.step();
    expect(w.countries.usa.stats.moneyCollected).toBe(before + WELL_CAPTURE_BONUS);
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    const b = placeBuilding(w, 'usa', 'barracks', tx, ty).building;
    sellBuilding(w, 'usa', b.id);
    expect(w.countries.usa.stats.moneyCollected).toBe(before + WELL_CAPTURE_BONUS);
  });

  it('gameOver hodisasida stats bor', () => {
    const sim = makeSim();
    const over = collect(sim, EVENTS.GAME_OVER);
    for (const id of Object.keys(sim.world.countries).filter(id => id !== 'usa')) kill(hqOf(sim.world, id), 'usa');
    sim.step();
    expect(over[0].winner).toBe('usa');
    expect(over[0].stats.usa.buildingsKilled).toBe(Object.keys(sim.world.countries).length - 1);
  });
});

describe('Tuman (qonun 02, 12-band)', () => {
  it("yengilgan davlatga butun xarita ochiq", () => {
    const sim = makeSim();
    const w = sim.world;
    kill(hqOf(w, 'usa'), 'russia');
    sim.step();
    expect(w.countries.usa.alive).toBe(false);
    expect(w.vision.usa.every((v) => v === FOG.VISIBLE)).toBe(true);
    const r = hqOf(w, 'russia');
    expect(sim.getView('usa').entities.some((e) => e.id === r.id)).toBe(true);
  });

  it("qurilayotgan bino faqat o'z maydonini ochadi", () => {
    const sim = makeSim();
    const w = sim.world;
    const { tx, ty } = freeSpotNear(w, 'usa', 'barracks');
    const s = BUILDING_STATS.barracks;
    // Joyni olisdan tanlaymiz: shtab ko'rmaydigan joy bo'lmasa ham, plitka holatini to'g'ridan-to'g'ri tekshiramiz
    const b = createBuilding(w, 'usa', 'barracks', tx, ty, false);
    w.vision.usa.fill(FOG.EXPLORED);
    w.visionLit.usa.length = 0;
    for (const e of [...w.entities.values()]) if (e.owner === 'usa' && e.id !== b.id) w.removeEntity(e.id);
    for (const wl of w.wells) if (wl.owner === 'usa') wl.owner = null;
    updateVision(w);
    expect(tileVisibleTo(w, 'usa', tx, ty)).toBe(true);
    expect(tileVisibleTo(w, 'usa', tx + s.w + 3, ty)).toBe(false);
  });

  it("dushman binosi arvohi: tumanda oxirgi ko'ringan holatda qoladi, yo'q bo'lgani qayta ko'rilganda o'chadi", () => {
    const sim = makeSim();
    const w = sim.world;
    const enemy = ready(w, 'russia', 'barracks');
    const scout = createUnit(w, 'usa', 'infantry', enemy.x, enemy.y + 2 * TILE_SIZE);
    updateVision(w);
    expect(ghostsOf(w, 'usa')).toHaveLength(0); // hozir ko'rinadi — arvoh emas, o'zi
    w.removeEntity(scout.id);
    w.tick += FOG.LINGER_SECONDS * 10;
    updateVision(w);
    const g = ghostsOf(w, 'usa').find((x) => x.id === enemy.id);
    expect(g).toMatchObject({ type: 'barracks', owner: 'russia', hp: enemy.hp });
    enemy.hp -= 100; // tumanda shikast — arvohda bilinmaydi
    updateVision(w);
    expect(ghostsOf(w, 'usa').find((x) => x.id === enemy.id).hp).toBe(enemy.hp + 100);
    expect(sim.getView('usa').ghosts.some((x) => x.id === enemy.id)).toBe(true);
    w.removeEntity(enemy.id);
    updateVision(w);
    expect(ghostsOf(w, 'usa').some((x) => x.id === enemy.id)).toBe(true); // hali ko'rilmagan — arvoh turibdi
    createUnit(w, 'usa', 'infantry', enemy.x, enemy.y + 2 * TILE_SIZE);
    updateVision(w);
    expect(ghostsOf(w, 'usa').some((x) => x.id === enemy.id)).toBe(false);
  });
});

describe('Radar (qonun 02, 13-band)', () => {
  it("qurilgan shtab va yetarli energiya bo'lsa bor; energiya kamomadida yoki shtabsiz — yo'q", () => {
    const sim = makeSim();
    const w = sim.world;
    sim.step();
    expect(hasRadar(w, 'usa')).toBe(true);
    expect(sim.getView('usa').hasRadar).toBe(true);
    ready(w, 'usa', 'tower'); // −3, stansiya yo'q
    sim.step();
    expect(hasRadar(w, 'usa')).toBe(false);
    ready(w, 'usa', 'powerPlant');
    sim.step();
    expect(hasRadar(w, 'usa')).toBe(true);
    kill(hqOf(w, 'usa'), 'russia');
    sim.step();
    expect(w.countries.usa.alive).toBe(true);
    expect(hasRadar(w, 'usa')).toBe(false);
  });

  it("BUILD 'hq' buyrug'i endi badBuilding emas", () => {
    const sim = makeSim();
    const rejected = collect(sim, EVENTS.COMMAND_REJECTED);
    const spot = freeSpotNear(sim.world, 'usa', 'hq');
    sim.issueCommand('usa', { type: COMMANDS.BUILD, buildingType: 'hq', tx: spot.tx, ty: spot.ty });
    sim.step();
    expect(rejected[0].reason).toBe(REJECT.LIMIT_REACHED);
  });
});
