// Units3D.js — birliklarning 3D ko'rinishi (egasi: o'qituvchi, yadro ko'rinishi). Faqat CHIZADI: world'ni o'qiydi.
// Korpus harakat yo'nalishiga, minora/qurol — nishonga (unit.angle) buriladi. Tuman: dushman faqat ko'rinib tursa.
// Ko'rinish: zona.skin (kamuflyaj, tint, ko'rinish nomi) — kutubxonadagi nomlar 3D modellarga mos (models.js).
import * as THREE from 'three';
import { COUNTRIES, colorToNumber } from '../../countries/index.js';
import { UNIT_TUNING, TERRAIN } from '../../sim/core/constants.js';
import { EVENTS } from '../../sim/core/Events.js';
import { tileVisibleTo } from '../../sim/core/Vision.js';
import { visibleOnMap } from '../visibility.js';
import { resolveSkin, DESIGN } from '../media/library.js';
import { STYLE3D, CAMO_COLORS, U } from './style3d.js';
import { vertexMat, flatMat, withFog } from './materials.js';
import { unitModel } from './models.js';
import { zonaModel3D } from './zonaKit.js';
import { JetTrails3D } from './JetTrails3D.js';
import { GroundTracks3D } from './GroundTracks3D.js';
import { GLB_MODELS, glbNameFor, readyGlb, createGlbView, updateGlbView, dropGlbView } from './GlbUnits3D.js';

const HULL_TYPES = new Set(['tank', 'artillery', 'special', 'builder', 'collector', 'ship', 'sachsen', 'gepard', 'ch53']);
const MIN_MOVE = 0.05; // korpus burilishi uchun eng kam siljish (px/tik)
const TURN_RATE = 9; // korpus burilish silliqligi (1/soniya)

/** Burchakni [-π, π] oralig'iga. */
function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

