// main.js — o'yinni ishga tushirish (egasi: Savron).
import Phaser from 'phaser';
import { MenuScene } from './view/MenuScene.js';
import { GameScene } from './view/GameScene.js';
import { ResultScene } from './view/ResultScene.js';
import { COLORS } from './sim/core/constants.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: COLORS.BACKGROUND,
  scale: {
    mode: Phaser.Scale.RESIZE, // oyna o'lchamiga moslashadi
    width: window.innerWidth,
    height: window.innerHeight,
  },
  disableContextMenu: true, // o'ng tugma — buyruq uchun
  // Sahnalar tartibi: birinchisi (MenuScene) avtomatik ochiladi
  scene: [MenuScene, GameScene, ResultScene],
});

// Konsoldan tekshirish uchun (masalan: __game.scene.getScene('GameScene').sim)
window.__game = game;
