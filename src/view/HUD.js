// HUD.js — yuqori chap panel (harbiy asboblar paneli): vaqt, pul, energiya, birliklar, quduqlar, general kuchi,
// tezlik tugmalari va ekran tepasidagi xabarlar lentasi (yadro ko'rinishi; qonun 04-interfeys; uslub — ui/military.js).
// Faqat o'qiydi va scene.setSpeed / togglePause ni chaqiradi.
import { TICKS_PER_SECOND, UNIT_CAP, VIEW } from '../sim/core/constants.js';
import { activeAbility } from '../sim/economy/Abilities.js';
import { abilityCooldownSeconds } from '../sim/balance/costFormula.js';
import { colorToNumber } from '../countries/index.js';
import { steelFrame, commandKey } from './ui/germanCommand.js';
import { MIL, MIL_TEXT, plate, headerStrip, buttonPlate, gauge, stencil } from './ui/military.js';
import { EVENTS } from '../sim/core/Events.js';
import { REJECT } from '../sim/core/Commands.js';
import { BUILDING_NAMES } from './BuildMenu.js';

/** Rad etish sabablari — o'yinchi tushunadigan tilda. */
const REASON_TEXT = Object.freeze({
  [REJECT.NOT_ENOUGH_MONEY]: "Pul yetmaydi",
  [REJECT.NOT_EXPLORED]: "Bu joy hali ko'rilmagan — avval razvedka qiling",
  [REJECT.NO_PATH]: "Quruvchi u yerga yetib bora olmaydi",
  [REJECT.NO_BUILDER]: "Quruvchi yo'q — shtabda quruvchi tayyorlang",
  [REJECT.NEAR_SUPPLY]: "Ta'minot markazi omborga juda yaqin (kamida 3 plitka)",
  [REJECT.NOT_SHORE]: "Port qirg'oqda quriladi: bir tomoni daryo yoki ko'lga tegib tursin",
  [REJECT.NOT_UNLOCKED]: "Avval kerakli binoni quring",
  [REJECT.LIMIT_REACHED]: "Bu turdagi binolar chegarasi",
  [REJECT.NOTHING_TO_REPAIR]: "Bino butun — ta'mir kerak emas",
  [REJECT.ALREADY_SELLING]: "Bino allaqachon sotilyapti",
  [REJECT.BLOCKED]: "Joy band yoki o'tib bo'lmaydi",
  [REJECT.UNIT_CAP]: `Birliklar soni chegarada (${UNIT_CAP})`,
  [REJECT.QUEUE_FULL]: "Navbat to'la",
  [REJECT.QUEUE_EMPTY]: "Navbat bo'sh",
  [REJECT.NOT_COMPLETED]: "Bino hali qurilmagan",
  [REJECT.NO_POWER]: 'Strategik qurolga energiya yetmaydi',
  [REJECT.ABILITY_COOLDOWN]: "Qobiliyat hali tayyor emas",
  [REJECT.NO_HQ]: "Shtab yo'q — general kuchi ishlamaydi. Quruvchi bilan shtabni qayta quring",
  [REJECT.OUT_OF_BOUNDS]: "Xaritadan tashqarida",
  [REJECT.BAD_TARGET]: "Nishonni ko'rmayapsiz",
  [REJECT.BAD_UNIT_TYPE]: "Bu bino bunday birlik chiqarmaydi",
  [REJECT.BAD_BUILDING]: "Bino topilmadi",
});
const ABILITY_NAMES = Object.freeze({
  airStrike: 'havo zarbasi', freeze: 'muzlatish', camouflage: 'kamuflyaj', mobilize: 'safarbarlik', fortify: 'mustahkam mudofaa',
});

/** Panel joylashuvi (ekran pikseli). */
const STYLE = Object.freeze({
  MARGIN: 10,
  W: 336,
  PAD: 12,
  HEAD_H: 22,
  ROW_H: 30,
  GAUGE_H: 7,
  BTN_W: 44,
  BTN_H: 24,
  BTN_GAP: 5,
  FEED_MAX: 5, // lentada eng ko'p xabar
  FEED_MS: 6000, // xabar shuncha ko'rinadi (haqiqiy vaqt)
  FEED_LINE_H: 30,
  FEED_PAD_X: 14,
  WARN: MIL.TEXT_RED,
  GOOD: MIL.TEXT_GREEN,
});
/** Lenta xabari rangi → chap chiziq rangi. */
const FEED_BAR = Object.freeze({ [MIL.TEXT_RED]: MIL.RED, [MIL.TEXT_GREEN]: MIL.GREEN });

