import { expect, it, vi } from 'vitest';
import { Selection } from '../../src/view/Selection.js';
import { TILE_SIZE } from '../../src/sim/core/constants.js';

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
