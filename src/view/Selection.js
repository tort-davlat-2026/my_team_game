// Selection.js — HumanController: o'yinchi birliklarini sichqoncha va klaviatura bilan boshqaradi (egasi: Sardor).
// Buyruqlar FAQAT ctx.sim.issueCommand(ctx.countryId, cmd) orqali yuboriladi (CONTRACTS.md §10).
//
// Boshqaruv (kontrakt §10 jadvali):
//   Chap tugma           — birlikni tanlash; sudrab — ramka bilan tanlash; Shift — qo'shish/olib tashlash;
//                          ikki marta bosish — ekrandagi shu turdagi hamma o'z birliklari
//   O'ng tugma           — yerga: MOVE, dushmanga: ATTACK
//   F + chap tugma       — ATTACK_MOVE (yo'lda uchragan dushmanga hujum)
//   X                    — STOP
//   Shift+1..9 / 1..9    — guruhni saqlash / tanlash (ikki marta bossangiz kamera guruhga boradi)
//   Q                    — davlat qobiliyati (ABILITY) sichqoncha turgan joyga
//   Barmoq (telefon)     — TouchControls.js shu fayldagi usullarni chaqiradi (qonun 04, 16-band); bu yerda barmoq
//                          hodisalari (pointer.wasTouch) o'tkazib yuboriladi
import { COMMANDS } from '../sim/core/Commands.js';
import { TILE_SIZE, UNIT_TUNING, MAP_PX, VIEW, hasTag } from '../sim/core/constants.js';
import { garrisonProblem } from '../sim/units/Garrison.js';
import { visibleOnMap } from './visibility.js';

/** Faqat ko'rinish uchun o'lchamlar (o'yin qoidasi emas). */
const STYLE = Object.freeze({
  DRAG_MIN_PX: 6, // shundan kam sudralsa — oddiy bosish
  DOUBLE_CLICK_MS: 350, // ikki marta bosish oralig'i
  PICK_EXTRA_PX: 4, // birlikni bosish uchun radiusga qo'shimcha
  BOX_FILL: 0x22c55e,
  BOX_FILL_ALPHA: 0.12,
  BOX_LINE: 0x86efac,
  BOX_LINE_WIDTH: 1,
  MARKER_MS: 600, // buyruq belgisining yashash vaqti
  MARKER_RADIUS: 10,
  MARKER_MOVE: 0x22c55e,
  MARKER_ATTACK: 0xef4444,
  MARKER_ATTACK_MOVE: 0xf59e0b,
  MARKER_ABILITY: 0x38bdf8,
  MARKER_REPAIR: 0xfacc15, // quruvchi chala/shikastlangan binoga yuborildi
  RALLY_FLAG: 0x86efac, // tanlangan binoning yig'ilish nuqtasi bayroqchasi (qonun 04, 6-band)
  RALLY_FLAG_H: 14, // bayroq ustuni balandligi (piksel, dunyo)
  BUILDING_PICK_TILES: 0.5, // 3D da bino tomiga bosish yerda biroz orqaroqqa tushadi — maydon shuncha kengaytiriladi
  MARKER_LINE_WIDTH: 2,
});

const DIGIT_KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'ZERO']; // 0 — 10-guruh (#74)

