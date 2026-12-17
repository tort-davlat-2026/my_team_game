// MenuScene.js — bosh menyu: "Kuzatish" yoki davlatni tanlab "O'ynash", qiyinlik tanlash (yadro ko'rinishi).
// GameScene ma'lumoti: {mode:'observe'|'play', countryId?, difficulty?, seed?} (CONTRACTS §10).
import Phaser from 'phaser';
import { COUNTRY_IDS, AI_DIFFICULTIES, COLORS } from '../sim/core/constants.js';
import { COUNTRIES } from '../countries/index.js';

const DIFFICULTY_NAMES = Object.freeze({ easy: 'Oson', normal: "O'rta", hard: 'Qiyin' });

/** Menyu uslubi (ekran pikseli). */
const STYLE = Object.freeze({
  TITLE: { fontFamily: 'sans-serif', fontSize: '44px', color: '#f9fafb', fontStyle: 'bold' },
  SUB: { fontFamily: 'sans-serif', fontSize: '17px', color: '#9ca3af' },
  BTN: { fontFamily: 'sans-serif', fontSize: '20px', color: '#f9fafb', padding: { x: 18, y: 10 } },
  BTN_BG: '#1f2937',
  BTN_ACTIVE: '#2563eb',
  ROW_GAP: 64,
  COL_GAP: 14,
  HINT: { fontFamily: 'sans-serif', fontSize: '14px', color: '#6b7280', align: 'center' },
});

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    this.cameras.main.setBackgroundColor(COLORS.BACKGROUND);
    this.difficulty = 'normal';
    const cx = this.scale.width / 2;
    let y = this.scale.height * 0.16;

    this.add.text(cx, y, "To'rt davlat", STYLE.TITLE).setOrigin(0.5);
    y += 48;
    this.add.text(cx, y, 'Strategiya: baza quring, quduqlarni egallang, raqiblarni yenging', STYLE.SUB).setOrigin(0.5);

    // Davlatni tanlab o'ynash
    y += STYLE.ROW_GAP;
    this.add.text(cx, y, "O'ynash — davlatingizni tanlang:", STYLE.SUB).setOrigin(0.5);
    y += 44;
    const countryButtons = COUNTRY_IDS.map((id) => {
      const cfg = COUNTRIES[id].config;
      return this.button(0, y, cfg.name, () => this.start({ mode: 'play', countryId: id }), cfg.colors.secondary);
    });
    this.row(countryButtons, cx);

    // Qiyinlik
    y += STYLE.ROW_GAP;
    this.add.text(cx, y, 'Raqiblar qiyinligi:', STYLE.SUB).setOrigin(0.5);
    y += 44;
    this.diffButtons = AI_DIFFICULTIES.map((d) => {
      const b = this.button(0, y, DIFFICULTY_NAMES[d], () => this.setDifficulty(d));
      b.difficulty = d;
      return b;
    });
    this.row(this.diffButtons, cx);
    this.setDifficulty(this.difficulty);

    // Kuzatish
    y += STYLE.ROW_GAP + 10;
    this.button(cx, y, "Kuzatish: 4 ta AI o'zaro jang qiladi", () => this.start({ mode: 'observe' })).setOrigin(0.5);

    y += STYLE.ROW_GAP;
    this.add.text(cx, y, [
      'Sichqoncha: chap — tanlash, o\'ng — yurish/hujum · F + chap — yo\'lda hujum · X — to\'xta · Q — qobiliyat',
      'W A S D yoki o\'ng tugmani sudrash — kamera · g\'ildirak — zoom · Space — pauza · , . — tezlik · Shift — bir necha bino ketma-ket',
    ].join('\n'), STYLE.HINT).setOrigin(0.5, 0);
  }

  /** Matnli tugma. */
  button(x, y, label, onClick, bg = STYLE.BTN_BG) {
    const t = this.add.text(x, y, label, { ...STYLE.BTN, backgroundColor: bg }).setOrigin(0, 0.5);
    t.baseBg = bg;
    t.setInteractive({ useHandCursor: true });
    t.on('pointerover', () => t.setAlpha(0.85));
    t.on('pointerout', () => t.setAlpha(1));
    t.on('pointerdown', onClick);
    return t;
  }

  /** Tugmalarni markazga tekislab bir qatorga qo'yadi. */
  row(buttons, cx) {
    const total = buttons.reduce((s, b) => s + b.width, 0) + STYLE.COL_GAP * (buttons.length - 1);
    let x = cx - total / 2;
    for (const b of buttons) {
      b.setX(x);
      x += b.width + STYLE.COL_GAP;
    }
  }

  setDifficulty(d) {
    this.difficulty = d;
    for (const b of this.diffButtons) b.setBackgroundColor(b.difficulty === d ? STYLE.BTN_ACTIVE : b.baseBg);
  }

  start(data) {
    this.scene.start('GameScene', { ...data, difficulty: this.difficulty });
  }
}
