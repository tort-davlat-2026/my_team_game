// Minimap.js — pastki-o'ng minimap: plitkalar, nuqtalar, kamera ramkasi, bosilsa sakrash (egasi: Fozil).
// Kamerani surish: ctx.camera.jumpTo(x, y); ramka: ctx.camera.getViewRect().

export class Minimap {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
  }

  /** Har kadr. */
  update() {
    // STUB: Fozil almashtiradi
  }

  containsPoint(x, y) {
    void x;
    void y;
    return false;
  }

  destroy() {}
}
