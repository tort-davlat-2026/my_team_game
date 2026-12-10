// MenuScene.js — bosh menyu: "Kuzatish" / "O'ynash", davlat va qiyinlik tanlash (egasi: Fozil).
import Phaser from 'phaser';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    // STUB: Fozil almashtiradi — hozircha darhol kuzatuvchi rejimi.
    // GameScene ma'lumoti: {mode:'observe'|'play', countryId?, difficulty?, seed?}
    this.scene.start('GameScene', { mode: 'observe' });
  }
}
