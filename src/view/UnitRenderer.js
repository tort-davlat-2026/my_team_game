import { UNIT_TYPES } from '../sim/core/constants.js';
import { drawStatusBar, drawVeterancy } from './statusBar.js';
import { drawDamage } from './damageFx.js';
import { drawGarrisons } from './garrisons.js';
// UnitRenderer.js — birliklar, o'qlar, jon chizig'i, chaqnash va o'lim tutunini chizish (egasi: Sardor).
// Faqat CHIZADI: sim.world ni o'qiydi, hech narsani o'zgartirmaydi (CONTRACTS.md §10).
// Hurmat qoidasi: qon yo'q — halok bo'lganda kulrang tutun.
// Rasm tartibi: zona.drawUnit → dizayn kutubxonasi (ctx.media, zona.skin; maxsus birlik ham) → drawSpecial →
// eski soxta 3D. Kutubxona rasmlari OLDI YUQORIGA qaragan: burilish = burchak + 90° (skill: oyin-dizayni).
import { COUNTRIES, colorToNumber, drawWithZona } from '../countries/index.js';
import { HEALTH_STATES, UNIT_TUNING, TILE_SIZE } from '../sim/core/constants.js';
import { EVENTS } from '../sim/core/Events.js';
import { tileVisibleTo } from '../sim/core/Vision.js';
import { visibleOnMap } from './visibility.js';
import { dirIndex, ART_RES } from './art/ArtCache.js';
import { ISO, rotZ } from './art/Iso.js';
import * as M from './art/models.js';
import { DESIGN } from './media/library.js';

/**
 * Soxta 3D rasmlar (art/models.js): tur → korpus va minora chizuvchisi, kadr o'lchami (dunyo px) va (0,0) nuqtasi.
 * Minorasi bor turda minora alohida rasm — nishonga buriladi.
 */
const VEHICLE_FRAME = Object.freeze({ w: 64, h: 64, ox: 32, oy: 40 });
const UNIT_ART = Object.freeze({
  tank: { frame: VEHICLE_FRAME, hull: M.tankHull, turret: M.tankTurret },
  artillery: { frame: VEHICLE_FRAME, hull: M.wheeledHull, turret: M.artilleryTurret },
  special: { frame: VEHICLE_FRAME, hull: M.wheeledHull, turret: M.rocketTurret },
  rocket: { frame: Object.freeze({ w: 32, h: 32, ox: 16, oy: 22 }), hull: (p, a, camo, team) => M.infantry(p, a, camo, team, true) },
  infantry: { frame: Object.freeze({ w: 32, h: 32, ox: 16, oy: 22 }), hull: M.infantry },
  builder: { frame: Object.freeze({ w: 48, h: 48, ox: 24, oy: 30 }), hull: M.builder },
  collector: { frame: Object.freeze({ w: 48, h: 48, ox: 24, oy: 30 }), hull: M.collector },
});
/** Korpusi harakat yo'nalishiga buriladigan turlar (minora/qurol esa unit.angle — nishonga). */
const HULL_TYPES = new Set(['tank', 'artillery', 'special', 'builder', 'collector']);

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

export class UnitRenderer {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.g = scene.add.graphics();
    ctx.worldLayer.add(this.g);
    this.artRes = ART_RES;
    /** Davlat ranglari keshi: id → {primary, secondary} (sonlar). */
    this.colors = new Map();
    /** Tank korpusi burchagi (harakat yo'nalishi): id → radian. Minora esa unit.angle (nishonga). */
    this.hull = new Map();
    /** O'lim tutunlari: {x, y, age} (age — ms). */
    this.smokes = [];
    /** Birlik rasmlari: id → {hull: Image, turret: Image|null, key} (art/ArtCache). */
    this.sprites = new Map();
    // Tuman (CONTRACTS §5.3): dushman o'limi tumanda bo'lsa, tutuni ham ko'rinmaydi
    this.offKilled = ctx.sim.events.on(EVENTS.UNIT_KILLED, (e) => {
      if (!this.pointVisible(e.owner, e.x, e.y)) return;
      if (ctx.fx?.enabled) ctx.fx.unitDied(e, this.wreckOf(e.unitId, e.x, e.y));
      else this.smokes.push({ x: e.x, y: e.y, age: 0 });
    });
    /** Otishni bilish uchun: id → oxirgi ko'rilgan lastShotTick. */
    this.shots = new Map();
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
    const shown = new Set(); // shu kadrda chizilganlar

