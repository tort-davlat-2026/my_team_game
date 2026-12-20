// GeneralPanel.js — general unvoni va kuchlar menyusi (yadro ko'rinishi, qonun 03, 4–6-band; 04, 3-band).
// Z — panelni ochish/yopish. Qatorda "SOTIB OL" — 1 ochkoga keyingi daraja (BUY_POWER); faol kuch nomini bosish —
// nishonlash rejimi (kursor nishon), xaritani bosish — USE_POWER {power, x, y}; o'ng tugma yoki ESC — bekor.
// Unvon oshganda panel o'zi ochiladi. Uslub — ui/military.js (Fozil keyin HUD bilan birlashtirishi mumkin, U-1).
import { COMMANDS } from '../../sim/core/Commands.js';
import { EVENTS } from '../../sim/core/Events.js';
import { RANK, GENERAL_POWERS, TICKS_PER_SECOND } from '../../sim/core/constants.js';
import { ABILITY_NAMES } from '../HUD.js';
import { powerLevelOf } from '../../sim/economy/GeneralPowers.js';
import { MIL, MIL_TEXT, plate, headerStrip, buttonPlate, gauge, stencil } from './military.js';

/** Kuchlarning o'zimizning nomlari (qonun 03, 6-band jadvali). `ability` — davlat kuchi nomi config'dan. */
export const POWER_NAMES = Object.freeze({
  special: 'Maxsus birlik',
  ability: 'Davlat kuchi',
  drill: 'Tayyorgarlik',
  paradrop: 'Desant',
  strike: 'Havo zarbasi',
  repair: "Shoshilinch ta'mir",
  scout: 'Razvedka',
  heavyStrike: "Og'ir zarba",
});
const ORDER = Object.keys(GENERAL_POWERS);

const STYLE = Object.freeze({
  MARGIN: 8,
  TOP: 53 + 8 + 8, // HUD paneli ostida
  W: 312,
  HEAD_H: 22,
  RANK_H: 30,
  ROW_H: 26,
  HINT_H: 18,
  PAD: 10,
  BUY_W: 86,
  BUY_H: 20,
  LEVEL_X: 150, // daraja nuqtalari qator chetidan
  MARKER: 0xf59e0b,
  FLASH_MS: 2500, // yangi unvon xabari
});

export class GeneralPanel {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx (countryId bo'lishi shart) */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.open = false;
    this.armed = null; // nishonlanayotgan kuch
    this.flashUntil = 0;
    this.rect = { x: 0, y: 0, w: 0, h: 0 };
    this.g = scene.add.graphics();
    ctx.uiLayer.add(this.g);
    const text = (style, ox = 0) => {
      const t = scene.add.text(0, 0, '', style).setOrigin(ox, 0.5).setVisible(false);
      ctx.uiLayer.add(t);
      return t;
    };
    this.title = text({ ...MIL_TEXT.HEAD, fontSize: '15px' });
    this.rankText = text({ ...MIL_TEXT.BODY, fontFamily: MIL.FONT_HEAD, fontSize: '15px' });
    this.pointsText = text({ fontFamily: MIL.FONT_MONO, fontSize: '14px', color: MIL.TEXT_AMBER }, 1);
    this.rows = ORDER.map(() => ({ name: text(MIL_TEXT.BODY), status: text({ ...MIL_TEXT.LABEL, fontSize: '11px' }, 1) }));
    this.hint = text({ ...MIL_TEXT.LABEL, fontSize: '11px' });

    const kb = scene.input.keyboard;
    this.keyHandlers = [
      ['keydown-Z', () => this.toggle()],
      ['keydown-ESC', () => this.disarm()],
    ];
    for (const [name, fn] of this.keyHandlers) kb.on(name, fn);
    this.onPointerDown = (p) => this.pointerDown(p);
    scene.input.on('pointerdown', this.onPointerDown);
    this.onPromoted = (e) => {
      if (e.countryId !== ctx.countryId) return;
      this.open = true;
      this.flashUntil = scene.time.now + STYLE.FLASH_MS;
    };
    ctx.sim.events.on(EVENTS.COUNTRY_PROMOTED, this.onPromoted);
  }

  get country() {
    return this.ctx.world.countries[this.ctx.countryId];
  }

  toggle() {
    this.open = !this.open;
    if (!this.open) this.disarm();
  }

