// UnitRenderer.js — birliklar va o'qlarni chizish (egasi: Sardor).
import { colorToNumber } from '../countries/index.js';

export class UnitRenderer {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.ctx = ctx;
    this.g = scene.add.graphics();
    ctx.worldLayer.add(this.g);
  }

  /** Har kadr. alpha — interpolyatsiya: x = prevX + (x − prevX) × alpha. */
  update(alpha) {
    // STUB: Sardor almashtiradi (birlik shakllari, drawSpecial, hp chizig'i, o'qlar)
    const g = this.g;
    const world = this.ctx.world;
    g.clear();
    for (const e of world.entities.values()) {
      if (e.kind !== 'unit') continue;
      const x = e.prevX + (e.x - e.prevX) * alpha;
      const y = e.prevY + (e.y - e.prevY) * alpha;
      g.fillStyle(colorToNumber(world.countries[e.owner].config.colors.primary), 1);
      g.fillCircle(x, y, 8);
    }
  }

  destroy() {
    this.g.destroy();
  }
}
