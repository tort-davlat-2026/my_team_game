// Effects.js — jang effektlari (egasi: o'qituvchi, yadro ko'rinishi). Dizayn: .claude/skills/oyin-dizayni.
// Otishda chaqnash, o'q tekkan joyda uchqun, portlashlar, kuygan texnika qoldig'i, bino xarobasi, shikastlangan
// texnikadan tutun, havo zarbasida samolyot. Faqat CHIZADI va OVOZ chiqaradi: sim.world ni o'qiydi, o'zgartirmaydi.
// Hurmat qoidasi: qon yo'q — piyoda halok bo'lsa faqat chang/tutun.
import { beamEffect, fireZoneEffect, strategicEffect } from '../media/StrategicEffects.js';
import { TILE_SIZE, BUILDING_STATS } from '../../sim/core/constants.js';
import { EVENTS } from '../../sim/core/Events.js';
import { tileVisibleTo } from '../../sim/core/Vision.js';
import { DESIGN, FX, SHOT_SOUND } from './library.js';
import { FRAMES } from './catalog.js';
import { fxKey } from './Media.js';

/** Effekt uslubi (faqat ko'rinish). */
const STYLE = Object.freeze({
  CULL_MARGIN: TILE_SIZE * 3,
  SMOKE_EVERY_MS: 450, // shikastlangan texnikadan tutun oralig'i
  SMOKE_RISE: 14, // tutun yuqoriga ko'tarilishi (px)
  BURN_HP_RATIO: 0.35, // bino shundan past — yonadi (tutun)
  PLANE: Object.freeze({ img: 'samolyot/Aircraft_05', shadow: 'samolyot/Aircraft_05_shadow', scale: 0.55, speed: 0.9, shadowDx: 40, shadowDy: 60 }),
  PLANE_BLAST_DELAY_MS: 380, // samolyot nishon ustidan o'tgach portlash
  BLASTS_AROUND: 4, // havo zarbasida qo'shimcha portlashlar
  // Katta havo zarbasi (Savron #63, 2026-12-20): radius 2 → 1.2, radius 4 → 2.6 (3D bilan bir xil nisbat)
  STRIKE_SCALE_BASE: 1.2,
  STRIKE_SCALE_PER_TILE: 0.7,
  STRIKE_RING_MS: 520, // zarba to'lqini halqasi
  STRIKE_RING_WIDTH: 6,
  STRIKE_COLUMN: 6, // tutun ustuni: shuncha puff ketma-ket yuqoriga ko'tariladi
  STRIKE_COLUMN_EVERY_MS: 140,
  STRIKE_COLUMN_RISE: 26,
});

