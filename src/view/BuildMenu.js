// BuildMenu.js — pastki panel: bino qurish (joy tanlash), birlik buyurtmasi, sotish va ta'mir
// (yadro ko'rinishi; qonun 04-interfeys, 01 va 03 — Q2). Buyruqlar faqat ctx.sim.issueCommand(ctx.countryId, cmd) orqali.
// Qoidani simulyatsiya tekshiradi — panel faqat oldindan ko'rsatadi (yashil/qizil soya, yopiq tugma va sababi),
// rad etilgan buyruq sababini HUD yozadi. Bino eng yaqin bo'sh quruvchiga beriladi (BUILD builderId'siz).
import { BUILDING_STATS, TILE_SIZE } from '../sim/core/constants.js';
import { COMMANDS, REJECT } from '../sim/core/Commands.js';
import { placementProblem, unlockProblem, producesOf } from '../sim/economy/Building.js';
import { getUnitStats } from '../sim/units/unitTypes.js';

export const BUILDING_NAMES = Object.freeze({
  hq: 'Shtab', powerPlant: 'Stansiya', barracks: 'Kazarma', supplyCenter: "Ta'minot", factory: 'Zavod', tower: 'Minora', wall: 'Devor', port: 'Port',
});
const BUILD_ITEMS = Object.freeze(['hq', 'powerPlant', 'barracks', 'supplyCenter', 'factory', 'tower', 'wall', 'port']);
const UNIT_ITEMS = Object.freeze([
  { type: 'builder', label: 'Quruvchi' },
  { type: 'collector', label: "Yig'uvchi" },
  { type: 'infantry', label: 'Piyoda' },
  { type: 'tank', label: 'Tank' },
  { type: 'artillery', label: 'Artilleriya' },
  { type: 'special', label: null }, // nomi config.special.name dan
  { type: 'ship', label: 'Kema' },
]);
// Bino ustida bajariladigan amallar: tugma bosiladi, keyin o'z binosi tanlanadi
const TOOLS = Object.freeze([
  { mode: 'repair', label: "Ta'mir", row: 0 },
  { mode: 'sell', label: 'Sotish', row: 1 },
]);

/** Panel uslubi (ekran pikseli). */
const STYLE = Object.freeze({
  BTN_W: 96,
  BTN_H: 40,
  GAP: 6,
  MARGIN_BOTTOM: 10,
  PANEL_BG: 0x0b1220,
  PANEL_ALPHA: 0.85,
  BTN_BG: 0x1f2937,
  BTN_ACTIVE: 0x2563eb,
  BTN_TOOL: 0x374151,
  BTN_DISABLED_ALPHA: 0.4,
  BTN_BORDER: 0x374151,
  GHOST_OK: 0x22c55e,
  GHOST_BAD: 0xef4444,
  GHOST_ALPHA: 0.35,
  TARGET: 0xfacc15, // sotish/ta'mir uchun tanlanadigan bino
  FONT: { fontFamily: 'sans-serif', fontSize: '12px', color: '#e5e7eb', align: 'center' },
});

export class BuildMenu {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.mode = null; // null | {kind:'place', type} | {kind:'sell'} | {kind:'repair'}
    this.buttons = []; // {kind:'build'|'unit'|'tool', type|mode, row, col, x, y, w, h, enabled, text}

    this.panel = scene.add.graphics();
    ctx.uiLayer.add(this.panel);
    this.ghost = scene.add.graphics();
    ctx.worldLayer.add(this.ghost);
    const addButton = (fields) => {
      const text = scene.add.text(0, 0, '', STYLE.FONT).setOrigin(0.5);
      ctx.uiLayer.add(text);
      this.buttons.push({ x: 0, y: 0, w: STYLE.BTN_W, h: STYLE.BTN_H, enabled: false, text, ...fields });
    };
    BUILD_ITEMS.forEach((type, col) => addButton({ kind: 'build', type, row: 0, col }));
    UNIT_ITEMS.forEach((item, col) => addButton({ kind: 'unit', type: item.type, label: item.label, row: 1, col }));
    for (const t of TOOLS) addButton({ kind: 'tool', mode: t.mode, label: t.label, row: t.row, col: BUILD_ITEMS.length });

