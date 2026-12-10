// Selection.js — HumanController: tanlash (bosish/ramka), o'ng tugma bilan yurish/hujum, Q — qobiliyat (egasi: Sardor).
// Buyruqlar faqat ctx.sim.issueCommand(ctx.countryId, cmd) orqali yuboriladi.

export class Selection {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx (countryId — o'yinchi davlati) */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    /** Tanlangan birliklar id'lari (HUD, BuildMenu o'qiydi). */
    this.selectedIds = [];
  }

  /** Har kadr. */
  update() {
    // STUB: Sardor almashtiradi
  }

  destroy() {}
}
