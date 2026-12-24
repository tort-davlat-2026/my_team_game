// ResultScene.js — natija sahnasi: "operatsiya yakuni" hisoboti — g'olib, ochko va 7 raqamli statistika
// (qonun 03, 11-band), qayta o'ynash yoki menyu (yadro ko'rinishi; uslub — ui/military.js).
import Phaser from 'phaser';
import { TICKS_PER_SECOND } from '../sim/core/constants.js';
import { COUNTRIES, colorToNumber } from '../countries/index.js';
import {
  MIL, MIL_TEXT, MilButton, plate, headerStrip, hazard, tacticalBackdrop, stencil,
} from './ui/military.js';

const REASON_TEXT = Object.freeze({ conquest: "raqiblar yo'q qilindi", timeout: "vaqt tugadi — ochko bo'yicha" });

const STYLE = Object.freeze({
  PANEL_W: 900,
  ROW_H: 30,
  NAME_W: 150,
  HEAD_H: 24,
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
    const zoom = Math.min(1, this.scale.width / STYLE.PANEL_W, this.scale.height / 510);
    const W = this.scale.width / zoom;
    const H = this.scale.height / zoom;
    this.cameras.main.setZoom(zoom).setOrigin(0, 0);
    const cx = W / 2;
    tacticalBackdrop(this, W, H);
    const fg = this.add.graphics();
    hazard(fg, 0, 0, W, 8, 14);
    hazard(fg, 0, H - 8, W, 8, 14);
    const nameOf = (id) => COUNTRIES[id]?.config.name ?? id ?? '—';

    // Sarlavha: o'yinchi uchun g'alaba/mag'lubiyat, kuzatuvchi uchun g'olib
    let y = Math.max(64, H * 0.12);
    let title = `G'olib: ${nameOf(data.winner)}`;
    let color = MIL.TEXT;
    if (data.mode === 'play' && data.countryId) {
      const won = data.winner === data.countryId;
      title = won ? "G'alaba!" : "Mag'lubiyat";
      color = won ? MIL.TEXT_GREEN : MIL.TEXT_RED;
    }
    this.add.text(cx, y, stencil(title), { ...MIL_TEXT.TITLE, fontSize: '58px', color }).setOrigin(0.5);
    y += 44;
    const secs = Math.floor((data.tick ?? 0) / TICKS_PER_SECOND);
    const time = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
    this.add.text(cx, y, stencil(`Operatsiya yakuni · ${REASON_TEXT[data.reason] ?? data.reason} · davomiyligi ${time}`),
      { ...MIL_TEXT.HEAD, fontSize: '16px' }).setOrigin(0.5);

    // Hisobot paneli
    y += 34;
    const rows = Object.entries(data.scores ?? {}).sort((a, b) => b[1] - a[1]);
    const panelW = Math.min(STYLE.PANEL_W, W - 30);
    const panelH = STYLE.HEAD_H + 30 + rows.length * STYLE.ROW_H + 16;
    const px = cx - panelW / 2;
    const g = this.add.graphics();
    plate(g, px, y, panelW, panelH, { texture: true, hazardTop: true, bracket: MIL.AMBER });
    headerStrip(g, px + 1, y + 7, panelW - 2, STYLE.HEAD_H);
    this.add.text(px + 18, y + 7 + STYLE.HEAD_H / 2, stencil('Jang hisoboti'), { ...MIL_TEXT.HEAD, fontSize: '15px' }).setOrigin(0, 0.5);
    this.add.text(px + panelW - 12, y + 7 + STYLE.HEAD_H / 2, `URUG' ${data.seed}`, { ...MIL_TEXT.LABEL, fontFamily: MIL.FONT_MONO }).setOrigin(1, 0.5);

    const colW = (panelW - STYLE.NAME_W - 40) / COLUMNS.length;
    const colRight = (i) => px + 20 + STYLE.NAME_W + (i + 1) * colW;
    let ry = y + 7 + STYLE.HEAD_H + 16;
    this.add.text(px + 30, ry, 'DAVLAT', MIL_TEXT.LABEL).setOrigin(0, 0.5);
    COLUMNS.forEach((col, i) => this.add.text(colRight(i), ry, stencil(col.label), MIL_TEXT.LABEL).setOrigin(1, 0.5));
    ry += 14;
    rows.forEach(([id, score], i) => {
      const rowY = ry + i * STYLE.ROW_H;
      const won = id === data.winner;
      g.fillStyle(i % 2 ? 0x000000 : 0xffffff, i % 2 ? 0.18 : 0.03);
      g.fillRect(px + 8, rowY, panelW - 16, STYLE.ROW_H - 3);
      g.fillStyle(colorToNumber(COUNTRIES[id]?.config.colors.primary ?? '#e5e7eb'), 1);
      g.fillRect(px + 8, rowY, 6, STYLE.ROW_H - 3);
      if (won) {
        // G'olib qatori: sariq ramka va yulduzsiz belgi (harbiy belgi emas — oddiy sariq uchburchak)
        g.lineStyle(1, MIL.AMBER, 0.9);
        g.strokeRect(px + 8, rowY, panelW - 16, STYLE.ROW_H - 3);
        g.fillStyle(MIL.AMBER, 1);
        g.fillTriangle(px + 20, rowY + 7, px + 20, rowY + STYLE.ROW_H - 10, px + 27, rowY + (STYLE.ROW_H - 3) / 2);
      }
      const cy = rowY + (STYLE.ROW_H - 3) / 2;
      this.add.text(px + 32, cy, stencil(nameOf(id)), { fontFamily: MIL.FONT_HEAD, fontSize: '17px', color: won ? MIL.TEXT_AMBER : MIL.TEXT }).setOrigin(0, 0.5);
      const s = { ...(data.stats?.[id] ?? {}), score };
      COLUMNS.forEach((col, k) => {
        this.add.text(colRight(k), cy, String(Math.floor(s[col.key] ?? 0)), {
          fontFamily: MIL.FONT_MONO, fontSize: '15px', color: k === 0 ? MIL.TEXT_AMBER : MIL.TEXT,
        }).setOrigin(1, 0.5);
      });
    });

    // Tugmalar
    const by = y + panelH + 46;
    const offset = data.replay ? 260 : 130;
    if (data.replay) {
      new MilButton(this, cx, by, 'Jangni ko‘rish', () => this.scene.start('GameScene', { replay: data.replay }),
        { w: 240, h: 50, size: '20px', accent: MIL.GREEN });
      const warning = data.errorTick != null ? 'Jang yozuvi mos kelmadi' : data.saved === false ? 'Yozuv faqat shu oynada mavjud' : '';
      if (warning) this.add.text(cx, by + 34, warning, MIL_TEXT.LABEL).setOrigin(0.5);
    }
    new MilButton(this, cx - offset, by, data.online ? 'Yangi xona' : "Yana o'ynash", () => data.online
      ? this.scene.start('MenuScene', { online: true }) : this.scene.start('GameScene', {
      mode: data.mode, countryId: data.countryId, difficulty: data.difficulty,
    }), { w: 240, h: 50, size: '20px' });
    new MilButton(this, cx + offset, by, 'Bosh menyu', () => this.scene.start('MenuScene'), { w: 240, h: 50, size: '20px' });
  }
}
