// BuildMenu.js — pastki panel: bino qurish (joy tanlash), birlik buyurtmasi, sotish va ta'mir
// (yadro ko'rinishi; qonun 04-interfeys, 01 va 03 — Q2). Buyruqlar faqat ctx.sim.issueCommand(ctx.countryId, cmd) orqali.
// Qoidani simulyatsiya tekshiradi — panel faqat oldindan ko'rsatadi (yashil/qizil soya, yopiq tugma va sababi),
// rad etilgan buyruq sababini HUD yozadi. Bino eng yaqin bo'sh quruvchiga beriladi (BUILD builderId'siz).
import { CommandPreview, placeOrders } from './ui/germanCommand.js';
import { arsenalAt } from '../sim/core/arsenal.js';
import { BUILDING_TYPES, BUILDING_STATS, TILE_SIZE, TICKS_PER_SECOND, UPGRADES, CAPTURE_RESEARCH } from '../sim/core/constants.js';
import { COMMANDS, REJECT } from '../sim/core/Commands.js';
import { missingUnitRequirement, placementProblem, unlockProblem, producesOf } from '../sim/economy/Building.js';
import { getUnitStats } from '../sim/units/unitTypes.js';
import { unitLockReason } from './ui/lockReason.js';
import { MIL, MIL_TEXT, plate, headerStrip, buttonPlate, stencil } from './ui/military.js';

export const BUILDING_NAMES = Object.freeze({
  hq: 'Shtab', powerPlant: 'Stansiya', barracks: 'Kazarma', supplyCenter: "Ta'minot", factory: 'Zavod', tower: 'Minora', wall: 'Devor', port: 'Port', techCenter: 'Tex. markaz', incomeBuilding: 'Daromad', superweapon: 'Strategik', airfield: 'Aerodrom',
});
const BUILD_ITEMS = BUILDING_TYPES;
const UNIT_ITEMS = Object.freeze([
  { type: 'builder', label: 'Quruvchi' },
  { type: 'collector', label: "Yig'uvchi" },
  { type: 'infantry', label: 'Piyoda' },
  { type: 'rocket', label: 'Raketachi' },
  { type: 'tank', label: 'Tank' },
  { type: 'artillery', label: 'Artilleriya' },
  { type: 'special', label: null }, // nomi config.special.name dan
  { type: 'ship', label: 'Kema' },
]);
// Bino ustida bajariladigan amallar: tugma bosiladi, keyin o'z binosi tanlanadi
const UPGRADE_NAMES = {
  capture: 'Egallash', boost: 'Stansiya +5', ammunition: 'Kuchli o‘q +25%',
  training: 'Tajriba ×2', composite: 'Zirh · zarar −20%', mines: 'Minalar',
};
/** Hamma davlatga umumiy bo'limlar (#73, #79): havo kuchlari (Aerodrom), PVO va suv osti kemasi. */
const COMMON_PAGES = Object.freeze([
  ['Havo', ['fighter', 'attackJet', 'helicopter', 'drone'], 'Aerodrom'],
  ['PVO · Suv', ['zenit', 'submarine'], null],
]);
/** Umumiy birliklarning standart nomlari (davlat config.unitNames bermasa). */
export const COMMON_UNIT_NAMES = Object.freeze({
  zenit: 'Zenit', fighter: 'Qiruvchi', attackJet: 'Zarbdor samolyot', helicopter: 'Vertolyot', drone: 'Dron', submarine: 'Suv osti kemasi',
});
const PLANT_NAMES = Object.freeze({ zenit: 'Zavod', submarine: 'Port' });
const TOOLS = Object.freeze([
  { mode: 'repair', label: "Ta'mir", row: 0 },
  { mode: 'sell', label: 'Sotish', row: 1 },
]);

