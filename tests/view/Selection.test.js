import { expect, it, vi } from 'vitest';
import { Selection } from '../../src/view/Selection.js';
import { TILE_SIZE, GARRISON, FOG } from '../../src/sim/core/constants.js';
import { Grid } from '../../src/sim/core/Grid.js';

const p = { x: 400, y: 300 };
function setup() {
  const me = { alive: true, upgrades: new Set(), config: { ability: { radius: 3 } } };
  const world = { countries: { usa: me }, wells: [], entities: new Map(), tick: 0 };
  const keys = Object.fromEntries(['F', 'G', 'ALT', 'SHIFT', 'V'].map(k => [k, { isDown: false }]));
  const s = Object.assign(Object.create(Selection.prototype), {
    ctx: { sim: { world, issueCommand: vi.fn() }, countryId: 'usa', isPointerOverUI: () => false },
    scene: {}, keys, selectedIds: [], toWorld: (x, y) => ({ x, y }),
    markerGfx: { lineStyle: vi.fn(), strokeCircle: vi.fn() },
  });
  return { s, world };
}

function postSetup() {
  const { s, world } = setup();
  const grid = new Grid();
  const post = { ...p, ...grid.worldToTile(p.x, p.y), id: -1, kind: 'ruin', w: 2, h: 3,
    owner: null, garrison: [], hp: GARRISON.HP, maxHp: GARRISON.HP };
  Object.assign(world, { grid, buildingsOf: () => [], ruins: [post], getEntity: id => id === post.id ? post : world.entities.get(id) });
  world.entities.set(1, { id: 1, kind: 'unit', type: 'rocket', owner: 'usa', x: 10, y: 10, hp: 80, damage: 32 });
  s.markers = [];
  s.scene.time = { now: 1 };
  s.selectedIds = [1];
  return { s, world, post };
}

it("raketachi garnizonga kiradi, yopiq postga kirish ko'rsatilmaydi", () => {
  const { s, post } = postSetup();
  expect(s.cursorAt(p)).toBe('copy');
  s.rightClick(p);
  expect(s.ctx.sim.issueCommand).toHaveBeenCalledWith('usa', { type: 'ENTER', unitIds: [1], ruinId: post.id });
  post.hp = post.maxHp * GARRISON.EVICT_HP_RATIO;
  expect(s.cursorAt(p)).toBe('move');
  s.rightClick(p);
  expect(s.ctx.sim.issueCommand).toHaveBeenLastCalledWith('usa', expect.objectContaining({ type: 'MOVE' }));
});

it("postni bosganda o'z garnizoni tanlanadi, ko'ringan dushman postining o'zi nishonga olinadi", () => {
  const { s, world, post } = postSetup();
  post.owner = 'usa';
  post.garrison = [2, 3];
  for (const id of post.garrison) world.entities.set(id, { ...world.entities.get(1), ...p, id, garrisonId: post.id });
  s.clickSelect({ x: p.x + TILE_SIZE, y: p.y + TILE_SIZE }, false);
  expect(s.selectedIds).toEqual([2, 3]);
  s.selectedIds = [1];
  post.owner = 'russia';
  for (const id of post.garrison) world.entities.get(id).owner = post.owner;
  expect(s.cursorAt(p)).toBe('crosshair');
  s.rightClick(p);
  expect(s.ctx.sim.issueCommand).toHaveBeenLastCalledWith('usa', { type: 'ATTACK', unitIds: [1], targetId: post.id });
  world.vision = { usa: new Uint8Array(world.grid.terrain.length).fill(FOG.EXPLORED) };
  expect(s.cursorAt(p)).toBe('move');
  s.rightClick(p);
  expect(s.ctx.sim.issueCommand).toHaveBeenLastCalledWith('usa', expect.objectContaining({ type: 'MOVE' }));
});

