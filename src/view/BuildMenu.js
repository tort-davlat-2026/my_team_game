// BuildMenu.js — pastki panel: bino qurish (joyni tanlash) va birlik buyurtmasi (yadro ko'rinishi; qonun 04-interfeys).
// Buyruqlar faqat ctx.sim.issueCommand(ctx.countryId, cmd) orqali. Qoidani simulyatsiya tekshiradi —
// panel faqat oldindan ko'rsatadi (yashil/qizil soya), rad etilgan buyruq sababini HUD yozadi.
import { BUILDING_STATS, TILE_SIZE } from '../sim/core/constants.js';
import { COMMANDS } from '../sim/core/Commands.js';
import { isInTerritory, producesOf } from '../sim/economy/Building.js';
import { getUnitStats } from '../sim/units/unitTypes.js';

const BUILD_ITEMS = Object.freeze([
  { type: 'barracks', label: 'Kazarma' },
  { type: 'factory', label: 'Zavod' },
  { type: 'tower', label: 'Minora' },
  { type: 'wall', label: 'Devor' },
]);
const UNIT_ITEMS = Object.freeze([
  { type: 'infantry', label: 'Piyoda' },
  { type: 'tank', label: 'Tank' },
  { type: 'artillery', label: 'Artilleriya' },
  { type: 'special', label: null }, // nomi config.special.name dan
]);

/** Panel uslubi (ekran pikseli). */
const STYLE = Object.freeze({
  BTN_W: 104,
  BTN_H: 40,
  GAP: 6,
  MARGIN_BOTTOM: 10,
  PANEL_BG: 0x0b1220,
  PANEL_ALPHA: 0.85,
  BTN_BG: 0x1f2937,
  BTN_ACTIVE: 0x2563eb,
  BTN_DISABLED_ALPHA: 0.4,
  BTN_BORDER: 0x374151,
  GHOST_OK: 0x22c55e,
  GHOST_BAD: 0xef4444,
  GHOST_ALPHA: 0.35,
  FONT: { fontFamily: 'sans-serif', fontSize: '13px', color: '#e5e7eb', align: 'center' },
});

export class BuildMenu {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.placing = null; // joylanayotgan bino turi yoki null
    this.buttons = []; // {kind:'build'|'unit', type, x, y, w, h, enabled, text}

    this.panel = scene.add.graphics();
    ctx.uiLayer.add(this.panel);
    this.ghost = scene.add.graphics();
    ctx.worldLayer.add(this.ghost);
    for (const [row, items, kind] of [[0, BUILD_ITEMS, 'build'], [1, UNIT_ITEMS, 'unit']]) {
      items.forEach((item, i) => {
        const text = scene.add.text(0, 0, '', STYLE.FONT).setOrigin(0.5);
        ctx.uiLayer.add(text);
        this.buttons.push({ kind, type: item.type, label: item.label, row, col: i, x: 0, y: 0, w: STYLE.BTN_W, h: STYLE.BTN_H, enabled: false, text });
      });
    }

    this.shift = scene.input.keyboard.addKey('SHIFT');
    this.onDown = (p) => this.pointerDown(p);
    scene.input.on('pointerdown', this.onDown);
    this.onEsc = () => this.cancelPlacing();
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
    const cols = Math.max(BUILD_ITEMS.length, UNIT_ITEMS.length);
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

  /** Shu turni chiqara oladigan, qurib bo'lingan o'z binolarim. */
  producersOf(type) {
    return this.world.buildingsOf(this.ctx.countryId)
      .filter((b) => b.completed && b.hp > 0 && producesOf(this.world, b).includes(type));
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

    for (const b of this.buttons) {
      let label;
      let cost;
      if (b.kind === 'build') {
        cost = BUILDING_STATS[b.type].cost;
        b.enabled = me.money >= cost;
        label = `${b.label}\n${cost}`;
      } else {
        const producers = this.producersOf(b.type);
        cost = this.unitCost(b.type);
        const queued = producers.reduce((s, x) => s + x.queue.filter((q) => q === b.type).length, 0);
        b.enabled = producers.length > 0;
        const name = b.label ?? me.config.special?.name ?? 'Maxsus';
        label = `${name}${queued ? ` (${queued})` : ''}\n${cost}`;
      }
      const active = this.placing === b.type;
      g.fillStyle(active ? STYLE.BTN_ACTIVE : STYLE.BTN_BG, b.enabled ? 1 : STYLE.BTN_DISABLED_ALPHA);
      g.fillRect(b.x, b.y, b.w, b.h);
      g.lineStyle(1, STYLE.BTN_BORDER, 1);
      g.strokeRect(b.x, b.y, b.w, b.h);
      if (b.text.text !== label) b.text.setText(label);
      b.text.setPosition(b.x + b.w / 2, b.y + b.h / 2).setAlpha(b.enabled ? 1 : STYLE.BTN_DISABLED_ALPHA).setVisible(true);
    }
    this.drawGhost();
  }