    this.shift = scene.input.keyboard.addKey('SHIFT');
    this.onDown = (p) => this.pointerDown(p);
    scene.input.on('pointerdown', this.onDown);
    this.onEsc = () => this.cancelMode();
    scene.input.keyboard.on('keydown-ESC', this.onEsc);
  }

  get world() {
    return this.ctx.sim.world;
  }

  get me() {
    return this.world.countries[this.ctx.countryId];
  }

  /** Panel joyi (ekran pastida, o'rtada). */
  layout() {
    const cols = BUILD_ITEMS.length + 1;
    const width = cols * STYLE.BTN_W + (cols + 1) * STYLE.GAP;
    const height = 2 * STYLE.BTN_H + 3 * STYLE.GAP;
    const left = Math.round((this.scene.scale.width - width) / 2);
    const top = this.scene.scale.height - height - STYLE.MARGIN_BOTTOM;
    this.rect = { x: left, y: top, w: width, h: height };
    for (const b of this.buttons) {
      b.x = left + STYLE.GAP + b.col * (STYLE.BTN_W + STYLE.GAP);
      b.y = top + STYLE.GAP + b.row * (STYLE.BTN_H + STYLE.GAP);
    }
  }

  unitCost(type) {
    return getUnitStats(this.world, this.ctx.countryId, type).cost;
  }

  /** Shu turni chiqara oladigan, qurib bo'lingan, sotilmayotgan o'z binolarim. */
  producersOf(type) {
    return this.world.buildingsOf(this.ctx.countryId)
      .filter((b) => b.completed && b.hp > 0 && !b.selling && producesOf(this.world, b).includes(type));
  }

  hasBuilder() {
    return this.world.unitsOf(this.ctx.countryId).some((u) => u.type === 'builder' && u.hp > 0);
  }

  /** Bino tugmasi: holati va yozuvi (yopiq bo'lsa nima kerakligi). */
  buildState(type, me, builder) {
    const s = BUILDING_STATS[type];
    const lock = unlockProblem(this.world.entities.values(), this.ctx.countryId, type);
    // Shtab bitta: bor bo'lsa tugma yopiq; yo'q qilinsa quruvchi uni qayta quradi (qonun 03, 9-, 10-band)
    if (lock === REJECT.LIMIT_REACHED) return { enabled: false, label: `${BUILDING_NAMES[type]}\nbor` };
    if (lock === REJECT.NOT_UNLOCKED) {
      const need = s.requires.map((r) => BUILDING_NAMES[r]).join(', ');
      return { enabled: false, label: `${BUILDING_NAMES[type]}\nkerak: ${need}` };
    }
    if (!builder) return { enabled: false, label: `${BUILDING_NAMES[type]}\nquruvchi yo'q` };
    const power = s.power > 0 ? ` +${s.power}⚡` : s.power < 0 ? ` ${s.power}⚡` : '';
    return { enabled: me.money >= s.cost, label: `${BUILDING_NAMES[type]}\n${s.cost}${power}` };
  }

  /** Har kadr: tugmalar holati va joylash soyasi. */
  update() {
    const me = this.me;
    if (!me) return;
    this.layout();
    const g = this.panel;
    g.clear();
    if (!me.alive) {
      for (const b of this.buttons) b.text.setVisible(false);
      this.ghost.clear();
      return;
    }
    g.fillStyle(STYLE.PANEL_BG, STYLE.PANEL_ALPHA);
    g.fillRect(this.rect.x, this.rect.y, this.rect.w, this.rect.h);

    const builder = this.hasBuilder();
    for (const b of this.buttons) {
      let label;
      let active = false;
      if (b.kind === 'build') {
        const st = this.buildState(b.type, me, builder);
        b.enabled = st.enabled;
        label = st.label;
        active = this.mode?.kind === 'place' && this.mode.type === b.type;
      } else if (b.kind === 'unit') {
        const producers = this.producersOf(b.type);
        const queued = producers.reduce((s, x) => s + x.queue.filter((q) => q === b.type).length, 0);
        b.enabled = producers.length > 0;
        const name = b.label ?? me.config.special?.name ?? 'Maxsus';
        label = `${name}${queued ? ` (${queued})` : ''}\n${this.unitCost(b.type)}`;
      } else {
        b.enabled = b.mode !== 'repair' || builder;
        label = b.label;
        active = this.mode?.kind === b.mode;
      }
      const bg = active ? STYLE.BTN_ACTIVE : b.kind === 'tool' ? STYLE.BTN_TOOL : STYLE.BTN_BG;
      g.fillStyle(bg, b.enabled ? 1 : STYLE.BTN_DISABLED_ALPHA);
      g.fillRect(b.x, b.y, b.w, b.h);
      g.lineStyle(1, STYLE.BTN_BORDER, 1);
      g.strokeRect(b.x, b.y, b.w, b.h);
      if (b.text.text !== label) b.text.setText(label);
      b.text.setPosition(b.x + b.w / 2, b.y + b.h / 2).setAlpha(b.enabled ? 1 : STYLE.BTN_DISABLED_ALPHA).setVisible(true);
    }
    this.drawGhost();
  }

  /** Sichqoncha ostidagi dunyo nuqtasi. */
  pointerWorld() {
    const p = this.scene.input.activePointer;
    const cam = this.ctx.camera;
    if (cam?.toWorld) return cam.toWorld(p.x, p.y); // 3D kamera
    return this.scene.cameras.main.getWorldPoint(p.x, p.y);
  }

  /** Sichqoncha ostidagi plitka bo'yicha bino joyi (bino markazi kursorda). */
  ghostArea(type) {
    const wp = this.pointerWorld();
    const s = BUILDING_STATS[type];
    const tx = Math.floor(wp.x / TILE_SIZE) - Math.floor((s.w - 1) / 2);
    const ty = Math.floor(wp.y / TILE_SIZE) - Math.floor((s.h - 1) / 2);
    return { tx, ty, w: s.w, h: s.h };
  }

  /** Joy yaroqlimi (oldindan ko'rsatish uchun; haqiqiy qarorni simulyatsiya qiladi). */
  canPlace(type, area) {
    const map = { grid: this.world.grid, fog: this.world.vision?.[this.ctx.countryId] ?? null, supplies: this.world.supplies };
    return placementProblem(map, type, area.tx, area.ty) === null && this.me.money >= BUILDING_STATS[type].cost;
  }

  /** Sichqoncha ostidagi o'z binom (sotish/ta'mir uchun). */
  ownBuildingAtPointer() {
    const wp = this.pointerWorld();
    const tx = Math.floor(wp.x / TILE_SIZE);
    const ty = Math.floor(wp.y / TILE_SIZE);
    const id = this.world.grid.occupantAt(tx, ty);
    const b = id > 0 ? this.world.entities.get(id) : null;
    return b && b.owner === this.ctx.countryId && b.hp > 0 ? b : null;
  }

  drawGhost() {
    const g = this.ghost;
    g.clear();
    if (!this.mode) return;
    if (this.mode.kind === 'place') {
      const a = this.ghostArea(this.mode.type);
      const color = this.canPlace(this.mode.type, a) ? STYLE.GHOST_OK : STYLE.GHOST_BAD;
      g.fillStyle(color, STYLE.GHOST_ALPHA);
      g.fillRect(a.tx * TILE_SIZE, a.ty * TILE_SIZE, a.w * TILE_SIZE, a.h * TILE_SIZE);
      g.lineStyle(2, color, 1);
      g.strokeRect(a.tx * TILE_SIZE, a.ty * TILE_SIZE, a.w * TILE_SIZE, a.h * TILE_SIZE);
      return;
    }
    const b = this.ownBuildingAtPointer();
    if (!b) return;
    g.lineStyle(3, STYLE.TARGET, 1);
    g.strokeRect(b.tx * TILE_SIZE, b.ty * TILE_SIZE, b.w * TILE_SIZE, b.h * TILE_SIZE);
  }

  buttonAt(x, y) {
    return this.buttons.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) ?? null;
  }

  pointerDown(p) {
    if (!this.me?.alive) return;
    const btn = this.buttonAt(p.x, p.y);
    if (btn) {
      this.pressButton(btn, p.rightButtonDown());
      return;
    }
    if (!this.mode) return;
    if (p.rightButtonDown()) {
      this.cancelMode();
      return;
    }
    const issue = (cmd) => this.ctx.sim.issueCommand(this.ctx.countryId, cmd);
    if (this.mode.kind === 'place') {
      const a = this.ghostArea(this.mode.type);
      issue({ type: COMMANDS.BUILD, buildingType: this.mode.type, tx: a.tx, ty: a.ty });
    } else {
      const b = this.ownBuildingAtPointer();
      if (!b) return;
      issue({ type: this.mode.kind === 'sell' ? COMMANDS.SELL : COMMANDS.REPAIR, buildingId: b.id });
    }
    // Shift bosilgan bo'lsa — rejim saqlanadi (devor qatorini tez qurish, bir nechta binoni sotish)
    if (!this.shift.isDown) this.mode = null;
  }

  pressButton(btn, right) {
    if (btn.kind === 'build') {
      const same = this.mode?.kind === 'place' && this.mode.type === btn.type;
      this.mode = same || !btn.enabled ? null : { kind: 'place', type: btn.type };
    } else if (btn.kind === 'tool') {
      this.mode = this.mode?.kind === btn.mode || !btn.enabled ? null : { kind: btn.mode };
    } else if (right) {
      this.cancelUnit(btn.type);
    } else if (btn.enabled) {
      this.orderUnit(btn.type);
    }
  }

  /** Buyurtma: navbati eng qisqa binoga. */
  orderUnit(type) {
    const b = this.producersOf(type).sort((x, y) => x.queue.length - y.queue.length || x.id - y.id)[0];
    if (b) this.ctx.sim.issueCommand(this.ctx.countryId, { type: COMMANDS.PRODUCE, buildingId: b.id, unitType: type });
  }

  /** Bekor qilish: shu tur turgan, navbati eng uzun binoda — shu turning oxirgisi (CANCEL index bilan). */
  cancelUnit(type) {
    const b = this.producersOf(type)
      .filter((x) => x.queue.includes(type))
      .sort((x, y) => y.queue.length - x.queue.length || x.id - y.id)[0];
    if (b) this.ctx.sim.issueCommand(this.ctx.countryId, { type: COMMANDS.CANCEL, buildingId: b.id, index: b.queue.lastIndexOf(type) });
  }

  cancelMode() {
    this.mode = null;
    this.ghost.clear();
  }

  /** Ekran nuqtasi panel ustidami. Rejim yoqilganda butun ekran panelniki (Selection bosishni olmaydi). */
  containsPoint(x, y) {
    if (this.mode) return true;
    const r = this.rect;
    return Boolean(r) && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  }

  destroy() {
    this.scene.input.off('pointerdown', this.onDown);
    this.scene.input.keyboard.off('keydown-ESC', this.onEsc);
    for (const b of this.buttons) b.text.destroy();
    this.panel.destroy();
    this.ghost.destroy();
  }
}