  arm(power) {
    this.armed = power;
    this.scene.input.setDefaultCursor('crosshair');
  }

  disarm() {
    if (!this.armed) return;
    this.armed = null;
    this.scene.input.setDefaultCursor('default');
  }

  /** Nishonlash rejimida butun ekran "interfeys" — Selection va kamera bosishni o'tkazib yuboradi. */
  containsPoint(x, y) {
    if (this.armed) return true;
    if (!this.open) return false;
    const r = this.rect;
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  }

  levelOf(power) {
    return powerLevelOf(this.ctx.countryId, this.country?.powers, power);
  }

  /** Kuchning holati: {text, color, canBuy, canUse}. */
  statusOf(power) {
    const c = this.country;
    const spec = GENERAL_POWERS[power];
    const level = this.levelOf(power);
    if (level === 0) {
      if (c.rank < spec.rank) return { text: `${spec.rank}-UNVON`, color: MIL.TEXT_DIM, canBuy: false };
      return { text: c.powerPoints > 0 ? 'SOTIB OL' : 'OCHKO YO\'Q', color: MIL.TEXT_DIM, canBuy: c.powerPoints > 0 };
    }
    const canBuy = level < spec.levels && c.powerPoints > 0;
    if (spec.passive) return { text: 'FAOL', color: MIL.TEXT_GREEN, canBuy };
    const left = power === 'ability' ? c.abilityCooldown : (c.powerCooldowns[power] ?? 0);
    if (left > 0) return { text: `${Math.ceil(left / TICKS_PER_SECOND)} s`, color: MIL.TEXT_AMBER, canBuy, canUse: false };
    return { text: this.armed === power ? 'NISHON...' : 'TAYYOR', color: MIL.TEXT_GREEN, canBuy, canUse: true };
  }

  pointerDown(p) {
    if (this.armed) {
      const power = this.armed;
      this.disarm();
      if (p.rightButtonDown() || this.rowAt(p.x, p.y) !== -1) return;
      const w = this.toWorld(p.x, p.y);
      const r = this.ctx.sim.issueCommand(this.ctx.countryId, { type: COMMANDS.USE_POWER, power, x: w.x, y: w.y });
      if (r?.ok !== false) this.scene.selection?.addMarker(w.x, w.y, STYLE.MARKER);
      return;
    }
    if (!this.open || !this.containsPoint(p.x, p.y)) return;
    const i = this.rowAt(p.x, p.y);
    if (i === -1) return;
    const power = ORDER[i];
    const st = this.statusOf(power);
    const buyX = this.rect.x + this.rect.w - STYLE.PAD - STYLE.BUY_W;
    if (st.canBuy && p.x >= buyX) {
      this.ctx.sim.issueCommand(this.ctx.countryId, { type: COMMANDS.BUY_POWER, power });
    } else if (st.canUse && this.levelOf(power) > 0) {
      this.arm(power);
    }
  }

  /** Bosilgan nuqta qaysi kuch qatorida (-1 — hech qaysi). */
  rowAt(x, y) {
    if (!this.open || x < this.rect.x || x >= this.rect.x + this.rect.w) return -1;
    const top = this.rect.y + STYLE.HEAD_H + STYLE.RANK_H;
    const i = Math.floor((y - top) / STYLE.ROW_H);
    return i >= 0 && i < ORDER.length ? i : -1;
  }

  toWorld(sx, sy) {
    const cam = this.ctx.camera;
    if (cam?.toWorld) return cam.toWorld(sx, sy);
    return this.scene.cameras.main.getWorldPoint(sx, sy);
  }