import { activeAbility } from '../sim/economy/Abilities.js';
import { producesOf } from '../sim/economy/Building.js';
export class Selection {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx (countryId — o'yinchi davlati) */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    /** Tanlangan birliklar id'lari (HUD, BuildMenu, UnitRenderer o'qiydi). */
    this.selectedIds = [];
    /** Guruhlar: raqam → id'lar. */
    this.groups = new Map();
    this.drag = null; // {sx, sy, ex, ey} — ekran koordinatasi
    this.lastClick = { time: -Infinity, id: null };
    this.lastGroupKey = { time: -Infinity, n: 0 };
    this.markers = []; // {x, y, color, age}

    this.boxGfx = scene.add.graphics();
    ctx.uiLayer.add(this.boxGfx);
    this.markerGfx = scene.add.graphics();
    ctx.worldLayer.add(this.markerGfx);

    const kb = scene.input.keyboard;
    this.keys = kb.addKeys({ L: 'L', F: 'F', G: 'G', ALT: 'ALT', V: 'V', SHIFT: 'SHIFT', C: 'C' }); // C + o'ng — binoni egallash

    this.onPointerDown = (p) => this.pointerDown(p);
    this.onPointerMove = (p) => this.pointerMove(p);
    this.onPointerUp = (p) => this.pointerUp(p);
    scene.input.on('pointerdown', this.onPointerDown);
    scene.input.on('pointermove', this.onPointerMove);
    scene.input.on('pointerup', this.onPointerUp);

    this.keyHandlers = [];
    const onKey = (name, fn) => {
      kb.on(`keydown-${name}`, fn);
      this.keyHandlers.push([`keydown-${name}`, fn]);
    };
    onKey('Y', ev => {
      const me = this.world.countries[this.ctx.countryId];
      if (ev?.repeat || !me?.alive || me.research || me.upgrades.has('capture')) return;
      const b = this.world.buildingsOf(me.id).find(b => b.type === 'barracks' && b.completed && !b.selling && b.hp > 0);
      if (b) this.issue({ type: COMMANDS.RESEARCH, buildingId: b.id, upgrade: 'capture' });
    });
    onKey('B', () => this.nextBuilder());
    onKey('J', () => this.selectAircraft());
    onKey('P', () => this.scatter());
    onKey('U', () => this.unload());
    onKey('T', () => this.scene.hud?.jumpToHit());
    onKey('X', () => this.stop());
    onKey('H', () => this.hunt()); // ov (HUNT, qonun 02, 4-band)
    onKey('Q', () => this.ability());
    onKey('R', () => this.ability(COMMANDS.USE_POWER));
    DIGIT_KEYS.forEach((name, i) => onKey(name, (ev) => this.groupKey(i + 1, ev.shiftKey)));
  }

  // ---------- Yordamchilar ----------

  get world() {
    return this.ctx.sim.world;
  }

  /**
   * Tugma bosilganmi: klaviaturada yoki sensorli ekrandagi o'rnini bosuvchi tugmada (TouchControls.mods —
   * 'SHIFT' "Navbat", 'C' "Egallash"; qonun 04, 16-band).
   */
  held(name) {
    return Boolean(this.keys[name]?.isDown || this.ctx.touch?.mods.has(name));
  }

  /** Ekran nuqtasi → dunyo nuqtasi. 3D kamerada — yerga nur (Camera3D.toWorld), 2D da — Phaser kamerasi. */
  toWorld(sx, sy) {
    const cam = this.ctx.camera;
    if (cam?.toWorld) return cam.toWorld(sx, sy);
    return this.scene.cameras.main.getWorldPoint(sx, sy);
  }

  /** O'yinchining tirik birliklari. */
  myUnits() {
    const out = [];
    for (const e of this.world.entities.values()) {
      if (e.kind === 'unit' && e.owner === this.ctx.countryId && e.hp > 0 && !(e.garrisonId > 0)) out.push(e);
    }
    return out;
  }

  unitRadius(u) {
    return UNIT_TUNING.RADIUS_PX[u.archetype] ?? UNIT_TUNING.RADIUS_PX.infantry;
  }

  /** (x,y) nuqtadagi entity: avval birliklar (eng yaqini), keyin binolar. filter — qaysilari hisoblanadi. */
  entityAt(x, y, filter) {
    let best = null;
    let bestD = Infinity;
    for (const e of this.world.entities.values()) {
      if (e.kind !== 'unit' || e.hp <= 0 || e.garrisonId != null) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d <= this.unitRadius(e) + STYLE.PICK_EXTRA_PX && d < bestD && filter(e)) {
        best = e;
        bestD = d;
      }
    }
    if (best) return best;
    // O'z garnizonimizda askarni tanlaymiz, dushmannikida nishon binoning o'zi.
    const ruin = this.ruinAt(x, y);
    if (ruin && ruin.owner === this.ctx.countryId && ruin.garrison.length) {
      const soldier = this.world.entities.get(ruin.garrison[0]);
      if (soldier && filter(soldier)) return soldier;
    } else if (ruin?.owner && filter(ruin)) return ruin;
    for (const e of this.world.entities.values()) {
      if (e.kind !== 'building' || e.hp <= 0) continue;
      const bx = e.tx * TILE_SIZE;
      const by = e.ty * TILE_SIZE;
      if (x >= bx && x < bx + e.w * TILE_SIZE && y >= by && y < by + e.h * TILE_SIZE && filter(e)) return e;
    }
    return null;
  }

  isEnemyTarget(e) {
    // Tuman (CONTRACTS §5.3): tumandagi dushmanga ATTACK berilmaydi — u yerga oddiy MOVE ketadi
    return e.owner !== this.ctx.countryId && visibleOnMap(this.world, this.ctx.countryId, e);
  }

  /** Buyruq yuborish (faqat shu yo'l bilan). */
  issue(cmd) {
    return this.ctx.sim.issueCommand(this.ctx.countryId, cmd);
  }