    for (const e of world.entities.values()) {
      if (e.kind !== 'unit') continue;
      seen.add(e.id);
      const x = e.prevX + (e.x - e.prevX) * alpha;
      const y = e.prevY + (e.y - e.prevY) * alpha;
      this.trackHull(e);
      if (!visible(x, y)) continue;
      // Tuman: o'yinchi rejimida dushman faqat ko'rinib tursa chiziladi (kuzatuvchida — hammasi)
      if (!visibleOnMap(world, this.ctx.countryId, e)) continue;
      const colors = this.colorsOf(e.owner);
      const r = UNIT_TUNING.RADIUS_PX[e.archetype] ?? UNIT_TUNING.RADIUS_PX.infantry;
      if (e.garrisonId == null && selected.has(e.id)) this.drawSelectRing(g, x, y, r);
      let lift = 0; // model balandligi (ekranda px) — jon chizig'i undan yuqorida
      let muzzle = null;
      // Davlat o'z rasmini bersa — o'shasi (drawUnit false qaytarsa — standart rasm, CONTRACTS §9.4)
      const german = e.owner === 'germany' && this.ctx.countryId === 'germany' && this.scene.textures.exists('de-directions');
      const own = e.garrisonId == null && !german && this.usesOwnArt(e)
        && (e.type === 'special' ? (this.drawSpecialUnit(g, x, y, e, colors), true) : this.drawZonaUnit(g, x, y, e, colors));
      if (own || e.garrisonId != null) {
        this.hideSprite(e.id);
      } else {
        const out = german ? this.placeGermanSprite(e,x,y) : this.placeLibrarySprite(e, x, y) ?? this.placeSprite(e, x, y);
        lift = out.lift;
        muzzle = out.muzzle;
      }
      shown.add(e.id);
      const sp = this.sprites.get(e.id);
      if (sp?.lib && sp.hitMs > 0) sp.hitMs -= deltaMs;
      // Otish: effekt moduli bo'lsa — chaqnash rasmi va ovoz, bo'lmasa — eski sariq doira
      const shotTick = e.lastShotTick ?? null;
      if (shotTick !== null && shotTick !== this.shots.get(e.id)) {
        this.shots.set(e.id, shotTick);
        if (this.ctx.fx?.enabled && world.tick - shotTick < STYLE.FLASH_TICKS) {
          const m = muzzle ?? { x: x + Math.cos(e.angle) * r, y: y + Math.sin(e.angle) * r };
          this.ctx.fx.shot(e.type, m.x, m.y, e.angle, e.owner);
        }
      }
      if (!this.ctx.fx?.enabled && shotTick !== null && world.tick - shotTick < STYLE.FLASH_TICKS) this.drawFlash(g, x, y, e, r, muzzle);
      if (e.garrisonId != null) continue;
      if (e.hp < e.maxHp) {
        drawDamage(g, e, x + r * 0.4, y - lift * 0.4, 0.8, world.tick + alpha);
        this.drawHpBar(g, x, y - lift, r, e.hp / e.maxHp);
      }
      if (e.veterancy) drawVeterancy(g, x - 26, y - lift - r - STYLE.HP_BAR.gap - 5, e.veterancy);
    }
    // O'chirilgan birliklarning korpus burchagini unutamiz (xotira o'smasin)
    for (const id of this.hull.keys()) if (!seen.has(id)) this.hull.delete(id);
    for (const id of this.shots.keys()) if (!seen.has(id)) this.shots.delete(id);
    // Ko'rinmayotgan rasmlar yashiriladi, o'chirilgan birliklarniki yo'q qilinadi
    for (const [id, s] of this.sprites) {
      if (!seen.has(id)) {
        this.destroySprite(s);
        this.sprites.delete(id);
      } else if (!shown.has(id)) this.hideSprite(id);
    }