export class Units3D {
  constructor(scene, ctx, s3) {
    this.scene = scene;
    this.ctx = ctx;
    this.s3 = s3;
    this.world = ctx.world;
    this.group = new THREE.Group();
    s3.add(this.group);
    this.models = new Map(); // kalit → model (geometriya keshi)
    this.views = new Map(); // id → view
    this.palettes = new Map();
    this.glbCount = new Map(); // GLB nomi → faol nusxalar soni (GLB_MODELS[*].maxInstances)
    this.lod = 'lo'; // kamera zoomiga qarab (updateLod)
    this.ringGeo = new THREE.RingGeometry(1, 1.14, 32);
    this.ringGeo.rotateX(-Math.PI / 2);
    this.ringMat = flatMat(STYLE3D.SELECT_RING, { transparent: true, opacity: 0.95, depthWrite: false });
    this.wreckMat = withFog(new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 1, flatShading: true }));
    this.wrecks = [];
    this.offKilled = ctx.sim.events.on(EVENTS.UNIT_KILLED, (e) => this.onKilled(e));
    // Reaktiv samolyot: oq iz va yerdagi soya (JetFlight; o'qituvchi qarori 2026-12-18)
    this.trails = new JetTrails3D(this.group);
    this.tracks = new GroundTracks3D(this.group);
    this.jetShadowGeo = new THREE.CircleGeometry(0.34, 20);
    this.jetShadowGeo.rotateX(-Math.PI / 2);
    this.jetShadowGeo.scale(1.4, 1, 0.8);
    this.jetShadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false });
  }

  /** Davlat ranglari va terisi (kamuflyaj × tint). */
  palette(owner) {
    let p = this.palettes.get(owner);
    if (!p) {
      const skin = resolveSkin(owner, COUNTRIES[owner]?.zona?.skin ?? null);
      const cfg = this.world.countries[owner]?.config ?? COUNTRIES[owner]?.config;
      const camo = new THREE.Color(CAMO_COLORS[skin.camo] ?? CAMO_COLORS['']).multiply(new THREE.Color(skin.tint));
      p = { skin, camo: camo.getHex(), team: cfg ? colorToNumber(cfg.colors.primary) : 0x9ca3af };
      this.palettes.set(owner, p);
    }
    return p;
  }

  modelFor(e) {
    const p = this.palette(e.owner);
    const look = p.skin.units[e.type] ?? 'standart';
    const loaded = e.type === 'collector' && (e.carry ?? 0) > 0;
    const key = `${e.type}|${look}|${e.owner}|${loaded ? 1 : 0}|${this.lod}`;
    let m = this.models.get(key);
    if (!m) {
      const detail = COUNTRIES[e.owner]?.zona?.vehicleDetail3D;
      // Avval zonaning to'liq modeli (zona.unitModel3D, §9.4), bermasa — umumiy model + zona detali.
      m = zonaModel3D(e.owner, 'unitModel3D', e.type, { lod: this.lod, loaded, look, camo: p.camo, team: p.team })
        ?? unitModel(e.type, look, { camo: p.camo, team: p.team, detail }, loaded, this.lod);
      m.key = key;
      this.models.set(key, m);
    }
    return m;
  }

  /** Birlik ko'rinishini yaratadi (yoki model almashganda qayta). */
  viewFor(e) {
    const model = this.modelFor(e);
    let v = this.views.get(e.id);
    if (v && v.model === model) return v;
    if (v) this.dropView(v);
    const root = new THREE.Group();
    const mat = e.owner === 'germany' ? vertexMat('de-unit', { roughness: 0.64, metalness: 0.26 }) : vertexMat('unit');
    const hull = new THREE.Mesh(model.hull, mat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    root.add(hull);
    let turret = null;
    if (model.turret) {
      turret = new THREE.Mesh(model.turret, mat);
      turret.position.set(...model.pivot);
      turret.castShadow = true;
      root.add(turret);
    }
    const legs = model.legs?.map(({ geo, pivot }) => {
      const limb = new THREE.Mesh(geo, mat);
      limb.position.set(...pivot);
      limb.castShadow = true;
      root.add(limb);
      return limb;
    });
    const ring = new THREE.Mesh(this.ringGeo, this.ctx.countryId === 'germany' ? flatMat(0xd4bd79, { transparent: true, opacity: 0.88, depthWrite: false }) : this.ringMat);
    const r = (UNIT_TUNING.RADIUS_PX[e.archetype] ?? UNIT_TUNING.RADIUS_PX.infantry) * U * 1.25;
    ring.scale.setScalar(r);
    ring.position.y = 0.02;
    ring.visible = false;
    this.group.add(ring);
    this.group.add(root);
    v = { root, legs, hull, turret, ring, model, heading: e.angle, hp: e.hp, hitMs: 0, shot: e.lastShotTick ?? null, bob: e.id * 0.37 };
    if (e.jet) {
      // Burilishda qiyshayish uchun: avval yo'nalish (Y), keyin o'z o'qi atrofida (X) aylanadi
      root.rotation.order = 'YXZ';
      v.jet = true;
      v.alt = e.flight?.mode === 'rearm' ? STYLE3D.JET_LANDED : STYLE3D.JET_ALT;
      v.bank = 0;
      v.prevHeading = e.angle;
      v.shadow = new THREE.Mesh(this.jetShadowGeo, this.jetShadowMat);
      this.group.add(v.shadow);
    }
    this.views.set(e.id, v);
    return v;
  }

  /**
   * Zona `unitGlb3D` tanlagan bo'lsa va GLB yuklangan bo'lsa — protsedur korpus/minora yashiriladi, o'rniga GLB nusxa.
   * Minora obyekti ko'rinmas holda buriladi: stvol uchi (muzzleOf) va qoldiq protsedur modeldan olinadi.
   */
  attachGlb(e, v) {
    if (v.glb !== undefined) return;
    const name = glbNameFor(COUNTRIES[e.owner]?.zona, e.type);
    if (!name) {
      v.glb = null;
      return;
    }
    const gltf = readyGlb(name);
    if (!gltf) return; // hali yuklanmoqda — keyingi kadrda yana
    const used = this.glbCount.get(name) ?? 0;
    if (used >= GLB_MODELS[name].maxInstances) return; // chegara: biri yo'qolsa, keyingi kadrda shu birlik oladi
    this.glbCount.set(name, used + 1);
    v.glb = createGlbView(name, gltf);
    v.root.add(v.glb.obj);
    v.hull.visible = false;
    if (v.turret) v.turret.visible = false;
  }

  dropView(v) {
    if (v.glb) {
      dropGlbView(v.glb);
      this.glbCount.set(v.glb.name, (this.glbCount.get(v.glb.name) ?? 1) - 1);
      v.glb = null;
    }
    this.group.remove(v.root);
    this.group.remove(v.ring);
    if (v.shadow) this.group.remove(v.shadow);
  }

  /** O'yinchi shu nuqtadagi `owner` narsasini ko'radimi. */
  pointVisible(owner, x, y) {
    const viewer = this.ctx.countryId;
    if (!viewer || owner === viewer) return true;
    return tileVisibleTo(this.world, viewer, Math.floor(x * U), Math.floor(y * U));
  }

  /** Halok: portlash (Effects3D) va kuygan qoldiq (oxirgi holatdagi model, qoraygan). */
  onKilled(e) {
    const v = this.views.get(e.unitId);
    if (!this.pointVisible(e.owner, e.x, e.y)) return;
    this.ctx.fx?.unitDied?.(e);
    if (!v || e.archetype === 'infantry') return;
    const wreck = new THREE.Group();
    wreck.position.copy(v.root.position);
    if (v.jet) wreck.position.y = 0.05; // urib tushirilgan samolyot yerga qulaydi
    const hull = new THREE.Mesh(v.model.hull, this.wreckMat);
    hull.rotation.copy(v.hull.rotation);
    hull.castShadow = true;
    wreck.add(hull);
    if (v.turret) {
      const t = new THREE.Mesh(v.model.turret, this.wreckMat);
      t.position.copy(v.turret.position);
      t.rotation.y = v.turret.rotation.y + 0.4; // minora portlashdan siljigan
      t.rotation.z = 0.15;
      wreck.add(t);
    }
    wreck.rotation.copy(v.root.rotation);
    this.group.add(wreck);
    this.wrecks.push({ obj: wreck, age: 0 });
  }

  /** LOD: kamera yaqinlashsa to'liq detal, uzoqlashsa soddalashgan (chegarada titramasligi uchun ikki chegara). */
  updateLod() {
    const z = this.ctx.camera?.zoom ?? 1;
    const lod = this.lod === 'hi' ? (z < STYLE3D.LOD_ZOOM_OUT ? 'lo' : 'hi') : (z > STYLE3D.LOD_ZOOM_IN ? 'hi' : 'lo');
    if (lod === this.lod) return false;
    this.lod = lod;
    return true;
  }

  update(alpha, deltaMs) {
    this.updateLod();
    const world = this.world;
    const viewer = this.ctx.countryId;
    const selected = new Set(this.scene.selection?.selectedIds ?? []);
    const seen = new Set();
    const k = 1 - Math.exp(-TURN_RATE * deltaMs / 1000);
    const frameTicks = Math.max(1, world.tick - (this.lastTick ?? world.tick)) + 1; // shu kadrda o'tgan tiklar
    this.lastTick = world.tick;
    for (const e of world.entities.values()) {
      if (e.kind !== 'unit') continue;
      seen.add(e.id);
      const v = this.viewFor(e);
      const visible = visibleOnMap(world, viewer, e);
      v.root.visible = visible && e.garrisonId == null;
      v.ring.visible = v.root.visible && selected.has(e.id);
      if (v.shadow) v.shadow.visible = false;
      if (!visible) {
        v.track = null;
        continue;
      }
      this.attachGlb(e, v);
      const x = (e.prevX + (e.x - e.prevX) * alpha) * U;
      const z = (e.prevY + (e.y - e.prevY) * alpha) * U;
      // Korpus: harakat yo'nalishiga silliq buriladi; piyoda — butunlay nishonga
      const dx = e.x - e.prevX;
      const dy = e.y - e.prevY;
      const moving = Math.hypot(dx, dy) > MIN_MOVE;
      if (e.naval || e.crusher || e.type === 'himars' || HULL_TYPES.has(e.type)) {
        if (moving) v.heading += wrap(Math.atan2(dy, dx) - v.heading) * k;
      } else {
        v.heading += wrap(e.angle - v.heading) * k;
      }
      // Piyoda yurganda biroz silkinadi
      let bob = e.archetype === 'infantry' && moving ? Math.abs(Math.sin(this.scene.time.now / 110 + v.bob)) * 0.03 : 0;
      // Kema suv sathida, to'lqinda sekin chayqaladi
      if (e.naval) bob = STYLE3D.WATER_LEVEL + Math.sin(this.scene.time.now / 700 + v.bob) * 0.012;
      if (e.airborne) bob = (e.type === 'ch53' ? 1.3 : 1.8) + Math.sin(this.scene.time.now / 440 + v.bob) * 0.05;
      if (v.jet) bob = this.flyJet(e, v, x, z, deltaMs);
      if (v.legs) {
        const phase = this.scene.time.now * 0.013 + v.bob;
        const stride = moving ? 0.44 * Math.sin(phase) : 0;
        v.legs[0].rotation.z = stride;
        v.legs[1].rotation.z = -stride;
        v.hull.position.y = moving ? 0 : 0.006 * Math.sin(phase * 0.24);
        v.hull.rotation.z = moving ? -0.075 : 0;
        bob = moving ? -0.014 * Math.abs(Math.sin(phase)) : 0;
      }
      if (!e.airborne && !e.naval && !v.jet) {
        const bridge = world.grid.terrainAt(Math.floor(x), Math.floor(z)) === TERRAIN.BRIDGE;
        if (bridge) bob += STYLE3D.BRIDGE_HEIGHT;
        v.ring.position.y = 0.025 + (bridge ? STYLE3D.BRIDGE_HEIGHT : 0);
        if (moving && !bridge && e.archetype === 'vehicle') {
          this.tracks.sample(v, x, z, Boolean(e.crusher), this.scene.time.now);
        } else v.track = null;
      }
      v.root.position.set(x, bob, z);
      if (e.naval) v.root.rotation.x = Math.sin(this.scene.time.now / 900 + v.bob) * 0.03;
      v.root.rotation.y = -v.heading;
      if (v.jet) v.root.rotation.x = v.bank;
      if (v.turret) v.turret.rotation.y = e.type === 'ch53' ? this.scene.time.now * 0.022 : -wrap(e.angle - v.heading);
      if (viewer === 'germany') {
        if (e.naval) v.ring.position.y = STYLE3D.WATER_LEVEL + 0.025;
        v.ring.scale.setScalar((e.archetype === 'infantry' ? 0.24 : e.naval ? 1.15 : 0.78) * (1 + Math.sin(this.scene.time.now / 260) * 0.028));
      }
      v.ring.position.x = x;
      v.ring.position.z = z;
      // Zarba olganda qisqa iliq yorug'lanish (skill 7-bo'lim)
      if (e.hp < v.hp) v.hitMs = STYLE3D.HIT_FLASH_MS;
      v.hp = e.hp;
      if (v.hitMs > 0) {
        v.hitMs -= deltaMs;
        v.root.scale.setScalar(1.04);
      } else v.root.scale.setScalar(1);
      // Otish: stvol uchida chaqnash va ovoz (Effects3D)
      const shotTick = e.lastShotTick ?? null;
      // Yangi o'q: oxirgi kadrdan beri otilgan (x5/x10 tezlikda yoki sekin kadrda bir kadrda bir necha tik o'tadi)
      const fired = shotTick !== null && shotTick !== v.shot && world.tick - shotTick <= frameTicks;
      if (v.glb) {
        // Dronlar nishonga bomba tashlaydi (faqat ko'rinish, zarar — tank o'qi)
        const t = fired && e.targetId != null ? world.getEntity(e.targetId) : null;
        const target = t ? { x: t.x * U, z: t.y * U } : null;
        const impacts = updateGlbView(v.glb, { turretYaw: v.turret ? v.turret.rotation.y : 0, moving, fired, deltaMs, target });
        for (const b of impacts) this.ctx.fx?.play?.('hit', b.x / U, b.z / U, { lift: 0.2, scale: 0.7 });
      }
      if (shotTick !== null && shotTick !== v.shot) {
        v.shot = shotTick;
        if (fired) {
          this.ctx.fx?.shot?.(e.type, this.muzzleOf(v), e.angle, e.owner);
          if (v.jet) this.ctx.sound?.play('samolyot', e.x, e.y); // sho'ng'ish shovqini
        }
      }
      // Shikastlangan texnika tutaydi (DESIGN.SMOKE_HP_RATIO)
      if (e.archetype === 'vehicle' && e.hp / e.maxHp < DESIGN.SMOKE_HP_RATIO) this.ctx.fx?.smokeAt?.(`u${e.id}`, x, bob + v.model.height, z);
    }
    this.trails.update(this.scene.time.now);
    this.tracks.update(this.scene.time.now);
    for (const [id, v] of this.views) {
      if (!seen.has(id)) {
        this.dropView(v);
        this.views.delete(id);
      }
    }
    // Qoldiqlar: DESIGN.WRECK_MS turadi, keyin cho'kib yo'qoladi
    const keep = [];
    for (const w of this.wrecks) {
      w.age += deltaMs;
      const fadeStart = DESIGN.WRECK_MS - DESIGN.WRECK_FADE_MS;
      if (w.age > fadeStart) w.obj.position.y = -STYLE3D.WRECK_SINK * Math.min(1, (w.age - fadeStart) / DESIGN.WRECK_FADE_MS);
      if (w.age >= DESIGN.WRECK_MS) this.group.remove(w.obj);
      else keep.push(w);
    }
    this.wrecks = keep;
  }

  /**
   * Reaktiv samolyot: balandlik (qo'nganda past, hujumda sho'ng'iydi), burilishda qiyshayish, soya va oq iz.
   * @returns {number} shu kadrdagi balandlik
   */
  flyJet(e, v, x, z, deltaMs) {
    const dt = Math.max(1, deltaMs) / 1000;
    const mode = e.flight?.mode;
    const target = mode === 'rearm' ? STYLE3D.JET_LANDED : e.inRange ? STYLE3D.JET_ALT * 0.65 : STYLE3D.JET_ALT;
    v.alt += (target - v.alt) * (1 - Math.exp(-STYLE3D.JET_CLIMB * dt));
    const rate = wrap(v.heading - v.prevHeading) / dt;
    v.prevHeading = v.heading;
    const bankTo = mode === 'rearm' ? 0 : Math.max(-STYLE3D.JET_BANK_MAX, Math.min(STYLE3D.JET_BANK_MAX, rate * STYLE3D.JET_BANK_GAIN));
    v.bank += (bankTo - v.bank) * (1 - Math.exp(-6 * dt));
    v.shadow.visible = true;
    v.shadow.position.set(x, 0.03, z);
    v.shadow.rotation.y = -v.heading;
    const y = v.alt + (mode === 'rearm' ? 0 : Math.sin(this.scene.time.now / 520 + v.bob) * 0.04);
    if (mode !== 'rearm' && v.alt > 1) {
      const t = STYLE3D.JET_TAIL;
      this.trails.push(e.id, x - Math.cos(v.heading) * t, y, z - Math.sin(v.heading) * t, this.scene.time.now);
    }
    return y;
  }

  /** Stvol uchi dunyo koordinatasida (THREE.Vector3). */
  muzzleOf(v) {
    const p = new THREE.Vector3(...v.model.muzzle);
    (v.turret ?? v.hull).updateWorldMatrix(true, false);
    return p.applyMatrix4((v.turret ?? v.hull).matrixWorld);
  }

  /** Birlik ustki nuqtasi (jon chizig'i uchun): {x, y px, h plitka} yoki null. */
  topOf(id) {
    const v = this.views.get(id);
    if (!v || !v.root.visible) return null;
    return { x: v.root.position.x / U, y: v.root.position.z / U, h: v.root.position.y + v.model.height + 0.15 };
  }

  destroy() {
    this.offKilled?.();
    for (const v of this.views.values()) this.dropView(v);
    this.s3.remove(this.group);
    for (const m of this.models.values()) {
      m.legs?.forEach(({ geo }) => geo.dispose());
      m.hull.dispose();
      m.turret?.dispose();
    }
    this.ringGeo.dispose();
    this.wreckMat.dispose();
    this.trails.dispose();
    this.tracks.dispose();
    this.jetShadowGeo.dispose();
    this.jetShadowMat.dispose();
  }
}