  addMarker(x, y, color) {
    this.markers.push({ x, y, color, age: 0 });
  }

  setSelection(ids, additive) {
    this.inspectBuilding = null;
    if (!additive) {
      this.selectedIds = [...ids];
      return;
    }
    const set = new Set(this.selectedIds);
    for (const id of ids) set.add(id);
    this.selectedIds = [...set];
  }

  // ---------- Sichqoncha ----------

  pointerDown(p) {
    if (p.wasTouch) return; // barmoq imo-ishoralarini TouchControls o'qiydi va shu fayldagi usullarni chaqiradi
    if (this.ctx.isPointerOverUI(p)) return;
    if (p.rightButtonDown()) {
      // Buyruq tugma qo'yib yuborilganda beriladi: sudralsa — bu kamerani surish (qonun 04, 2-band)
      this.rightDown = { x: p.x, y: p.y };
      return;
    }
    if (!p.leftButtonDown()) return;
    if (this.held('L') && this.selectedIds.length) return this.lineAt(p);
    if (this.held('G') && this.selectedIds.length) {
      this.guardAt(p);
      return;
    }
    if (this.held('F')) {
      this.attackMove(p);
      return;
    }
    this.drag = { sx: p.x, sy: p.y, ex: p.x, ey: p.y };
  }

  pointerMove(p) {
    if (!this.drag || p.wasTouch) return;
    this.drag.ex = p.x;
    this.drag.ey = p.y;
  }

  pointerUp(p) {
    if (p.wasTouch) return;
    if (this.rightDown && p.rightButtonReleased()) {
      const r = this.rightDown;
      this.rightDown = null;
      const m = VIEW.RIGHT_DRAG_MIN_PX;
      if (Math.abs(p.x - r.x) < m && Math.abs(p.y - r.y) < m) this.rightClick(p);
      return;
    }
    const drag = this.drag;
    if (!drag) return;
    this.drag = null;
    drag.ex = p.x;
    drag.ey = p.y;
    const additive = this.held('SHIFT');
    if (Math.abs(drag.ex - drag.sx) >= STYLE.DRAG_MIN_PX || Math.abs(drag.ey - drag.sy) >= STYLE.DRAG_MIN_PX) {
      this.boxSelect(drag, additive);
    } else {
      this.clickSelect(p, additive);
    }
  }

  /** Ramka ichidagi o'z birliklarini tanlash. */
  boxSelect(drag, additive) {
    const cam = this.ctx.camera;
    if (cam?.toScreen) {
      // 3D: ekrandagi ramka yerda trapetsiya — birlikni ekranga proyeksiya qilib tekshiramiz
      const x0 = Math.min(drag.sx, drag.ex);
      const x1 = Math.max(drag.sx, drag.ex);
      const y0 = Math.min(drag.sy, drag.ey);
      const y1 = Math.max(drag.sy, drag.ey);
      const ids = this.myUnits().filter((u) => {
        const p = cam.toScreen(u.x, u.y, 0.15);
        return p && p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1;
      }).map((u) => u.id);
      this.setSelection(ids, additive);
      return;
    }
    const a = this.toWorld(Math.min(drag.sx, drag.ex), Math.min(drag.sy, drag.ey));
    const b = this.toWorld(Math.max(drag.sx, drag.ex), Math.max(drag.sy, drag.ey));
    const ids = this.myUnits()
      .filter((u) => u.x >= a.x && u.x <= b.x && u.y >= a.y && u.y <= b.y)
      .map((u) => u.id);
    this.setSelection(ids, additive);
  }

  /** Bitta bosish: o'z birligini tanlash; ikki marta — ekrandagi shu turdagi hammasi. */
  clickSelect(p, additive) {
    const w = this.toWorld(p.x, p.y);
    const me = this.ctx.countryId;
    const unit = this.entityAt(w.x, w.y, (e) => e.kind === 'unit' && e.owner === me);
    const now = this.scene.time.now;
    if (!unit) {
      if (!additive) {
        this.selectedIds = [];
        if (me) this.inspectBuilding = this.ownBuildingAt(w.x, w.y)?.id; // panel o'ngida bino holati (#74)
      }
      this.lastClick = { time: -Infinity, id: null };
      return;
    }
    if (unit.garrisonId != null) {
      this.setSelection(this.world.getEntity(unit.garrisonId).garrison, additive);
      return;
    }
    const isDouble = now - this.lastClick.time <= STYLE.DOUBLE_CLICK_MS && this.lastClick.id === unit.id;
    this.lastClick = { time: now, id: unit.id };
    if (isDouble) {
      this.selectSameType(unit, additive);
      return;
    }
    if (additive && this.selectedIds.includes(unit.id)) {
      this.selectedIds = this.selectedIds.filter((id) => id !== unit.id); // Shift + bosish — olib tashlash
      return;
    }
    this.setSelection([unit.id], additive);
  }

