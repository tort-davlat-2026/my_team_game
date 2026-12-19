// Effects3D.js — 3D jang effektlari (egasi: o'qituvchi, yadro ko'rinishi; skill: oyin-dizayni, 9-bo'lim).
// Kutubxona lentalari (portlash, chaqnash, tutun) — kameraga qaragan sprite'lar; o'qlar — 3D (yoy, raketa izi);
// portlash yorug'ligi; havo zarbasida 3D samolyot. Ovozlar SoundDirector orqali (FX[name].sound).
// Faqat CHIZADI va OVOZ chiqaradi. Qon yo'q — piyoda halok bo'lsa chang.
import * as THREE from 'three';
import { beamEffect, fireZoneEffect, strategicEffect } from '../media/StrategicEffects.js';
import { TILE_SIZE, BUILDING_STATS } from '../../sim/core/constants.js';
import { EVENTS } from '../../sim/core/Events.js';
import { tileVisibleTo } from '../../sim/core/Vision.js';
import { DESIGN, FX, SHOT_SOUND } from '../media/library.js';
import { SHEETS } from '../media/catalog.js';
import { fxKey } from '../media/Media.js';
import { STYLE3D, U } from './style3d.js';
import { planeModel } from './models.js';
import { vertexMat } from './materials.js';

const SMOKE_EVERY_MS = 450; // shikastlangan narsadan tutun oralig'i
const STEAM_EVERY_MS = 420; // mo'ridan bug'
const STEAM_LIFE_MS = 2600;
const STEAM_MAX = 60;
const TRAIL_SPACING = 0.45; // tiles
const PLANE_SPEED = 26; // plitka/soniya
const PLANE_ALT = 6;
const PLANE_FROM = 45; // nishondan shuncha uzoqdan boshlaydi (plitka)

