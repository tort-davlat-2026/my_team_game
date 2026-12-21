// Camera3D.js — 3D RTS kamerasi (egasi: o'qituvchi). CameraControl bilan bir xil API: jumpTo, getViewRect, update,
// destroy + toWorld (ekran → xarita px) va toScreen (xarita px → ekran). Selection, BuildMenu, Minimap, ovoz shu orqali.
//
// Boshqaruv: WASD va ekran chetlari — surish (kamera burilishiga nisbatan); g'ildirak — yaqinlashish;
// o'ng tugmani bosib sudrash — surish (qisqa bosish esa buyruq, Selection); o'rta tugma bilan sudrash yoki Z / C — burish;
// Home — standart holatga (shimol yuqorida).
// Qonun 04, 4-band: Generals'dagidek burish bor, qiyalik o'zgarmaydi.
import * as THREE from 'three';
import { MAP_PX, VIEW, MAP_TILES } from '../../sim/core/constants.js';
import { STYLE3D, U } from './style3d.js';

const GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

export class Camera3D {
  /** @param {Phaser.Scene} scene  @param {object} ctx  @param {import('./Scene3D.js').Scene3D} s3 */
  constructor(scene, ctx, s3) {
    this.scene = scene;
    this.ctx = ctx;
    this.s3 = s3;
    this.cam = s3.camera;
    this.target = new THREE.Vector3(MAP_TILES / 2, 0, MAP_TILES / 2);
    this.zoom = ctx.countryId === 'germany' ? 1.36 : 1;
    this.yaw = Math.PI / 6;
    this.pitch = STYLE3D.PITCH;
    this.keys = scene.input.keyboard.addKeys('W,A,S,D,Z,C,HOME');
    this.edgeScroll = true;
    this.ray = new THREE.Raycaster();
    this.tmp = new THREE.Vector3();
    this.ndc = new THREE.Vector2();

    this.zoomGoal = null;
    this.onWheel = (pointer, _over, _dx, dy) => {
      if (ctx.isPointerOverUI && ctx.isPointerOverUI(pointer)) return;
      const step = dy > 0 ? -VIEW.ZOOM_STEP : VIEW.ZOOM_STEP;
      if (!dy || this.pan || this.drag) return;
      const next = (this.zoomGoal?.value ?? this.zoom) + step;
      const value = THREE.MathUtils.clamp(Math.round(next * 100) / 100, VIEW.ZOOM_MIN, VIEW.ZOOM_MAX);
      this.zoomGoal = { value, x: pointer.x, y: pointer.y };
    };
    // O'rta tugma bilan sudrash: burish (qiyalik o'zgarmaydi — qonun 04, 4-band)
    this.drag = null;
    // O'ng tugma bilan sudrash: bosilgan joydagi yer sichqoncha ostida qoladi (xaritani "qo'l bilan" surish)
    this.pan = null;
    this.onDown = (p) => {
      if (p.middleButtonDown() || p.rightButtonDown()) this.zoomGoal = null;
      if (p.middleButtonDown()) this.drag = { x: p.x, y: p.y };
      else if (p.rightButtonDown() && !(ctx.isPointerOverUI && ctx.isPointerOverUI(p))) {
        this.pan = { sx: p.x, sy: p.y, grab: this.groundAt(p.x, p.y), active: false };
      }
    };
    this.onMove = (p) => {
      if (this.pan) {
        const pan = this.pan;
        const m = VIEW.RIGHT_DRAG_MIN_PX;
        if (!pan.active && (Math.abs(p.x - pan.sx) >= m || Math.abs(p.y - pan.sy) >= m)) pan.active = true;
        if (pan.active) {
          const cur = this.groundAt(p.x, p.y);
          this.target.x += pan.grab.x - cur.x;
          this.target.z += pan.grab.z - cur.z;
          this.clamp();
          this.apply();
        }
      }
      if (!this.drag) return;
      this.yaw -= (p.x - this.drag.x) * STYLE3D.DRAG_ROTATE;
      this.drag = { x: p.x, y: p.y };
    };
    this.onUp = () => {
      this.drag = null;
      this.pan = null;
    };
    scene.input.on('wheel', this.onWheel);
    scene.input.on('pointerdown', this.onDown);
    scene.input.on('pointermove', this.onMove);
    scene.input.on('pointerup', this.onUp);
    this.apply();
  }