  /** Ekranda ko'rinib turgan shu turdagi hamma o'z birliklarim (ikki marta bosish; barmoq bilan bosib turish). */
  selectSameType(unit, additive = false) {
    const v = this.ctx.camera.getViewRect();
    const ids = this.myUnits()
      .filter((u) => u.type === unit.type && u.x >= v.x && u.x <= v.x + v.width && u.y >= v.y && u.y <= v.y + v.height)
      .map((u) => u.id);
    this.setSelection(ids, additive);
  }

  /**
   * Ekrandagi hamma jangchilarim (quruvchi va yig'uvchisiz); jangchi bo'lmasa — ekrandagi hamma birliklarim.
   * Butun ekranni ramka bilan tanlash bilan bir xil (sensorli ekrandagi "Hammasi" tugmasi). Tanlanganlar soni.
   */
  selectAllOnScreen(additive = false) {
    const { width, height } = this.scene.scale;
    const cam = this.ctx.camera;
    let onScreen;
    if (cam?.toScreen) {
      onScreen = this.myUnits().filter((u) => {
        const p = cam.toScreen(u.x, u.y, 0.15);
        return p && p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height;
      });
    } else {
      const v = cam.getViewRect();
      onScreen = this.myUnits().filter((u) => u.x >= v.x && u.x <= v.x + v.width && u.y >= v.y && u.y <= v.y + v.height);
    }
    const fighters = onScreen.filter((u) => u.damage > 0 && u.type !== 'builder' && u.type !== 'collector');
    this.setSelection((fighters.length ? fighters : onScreen).map((u) => u.id), additive);
    return this.selectedIds.length;
  }

  /** O'z binosini panelda ko'rsatish (birlik tanlovi tozalanadi) — barmoq bilan binoni bosish. */
  inspect(building) {
    this.selectedIds = [];
    this.inspectBuilding = building?.id ?? null;
  }

  /** Tanlovni va bino ko'rinishini tozalash. */
  clear() {
    this.selectedIds = [];
    this.inspectBuilding = null;
  }

  nextBuilder() {
    const idle = this.myUnits().filter(u => u.type === 'builder' && !u.task && !u.order);
    if (!idle.length) return this.scene.hud?.push("Bo‘sh quruvchi yo‘q");
    const i = idle.findIndex(u => u.id === this.lastBuilder);
    const b = idle[(i + 1) % idle.length];
    this.lastBuilder = b.id;
    this.setSelection([b.id], false);
    this.ctx.camera.jumpTo(b.x, b.y);
  }

  selectAircraft() {
    const air = this.myUnits().filter(u => hasTag(u, 'air'));
    if (!air.length) return this.scene.hud?.push("Havo birliklari yo‘q");
    this.setSelection(air.map(u => u.id), false);
  }

  scatter() {
    if (this.selectedIds.length) this.issue({ type: COMMANDS.SCATTER, unitIds: [...this.selectedIds] });
  }

  lineAt(p) {
    const { x, y } = this.toWorld(p.x, p.y);
    this.issue({ type: COMMANDS.LINE, unitIds: [...this.selectedIds], x, y });
    this.addMarker(x, y, STYLE.MARKER_MOVE);
  }

  boardAt(w) {
    const truck = this.entityAt(w.x, w.y, e => e.owner === this.ctx.countryId && e.type === 'collector');
    if (!truck) return false;
    const ids = this.selectedIds.filter(id => hasTag(this.world.entities.get(id), 'garrison'));
    if (!ids.length) return false;
    this.issue({ type: COMMANDS.BOARD, targetId: truck.id, unitIds: ids });
    this.setSelection([truck.id], false);
    return true;
  }

  unload() {
    for (const id of this.selectedIds) {
      if (this.world.entities.get(id)?.passengers?.length) this.issue({ type: COMMANDS.UNLOAD, targetId: id });
    }
  }

  /** G + chap tugma: tanlanganlar shu nuqtani qo'riqlaydi (GUARD). p — ekran nuqtasi. */
  guardAt(p) {
    if (this.selectedIds.length === 0) return;
    const { x, y } = this.toWorld(p.x, p.y);
    const friend = this.entityAt(x, y, e => e.owner === this.ctx.countryId && e.kind === 'unit'
      && !e.airborne && !e.naval && e.garrisonId == null);
    this.issue(friend
      ? { type: COMMANDS.ESCORT, unitIds: [...this.selectedIds], targetId: friend.id }
      : { type: COMMANDS.GUARD, unitIds: [...this.selectedIds], x, y });
    this.addMarker(x, y, 0x55caff);
  }

