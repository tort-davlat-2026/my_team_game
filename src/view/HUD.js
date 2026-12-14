// HUD.js — yuqori panel: pul, vaqt, tezlik tugmalari, hodisalar lentasi (egasi: Fozil).
import { TICKS_PER_SECOND } from '../sim/core/constants.js';

export class HUD {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.text = scene.add.text(8, 8, '', {
      fontFamily: 'monospace', fontSize: '14px', color: '#e5e7eb', backgroundColor: '#00000088', padding: { x: 6, y: 4 },
    });
    ctx.uiLayer.add(this.text);
  }

  /** Har kadr. */
  update() {
    // STUB: Fozil almashtiradi
    const { sim, countryId } = this.ctx;
    const secs = Math.floor(sim.tick / TICKS_PER_SECOND);
    const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    const money = countryId ? `  pul: ${Math.floor(sim.world.countries[countryId].money)}` : '';
    const pause = this.scene.paused ? '  [PAUZA]' : '';
    this.text.setText(`${time}  x${this.scene.speed}${money}${pause}`);
  }

  /** Ekran nuqtasi panel ustidami. */
  containsPoint(x, y) {
    return this.text.getBounds().contains(x, y);
  }

  destroy() {
    this.text.destroy();
  }
}