    for (const p of world.projectiles) {
      const x = p.prevX + (p.x - p.prevX) * alpha;
      const y = p.prevY + (p.y - p.prevY) * alpha;
      if (visible(x, y) && this.pointVisible(p.owner, x, y)) this.drawProjectile(g, x, y, p);
    }

    this.drawSmokes(g, deltaMs, visible);
    drawGarrisons(g, this.ctx, selected);
  }

  /** Davlat o'z rasmini beradimi: maxsus birlik — drawSpecial, qolganlari — zona.drawUnit (CONTRACTS §9.4). */
  usesOwnArt(e) {
    const c = COUNTRIES[e.owner];
    // Maxsus birlik: kutubxonada ko'rinishi bo'lsa — o'sha (o'qituvchi qarori, CONTRACTS §9.4); drawSpecial — zaxira
    if (e.type === 'special') return typeof c?.drawSpecial === 'function' && !this.ctx.media?.unitLook(e);
    return typeof c?.zona?.drawUnit === 'function';
  }

  hideSprite(id) {
    const s = this.sprites.get(id);
    if (!s) return;
    s.hull.setVisible(false);
    s.turret?.setVisible(false);
    s.shadow?.setVisible(false);
  }

  /** Birlik rasmlarini o'chirish. */
  destroySprite(s) {
    s.hull.destroy();
    s.turret?.destroy();
    s.shadow?.destroy();
  }

  /**
   * Kutubxona texnikasi: soya (alohida qatlamda), korpus (harakat yo'nalishida), qurol (nishonga). Qaytaradi:
   * {lift, muzzle} yoki null (kutubxonada bu tur uchun ko'rinish yo'q).
   */
  placeLibrarySprite(e, x, y) {
    const media = this.ctx.media;
    const look = media?.unitLook(e);
    if (!look) return null;
    const key = `lib-${look.body}-${look.gun}-${e.owner}`;
    let s = this.sprites.get(e.id);
    if (!s || s.key !== key) {
      if (s) this.destroySprite(s);
      const bodyKey = media.partTexture(look.body, e.owner, { mark: look.mark });
      const hull = this.scene.add.image(0, 0, bodyKey).setScale(look.scale);
      const shadow = this.scene.add.image(0, 0, media.shadowTexture(look.body)).setScale(look.scale).setAlpha(DESIGN.SHADOW_ALPHA);
      let turret = null;
      if (look.gun) {
        turret = this.scene.add.image(0, 0, media.partTexture(look.gun, e.owner)).setScale(look.gunScale);
        turret.setOrigin(0.5, look.gunOriginY);
      }
      (this.ctx.shadowLayer ?? this.ctx.objectLayer).add(shadow);
      this.ctx.objectLayer.add(hull);
      if (turret) this.ctx.objectLayer.add(turret);
      s = { hull, turret, shadow, key, look, lib: true, hp: e.hp, hitMs: 0 };
      this.sprites.set(e.id, s);
    }
    const hullAngle = HULL_TYPES.has(e.type) ? (this.hull.get(e.id) ?? e.angle) : e.angle;
    const rot = hullAngle + Math.PI / 2;
    s.shadow.setVisible(true).setPosition(x + DESIGN.SHADOW_DX, y + DESIGN.SHADOW_DY).setRotation(rot);
    s.hull.setVisible(true).setPosition(x, y).setRotation(rot).setDepth(y);
    // Zarba olganda qisqa yorug' chaqnash (oq emas — iliq, ko'zni charchatmaydi)
    if (e.hp < s.hp) s.hitMs = DESIGN.HIT_FLASH_MS;
    s.hp = e.hp;
    if (s.hitMs > 0) s.hull.setTint(0xffd2b0);
    else s.hull.clearTint();
    const half = (s.hull.height * look.scale) / 2;
    if (!s.turret) {
      const fwd = half * 0.9;
      return { lift: Math.max(0, half - 10), muzzle: { x: x + Math.cos(hullAngle) * fwd, y: y + Math.sin(hullAngle) * fwd } };
    }
    // Qurol o'rni: korpus markazidan pivotY (asl px) oldinga/orqaga
    const off = -look.pivotY * look.scale;
    const px = x + Math.cos(hullAngle) * off;
    const py = y + Math.sin(hullAngle) * off;
    s.turret.setVisible(true).setPosition(px, py).setRotation(look.gunUp ? e.angle + Math.PI / 2 : e.angle - Math.PI / 2).setDepth(y + 0.5);
    if (s.hitMs > 0) s.turret.setTint(0xffd2b0);
    else s.turret.clearTint();
    const reach = look.muzzle * look.gunScale;
    return { lift: Math.max(0, half - 10), muzzle: { x: px + Math.cos(e.angle) * reach, y: py + Math.sin(e.angle) * reach } };
  }

  /** Halok bo'lgan texnikaning kuygan qoldig'i (oxirgi holati bo'yicha). */
  wreckOf(id, x, y) {
    const s = this.sprites.get(id);
    if (!s?.lib) return null;
    const media = this.ctx.media;
    const parts = [];
    if (s.look.wreck) parts.push({ key: media.partTexture(s.look.wreck, 'wreck', { tint: false }), x, y, rotation: s.hull.rotation, scale: s.look.scale });
    else parts.push({ key: media.partTexture(s.look.body, 'wreck', { tint: false, dark: true }), x, y, rotation: s.hull.rotation, scale: s.look.scale });
    if (s.turret && s.look.gunWreck) {
      parts.push({ key: media.partTexture(s.look.gunWreck, 'wreck', { tint: false }), x: s.turret.x, y: s.turret.y, rotation: s.turret.rotation, scale: s.look.gunScale, origin: [0.5, s.look.gunOriginY] });
    }
    return parts;
  }

  /** Rasm kaliti: yig'uvchi yuk bilan va yuksiz — ikki xil rasm. */
  artKey(e) {
    const loaded = e.type === 'collector' && (e.carry ?? 0) > 0 ? '-yuk' : '';
    return `u-${e.type}${loaded}-${e.owner}`;
  }

  /**
   * Birlik rasmini joylash (soxta 3D, 16 yo'nalish). Qaytaradi: {lift, muzzle} — model balandligi (ekran px) va
   * stvol uchi (chaqnash uchun, ekran koordinatasida).
   */
  placeGermanSprite(e,x,y) {
    let s = this.sprites.get(e.id);
    if (!s) {
      const hull = this.scene.add.image(0,0,'de-directions');
      const shadow = this.scene.add.image(0,0,'de-directions').setTint(0x101310).setAlpha(0.31);
      this.ctx.objectLayer.add(hull);
      this.ctx.shadowLayer.add(shadow);
      s = { hull, shadow };
      this.sprites.set(e.id,s);
    }
    const frame = UNIT_TYPES.indexOf(e.type)*16 + (Math.round(e.angle*8/Math.PI)%16+16)%16;
    const factor = e.naval ? 0.96 : e.airborne ? 0.88 : e.archetype === 'infantry' ? 0.32 : 0.62;
    const lift = e.airborne ? 28 : 6;
    s.hull.setVisible(true).setFrame(frame).setPosition(x,y-lift).setScale(factor).setDepth(y+lift);
    s.shadow.setVisible(true).setFrame(frame).setPosition(x+3,y+2).setScale(factor);
    return {lift, muzzle:null};
  }

  placeSprite(e, x, y) {
    const art = UNIT_ART[e.type] ?? UNIT_ART.tank;
    const { camo, team } = this.ctx.art.colorsOf(e.owner);
    const key = this.artKey(e);
    const f = art.frame;
    const loaded = key.endsWith(`-yuk-${e.owner}`);
    const hullTex = this.ctx.art.strip(key, f.w, f.h, f.ox, f.oy, (p, a) => art.hull(p, a, camo, team, loaded));
    let s = this.sprites.get(e.id);
    if (!s || s.key !== key) {
      if (s) this.destroySprite(s);
      const hull = this.scene.add.image(0, 0, hullTex.key, '0').setOrigin(hullTex.originX, hullTex.originY).setScale(1 / this.artRes);
      let turret = null;
      if (art.turret) {
        const t = this.ctx.art.strip(`u-${e.type}-t-${e.owner}`, f.w, f.h, f.ox, f.oy, (p, a) => art.turret(p, a, camo, team));
        turret = this.scene.add.image(0, 0, t.key, '0').setOrigin(t.originX, t.originY).setScale(1 / this.artRes);
      }
      this.ctx.objectLayer.add(hull);
      if (turret) this.ctx.objectLayer.add(turret);
      s = { hull, turret, key };
      this.sprites.set(e.id, s);
    }
    const hullAngle = HULL_TYPES.has(e.type) ? (this.hull.get(e.id) ?? e.angle) : e.angle;
    s.hull.setVisible(true).setPosition(x, y).setFrame(String(dirIndex(hullAngle))).setDepth(y);
    if (!s.turret) {
      const b = M.BODY[e.type] ?? M.BODY.infantry;
      const m = rotZ(e.angle, b.muzzle);
      return { lift: b.height * ISO.HEIGHT, muzzle: { x: x + m[0], y: y + m[1] - b.muzzle[2] * ISO.HEIGHT } };
    }
    const tInfo = M.TURRET[e.type] ?? M.TURRET.tank;
    const pv = rotZ(hullAngle, [tInfo.pivot, 0, 0]);
    s.turret.setVisible(true).setPosition(x + pv[0], y + pv[1]).setFrame(String(dirIndex(e.angle))).setDepth(y + 0.5);
    const m = rotZ(e.angle, tInfo.muzzle);
    return {
      lift: tInfo.height * ISO.HEIGHT,
      muzzle: { x: x + pv[0] + m[0], y: y + pv[1] + m[1] - tInfo.muzzle[2] * ISO.HEIGHT },
    };
  }

  /** Korpus harakat yo'nalishiga buriladi (turganda o'zgarmaydi); minora/qurol — nishonga. */
  trackHull(e) {
    if (!HULL_TYPES.has(e.type)) return;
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

  /** Otishda stvol uchida sariq chaqnash (rasmli birlikda — modelning stvol uchida). */
  drawFlash(g, x, y, e, r, muzzle = null) {
    if (muzzle) {
      g.fillStyle(PALETTE.FLASH, 1);
      g.fillCircle(muzzle.x, muzzle.y, STYLE.FLASH_R);
      return;
    }
    const len = e.type === 'artillery' ? STYLE.ART_BARREL.len
      : e.type === 'tank' ? STYLE.TANK_BARREL.len
        : e.type === 'infantry' ? STYLE.GUN_LEN_INFANTRY : r;
    g.fillStyle(PALETTE.FLASH, 1);
    g.fillCircle(x + Math.cos(e.angle) * len, y + Math.sin(e.angle) * len, STYLE.FLASH_R);
  }

  drawHpBar(g, x, y, r, ratio) {
    const { w, h, gap } = STYLE.HP_BAR;
    const color = ratio > HEALTH_STATES.damaged ? PALETTE.HP_HIGH : ratio >= HEALTH_STATES.reallyDamaged ? PALETTE.HP_MID : PALETTE.HP_LOW;
    drawStatusBar(g, x, y - r - gap, w, h, ratio, color, PALETTE.HP_BG);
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
    for (const s of this.sprites.values()) this.destroySprite(s);
    this.sprites.clear();
    this.g.destroy();
  }
}
