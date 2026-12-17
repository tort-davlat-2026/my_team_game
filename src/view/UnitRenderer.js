// UnitRenderer.js — birliklar, o'qlar, jon chizig'i, chaqnash va o'lim tutunini chizish (egasi: Sardor).
// Faqat CHIZADI: sim.world ni o'qiydi, hech narsani o'zgartirmaydi (CONTRACTS.md §10).
// Hurmat qoidasi: qon yo'q — halok bo'lganda kulrang tutun.
import { COUNTRIES, colorToNumber, drawWithZona } from '../countries/index.js';
import { UNIT_TUNING, TILE_SIZE } from '../sim/core/constants.js';
import { EVENTS } from '../sim/core/Events.js';
import { isVisibleTo, tileVisibleTo } from '../sim/core/Vision.js';

/** Chizish uslubi (faqat ko'rinish, o'yin qoidasiga ta'sir qilmaydi). Piksellar — dunyo koordinatasida. */
const STYLE = Object.freeze({
  OUTLINE_PX: 2, // birlik chetidagi to'q hoshiya qalinligi
  GUN_LEN_INFANTRY: 9, // piyoda miltig'i uzunligi
  GUN_WIDTH_INFANTRY: 2,
  TANK_BODY: Object.freeze({ w: 24, h: 18 }), // tank korpusi
  TANK_TRACK_H: 4, // gusenitsa qalinligi
  TANK_TURRET_R: 6,
  TANK_BARREL: Object.freeze({ len: 14, w: 4 }),
  ART_BODY: Object.freeze({ w: 20, h: 16 }),
  ART_BARREL: Object.freeze({ len: 20, w: 3 }),
  HP_BAR: Object.freeze({ w: 22, h: 4, gap: 6 }), // birlik ustidagi jon chizig'i
  SELECT_RING_GAP: 4, // tanlov halqasi radiusi = birlik radiusi + shu
  SELECT_RING_PX: 2,
  FLASH_TICKS: 2, // otgandan keyin chaqnash necha tik ko'rinadi
  FLASH_R: 4,
  BULLET_R: 2.5, // tank/minora o'qi
  SHELL_R: 4, // artilleriya snaryadi
  ROCKET: Object.freeze({ len: 10, w: 5 }), // maxsus birlik raketasi
  SMOKE_MS: 900, // o'lim tutuni davomiyligi
  SMOKE_PUFFS: 3,
  SMOKE_R: 7, // tutun bo'lagining boshlang'ich radiusi
  SMOKE_GROW: 2, // umri davomida necha marta kattalashadi
  SMOKE_ALPHA: 0.6,
  CULL_MARGIN: TILE_SIZE * 2, // kamera chetidan tashqarida ham shuncha joygacha chiziladi
  MIN_MOVE_FOR_HULL: 0.05, // tank korpusi burilishi uchun eng kam siljish (px/tik)
  WORKER_BODY: Object.freeze({ w: 22, h: 16 }), // quruvchi va yig'uvchi korpusi
  CRANE_LEN: 12, // quruvchi krani
  BOX: 5, // yig'uvchi kuzovidagi quti tomoni
});

/** Ranglar (davlat ranglaridan tashqari). */
const PALETTE = Object.freeze({
  OUTLINE: 0x111827,
  TRACK: 0x1f2937,
  HP_BG: 0x111827,
  HP_HIGH: 0x22c55e,
  HP_MID: 0xeab308,
  HP_LOW: 0xef4444,
  SELECT: 0xf8fafc,
  FLASH: 0xfde047,
  WORKER_STRIPE: 0xfbbf24, // ishchi texnikasi sariq belgisi
  CRATE: 0xb45309, // quti
  BULLET: 0xfef08a,
  SHELL: 0x292524,
  ROCKET: 0xf97316,
  SMOKE: 0x6b7280,
});

