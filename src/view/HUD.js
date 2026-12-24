// HUD.js — ekran tepasidagi harbiy holat paneli (status bar): davlat belgisi, birliklar, pul, energiya, quduqlar,
// ochko, general kuchi (Q), vaqt va FPS, tezlik tugmalari; ostida xabarlar lentasi (yadro ko'rinishi; qonun 04-interfeys;
// uslub — ui/military.js, skill oyin-dizayni 17-bo'lim). Faqat o'qiydi va scene.setSpeed / togglePause ni chaqiradi.
import { TICKS_PER_SECOND, UNIT_CAP, VIEW, unitCapOf } from '../sim/core/constants.js';
import { activeAbility } from '../sim/economy/Abilities.js';
import { powerLevelOf } from '../sim/economy/GeneralPowers.js';
import { abilityCooldownSeconds } from '../sim/balance/costFormula.js';
import { colorToNumber } from '../countries/index.js';
import { MIL, MIL_TEXT, plate, buttonPlate, gauge, hazard, stencil } from './ui/military.js';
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
  [REJECT.ALREADY_RESEARCHED]: "Bu yaxshilash allaqachon olingan",
  [REJECT.NOTHING_TO_REPAIR]: "Bino butun — ta'mir kerak emas",
  [REJECT.ALREADY_SELLING]: "Bino allaqachon sotilyapti",
  [REJECT.BLOCKED]: "Joy band yoki o'tib bo'lmaydi",
  [REJECT.UNIT_CAP]: `Birliklar soni chegarada (${UNIT_CAP})`, // Germaniyaga bu xabar chiqmaydi (cheksiz)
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
export const ABILITY_NAMES = Object.freeze({
  airStrike: 'havo zarbasi', freeze: 'muzlatish', camouflage: 'kamuflyaj', mobilize: 'safarbarlik', fortify: 'mustahkam mudofaa',
});

/** Panel joylashuvi (ekran pikseli). */
const STYLE = Object.freeze({
  MARGIN: 8,
  H: 53, // panel balandligi (katakda: yorliq, qiymat, ostida asbob chizig'i)
  PAD: 6, // panel ichki cheti
  GAP: 5, // kataklar orasi
  BADGE_W: 184, // chapdagi davlat belgisi
  BADGE_MIN_W: 130, // tor ekranda
  CELL_W: 112, // oddiy ko'rsatkich katagi
  CELL_MIN_W: 72, // tor ekranda kichrayishi mumkin bo'lgan eng kichik eni
  ABILITY_W: 176, // general kuchi katagi (nomi uzun)
  CLOCK_W: 112,
  STATUS_W: 380, // yengilgan davlat xabari
  ICON_X: 15, // belgi markazi katak chetidan
  TEXT_X: 30, // yozuv katak chetidan
  GAUGE_H: 3,
  GAUGE_BOTTOM: 2, // chiziq katak tagidan shuncha yuqorida
  BTN_W: 40,
  BTN_H: 30,
  BTN_GAP: 4,
  ICON: 0xc9c2a3, // belgi rangi (qum-oq, MIL.TEXT ga yaqin)
  FEED_MAX: 5, // lentada eng ko'p xabar
  FEED_MS: 6000, // xabar shuncha ko'rinadi (haqiqiy vaqt)
  FEED_LINE_H: 30,
  FEED_PAD_X: 14,
  FEED_TOP_GAP: 10, // lenta paneldan shuncha pastda
  WEAPON_CLOCK_H: 26, // strategik qurol taymeri qatori (panel ostida, o'ngda)
  WARN: MIL.TEXT_RED,
  GOOD: MIL.TEXT_GREEN,
});
/** Ko'rsatkich katagining balandligi (panel ichida, tagida 3 px davlat rangi chizig'i). */
export const CELL_H = STYLE.H - 2 * STYLE.PAD - 3;
/**
 * Panel qismlarining eni: hammasi sig'masa avval davlat belgisi, keyin flex kataklar kichrayadi —
 * o'ng chetdagi tezlik tugmalari ekrandan chiqib ketmasin.
 * @param {number} avail — panel uchun bor joy @param {{w:number,flex:boolean}[]} cells @param {number} buttons — tugmalar soni
 * @returns {{badge:number, widths:number[], total:number}}
 */