  /** Sichqoncha ostidagi plitka bo'yicha bino joyi (bino markazi kursorda). */
  ghostArea() {
    const p = this.scene.input.activePointer;
    const wp = this.scene.cameras.main.getWorldPoint(p.x, p.y);
    const s = BUILDING_STATS[this.placing];
    const tx = Math.floor(wp.x / TILE_SIZE) - Math.floor((s.w - 1) / 2);
    const ty = Math.floor(wp.y / TILE_SIZE) - Math.floor((s.h - 1) / 2);
    return { tx, ty, w: s.w, h: s.h };
  }

  /** Joy yaroqlimi (oldindan ko'rsatish uchun; haqiqiy qarorni simulyatsiya qiladi). */
  canPlace(area) {
    const grid = this.world.grid;
    if (!grid.inBounds(area.tx, area.ty) || !grid.inBounds(area.tx + area.w - 1, area.ty + area.h - 1)) return false;
    if (!grid.isAreaFree(area.tx, area.ty, area.w, area.h)) return false;
    if (this.me.money < BUILDING_STATS[this.placing].cost) return false;
    return isInTerritory(this.world.entities.values(), this.ctx.countryId, area);
  }

  drawGhost() {
    const g = this.ghost;
    g.clear();
    if (!this.placing) return;
    const a = this.ghostArea();
    const color = this.canPlace(a) ? STYLE.GHOST_OK : STYLE.GHOST_BAD;
    g.fillStyle(color, STYLE.GHOST_ALPHA);
    g.fillRect(a.tx * TILE_SIZE, a.ty * TILE_SIZE, a.w * TILE_SIZE, a.h * TILE_SIZE);
    g.lineStyle(2, color, 1);
    g.strokeRect(a.tx * TILE_SIZE, a.ty * TILE_SIZE, a.w * TILE_SIZE, a.h * TILE_SIZE);
  }

  buttonAt(x, y) {
    return this.buttons.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) ?? null;
  }

  pointerDown(p) {
    if (!this.me?.alive) return;
    const btn = this.buttonAt(p.x, p.y);
    if (btn) {
      if (btn.kind === 'build') {
        this.placing = this.placing === btn.type || !btn.enabled ? null : btn.type;
      } else if (p.rightButtonDown()) {
        this.cancelUnit(btn.type);
      } else if (btn.enabled) {
        this.orderUnit(btn.type);
      }
      return;
    }
    if (!this.placing) return;
    if (p.rightButtonDown()) {
      this.cancelPlacing();
      return;
    }
    const a = this.ghostArea();
    this.ctx.sim.issueCommand(this.ctx.countryId, { type: COMMANDS.BUILD, buildingType: this.placing, tx: a.tx, ty: a.ty });
    // Shift bosilgan bo'lsa — yana qo'yish (devor qatorini tez qurish uchun)
    if (!this.shift.isDown) this.placing = null;
  }

  /** Buyurtma: navbati eng qisqa binoga. */
  orderUnit(type) {
    const b = this.producersOf(type).sort((x, y) => x.queue.length - y.queue.length || x.id - y.id)[0];
    if (b) this.ctx.sim.issueCommand(this.ctx.countryId, { type: COMMANDS.PRODUCE, buildingId: b.id, unitType: type });
  }

  /** Bekor qilish: oxirida shu tur turgan, navbati eng uzun bino (CANCEL oxirgisini olib tashlaydi). */
  cancelUnit(type) {
    const b = this.producersOf(type)
      .filter((x) => x.queue[x.queue.length - 1] === type)
      .sort((x, y) => y.queue.length - x.queue.length || x.id - y.id)[0];
    if (b) this.ctx.sim.issueCommand(this.ctx.countryId, { type: COMMANDS.CANCEL, buildingId: b.id });
  }

  cancelPlacing() {
    this.placing = null;
    this.ghost.clear();
  }

  /** Ekran nuqtasi panel ustidami. Bino joylanayotganda butun ekran panelniki (Selection bosishni olmaydi). */
  containsPoint(x, y) {
    if (this.placing) return true;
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
