// TouchControls.js — sensorli ekran (telefon, planshet) boshqaruvi (egasi: o'qituvchi, 2026-12-21; qonun 04, 16-band).
// Faqat kiritish usuli: buyruqlar Selection/BuildMenu/GeneralPanel usullari orqali, sichqonchadagi bilan bir xil yo'l
// (ctx.sim.issueCommand). O'yin qoidasi yo'q.
//
//   Bosish                 — o'z birligi: tanlash (ikki marta — ekrandagi shu turdagi hammasi); o'z binosi: panelda
//                            ko'rsatish; tanlov bor bo'lsa — yer: yurish, dushman: hujum (o'ng tugma bilan bir xil)
//   Bir barmoq sudrash     — kamerani surish (qo'yib yuborilsa sekinlashib to'xtaydi)
//   Bosib turish + sudrash — ramka bilan tanlash (birlik ustida bosib turish — ekrandagi shu turdagi hammasi)
//   Ikki barmoq            — zoom (cho'zish), surish, burish (aylantirish; faqat 3D)
//   Tugmalar               — chap tepada: Hammasi, Ramka, Navbat (Shift), Kuch (Q), Zarba (R), General (Z), Ekran;
//                            pastda tanlovga qarab: To'xta (X), Hujum (F), Qo'riq (G), Ov (H), Otish (Alt), Egalla (C),
//                            Ko'rish (V), Bayroq (yig'ilish nuqtasi), bino qo'yishda — Qurish / Yana / Bekor
import { COMMANDS } from '../sim/core/Commands.js';
import { TOUCH } from '../sim/core/constants.js';
import { producesOf } from '../sim/economy/Building.js';
import { commandLayout } from './ui/germanCommand.js';
import { MIL, buttonPlate } from './ui/military.js';
import { isTouchDevice, canFullscreen, isFullscreen, toggleFullscreen } from './screen.js';

/** Tugmalar ko'rinishi (ekran pikseli; Phaser mantiqiy o'lchami — kichik ekranda screen.js masshtablaydi). */
const STYLE = Object.freeze({
  BTN_W: 70,
  BTN_H: 42,
  GAP: 6,
  MARGIN: 8,
  COLS: 2, // chap tepadagi ustunlar
  DEPTH: 60,
  FONT: { fontFamily: '"Arial Narrow", Arial, sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#e8e4d2' },
  HINT_FONT: { fontFamily: '"Arial Narrow", Arial, sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#ffe7a3', backgroundColor: '#12150fdd', padding: { x: 8, y: 5 } },
  ARM_HINT: { ability: 'Kuch: nishonni bosing', power: 'Zarba: nishonni bosing', attackMove: "Hujum-yurish: joyni bosing",
    line: 'Saf uchun joyni bosing', board: 'Yuk mashinasini bosing',
    guard: "Qo‘riqlash uchun joy yoki o‘z texnikangizni bosing", forceFire: 'Otish: joyni bosing', rally: "Yig'ilish nuqtasini bosing", capture: 'Egallash: binoni bosing' },
});

/**
 * Ikki barmoq harakati: oldingi (a0, b0) → yangi (a1, b1) holat. Zoom nisbati, burilish (radian, ekranda soat mili
 * bo'yicha +) va o'rta nuqta. Sof funksiya (test qilinadi).
 */
export function pinchStep(a0, b0, a1, b1) {
  const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y);
  const d1 = Math.hypot(b1.x - a1.x, b1.y - a1.y);
  let rotation = Math.atan2(b1.y - a1.y, b1.x - a1.x) - Math.atan2(b0.y - a0.y, b0.x - a0.x);
  if (rotation > Math.PI) rotation -= 2 * Math.PI;
  if (rotation < -Math.PI) rotation += 2 * Math.PI;
  return {
    ratio: d0 > 0 && d1 > 0 ? d1 / d0 : 1,
    rotation,
    mid0: { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 },
    mid1: { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 },
  };
}

/**
 * Bosish nima qiladi (sof funksiya, test qilinadi):
 *   'armed'   — tugma bilan tanlangan amal (nishon) bajariladi
 *   'select'  — o'z birligini tanlash
 *   'repair'  — tanlangan quruvchi o'z chala/shikastlangan binosiga
 *   'inspect' — o'z binosini panelda ko'rsatish
 *   'command' — tanlanganlarga buyruq (o'ng tugma bilan bir xil: yurish, hujum, kirish, egallash)
 *   'clear'   — bo'sh joy, tanlov yo'q: tozalash
 */