export function fitPanel(avail, cells, buttons) {
  const btnsW = buttons > 0 ? buttons * STYLE.BTN_W + (buttons - 1) * STYLE.BTN_GAP : 0;
  const rest = 2 * STYLE.PAD + btnsW + (cells.length + 1) * STYLE.GAP;
  const sum = (list) => list.reduce((s, c) => s + c.w, 0);
  const flexW = sum(cells.filter((c) => c.flex));
  const staticW = sum(cells) - flexW;
  const badge = Math.max(STYLE.BADGE_MIN_W, Math.min(STYLE.BADGE_W, avail - rest - sum(cells)));
  const k = flexW > 0 ? Math.min(1, Math.max(0, (avail - rest - badge - staticW) / flexW)) : 1;
  const widths = cells.map((c) => (c.flex ? Math.max(STYLE.CELL_MIN_W, Math.floor(c.w * k)) : c.w));
  return { badge, widths, total: rest + badge + widths.reduce((s, w) => s + w, 0) };
}
/** Yozuvni berilgan enga sig'diradi: kesmaydi, kichraytiradi. */
function fitText(t, maxW) {
  t.setScale(Math.min(1, maxW / Math.max(1, t.width)));
}
/** Lenta xabari rangi → chap chiziq rangi. */
const FEED_BAR = Object.freeze({ [MIL.TEXT_RED]: MIL.RED, [MIL.TEXT_GREEN]: MIL.GREEN });

/**
 * Kichik belgilar — faqat Graphics shakllari (fayl yo'q). Haqiqiy harbiy belgi, yulduz yoki gerb ishlatilmaydi
 * (skill 12-bo'lim). (x, y) — belgi markazi.
 */
