// updateCombat va updateProjectiles testlari (Sardor, 4-qadam).
import { describe, it, expect } from 'vitest';
import { World } from '../../src/sim/core/World.js';
import { createUnit, updateMovement } from '../../src/sim/units/Unit.js';
import { updateCombat, damageMultiplier, applyDamage } from '../../src/sim/units/Combat.js';
import { updateProjectiles } from '../../src/sim/units/Projectile.js';
import { getUnitStats } from '../../src/sim/units/unitTypes.js';
import { createBuilding } from '../../src/sim/economy/Building.js';
import { Rng } from '../../src/sim/core/Rng.js';
import { distanceTo } from '../../src/sim/core/geometry.js';
import {
  MAP_TILES, TILE_SIZE, UNIT_STATS, ARMOR_MAX, UNIT_TUNING, BUILDING_STATS, TICKS_PER_SECOND,
} from '../../src/sim/core/constants.js';

/** Bo'sh xaritali dunyo. `configs` — davlat sozlamalari (maxsus birlik uchun). */
function makeWorld(configs = {}) {
  const world = new World({ seed: 1, map: { terrain: new Uint8Array(MAP_TILES * MAP_TILES), wells: [] } });
  for (const [id, config] of Object.entries(configs)) world.addCountry(id, config);
  return world;
}

const px = (t) => t * TILE_SIZE + TILE_SIZE / 2;

/** Simulation.step dagi tartib: harakat → jang → o'qlar → tik. O'liklarni testning o'zi tekshiradi. */
function run(world, ticks) {
  for (let i = 0; i < ticks; i++) {
    updateMovement(world);
    updateCombat(world);
    updateProjectiles(world);
    world.tick += 1;
  }
}

const ROCKET = {
  modifiers: {},
  special: {
    name: 'Raketa', archetype: 'vehicle', producedAt: 'factory',
    hp: 220, damage: 60, range: 11, speed: 0.8, buildTime: 16,
    vsInfantry: 1.2, vsVehicle: 0.8, vsBuilding: 1, minRange: 3, splash: 1, projectiles: 3,
  },
};

describe('Q3: raketachi va zirh', () => {
  it('raketa tankga to‘liq, minoraga chorak zarar beradi', () => {
    const world = makeWorld();
    expect(BUILDING_STATS.barracks.produces).toContain('rocket');
    const rocket = createUnit(world, 'usa', 'rocket', px(10), px(10));
    const tank = createUnit(world, 'russia', 'tank', px(13), px(10));
    run(world, TICKS_PER_SECOND);
    expect(tank.maxHp - tank.hp).toBeCloseTo(rocket.damage);
    expect(damageMultiplier(world, 'usa', 'rocket', { kind: 'building', type: 'tower' })).toBe(0.25);
    expect(damageMultiplier(world, 'usa', 'rocket', rocket)).toBe(0.1);
  });

  it('shtab portlashga qarshi, fortify jadvaldan keyin hisoblanadi', () => {
    const world = makeWorld();
    const hq = createBuilding(world, 'usa', 'hq', 10, 10, true);
    hq.armor = 0.1;
    hq.effects.armor = { bonus: 0.2, untilTick: 100 };
    expect(applyDamage(world, hq, 100, 1, 'russia', 'artillery')).toBeCloseTo(56);
  });

  it('maxsus qurol turi eski ko‘paytuvchilardan ustun', () => {
    const world = makeWorld({ russia: { special: { ...ROCKET.special, damageType: 'flame' } } });
    const inf = createUnit(world, 'usa', 'infantry', 0, 0);
    expect(damageMultiplier(world, 'russia', 'special', inf)).toBe(1.5);
  });

  it.each([
    ['tank', 'russia', 'infantry', true, true],
    ['tank', 'russia', 'rocket', true, true],
    ['tank', 'usa', 'infantry', true, false],
    ['tank', 'russia', 'infantry', false, false],
    ['tank', 'russia', 'tank', true, false],
    ['artillery', 'russia', 'infantry', true, false],
  ])('%s / %s / %s harakat=%s ezish=%s', (type, owner, target, moving, killed) => {
    const world = makeWorld();
    const victim = createUnit(world, owner, target, px(10) + 19, px(10));
    const vehicle = createUnit(world, 'usa', type, px(10), px(10));
    if (moving) vehicle.order = { type: 'move', x: px(20), y: px(10) };
    updateMovement(world);
    expect(victim.hp <= 0).toBe(killed);
    if (killed) expect(victim.lastAttackerId).toBe(vehicle.id);
  });
});