export class Effects {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx (media, sound, decalLayer, objectLayer) */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.live = []; // o'ynayotgan effekt rasmlari
    this.decals = []; // {img, born, life, fade}
    this.planes = [];
    this.lastProjectiles = new Map(); // o'q id → oxirgi holati (yo'qolsa — tekkan)
    this.smokeClock = 0;
    this.enabled = !!ctx.media?.ready;
    const ev = ctx.sim.events;
    this.offs = [
      ev.on(EVENTS.BUILDING_DESTROYED, (e) => this.onBuildingDestroyed(e)),
      ev.on(EVENTS.SUPERWEAPON_FIRED, e => strategicEffect(this, e, false)),
      ev.on(EVENTS.ABILITY_USED, (e) => this.onAbility(e)),
    ];
  }

  /** O'yinchi shu nuqtani ko'radimi (kuzatuvchi — hammasini; tuman: CONTRACTS §5.3). */
  pointVisible(x, y, owner = null) {
    const viewer = this.ctx.countryId;
    if (!viewer || owner === viewer) return true;
    return tileVisibleTo(this.ctx.world, viewer, Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE));
  }

  /** Kamera ko'rib turgan joymi (+ chet). */
  onScreen(x, y, margin = STYLE.CULL_MARGIN) {
    const v = this.scene.cameras.main.worldView;
    return x >= v.x - margin && x <= v.right + margin && y >= v.y - margin && y <= v.bottom + margin;
  }

  /**
   * Bitta animatsiya: FX dagi nom bo'yicha. Ekrandan tashqarida yoki chegara to'lgan bo'lsa — chizilmaydi
   * (ovoz baribir chalinadi — SoundDirector o'zi masofani hisoblaydi).
   */
  play(name, x, y, { scale = 1, rotation = 0, depth = null, sound = true } = {}) {
    const fx = FX[name];
    if (!fx) return null;
    if (sound && fx.sound) this.ctx.sound?.play(fx.sound, x, y);
    if (!this.enabled || !this.onScreen(x, y) || this.live.length >= DESIGN.FX_MAX) return null;
    const key = `fx-anim-${name}`;
    if (!this.scene.anims.exists(key)) return null;
    const s = this.scene.add.sprite(x, y, fxKey(fx.sheet)).setScale(fx.scale * scale).setRotation(rotation);
    if (fx.blend === 'add') s.setBlendMode('ADD');
    if (fx.alpha) s.setAlpha(fx.alpha);
    s.setDepth(depth ?? y + 40);
    this.ctx.objectLayer.add(s);
    s.play(key);
    s.once('animationcomplete', () => s.destroy());
    this.live.push(s);
    return s;
  }

  /** Otish: chaqnash (stvol uchida, yo'nalishda) va qurol ovozi. Chaqiruvchi — UnitRenderer/BuildingRenderer. */
  shot(type, x, y, angle, owner) {
    if (!this.pointVisible(x, y, owner)) return;
    const snd = SHOT_SOUND[type];
    if (snd) this.ctx.sound?.play(snd, x, y);
    // Chaqnash rasmi o'ngga qaragan lenta — burchak to'g'ridan-to'g'ri
    this.play('muzzle', x, y, { rotation: angle, scale: type === 'infantry' ? 0.45 : 1, sound: false });
  }

  /** Birlik halok bo'ldi: portlash (texnika) yoki chang (piyoda), texnikadan — kuygan qoldiq. */
  unitDied(e, wreck = null) {
    if (!this.pointVisible(e.x, e.y, e.owner)) return;
    if (e.type === 'infantry') {
      this.play('infantryDeath', e.x, e.y);
      return;
    }
    this.play('vehicleDeath', e.x, e.y, { scale: e.type === 'special' ? 1.3 : 1 });
    if (wreck && this.enabled) {
      for (const part of wreck) {
        if (!part.key) continue;
        const img = this.scene.add.image(part.x, part.y, part.key).setRotation(part.rotation).setScale(part.scale);
        if (part.origin) img.setOrigin(part.origin[0], part.origin[1]);
        this.addDecal(img, DESIGN.WRECK_MS, DESIGN.WRECK_FADE_MS);
      }
    }
  }

  /** Bino vayron bo'ldi: katta portlash, bir necha kichigi, xaroba (bo'lsa). */
  onBuildingDestroyed(e) {
    const st = BUILDING_STATS[e.type];
    if (!st) return;
    const w = st.w * TILE_SIZE;
    const h = st.h * TILE_SIZE;
    const cx = e.tx * TILE_SIZE + w / 2;
    const cy = e.ty * TILE_SIZE + h / 2;
    if (!this.pointVisible(cx, cy, e.owner)) return;
    if (e.type === 'wall') {
      this.play('splash', cx, cy);
      return;
    }
    this.play('buildingDeath', cx, cy, { scale: Math.max(w, h) / (TILE_SIZE * 3) });
    // Qo'shimcha portlashlar binoning burchaklarida (tartibi doim bir xil)
    const corners = [[0.25, 0.3], [0.75, 0.25], [0.3, 0.75], [0.72, 0.7]];
    corners.forEach(([fx, fy], i) => {
      this.scene.time.delayedCall(120 + i * 140, () => this.play('buildingDeathExtra', e.tx * TILE_SIZE + w * fx, e.ty * TILE_SIZE + h * fy, { sound: false }));
    });
    const look = this.ctx.media?.buildingLook(e.owner, e.type);
    if (look?.ruin && FRAMES[look.ruin] && this.enabled) {
      const img = this.scene.add.image(cx, cy, FRAMES[look.ruin][0], look.ruin);
      img.setDisplaySize(w * 0.95, h * 0.95);
      this.addDecal(img, DESIGN.RUIN_MS, DESIGN.RUIN_FADE_MS);
    }
  }

  /** General kuchi: havo zarbasi — samolyot o'tadi, keyin portlashlar. Boshqa kuchlar — HUD/qoidada. */
  onAbility(e) {
    if (e.ability !== 'airStrike') return;
    if (!this.enabled) {
      this.play('airstrike', e.x, e.y);
      return;
    }
    // Samolyot xarita chetidan (chap-past) nishon ustidan o'ng-yuqoriga uchadi
    const ang = -Math.PI / 4;
    const dist = 900;
    const sx = e.x - Math.cos(ang) * dist;
    const sy = e.y - Math.sin(ang) * dist;
    const P = STYLE.PLANE;
    const shadow = this.ctx.media.frame(P.shadow);
    const body = this.ctx.media.frame(P.img);
    if (!body) return;
    const rot = ang + Math.PI / 2;
    const plane = this.scene.add.image(sx, sy, body.key, body.frame).setRotation(rot).setScale(P.scale).setDepth(1e6);
    const sh = shadow ? this.scene.add.image(sx + P.shadowDx, sy + P.shadowDy, shadow.key, shadow.frame).setRotation(rot).setScale(P.scale).setAlpha(0.5).setDepth(1e6 - 1) : null;
    this.ctx.objectLayer.add(sh ? [sh, plane] : [plane]);
    this.planes.push({ plane, sh, vx: Math.cos(ang) * P.speed, vy: Math.sin(ang) * P.speed, left: 2 * dist / P.speed });
    this.ctx.sound?.play('samolyot', e.x, e.y);
    const hitAt = dist / P.speed + STYLE.PLANE_BLAST_DELAY_MS;
    this.scene.time.delayedCall(hitAt, () => {
      const big = e.radius ? STYLE.STRIKE_SCALE_BASE + (e.radius - 2) * STYLE.STRIKE_SCALE_PER_TILE : STYLE.STRIKE_SCALE_BASE;
      this.play('airstrike', e.x, e.y, { scale: big });
      if (e.radius) this.shockwave(e.x, e.y, e.radius * TILE_SIZE, big);
      for (let i = 0; i < STYLE.BLASTS_AROUND; i++) {
        const a = (i / STYLE.BLASTS_AROUND) * Math.PI * 2 + 0.4;
        const r = TILE_SIZE * 1.4;
        this.scene.time.delayedCall(90 * (i + 1), () => this.play('splash', e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, { sound: i === 0 }));
      }
    });
  }

  /** Yerdagi iz (qoldiq, xaroba): pastki qatlamda, vaqt o'tib so'nadi. */
  /**
   * Zarba to'lqini halqasi va tutun ustuni (katta havo zarbasi, #63): halqa radiusgacha kengayib so'nadi,
   * ustun — ketma-ket yuqoriga ko'tariladigan puff'lar ("qo'ziqorin"). Faqat ko'rinish, qoida o'zgarmaydi.
   */
  shockwave(x, y, radiusPx, scale) {
    if (!this.enabled || !this.onScreen(x, y)) return;
    const ring = this.scene.add.circle(x, y, TILE_SIZE * 0.5).setStrokeStyle(STYLE.STRIKE_RING_WIDTH, 0xfff1c2, 0.9).setDepth(y + 41);
    this.ctx.objectLayer.add(ring);
    this.scene.tweens.add({
      targets: ring, radius: radiusPx, alpha: 0, duration: STYLE.STRIKE_RING_MS, ease: 'Cubic.Out',
      onUpdate: () => ring.setStrokeStyle(STYLE.STRIKE_RING_WIDTH * ring.alpha + 1, 0xfff1c2, ring.alpha),
      onComplete: () => ring.destroy(),
    });
    for (let i = 0; i < STYLE.STRIKE_COLUMN; i++) {
      this.scene.time.delayedCall(STYLE.STRIKE_COLUMN_EVERY_MS * (i + 1), () => {
        const s = this.play('smoke', x, y - STYLE.STRIKE_COLUMN_RISE * i, { scale: scale * (0.9 + i * 0.25), sound: false, depth: y + 42 + i });
        if (s) this.scene.tweens.add({ targets: s, y: s.y - STYLE.STRIKE_COLUMN_RISE, duration: 600, ease: 'Sine.Out' });
      });
    }
  }

  addDecal(img, life, fade) {
    (this.ctx.decalLayer ?? this.ctx.objectLayer).add(img);
    this.decals.push({ img, age: 0, life, fade });
  }

  /** O'qlar: yo'qolgan o'q — tekkan joyda uchqun yoki portlash. */
  trackProjectiles() {
    const now = new Map();
    for (const p of this.ctx.world.projectiles) now.set(p.id, p);
    for (const [id, p] of this.lastProjectiles) {
      if (now.has(id)) continue;
      const x = p.splash > 0 ? p.tx : p.x;
      const y = p.splash > 0 ? p.ty : p.y;
      if (!this.pointVisible(x, y)) continue;
      if (p.splash > 0) this.play('splash', x, y, { scale: Math.min(1.6, 0.6 + p.splash / TILE_SIZE / 2) });
      else this.play(p.sourceType === 'tower' || p.sourceType === 'tank' ? 'shellHit' : 'hit', x, y);
    }
    // Faqat kerakli maydonlar saqlanadi (o'q obyekti sim'niki — unga tegmaymiz)
    this.lastProjectiles.clear();
    for (const [id, p] of now) this.lastProjectiles.set(id, { x: p.x, y: p.y, tx: p.tx, ty: p.ty, splash: p.splash, sourceType: p.sourceType });
  }

  /** Shikastlangan texnika va yonayotgan binodan tutun (vaqti-vaqti bilan). */
  emitSmoke(deltaMs) {
    this.smokeClock += deltaMs;
    if (this.smokeClock < STYLE.SMOKE_EVERY_MS) return;
    this.smokeClock = 0;
    for (const e of this.ctx.world.entities.values()) {
      if (e.hp <= 0 || e.hp >= e.maxHp || e.type === 'infantry' || e.type === 'wall') continue;
      const limit = e.kind === 'unit' ? DESIGN.SMOKE_HP_RATIO : STYLE.BURN_HP_RATIO;
      if (e.hp / e.maxHp > limit) continue;
      if (e.kind === 'building' && !e.completed) continue;
      const x = e.kind === 'unit' ? e.x : e.x ?? (e.tx + e.w / 2) * TILE_SIZE;
      const y = e.kind === 'unit' ? e.y : e.y ?? (e.ty + e.h / 2) * TILE_SIZE;
      if (!this.onScreen(x, y) || !this.pointVisible(x, y, e.owner)) continue;
      const s = this.play('smoke', x, y - 4, { scale: e.kind === 'unit' ? 0.7 : 1.3, sound: false, depth: y + 60 });
      if (s) this.scene.tweens.add({ targets: s, y: y - 4 - STYLE.SMOKE_RISE, duration: 900 });
    }
  }

  update(_alpha, deltaMs = 16) {
    beamEffect(this, false);
    fireZoneEffect(this, false);
    this.live = this.live.filter((s) => s.active);
    this.trackProjectiles();
    this.emitSmoke(deltaMs);
    // Izlar so'nadi
    const keep = [];
    for (const d of this.decals) {
      d.age += deltaMs;
      if (d.age >= d.life) {
        d.img.destroy();
        continue;
      }
      const left = d.life - d.age;
      d.img.setAlpha(left < d.fade ? left / d.fade : 1);
      keep.push(d);
    }
    this.decals = keep;
    // Samolyotlar
    for (const p of this.planes) {
      p.left -= deltaMs;
      p.plane.x += p.vx * deltaMs;
      p.plane.y += p.vy * deltaMs;
      if (p.sh) {
        p.sh.x += p.vx * deltaMs;
        p.sh.y += p.vy * deltaMs;
      }
    }
    this.planes = this.planes.filter((p) => {
      if (p.left > 0) return true;
      p.plane.destroy();
      p.sh?.destroy();
      return false;
    });
  }

  destroy() {
    for (const off of this.offs) off();
    for (const s of this.live) if (s.active) s.destroy();
    for (const d of this.decals) d.img.destroy();
    for (const p of this.planes) {
      p.plane.destroy();
      p.sh?.destroy();
    }
    this.live = [];
    this.decals = [];
    this.planes = [];
  }
}