export function tapIntent({ armed = null, ownUnit = false, ownBuilding = false, canRepair = false, hasSelection = false }) {
  if (armed) return 'armed';
  if (ownUnit) return 'select';
  if (ownBuilding && hasSelection && canRepair) return 'repair';
  if (ownBuilding) return 'inspect';
  if (hasSelection) return 'command';
  return 'clear';
}

/** Haqiqiy vaqt (ms). Kadr soati emas: kadr qotib qolsa ham qisqa bosish "bosib turish"ga aylanmaydi. */
const nowMs = () => globalThis.performance?.now() ?? Date.now();

export class TouchControls {
  /** @param {Phaser.Scene} scene — GameScene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    /** Klaviatura tugmalarining o'rnini bosuvchilar: 'SHIFT' (Navbat), 'C' (Egallash). Selection/BuildMenu o'qiydi. */
    this.mods = new Set();
    this.touches = new Map(); // pointer id → {x, y, sx, sy, t0}
    this.ignored = new Set(); // interfeys ustida boshlangan barmoqlar
    this.mode = 'idle'; // idle | pending | pan | box | multi | ghost | done
    this.boxMode = false; // "Ramka" tugmasi: bir barmoq sudrash — ramka
    this.armed = null; // nishon kutayotgan amal
    this.fling = null; // {vx, vy} px/ms
    this.velocity = { vx: 0, vy: 0 };
    this.lastMoveAt = 0;
    this.seenTouch = isTouchDevice();
    this.buttons = [];
    this.rect = [];

    this.g = scene.add.graphics().setDepth(STYLE.DEPTH);
    ctx.uiLayer.add(this.g);
    this.hint = scene.add.text(0, 0, '', STYLE.HINT_FONT).setOrigin(0.5, 1).setDepth(STYLE.DEPTH).setVisible(false);
    ctx.uiLayer.add(this.hint);
    this.defineButtons();