describe("Zarar ko'paytuvchilari", () => {
  it("Q3: qurol va zirh jadvali", () => {
    const world = makeWorld();
    const inf = createUnit(world, 'usa', 'infantry', 0, 0);
    const tank = createUnit(world, 'usa', 'tank', 0, 0);
    const bld = { kind: 'building' };
    expect(damageMultiplier(world, 'russia', 'tank', inf)).toBe(0.1);
    expect(damageMultiplier(world, 'russia', 'infantry', tank)).toBe(0.25);
    expect(damageMultiplier(world, 'russia', 'artillery', bld)).toBe(1);
    expect(damageMultiplier(world, 'russia', 'tank', tank)).toBe(1);
    expect(damageMultiplier(world, 'russia', 'infantry', inf)).toBe(1);
    expect(damageMultiplier(world, 'russia', 'tower', inf)).toBe(0.1);
  });

  it('maxsus birlik — config.special dagi vs* qiymatlari', () => {
    const world = makeWorld({ russia: ROCKET });
    const inf = createUnit(world, 'usa', 'infantry', 0, 0);
    const tank = createUnit(world, 'usa', 'tank', 0, 0);
    expect(damageMultiplier(world, 'russia', 'special', inf)).toBe(1.2);
    expect(damageMultiplier(world, 'russia', 'special', tank)).toBe(0.8);
    expect(damageMultiplier(world, 'russia', 'special', { kind: 'building' })).toBe(1);
  });

  it("zirh faqat binolarda, ARMOR_MAX dan oshmaydi; lastAttacker yoziladi; o'zinikiga zarar yo'q", () => {
    const world = makeWorld();
    const b = createBuilding(world, 'usa', 'barracks', 10, 10, true);
    b.armor = 0.5;
    b.effects.armor = { bonus: 0.6, untilTick: 1e9 };
    const hp = b.hp;
    applyDamage(world, b, 100, 77, 'russia', 'tank');
    expect(hp - b.hp).toBeCloseTo(100 * (1 - ARMOR_MAX));
    expect(b.lastAttackerId).toBe(77);
    expect(b.lastAttackerOwner).toBe('russia');
    expect(applyDamage(world, b, 100, 1, 'usa', 'tank')).toBe(0);
  });
});