/** Panel uslubi (ekran pikseli; ranglar — ui/military.js). */
const STYLE = Object.freeze({
  BTN_W: 80,
  BTN_H: 42,
  GAP: 6,
  HEAD_H: 22, // panel sarlavhasi tasmasi
  LABEL_W: 26, // chapda qator nomi (tik yozuv)
  MARGIN_BOTTOM: 10,
  GHOST_OK: MIL.GREEN,
  GHOST_BAD: MIL.RED,
  GHOST_ALPHA: 0.35,
  TARGET: MIL.AMBER, // sotish/ta'mir uchun tanlanadigan bino
  FONT: { ...MIL_TEXT.SMALL_BTN, fontSize: '12px', lineSpacing: 1 },
  ROW_LABELS: ['BINO', 'ASKAR', 'ILM'],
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
    this.title = scene.add.text(0, 0, stencil('Qurilish va ishlab chiqarish'), { ...MIL_TEXT.HEAD, fontSize: '14px' }).setOrigin(0, 0.5);
    ctx.uiLayer.add(this.title);
    this.hint = scene.add.text(0, 0, '', { ...MIL_TEXT.LABEL, fontFamily: MIL.FONT_MONO, fontSize: '11px' }).setOrigin(1, 0.5);
    ctx.uiLayer.add(this.hint);
    this.rowLabels = STYLE.ROW_LABELS.map((label) => {
      const t = scene.add.text(0, 0, label, { ...MIL_TEXT.LABEL, fontFamily: MIL.FONT_TEXT, fontSize: '10px', fontStyle: 'bold', color: MIL.TEXT_DIM })
        .setOrigin(0.5).setAngle(-90);
      ctx.uiLayer.add(t);
      return t;
    });
    this.ghost = scene.add.graphics();
    ctx.worldLayer.add(this.ghost);
    const addButton = (fields) => {
      const text = scene.add.text(0, 0, '', STYLE.FONT).setOrigin(0.5);
      ctx.uiLayer.add(text);
      this.buttons.push({ x: 0, y: 0, w: STYLE.BTN_W, h: STYLE.BTN_H, enabled: false, text, ...fields });
    };
    BUILD_ITEMS.forEach((type, col) => addButton({ kind: 'build', type, row: 0, col }));
    UNIT_ITEMS.forEach((item, col) => addButton({ kind: 'unit', type: item.type, label: item.label, row: 1, col }));
    // Buyruq paneli hamma davlatga (Sardor #74, Salohiddin #79; o'qituvchi qarori 2026-12-19). Avval faqat Germaniyada edi.
    this.aviation = Boolean(ctx.countryId);
    this.german = ctx.countryId === 'germany';
    if (this.aviation) {
      this.arsenalPage = 0;
      const pages = this.german ? [
        ['Germaniya', ['gepard', 'ch53', 'typhoon', 'sachsen']],
        ['Quruqlik', [...arsenalAt('factory'), 'zenit'], 'Zavod'],
        ['Suv', [...arsenalAt('port'), 'submarine'], 'Port'],
        ['Havo', [...arsenalAt('techCenter'), 'fighter', 'attackJet', 'helicopter', 'drone']],
      ] : COMMON_PAGES;
      pages.forEach(([label, types, site], page) => {
        addButton({ kind: 'page', label, page, row: 3, col: page });
        const span = 7 / types.length;
        types.forEach((type, i) => {
          const plant = site ?? PLANT_NAMES[type] ?? (this.german ? ['Zavod', 'Aviazavod', 'Aviazavod', 'Port'][i] ?? 'Aviazavod' : 'Aerodrom');
          addButton({ kind: 'unit', type, plant: this.german && COMMON_PAGES[0][1].includes(type) ? 'Aerodrom' : plant, page, span, row: 3, col: 4 + span * i });
        });
      });
    }
    addButton({ kind: 'toggle', col: 8, row: 1 });
    addButton({ kind: 'cancelResearch', col: 9, row: 1 });
    this.showResearch = false;
    Object.keys(UPGRADES).forEach((type, i) => addButton({ kind: 'research', type, col: i * 2, row: 2 }));
    for (const t of TOOLS) addButton({ kind: 'tool', mode: t.mode, label: t.label, row: t.row, col: BUILD_ITEMS.length });

    if (this.aviation) {
      this.preview = new CommandPreview(scene, ctx);

    }
    this.shift = scene.input.keyboard.addKey('SHIFT');
    this.onDown = (p) => this.pointerDown(p);
    scene.input.on('pointerdown', this.onDown);
    // Sensorli ekran: bino joyi barmoq bilan ko'rsatiladi, "Qurish" tugmasi bilan qo'yiladi (qonun 04, 16-band)
    this.touchAnchor = null; // {x, y} — xarita px
    this.onMove = (p) => this.pointerMove(p);
    scene.input.on('pointermove', this.onMove);
    this.onEsc = () => { if (!this.mode) this.showResearch = false; this.cancelMode(); };
    scene.input.keyboard.on('keydown-ESC', this.onEsc);
  }

  get world() {
    return this.ctx.sim.world;
  }

  /** Bino yoki birlik nomi (panel kartalari va holat paneli uchun). */
  nameOf(type) {
    const cfg = this.me?.config;
    return cfg?.unitNames?.[type] ?? (type === 'special' ? cfg?.special?.name : null) ?? COMMON_UNIT_NAMES[type]
      ?? BUILDING_NAMES[type] ?? UNIT_ITEMS.find((i) => i.type === type)?.label ?? type;
  }

  get me() {
    return this.world.countries[this.ctx.countryId];
  }

  /** Panel joyi (ekran pastida, o'rtada). */
  layout() {
    const cols = BUILD_ITEMS.length + 1;
    if (this.aviation) {
      const { width, height } = this.scene.scale;
      this.rect = placeOrders(this, width, height, BUILD_ITEMS.length);
      return;
    }
    const available = this.scene.scale.width - STYLE.LABEL_W - (cols + 1) * STYLE.GAP - 8;
    const buttonWidth = Math.min(STYLE.BTN_W, Math.max(1, Math.floor(available / cols)));
    const width = STYLE.LABEL_W + cols * buttonWidth + (cols + 1) * STYLE.GAP;
    const rows = 2 + Number(this.showResearch) + Number(this.aviation);
    const height = STYLE.HEAD_H + rows * STYLE.BTN_H + (rows + 1) * STYLE.GAP;
    const left = Math.round((this.scene.scale.width - width) / 2);
    const top = this.scene.scale.height - height - STYLE.MARGIN_BOTTOM;
    this.rect = { x: left, y: top, w: width, h: height };
    for (const b of this.buttons) {
      b.hidden = (b.row === 2 && !this.showResearch) || (b.plant && b.page !== this.arsenalPage);
      const span = b.span ?? (b.kind === 'research' ? 2 : 1);
      b.w = buttonWidth * span + STYLE.GAP * (span - 1);
      b.x = left + STYLE.LABEL_W + STYLE.GAP + b.col * (buttonWidth + STYLE.GAP);
      const row = b.row === 3 ? rows - 1 : this.showResearch ? (b.row + 1) % 3 : b.row;
      b.y = top + STYLE.HEAD_H + STYLE.GAP + row * (STYLE.BTN_H + STYLE.GAP);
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
    if (lock === REJECT.LIMIT_REACHED) return { enabled: false, label: `${BUILDING_NAMES[type]}\nbor`, reason: 'Allaqachon bor' };
    if (lock === REJECT.NOT_UNLOCKED) {
      const need = s.requires.map((r) => BUILDING_NAMES[r]).join(', ');
      return { enabled: false, label: `${BUILDING_NAMES[type]}\nkerak: ${need}`, reason: 'Kerak: ' + need };
    }
    if (!builder) return { enabled: false, label: `${BUILDING_NAMES[type]}\nquruvchi yo'q`, reason: "Quruvchi yo'q" };
    const power = s.power > 0 ? ` +${s.power}⚡` : s.power < 0 ? ` ${s.power}⚡` : '';
    const rich = me.money >= s.cost;
    return { enabled: rich, label: `${BUILDING_NAMES[type]}\n${s.cost}${power}`, reason: rich ? null : 'Pul yetmaydi' };
  }

  /** Har kadr: tugmalar holati va joylash soyasi. */
  update() {
    const me = this.me;
    if (!me) return;
    this.layout();
    const g = this.panel;
    g.clear();
    if (!me.alive) {
      for (const b of this.buttons) {
        b.text.setVisible(false);
      }
      this.preview?.draw(this, me);
      for (const t of [this.title, this.hint, ...this.rowLabels]) t.setVisible(false);
      this.ghost.clear();
      return;
    }
    const r = this.rect;
    if (!this.aviation) {
      plate(g, r.x, r.y, r.w, r.h, { texture: true, rivets: false });
      headerStrip(g, r.x + 1, r.y + 1, r.w - 2, STYLE.HEAD_H - 2);
    }
    this.title.setVisible(true).setPosition(r.x + 16, r.y + STYLE.HEAD_H / 2);
    const hint = this.mode?.kind === 'place' ? 'CHAP — QO\'YISH · ESC — BEKOR · SHIFT — YANA'
      : this.mode?.kind === 'boost' ? 'STANSIYANI TANLANG · ESC — BEKOR'
      : this.mode ? 'BINONI TANLANG · ESC — BEKOR'
      : me.research ? UPGRADE_NAMES[me.research.upgrade] + ' · ' + Math.ceil(me.research.remaining / TICKS_PER_SECOND) + ' s'
      : this.showResearch ? 'TADQIQOTNI TANLANG · ESC — YOPISH'
      : me.upgrades.has('capture') ? 'PIYODA · QUDUQQA O‘NG TUGMA'
      : 'Y · EGALLASH · KAZARMA · ' + CAPTURE_RESEARCH.cost + ' · ' + CAPTURE_RESEARCH.seconds + ' s';
    if (this.hint.text !== hint) this.hint.setText(hint);
    this.hint.setVisible(true).setPosition(r.x + r.w - 10, r.y + STYLE.HEAD_H / 2);
    // Chapdagi qator nomlari (tik), ostida ajratuvchi
    this.rowLabels.forEach((t, i) => {
      if (this.aviation || (i === 2 && !this.showResearch)) return t.setVisible(false);
      const row = this.showResearch ? (i + 1) % 3 : i;
      const ry = r.y + STYLE.HEAD_H + STYLE.GAP + row * (STYLE.BTN_H + STYLE.GAP);
      g.fillStyle(MIL.STEEL_DARK, 0.85);
      g.fillRect(r.x + 4, ry, STYLE.LABEL_W - 2, STYLE.BTN_H);
      g.fillStyle(MIL.AMBER, 0.8);
      g.fillRect(r.x + 4, ry, 2, STYLE.BTN_H);
      t.setVisible(true).setPosition(r.x + 4 + STYLE.LABEL_W / 2, ry + STYLE.BTN_H / 2);
    });
    const pointer = this.scene.input.activePointer;

    const builder = this.hasBuilder();
    const buildings = this.world.buildingsOf(me.id);
    for (const b of this.buttons) {
      if (b.hidden) {
        b.text.setVisible(false);
        continue;
      }
      let label;
      let active = false;
      if (b.kind === 'page') {
        label = b.label;
        b.enabled = true;
        active = b.page === this.arsenalPage;
      } else if (b.kind === 'toggle') {
        label = this.showResearch ? 'Yopish' : 'Tadqiqot';
        b.enabled = true;
        active = this.showResearch;
      } else if (b.kind === 'cancelResearch') {
        b.enabled = Boolean(me.research);
        label = me.research ? 'Bekor qilish\n+' + UPGRADES[me.research.upgrade].cost : 'Tadqiqot\nyo‘q';
      } else if (b.kind === 'research') {
        const spec = UPGRADES[b.type];
        const site = buildings.find(site => this.canResearchAt(site, b.type));
        const done = me.upgrades.has(b.type);
        active = me.research?.upgrade === b.type || (b.type === 'boost' && this.mode?.kind === 'boost');
        b.enabled = !done && !me.research && Boolean(site) && me.money >= spec.cost;
        b.reason = done ? 'Tadqiqot tugagan' : !site ? 'Kerak: ' + BUILDING_NAMES[spec.building]
          : me.research ? 'Boshqa tadqiqot ketyapti' : me.money < spec.cost ? 'Pul yetmaydi' : null;
        const detail = done ? 'Tayyor' : me.research?.upgrade === b.type
          ? Math.ceil(me.research.remaining / TICKS_PER_SECOND) + ' s'
          : !site ? 'Kerak: ' + BUILDING_NAMES[spec.building] : spec.cost + ' · ' + spec.seconds + ' s';
        label = UPGRADE_NAMES[b.type] + '\n' + detail;
      } else if (b.kind === 'build') {
        const st = this.buildState(b.type, me, builder);
        b.enabled = st.enabled;
        b.reason = st.reason && this.german ? st.reason.replace('Tex. markaz', 'Aviazavod') : st.reason;
        if (this.aviation) {
          const site = buildings.find(site => site.type === b.type && !site.completed && !site.selling);
          b.progress = site?.buildProgress;
          b.cost = BUILDING_STATS[b.type].cost;
        }
        label = this.german ? st.label.replace('Tex. markaz', 'Aviazavod') : st.label;
        active = this.mode?.kind === 'place' && this.mode.type === b.type;
      } else if (b.kind === 'unit') {
        const producers = this.producersOf(b.type);
        const queued = producers.reduce((s, x) => s + x.queue.filter((q) => q === b.type).length, 0);
        if (this.aviation) {
          const stats = getUnitStats(this.world, me.id, b.type);
          b.cost = stats.cost;
          b.queued = queued;
          const producing = producers.find(site => site.queue[0] === b.type);
          b.progress = producing ? producing.produceProgress / Math.max(1, Math.round(stats.buildTime * TICKS_PER_SECOND)) : undefined;
        }
        const missing = missingUnitRequirement(buildings, me.id, b.type);
        b.enabled = producers.length > 0 && !missing;
        b.reason = b.enabled ? null
          : unitLockReason(this.world, me.id, b.type, { plant: b.plant, missing, names: BUILDING_NAMES, aviation: this.german });
        const name = me.config.unitNames?.[b.type] ?? COMMON_UNIT_NAMES[b.type] ?? b.label ?? me.config.special?.name ?? 'Maxsus';
        label = `${name}${queued ? ` (${queued})` : ''}\n${this.unitCost(b.type)}`;
        if (b.plant) label += ' / ' + b.plant + (b.type === 'ford' ? ' + F-35' : '');
        if (missing) label = name + '\nkerak: ' + (this.german && missing === 'techCenter' ? 'Aviazavod' : BUILDING_NAMES[missing]);
      } else {
        b.enabled = b.mode !== 'repair' || builder;
        label = b.label;
        active = this.mode?.kind === b.mode;
      }
      const hover = b.enabled && pointer.x >= b.x && pointer.x < b.x + b.w && pointer.y >= b.y && pointer.y < b.y + b.h;
      let state = b.kind === 'tool' ? 'tool' : 'normal';
      if (hover) state = 'hover';
      if (!b.enabled) state = 'disabled';
      if (active) state = 'active';
      // Asbob tugmalari (ta'mir, sotish) — pastda sariq chiziq; qolganlari oddiy plita
      if (this.aviation) {
        b.state = state;
        b.description = label;
        b.text.setVisible(false);
        continue;
      }
      buttonPlate(g, b.x, b.y, b.w, b.h, state, b.kind === 'tool' ? MIL.AMBER : null);
      if (b.text.text !== label) b.text.setText(label);
      b.text.setScale(Math.min(1, Math.max(1, b.w - 6) / Math.max(1, b.text.width)));
      b.text.setPosition(b.x + b.w / 2, b.y + b.h / 2).setVisible(true)
        .setColor(!b.enabled ? MIL.TEXT_DIM : active ? '#fff3cf' : MIL.TEXT).setAlpha(b.enabled ? 1 : 0.75);
    }
    if (this.preview) {
      this.title.setVisible(false);
      this.hint.setVisible(false);
      this.preview.draw(this, me, pointer);
    }
    this.drawGhost();
  }

  /** Sichqoncha ostidagi dunyo nuqtasi. */
  pointerWorld() {
    if (this.touchAnchor && this.mode?.kind === 'place') return this.touchAnchor; // barmoq qo'ygan joy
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
    if (!b || (this.mode.kind === 'boost' && !this.canResearchAt(b, 'boost'))) return;
    g.lineStyle(3, STYLE.TARGET, 1);
    g.strokeRect(b.tx * TILE_SIZE, b.ty * TILE_SIZE, b.w * TILE_SIZE, b.h * TILE_SIZE);
  }

  buttonAt(x, y) {
    return this.buttons.find((b) => !b.hidden && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) ?? null;
  }

  /** Ekran nuqtasi → xarita px. */
  screenToWorld(x, y) {
    const cam = this.ctx.camera;
    if (cam?.toWorld) return cam.toWorld(x, y);
    return this.scene.cameras.main.getWorldPoint(x, y);
  }

  /** Shift (klaviatura) yoki sensorli ekrandagi "Navbat" tugmasi: rejim saqlanadi. */
  get repeatHeld() {
    return Boolean(this.shift.isDown || this.ctx.touch?.mods.has('SHIFT'));
  }

  /** Barmoq bilan joy tanlash: bitta barmoq sudralsa soya ergashadi (ikki barmoq — kamera, TouchControls). */
  pointerMove(p) {
    if (!p.wasTouch || !p.isDown || this.mode?.kind !== 'place' || !this.touchAnchor) return;
    if ((this.ctx.touch?.touchCount ?? 1) !== 1 || this.panelContains(p.x, p.y)) return;
    this.touchAnchor = this.screenToWorld(p.x, p.y);
  }

  /** Sensorli ekran: soya turgan joyga binoni qo'yish ("Qurish" tugmasi). */
  placeAtAnchor() {
    if (this.mode?.kind !== 'place') return;
    const a = this.ghostArea(this.mode.type);
    this.ctx.sim.issueCommand(this.ctx.countryId, { type: COMMANDS.BUILD, buildingType: this.mode.type, tx: a.tx, ty: a.ty });
    if (!this.repeatHeld) this.cancelMode();
  }

  pointerDown(p) {
    if (!this.me?.alive) return;
    if (this.preview?.press(p.x, p.y, p.rightButtonDown())) return;
    const btn = this.buttonAt(p.x, p.y);
    if (btn) {
      this.pressButton(btn, p.rightButtonDown());
      // Barmoq bilan bino tanlandi: soya ekran o'rtasida paydo bo'ladi, keyin barmoq bilan suriladi
      if (p.wasTouch && this.mode?.kind === 'place') {
        const { width, height } = this.scene.scale;
        this.touchAnchor = this.screenToWorld(width / 2, (this.rect?.y ?? height) / 2);
      }
      return;
    }
    if (!this.mode) return;
    if (this.preview && p.y >= this.rect.y && !p.rightButtonDown()) return;
    if (p.rightButtonDown()) {
      this.cancelMode();
      return;
    }
    const issue = (cmd) => this.ctx.sim.issueCommand(this.ctx.countryId, cmd);
    if (this.mode.kind === 'place') {
      if (p.wasTouch) {
        // Barmoq bosilgan joyga soya ko'chadi; qurish — "Qurish" tugmasi (tasodifan qo'yib yubormaslik uchun)
        if ((this.ctx.touch?.touchCount ?? 1) === 1) this.touchAnchor = this.screenToWorld(p.x, p.y);
        return;
      }
      const a = this.ghostArea(this.mode.type);
      issue({ type: COMMANDS.BUILD, buildingType: this.mode.type, tx: a.tx, ty: a.ty });
    } else {
      const b = this.ownBuildingAtPointer();
      if (!b) return;
      if (this.mode.kind === 'boost') {
        if (!this.canResearchAt(b, 'boost')) return;
        issue({ type: COMMANDS.RESEARCH, buildingId: b.id, upgrade: 'boost' });
        this.cancelMode();
        return;
      }
      issue({ type: this.mode.kind === 'sell' ? COMMANDS.SELL : COMMANDS.REPAIR, buildingId: b.id });
    }
    // Shift bosilgan bo'lsa — rejim saqlanadi (devor qatorini tez qurish, bir nechta binoni sotish)
    if (!this.repeatHeld) this.mode = null;
  }

  canResearchAt(b, type) {
    const spec = UPGRADES[type];
    return b?.owner === this.ctx.countryId && b.type === spec.building && b.completed && !b.selling && b.hp > 0 &&
      (!spec.local || !b.upgrades?.has(type));
  }

  pressButton(btn, right) {
    if (btn.kind === 'page') {
      this.cancelMode();
      this.arsenalPage = btn.page;
      this.layout();
    } else if (btn.kind === 'toggle') {
      this.cancelMode();
      this.showResearch = !this.showResearch;
    } else if (btn.kind === 'cancelResearch') {
      const job = this.me.research;
      if (job && !right) this.ctx.sim.issueCommand(this.me.id, {
        type: COMMANDS.CANCEL_RESEARCH, buildingId: job.buildingId, upgrade: job.upgrade,
      });
    } else if (btn.kind === 'research') {
      if (!btn.enabled || right) return;
      this.cancelMode();
      if (btn.type === 'boost') {
        this.mode = { kind: 'boost' };
        return;
      }
      const b = this.world.buildingsOf(this.me.id).find(site => this.canResearchAt(site, btn.type));
      if (b) this.ctx.sim.issueCommand(this.me.id, { type: COMMANDS.RESEARCH, buildingId: b.id, upgrade: btn.type });
    } else if (btn.kind === 'build') {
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
    this.touchAnchor = null;
    this.ghost.clear();
  }

  /** Ekran nuqtasi panelning o'zi ustidami (rejimdan qat'i nazar). */
  panelContains(x, y) {
    const r = this.rect;
    return Boolean(r) && x >= r.x && x < r.x + r.w + (r.preview ?? 0) && y >= r.y && y < r.y + r.h;
  }

  /** Ekran nuqtasi panel ustidami. Rejim yoqilganda butun ekran panelniki (Selection bosishni olmaydi). */
  containsPoint(x, y) {
    if (this.mode) return true;
    return this.panelContains(x, y);
  }

  destroy() {
    this.scene.input.off('pointerdown', this.onDown);
    this.scene.input.off('pointermove', this.onMove);
    this.scene.input.keyboard.off('keydown-ESC', this.onEsc);
    this.preview?.destroy();
    for (const b of this.buttons) {
      b.text.destroy();
    }
    for (const t of [this.title, this.hint, ...this.rowLabels]) t.destroy();
    this.panel.destroy();
    this.ghost.destroy();
  }
}
