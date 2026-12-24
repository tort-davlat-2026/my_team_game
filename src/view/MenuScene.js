// MenuScene.js — bosh menyu (harbiy shtab stoli uslubida): davlatni tanlab "O'ynash" yoki "Kuzatish", qiyinlik
// (yadro ko'rinishi; uslub — src/view/ui/military.js). GameScene ma'lumoti: {mode, countryId?, difficulty?, seed?} (§10).
import { lastReplay } from './replayStore.js';
import { lobby } from './Online.js';
import Phaser from 'phaser';
import { COUNTRY_IDS, AI_DIFFICULTIES, SCREEN } from '../sim/core/constants.js';
import { uiScale, isTouchDevice } from './screen.js';
import { COUNTRIES, colorToNumber } from '../countries/index.js';
import {
  MIL, MIL_TEXT, MilButton, plate, headerStrip, hazard, tacticalBackdrop, radarSweep, stencil,
} from './ui/military.js';

const DIFFICULTY_NAMES = Object.freeze({ easy: 'Oson', normal: "O'rta", hard: 'Qiyin' });
const DIFFICULTY_SUB = Object.freeze({ easy: 'raqib sekin nishon oladi', normal: 'eng yaqin nishon', hard: 'birga zarba beradi' });

/** Menyu joylashuvi (ekran pikseli). */
const LAYOUT = Object.freeze({
  PANEL_W: 560,
  COUNTRY_BTN_W: 254,
  COUNTRY_BTN_H: 54,
  DIFF_BTN_W: 164,
  DIFF_BTN_H: 46,
  GAP: 12,
  HINT_W: 760,
});

/** Boshqaruv eslatmasi (tugma — vazifa). */
const CONTROLS = Object.freeze([
  ['Chap tugma', 'tanlash'],
  ["O'ng tugma", 'yurish / hujum'],
  ["O'ng tugmani sudrash", 'kamerani surish'],
  ['F + chap', "yo'lda hujum"],
  ["Alt + o'ng", "majburiy otish"],
  ['G + chap', "qo'riqlash"],
  ["Shift + o'ng", "yo'l nuqtasi"],
  ['X', "to'xta"],
  ['B / J', 'quruvchi / aviatsiya'],
  ['L + chap / P', 'saf / tarqalish'],
  ['T / U', 'hujum joyi / tushirish'],
  ['V / Q', 'radius / general kuchi'],
  ['W A S D', 'kamera'],
  ["G'ildirak", 'zoom'],
  ['Z / C / Home', 'burish / qaytarish'],
  ['Space', 'pauza'],
  [', .', 'tezlik'],
  ['Shift', 'ketma-ket qurish'],
]);

