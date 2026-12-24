import { expect, it } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { World } from '../../src/sim/core/World.js';
import { TACTICS, TILE_SIZE, TICKS_PER_SECOND, MAP_TILES, FOG } from '../../src/sim/core/constants.js';
import { processCommand } from '../../src/sim/core/Commands.js';
import { updateVision, tileVisibleTo } from '../../src/sim/core/Vision.js';
import { createUnit, updateMovement } from '../../src/sim/units/Unit.js';
import { syncPassengers, updateTransport } from '../../src/sim/units/Transport.js';
import { updateCombat, applyDamage } from '../../src/sim/units/Combat.js';
import { enterGarrison, leaveGarrison, updateGarrison } from '../../src/sim/units/Garrison.js';
import { AIController } from '../../src/sim/ai/AIController.js';

const px = n => (n + 0.5) * TILE_SIZE;
function battle() {
  const w = new World({ seed: 2, map: { terrain: new Uint8Array(MAP_TILES ** 2), wells: [] } });
  w.addCountry('usa', {});
  w.addCountry('russia', {});
  const add = (type, x, y = 10) => createUnit(w, 'usa', type, px(x), px(y));
  const order = (type, units, target) => processCommand(w, 'usa', {
    type, unitIds: units.map(u => u.id), x: px(19), y: px(10), targetId: target?.id,
  });
  function run(count) {
    for (let i = 0; i < count; ++i) {
      updateTransport(w);
      updateMovement(w);
      syncPassengers(w);
      updateCombat(w);
      w.tick++;
    }
  }
  return { w, add, order, run };
}

it('saf bo‘lib yurish va tarqalish', () => {
  const { add, order, run } = battle();
  const team = [add('tank', 10, 9), add('infantry', 10, 10), add('infantry', 10, 11)];
  expect(order('LINE', team).ok).toBe(true);
  run(140);
  expect(team.every(u => Math.abs(u.x - px(19)) < TILE_SIZE)).toBe(true);
  const gap = team[2].y - team[0].y;
  expect(gap).toBeGreaterThan(TILE_SIZE);
  order('SCATTER', team);
  run(60);
  expect(team[2].y - team[0].y).toBeGreaterThan(gap + TILE_SIZE);
});

it('qo‘riqchi mashina bilan harakatlanadi va u yo‘qolsa to‘xtaydi', () => {
  const { w, add, order, run } = battle();
  const truck = add('collector', 10), tank = add('tank', 9);
  expect(order('ESCORT', [tank], truck).ok).toBe(true);
  run(22);
  order('MOVE', [truck]);
  run(120);
  expect(tank.x).toBeGreaterThan(px(15));
  w.removeEntity(truck.id);
  run(1);
  expect(tank.order).toBeNull();
});

it('yuk mashinasi joyi cheklangan, yo‘lovchi o‘q uzmaydi va manzilda tushadi', () => {
  const { w, add, order, run } = battle();
  const truck = add('collector', 12);
  const squad = Array.from({ length: TACTICS.SEATS + 1 }, (_, i) => add('infantry', 9, 8 + i));
  expect(order('BOARD', squad, truck).ok).toBe(true);
  run(65);
  expect(truck.passengers).toHaveLength(TACTICS.SEATS);
  expect(order('BOARD', [squad.at(-1)], truck).reason).toBe('limitReached');
  expect(order('MOVE', [squad[0]]).ok).toBe(false);
  order('MOVE', [truck]);
  run(95);
  expect(truck.x).toBeGreaterThan(px(16));
  const foe = createUnit(w, 'russia', 'infantry', truck.x + TILE_SIZE, truck.y);
  run(3);
  for (const id of truck.passengers) {
    const u = w.getEntity(id);
    expect(u.x).toBe(truck.x);
    expect(u.targetId).toBeNull();
    expect(applyDamage(w, u, 50, foe.id, 'russia', 'infantry')).toBe(0);
  }
  expect(processCommand(w, 'russia', { type: 'UNLOAD', targetId: truck.id }).ok).toBe(false);
  expect(order('UNLOAD', [], truck).ok).toBe(true);
  expect(truck.passengers).toHaveLength(0);
  expect(squad.every(u => u.garrisonId == null)).toBe(true);
  expect(squad[0].x).toBeGreaterThan(px(15));
});

