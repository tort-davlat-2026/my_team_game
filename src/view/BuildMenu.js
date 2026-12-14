// BuildMenu.js — pastki qurilish paneli, bino joyini tanlash, birlik buyurtmasi (egasi: Salohiddin).
// Buyruqlar faqat ctx.sim.issueCommand(ctx.countryId, cmd) orqali.

export class BuildMenu {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
  }

  /** Har kadr. */
  update() {
    // STUB: Salohiddin almashtiradi
  }

  /** Ekran nuqtasi (px) panel ustidami — Selection shu yerdagi bosishni e'tiborsiz qoldiradi. */
  containsPoint(x, y) {
    void x;
    void y;
    return false;
  }

  destroy() {}
}