    this.onDown = (p) => this.pointerDown(p);
    this.onMove = (p) => this.pointerMove(p);
    this.onUp = (p) => this.pointerUp(p);
    scene.input.on('pointerdown', this.onDown);
    scene.input.on('pointermove', this.onMove);
    scene.input.on('pointerup', this.onUp);
    scene.input.on('pointerupoutside', this.onUp);
  }

  get world() {
    return this.ctx.sim.world;
  }

  get selection() {
    return this.scene.selection;
  }

  get buildMenu() {
    return this.scene.buildMenu;
  }

  get me() {
    return this.ctx.countryId ? this.world.countries[this.ctx.countryId] : null;
  }

  /** Ekrandagi barmoqlar soni (BuildMenu: bitta barmoq — bino soyasi, ikkita — kamera). */
  get touchCount() {
    return this.touches.size;
  }

  /** Tugmalar ko'rinadimi: sensorli qurilma (yoki ekranga barmoq tekkan) va o'yinchi tirik. */
  get visible() {
    return this.seenTouch && Boolean(this.me?.alive);
  }

  // ---------- Tugmalar ----------

  defineButtons() {
    const sel = () => this.selection;
    const hasUnits = () => (sel()?.selectedIds.length ?? 0) > 0;
    const inspected = () => {
      const b = this.world.entities.get(sel()?.inspectBuilding);
      return b && b.owner === this.ctx.countryId && b.hp > 0 ? b : null;
    };
    const placing = () => this.buildMenu?.mode?.kind === 'place';
    const menuMode = () => Boolean(this.buildMenu?.mode);
    const generalArmed = () => Boolean(this.scene.generalPanel?.armed);
    const busy = () => menuMode() || this.armed || generalArmed();
    const add = (group, label, action, opts = {}) => this.buttons.push({ group, label, action, show: () => true, ...opts });

    // Chap tepa: doimiy tugmalar
    add('top', 'Hammasi', () => sel()?.selectAllOnScreen(this.mods.has('SHIFT')));
    add('top', 'Quruvchi', () => sel()?.nextBuilder());
    add('top', 'Havo', () => sel()?.selectAircraft());
    add('top', 'Ramka', () => { this.boxMode = !this.boxMode; }, { on: () => this.boxMode });
    add('top', 'Navbat', () => this.toggleMod('SHIFT'), { on: () => this.mods.has('SHIFT') });
    add('top', 'Kuch', () => this.arm('ability'), { on: () => this.armed === 'ability' });
    add('top', 'General', () => this.scene.generalPanel?.toggle(), { on: () => Boolean(this.scene.generalPanel?.open) });
    add('top', 'Zarba', () => this.arm('power'), { on: () => this.armed === 'power', show: () => this.superweaponReady() });
    add('top', 'Ekran', () => toggleFullscreen(), { on: () => isFullscreen(), show: () => canFullscreen() });

    // Pastki qator: bino qo'yish
    add('bottom', 'Qurish', () => this.buildMenu?.placeAtAnchor(), { show: placing, accent: MIL.GREEN });
    add('bottom', 'Yana', () => this.toggleMod('SHIFT'), { show: placing, on: () => this.mods.has('SHIFT') });
    // Nishon kutilmoqda yoki sotish/ta'mir rejimi — faqat bekor
    add('bottom', 'Bekor', () => this.cancel(), { show: () => busy(), accent: MIL.RED });
    // Birliklar tanlangan
    const unitBtn = (label, action, opts = {}) => add('bottom', label, action, { show: () => !busy() && hasUnits(), ...opts });
    // Jangovar buyruqlar faqat otadigan birlik tanlanganda (quruvchi, yig'uvchi — faqat To'xta)
    const fight = { show: () => !busy() && this.hasFighters() };
    unitBtn("To'xta", () => sel()?.stop());
    unitBtn('Tushir', () => sel()?.unload(), {
      show: () => !busy() && sel()?.selectedIds.some(id => this.world.entities.get(id)?.passengers?.length),
    });
    unitBtn('Mindir', () => this.arm('board'), {
      show: () => !busy() && sel()?.selectedIds.some(id => ['infantry', 'rocket'].includes(this.world.entities.get(id)?.type)),
    });
    unitBtn('Saf', () => this.arm('line'), fight);
    unitBtn('Tarqal', () => sel()?.scatter(), fight);
    unitBtn('Hujum', () => this.arm('attackMove'), { on: () => this.armed === 'attackMove', ...fight });
    unitBtn("Qo'riq", () => this.arm('guard'), { on: () => this.armed === 'guard', ...fight });
    unitBtn('Ov', () => sel()?.hunt(), fight);
    unitBtn('Otish', () => this.arm('forceFire'), { on: () => this.armed === 'forceFire', ...fight });
    unitBtn('Egalla', () => this.arm('capture'), { on: () => this.armed === 'capture', show: () => !busy() && this.hasInfantry() });
    // Bino ko'rsatilgan (birlik tanlanmagan)
    add('bottom', 'Bayroq', () => this.arm('rally'), {
      show: () => !busy() && !hasUnits() && Boolean(inspected()) && producesOf(this.world, inspected()).length > 0,
    });
    add('bottom', "Ko'rish", () => this.inspect3d(), { show: () => !busy() && (hasUnits() || Boolean(inspected())) && Boolean(this.scene.inspect3d) });
    add('bottom', 'Tozalash', () => sel()?.clear(), { show: () => !busy() && (hasUnits() || Boolean(inspected())), accent: MIL.RED });

    for (const b of this.buttons) {
      b.text = this.scene.add.text(0, 0, b.label, STYLE.FONT).setOrigin(0.5).setDepth(STYLE.DEPTH + 1).setVisible(false);
      this.ctx.uiLayer.add(b.text);
    }
  }

  toggleMod(name) {
    if (this.mods.has(name)) this.mods.delete(name);
    else this.mods.add(name);
  }

  /** Keyingi bosish nishon bo'ladi (qayta bosilsa — bekor). */
  arm(action) {
    this.armed = this.armed === action ? null : action;
  }

  /** Hamma rejimlarni bekor qilish (Esc o'rnida). */
  cancel() {
    this.armed = null;
    this.mods.delete('C');
    this.buildMenu?.cancelMode();
    this.scene.generalPanel?.disarm();
  }

  inspect3d() {
    this.scene.inspect3d?.toggle();
  }

  hasFighters() {
    return (this.selection?.selectedIds ?? []).some((id) => this.world.entities.get(id)?.damage > 0);
  }

  hasInfantry() {
    return (this.selection?.selectedIds ?? []).some((id) => this.world.entities.get(id)?.type === 'infantry');
  }

  /** O'z strategik qurolim tayyormi (HUD dagi "· R" bilan bir xil shart). */
  superweaponReady() {
    return (this.world.superweapons ?? []).some((s) => s.ownerId === this.ctx.countryId && s.ready && !s.paused);
  }

  /** Tugmalar joyi: chap tepada 2 ustun; pastki qator — buyruq paneli ustida, chapdan. */
  layout() {
    const { width, height } = this.scene.scale;
    const panelTop = this.ctx.countryId ? commandLayout(width, height).y : height;
    const W = STYLE.BTN_W;
    const H = STYLE.BTN_H;
    const G = STYLE.GAP;
    const cols = panelTop < 320 ? 5 : STYLE.COLS;
    let i = 0;
    for (const b of this.buttons.filter((x) => x.group === 'top')) {
      b.visible = this.visible && b.show();
      if (!b.visible) continue;
      b.x = STYLE.MARGIN + (i % cols) * (W + G);
      b.y = STYLE.MARGIN + Math.floor(i / cols) * (H + G);
      b.w = W;
      b.h = H;
      i += 1;
    }
    let j = 0;
    const rowY = panelTop - H - STYLE.MARGIN;
    const bottom = this.buttons.filter(x => x.group === 'bottom');
    const shown = this.visible ? bottom.filter(b => b.show()).length : 0;
    const btnW = Math.min(W, Math.floor((width - 2 * STYLE.MARGIN + G) / Math.max(1, shown)) - G);
    for (const b of bottom) {
      b.visible = this.visible && b.show();
      if (!b.visible) continue;
      b.x = STYLE.MARGIN + j * (btnW + G);
      b.y = rowY;
      b.w = btnW;
      b.h = H;
      j += 1;
    }
    this.bottomRow = j > 0 ? { y: rowY, h: H } : null;
  }

  buttonAt(x, y) {
    return this.buttons.find((b) => b.visible && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) ?? null;
  }

  /** Ekran nuqtasi shu tugmalardan biri ustidami (GameScene.isPointerOverUI). */
  containsPoint(x, y) {
    return Boolean(this.buttonAt(x, y));
  }

  /** Boshqa interfeys ustidami (barmoq imo-ishorasi boshlanmaydi). BuildMenu — faqat panelning o'zi. */
  overUI(p) {
    if (this.buttonAt(p.x, p.y)) return true;
    for (const m of this.scene.uiModules ?? []) {
      if (m === this || m === this.selection || typeof m.containsPoint !== 'function') continue;
      if (m === this.buildMenu) {
        if (m.panelContains(p.x, p.y)) return true;
        continue;
      }
      if (m.containsPoint(p.x, p.y)) return true;
    }
    return false;
  }

  // ---------- Barmoq ----------

  pointerDown(p) {
    if (!p.wasTouch) return;
    if (!this.seenTouch) this.seenTouch = true; // sensorli noutbuk: birinchi tegishda tugmalar chiqadi
    this.fling = null;
    const btn = this.buttonAt(p.x, p.y);
    if (btn) {
      this.ignored.add(p.id);
      btn.action();
      return;
    }
    if (this.touches.size === 0 && this.overUI(p)) {
      this.ignored.add(p.id);
      return;
    }
    const now = nowMs();
    this.touches.set(p.id, { x: p.x, y: p.y, sx: p.x, sy: p.y, t0: now });
    this.velocity = { vx: 0, vy: 0 };
    if (this.touches.size === 1) {
      if (this.buildMenu?.mode?.kind === 'place') this.mode = 'ghost'; // soyani BuildMenu suradi
      else if (this.boxMode && this.selection) this.startBox(p);
      else this.mode = 'pending';
      return;
    }
    if (this.touches.size === 2) {
      if (this.mode === 'box' && this.selection) this.selection.drag = null;
      this.mode = 'multi';
    }
  }

  pointerMove(p) {
    if (!p.wasTouch || this.ignored.has(p.id)) return;
    const t = this.touches.get(p.id);
    if (!t) return;
    const cam = this.ctx.camera;
    const now = nowMs();
    if (this.mode === 'multi' && this.touches.size >= 2) {
      const [ida, idb] = [...this.touches.keys()];
      const a0 = { ...this.touches.get(ida) };
      const b0 = { ...this.touches.get(idb) };
      t.x = p.x;
      t.y = p.y;
      const step = pinchStep(a0, b0, this.touches.get(ida), this.touches.get(idb));
      cam.panBy?.(step.mid0.x, step.mid0.y, step.mid1.x, step.mid1.y);
      if (step.ratio !== 1) cam.zoomAt(cam.worldZoom * step.ratio, step.mid1.x, step.mid1.y);
      if (step.rotation) cam.rotateBy?.(step.rotation);
      return;
    }
    const px = t.x;
    const py = t.y;
    t.x = p.x;
    t.y = p.y;
    if (this.mode === 'pending' && Math.hypot(p.x - t.sx, p.y - t.sy) >= TOUCH.TAP_MOVE_PX) {
      this.mode = 'pan';
      cam.panBy?.(t.sx, t.sy, p.x, p.y);
      this.lastMoveAt = now;
      return;
    }
    if (this.mode === 'pan') {
      cam.panBy?.(px, py, p.x, p.y);
      // Tezlik (qo'yib yuborilganda kamera davom etib sekinlashadi)
      const dt = Math.max(1, now - this.lastMoveAt);
      const k = TOUCH.FLING_SMOOTH;
      this.velocity = { vx: k * this.velocity.vx + (1 - k) * (p.x - px) / dt, vy: k * this.velocity.vy + (1 - k) * (p.y - py) / dt };
      this.lastMoveAt = now;
      return;
    }
    if (this.mode === 'box' && this.selection?.drag) {
      this.selection.drag.ex = p.x;
      this.selection.drag.ey = p.y;
    }
  }

  pointerUp(p) {
    if (!p.wasTouch) return;
    if (this.ignored.delete(p.id)) return;
    const t = this.touches.get(p.id);
    if (!t) return;
    this.touches.delete(p.id);
    const mode = this.mode;
    if (this.touches.size > 0) {
      if (mode === 'multi') this.mode = 'done'; // ikkinchi barmoq ham ko'tarilguncha hech narsa qilinmaydi
      return;
    }
    this.mode = 'idle';
    if (mode === 'pending') this.tap(p);
    else if (mode === 'box') this.finishBox(p);
    else if (mode === 'pan' && nowMs() - this.lastMoveAt < TOUCH.FLING_MAX_IDLE_MS) {
      const speed = Math.hypot(this.velocity.vx, this.velocity.vy);
      if (speed >= TOUCH.FLING_MIN_SPEED) this.fling = { ...this.velocity, x: p.x, y: p.y };
    }
  }

  startBox(p) {
    this.mode = 'box';
    this.selection.drag = { sx: p.x, sy: p.y, ex: p.x, ey: p.y };
  }

  finishBox(p) {
    const sel = this.selection;
    const drag = sel?.drag;
    if (!drag) return;
    sel.drag = null;
    drag.ex = p.x;
    drag.ey = p.y;
    // Ramka chizilmadi (bosib turib qo'yib yuborildi) — tanlov o'zgarmaydi
    if (Math.abs(drag.ex - drag.sx) < TOUCH.TAP_MOVE_PX && Math.abs(drag.ey - drag.sy) < TOUCH.TAP_MOVE_PX) return;
    sel.boxSelect(drag, this.mods.has('SHIFT'));
  }

  /** Bosib turish: birlik ustida — shu turdagi hammasi; bo'sh joyda — ramka boshlanadi. */
  longPress(t) {
    const sel = this.selection;
    if (!sel) {
      this.mode = 'done';
      return;
    }
    globalThis.navigator?.vibrate?.(TOUCH.VIBRATE_MS); // Node (testlar) va iPhone da yo'q
    const w = sel.toWorld(t.x, t.y);
    const me = this.ctx.countryId;
    const unit = sel.entityAt(w.x, w.y, (e) => e.kind === 'unit' && e.owner === me);
    if (unit) {
      sel.selectSameType(unit, this.mods.has('SHIFT'));
      this.mode = 'done';
      return;
    }
    this.startBox({ x: t.sx, y: t.sy });
    sel.drag.ex = t.x;
    sel.drag.ey = t.y;
  }

  /** Bitta bosish (barmoq deyarli siljimadi). */
  tap(p) {
    const sel = this.selection;
    if (!sel) return; // kuzatuvchi: faqat kamera
    const w = sel.toWorld(p.x, p.y);
    const me = this.ctx.countryId;
    const ownUnit = sel.entityAt(w.x, w.y, (e) => e.kind === 'unit' && e.owner === me);
    const ownBuilding = sel.ownBuildingAt(w.x, w.y);
    const hasSelection = sel.selectedIds.length > 0;
    const canRepair = Boolean(ownBuilding) && !ownBuilding.selling && (!ownBuilding.completed || ownBuilding.hp < ownBuilding.maxHp)
      && sel.selectedIds.some((id) => this.world.entities.get(id)?.type === 'builder');
    const intent = tapIntent({ armed: this.armed, ownUnit: Boolean(ownUnit), ownBuilding: Boolean(ownBuilding), canRepair, hasSelection });
    const additive = this.mods.has('SHIFT');
    if (intent === 'armed') return this.fireArmed(p, w);
    if (intent === 'select') return sel.clickSelect(p, additive);
    if (intent === 'repair') return sel.repairClick(w.x, w.y);
    if (intent === 'inspect') return sel.inspect(ownBuilding);
    if (intent === 'command') return sel.rightClick(p);
    sel.clear();
  }

  /** Tugma bilan tanlangan amal shu nuqtaga (bir martalik). */
  fireArmed(p, w) {
    const sel = this.selection;
    const action = this.armed;
    this.armed = null;
    if (action === 'ability') sel.abilityAt(p, COMMANDS.ABILITY);
    else if (action === 'power') sel.abilityAt(p, COMMANDS.USE_POWER);
    else if (action === 'attackMove') sel.attackMove(p);
    else if (action === 'board') sel.boardAt(w);
    else if (action === 'line') sel.lineAt(p);
    else if (action === 'guard') sel.guardAt(p);
    else if (action === 'forceFire') sel.forceFireAt(p);
    else if (action === 'rally') sel.rallyClick(w.x, w.y);
    else if (action === 'capture') {
      // C + o'ng tugma bilan bir xil: dushman binosi — egallash, quduq — egallash
      this.mods.add('C');
      sel.rightClick(p);
      this.mods.delete('C');
    }
  }

  // ---------- Har kadr ----------

  update(_alpha, deltaMs = 0) {
    // Bosib turish (barmoq siljimagan)
    if (this.mode === 'pending' && this.touches.size === 1) {
      const t = [...this.touches.values()][0];
      if (nowMs() - t.t0 >= TOUCH.LONG_PRESS_MS) this.longPress(t);
    }
    // Qo'yib yuborilgan kamera sekinlashib to'xtaydi
    const f = this.fling;
    if (f && deltaMs > 0) {
      const nx = f.x + f.vx * deltaMs;
      const ny = f.y + f.vy * deltaMs;
      this.ctx.camera.panBy?.(f.x, f.y, nx, ny);
      const k = Math.exp(-TOUCH.FLING_DECAY * deltaMs);
      f.vx *= k;
      f.vy *= k;
      if (Math.hypot(f.vx, f.vy) < TOUCH.FLING_MIN_SPEED) this.fling = null;
    }
    if (this.armed && !this.me?.alive) this.armed = null;
    this.draw();
  }

  draw() {
    this.layout();
    const g = this.g;
    g.clear();
    for (const b of this.buttons) {
      if (!b.visible) {
        b.text.setVisible(false);
        continue;
      }
      const on = b.on?.() ?? false;
      buttonPlate(g, b.x, b.y, b.w, b.h, on ? 'active' : 'normal', b.accent ?? null);
      b.text.setPosition(b.x + b.w / 2, b.y + b.h / 2).setVisible(true).setColor(on ? '#fff3cf' : '#e8e4d2');
    }
    // Nishon kutilmoqda: ekran o'rtasida eslatma
    const text = this.armed ? STYLE.ARM_HINT[this.armed]
      : this.visible && this.buildMenu?.mode?.kind === 'place' ? "Joyni barmoq bilan tanlang, keyin \u201cQurish\u201d"
        : null;
    if (text) {
      const { width } = this.scene.scale;
      const y = (this.bottomRow?.y ?? this.scene.scale.height) - STYLE.GAP;
      if (this.hint.text !== text) this.hint.setText(text);
      this.hint.setPosition(width / 2, y).setVisible(true);
    } else {
      this.hint.setVisible(false);
    }
  }

  destroy() {
    const input = this.scene.input;
    input.off('pointerdown', this.onDown);
    input.off('pointermove', this.onMove);
    input.off('pointerup', this.onUp);
    input.off('pointerupoutside', this.onUp);
    for (const b of this.buttons) b.text.destroy();
    this.hint.destroy();
    this.g.destroy();
  }
}