/** Sensorli ekran boshqaruvi (qonun 04, 16-band) — telefon va planshetda shu ko'rsatiladi. */
const TOUCH_CONTROLS = Object.freeze([
  ['Bosish', 'tanlash / yurish / hujum'],
  ['Ikki marta bosish', 'shu turdagi hammasi'],
  ['Bosib turib sudrash', 'ramka bilan tanlash'],
  ['Bir barmoq', 'xaritani surish'],
  ['Ikki barmoq', 'zoom / burish'],
  ['Bino tugmasi', 'joyni tanlab, Qurish'],
  ['Hammasi / Navbat', 'chap tepada'],
  ["To'xta / Hujum / Ov", 'tanlovdan keyin pastda'],
  ['Kuch / General', 'tugma, keyin nishon'],
]);

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create(data = {}) {
    this.difficulty = 'normal';
    this.build();
    if (data.online || new URLSearchParams(location.search).has('room')) lobby(this);
    // Oyna o'lchami o'zgarsa — menyu qayta chiziladi (fon ekranga moslanadi)
    this.onResize = () => { if (!document.querySelector('.lobby')) this.scene.restart(); };
    this.scale.on('resize', this.onResize);
    this.events.once('shutdown', () => this.scale.off('resize', this.onResize));
  }

  build() {
    // Kichik ekranda (telefon) menyu to'liq sig'ishi uchun kamera kichraytiradi: mantiqiy W×H kattaroq
    const zoom = uiScale(this.scale.width, this.scale.height, SCREEN.MENU_MIN_W, SCREEN.MENU_MIN_H);
    this.cameras.main.setZoom(zoom).setOrigin(0, 0);
    const W = this.scale.width / zoom;
    const H = this.scale.height / zoom;
    const cx = W / 2;
    tacticalBackdrop(this, W, H);
    radarSweep(this, W * 0.82, H * 0.3, Math.min(W, H) * 0.22);

    // Yuqori va pastki ogohlantirish tasmalari
    const frame = this.add.graphics();
    hazard(frame, 0, 0, W, 8, 14);
    hazard(frame, 0, H - 8, W, 8, 14);

    // Sarlavha: shablon yozuvi va "maxfiy" muhri
    let y = Math.max(45, Math.min(H - 560, H * 0.11));
    this.add.text(cx, y, stencil(COUNTRY_IDS.length === 5 ? 'Besh davlat' : "To'rt davlat"), MIL_TEXT.TITLE).setOrigin(0.5).setLetterSpacing?.(4);
    y += 46;
    this.add.text(cx, y, stencil('Harbiy strategiya · operatsiya shtabi'), { ...MIL_TEXT.HEAD, fontSize: '17px' })
      .setOrigin(0.5).setLetterSpacing?.(3);
    // "Maxfiy" muhri: qizil ramkali yozuv, qiya (ramka va yozuv bitta konteynerda — birga buriladi)
    const stampText = this.add.text(0, 0, stencil('Maxfiy'), { fontFamily: MIL.FONT_HEAD, fontSize: '22px', color: '#c2412d' }).setOrigin(0.5);
    const stampFrame = this.add.graphics();
    stampFrame.lineStyle(3, MIL.RED, 1);
    stampFrame.strokeRect(-stampText.width / 2 - 9, -stampText.height / 2 - 4, stampText.width + 18, stampText.height + 8);
    const stamp = this.add.container(cx + 260, y - 64, [stampFrame, stampText]).setAngle(-12).setAlpha(0.75);
    this.tweens.add({ targets: stamp, alpha: { from: 0.5, to: 0.85 }, duration: 1600, yoyo: true, repeat: -1 });

    // Asosiy panel: "Operatsiyani tanlang"
    y += 40;
    const panelW = Math.min(LAYOUT.PANEL_W, W - 40);
    const countryRows = Math.ceil(COUNTRY_IDS.length / 2);
    const panelH = 36 + 24 + countryRows * (LAYOUT.COUNTRY_BTN_H + LAYOUT.GAP) + 28 + LAYOUT.DIFF_BTN_H + 28 + 60 + 20;
    const px = cx - panelW / 2;
    const pg = this.add.graphics();
    plate(pg, px, y, panelW, panelH, { texture: true, hazardTop: true, bracket: MIL.AMBER });
    headerStrip(pg, px + 1, y + 7, panelW - 2, 22);
    this.add.text(px + 18, y + 18, stencil('Operatsiyani tanlang'), MIL_TEXT.HEAD).setOrigin(0, 0.5);
    this.add.text(px + panelW - 14, y + 18, 'BUYRUQ № 1', { ...MIL_TEXT.LABEL, fontFamily: MIL.FONT_MONO }).setOrigin(1, 0.5);

    // 1) Davlat (o'ynash)
    let ry = y + 44;
    this.add.text(px + 16, ry, stencil("Davlatni tanlang · keyin o‘yin rejimi"), MIL_TEXT.LABEL).setOrigin(0, 0.5);
    ry += 14;
    const colW = (panelW - 32 - LAYOUT.GAP) / 2;
    COUNTRY_IDS.forEach((id, i) => {
      const cfg = COUNTRIES[id].config;
      const single = i === COUNTRY_IDS.length - 1 && i % 2 === 0;
      const bx = single ? cx : px + 16 + (i % 2) * (colW + LAYOUT.GAP) + colW / 2;
      const by = ry + Math.floor(i / 2) * (LAYOUT.COUNTRY_BTN_H + LAYOUT.GAP) + LAYOUT.COUNTRY_BTN_H / 2;
      new MilButton(this, bx, by, cfg.name, () => lobby(this, id), {
        w: single ? panelW - 32 : colW, h: LAYOUT.COUNTRY_BTN_H, accent: colorToNumber(cfg.colors.primary), size: '22px',
        sub: cfg.special?.name && cfg.special.name !== 'Maxsus birlik' ? `maxsus: ${cfg.special.name}` : 'davlat qo\'shini',
      });
    });
    ry += countryRows * (LAYOUT.COUNTRY_BTN_H + LAYOUT.GAP) + 10;

    // 2) Qiyinlik
    this.add.text(px + 16, ry, stencil('Yakka o‘yin qiyinligi'), MIL_TEXT.LABEL).setOrigin(0, 0.5);
    ry += 14 + LAYOUT.DIFF_BTN_H / 2;
    const dW = (panelW - 32 - 2 * LAYOUT.GAP) / 3;
    this.diffButtons = AI_DIFFICULTIES.map((d, i) => {
      const b = new MilButton(this, px + 16 + i * (dW + LAYOUT.GAP) + dW / 2, ry, DIFFICULTY_NAMES[d], () => this.setDifficulty(d), {
        w: dW, h: LAYOUT.DIFF_BTN_H, size: '18px', sub: DIFFICULTY_SUB[d],
      });
      b.difficulty = d;
      return b;
    });
    this.setDifficulty(this.difficulty);
    ry += LAYOUT.DIFF_BTN_H / 2 + 22;

    // 3) Kuzatish
    this.add.text(px + 16, ry, stencil('Yoki'), MIL_TEXT.LABEL).setOrigin(0, 0.5);
    ry += 14 + 26;
    const replay = lastReplay();
    const actionW = replay ? dW : colW;
    const first = px + 16 + actionW / 2;
    new MilButton(this, first, ry, replay ? 'Onlayn' : 'Onlayn · 5 jamoa', () => lobby(this), {
      w: actionW, h: 52, size: '19px', sub: replay ? 'Xona yoki kod' : 'xona yaratish yoki kod bilan kirish', accent: MIL.AMBER,
    });
    new MilButton(this, first + actionW + LAYOUT.GAP, ry, 'Kuzatish', () => this.start({ mode: 'observe' }), {
      w: actionW, h: 52, size: '19px', sub: '5 ta AI o‘zaro jang qiladi',
    });
    if (replay) new MilButton(this, first + 2 * (actionW + LAYOUT.GAP), ry, 'Jang yozuvi', () => this.start({ replay }), {
      w: actionW, h: 52, size: '18px', sub: 'Oxirgi jangni ko‘rish', accent: MIL.GREEN,
    });

    // Boshqaruv eslatmasi — pastki panel
    const hintW = Math.min(LAYOUT.HINT_W, W - 40);
    const cols = 3;
    const controls = isTouchDevice() ? TOUCH_CONTROLS : CONTROLS;
    const rows = Math.ceil(controls.length / cols);
    const hintH = 34 + rows * 20;
    const hy = y + panelH + 14;
    if (hy + hintH > H - 20) return;
    const hx = cx - hintW / 2;
    const hg = this.add.graphics();
    plate(hg, hx, hy, hintW, hintH, { fill: MIL.STEEL, alpha: 0.88 });
    headerStrip(hg, hx + 1, hy + 1, hintW - 2, 20);
    this.add.text(hx + 18, hy + 11, stencil('Boshqaruv'), { ...MIL_TEXT.HEAD, fontSize: '14px' }).setOrigin(0, 0.5);
    const colWidth = (hintW - 24) / cols;
    controls.forEach(([key, what], i) => {
      const cxk = hx + 12 + (i % cols) * colWidth;
      const cyk = hy + 32 + Math.floor(i / cols) * 20;
      const k = this.add.text(cxk, cyk, key, { fontFamily: MIL.FONT_MONO, fontSize: '12px', color: MIL.TEXT_DARK, backgroundColor: '#b9ad78', padding: { x: 4, y: 1 } }).setOrigin(0, 0.5);
      this.add.text(cxk + k.width + 6, cyk, what, { ...MIL_TEXT.BODY, fontSize: '12px', color: MIL.TEXT_DIM }).setOrigin(0, 0.5);
    });

    // Pastki burchak: versiya / koordinata yozuvi
    this.add.text(14, H - 18, 'SHTAB ALOQASI: ONLAYN', { fontFamily: MIL.FONT_MONO, fontSize: '11px', color: MIL.TEXT_GREEN }).setOrigin(0, 1);
    this.add.text(W - 14, H - 18, '3D · THREE.JS + PHASER', { fontFamily: MIL.FONT_MONO, fontSize: '11px', color: MIL.TEXT_DIM }).setOrigin(1, 1);
  }

  setDifficulty(d) {
    this.difficulty = d;
    for (const b of this.diffButtons) b.setSelected(b.difficulty === d);
  }

  start(data) {
    this.scene.start('GameScene', { ...data, difficulty: this.difficulty });
  }
}