  /** Alt + o'ng tugma: majburiy otish (FORCE_FIRE). p — ekran nuqtasi. */
  forceFireAt(p) {
    if (this.selectedIds.length === 0) return;
    const w = this.toWorld(p.x, p.y);
    this.issue({ type: COMMANDS.FORCE_FIRE, unitIds: [...this.selectedIds], x: w.x, y: w.y });
    this.addMarker(w.x, w.y, STYLE.MARKER_ATTACK);
  }

  /** O'ng tugma: dushman ustida — ATTACK, bo'sh joyda — MOVE. */
  /** Nuqtadagi o'z binom (maydoni BUILDING_PICK_TILES ga kengaytirilgan) yoki null. */
  ownBuildingAt(x, y) {
    const pad = STYLE.BUILDING_PICK_TILES;
    const tx = x / TILE_SIZE;
    const ty = y / TILE_SIZE;
    return this.world.buildingsOf(this.ctx.countryId).find((b) => b.hp > 0
      && tx >= b.tx - pad && tx < b.tx + b.w + pad && ty >= b.ty - pad && ty < b.ty + b.h + pad) ?? null;
  }

  /**
   * Quruvchi tanlangan va o'ng tugma chala yoki shikastlangan o'z binomga bosilgan bo'lsa — eng yaqin quruvchiga
   * REPAIR (chala bino — qurilish davom etadi; qonun 01, 5-band: istalgan quruvchi davom ettiradi, bir nechtasi
   * tezlatmaydi). Buyruq berilgan bo'lsa true.
   */
  repairClick(x, y) {
    const b = this.ownBuildingAt(x, y);
    if (!b || b.selling || (b.completed && b.hp >= b.maxHp)) return false;
    let builder = null;
    let bestD = Infinity;
    for (const id of this.selectedIds) {
      const u = this.world.entities.get(id);
      if (!u || u.type !== 'builder' || u.hp <= 0) continue;
      const d = Math.hypot(u.x - b.x, u.y - b.y);
      if (d < bestD) {
        builder = u;
        bestD = d;
      }
    }
    if (!builder) return false;
    this.issue({ type: COMMANDS.REPAIR, buildingId: b.id, builderId: builder.id });
    this.addMarker(b.x, b.y, STYLE.MARKER_REPAIR);
    return true;
  }

  /** Nuqtadagi xaroba (garnizon binosi, qonun 02, 8-band) yoki null. */
  ruinAt(x, y) {
    const tx = Math.floor(x / TILE_SIZE);
    const ty = Math.floor(y / TILE_SIZE);
    const ruin = this.world.ruins?.find(r => tx >= r.tx && tx < r.tx + r.w && ty >= r.ty && ty < r.ty + r.h);
    return ruin && visibleOnMap(this.world, this.ctx.countryId, ruin) ? ruin : null;
  }

  /** O'ng tugma xarobaga: tanlangan piyodalar kiradi (joy va egasi mos bo'lsa), qolganlar yoniga yuradi. */
  enterRuinClick(ruin, w) {
    const infantry = this.selectedIds.filter(id => hasTag(this.world.entities.get(id), 'garrison'));
    if (!infantry.length || garrisonProblem(ruin, this.ctx.countryId)) return false;
    this.issue({ type: COMMANDS.ENTER, unitIds: infantry, ruinId: ruin.id });
    this.addMarker(ruin.x, ruin.y, 0xffd36a);
    const escort = this.selectedIds.filter((id) => !infantry.includes(id));
    if (escort.length) this.issue({ type: COMMANDS.MOVE, unitIds: escort, x: w.x, y: w.y });
    return true;
  }

  captureWellAt(x, y) {
    if (!this.world.countries[this.ctx.countryId].upgrades.has('capture')) return null;
    return this.world.wells.find(v => v.owner !== this.ctx.countryId &&
      Math.hypot(x / TILE_SIZE - v.tx - 0.5, y / TILE_SIZE - v.ty - 0.5) <= 1);
  }