  get distance() {
    return STYLE3D.DIST_AT_ZOOM1 / this.zoom;
  }

  /** Kamera holatini Three kamerasiga yozadi. */
  apply() {
    const d = this.distance;
    const t = this.target;
    if (this.lastX === t.x && this.lastZ === t.z && this.lastDistance === d &&
        this.lastYaw === this.yaw && this.lastPitch === this.pitch) return;
    this.lastX = t.x;
    this.lastZ = t.z;
    this.lastDistance = d;
    this.lastYaw = this.yaw;
    this.lastPitch = this.pitch;
    const h = Math.cos(this.pitch) * d;
    this.cam.position.set(t.x + Math.sin(this.yaw) * h, Math.sin(this.pitch) * d, t.z + Math.cos(this.yaw) * h);
    this.cam.lookAt(t);
    this.cam.updateMatrixWorld();
    this.s3.fitSun(t, d * 0.9 + 4);
  }

  /** Nishonni xarita ichida ushlab turadi. */
  clamp() {
    this.target.x = Math.min(MAP_TILES, Math.max(0, this.target.x));
    this.target.z = Math.min(MAP_TILES, Math.max(0, this.target.z));
  }

  /** Ekran nuqtasidan yerga nur: 3D nuqta (plitka birligida) yoki null (osmonga qaragan bo'lsa). */
  groundAt(sx, sy) {
    const w = this.scene.scale.width;
    const h = this.scene.scale.height;
    this.ndc.set((sx / w) * 2 - 1, -(sy / h) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.cam);
    const hit = this.ray.ray.intersectPlane(GROUND, new THREE.Vector3());
    if (hit) return hit;
    // Gorizontdan yuqori: kamera yo'nalishi bo'yicha uzoq nuqta
    const dir = this.ray.ray.direction.clone();
    dir.y = 0;
    dir.normalize().multiplyScalar(STYLE3D.FAR * 0.5);
    return this.cam.position.clone().add(dir).setY(0);
  }

  /** Ekran nuqtasi → xarita nuqtasi (px). Phaser getWorldPoint o'rnida. */
  toWorld(sx, sy) {
    const p = this.groundAt(sx, sy);
    return { x: p.x / U, y: p.z / U };
  }

  /** Xarita nuqtasi (px) va balandlik (plitka) → ekran nuqtasi; kamera orqasida bo'lsa null. */
  toScreen(x, y, height = 0) {
    const v = this.tmp.set(x * U, height, y * U).project(this.cam);
    if (v.z > 1) return null;
    return { x: (v.x + 1) / 2 * this.scene.scale.width, y: (1 - v.y) / 2 * this.scene.scale.height };
  }

  /** Zoom: (sx, sy) ostidagi joy o'z o'rnida qoladi. */
  zoomAt(zoom, sx, sy) {
    const z1 = Math.min(VIEW.ZOOM_MAX, Math.max(VIEW.ZOOM_MIN, zoom));
    if (z1 === this.zoom) return;
    const before = this.groundAt(sx, sy);
    // Perspective projection: scale the ground offset by the change in distance.
    this.target.lerp(before, 1 - this.zoom / z1);
    this.zoom = z1;
    this.clamp();
    this.apply();
  }

  /** Barmoq bilan surish: ekrandagi (ax,ay) nuqta ostidagi yer (bx,by) ga ko'chadi (TouchControls). */
  panBy(ax, ay, bx, by) {
    this.zoomGoal = null;
    const a = this.groundAt(ax, ay);
    const b = this.groundAt(bx, by);
    this.target.x += a.x - b.x;
    this.target.z += a.z - b.z;
    this.clamp();
    this.apply();
  }