describe('Nishon tanlash va otish', () => {
  it('turgan piyoda masofadagi dushmanga darhol uradi (1 s da damage)', () => {
    const world = makeWorld();
    const me = createUnit(world, 'usa', 'infantry', px(10), px(10));
    const enemy = createUnit(world, 'russia', 'infantry', px(13), px(10));
    run(world, 1);
    expect(me.targetId).toBe(enemy.id);
    expect(enemy.hp).toBe(UNIT_STATS.infantry.hp - UNIT_STATS.infantry.damage);
    expect(enemy.lastAttackerId).toBe(me.id);
    run(world, TICKS_PER_SECOND); // keyingi zarba 1 s dan keyin
    expect(enemy.hp).toBe(UNIT_STATS.infantry.hp - 2 * UNIT_STATS.infantry.damage);
  });

  it('eng yaqin dushman; birliklar binolardan oldin', () => {
    const world = makeWorld();
    const me = createUnit(world, 'usa', 'infantry', px(20), px(20));
    createBuilding(world, 'russia', 'wall', 21, 20, true); // juda yaqin bino
    createUnit(world, 'russia', 'infantry', px(23), px(20));
    const near = createUnit(world, 'russia', 'infantry', px(22), px(20));
    run(world, 1);
    expect(me.targetId).toBe(near.id);
  });

  it("ko'rinmas dushman tanlanmaydi; nishon ko'rinmas bo'lib qolsa — targetId null", () => {
    const world = makeWorld();
    const me = createUnit(world, 'usa', 'infantry', px(10), px(10));
    // Quruvchi otmaydi — aks holda otish kamuflyajni buzadi (qonun 02, 10-band, #81)
    const enemy = createUnit(world, 'russia', 'builder', px(12), px(10));
    run(world, 1);
    expect(me.targetId).toBe(enemy.id);
    enemy.effects.hidden = { untilTick: 1e9 };
    const hp = enemy.hp;
    run(world, 2 * TICKS_PER_SECOND);
    expect(me.targetId).toBeNull();
    expect(enemy.hp).toBe(hp);
  });

  it("'move' buyrug'idagi birlik otmaydi", () => {
    const world = makeWorld();
    const me = createUnit(world, 'usa', 'infantry', px(10), px(10));
    const enemy = createUnit(world, 'russia', 'infantry', px(12), px(10));
    me.order = { type: 'move', x: px(10), y: px(40) };
    run(world, 2);
    expect(enemy.hp).toBe(UNIT_STATS.infantry.hp);
  });

  it('turgan birlik range + AUTO_ACQUIRE_BONUS da sezadi va quvadi, undan uzoqdagini emas', () => {
    const world = makeWorld();
    const r = UNIT_STATS.infantry.range;
    const me = createUnit(world, 'usa', 'infantry', px(10), px(10));
    const far = createUnit(world, 'russia', 'infantry', px(10 + r + UNIT_TUNING.AUTO_ACQUIRE_BONUS + 2), px(10));
    run(world, 1);
    expect(me.targetId).toBeNull();
    far.x = px(10 + r + UNIT_TUNING.AUTO_ACQUIRE_BONUS);
    run(world, 3 * TICKS_PER_SECOND);
    expect(me.targetId).toBe(far.id);
    expect(far.hp).toBeLessThan(UNIT_STATS.infantry.hp); // yaqinlashib, urdi
  });
});