  rightClick(p) {
    const w = this.toWorld(p.x, p.y);
    if (this.selectedIds.length === 0) {
      this.rallyClick(w.x, w.y); // bino tanlangan (panelda) — yig'ilish nuqtasi
      return;
    }
    if (this.held('ALT')) {
      this.forceFireAt(p);
      return;
    }
    if (this.held('SHIFT')) {
      this.issue({ type: COMMANDS.MOVE, unitIds: [...this.selectedIds], x: w.x, y: w.y, append: true });
      this.addMarker(w.x, w.y, STYLE.MARKER_MOVE);
      return;
    }
    if (this.boardAt(w)) return;
    if (this.repairClick(w.x, w.y)) return;
    const enemy = this.entityAt(w.x, w.y, (e) => this.isEnemyTarget(e));
    if (enemy && enemy.kind === 'building' && this.held('C') && this.captureBuildingClick(enemy, w)) return;
    if (enemy) {
      this.issue({ type: COMMANDS.ATTACK, unitIds: [...this.selectedIds], targetId: enemy.id });
      this.addMarker(enemy.x, enemy.y, STYLE.MARKER_ATTACK);
      return;
    }
    const ruin = this.ruinAt(w.x, w.y);
    if (ruin && this.enterRuinClick(ruin, w)) return;
    const well = this.captureWellAt(w.x, w.y);
    if (well) {
      const infantry = this.selectedIds.filter(id => this.world.entities.get(id)?.type === 'infantry');
      if (infantry.length) {
        this.issue({ type: COMMANDS.CAPTURE, unitIds: infantry, wellId: well.id });
        this.addMarker(w.x, w.y, 0xffd36a);
        const escort = this.selectedIds.filter(id => !infantry.includes(id));
        if (escort.length) this.issue({ type: COMMANDS.MOVE, unitIds: escort, x: w.x, y: w.y });
        return;
      }
    }
    this.issue({ type: COMMANDS.MOVE, unitIds: [...this.selectedIds], x: w.x, y: w.y });
    this.addMarker(w.x, w.y, STYLE.MARKER_MOVE);
  }

  /**
   * Panelda ishlab chiqaruvchi bino ko'rsatilgan bo'lsa (`inspectBuilding`), o'ng tugma — SET_RALLY: yangi birlik shu
   * nuqtaga yuradi (qonun 01, 14-band; 04, 6-band). Bino ustiga o'zi bosilsa — nuqta o'chadi. Buyruq berilsa true.
   */
  rallyClick(x, y) {
    const b = this.world.entities.get(this.inspectBuilding);
    if (!b || b.owner !== this.ctx.countryId || b.hp <= 0 || !producesOf(this.world, b).length) return false;
    const onSelf = this.ownBuildingAt(x, y)?.id === b.id;
    this.issue({ type: COMMANDS.SET_RALLY, buildingId: b.id, x: onSelf ? null : x, y: onSelf ? null : y });
    if (!onSelf) this.addMarker(x, y, STYLE.RALLY_FLAG);
    return true;
  }

  /**
   * C + o'ng tugma dushman binosiga (qonun 02, 9-band): tanlangan piyodalar egallaydi (`capture` yaxshilashi kerak),
   * qolganlari yoniga yuradi. Buyruq berilsa true.
   */
  captureBuildingClick(b, w) {
    if (!this.world.countries[this.ctx.countryId].upgrades.has('capture')) return false;
    const infantry = this.selectedIds.filter((id) => this.world.entities.get(id)?.type === 'infantry');
    if (!infantry.length) return false;
    this.issue({ type: COMMANDS.CAPTURE, unitIds: infantry, buildingId: b.id });
    this.addMarker(b.x, b.y, 0xffd36a);
    const escort = this.selectedIds.filter((id) => !infantry.includes(id));
    if (escort.length) this.issue({ type: COMMANDS.MOVE, unitIds: escort, x: w.x, y: w.y });
    return true;
  }

  attackMove(p) {
    if (this.selectedIds.length === 0) return;
    const w = this.toWorld(p.x, p.y);
    this.issue({ type: COMMANDS.ATTACK_MOVE, unitIds: [...this.selectedIds], x: w.x, y: w.y });
    this.addMarker(w.x, w.y, STYLE.MARKER_ATTACK_MOVE);
  }

  // ---------- Klaviatura ----------

  stop() {
    if (this.selectedIds.length === 0) return;
    this.issue({ type: COMMANDS.STOP, unitIds: [...this.selectedIds] });
  }

  /** H — ov: tanlangan jangchilar xaritadagi eng yaqin ko'rinadigan dushmanga, o'lsa keyingisiga (qonun 02, 4-band). */
  hunt() {
    if (this.selectedIds.length === 0) return;
    this.issue({ type: COMMANDS.HUNT, unitIds: [...this.selectedIds] });
  }