  /** Ikki barmoq bilan burish (radian; soat mili bo'yicha +). Qiyalik o'zgarmaydi — qonun 04, 4-band. */
  rotateBy(rad) {
    this.yaw += rad;
    this.apply();
  }

  /** Kamerani (x,y) px nuqtaga markazlaydi. */
  jumpTo(x, y) {
    this.zoomGoal = null;
    this.target.set(x * U, 0, y * U);
    this.clamp();
    this.apply();
  }

  /** Kamera ko'rib turgan joy (xarita px, o'qlarga parallel to'rtburchak) — minimap, ovoz, tanlash uchun. */
  getViewRect() {
    const w = this.scene.scale.width;
    const h = this.scene.scale.height;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [sx, sy] of [[0, 0], [w, 0], [0, h], [w, h]]) {
      const p = this.toWorld(sx, sy);
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    minX = Math.max(0, minX);
    minY = Math.max(0, minY);
    maxX = Math.min(MAP_PX, maxX);
    maxY = Math.min(MAP_PX, maxY);
    return { x: minX, y: minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) };
  }

  /** Phaser zoom shkalasi bilan moslik (eski kod cam.zoom o'qisa). */
  get worldZoom() {
    return this.zoom;
  }

  update(deltaMs) {
    const goal = this.zoomGoal;
    if (goal) {
      const next = THREE.MathUtils.damp(this.zoom, goal.value, 20, deltaMs / 1000);
      const done = Math.abs(next - goal.value) < 0.001;
      this.zoomAt(done ? goal.value : next, goal.x, goal.y);
      if (done) this.zoomGoal = null;
    }
    const k = this.keys;
    const sec = deltaMs / 1000;
    if (k.Z.isDown) this.yaw += STYLE3D.ROTATE_SPEED * sec;
    if (k.C.isDown) this.yaw -= STYLE3D.ROTATE_SPEED * sec;
    if (k.HOME.isDown) this.yaw = Math.PI / 6;
    let fx = 0; // ekran bo'yicha: o'ng (+) / chap (−)
    let fy = 0; // ekran bo'yicha: yuqori (+) / past (−)
    if (k.A.isDown) fx -= 1;
    if (k.D.isDown) fx += 1;
    if (k.W.isDown) fy += 1;
    if (k.S.isDown) fy -= 1;
    const p = this.scene.input.activePointer;
    // Barmoq ko'tarilsa ham ko'rsatkich chetda qoladi — sensorli ekranda chetdan surish yo'q
    if (this.edgeScroll && !this.drag && !this.pan?.active && this.scene.game.input.isOver && p && !p.wasTouch) {
      const m = VIEW.EDGE_SCROLL_MARGIN;
      if (p.x <= m) fx -= 1;
      else if (p.x >= this.scene.scale.width - m) fx += 1;
      if (p.y <= m) fy += 1;
      else if (p.y >= this.scene.scale.height - m) fy -= 1;
    }
    if (fx !== 0 || fy !== 0) {
      const dist = (VIEW.PAN_SPEED * U * sec) / (this.zoom * (fx && fy ? Math.SQRT2 : 1));
      const sx = Math.sign(fx);
      const sy = Math.sign(fy);
      // Ekran "yuqori" yerda: kameradan nishonga yo'nalish (gorizontal)
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      this.target.x += (fwdX * sy + -fwdZ * sx) * dist;
      this.target.z += (fwdZ * sy + fwdX * sx) * dist;
      this.clamp();
    }
    this.apply();
  }

  destroy() {
    const input = this.scene.input;
    input.off('wheel', this.onWheel);
    input.off('pointerdown', this.onDown);
    input.off('pointermove', this.onMove);
    input.off('pointerup', this.onUp);
  }
}
