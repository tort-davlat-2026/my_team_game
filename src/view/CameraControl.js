// CameraControl.js — kamera: WASD, ekran chetlari, g'ildirak bilan zoom, minimapdan sakrash (egasi: Savron).
import { MAP_PX, VIEW } from '../sim/core/constants.js';

export class CameraControl {
  /**
   * @param {Phaser.Scene} scene — GameScene
   * @param {object} ctx — GameScene.ctx
   */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.cam = scene.cameras.main;
    this.cam.setBounds(0, 0, MAP_PX, MAP_PX);
    this.keys = scene.input.keyboard.addKeys('W,A,S,D');
    this.edgeScroll = true;

    // G'ildirak: sichqoncha turgan nuqta tomonga zoom
    this.onWheel = (pointer, _over, _dx, dy) => {
      if (ctx.isPointerOverUI && ctx.isPointerOverUI(pointer)) return;
      const step = dy > 0 ? -VIEW.ZOOM_STEP : VIEW.ZOOM_STEP;
      this.zoomAt(this.cam.zoom + step, pointer.x, pointer.y);
    };
    scene.input.on('wheel', this.onWheel);

    // O'ng tugma bilan sudrash — surish (qonun 04, 2-band); qisqa bosish buyruq bo'lib qoladi (Selection)
    this.pan = null;
    this.onDown = (p) => {
      if (p.rightButtonDown() && !(ctx.isPointerOverUI && ctx.isPointerOverUI(p))) this.pan = { x: p.x, y: p.y, sx: p.x, sy: p.y, active: false };
    };
    this.onMove = (p) => {
      const pan = this.pan;
      if (!pan) return;
      const m = VIEW.RIGHT_DRAG_MIN_PX;
      if (!pan.active && (Math.abs(p.x - pan.sx) >= m || Math.abs(p.y - pan.sy) >= m)) pan.active = true;
      if (pan.active) this.cam.setScroll(this.cam.scrollX - (p.x - pan.x) / this.cam.zoom, this.cam.scrollY - (p.y - pan.y) / this.cam.zoom);
      pan.x = p.x;
      pan.y = p.y;
    };
    this.onUp = () => {
      this.pan = null;
    };
    scene.input.on('pointerdown', this.onDown);
    scene.input.on('pointermove', this.onMove);
    scene.input.on('pointerup', this.onUp);
  }

  /** Zoomni o'zgartiradi, (sx,sy) ekran nuqtasi ostidagi joy o'z o'rnida qoladi. */
  zoomAt(zoom, sx, sy) {
    const cam = this.cam;
    const z0 = cam.zoom;
    const z1 = Math.min(VIEW.ZOOM_MAX, Math.max(VIEW.ZOOM_MIN, Math.round(zoom * 100) / 100));
    if (z1 === z0) return;
    // Phaser: worldX = scrollX + width/2 + (sx - width/2) / zoom
    const wx = cam.scrollX + cam.width / 2 + (sx - cam.width / 2) / z0;
    const wy = cam.scrollY + cam.height / 2 + (sy - cam.height / 2) / z0;
    cam.setZoom(z1);
    cam.setScroll(wx - cam.width / 2 - (sx - cam.width / 2) / z1, wy - cam.height / 2 - (sy - cam.height / 2) / z1);
  }

  /** Barmoq bilan surish: ekrandagi (ax,ay) nuqta ostidagi joy (bx,by) ga ko'chadi (TouchControls). */
  panBy(ax, ay, bx, by) {
    this.cam.setScroll(this.cam.scrollX - (bx - ax) / this.cam.zoom, this.cam.scrollY - (by - ay) / this.cam.zoom);
  }

  /** 2D da burish yo'q (Camera3D bilan bir xil API). */
  rotateBy() {}

  /** Joriy zoom (Camera3D.worldZoom bilan bir xil nom). */
  get worldZoom() {
    return this.cam.zoom;
  }

  /** Kamerani (x,y) piksel nuqtaga markazlaydi (minimap bosilganda). */
  jumpTo(x, y) {
    this.cam.centerOn(x, y);
  }

  /** Kamera ko'rib turgan to'rtburchak (dunyo pikselida) — minimap ramkasi uchun. */
  getViewRect() {
    const v = this.cam.worldView;
    return { x: v.x, y: v.y, width: v.width, height: v.height };
  }

  /** Har kadr: klaviatura va ekran chetlari bo'yicha surish. deltaMs — haqiqiy vaqt (o'yin tezligiga bog'liq emas). */
  update(deltaMs) {
    const cam = this.cam;
    const dist = (VIEW.PAN_SPEED * deltaMs) / 1000 / cam.zoom;
    let dx = 0;
    let dy = 0;
    if (this.keys.A.isDown) dx -= 1;
    if (this.keys.D.isDown) dx += 1;
    if (this.keys.W.isDown) dy -= 1;
    if (this.keys.S.isDown) dy += 1;

    // Ekran chetlari: sichqoncha oyna ichida bo'lsagina
    const p = this.scene.input.activePointer;
    if (this.edgeScroll && !this.pan?.active && this.scene.game.input.isOver && p && !p.wasTouch) { // barmoq — chetdan surish yo'q
      const m = VIEW.EDGE_SCROLL_MARGIN;
      if (p.x <= m) dx -= 1;
      else if (p.x >= cam.width - m) dx += 1;
      if (p.y <= m) dy -= 1;
      else if (p.y >= cam.height - m) dy += 1;
    }
    if (dx !== 0 || dy !== 0) cam.setScroll(cam.scrollX + Math.sign(dx) * dist, cam.scrollY + Math.sign(dy) * dist);
  }

  destroy() {
    this.scene.input.off('wheel', this.onWheel);
    this.scene.input.off('pointerdown', this.onDown);
    this.scene.input.off('pointermove', this.onMove);
    this.scene.input.off('pointerup', this.onUp);
  }
}