  ability(type = COMMANDS.ABILITY) {
    const p = this.scene.input.activePointer;
    if (!p || this.ctx.isPointerOverUI(p)) return;
    this.abilityAt(p, type);
  }

  /** Davlat kuchi (Q) yoki strategik zarba (R) ekrandagi p nuqtaga (barmoq: avval tugma, keyin nishon). */
  abilityAt(p, type = COMMANDS.ABILITY) {
    const w = this.toWorld(p.x, p.y);
    this.issue({ type, x: w.x, y: w.y });
    this.addMarker(w.x, w.y, STYLE.MARKER_ABILITY);
  }

  /** Shift+raqam — saqlash; raqam — tanlash; tez ikki marta — kamera guruh markaziga. */
  groupKey(n, save) {
    if (save) {
      this.groups.set(n, [...this.selectedIds]);
      return;
    }
    const alive = new Set(this.myUnits().map((u) => u.id));
    const ids = (this.groups.get(n) ?? []).filter((id) => alive.has(id));
    this.groups.set(n, ids);
    if (ids.length === 0) return;
    this.selectedIds = [...ids];
    const now = this.scene.time.now;
    if (this.lastGroupKey.n === n && now - this.lastGroupKey.time <= STYLE.DOUBLE_CLICK_MS) {
      let sx = 0;
      let sy = 0;
      for (const id of ids) {
        const u = this.world.entities.get(id);
        sx += u.x;
        sy += u.y;
      }
      this.ctx.camera.jumpTo(sx / ids.length, sy / ids.length);
    }
    this.lastGroupKey = { time: now, n };
  }

  cursorAt(p) {
    const menu = this.scene.buildMenu;
    if (!p || !this.world.countries[this.ctx.countryId]?.alive) return 'default';
    if (menu?.mode) {
      const button = menu.buttonAt(p.x, p.y);
      if (button) return button.enabled ? 'pointer' : 'not-allowed';
      if (menu.mode.kind === 'place') {
        const type = menu.mode.type;
        return menu.canPlace(type, menu.ghostArea(type)) ? 'copy' : 'not-allowed';
      }
      const b = menu.ownBuildingAtPointer();
      if (menu.mode.kind === 'boost') return menu.canResearchAt(b, 'boost') ? 'pointer' : 'not-allowed';
      return b && !b.selling && (menu.mode.kind === 'sell' || !b.completed || b.hp < b.maxHp)
        ? 'pointer' : 'not-allowed';
    }
    if (this.ctx.isPointerOverUI(p)) return 'default';
    const { x, y } = this.toWorld(p.x, p.y);
    if (x < 0 || y < 0 || x >= MAP_PX || y >= MAP_PX) return 'not-allowed';
    const selected = this.selectedIds.length > 0;
    const canFight = () => this.selectedIds.some(id => this.world.entities.get(id)?.damage > 0);
    if (selected && (this.held('G') || this.held('ALT'))) return canFight() ? 'crosshair' : 'not-allowed';
    if (selected && (this.held('L') || this.held('F'))) return 'crosshair';
    const e = this.entityAt(x, y, obj => obj.owner === this.ctx.countryId || this.isEnemyTarget(obj));
    if (e?.type === 'collector' && e.owner === this.ctx.countryId && this.selectedIds.some(id => hasTag(this.world.entities.get(id), 'garrison'))) return 'copy';
    if (e?.owner === this.ctx.countryId) return 'pointer';
    if (!selected) return 'default';
    if (this.held('SHIFT')) return 'move';
    if (e?.kind === 'building' && this.held('C') && this.selectedIds.some(id => this.world.entities.get(id)?.type === 'infantry')) return 'copy';
    if (e) return canFight() ? 'crosshair' : 'not-allowed';
    const hasInfantry = () => this.selectedIds.some(id => this.world.entities.get(id)?.type === 'infantry');
    const ruin = this.ruinAt(x, y);
    if (ruin && this.selectedIds.some(id => hasTag(this.world.entities.get(id), 'garrison'))) {
      return garrisonProblem(ruin, this.ctx.countryId) ? 'move' : 'copy';
    }
    if (this.captureWellAt(x, y) && hasInfantry()) return 'copy';
    return 'move';
  }