describe("Artilleriya: yaqin masofa va splash", () => {
  it('minRange (3 plitka) dan yaqindagi dushmanga otmaydi, uzoqroqdagiga otadi', () => {
    const world = makeWorld();
    const art = createUnit(world, 'usa', 'artillery', px(20), px(20));
    const close = createUnit(world, 'russia', 'tank', px(22), px(20));
    const mine = () => world.projectiles.filter((p) => p.owner === 'usa');
    run(world, 1);
    expect(art.targetId).toBeNull();
    expect(mine()).toHaveLength(0);
    close.x = px(26);
    run(world, 1);
    expect(art.targetId).toBe(close.id);
    expect(mine()).toHaveLength(1);
  });

  it("snaryad uchadi, splash radiusidagi dushmanlarga zarar, o'zlariga yo'q, ko'rinmasga ham tegadi", () => {
    const world = makeWorld();
    const art = createUnit(world, 'usa', 'artillery', px(10), px(20));
    const target = createUnit(world, 'russia', 'tank', px(17), px(20));
    const nearHidden = createUnit(world, 'russia', 'infantry', px(17), px(20) + TILE_SIZE * 0.8);
    nearHidden.effects.hidden = { untilTick: 1e9 };
    const farEnemy = createUnit(world, 'russia', 'infantry', px(17), px(20) + TILE_SIZE * 3);
    const friend = createUnit(world, 'usa', 'infantry', px(17), px(20) - TILE_SIZE * 0.5);
    // Faqat artilleriya otsin: qolganlarning qurolini "o'chiramiz" (cooldown juda katta)
    for (const u of [target, nearHidden, farEnemy, friend]) u.cooldown = 1e9;
    run(world, 1);
    expect(world.projectiles).toHaveLength(1);
    expect(target.hp).toBe(target.maxHp); // hali uchyapti
    art.cooldown = 1e9; // boshqa otmasin
    const flightTicks = Math.ceil((7 * TILE_SIZE) / ((UNIT_TUNING.ARTILLERY_PROJECTILE_SPEED * TILE_SIZE) / TICKS_PER_SECOND));
    run(world, flightTicks + 1);
    expect(world.projectiles).toHaveLength(0);
    expect(target.hp).toBeCloseTo(target.maxHp - UNIT_STATS.artillery.damage);
    expect(nearHidden.hp).toBeLessThan(nearHidden.maxHp);
    expect(farEnemy.hp).toBe(farEnemy.maxHp);
    expect(friend.hp).toBe(friend.maxHp);
  });

  it("snaryad yerga otiladi: nishon qochib ketsa, tegmaydi", () => {
    const world = makeWorld();
    const art = createUnit(world, 'usa', 'artillery', px(10), px(20));
    const target = createUnit(world, 'russia', 'tank', px(17), px(20));
    run(world, 1);
    art.cooldown = 1e9;
    target.x = px(17);
    target.y = px(30); // 10 plitka chetga
    run(world, 2 * TICKS_PER_SECOND);
    expect(target.hp).toBe(target.maxHp);
  });

  it('Rossiya raketasi: 3 ta snaryad, zarar teng bo\'linadi, vsInfantry qo\'llanadi', () => {
    const world = makeWorld({ russia: ROCKET });
    const rocket = createUnit(world, 'russia', 'special', px(10), px(20));
    const target = createUnit(world, 'usa', 'infantry', px(16), px(20));
    target.hp = target.maxHp = 1000;
    target.order = { type: 'guard', x: px(16), y: px(20), posted: true }; // joyida tursin — javob hujumi (A-6) bilan raketaga yugurmasin
    run(world, 1);
    expect(world.projectiles).toHaveLength(3);
    for (const p of world.projectiles) {
      expect(p.sourceType).toBe('special');
      expect(p.damage).toBeCloseTo(ROCKET.special.damage / 3);
      expect(p.splash).toBe(1);
    }
    rocket.cooldown = 1e9;
    run(world, 3 * TICKS_PER_SECOND);
    // Har snaryad nishon atrofida splash radiusida tushadi → har biri markazdagi nishonga tegadi
    expect(1000 - target.hp).toBeCloseTo(ROCKET.special.damage * 1.2);
  });
});

describe("Tank o'qi va quvish", () => {
  it("tank o'qi nishonni kuzatib boradi, tank → piyoda ×1.5", () => {
    const world = makeWorld();
    const tank = createUnit(world, 'usa', 'tank', px(10), px(10));
    const inf = createUnit(world, 'russia', 'infantry', px(14), px(10));
    inf.hp = inf.maxHp = 1000;
    run(world, 1);
    expect(world.projectiles).toHaveLength(1);
    expect(world.projectiles[0].targetId).toBe(inf.id);
    tank.cooldown = 1e9;
    inf.order = { type: 'move', x: px(14), y: px(30) }; // qochadi
    run(world, 2 * TICKS_PER_SECOND);
    expect(1000 - inf.hp).toBeCloseTo(UNIT_STATS.tank.damage * 0.1);
  });

  it("'attack' buyrug'i: uzoqdagi nishonni quvadi, o'ldirgach buyruq tugaydi", () => {
    const world = makeWorld();
    const me = createUnit(world, 'usa', 'tank', px(10), px(10));
    const enemy = createUnit(world, 'russia', 'infantry', px(30), px(10));
    me.order = { type: 'attack', targetId: enemy.id };
    me.targetId = enemy.id;
    const travel = Math.ceil((enemy.x - me.x) / TILE_SIZE / me.speed);
    const firing = Math.ceil(enemy.hp / (me.damage * 0.1));
    for (let i = 0; i < (travel + firing) * TICKS_PER_SECOND && enemy.hp > 0; i++) run(world, 1);
    expect(enemy.hp).toBeLessThanOrEqual(0);
    run(world, 1);
    expect(me.order).toBeNull();
    expect(me.targetId).toBeNull();
  });

  it("'attackMove': yo'lda dushmanni o'ldiradi, keyin nuqtaga davom etadi", () => {
    const world = makeWorld();
    const me = createUnit(world, 'usa', 'tank', px(10), px(10));
    const enemy = createUnit(world, 'russia', 'infantry', px(20), px(10));
    me.order = { type: 'attackMove', x: px(40), y: px(10) };
    me.path = null;
    let fought = false;
    for (let i = 0; i < 60 * TICKS_PER_SECOND && me.order; i++) {
      run(world, 1);
      if (me.targetId === enemy.id) fought = true;
      if (enemy.hp <= 0 && world.entities.has(enemy.id)) world.removeEntity(enemy.id); // Yadro o'rniga
    }
    expect(fought).toBe(true);
    expect(world.entities.has(enemy.id)).toBe(false);
    expect(me.order).toBeNull();
    expect(Math.hypot(me.x - px(40), me.y - px(10))).toBeLessThanOrEqual(UNIT_TUNING.ARRIVE_DISTANCE_PX);
  });
});