export class Effects3D {
  constructor(scene, ctx, s3) {
    this.scene = scene;
    this.ctx = ctx;
    this.s3 = s3;
    this.world = ctx.world;
    this.enabled = true;
    this.group = new THREE.Group();
    s3.add(this.group);
    // Minalar (#80): faqat egasi (va kuzatuvchi) ko'radi — kichik qopqoqli disk
    this.mineGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.05, 10);
    this.mineMat = new THREE.MeshStandardMaterial({ color: 0x5b5f45, roughness: 0.9, emissive: 0x401010, emissiveIntensity: 0.6 });
    this.mineMeshes = new Map();
    this.textures = new Map(); // lenta → THREE.Texture (asl)
    this.live = []; // {sprite, fx, frames, t, start}
    this.emitClock = new Map(); // kalit → oxirgi chiqarilgan vaqt
    this.projectiles = new Map(); // o'q id → {mesh, start, trail}
    this.planes = [];
    this.steam = []; // bug' bulutchalari
    this.timers = [];
    // Portlash yorug'ligi (hovuz)
    this.lights = [];
    for (let i = 0; i < STYLE3D.LIGHT_POOL; i++) {
      const l = new THREE.PointLight(0xffa64d, 0, 6, 1.6);
      this.group.add(l);
      this.lights.push({ l, t: 0, power: 0 });
    }
    this.tracerGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.35, 5);
    this.tracerGeo.rotateZ(Math.PI / 2);
    this.tracerMat = new THREE.MeshBasicMaterial({ color: STYLE3D.TRACER });
    this.shellGeo = new THREE.SphereGeometry(0.07, 8, 6);
    this.shellMat = new THREE.MeshBasicMaterial({ color: 0x2b2a27 });
    this.rocketGeo = new THREE.ConeGeometry(0.05, 0.3, 6);
    this.rocketGeo.rotateZ(-Math.PI / 2);
    this.rocketMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
    this.planeGeo = planeModel();
    const ev = ctx.sim.events;
    this.offs = [
      ev.on(EVENTS.BUILDING_DESTROYED, (e) => this.onBuildingDestroyed(e)),
      ev.on(EVENTS.SUPERWEAPON_FIRED, e => strategicEffect(this, e, true)),
      ev.on(EVENTS.ABILITY_USED, (e) => this.onAbility(e)),
    ];
  }

  /** O'yinchi shu nuqtani (px) ko'radimi. */
  pointVisible(x, y, owner = null) {
    const viewer = this.ctx.countryId;
    if (!viewer || owner === viewer) return true;
    return tileVisibleTo(this.world, viewer, Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE));
  }

  texture(sheet) {
    let t = this.textures.get(sheet);
    if (t !== undefined) return t;
    t = null;
    const key = fxKey(sheet);
    if (this.scene.textures.exists(key)) {
      t = new THREE.Texture(this.scene.textures.get(key).getSourceImage());
      t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
    }
    this.textures.set(sheet, t);
    return t;
  }

  later(ms, fn) {
    this.timers.push({ left: ms, fn });
  }

  /**
   * Effekt (FX nomi) 3D nuqtada: p — THREE.Vector3 (plitka). Ovoz — px koordinatada (SoundDirector).
   */
  play3(name, p, { scale = 1, sound = true, rise = 0 } = {}) {
    const fx = FX[name];
    if (!fx) return null;
    if (sound && fx.sound) this.ctx.sound?.play(fx.sound, p.x / U, p.z / U);
    if (this.live.length >= DESIGN.FX_MAX) return null;
    const base = this.texture(fx.sheet);
    const sheet = SHEETS[fx.sheet];
    if (!base || !sheet) return null;
    const [fw, fh, n] = sheet;
    const [start, end] = fx.frames ?? [0, n - 1];
    const tex = base.clone();
    tex.repeat.set(1 / n, 1);
    tex.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({
      map: tex, transparent: true, depthWrite: false, opacity: fx.alpha ?? 1,
      blending: fx.blend === 'add' ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false,
    });
    const s = new THREE.Sprite(mat);
    const size = fw * STYLE3D.FX_PX * fx.scale * scale;
    s.scale.set(size, size * (fh / fw), 1);
    s.position.copy(p);
    s.material.rotation = Math.random() * Math.PI * 2;
    this.group.add(s);
    const e = { s, tex, n, start, end, t: 0, fps: fx.fps, rise };
    this.setFrame(e, start);
    this.live.push(e);
    return e;
  }

  setFrame(e, f) {
    e.tex.offset.x = f / e.n;
  }

  /** Px nuqtada (yerdan FX_LIFT balandda). */
  play(name, x, y, opts = {}) {
    return this.play3(name, new THREE.Vector3(x * U, opts.lift ?? STYLE3D.FX_LIFT, y * U), opts);
  }

  /** Portlash yorug'ligi. */
  flash(p, power = 4) {
    const slot = this.lights.reduce((a, b) => (a.t <= b.t ? a : b));
    slot.l.position.set(p.x, p.y + 0.6, p.z);
    slot.t = STYLE3D.LIGHT_MS;
    slot.power = power;
  }

  /** Otish: stvol uchida chaqnash va qurol ovozi. p — THREE.Vector3 (stvol uchi). */
  shot(type, p, angle, owner) {
    const x = p.x / U;
    const y = p.z / U;
    if (!this.pointVisible(x, y, owner)) return;
    const snd = SHOT_SOUND[type];
    if (snd) this.ctx.sound?.play(snd, x, y);
    this.play3('muzzle', p, { scale: type === 'infantry' ? 0.35 : 0.8, sound: false });
    if (type !== 'infantry') this.flash(p, 1.5);
  }

  /** Birlik halok: portlash (texnika) yoki chang (piyoda). Qoldiqni Units3D qo'yadi. */
  unitDied(e) {
    if (!this.pointVisible(e.x, e.y, e.owner)) return;
    if (e.type === 'infantry') {
      this.play('infantryDeath', e.x, e.y, { lift: 0.15 });
      return;
    }
    const big = e.type === 'special' ? 1.3 : 1;
    const p = this.play('vehicleDeath', e.x, e.y, { scale: big, lift: 0.35 });
    this.flash(new THREE.Vector3(e.x * U, 0.3, e.y * U), 5 * big);
    if (p) this.later(250, () => this.play('smoke', e.x, e.y, { scale: 1.2, sound: false, rise: 0.6, lift: 0.5 }));
  }

  onBuildingDestroyed(e) {
    const st = BUILDING_STATS[e.type];
    if (!st) return;
    const cx = (e.tx + st.w / 2) * TILE_SIZE;
    const cy = (e.ty + st.h / 2) * TILE_SIZE;
    if (!this.pointVisible(cx, cy, e.owner)) return;
    if (e.type === 'wall') {
      this.play('splash', cx, cy);
      return;
    }
    this.play('buildingDeath', cx, cy, { scale: Math.max(st.w, st.h) / 3, lift: 0.8 });
    this.flash(new THREE.Vector3(cx * U, 0.8, cy * U), 9);
    const corners = [[0.25, 0.3], [0.75, 0.25], [0.3, 0.75], [0.72, 0.7]];
    corners.forEach(([fx, fy], i) => {
      this.later(120 + i * 140, () => this.play('buildingDeathExtra', (e.tx + st.w * fx) * TILE_SIZE, (e.ty + st.h * fy) * TILE_SIZE, { sound: false, lift: 0.6 }));
    });
    this.later(700, () => this.play('smoke', cx, cy, { scale: 2, sound: false, rise: 1.2, lift: 1 }));
  }

  /** Havo zarbasi: samolyot past uchib o'tadi, keyin portlashlar. */
  onAbility(e) {
    if (e.ability !== 'airStrike') return;
    const tx = e.x * U;
    const tz = e.y * U;
    const dir = new THREE.Vector3(1, 0, -1).normalize(); // chap-pastdan o'ng-yuqoriga
    const plane = new THREE.Mesh(this.planeGeo, vertexMat('plane'));
    plane.castShadow = true;
    plane.position.set(tx - dir.x * PLANE_FROM, PLANE_ALT, tz - dir.z * PLANE_FROM);
    plane.rotation.y = -Math.atan2(dir.z, dir.x);
    this.group.add(plane);
    this.planes.push({ plane, dir, left: (2 * PLANE_FROM) / PLANE_SPEED * 1000 });
    this.ctx.sound?.play('samolyot', e.x, e.y);
    const hitAt = (PLANE_FROM / PLANE_SPEED) * 1000 + 300;
    this.later(hitAt, () => {
      this.play('airstrike', e.x, e.y, { scale: e.radius ? 2.6 : 1.3, lift: 0.6 });
      this.flash(new THREE.Vector3(tx, 0.6, tz), 10);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const r = TILE_SIZE * (e.radius ? e.radius * 0.7 : 1.4);
        this.later(90 * (i + 1), () => this.play('splash', e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, { sound: i === 0 }));
      }
    });
  }

  /** Shikastlangan texnika / yonayotgan bino tutuni (kalit bo'yicha siyrak). x, z — plitka, y — balandlik. */
  smokeAt(key, x, y, z, big = false) {
    const now = this.scene.time.now;
    if (now - (this.emitClock.get(key) ?? -1e9) < SMOKE_EVERY_MS) return;
    this.emitClock.set(key, now);
    if (this.ctx.countryId && !this.pointVisible(x / U, z / U)) return;
    this.play3('smoke', new THREE.Vector3(x, y, z), { scale: big ? 1.4 : 0.8, sound: false, rise: big ? 1.4 : 0.8 });
  }

  /** Bug' uchun yumshoq oq dog' (bir marta chiziladi). */
  steamTexture() {
    if (this.steamTex) return this.steamTex;
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 64;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.5, 'rgba(240,243,245,0.45)');
    g.addColorStop(1, 'rgba(235,238,240,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    this.steamTex = new THREE.CanvasTexture(cv);
    this.steamTex.colorSpace = THREE.SRGBColorSpace;
    return this.steamTex;
  }

  /** Mo'ri bug'i (zavod, elektr stansiyasi) — oq, yumshoq: ko'tariladi, kengayadi, eriydi. */
  steamAt(key, x, y, z) {
    const now = this.scene.time.now;
    if (now - (this.emitClock.get(key) ?? -1e9) < STEAM_EVERY_MS) return;
    this.emitClock.set(key, now);
    if (this.ctx.countryId && !this.pointVisible(x / U, z / U)) return;
    if (this.steam.length >= STEAM_MAX) return;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.steamTexture(), transparent: true, depthWrite: false, opacity: 0.8 }));
    s.position.set(x + (Math.random() - 0.5) * 0.1, y, z + (Math.random() - 0.5) * 0.1);
    s.scale.setScalar(0.4);
    this.group.add(s);
    this.steam.push({ s, t: 0 });
  }

  /** O'qlar: 3D da uchadi (snaryad — yoy bo'ylab, raketa — iz bilan); yo'qolsa — tekkan joyda effekt. */
  updateProjectiles(alpha) {
    if (!this.world.projectiles.length && !this.projectiles.size) return;
    const now = new Set();
    for (const p of this.world.projectiles) {
      now.add(p.id);
      const x = p.prevX + (p.x - p.prevX) * alpha;
      const y = p.prevY + (p.y - p.prevY) * alpha;
      let v = this.projectiles.get(p.id);
      if (!v) {
        const kind = p.sourceType === 'special' || (p.splash > 0 && p.sourceType !== 'artillery') ? 'rocket'
          : p.splash > 0 ? 'shell' : 'tracer';
        const mesh = new THREE.Mesh(kind === 'rocket' ? this.rocketGeo : kind === 'shell' ? this.shellGeo : this.tracerGeo,
          kind === 'rocket' ? this.rocketMat : kind === 'shell' ? this.shellMat : this.tracerMat);
        this.group.add(mesh);
        v = { mesh, kind, sx: p.prevX, sy: p.prevY, last: { x: p.x, y: p.y, tx: p.tx, ty: p.ty, splash: p.splash, type: p.sourceType, owner: p.owner }, trail: null };
        this.projectiles.set(p.id, v);
      }
      v.last.x = p.x;
      v.last.y = p.y;
      const visible = this.pointVisible(x, y, p.owner);
      v.mesh.visible = visible;
      if (!visible) {
        v.trail = null;
        continue;
      }
      let pitch = 0;
      // Balandlik: o'q — stvol balandligida; snaryad — yoy (boshlanishdan nishongacha)
      let h = 0.3;
      if (v.kind !== 'tracer') {
        const total = Math.hypot(p.tx - v.sx, p.ty - v.sy) || 1;
        const t = Math.min(1, Math.hypot(x - v.sx, y - v.sy) / total);
        const height = STYLE3D.SHELL_ARC * Math.min(1, total * U / 8);
        h = 0.35 + Math.sin(t * Math.PI) * height;
        pitch = Math.atan2(Math.PI * height * Math.cos(t * Math.PI), total * U);
      }
      const ang = Math.atan2(p.ty - v.sy, p.tx - v.sx);
      v.mesh.position.set(x * U, h, y * U);
      v.mesh.rotation.set(0, -ang, pitch, 'YXZ');
      if (v.kind === 'rocket') {
        const pos = v.mesh.position;
        if (!v.trail) v.trail = pos.clone();
        const distance = v.trail.distanceTo(pos);
        const count = Math.min(4, Math.floor(distance / TRAIL_SPACING));
        for (let i = count; i > 0; i--) {
          const point = pos.clone().lerp(v.trail, i * TRAIL_SPACING / distance);
          if (this.live.length >= DESIGN.FX_MAX * 0.8) break;
          if (!this.pointVisible(point.x / U, point.z / U, p.owner)) continue;
          const e = this.play3('smoke', point, { scale: 0.35, sound: false, rise: 0.3 });
          if (e) e.s.material.opacity = 0.45;
        }
        if (count) v.trail.lerp(pos, 1 - (distance % TRAIL_SPACING) / distance);
      }
    }
    for (const [id, v] of this.projectiles) {
      if (now.has(id)) continue;
      this.group.remove(v.mesh);
      this.projectiles.delete(id);
      const l = v.last;
      const x = l.splash > 0 ? l.tx : l.x;
      const y = l.splash > 0 ? l.ty : l.y;
      if (!this.pointVisible(x, y)) continue;
      if (l.splash > 0) {
        this.play('splash', x, y, { scale: Math.min(1.6, 0.6 + l.splash / TILE_SIZE / 2) });
        this.flash(new THREE.Vector3(x * U, 0.3, y * U), 3);
      } else this.play(l.type === 'tower' || l.type === 'tank' ? 'shellHit' : 'hit', x, y, { lift: 0.3 });
    }
  }

  /** Mina belgilari: dunyodagi minalar bilan moslash (o'yinchi faqat o'zinikini ko'radi). */
  updateMines() {
    const mines = this.world.mines ?? [];
    if (!mines.length && !this.mineMeshes.size) return;
    const viewer = this.ctx.countryId;
    const keep = new Set();
    for (const m of mines) {
      if (viewer && m.owner !== viewer) continue;
      keep.add(m.id);
      if (this.mineMeshes.has(m.id)) continue;
      const mesh = new THREE.Mesh(this.mineGeo, this.mineMat);
      mesh.position.set(m.x * U, 0.06, m.y * U);
      this.group.add(mesh);
      this.mineMeshes.set(m.id, mesh);
    }
    for (const [id, mesh] of this.mineMeshes) {
      if (keep.has(id)) continue;
      this.group.remove(mesh);
      this.mineMeshes.delete(id);
    }
  }

  update(alpha, deltaMs = 16) {
    beamEffect(this, true);
    fireZoneEffect(this, true);
    this.updateMines();
    // Kechiktirilgan effektlar
    const due = [];
    this.timers = this.timers.filter((t) => {
      t.left -= deltaMs;
      if (t.left > 0) return true;
      due.push(t.fn);
      return false;
    });
    for (const fn of due) fn();
    this.updateProjectiles(alpha);
    // Lenta kadrlari
    const keep = [];
    for (const e of this.live) {
      e.t += deltaMs;
      const f = e.start + Math.floor((e.t / 1000) * e.fps);
      if (f > e.end) {
        this.group.remove(e.s);
        e.s.material.dispose();
        e.tex.dispose();
        continue;
      }
      this.setFrame(e, f);
      if (e.rise) e.s.position.y += (e.rise * deltaMs) / 1000;
      keep.push(e);
    }
    this.live = keep;
    // Bug': ko'tariladi, kengayadi, eriydi
    this.steam = this.steam.filter((p) => {
      p.t += deltaMs;
      const k = p.t / STEAM_LIFE_MS;
      if (k >= 1) {
        this.group.remove(p.s);
        p.s.material.dispose();
        return false;
      }
      p.s.position.y += (0.9 * deltaMs) / 1000;
      p.s.position.x += (0.15 * deltaMs) / 1000; // shamol
      p.s.scale.setScalar(0.4 + k * 1.3);
      p.s.material.opacity = 0.75 * (1 - k);
      return true;
    });
    // Yorug'lik so'nadi
    for (const s of this.lights) {
      s.t = Math.max(0, s.t - deltaMs);
      s.l.intensity = (s.t / STYLE3D.LIGHT_MS) * s.power * 3;
    }
    // Samolyotlar
    this.planes = this.planes.filter((p) => {
      p.left -= deltaMs;
      const d = (PLANE_SPEED * deltaMs) / 1000;
      p.plane.position.x += p.dir.x * d;
      p.plane.position.z += p.dir.z * d;
      if (p.left > 0) return true;
      this.group.remove(p.plane);
      return false;
    });
  }

  destroy() {
    for (const off of this.offs) off();
    this.s3.remove(this.group);
    for (const e of this.live) {
      e.s.material.dispose();
      e.tex.dispose();
    }
    for (const t of this.textures.values()) t?.dispose();
    for (const p of this.steam) p.s.material.dispose();
    this.steamTex?.dispose();
    this.tracerGeo.dispose();
    this.shellGeo.dispose();
    this.rocketGeo.dispose();
    this.planeGeo.dispose();
    this.tracerMat.dispose();
    this.shellMat.dispose();
    this.rocketMat.dispose();
  }
}