  // V faqat ko'rsatadi. Q avvalgidek darhol buyruq beradi.
  drawAbilityRadius(p, g) {
    const me = this.world.countries[this.ctx.countryId];
    const radius = activeAbility(this.world, this.ctx.countryId)?.radius;
    if (!this.held('V') || !me?.alive || !radius || !p || this.ctx.isPointerOverUI(p)) return;
    const { x, y } = this.toWorld(p.x, p.y);
    const r = radius * TILE_SIZE;
    const color = me.abilityCooldown > 0 ? 0xef4444 : STYLE.MARKER_ABILITY;
    const cam = this.ctx.camera;
    if (!cam?.toScreen) {
      this.markerGfx.lineStyle(2, color, 0.95);
      this.markerGfx.strokeCircle(x, y, r);
      return;
    }
    g.lineStyle(2, color, 0.95);
    let prev = null;
    for (let i = 0; i <= 48; i++) {
      const a = i * Math.PI / 24;
      const next = cam.toScreen(x + r * Math.cos(a), y + r * Math.sin(a));
      if (prev && next) g.lineBetween(prev.x, prev.y, next.x, next.y);
      prev = next;
    }
  }

  // ---------- Har kadr ----------

  /** Har kadr: o'lganlarni tanlovdan chiqarish, ramka va buyruq belgilarini chizish. */
  update(_alpha, deltaMs = 0) {
    // O'lgan birliklar tanlovdan chiqadi
    if (this.selectedIds.length > 0) {
      const ents = this.world.entities;
      const available = id => ents.has(id) && !(ents.get(id).garrisonId > 0);
      if (!this.selectedIds.every(available)) this.selectedIds = this.selectedIds.filter(available);
    }

    // Ramka (ekran koordinatasi, ui qatlam)
    const g = this.boxGfx;
    g.clear();
    const d = this.drag;
    if (d && (Math.abs(d.ex - d.sx) >= STYLE.DRAG_MIN_PX || Math.abs(d.ey - d.sy) >= STYLE.DRAG_MIN_PX)) {
      const x = Math.min(d.sx, d.ex);
      const y = Math.min(d.sy, d.ey);
      const w = Math.abs(d.ex - d.sx);
      const h = Math.abs(d.ey - d.sy);
      g.fillStyle(STYLE.BOX_FILL, STYLE.BOX_FILL_ALPHA);
      g.fillRect(x, y, w, h);
      g.lineStyle(STYLE.BOX_LINE_WIDTH, STYLE.BOX_LINE, 1);
      g.strokeRect(x, y, w, h);
    }

    // Buyruq belgilari: kichrayib yo'qoladigan halqa (dunyo qatlami)
    const mg = this.markerGfx;
    mg.clear();
    const p = this.scene.input.activePointer;
    const cursor = this.cursorAt(p);
    if (cursor !== this.cursor) {
      this.scene.input.setDefaultCursor(cursor);
      this.cursor = cursor;
    }
    this.drawAbilityRadius(p, g);
    for (const m of this.markers) m.age += deltaMs;
    this.markers = this.markers.filter((m) => m.age < STYLE.MARKER_MS);
    for (const m of this.markers) {
      const k = 1 - m.age / STYLE.MARKER_MS;
      mg.lineStyle(STYLE.MARKER_LINE_WIDTH, m.color, k);
      mg.strokeCircle(m.x, m.y, STYLE.MARKER_RADIUS * k + 2);
    }
    this.drawRallyFlag(mg);
  }

  /** Panelda ko'rsatilgan binoning yig'ilish nuqtasi — bayroqcha (ustun + uchburchak) va binodan chiziq. */
  drawRallyFlag(mg) {
    const b = this.world.entities.get(this.inspectBuilding);
    if (!b || b.owner !== this.ctx.countryId || b.rallyX === null || b.rallyX === undefined) return;
    const h = STYLE.RALLY_FLAG_H;
    mg.lineStyle(1, STYLE.RALLY_FLAG, 0.5);
    mg.lineBetween(b.x, b.y, b.rallyX, b.rallyY);
    mg.lineStyle(2, STYLE.RALLY_FLAG, 0.95);
    mg.lineBetween(b.rallyX, b.rallyY, b.rallyX, b.rallyY - h);
    mg.fillStyle(STYLE.RALLY_FLAG, 0.9);
    mg.fillTriangle(b.rallyX, b.rallyY - h, b.rallyX + 8, b.rallyY - h + 3.5, b.rallyX, b.rallyY - h + 7);
  }

  destroy() {
    const input = this.scene.input;
    input.setDefaultCursor('default');
    input.off('pointerdown', this.onPointerDown);
    input.off('pointermove', this.onPointerMove);
    input.off('pointerup', this.onPointerUp);
    for (const [ev, fn] of this.keyHandlers) input.keyboard.off(ev, fn);
    this.boxGfx.destroy();
    this.markerGfx.destroy();
  }
}