describe('Minora', () => {
  it('qurilgan minora masofadagi dushmanga otadi, qurilmagani otmaydi', () => {
    const world = makeWorld();
    const tower = createBuilding(world, 'usa', 'tower', 10, 10, true);
    const unfinished = createBuilding(world, 'usa', 'tower', 30, 10, false);
    const enemy = createUnit(world, 'russia', 'tank', px(14), px(11));
    const enemy2 = createUnit(world, 'russia', 'tank', px(34), px(11));
    run(world, 1);
    expect(tower.targetId).toBe(enemy.id);
    expect(unfinished.targetId).toBeNull();
    run(world, TICKS_PER_SECOND);
    expect(enemy.hp).toBeCloseTo(enemy.maxHp - BUILDING_STATS.tower.damage);
    expect(enemy2.hp).toBe(enemy2.maxHp);
    expect(enemy.lastAttackerId).toBe(tower.id);
  });
});

describe('Determinizm va kontrakt', () => {
  it("o'q shakli kontrakt §4.4 ga mos, prevX/prevY yangilanadi", () => {
    const world = makeWorld();
    createUnit(world, 'usa', 'tank', px(10), px(10));
    createUnit(world, 'russia', 'tank', px(14), px(10));
    run(world, 1);
    const p = world.projectiles[0];
    expect(Object.keys(p).sort()).toEqual(
      ['id', 'owner', 'sourceId', 'sourceType', 'x', 'y', 'prevX', 'prevY', 'targetId', 'tx', 'ty', 'speed', 'damage', 'splash'].sort(),
    );
    const x0 = p.x;
    updateProjectiles(world);
    expect(p.prevX).toBe(x0);
    expect(p.x).toBeGreaterThan(x0);
  });

  it("bir xil jang — bir xil natija", () => {
    const battle = () => {
      const world = makeWorld({ russia: ROCKET });
      for (let i = 0; i < 12; i++) {
        createUnit(world, 'usa', ['infantry', 'tank', 'artillery'][i % 3], px(10 + (i % 4)), px(10 + Math.floor(i / 4)));
        createUnit(world, 'russia', ['infantry', 'tank', 'special'][i % 3], px(25 + (i % 4)), px(10 + Math.floor(i / 4)));
      }
      for (const u of world.entities.values()) {
        u.order = { type: 'attackMove', x: u.owner === 'usa' ? px(30) : px(8), y: px(11) };
      }
      run(world, 200);
      return [...world.entities.values()].map((e) => [e.id, Math.round(e.hp * 100), Math.round(e.x)]);
    };
    expect(battle()).toEqual(battle());
  });
});

describe('getUnitStats va jang bir-biriga mos', () => {
  it('special uchun minRange/splash/projectiles jangda ishlatiladi', () => {
    const world = makeWorld({ russia: ROCKET });
    const s = getUnitStats(world, 'russia', 'special');
    expect([s.minRange, s.splash, s.projectiles]).toEqual([3, 1, 3]);
  });
});

