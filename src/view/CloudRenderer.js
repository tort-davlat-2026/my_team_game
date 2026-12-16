// CloudRenderer.js — xarita ustida suzib yuradigan bulutlar (egasi: o'qituvchi, xarita qismi).
// Faqat bezak: o'yinga ta'sir qilmaydi. Soni — xarita.js dagi `clouds`.
// Har bulut — bir nechta oq doira (paxta) va yerga tushgan yumshoq soya. Shamol bo'ylab suzadi,
// xarita chetidan chiqsa, qarama-qarshi chetdan qaytib kiradi. Joylari urug'dan: bir xil urug' — bir xil bulutlar.
import { MAP_PX, SKY } from '../sim/core/constants.js';
import { Rng } from '../sim/core/Rng.js';

const MS_PER_SECOND = 1000;
// Bulut va soya to'liq chiqib ketishi uchun chetdan qancha joy (px)
const WRAP_MARGIN = SKY.CLOUD_SPREAD + SKY.CLOUD_PUFF_RADIUS_MAX + SKY.CLOUD_SHADOW_OFFSET;

export class CloudRenderer {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.clouds = [];
    const rng = new Rng((ctx.sim.seed ^ 0x5eed) >>> 0);
    const windLen = Math.hypot(SKY.CLOUD_WIND_X, SKY.CLOUD_WIND_Y) || 1;
    this.windX = SKY.CLOUD_WIND_X / windLen;
    this.windY = SKY.CLOUD_WIND_Y / windLen;

    for (let i = 0; i < SKY.CLOUD_COUNT; i++) {
      const shadow = scene.add.graphics();
      const cloud = scene.add.graphics();
      const puffs = rng.int(SKY.CLOUD_PUFFS_MIN, SKY.CLOUD_PUFFS_MAX);
      for (let p = 0; p < puffs; p++) {
        const r = rng.int(SKY.CLOUD_PUFF_RADIUS_MIN, SKY.CLOUD_PUFF_RADIUS_MAX);
        const px = (rng.next() * 2 - 1) * SKY.CLOUD_SPREAD;
        const py = (rng.next() * 2 - 1) * SKY.CLOUD_SPREAD * 0.4; // bulut yassiroq
        shadow.fillStyle(SKY.CLOUD_SHADOW_COLOR, SKY.CLOUD_SHADOW_ALPHA);
        shadow.fillCircle(px, py, r);
        cloud.fillStyle(SKY.CLOUD_COLOR, SKY.CLOUD_ALPHA);
        cloud.fillCircle(px, py, r);
      }
      const item = {
        x: rng.next() * MAP_PX,
        y: rng.next() * MAP_PX,
        speed: SKY.CLOUD_SPEED_MIN + rng.next() * (SKY.CLOUD_SPEED_MAX - SKY.CLOUD_SPEED_MIN),
        shadow,
        cloud,
      };
      ctx.worldLayer.add(shadow);
      this.clouds.push(item);
      this.place(item);
    }
    // Bulutlar soyalardan keyin qo'shiladi: soya doim bulut ostida
    for (const c of this.clouds) ctx.worldLayer.add(c.cloud);
  }

  place(c) {
    c.cloud.setPosition(c.x, c.y);
    c.shadow.setPosition(c.x + SKY.CLOUD_SHADOW_OFFSET, c.y + SKY.CLOUD_SHADOW_OFFSET);
  }

  /** Har kadr: shamol bo'ylab suzadi. Pauzada ham sekin suzaveradi (bezak). */
  update(_alpha, deltaMs = 0) {
    const dt = deltaMs / MS_PER_SECOND;
    const span = MAP_PX + WRAP_MARGIN * 2;
    for (const c of this.clouds) {
      c.x += this.windX * c.speed * dt;
      c.y += this.windY * c.speed * dt;
      // Chetdan chiqsa — qarama-qarshi chetga
      if (c.x > MAP_PX + WRAP_MARGIN) c.x -= span;
      if (c.x < -WRAP_MARGIN) c.x += span;
      if (c.y > MAP_PX + WRAP_MARGIN) c.y -= span;
      if (c.y < -WRAP_MARGIN) c.y += span;
      this.place(c);
    }
  }

  destroy() {
    for (const c of this.clouds) {
      c.cloud.destroy();
      c.shadow.destroy();
    }
    this.clouds = [];
  }
}
