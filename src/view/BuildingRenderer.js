// BuildingRenderer.js — binolarni chizish (egasi: Salohiddin).
import { TILE_SIZE } from '../sim/core/constants.js';
import { colorToNumber } from '../countries/index.js';

export class BuildingRenderer {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.ctx = ctx;
    this.g = scene.add.graphics();
    ctx.worldLayer.add(this.g);
  }

  /** Har kadr. */
  update() {
    // STUB: Salohiddin almashtiradi (har bino turining shakli, qurilish jarayoni, hp chizig'i)
    const g = this.g;
    const world = this.ctx.world;
    g.clear();
    for (const e of world.entities.values()) {
      if (e.kind !== 'building') continue;
      const cfg = world.countries[e.owner].config;
      const pad = e.type === 'wall' ? 1 : 3;
      g.fillStyle(colorToNumber(cfg.colors.secondary), 1);
      g.fillRect(e.tx * TILE_SIZE + pad, e.ty * TILE_SIZE + pad, e.w * TILE_SIZE - pad * 2, e.h * TILE_SIZE - pad * 2);
      if (e.type !== 'wall') {
        g.fillStyle(colorToNumber(cfg.colors.primary), 1);
        g.fillRect(e.tx * TILE_SIZE + 8, e.ty * TILE_SIZE + 8, e.w * TILE_SIZE - 16, e.h * TILE_SIZE - 16);
      }
    }
  }

  destroy() {
    this.g.destroy();
  }
}
