// HUD.js — yuqori panel: vaqt, pul, birliklar, quduqlar, qobiliyat, tezlik tugmalari, hodisalar lentasi
// (yadro ko'rinishi; qonun 04-interfeys). Faqat o'qiydi va scene.setSpeed / togglePause ni chaqiradi.
import { TICKS_PER_SECOND, UNIT_CAP, VIEW } from '../sim/core/constants.js';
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

/** Panel uslubi (ekran pikseli). */
const STYLE = Object.freeze({
  MARGIN: 8,
  FONT: { fontFamily: 'monospace', fontSize: '14px', color: '#e5e7eb', backgroundColor: '#000000aa', padding: { x: 6, y: 4 } },
  FEED_FONT: { fontFamily: 'sans-serif', fontSize: '14px', color: '#f9fafb', backgroundColor: '#000000aa', padding: { x: 6, y: 3 } },
  BTN_W: 40,
  BTN_H: 24,
  BTN_GAP: 4,
  BTN_BG: 0x1f2937,
  BTN_ACTIVE: 0x2563eb,
  FEED_MAX: 5, // lentada eng ko'p xabar
  FEED_MS: 6000, // xabar shuncha ko'rinadi (haqiqiy vaqt)
  FEED_LINE_H: 24,
  WARN: '#fca5a5',
  GOOD: '#86efac',
});

export class HUD {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.text = scene.add.text(STYLE.MARGIN, STYLE.MARGIN, '', STYLE.FONT);
    ctx.uiLayer.add(this.text);
    this.btnG = scene.add.graphics();
    ctx.uiLayer.add(this.btnG);
    // Tezlik tugmalari: pauza + VIEW.SPEED_OPTIONS
    this.buttons = [{ label: 'II', action: () => scene.togglePause(), active: () => scene.paused }];
    for (const s of VIEW.SPEED_OPTIONS) {
      this.buttons.push({ label: `x${s}`, action: () => scene.setSpeed(s), active: () => !scene.paused && scene.speed === s });
    }
    for (const b of this.buttons) {
      b.text = scene.add.text(0, 0, b.label, { ...STYLE.FONT, backgroundColor: undefined, padding: undefined }).setOrigin(0.5);
      ctx.uiLayer.add(b.text);
    }
    this.feed = []; // {text: Phaser.Text, born: ms}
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
      if (e.owner !== countryId) this.push(`${name(e.owner)}: ${ABILITY_NAMES[e.ability] ?? e.ability}!`);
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

  push(message, color = '#f9fafb') {
    const t = this.scene.add.text(0, 0, message, { ...STYLE.FEED_FONT, color }).setOrigin(0.5, 0);
    this.ctx.uiLayer.add(t);
    this.feed.push({ text: t, born: this.scene.time.now });
    while (this.feed.length > STYLE.FEED_MAX) this.feed.shift().text.destroy();
  }

  /** Har kadr. */
  update() {
    const { sim, countryId } = this.ctx;
    const secs = Math.floor(sim.tick / TICKS_PER_SECOND);
    const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    const lines = [`${time}  x${this.scene.speed}${this.scene.paused ? '  [PAUZA]' : ''}`];
    const c = countryId ? sim.world.countries[countryId] : null;
    if (c) {
      if (!c.alive) {
        lines.push("Davlatingiz yengildi — endi kuzatuvchisiz (butun xarita ochiq)");
      } else {
        let units = 0;
        for (const e of sim.world.entities.values()) if (e.kind === 'unit' && e.owner === countryId) units += 1;
        const hq = sim.world.buildingsOf(countryId).some((b) => b.type === 'hq' && b.completed && b.hp > 0);
        let cd = c.abilityCooldown > 0 ? `${Math.ceil(c.abilityCooldown / TICKS_PER_SECOND)} s` : 'tayyor';
        if (!hq) cd = "shtab yo'q";
        const p = c.power ?? { produced: 0, used: 0 };
        const low = p.used > p.produced ? ' ⚠' : '';
        lines.push(`Pul: ${Math.floor(c.money)}   Energiya: ${p.produced}/${p.used}${low}   Birlik: ${units}/${UNIT_CAP}   Quduq: ${c.wells}`);
        lines.push(`Q — ${ABILITY_NAMES[c.config.ability?.type] ?? 'qobiliyat'}: ${cd}   Ochko: ${c.score}`);
      }
    }
    const text = lines.join('\n');
    if (this.text.text !== text) this.text.setText(text);

    // Tezlik tugmalari matn ostida
    const g = this.btnG;
    g.clear();
    const top = this.text.y + this.text.height + STYLE.BTN_GAP;
    this.buttons.forEach((b, i) => {
      b.x = STYLE.MARGIN + i * (STYLE.BTN_W + STYLE.BTN_GAP);
      b.y = top;
      g.fillStyle(b.active() ? STYLE.BTN_ACTIVE : STYLE.BTN_BG, 0.9);
      g.fillRect(b.x, b.y, STYLE.BTN_W, STYLE.BTN_H);
      b.text.setPosition(b.x + STYLE.BTN_W / 2, b.y + STYLE.BTN_H / 2);
    });

    // Lenta: ekran tepasida, o'rtada; eskirgani o'chadi
    const now = this.scene.time.now;
    this.feed = this.feed.filter((f) => {
      if (now - f.born < STYLE.FEED_MS) return true;
      f.text.destroy();
      return false;
    });
    this.feed.forEach((f, i) => f.text.setPosition(this.scene.scale.width / 2, STYLE.MARGIN + i * STYLE.FEED_LINE_H));
  }

  pointerDown(p) {
    const b = this.buttons.find((x) => p.x >= x.x && p.x < x.x + STYLE.BTN_W && p.y >= x.y && p.y < x.y + STYLE.BTN_H);
    if (b) b.action();
  }

  /** Ekran nuqtasi panel ustidami. */
  containsPoint(x, y) {
    if (this.text.getBounds().contains(x, y)) return true;
    return this.buttons.some((b) => x >= b.x && x < b.x + STYLE.BTN_W && y >= b.y && y < b.y + STYLE.BTN_H);
  }

  destroy() {
    this.scene.input.off('pointerdown', this.onDown);
    this.unsubscribe();
    for (const b of this.buttons) b.text.destroy();
    for (const f of this.feed) f.text.destroy();
    this.btnG.destroy();
    this.text.destroy();
  }
}
