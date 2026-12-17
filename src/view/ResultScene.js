// ResultScene.js — natija sahnasi: g'olib, ochko va 7 raqamli statistika (qonun 03, 11-band), qayta o'ynash yoki menyu
// (yadro ko'rinishi).
import Phaser from 'phaser';
import { COLORS, TICKS_PER_SECOND } from '../sim/core/constants.js';
import { COUNTRIES } from '../countries/index.js';

const REASON_TEXT = Object.freeze({ conquest: "raqiblar yo'q qilindi", timeout: "vaqt tugadi — ochko bo'yicha" });

const STYLE = Object.freeze({
  TITLE: { fontFamily: 'sans-serif', fontSize: '46px', color: '#f9fafb', fontStyle: 'bold' },
  SUB: { fontFamily: 'sans-serif', fontSize: '20px', color: '#d1d5db' },
  ROW: { fontFamily: 'monospace', fontSize: '16px', color: '#e5e7eb' },
  HEAD: { fontFamily: 'monospace', fontSize: '16px', color: '#9ca3af' }, // ROW bilan bir xil o'lcham — ustunlar mos tushadi
  BTN: { fontFamily: 'sans-serif', fontSize: '20px', color: '#f9fafb', backgroundColor: '#1f2937', padding: { x: 18, y: 10 } },
  WIN: '#86efac',
  LOSE: '#fca5a5',
  ROW_H: 28,
  COL: 11, // raqam ustuni kengligi (belgi): eng uzun sarlavha + bo'shliq
  NAME: 12,
});

// Jadval ustunlari: ochko + Generals'dagi 7 raqam (country.stats)
const COLUMNS = Object.freeze([
  { key: 'score', label: 'Ochko' },
  { key: 'unitsBuilt', label: 'Chiqardi' },
  { key: 'unitsLost', label: "Yo'qotdi" },
  { key: 'unitsKilled', label: "Yo'q qildi" },
  { key: 'buildingsBuilt', label: 'Qurdi' },
  { key: 'buildingsLost', label: "B.yo'qotdi" },
  { key: 'buildingsKilled', label: 'Buzdi' },
  { key: 'moneyCollected', label: 'Pul' },
]);

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('ResultScene');
  }

  /** @param {{winner:string|null, reason:'conquest'|'timeout', scores:object, stats?:object, tick:number, seed:number, mode:string, countryId:string|null}} data */
  create(data) {
    this.cameras.main.setBackgroundColor(COLORS.BACKGROUND);
    const cx = this.scale.width / 2;
    let y = this.scale.height * 0.18;
    const nameOf = (id) => COUNTRIES[id]?.config.name ?? id ?? '—';

    let title = `G'olib: ${nameOf(data.winner)}`;
    let color = STYLE.TITLE.color;
    if (data.mode === 'play' && data.countryId) {
      const won = data.winner === data.countryId;
      title = won ? "G'alaba!" : "Mag'lubiyat";
      color = won ? STYLE.WIN : STYLE.LOSE;
    }
    this.add.text(cx, y, title, { ...STYLE.TITLE, color }).setOrigin(0.5);
    y += 54;
    const secs = Math.floor((data.tick ?? 0) / TICKS_PER_SECOND);
    const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    this.add.text(cx, y, `G'olib: ${nameOf(data.winner)} · ${REASON_TEXT[data.reason] ?? data.reason} · ${time}`, STYLE.SUB).setOrigin(0.5);

    y += 48;
    const head = ''.padEnd(STYLE.NAME) + COLUMNS.map((col) => col.label.padStart(STYLE.COL)).join('');
    this.add.text(cx, y, head, STYLE.HEAD).setOrigin(0.5);
    y += STYLE.ROW_H - 6;
    const rows = Object.entries(data.scores ?? {}).sort((a, b) => b[1] - a[1]);
    for (const [id, score] of rows) {
      const c = COUNTRIES[id]?.config.colors.primary ?? STYLE.ROW.color;
      const s = { ...(data.stats?.[id] ?? {}), score };
      const cells = COLUMNS.map((col) => String(Math.floor(s[col.key] ?? 0)).padStart(STYLE.COL)).join('');
      this.add.text(cx, y, `${nameOf(id).padEnd(STYLE.NAME)}${cells}`, { ...STYLE.ROW, color: c }).setOrigin(0.5);
      y += STYLE.ROW_H;
    }

    y += 30;
    const again = this.button(cx, y, 'Yana o\'ynash', () => this.scene.start('GameScene', {
      mode: data.mode, countryId: data.countryId, difficulty: data.difficulty,
    }));
    const menu = this.button(cx, y, 'Menyu', () => this.scene.start('MenuScene'));
    const gap = 16;
    again.setX(cx - (again.width + menu.width + gap) / 2);
    menu.setX(again.x + again.width + gap);
    this.add.text(cx, y + 50, `urug' (seed): ${data.seed}`, { ...STYLE.SUB, fontSize: '14px', color: '#6b7280' }).setOrigin(0.5);
  }

  button(x, y, label, onClick) {
    const t = this.add.text(x, y, label, STYLE.BTN).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
    t.on('pointerover', () => t.setAlpha(0.85));
    t.on('pointerout', () => t.setAlpha(1));
    t.on('pointerdown', onClick);
    return t;
  }
}
