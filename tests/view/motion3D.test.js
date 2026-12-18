import { expect, it, vi } from 'vitest';
import { PerspectiveCamera, Group, Vector3 } from 'three';
import { Camera3D } from '../../src/view/three/Camera3D.js';
import { Effects3D } from '../../src/view/three/Effects3D.js';
import { U } from '../../src/view/three/style3d.js';

function camera() {
  const keyboard = { addKeys: names => Object.fromEntries(names.split(',').map(k => [k, {}])) };
  const scene = { input: { keyboard, on() {} }, game: { input: {} }, scale: { width: 1200, height: 800 } };
  return new Camera3D(scene, {}, { camera: new PerspectiveCamera(50, 1.5), fitSun: vi.fn() });
}

it('keeps the point under the cursor fixed while zooming smoothly', () => {
  const cam = camera();
  const start = cam.groundAt(750, 460);
  cam.onWheel({ x: 750, y: 460 }, [], 0, -1);
  cam.update(16);
  expect(cam.zoom).toBeGreaterThan(1);
  expect(cam.zoom).toBeLessThan(1.1);
  for (let i = 0; i < 30; i++) cam.update(16);
  expect(cam.zoom).toBe(1.1);
  expect(cam.groundAt(750, 460).distanceTo(start)).toBeLessThan(1e-6);
});

it('skips idle shadow updates and maintains diagonal speed', () => {
  const cam = camera();
  cam.update(16);
  expect(cam.s3.fitSun).toHaveBeenCalledOnce();
  const start = cam.target.clone();
  cam.keys.W.isDown = true;
  cam.update(16);
  const mid = cam.target.clone();
  cam.keys.D.isDown = true;
  cam.update(16);
  expect(start.distanceTo(mid)).toBeCloseTo(mid.distanceTo(cam.target));
  expect(cam.s3.fitSun).toHaveBeenCalledTimes(3);
});

function flight(frames) {
  const p = { id: 1, sourceType: 'special', prevX: 0, prevY: 0, x: 0, y: 8 / U, tx: 0, ty: 8 / U };
  const fx = Object.assign(Object.create(Effects3D.prototype), {
    world: { projectiles: [p] }, projectiles: new Map(), group: new Group(),
    pointVisible: () => true, live: [], play3: vi.fn(),
  });
  fx.updateProjectiles(0);
  const mesh = fx.projectiles.get(1).mesh;
  const direction = () => new Vector3(1, 0, 0).applyQuaternion(mesh.quaternion);
  expect(direction().y).toBeGreaterThan(0);
  for (let i = 1; i <= frames; i++) fx.updateProjectiles(i / frames);
  expect(direction().y).toBeLessThan(0);
  expect(direction().z).toBeGreaterThan(0);
  return fx.play3.mock.calls.length;
}

it('emits comparable smoke along the same rocket path at different frame rates', () => {
  const count = flight(30);
  expect(count).toBeGreaterThan(10);
  expect(Math.abs(count - flight(120))).toBeLessThanOrEqual(1);
});