describe('Binolar xeshi (tezlik tuzatishi)', () => {
  /** Eski usul: hamma binoni ko'rib chiqib eng yaqinini topish (masofa chetigacha, teng bo'lsa id kichigi). */
  function bruteNearestBuilding(world, shooter, maxPx) {
    let best = null;
    let bestD = Infinity;
    for (const b of world.entities.values()) {
      if (b.kind !== 'building' || b.owner === shooter.owner || b.hp <= 0) continue;
      const d = distanceTo(shooter.x, shooter.y, b);
      if (d > maxPx) continue;
      if (d < bestD || (d === bestD && b.id < best.id)) {
        best = b;
        bestD = d;
      }
    }
    return best;
  }

  it("200 xil joylashuvda xesh bilan topilgan bino = hamma binoni ko'rib topilgan bino", () => {
    const rng = new Rng(42);
    const types = ['hq', 'barracks', 'factory', 'tower', 'wall'];
    const leashTiles = UNIT_STATS.infantry.range + UNIT_TUNING.AUTO_ACQUIRE_BONUS;
    let found = 0;
    for (let k = 0; k < 200; k++) {
      const world = makeWorld();
      const cx = rng.int(15, MAP_TILES - 15);
      const cy = rng.int(15, MAP_TILES - 15);
      // Atrofga tasodifiy dushman binolari (ba'zilari masofa chegarasida, katta binolar ham)
      for (let i = 0; i < 12; i++) {
        createBuilding(world, 'russia', rng.pick(types), cx + rng.int(-10, 8), cy + rng.int(-10, 8), true);
      }
      const me = createUnit(world, 'usa', 'infantry', px(cx), px(cy));
      // Birlik bino ostida qolsa harakat uni chiqaradi — bu testda faqat bo'sh joydagisini olamiz
      if (!world.grid.passable(cx, cy)) continue;
      updateCombat(world);
      const expected = bruteNearestBuilding(world, me, leashTiles * TILE_SIZE);
      expect(me.targetId).toBe(expected ? expected.id : null);
      if (expected) found += 1;
    }
    expect(found).toBeGreaterThan(50); // test haqiqatan binolarni topgan holatlarni ham tekshirdi
  });

  it("minora o'z masofasidagi eng yaqin dushman binosini topadi (katta bino cheti masofada, markazi uzoqda)", () => {
    const world = makeWorld();
    const tower = createBuilding(world, 'usa', 'tower', 20, 20, true);
    const range = BUILDING_STATS.tower.range;
    // Zavod chap cheti minora markazidan (range - 1) plitkada, markazi esa range dan uzoqda
    const tx = Math.floor(tower.x / TILE_SIZE) + range - 1;
    const factory = createBuilding(world, 'russia', 'factory', tx, 20, true);
    expect(Math.hypot(factory.x - tower.x, factory.y - tower.y)).toBeGreaterThan(range * TILE_SIZE);
    updateCombat(world);
    expect(tower.targetId).toBe(factory.id);
  });

  it("binolar o'zgarsa xesh yangilanadi: keyin qurilgan bino topiladi, yo'q qilingani esa tanlanmaydi", () => {
    const world = makeWorld();
    const tower = createBuilding(world, 'usa', 'tower', 20, 20, true);
    updateCombat(world); // xesh dushman binosisiz quriladi
    expect(tower.targetId).toBe(null);
    const wall = createBuilding(world, 'russia', 'wall', 24, 20, true);
    updateCombat(world);
    expect(tower.targetId).toBe(wall.id);
    world.removeEntity(wall.id);
    const wall2 = createBuilding(world, 'russia', 'wall', 25, 21, true); // bittasi yo'qoldi, bittasi qo'shildi (soni bir xil)
    updateCombat(world);
    expect(tower.targetId).toBe(wall2.id);
  });
});