const ICONS = Object.freeze({
  // Askar: bosh + gavda
  units(g, x, y, c) {
    g.fillStyle(c, 1);
    g.fillCircle(x, y - 5, 3.5);
    g.fillRect(x - 5, y - 1, 10, 8);
  },
  // Tanga
  money(g, x, y) {
    g.fillStyle(MIL.AMBER, 1);
    g.fillCircle(x, y, 7);
    g.fillStyle(MIL.AMBER_DARK, 1);
    g.fillCircle(x, y, 4);
  },
  // Chaqmoq
  power(g, x, y, c) {
    g.fillStyle(c, 1);
    g.fillTriangle(x + 3, y - 8, x - 5, y + 1, x + 1, y + 1);
    g.fillTriangle(x - 1, y - 1, x + 5, y - 1, x - 3, y + 8);
  },
  // Neft tomchisi (quduq)
  wells(g, x, y, c) {
    g.fillStyle(c, 1);
    g.fillCircle(x, y + 2, 5);
    g.fillTriangle(x - 5, y + 1, x + 5, y + 1, x, y - 8);
  },
  // Unvon chiziqlari (ochko)
  score(g, x, y, c) {
    g.lineStyle(2.5, c, 1);
    for (const dy of [-4, 2]) {
      g.beginPath();
      g.moveTo(x - 6, y + dy + 4);
      g.lineTo(x, y + dy - 2);
      g.lineTo(x + 6, y + dy + 4);
      g.strokePath();
    }
  },
  // Nishon (general kuchi)
  ability(g, x, y, c) {
    g.lineStyle(2, c, 1);
    g.strokeCircle(x, y, 6);
    g.lineBetween(x - 9, y, x - 3, y);
    g.lineBetween(x + 3, y, x + 9, y);
    g.lineBetween(x, y - 9, x, y - 3);
    g.lineBetween(x, y + 3, x, y + 9);
  },
  // Soat
  clock(g, x, y, c) {
    g.lineStyle(2, c, 1);
    g.strokeCircle(x, y, 7);
    g.lineBetween(x, y, x, y - 5);
    g.lineBetween(x, y, x + 4, y);
  },
  // Ogohlantirish (yengilgan davlat)
  status(g, x, y) {
    g.fillStyle(MIL.RED, 1);
    g.fillTriangle(x, y - 8, x - 8, y + 6, x + 8, y + 6);
    g.fillStyle(MIL.STEEL_DARK, 1);
    g.fillRect(x - 1, y - 3, 2, 5);
    g.fillRect(x - 1, y + 3, 2, 2);
  },
});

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
    // Davlat belgisi: nomi va kichik izoh
    this.title = text({ ...MIL_TEXT.HEAD, fontSize: '17px', color: MIL.TEXT }).setOrigin(0, 0.5);
    this.title.setText(stencil(c ? c.config.name : 'Kuzatuv posti'));
    this.subtitle = text({ ...MIL_TEXT.LABEL, fontSize: '11px' }).setOrigin(0, 0.5);
    this.subtitle.setText(stencil(c ? 'Bosh shtab' : 'Butun xarita ochiq'));
    // Ko'rsatkich kataklari: yorliq + qiymat (+ ixtiyoriy ingichka asbob chizig'i)
    this.cells = {};
    for (const k of ['units', 'money', 'power', 'wells', 'score', 'ability', 'clock', 'status']) {
      this.cells[k] = {
        label: text({ ...MIL_TEXT.LABEL, fontSize: '10px' }).setOrigin(0, 0),
        value: text({ fontFamily: MIL.FONT_MONO, fontSize: '16px', color: MIL.TEXT }).setOrigin(0, 0),
      };
    }
    // Strategik qurol taymerlari (qonun Q4): har slotga bitta yozuv
    this.weaponClocks = Object.keys(ctx.sim.world.countries).map(() =>
      text({ fontFamily: MIL.FONT_MONO, fontSize: '14px', backgroundColor: '#14202a', padding: { x: 7, y: 4 } })
        .setOrigin(1, 0).setVisible(false));
    this.abilityMax = 1;
    // Tezlik tugmalari: pauza + VIEW.SPEED_OPTIONS (onlayn o'yinda vaqt umumiy — tugma yo'q)
    this.buttons = [{ label: 'II', action: () => scene.togglePause(), active: () => scene.paused }];
    for (const sp of VIEW.SPEED_OPTIONS) {
      this.buttons.push({ label: `x${sp}`, action: () => scene.setSpeed(sp), active: () => scene.speed === sp });
    }
    if (scene.match) this.buttons = [];
    for (const b of this.buttons) {
      b.text = scene.add.text(0, 0, b.label, { fontFamily: MIL.FONT_HEAD, fontSize: '15px', color: MIL.TEXT }).setOrigin(0.5);
      ctx.uiLayer.add(b.text);
    }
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
      on(event, (e) => this.push(name(e.owner) + ' · ' + e.weapon + ' ' + label, e.owner === countryId ? STYLE.GOOD : STYLE.WARN));
    }
    on(EVENTS.BASE_HIT, e => {
      if (e.owner !== countryId) return;
      this.lastHit = e;
      const alert = this.feed.find(f => f.hit);
      if (alert) alert.hit = e;
      else this.push('BAZA HUJUMDA  ·  Joyiga borish  [T]', STYLE.WARN, e);
    });
    on(EVENTS.GARRISON_ENTERED, e => {
      if (e.owner !== countryId) return;
      const post = sim.world.getEntity(e.ruinId);
      if (post.garrison.length !== 1) return;
      if (post.style === 'relay') this.push("Aloqa posti · Kuzatuv hududi kengaydi", STYLE.GOOD);
      if (post.style === 'garage') this.push("Garaj · Yaqin texnika jangdan so‘ng ta’mirlanadi", STYLE.GOOD);
    });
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

  push(message, color = MIL.TEXT, hit = null) {
    const t = this.scene.add.text(0, 0, message, { ...MIL_TEXT.BODY, fontSize: '14px', color }).setOrigin(0.5, 0.5);
    this.ctx.uiLayer.add(t);
    this.feed.push({ text: t, hit, born: this.scene.time.now, bar: FEED_BAR[color] ?? MIL.AMBER });
    while (this.feed.length > STYLE.FEED_MAX) this.feed.shift().text.destroy();
  }

  /**
   * Bitta chuqurcha katak: qorong'i "o'yiq" fon, chapda belgi, tepada yorliq, ostida qiymat;
   * gaugeRatio berilsa — katak tagida ingichka segmentli asbob chizig'i.
   */
  drawCell(key, x, y, w, h, label, value, color = MIL.TEXT, gaugeRatio = null, gaugeColor = MIL.GREEN) {
    const g = this.g;
    // O'yiq: tepasi va chapi qorong'i, pasti va o'ngi yorug' (yorug'lik chap-yuqoridan)
    g.fillStyle(MIL.STEEL_DARK, 0.92);
    g.fillRect(x, y, w, h);
    g.fillStyle(0x000000, 0.55);
    g.fillRect(x, y, w, 1);
    g.fillRect(x, y, 1, h);
    g.fillStyle(MIL.EDGE_LIGHT, 0.25);
    g.fillRect(x, y + h - 1, w, 1);
    g.fillRect(x + w - 1, y, 1, h);
    const icon = ICONS[key];
    if (icon) icon(g, x + STYLE.ICON_X, y + h / 2, color === MIL.TEXT ? STYLE.ICON : Number.parseInt(color.slice(1), 16));
    const c = this.cells[key];
    c.label.setVisible(true).setPosition(x + STYLE.TEXT_X, y + 4);
    if (c.label.text !== label) c.label.setText(label);
    c.value.setVisible(true).setPosition(x + STYLE.TEXT_X, y + 16);
    if (c.value.text !== value) c.value.setText(value);
    c.value.setColor(color);
    // Tor katakda matn chegaradan chiqmasin
    const maxW = w - STYLE.TEXT_X - 4;
    c.label.setCrop(0, 0, maxW, 20);
    fitText(c.value, maxW);
    if (gaugeRatio !== null) gauge(g, x + STYLE.TEXT_X, y + h - STYLE.GAUGE_H - STYLE.GAUGE_BOTTOM, w - STYLE.TEXT_X - 6, STYLE.GAUGE_H, gaugeRatio, gaugeColor);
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
    this.hideCells();
    const c = countryId ? sim.world.countries[countryId] : null;
    const playing = c && c.alive;

    // 1) Kataklar ro'yxati (chapdan o'ngga). flex — tor ekranda kichrayadi.
    const cells = [];
    if (playing) {
      let units = 0;
      for (const e of sim.world.entities.values()) if (e.kind === 'unit' && e.owner === countryId) units += 1;
      const cap = unitCapOf(countryId, !c.controller); // odam Germaniya — cheksiz (UNLIMITED_UNITS)
      const p = c.power ?? { produced: 0, used: 0 };
      const low = p.used > p.produced;
      const hq = sim.world.buildingsOf(countryId).some((b) => b.type === 'hq' && b.completed && b.hp > 0);
      const ab = activeAbility(sim.world, countryId);
      if (ab) this.abilityMax = Math.max(1, Math.round(abilityCooldownSeconds(ab) * TICKS_PER_SECOND));
      const ready = c.abilityCooldown <= 0;
      let cd = ready ? 'TAYYOR' : `${Math.ceil(c.abilityCooldown / TICKS_PER_SECOND)} s`;
      if (!hq) cd = "SHTAB YO'Q";
      // Davlat kuchi 1-unvon general kuchi bilan ochiladi (qonun 03, 5-band) — menyu: Z
      const abilityUnlocked = powerLevelOf(countryId, c.powers, 'ability') > 0;
      if (!abilityUnlocked) cd = 'Z · SOTIB OL';
      cells.push(
        { key: 'units', w: STYLE.CELL_W, flex: true, label: 'BIRLIK', value: `${units}/${cap === Infinity ? '∞' : cap}`,
          gauge: cap === Infinity ? 0 : units / cap, gaugeColor: units >= cap ? MIL.RED : MIL.KHAKI },
        { key: 'money', w: STYLE.CELL_W, flex: true, label: 'PUL', value: c.unlimitedMoney ? '∞' : `${Math.floor(c.money)}`, color: MIL.TEXT_AMBER },
        { key: 'power', w: STYLE.CELL_W, flex: true, label: low ? 'ENERGIYA ▲ KAM' : 'ENERGIYA', value: `${p.produced}/${p.used}`,
          color: low ? MIL.TEXT_RED : MIL.TEXT,
          gauge: p.produced > 0 ? Math.min(1, p.used / p.produced) : p.used > 0 ? 1 : 0, gaugeColor: low ? MIL.RED : MIL.GREEN },
        { key: 'wells', w: STYLE.CELL_W, flex: true, label: 'QUDUQ', value: `${c.wells}` },
        { key: 'score', w: STYLE.CELL_W, flex: true, label: 'OCHKO', value: `${c.score}` },
        { key: 'ability', w: STYLE.ABILITY_W, flex: true, label: stencil(`Q · ${ab?.name ?? ABILITY_NAMES[ab?.type] ?? 'qobiliyat'}`), value: cd,
          color: ready && hq && abilityUnlocked ? MIL.TEXT_GREEN : MIL.TEXT_DIM,
          gauge: hq && abilityUnlocked ? 1 - Math.max(0, c.abilityCooldown) / this.abilityMax : 0, gaugeColor: ready && hq ? MIL.GREEN : MIL.AMBER },
      );
    } else if (c) {
      cells.push({ key: 'status', w: STYLE.STATUS_W, flex: true, label: "DAVLATINGIZ YENGILDI",
        value: 'Endi kuzatuvchisiz', color: MIL.TEXT_RED });
    }
    const secs = Math.floor(sim.tick / TICKS_PER_SECOND);
    const time = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
    const fps = Math.round(this.scene.game.loop.actualFps);
    cells.push({ key: 'clock', w: STYLE.CLOCK_W, flex: false, label: `${this.scene.match ? 'ONLAYN' : 'VAQT'} · FPS ${fps}`,
      value: this.scene.paused ? 'PAUZA' : `T+${time}`, color: this.scene.paused ? MIL.TEXT_RED : MIL.TEXT_AMBER });

    // 2) Eni: kerakli eni ekranga sig'masa, flex kataklar kichrayadi (CELL_MIN_W gacha)
    const { badge, widths, total: W } = fitPanel(this.scene.scale.width - 2 * STYLE.MARGIN, cells, this.buttons.length);
    cells.forEach((cell, i) => { cell.w = widths[i]; });

    // 3) Panel plitasi: metall, tagida davlat rangi chizig'i, chap chetida ogohlantirish tasmasi
    const x0 = STYLE.MARGIN;
    const y0 = STYLE.MARGIN;
    const H = STYLE.H;
    plate(g, x0, y0, W, H, { texture: true, rivets: false });
    g.fillStyle(this.teamColor, 1);
    g.fillRect(x0 + 1, y0 + H - 3, W - 2, 2);

    // 4) Davlat belgisi: rangli qalqon (gerb emas — oddiy shakl) + nom
    const bx = x0 + STYLE.PAD;
    const by = y0 + STYLE.PAD;
    const bh = CELL_H;
    g.fillStyle(MIL.STEEL_DARK, 0.92);
    g.fillRect(bx, by, badge, bh);
    hazard(g, bx, by, 8, bh, 6, 0.9);
    const sx = bx + 26;
    const sy = by + bh / 2;
    g.fillStyle(MIL.EDGE_DARK, 1);
    g.fillRect(sx - 9, sy - 11, 18, 14);
    g.fillTriangle(sx - 9, sy + 3, sx + 9, sy + 3, sx, sy + 12);
    g.fillStyle(this.teamColor, 1);
    g.fillRect(sx - 7, sy - 9, 14, 12);
    g.fillTriangle(sx - 7, sy + 3, sx + 7, sy + 3, sx, sy + 10);
    g.fillStyle(0xffffff, 0.18);
    g.fillRect(sx - 7, sy - 9, 14, 3);
    this.title.setPosition(bx + 42, sy - 7);
    this.subtitle.setPosition(bx + 42, sy + 10);
    fitText(this.title, badge - 46);
    fitText(this.subtitle, badge - 46);

    // 5) Kataklar
    let x = bx + badge + STYLE.GAP;
    for (const cell of cells) {
      this.drawCell(cell.key, x, by, cell.w, bh, cell.label, cell.value, cell.color ?? MIL.TEXT, cell.gauge ?? null, cell.gaugeColor);
      x += cell.w + STYLE.GAP;
    }

    // 6) Tezlik tugmalari (o'ng chetda)
    const btnY = y0 + (H - 3 - STYLE.BTN_H) / 2;
    const pauseLabel = this.scene.paused ? '▶' : 'II';
    if (this.buttons.length && this.buttons[0].text.text !== pauseLabel) this.buttons[0].text.setText(pauseLabel);
    this.buttons.forEach((b, i) => {
      b.x = x + i * (STYLE.BTN_W + STYLE.BTN_GAP);
      b.y = btnY;
      const on = b.active();
      buttonPlate(g, b.x, b.y, STYLE.BTN_W, STYLE.BTN_H, on ? 'active' : 'normal');
      b.text.setPosition(b.x + STYLE.BTN_W / 2, b.y + STYLE.BTN_H / 2);
      b.text.setColor(on ? '#fff3cf' : MIL.TEXT);
    });
    this.rect = { x: x0 - 1, y: y0 - 1, w: W + 2, h: H + 2 };

    // O'yinchining holati uning buyruq panelida (ui/germanCommand.js; hamma davlatga — #74) — bu panel yashiriladi
    const docked = Boolean(countryId) && playing;
    for (const t of [this.g, this.title, this.subtitle, ...this.buttons.map((b) => b.text)]) t.setVisible(!docked);
    if (docked) {
      this.hideCells();
      this.rect = { x: 0, y: 0, w: 0, h: 0 };
    }

    // Strategik qurol taymerlari: panel ostida, o'ng chetda
    this.weaponClocks.forEach((clock, i) => {
      const slot = sim.world.superweapons?.[i];
      clock.setVisible(Boolean(slot));
      if (!slot) return;
      const cfg = sim.world.countries[slot.ownerId].config;
      const left = Math.max(0, Math.ceil((slot.readyTick - sim.tick) / TICKS_PER_SECOND));
      const t = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      const active = slot.ready && !slot.paused;
      const hint = slot.ownerId === countryId && active ? ' · R' : '';
      const label = slot.paused ? '⚡ II ' + t : active ? 'TAYYOR' : t;
      clock.setPosition(this.scene.scale.width - STYLE.MARGIN, y0 + H + STYLE.FEED_TOP_GAP + i * STYLE.WEAPON_CLOCK_H)
        .setColor(cfg.colors.primary)
        .setAlpha(active && Math.floor(this.scene.time.now / 500) % 2 ? 0.6 : 1)
        .setText(cfg.name + ' · ' + slot.weapon.toUpperCase() + ' ' + label + hint);
      const style = active ? 'bold' : 'normal';
      if (clock.style.fontStyle !== style) clock.setFontStyle(style);
    });

    // 7) Lenta: panel ostida, ekran o'rtasida — har xabar o'z plitasida, chapda holat rangi chizig'i
    const now = this.scene.time.now;
    this.feed = this.feed.filter((f) => {
      if (now - f.born < STYLE.FEED_MS) return true;
      f.text.destroy();
      return false;
    });
    const fg = this.feedG;
    fg.clear();
    const cx = this.scene.scale.width / 2;
    const feedTop = y0 + H + STYLE.FEED_TOP_GAP;
    this.feed.forEach((f, i) => {
      const fy = feedTop + i * STYLE.FEED_LINE_H;
      const fw = f.text.width + 2 * STYLE.FEED_PAD_X + 6;
      const fh = STYLE.FEED_LINE_H - 6;
      if (f.hit) f.rect = { x: cx - fw / 2, y: fy, w: fw, h: fh };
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

  alertAt(x, y) {
    return this.feed.find(({ rect: r }) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h)?.hit;
  }

  jumpToHit() {
    if (this.lastHit) this.ctx.camera.jumpTo(this.lastHit.x, this.lastHit.y);
  }

  pointerDown(p) {
    if (this.alertAt(p.x, p.y)) return this.jumpToHit();
    if (this.ctx.countryId && this.ctx.sim.world.countries[this.ctx.countryId]?.alive) return; // tugmalar buyruq panelida (#74)
    const b = this.buttons.find((x) => p.x >= x.x && p.x < x.x + STYLE.BTN_W && p.y >= x.y && p.y < x.y + STYLE.BTN_H);
    if (b) b.action();
  }

  /** Ekran nuqtasi panel ustidami. */
  containsPoint(x, y) {
    if (this.alertAt(x, y)) return true;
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
    this.subtitle.destroy();
    for (const clock of this.weaponClocks) clock.destroy();
  }
}
