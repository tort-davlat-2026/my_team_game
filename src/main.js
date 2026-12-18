// main.js — o'yinni ishga tushirish (egasi: Savron).
import { loadRenderers } from './view/loadRenderers.js';
import Phaser from 'phaser';
import { MenuScene } from './view/MenuScene.js';
import { GameScene } from './view/GameScene.js';
import { ResultScene } from './view/ResultScene.js';
import { COLORS } from './sim/core/constants.js';

// 3D ko'rinishda (standart) dunyoni Three.js chizadi, Phaser faqat interfeys — unga Canvas yetarli: brauzerda bitta
// WebGL kontekst qoladi (kuchsiz kompyuterda barqarorroq). ?view=2d — eski 2D ko'rinish, Phaser WebGL bilan.
const view2d = new URLSearchParams(window.location.search).get('view') === '2d';

loadRenderers(view2d).then((renderers) => {
  const game = new Phaser.Game({
    type: view2d ? Phaser.AUTO : Phaser.CANVAS,
    parent: 'game',
    backgroundColor: COLORS.BACKGROUND,
    // Shaffof kanvas: 3D dunyo (Three.js) uning ostida chiziladi; menyu va 2D rejimda fon sahna kamerasidan
    transparent: true,
    scale: {
      mode: Phaser.Scale.RESIZE, // oyna o'lchamiga moslashadi
      width: window.innerWidth,
      height: window.innerHeight,
    },
    disableContextMenu: true, // o'ng tugma — buyruq uchun
    // Sahnalar tartibi: birinchisi (MenuScene) avtomatik ochiladi
    scene: [MenuScene, new GameScene(renderers), ResultScene],
  });

  // Konsoldan tekshirish uchun (masalan: __game.scene.getScene('GameScene').sim)
  window.__game = game;
});