  /** Har kadr. */
  update() {
    const g = this.g;
    g.clear();
    const c = this.country;
    const visible = this.open && Boolean(c);
    this.title.setVisible(visible);
    this.rankText.setVisible(visible);
    this.pointsText.setVisible(visible);
    this.hint.setVisible(visible);
    for (const r of this.rows) {
      r.name.setVisible(visible);
      r.status.setVisible(visible);
    }
    if (!visible) {
      this.rect = { x: 0, y: 0, w: 0, h: 0 };
      return;
    }
    const w = STYLE.W;
    const h = STYLE.HEAD_H + STYLE.RANK_H + ORDER.length * STYLE.ROW_H + STYLE.HINT_H + 6;
    const x0 = this.scene.scale.width - STYLE.MARGIN - w;
    const y0 = STYLE.TOP;
    this.rect = { x: x0 - 1, y: y0 - 1, w: w + 2, h: h + 2 };
    plate(g, x0, y0, w, h, { texture: true });
    headerStrip(g, x0 + 1, y0 + 1, w - 2, STYLE.HEAD_H);
    const flash = this.scene.time.now < this.flashUntil;
    this.title.setText(stencil(flash ? 'Yangi unvon!' : 'General kuchlari · Z'));
    this.title.setColor(flash ? MIL.TEXT_GREEN : MIL.TEXT_AMBER);
    this.title.setPosition(x0 + 16, y0 + 1 + STYLE.HEAD_H / 2);

    // Unvon qatori: "3-UNVON", tajriba chizig'i, ochko
    const ry = y0 + STYLE.HEAD_H + STYLE.RANK_H / 2;
    const next = RANK.XP[c.rank] ?? null;
    const prev = RANK.XP[c.rank - 1];
    this.rankText.setText(stencil(`${c.rank}-unvon`));
    this.rankText.setPosition(x0 + STYLE.PAD, ry - 4);
    this.pointsText.setText(`OCHKO ${c.powerPoints}`);
    this.pointsText.setPosition(x0 + w - STYLE.PAD, ry - 4);
    const ratio = next === null ? 1 : Math.min(1, (c.rankXp - prev) / (next - prev));
    gauge(g, x0 + STYLE.PAD, ry + 8, w - STYLE.PAD * 2, 3, ratio, MIL.AMBER, 10);

    // Kuch qatorlari
    const buyX = x0 + w - STYLE.PAD - STYLE.BUY_W;
    const ability = c.config?.ability;
    const abilityName = ability?.name ?? ABILITY_NAMES[ability?.type];
    ORDER.forEach((power, i) => {
      const spec = GENERAL_POWERS[power];
      const row = this.rows[i];
      const cy = y0 + STYLE.HEAD_H + STYLE.RANK_H + i * STYLE.ROW_H + STYLE.ROW_H / 2;
      const level = this.levelOf(power);
      const st = this.statusOf(power);
      const name = power === 'ability' && abilityName ? abilityName : POWER_NAMES[power];
      row.name.setText(name);
      row.name.setColor(level > 0 ? MIL.TEXT : MIL.TEXT_DIM);
      row.name.setPosition(x0 + STYLE.PAD, cy);
      // Daraja nuqtalari
      for (let k = 0; k < spec.levels; k++) {
        g.fillStyle(k < level ? MIL.AMBER : MIL.EDGE_DARK, 1);
        g.fillCircle(x0 + STYLE.LEVEL_X + k * 10, cy, 3);
      }
      if (st.canBuy) {
        buttonPlate(g, buyX, cy - STYLE.BUY_H / 2, STYLE.BUY_W, STYLE.BUY_H, this.armed === power ? 'active' : 'normal');
        row.status.setText(stencil(level > 0 ? `Oshir (${level + 1})` : 'Sotib ol'));
        row.status.setColor(MIL.TEXT);
      } else {
        row.status.setText(st.text);
        row.status.setColor(st.color);
      }
      row.status.setPosition(x0 + w - STYLE.PAD - (st.canBuy ? STYLE.BUY_W / 2 : 0), cy);
      if (st.canBuy) row.status.setOrigin(0.5, 0.5);
      else row.status.setOrigin(1, 0.5);
    });
    this.hint.setText(this.armed ? "Xaritani bosing · o'ng tugma / ESC — bekor" : 'Kuch nomi — nishonlash · 1 ochko = 1 daraja');
    this.hint.setPosition(x0 + STYLE.PAD, y0 + h - STYLE.HINT_H / 2 - 3);
  }

  destroy() {
    for (const [name, fn] of this.keyHandlers) this.scene.input.keyboard?.off(name, fn);
    this.scene.input.off('pointerdown', this.onPointerDown);
    this.ctx.sim.events.off?.(EVENTS.COUNTRY_PROMOTED, this.onPromoted);
    this.disarm();
    this.g.destroy();
    this.title.destroy();
    this.rankText.destroy();
    this.pointsText.destroy();
    this.hint.destroy();
    for (const r of this.rows) {
      r.name.destroy();
      r.status.destroy();
    }
  }
}
