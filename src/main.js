// main.js — o'yinni ishga tushirish (egasi: Savron).
import { loadRenderers } from './view/loadRenderers.js';
import Phaser from 'phaser';
import { MenuScene } from './view/MenuScene.js';
import { GameScene } from './view/GameScene.js';
import { ResultScene } from './view/ResultScene.js';
import { COLORS, TOUCH } from './sim/core/constants.js';
import { uiScale, viewportSize, fitGame, autoFullscreen } from './view/screen.js';

// 3D ko'rinishda (standart) dunyoni Three.js chizadi, Phaser faqat interfeys — unga Canvas yetarli: brauzerda bitta
// WebGL kontekst qoladi (kuchsiz kompyuterda barqarorroq). ?view=2d — eski 2D ko'rinish, Phaser WebGL bilan.
const view2d = new URLSearchParams(window.location.search).get('view') === '2d';

loadRenderers(view2d).then((renderers) => {
  // Kichik ekranda (telefon) interfeys mutanosib kichrayadi: mantiqiy o'lcham kattaroq, CSS'da oynaga sig'adi (screen.js)
  const { width, height } = viewportSize();
  const s = uiScale(width, height);
  const game = new Phaser.Game({
    type: view2d ? Phaser.AUTO : Phaser.CANVAS,
    parent: 'game',
    backgroundColor: COLORS.BACKGROUND,
    // Shaffof kanvas: 3D dunyo (Three.js) uning ostida chiziladi; menyu va 2D rejimda fon sahna kamerasidan
    transparent: true,
    scale: {
      mode: Phaser.Scale.NONE, // o'lchamni fitGame boshqaradi (oyna o'lchami / masshtab)
      width: Math.round(width / s),
      height: Math.round(height / s),
      zoom: s,
    },
    // Sensorli ekran: ikki barmoq (zoom, burish) uchun bir nechta ko'rsatkich (qonun 04, 16-band)
    input: { activePointers: TOUCH.MAX_POINTERS },
    disableContextMenu: true, // o'ng tugma — buyruq uchun
    // Sahnalar tartibi: birinchisi (MenuScene) avtomatik ochiladi
    scene: [MenuScene, new GameScene(renderers), ResultScene],
  });
  fitGame(game);
  autoFullscreen();

  // Konsoldan tekshirish uchun (masalan: __game.scene.getScene('GameScene').sim)
  window.__game = game;
});
