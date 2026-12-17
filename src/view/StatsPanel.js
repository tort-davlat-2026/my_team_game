// StatsPanel.js — kuzatuvchi rejimi: har davlatning puli, qo'shini, quduqlari va ochkosi (yadro ko'rinishi).
import { COUNTRY_IDS } from '../sim/core/constants.js';
import { COUNTRIES } from '../countries/index.js';

const STYLE = Object.freeze({
  MARGIN: 8,
  ROW_H: 22,
  FONT: { fontFamily: 'monospace', fontSize: '14px', backgroundColor: '#000000aa', padding: { x: 6, y: 2 } },
  HEADER_COLOR: '#9ca3af',
  DEAD_COLOR: '#6b7280',
});

export class StatsPanel {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.header = scene.add.text(0, 0, 'Davlat         pul  qo\'shin quduq  ochko', { ...STYLE.FONT, color: STYLE.HEADER_COLOR }).setOrigin(1, 0);
    ctx.uiLayer.add(this.header);
    this.rows = COUNTRY_IDS.filter((id) => ctx.world.countries[id]).map((id) => {
      const t = scene.add.text(0, 0, '', { ...STYLE.FONT, color: COUNTRIES[id]?.config.colors.primary ?? '#e5e7eb' }).setOrigin(1, 0);
      ctx.uiLayer.add(t);
      return { id, t };
    });
  }

  /** Har kadr. */
  update() {
    const world = this.ctx.world;
    const right = this.scene.scale.width - STYLE.MARGIN;
    this.header.setPosition(right, STYLE.MARGIN);
    const units = {};
    for (const e of world.entities.values()) if (e.kind === 'unit') units[e.owner] = (units[e.owner] ?? 0) + 1;
    this.rows.forEach(({ id, t }, i) => {
      const c = world.countries[id];
      const name = (COUNTRIES[id]?.config.name ?? id).padEnd(11).slice(0, 11);
      const line = c.alive
        ? `${name} ${String(Math.floor(c.money)).padStart(6)} ${String(units[id] ?? 0).padStart(6)} ${String(c.wells).padStart(5)} ${String(c.score).padStart(6)}`
        : `${name}  o'yindan chiqdi        ${String(c.score).padStart(6)}`;
      if (t.text !== line) t.setText(line);
      if (!c.alive) t.setColor(STYLE.DEAD_COLOR);
      t.setPosition(right, STYLE.MARGIN + (i + 1) * STYLE.ROW_H);
    });
  }

  containsPoint(x, y) {
    return this.header.getBounds().contains(x, y) || this.rows.some(({ t }) => t.getBounds().contains(x, y));
  }

  destroy() {
    this.header.destroy();
    for (const { t } of this.rows) t.destroy();
  }
}