export class HUD {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.g = scene.add.graphics();
    ctx.uiLayer.add(this.g);
    const text = (style) => {
      const t = scene.add.text(0, 0, '', style);
      ctx.uiLayer.add(t);
      return t;
    };
    const c = ctx.countryId ? ctx.sim.world.countries[ctx.countryId] : null;
    this.teamColor = c ? colorToNumber(c.config.colors.primary) : MIL.AMBER;
    this.title = text({ ...MIL_TEXT.HEAD, fontSize: '15px' }).setOrigin(0, 0.5);
    this.title.setText(stencil(c ? `${c.config.name} · shtab` : 'Kuzatuv posti'));
    this.clock = text({ fontFamily: MIL.FONT_MONO, fontSize: '14px', color: MIL.TEXT_AMBER }).setOrigin(1, 0.5);
    // Ko'rsatkich kataklari: yorliq + qiymat (+ ixtiyoriy asbob chizig'i)
    this.cells = {};
    const cell = (key) => {
      this.cells[key] = {
        label: text(MIL_TEXT.LABEL).setOrigin(0, 0),
        value: text({ fontFamily: MIL.FONT_MONO, fontSize: '16px', color: MIL.TEXT }).setOrigin(0, 0),
      };
    };
    for (const k of ['money', 'power', 'units', 'wells', 'score', 'ability']) cell(k);
    this.status = text({ ...MIL_TEXT.BODY, fontSize: '12px', color: MIL.TEXT_RED, wordWrap: { width: STYLE.W - 2 * STYLE.PAD } });
    this.weaponClocks = Object.keys(ctx.sim.world.countries).map(() =>
      text({ fontFamily: MIL.FONT_MONO, fontSize: '14px', backgroundColor: '#14202a', padding: { x: 7, y: 4 } })
        .setOrigin(1, 0).setVisible(false));
    this.abilityMax = 1;
    // Tezlik tugmalari: pauza + VIEW.SPEED_OPTIONS
    this.buttons = [{ label: 'II', action: () => scene.togglePause(), active: () => scene.paused }];
    for (const sp of VIEW.SPEED_OPTIONS) {
      this.buttons.push({ label: `x${sp}`, action: () => scene.setSpeed(sp), active: () => scene.speed === sp });
    }
    if (scene.match) this.buttons = [];
    for (const b of this.buttons) {
      b.text = scene.add.text(0, 0, b.label, { fontFamily: MIL.FONT_HEAD, fontSize: '14px', color: MIL.TEXT }).setOrigin(0.5);
      ctx.uiLayer.add(b.text);
    }
    this.speedLabel = text(MIL_TEXT.LABEL).setOrigin(0, 0.5);
    this.speedLabel.setText(scene.match ? 'ONLAYN · 1× · UMUMIY VAQT' : 'TEZLIK');
    this.feedG = scene.add.graphics();
    ctx.uiLayer.add(this.feedG);
    this.feed = []; // {text: Phaser.Text, born: ms, bar: rang}
    this.rect = { x: 0, y: 0, w: 0, h: 0 };
    this.onDown = (p) => this.pointerDown(p);
    scene.input.on('pointerdown', this.onDown);
    this.unsubscribe = this.subscribe();
  }

  /** O'yinchiga tegishli hodisalarni lentaga yozamiz. */
  subscribe() {
    const { sim, countryId } = this.ctx;
    const name = (id) => sim.world.countries[id]?.config?.name ?? id;
    const offs = [];
    const on = (ev, fn) => offs.push(sim.events.on(ev, fn));
    for (const [event, label] of [[EVENTS.SUPERWEAPON_BUILT, 'qurildi'], [EVENTS.SUPERWEAPON_READY, 'tayyor'], [EVENTS.SUPERWEAPON_FIRED, 'otildi']]) {
      on(event, e => this.push(name(e.owner) + ' · ' + e.weapon + ' ' + label, e.owner === countryId ? STYLE.GOOD : STYLE.WARN));
    }
    on(EVENTS.COMMAND_REJECTED, (e) => {
      if (countryId && e.countryId === countryId) this.push(REASON_TEXT[e.reason] ?? e.reason, STYLE.WARN);
    });
    on(EVENTS.BUILDING_COMPLETED, (e) => {
      if (e.owner === countryId && e.type !== 'wall' && sim.tick > 0) this.push(`${BUILDING_NAMES[e.type]} qurildi`, STYLE.GOOD);
    });
    on(EVENTS.BUILDING_DESTROYED, (e) => {
      if (e.type === 'wall') return;
      if (e.owner === countryId) this.push(`${BUILDING_NAMES[e.type]} yo'q qilindi!`, STYLE.WARN);
      else if (countryId && e.killerOwner === countryId) this.push(`Dushman binosi buzildi: ${BUILDING_NAMES[e.type]}`, STYLE.GOOD);
    });
    on(EVENTS.WELL_CAPTURED, (e) => {
      if (!countryId) return; // kuzatuvchiga quduq xabari kerak emas (jadvalda ko'rinadi)
      if (e.owner === countryId) this.push('Quduq egallandi', STYLE.GOOD);
      else if (e.prevOwner === countryId) this.push("Quduq qo'ldan ketdi!", STYLE.WARN);
    });
    on(EVENTS.ABILITY_USED, (e) => {
      if (e.owner !== countryId) this.push(`${name(e.owner)}: ${e.name ?? ABILITY_NAMES[e.ability] ?? e.ability}!`);
    });
    on(EVENTS.BUILDING_SOLD, (e) => {
      if (e.owner === countryId) this.push(`${BUILDING_NAMES[e.type]} sotildi: +${Math.floor(e.refund)}`, STYLE.GOOD);
    });
    on(EVENTS.POWER_CHANGED, (e) => {
      if (e.countryId === countryId && e.used > e.produced) this.push('Energiya yetmayapti! Stansiya quring', STYLE.WARN);
    });
    on(EVENTS.COUNTRY_ELIMINATED, (e) => this.push(`${name(e.countryId)} o'yindan chiqdi`));
    return () => offs.forEach((off) => typeof off === 'function' && off());
  }

  push(message, color = MIL.TEXT) {
    const t = this.scene.add.text(0, 0, message, { ...MIL_TEXT.BODY, fontSize: '14px', color }).setOrigin(0.5, 0.5);
    this.ctx.uiLayer.add(t);
    this.feed.push({ text: t, born: this.scene.time.now, bar: FEED_BAR[color] ?? MIL.AMBER });
    while (this.feed.length > STYLE.FEED_MAX) this.feed.shift().text.destroy();
  }

  /** Bitta ko'rsatkich katagini joylaydi; gaugeRatio berilsa — ostida segmentli asbob. */
  placeCell(key, x, y, w, label, value, color = MIL.TEXT, gaugeRatio = null, gaugeColor = MIL.GREEN) {
    const c = this.cells[key];
    c.label.setVisible(true).setPosition(x, y);
    if (c.label.text !== label) c.label.setText(label);
    c.value.setVisible(true).setPosition(x, y + 12);
    if (c.value.text !== value) c.value.setText(value);
    c.value.setColor(color);
    if (gaugeRatio !== null) gauge(this.g, x, y + 33, w - 10, STYLE.GAUGE_H - 2, gaugeRatio, gaugeColor);
  }

  hideCells() {
    for (const c of Object.values(this.cells)) {
      c.label.setVisible(false);
      c.value.setVisible(false);
    }
  }

  /** Har kadr. */
  update() {
    const { sim, countryId } = this.ctx;
    const g = this.g;
    g.clear();
    this.weaponClocks.forEach((clock, i) => {
      const slot = sim.world.superweapons[i];
      clock.setVisible(Boolean(slot));
      if (!slot) return;
      const cfg = sim.world.countries[slot.ownerId].config;
      const left = Math.max(0, Math.ceil((slot.readyTick - sim.tick) / TICKS_PER_SECOND));
      const time = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      const active = slot.ready && !slot.paused;
      const hint = slot.ownerId === countryId && active ? ' · R' : '';
      const label = slot.paused ? '⚡ II ' + time : active ? 'TAYYOR' : time;
      clock.setPosition(this.scene.scale.width - 12, 12 + i * 26).setColor(cfg.colors.primary)
        .setAlpha(active && Math.floor(this.scene.time.now / 500) % 2 ? 0.6 : 1)
        .setText(cfg.name + ' · ' + slot.weapon.toUpperCase() + ' ' + label + hint);
      const style = active ? 'bold' : 'normal';
      if (clock.style.fontStyle !== style) clock.setFontStyle(style);
    });
    const secs = Math.floor(sim.tick / TICKS_PER_SECOND);
    const time = `T+${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
    const x0 = STYLE.MARGIN;
    const y0 = STYLE.MARGIN;
    const W = STYLE.W;
    const P = STYLE.PAD;
    const c = countryId ? sim.world.countries[countryId] : null;
    const playing = c && c.alive;

    // Panel balandligi: sarlavha + (o'yinchi: 2 qator ko'rsatkich + general kuchi) + tezlik
    let h = STYLE.HEAD_H + 8;
    if (playing) h += 2 * (STYLE.ROW_H + 14) + 4;
    else if (c) h += 34;
    h += STYLE.BTN_H + 14;
    if (countryId === 'germany') {
      steelFrame(g, x0, y0, W, h, STYLE.HEAD_H);
      this.title.setColor('#fff1de');
    } else {
      plate(g, x0, y0, W, h, { texture: true, accent: null });
      headerStrip(g, x0 + 1, y0 + 1, W - 2, STYLE.HEAD_H);
    }
    g.fillStyle(this.teamColor, 1);
    g.fillRect(x0 + 1, y0 + STYLE.HEAD_H, W - 2, 2);
    this.title.setPosition(x0 + 16, y0 + 1 + STYLE.HEAD_H / 2);
    this.clock.setPosition(x0 + W - 10, y0 + 1 + STYLE.HEAD_H / 2);
    const clock = `${time}${this.scene.paused ? '  ■ PAUZA' : ''}`;
    if (this.clock.text !== clock) this.clock.setText(clock);

    let y = y0 + STYLE.HEAD_H + 10;
    this.hideCells();
    this.status.setVisible(false);
    if (playing) {
      let units = 0;
      for (const e of sim.world.entities.values()) if (e.kind === 'unit' && e.owner === countryId) units += 1;
      const p = c.power ?? { produced: 0, used: 0 };
      const low = p.used > p.produced;
      const colW = (W - 2 * P) / 3;
      this.placeCell('money', x0 + P, y, colW, "PUL", c.unlimitedMoney ? '∞' : `${Math.floor(c.money)}`, MIL.TEXT_AMBER);
      this.placeCell('power', x0 + P + colW, y, colW, `ENERGIYA${low ? ' ▲ KAM' : ''}`, `${p.produced}/${p.used}`,
        low ? MIL.TEXT_RED : MIL.TEXT, p.produced > 0 ? Math.min(1, p.used / p.produced) : p.used > 0 ? 1 : 0, low ? MIL.RED : MIL.GREEN);
      this.placeCell('units', x0 + P + 2 * colW, y, colW, 'BIRLIK', `${units}/${UNIT_CAP}`, MIL.TEXT, units / UNIT_CAP,
        units >= UNIT_CAP ? MIL.RED : MIL.KHAKI);
      y += STYLE.ROW_H + 14;
      const hq = sim.world.buildingsOf(countryId).some((b) => b.type === 'hq' && b.completed && b.hp > 0);
      const ab = activeAbility(sim.world, countryId);
      if (ab) this.abilityMax = Math.max(1, Math.round(abilityCooldownSeconds(ab) * TICKS_PER_SECOND));
      const ready = c.abilityCooldown <= 0;
      let cd = ready ? 'TAYYOR' : `${Math.ceil(c.abilityCooldown / TICKS_PER_SECOND)} s`;
      if (!hq) cd = "SHTAB YO'Q";
      const abName = stencil(`Q · ${ab?.name ?? ABILITY_NAMES[ab?.type] ?? 'qobiliyat'}`);
      this.placeCell('ability', x0 + P, y, colW * 2, abName, cd, ready && hq ? MIL.TEXT_GREEN : MIL.TEXT_DIM,
        hq ? 1 - Math.max(0, c.abilityCooldown) / this.abilityMax : 0, ready && hq ? MIL.GREEN : MIL.AMBER);
      this.placeCell('wells', x0 + P + 2 * colW, y, colW / 2, 'QUDUQ', `${c.wells}`);
      this.placeCell('score', x0 + P + 2.5 * colW, y, colW / 2, 'OCHKO', `${c.score}`);
      y += STYLE.ROW_H + 14;
    } else if (c) {
      this.status.setVisible(true).setPosition(x0 + P, y);
      const msg = "Davlatingiz yengildi — endi kuzatuvchisiz (butun xarita ochiq)";
      if (this.status.text !== msg) this.status.setText(msg);
      y += 34;
    }

    // Tezlik tugmalari
    this.speedLabel.setPosition(x0 + P, y + STYLE.BTN_H / 2);
    const bx0 = x0 + P + 52;
    const pauseLabel = this.scene.paused ? '▶' : 'II';
    if (this.buttons.length && this.buttons[0].text.text !== pauseLabel) this.buttons[0].text.setText(pauseLabel);
    this.buttons.forEach((b, i) => {
      b.x = bx0 + i * (STYLE.BTN_W + STYLE.BTN_GAP);
      b.y = y;
      if (countryId === 'germany') commandKey(g, { x: b.x, y: b.y, w: STYLE.BTN_W, h: STYLE.BTN_H }, b.active() ? 'active' : 'normal');
      else buttonPlate(g, b.x, b.y, STYLE.BTN_W, STYLE.BTN_H, b.active() ? 'active' : 'normal');
      b.text.setPosition(b.x + STYLE.BTN_W / 2, b.y + STYLE.BTN_H / 2);
      b.text.setColor(b.active() ? '#fff3cf' : MIL.TEXT);
    });
    this.rect = { x: x0 - 1, y: y0 - 1, w: W + 2, h: h + 2 };

    const docked = countryId === 'germany' && playing;
    for (const t of [this.g, this.title, this.clock, this.speedLabel, ...this.buttons.map(b => b.text)]) t.setVisible(!docked);
    if (docked) {
      this.hideCells();
      this.rect = { x: 0, y: 0, w: 0, h: 0 };
    }
    // Lenta: ekran tepasida, o'rtada — har xabar o'z plitasida, chapda holat rangi chizig'i
    const now = this.scene.time.now;
    this.feed = this.feed.filter((f) => {
      if (now - f.born < STYLE.FEED_MS) return true;
      f.text.destroy();
      return false;
    });
    const fg = this.feedG;
    fg.clear();
    const cx = this.scene.scale.width / 2;
    this.feed.forEach((f, i) => {
      const fy = STYLE.MARGIN + i * STYLE.FEED_LINE_H;
      const fw = f.text.width + 2 * STYLE.FEED_PAD_X + 6;
      const fh = STYLE.FEED_LINE_H - 6;
      const age = (now - f.born) / STYLE.FEED_MS;
      const alpha = age > 0.8 ? (1 - age) / 0.2 : 1; // oxirida so'nadi
      fg.fillStyle(MIL.EDGE_DARK, 0.9 * alpha);
      fg.fillRect(cx - fw / 2 - 1, fy - 1, fw + 2, fh + 2);
      fg.fillStyle(MIL.STEEL, 0.9 * alpha);
      fg.fillRect(cx - fw / 2, fy, fw, fh);
      fg.fillStyle(f.bar, alpha);
      fg.fillRect(cx - fw / 2, fy, 4, fh);
      f.text.setPosition(cx + 3, fy + fh / 2).setAlpha(alpha);
    });
  }

  pointerDown(p) {
    if (this.ctx.countryId === 'germany' && this.ctx.world.countries.germany.alive) return;
    const b = this.buttons.find((x) => p.x >= x.x && p.x < x.x + STYLE.BTN_W && p.y >= x.y && p.y < x.y + STYLE.BTN_H);
    if (b) b.action();
  }

  /** Ekran nuqtasi panel ustidami. */
  containsPoint(x, y) {
    const r = this.rect;
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  }

  destroy() {
    this.scene.input.off('pointerdown', this.onDown);
    this.unsubscribe();
    for (const b of this.buttons) b.text.destroy();
    for (const f of this.feed) f.text.destroy();
    for (const c of Object.values(this.cells)) {
      c.label.destroy();
      c.value.destroy();
    }
    this.g.destroy();
    this.feedG.destroy();
    this.title.destroy();
    this.clock.destroy();
    for (const clock of this.weaponClocks) clock.destroy();
    this.status.destroy();
    this.speedLabel.destroy();
  }
}