/** Jon ulushi chegaralari (rang almashadi). */
const HP_MID_RATIO = 0.6;
const HP_LOW_RATIO = 0.3;

export class UnitRenderer {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.g = scene.add.graphics();
    ctx.worldLayer.add(this.g);
    /** Davlat ranglari keshi: id → {primary, secondary} (sonlar). */
    this.colors = new Map();
    /** Tank korpusi burchagi (harakat yo'nalishi): id → radian. Minora esa unit.angle (nishonga). */
    this.hull = new Map();
    /** O'lim tutunlari: {x, y, age} (age — ms). */
    this.smokes = [];
    // Tuman (CONTRACTS §5.3): dushman o'limi tumanda bo'lsa, tutuni ham ko'rinmaydi
    this.offKilled = ctx.sim.events.on(EVENTS.UNIT_KILLED, (e) => {
      if (this.pointVisible(e.owner, e.x, e.y)) this.smokes.push({ x: e.x, y: e.y, age: 0 });
    });
  }

  /** O'yinchi (ctx.countryId) shu nuqtadagi `owner` narsasini ko'radimi. Kuzatuvchida va o'zinikida — doim. */
  pointVisible(owner, x, y) {
    const viewer = this.ctx.countryId;
    if (!viewer || owner === viewer) return true;
    return tileVisibleTo(this.ctx.world, viewer, Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE));
  }

  colorsOf(owner) {
    let c = this.colors.get(owner);
    if (!c) {
      const cfg = this.ctx.world.countries[owner]?.config ?? COUNTRIES[owner]?.config;
      c = { primary: colorToNumber(cfg.colors.primary), secondary: colorToNumber(cfg.colors.secondary) };
      this.colors.set(owner, c);
    }
    return c;
  }

  /** Har kadr. alpha — interpolyatsiya: x = prevX + (x − prevX) × alpha. */
  update(alpha, deltaMs = 0) {
    const g = this.g;
    const world = this.ctx.world;
    g.clear();
    const view = this.ctx.camera?.getViewRect?.() ?? null;
    const m = STYLE.CULL_MARGIN;
    const visible = (x, y) => !view
      || (x >= view.x - m && x <= view.x + view.width + m && y >= view.y - m && y <= view.y + view.height + m);
    const selected = new Set(this.scene.selection?.selectedIds ?? []);
    const seen = new Set();

    for (const e of world.entities.values()) {
      if (e.kind !== 'unit') continue;
      seen.add(e.id);
      const x = e.prevX + (e.x - e.prevX) * alpha;
      const y = e.prevY + (e.y - e.prevY) * alpha;
      this.trackHull(e);
      if (!visible(x, y)) continue;
      // Tuman: o'yinchi rejimida dushman faqat ko'rinib tursa chiziladi (kuzatuvchida — hammasi)
      if (!isVisibleTo(world, this.ctx.countryId, e)) continue;
      const colors = this.colorsOf(e.owner);
      const r = UNIT_TUNING.RADIUS_PX[e.archetype] ?? UNIT_TUNING.RADIUS_PX.infantry;
      if (selected.has(e.id)) this.drawSelectRing(g, x, y, r);
      if (e.type === 'special') this.drawSpecialUnit(g, x, y, e, colors);
      else if (this.drawZonaUnit(g, x, y, e, colors)) { /* davlat o'z rasmini chizdi (zona.js) */ }
      else if (e.type === 'infantry') this.drawInfantry(g, x, y, e.angle, colors);
      else if (e.type === 'tank') this.drawTank(g, x, y, this.hull.get(e.id) ?? e.angle, e.angle, colors);
      else if (e.type === 'builder' || e.type === 'collector') this.drawWorker(g, x, y, e, colors);
      else this.drawArtillery(g, x, y, e.angle, colors);
      if (e.lastShotTick !== null && e.lastShotTick !== undefined && world.tick - e.lastShotTick < STYLE.FLASH_TICKS) this.drawFlash(g, x, y, e, r);
      if (e.hp < e.maxHp) this.drawHpBar(g, x, y, r, e.hp / e.maxHp);
    }
    // O'chirilgan birliklarning korpus burchagini unutamiz (xotira o'smasin)
    for (const id of this.hull.keys()) if (!seen.has(id)) this.hull.delete(id);

    for (const p of world.projectiles) {
      const x = p.prevX + (p.x - p.prevX) * alpha;
      const y = p.prevY + (p.y - p.prevY) * alpha;
      if (visible(x, y) && this.pointVisible(p.owner, x, y)) this.drawProjectile(g, x, y, p);
    }

    this.drawSmokes(g, deltaMs, visible);
  }

  /** Tank va ishchi texnika korpusi harakat yo'nalishiga buriladi (turganda o'zgarmaydi). */
  trackHull(e) {
    if (e.type !== 'tank' && e.type !== 'builder' && e.type !== 'collector') return;
    const dx = e.x - e.prevX;
    const dy = e.y - e.prevY;
    if (Math.hypot(dx, dy) > STYLE.MIN_MOVE_FOR_HULL) this.hull.set(e.id, Math.atan2(dy, dx));
    else if (!this.hull.has(e.id)) this.hull.set(e.id, e.angle);
  }

  /** (x, y) ga ko'chib, `angle` ga burilgan holda `draw()` ni chizadi. */
  withTransform(g, x, y, angle, draw) {
    g.save();
    g.translateCanvas(x, y);
    g.rotateCanvas(angle);
    draw();
    g.restore();
  }

  drawInfantry(g, x, y, angle, c) {
    const r = UNIT_TUNING.RADIUS_PX.infantry;
    // Miltiq (qarash yo'nalishida)
    this.withTransform(g, x, y, angle, () => {
      g.fillStyle(PALETTE.OUTLINE, 1);
      g.fillRect(0, -STYLE.GUN_WIDTH_INFANTRY / 2, STYLE.GUN_LEN_INFANTRY, STYLE.GUN_WIDTH_INFANTRY);
    });
    g.fillStyle(PALETTE.OUTLINE, 1);
    g.fillCircle(x, y, r);
    g.fillStyle(c.primary, 1);
    g.fillCircle(x, y, r - STYLE.OUTLINE_PX);
    g.fillStyle(c.secondary, 1);
    g.fillCircle(x, y, (r - STYLE.OUTLINE_PX) / 2); // dubulg'a
  }

  drawTank(g, x, y, hullAngle, turretAngle, c) {
    const { w, h } = STYLE.TANK_BODY;
    const t = STYLE.TANK_TRACK_H;
    this.withTransform(g, x, y, hullAngle, () => {
      g.fillStyle(PALETTE.TRACK, 1);
      g.fillRect(-w / 2, -h / 2, w, t);
      g.fillRect(-w / 2, h / 2 - t, w, t);
      g.fillStyle(c.secondary, 1);
      g.fillRect(-w / 2 + 1, -h / 2 + t - 1, w - 2, h - 2 * t + 2);
      g.fillStyle(c.primary, 1);
      g.fillRect(-w / 2 + 3, -h / 2 + t + 1, w - 6, h - 2 * t - 2);
    });
    // Minora va stvol — nishonga qarab aylanadi
    this.withTransform(g, x, y, turretAngle, () => {
      g.fillStyle(c.secondary, 1);
      g.fillRect(0, -STYLE.TANK_BARREL.w / 2, STYLE.TANK_BARREL.len, STYLE.TANK_BARREL.w);
      g.fillCircle(0, 0, STYLE.TANK_TURRET_R);
      g.fillStyle(c.primary, 1);
      g.fillCircle(0, 0, STYLE.TANK_TURRET_R - STYLE.OUTLINE_PX);
    });
  }

  /** Ishchi texnika: quruvchi — kran, yig'uvchi — kuzov (yuk bo'lsa qutilar). Harakat yo'nalishiga qaragan. */
  drawWorker(g, x, y, e, c) {
    const { w, h } = STYLE.WORKER_BODY;
    this.withTransform(g, x, y, this.hull.get(e.id) ?? 0, () => {
      g.fillStyle(PALETTE.TRACK, 1);
      for (const sx of [-w / 3, w / 3]) {
        g.fillCircle(sx, -h / 2, STYLE.TANK_TRACK_H);
        g.fillCircle(sx, h / 2, STYLE.TANK_TRACK_H);
      }
      g.fillStyle(c.secondary, 1);
      g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle(c.primary, 1);
      g.fillRect(w / 6, -h / 2 + STYLE.OUTLINE_PX, w / 3 - STYLE.OUTLINE_PX, h - 2 * STYLE.OUTLINE_PX); // kabina
      g.fillStyle(PALETTE.WORKER_STRIPE, 1);
      g.fillRect(-w / 2, -STYLE.OUTLINE_PX / 2, w / 6, STYLE.OUTLINE_PX);
      if (e.type === 'builder') {
        g.lineStyle(STYLE.OUTLINE_PX, PALETTE.WORKER_STRIPE, 1);
        g.lineBetween(-w / 3, 0, -w / 3 - STYLE.CRANE_LEN / 2, -STYLE.CRANE_LEN);
      } else {
        g.fillStyle(PALETTE.CRATE, 1);
        const n = Math.min(e.carry ?? 0, 4);
        for (let i = 0; i < n; i++) g.fillRect(-w / 2 + 2 + (i % 2) * (STYLE.BOX + 1), -h / 2 + 2 + Math.floor(i / 2) * (STYLE.BOX + 1), STYLE.BOX, STYLE.BOX);
      }
    });
  }

  drawArtillery(g, x, y, angle, c) {
    const { w, h } = STYLE.ART_BODY;
    this.withTransform(g, x, y, angle, () => {
      // Uzun stvol (korpus ostidan oldinga chiqadi)
      g.fillStyle(PALETTE.OUTLINE, 1);
      g.fillRect(0, -STYLE.ART_BARREL.w / 2, STYLE.ART_BARREL.len, STYLE.ART_BARREL.w);
      // G'ildiraklar
      g.fillStyle(PALETTE.TRACK, 1);
      g.fillCircle(-w / 4, -h / 2, STYLE.TANK_TRACK_H);
      g.fillCircle(-w / 4, h / 2, STYLE.TANK_TRACK_H);
      g.fillCircle(w / 4, -h / 2, STYLE.TANK_TRACK_H);
      g.fillCircle(w / 4, h / 2, STYLE.TANK_TRACK_H);
      // Korpus
      g.fillStyle(c.secondary, 1);
      g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle(c.primary, 1);
      g.fillRect(-w / 2 + STYLE.OUTLINE_PX, -h / 2 + STYLE.OUTLINE_PX, w - 2 * STYLE.OUTLINE_PX, h - 2 * STYLE.OUTLINE_PX);
    });
  }

  /**
   * Davlatning o'z askar rasmi (zona.js → drawUnit, CONTRACTS §9.4): (0,0) markazda, o'ngga qaragan.
   * Tank korpus yo'nalishida chiziladi. Davlat rasm bermasa yoki xato bersa — false (standart rasm chiziladi).
   */
  drawZonaUnit(g, x, y, e, c) {
    const angle = e.type === 'tank' ? (this.hull.get(e.id) ?? e.angle) : e.angle;
    let drawn = false;
    this.withTransform(g, x, y, angle, () => {
      drawn = drawWithZona(e.owner, 'drawUnit', g, e.type, c);
    });
    return drawn;
  }

  /** Maxsus birlik: davlatning drawSpecial(g, colors) funksiyasi — (0,0) markazda, o'ngga qaragan. */
  drawSpecialUnit(g, x, y, e, c) {
    const draw = COUNTRIES[e.owner]?.drawSpecial;
    if (!draw) {
      this.drawTank(g, x, y, e.angle, e.angle, c);
      return;
    }
    this.withTransform(g, x, y, e.angle, () => draw(g, c));
  }

  drawSelectRing(g, x, y, r) {
    g.lineStyle(STYLE.SELECT_RING_PX, PALETTE.SELECT, 1);
    g.strokeCircle(x, y, r + STYLE.SELECT_RING_GAP);
  }

  /** Otishda stvol uchida sariq chaqnash. */
  drawFlash(g, x, y, e, r) {
    const len = e.type === 'artillery' ? STYLE.ART_BARREL.len
      : e.type === 'tank' ? STYLE.TANK_BARREL.len
        : e.type === 'infantry' ? STYLE.GUN_LEN_INFANTRY : r;
    g.fillStyle(PALETTE.FLASH, 1);
    g.fillCircle(x + Math.cos(e.angle) * len, y + Math.sin(e.angle) * len, STYLE.FLASH_R);
  }

  drawHpBar(g, x, y, r, ratio) {
    const { w, h, gap } = STYLE.HP_BAR;
    const left = x - w / 2;
    const top = y - r - gap - h;
    g.fillStyle(PALETTE.HP_BG, 1);
    g.fillRect(left - 1, top - 1, w + 2, h + 2);
    const color = ratio > HP_MID_RATIO ? PALETTE.HP_HIGH : ratio > HP_LOW_RATIO ? PALETTE.HP_MID : PALETTE.HP_LOW;
    g.fillStyle(color, 1);
    g.fillRect(left, top, w * Math.max(0, ratio), h);
  }

  /** O'q turi sourceType bo'yicha: tank/minora — o'q, artilleriya — snaryad, maxsus — raketa. */
  drawProjectile(g, x, y, p) {
    if (p.sourceType === 'special') {
      const ang = Math.atan2(p.ty - p.y, p.tx - p.x);
      const { len, w } = STYLE.ROCKET;
      this.withTransform(g, x, y, ang, () => {
        g.fillStyle(PALETTE.ROCKET, 1);
        g.fillTriangle(len / 2, 0, -len / 2, -w / 2, -len / 2, w / 2);
      });
    } else if (p.splash > 0) {
      g.fillStyle(PALETTE.SHELL, 1);
      g.fillCircle(x, y, STYLE.SHELL_R);
    } else {
      g.fillStyle(PALETTE.BULLET, 1);
      g.fillCircle(x, y, STYLE.BULLET_R);
    }
  }

  /** O'lim tutuni: bir necha kulrang bo'lak kattalashib, so'nib boradi. */
  drawSmokes(g, deltaMs, visible) {
    const alive = [];
    for (const s of this.smokes) {
      s.age += deltaMs;
      if (s.age >= STYLE.SMOKE_MS) continue;
      alive.push(s);
      if (!visible(s.x, s.y)) continue;
      const t = s.age / STYLE.SMOKE_MS; // 0..1
      const r = STYLE.SMOKE_R * (1 + (STYLE.SMOKE_GROW - 1) * t);
      g.fillStyle(PALETTE.SMOKE, STYLE.SMOKE_ALPHA * (1 - t));
      for (let i = 0; i < STYLE.SMOKE_PUFFS; i++) {
        const ang = (2 * Math.PI * i) / STYLE.SMOKE_PUFFS;
        // Bo'laklar markazdan chetga va biroz yuqoriga suziladi
        g.fillCircle(s.x + Math.cos(ang) * r * t, s.y + Math.sin(ang) * r * t - r * t, r);
      }
    }
    this.smokes = alive;
  }

  destroy() {
    this.offKilled?.();
    this.g.destroy();
  }
}