it('kursor tanlash, yurish, hujum va yashirin dushmanni ajratadi', () => {
  const { s, world } = setup();
  const u = { ...p, id: 1, kind: 'unit', owner: 'usa', hp: 100, damage: 10 };
  expect(s.cursorAt(p)).toBe('default');
  world.entities.set(1, u);
  expect(s.cursorAt(p)).toBe('pointer');
  s.selectedIds = [1];
  u.x = 20;
  expect(s.cursorAt(p)).toBe('move');
  const enemy = { ...u, ...p, id: 2, owner: 'russia' };
  world.entities.set(2, enemy);
  expect(s.cursorAt(p)).toBe('crosshair');
  u.damage = 0;
  expect(s.cursorAt(p)).toBe('not-allowed');
  enemy.effects = { hidden: { untilTick: 10 } };
  expect(s.cursorAt(p)).toBe('move');
});

it('joylash kursori bino soyasi bilan bir xil qoidani ishlatadi', () => {
  const { s } = setup();
  s.scene.buildMenu = {
    mode: { kind: 'place', type: 'tower' }, buttonAt: () => null,
    ghostArea: () => ({}), canPlace: () => false,
  };
  expect(s.cursorAt(p)).toBe('not-allowed');
  s.scene.buildMenu.canPlace = () => true;
  expect(s.cursorAt(p)).toBe('copy');
});

it('V kuch radiusini 2D va 3D da ko‘rsatadi, buyruq yubormaydi', () => {
  const { s } = setup();
  const g = { lineStyle: vi.fn(), lineBetween: vi.fn() };
  s.drawAbilityRadius(p, g);
  expect(s.markerGfx.strokeCircle).not.toHaveBeenCalled();
  s.keys.V.isDown = true;
  s.drawAbilityRadius(p, g);
  expect(s.markerGfx.strokeCircle).toHaveBeenCalledWith(p.x, p.y, 3 * TILE_SIZE);
  s.ctx.camera = { toScreen: (x, y) => ({ x, y: y / 2 }) };
  s.drawAbilityRadius(p, g);
  expect(g.lineBetween).toHaveBeenCalledTimes(48);
  expect(s.ctx.sim.issueCommand).not.toHaveBeenCalled();
});

it('B bo‘sh quruvchilarni navbatlaydi, J faqat o‘z aviatsiyasini oladi', () => {
  const { s, world } = setup();
  s.ctx.camera = { jumpTo: vi.fn() };
  for (const [i, type] of ['builder', 'builder', 'builder', 'fighter', 'helicopter', 'fighter'].entries()) {
    world.entities.set(i, { kind: 'unit', type, owner: i === 5 ? 'russia' : 'usa', id: i, hp: 100, x: i, y: i, task: i === 1 ? {} : null });
  }
  s.nextBuilder();
  expect(s.selectedIds).toEqual([0]);
  s.nextBuilder();
  expect(s.selectedIds).toEqual([2]);
  expect(s.ctx.camera.jumpTo).toHaveBeenLastCalledWith(2, 2);
  s.selectAircraft();
  expect(s.selectedIds).toEqual([3, 4]);
});

it('piyoda mashinaga minadi, U tanlangan transportni bo‘shatadi, G kuzatadi', () => {
  const { s, world } = postSetup();
  const truck = { ...p, type: 'collector', kind: 'unit', id: 8, owner: 'usa', hp: 50 };
  world.entities.set(8, truck);
  s.rightClick(p);
  expect(s.ctx.sim.issueCommand).toHaveBeenCalledWith('usa', { type: 'BOARD', targetId: 8, unitIds: [1] });
  expect(s.selectedIds).toEqual([8]);
  truck.passengers = [1];
  s.unload();
  expect(s.ctx.sim.issueCommand).toHaveBeenLastCalledWith('usa', { type: 'UNLOAD', targetId: 8 });
  s.selectedIds = [1];
  s.guardAt(p);
  expect(s.ctx.sim.issueCommand).toHaveBeenLastCalledWith('usa', { type: 'ESCORT', targetId: 8, unitIds: [1] });
});