it('mashina yo‘q qilinsa piyoda tirik chiqadi', () => {
  const sim = new Simulation({ seed: 10 });
  const w = sim.world, b = w.unitsOf('usa')[0];
  const t = createUnit(w, 'usa', 'collector', b.x, b.y);
  const u = createUnit(w, 'usa', 'rocket', b.x, b.y);
  sim.issueCommand('usa', { type: 'BOARD', targetId: t.id, unitIds: [u.id] });
  sim.step();
  expect(u.garrisonId).toBe(t.id);
  t.hp = 0;
  sim.step();
  expect(u.garrisonId).toBeNull();
  expect(w.getEntity(t.id)).toBeUndefined();
});

it('aloqa posti egasiga ko‘rish beradi, garaj faqat xavfsiz o‘z texnikasini tiklaydi', () => {
  const w = new Simulation({ seed: 1000 }).world;
  const r = w.ruins.find(r => r.style === 'relay');
  const g = w.ruins.find(r => r.style === 'garage');
  const a = createUnit(w, 'usa', 'infantry', r.x, r.y);
  enterGarrison(w, a, r);
  updateVision(w);
  const x = r.tx + TACTICS.POST_RADIUS - 1;
  expect(tileVisibleTo(w, 'usa', x, r.ty)).toBe(true);
  leaveGarrison(w, a);
  w.tick += (FOG.LINGER_SECONDS + 1) * TICKS_PER_SECOND;
  updateVision(w);
  expect(tileVisibleTo(w, 'usa', x, r.ty)).toBe(false);
  enterGarrison(w, a, g);
  const t = createUnit(w, 'usa', 'tank', g.x, g.y);
  const f = createUnit(w, 'russia', 'tank', g.x, g.y);
  t.hp = f.hp = 100;
  t.lastDamageTick = w.tick;
  updateGarrison(w);
  expect(t.hp).toBe(100);
  w.tick += TACTICS.SAFE_SECONDS * TICKS_PER_SECOND;
  updateGarrison(w);
  expect(t.hp).toBeGreaterThan(100);
  expect(f.hp).toBe(100);
  const hp = t.hp;
  leaveGarrison(w, a);
  w.tick++;
  updateGarrison(w);
  expect(t.hp).toBe(hp);
});

it('AI faqat ko‘rinadigan postni tanlaydi va qanotga alohida guruh yuboradi', () => {
  const sim = new Simulation({ seed: 1000 });
  const ai = new AIController('usa', {});
  const post = sim.world.ruins.find(r => r.style === 'relay');
  const army = Array.from({ length: 10 }, () => createUnit(sim.world, 'usa', 'infantry', post.x, post.y));
  const view = sim.getView('usa');
  view.fog = new Uint8Array(MAP_TILES ** 2);
  const ctx = ai.readView(view);
  const commands = [];
  ai.occupyPost(view, ctx, army, commands);
  expect(commands).toHaveLength(0);
  view.fog.fill(FOG.VISIBLE);
  ai.occupyPost(view, ctx, army, commands);
  expect(commands[0]).toMatchObject({ type: 'ENTER', ruinId: post.id });
  ai.enemy = 'russia';
  ai.route = ai.routesTo(view, ctx, ai.enemy)[0];
  ai.launchWave(view, ctx, army, commands);
  expect(commands.slice(1)).toHaveLength(2);
  expect(new Set(commands.slice(1).flatMap(c => c.unitIds)).size).toBe(army.length);
  expect([commands[1].x, commands[1].y]).not.toEqual([commands[2].x, commands[2].y]);
});

it('hujum xabari jabrlangan binoning joyini bir qadamda bir marta beradi', () => {
  const sim = new Simulation({ seed: 1000 });
  const hq = sim.world.buildingsOf('usa')[0];
  const hits = [];
  sim.events.on('baseHit', e => hits.push(e));
  for (let i = 0; i < 2; i++) applyDamage(sim.world, hq, 10, null, 'russia', 'tank');
  expect(hits).toEqual([{ tick: 0, owner: 'usa', buildingId: hq.id, x: hq.x, y: hq.y }]);
});
