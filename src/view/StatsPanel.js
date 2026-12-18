// StatsPanel.js — kuzatuvchi rejimi: "razvedka hisoboti" — har davlatning puli, qo'shini, quduqlari va ochkosi
// (yadro ko'rinishi; uslub — ui/military.js). Eng ko'p ochkoli davlat yonida sariq belgi.
import { COUNTRY_IDS } from '../sim/core/constants.js';
import { COUNTRIES, colorToNumber } from '../countries/index.js';
import { MIL, MIL_TEXT, plate, headerStrip, stencil } from './ui/military.js';

const STYLE = Object.freeze({
  MARGIN: 10,
  W: 372,
  HEAD_H: 22,
  COLS_H: 18,
  ROW_H: 24,
  PAD: 10,
  DEAD_COLOR: '#6b6a58',
  // Ustunlar: o'ng cheti (panel ichida, px) va sarlavhasi
  COLUMNS: [
    { key: 'money', label: 'PUL', right: 178 },
    { key: 'units', label: "QO'SHIN", right: 238 },
    { key: 'wells', label: 'QUDUQ', right: 290 },
    { key: 'score', label: 'OCHKO', right: 350 },
  ],
});

export class StatsPanel {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.g = scene.add.graphics();
    ctx.uiLayer.add(this.g);
    const text = (style, ox = 0) => {
      const t = scene.add.text(0, 0, '', style).setOrigin(ox, 0.5);
      ctx.uiLayer.add(t);
      return t;
    };
    this.title = text({ ...MIL_TEXT.HEAD, fontSize: '15px' });
    this.title.setText(stencil('Razvedka hisoboti'));
    this.cols = STYLE.COLUMNS.map((c) => {
      const t = text(MIL_TEXT.LABEL, 1);
      t.setText(c.label);
      return { ...c, t };
    });
    this.nameHead = text(MIL_TEXT.LABEL);
    this.nameHead.setText('DAVLAT');
    this.rows = COUNTRY_IDS.filter((id) => ctx.world.countries[id]).map((id) => ({
      id,
      color: colorToNumber(COUNTRIES[id]?.config.colors.primary ?? '#e5e7eb'),
      name: text({ ...MIL_TEXT.BODY, fontFamily: MIL.FONT_HEAD, fontSize: '15px' }),
      cells: STYLE.COLUMNS.map(() => text({ fontFamily: MIL.FONT_MONO, fontSize: '14px', color: MIL.TEXT }, 1)),
    }));
    this.rect = { x: 0, y: 0, w: 0, h: 0 };
  }

  /** Har kadr. */
  update() {
    const world = this.ctx.world;
    const x0 = this.scene.scale.width - STYLE.MARGIN - STYLE.W;
    const y0 = STYLE.MARGIN;
    const h = STYLE.HEAD_H + STYLE.COLS_H + this.rows.length * STYLE.ROW_H + 10;
    const g = this.g;
    g.clear();
    plate(g, x0, y0, STYLE.W, h, { texture: true });
    headerStrip(g, x0 + 1, y0 + 1, STYLE.W - 2, STYLE.HEAD_H);
    this.title.setPosition(x0 + 16, y0 + 1 + STYLE.HEAD_H / 2);
    const colY = y0 + STYLE.HEAD_H + STYLE.COLS_H / 2 + 2;
    this.nameHead.setPosition(x0 + STYLE.PAD + 10, colY);
    for (const c of this.cols) c.t.setPosition(x0 + c.right, colY);

    const units = {};
    for (const e of world.entities.values()) if (e.kind === 'unit') units[e.owner] = (units[e.owner] ?? 0) + 1;
    let leader = null;
    for (const r of this.rows) {
      const c = world.countries[r.id];
      if (c.alive && (!leader || c.score > world.countries[leader].score)) leader = r.id;
    }
    this.rows.forEach((r, i) => {
      const c = world.countries[r.id];
      const ry = y0 + STYLE.HEAD_H + STYLE.COLS_H + 4 + i * STYLE.ROW_H;
      // Qator foni: juft-toq, chapda davlat rangi
      g.fillStyle(i % 2 ? 0x000000 : 0xffffff, i % 2 ? 0.18 : 0.03);
      g.fillRect(x0 + 4, ry, STYLE.W - 8, STYLE.ROW_H - 2);
      g.fillStyle(r.color, c.alive ? 1 : 0.35);
      g.fillRect(x0 + 4, ry, 5, STYLE.ROW_H - 2);
      if (r.id === leader) {
        g.fillStyle(MIL.AMBER, 1);
        g.fillTriangle(x0 + STYLE.W - 6, ry + 4, x0 + STYLE.W - 6, ry + STYLE.ROW_H - 6, x0 + STYLE.W - 12, ry + STYLE.ROW_H / 2 - 1);
      }
      const cy = ry + (STYLE.ROW_H - 2) / 2;
      const name = stencil(COUNTRIES[r.id]?.config.name ?? r.id);
      if (r.name.text !== name) r.name.setText(name);
      r.name.setPosition(x0 + STYLE.PAD + 10, cy).setColor(c.alive ? MIL.TEXT : STYLE.DEAD_COLOR);
      const vals = c.alive
        ? [c.unlimitedMoney ? '∞' : Math.floor(c.money), units[r.id] ?? 0, c.wells, c.score]
        : ['', 'YENGILDI', '', c.score];
      r.cells.forEach((t, k) => {
        const v = String(vals[k]);
        if (t.text !== v) t.setText(v);
        t.setPosition(x0 + STYLE.COLUMNS[k].right, cy);
        t.setColor(!c.alive ? STYLE.DEAD_COLOR : k === 0 ? MIL.TEXT_AMBER : MIL.TEXT);
      });
    });
    this.rect = { x: x0 - 1, y: y0 - 1, w: STYLE.W + 2, h: h + 2 };
  }

  containsPoint(x, y) {
    const r = this.rect;
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  }

  destroy() {
    this.g.destroy();
    this.title.destroy();
    this.nameHead.destroy();
    for (const c of this.cols) c.t.destroy();
    for (const r of this.rows) {
      r.name.destroy();
      for (const t of r.cells) t.destroy();
    }
  }
}
