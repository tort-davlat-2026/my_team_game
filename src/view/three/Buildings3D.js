import { facade } from '../architecture.js';
// Buildings3D.js — binolarning 3D ko'rinishi (egasi: o'qituvchi, yadro ko'rinishi). Faqat CHIZADI.
// Holatlar (skill 7-bo'lim): qurilmoqda — pastdan o'sadi + iskala; sotilmoqda — to'q sariq ramka; energiya yo'q —
// minora xira va to'xtaydi; jon < 35% — tutun; vayron — portlash (Effects3D) va xaroba (DESIGN.RUIN_MS).
// Tuman: dushman binosi faqat ko'rinib tursa; ilgari ko'rilgani — arvoh (oxirgi holati, kulrang).
import * as THREE from 'three';
import { COUNTRIES, colorToNumber } from '../../countries/index.js';
import { BUILDING_STATS, TERRAIN } from '../../sim/core/constants.js';
import { EVENTS } from '../../sim/core/Events.js';
import { isVisibleTo, ghostsOf, tileVisibleTo } from '../../sim/core/Vision.js';
import { hasPower } from '../../sim/economy/Building.js';
import { resolveSkin, DESIGN } from '../media/library.js';
import { U, STYLE3D } from './style3d.js';
import { vertexMat, withFog } from './materials.js';
import { buildingModel, ruinModel } from './models.js';
import { zonaModel3D } from './zonaKit.js';

const BURN_RATIO = 0.35; // shundan kam jon — bino yonadi (tutun)
const SPIN_SPEED = 0.8; // radar (radian/soniya)

export class Buildings3D {
  constructor(scene, ctx, s3) {
    this.scene = scene;
    this.ctx = ctx;
    this.s3 = s3;
    this.world = ctx.world;
    this.group = new THREE.Group();
    s3.add(this.group);
    this.models = new Map();
    this.lod = 'lo'; // kamera zoomiga qarab (updateLod)
    this.views = new Map();
    this.ghostViews = new Map();
    this.ruins = [];
    this.dimMat = withFog(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, color: 0x6a6a6a }));
    this.ghostMat = withFog(new THREE.MeshStandardMaterial({
      vertexColors: true, flatShading: true, roughness: 1, color: 0x8b9199, transparent: true, opacity: 0.55,
    }));
    this.germanScaffold = new THREE.LineBasicMaterial({ color: 0xb5a16b, transparent: true, opacity: 0.87 });
    this.scaffoldMat = new THREE.LineBasicMaterial({ color: 0xd9a21b, transparent: true, opacity: 0.9 });
    this.sellMat = new THREE.LineBasicMaterial({ color: 0xf97316 });
    this.offDestroyed = ctx.sim.events.on(EVENTS.BUILDING_DESTROYED, (e) => this.onDestroyed(e));
  }

  modelFor(owner, type) {
    const skin = resolveSkin(owner, COUNTRIES[owner]?.zona?.skin ?? null);
    const look = skin.buildings[type] ?? 'standart';
    const key = `${type}|${look}|${owner}|${this.lod}`;
    let m = this.models.get(key);
    if (!m) {
      const s = BUILDING_STATS[type];
      const cfg = this.world.countries[owner]?.config ?? COUNTRIES[owner]?.config;
      const team = cfg ? colorToNumber(cfg.colors.primary) : 0x9ca3af;
      // Avval zonaning to'liq modeli (zona.buildingModel3D, §9.4), bermasa — umumiy model + architecture/detail3D.
      m = zonaModel3D(owner, 'buildingModel3D', type, { w: s.w, h: s.h, lod: this.lod, look, team })
        ?? buildingModel(type, look, s.w, s.h, { detail: COUNTRIES[owner]?.zona?.detail3D?.[type], architecture: facade(owner, COUNTRIES[owner]?.zona, type), team }, this.lod);
      this.models.set(key, m);
    }
    return m;
  }

  /** Iskala/ramka: bino qutisi qirralari. */
  frameBox(w, h, height, mat) {
    const g = new THREE.EdgesGeometry(new THREE.BoxGeometry(w - 0.1, height, h - 0.1));
    const l = new THREE.LineSegments(g, mat);
    l.position.y = height / 2;
    return l;
  }

  /** Port pristani (modelda +z tomonda) suv eng ko'p tekkan tomonga buriladi (kvadrat bino — 90° qadam). */
  portFacing(b) {
    const g = this.world.grid;
    const wet = (x, y) => (g.terrainAt(x, y) === TERRAIN.WATER ? 1 : 0);
    let south = 0;
    let north = 0;
    let east = 0;
    let west = 0;
    for (let x = b.tx; x < b.tx + b.w; x++) {
      south += wet(x, b.ty + b.h);
      north += wet(x, b.ty - 1);
    }
    for (let y = b.ty; y < b.ty + b.h; y++) {
      east += wet(b.tx + b.w, y);
      west += wet(b.tx - 1, y);
    }
    const best = Math.max(south, north, east, west);
    if (best === south) return 0;
    if (best === east) return Math.PI / 2;
    if (best === north) return Math.PI;
    return -Math.PI / 2;
  }

  makeView(b, map, ghost = false) {
    const m = this.modelFor(b.owner, b.type);
    const root = new THREE.Group();
    root.position.set(b.tx + b.w / 2, 0, b.ty + b.h / 2);
    if (b.type === 'port') root.rotation.y = this.portFacing(b);
    const body = new THREE.Mesh(m.body, ghost ? this.ghostMat : vertexMat('building'));
    body.castShadow = !ghost;
    body.receiveShadow = true;
    root.add(body);
    let turret = null;
    if (m.turret) {
      turret = new THREE.Mesh(m.turret, ghost ? this.ghostMat : vertexMat('building'));
      turret.position.set(...m.pivot);
      turret.castShadow = !ghost;
      turret.rotation.y = -Math.PI / 2; // boshida pastga (janubga) qaragan
      root.add(turret);
    }
    let spin = null;
    if (m.spin) {
      spin = new THREE.Mesh(m.spin, ghost ? this.ghostMat : vertexMat('building'));
      spin.position.set(...m.spinPos);
      spin.castShadow = !ghost;
      root.add(spin);
    }
    let scaffold = null;
    let sell = null;
    if (!ghost) {
      scaffold = this.frameBox(b.w, b.h, m.height, b.owner === 'germany' ? this.germanScaffold : this.scaffoldMat);
      if (b.owner === 'germany') {
        const frame = [];
        const w = b.w / 2, d = b.h / 2;
        for (const sign of [-1, 1]) {
          for (let i = 0; i < 4; i++) {
            const y = i * m.height / 4;
            const next = (i + 1) * m.height / 4;
            frame.push(-w,y,sign*d, w,y,sign*d, sign*w,y,-d, sign*w,y,d);
            for (let j = 0; j < 3; j++) {
              const a = (j / 3 - 0.5) * 2, k = a + 2 / 3;
              frame.push(w*a,y,sign*d, w*k,next,sign*d, sign*w,y,d*k, sign*w,next,d*a);
              frame.push(w*a,y,sign*d, w*a,next,sign*d, sign*w,y,d*k, sign*w,next,d*k);
            }
          }
        }
        const braces = new THREE.BufferGeometry();
        braces.setAttribute('position', new THREE.Float32BufferAttribute(frame, 3));
        scaffold.add(new THREE.LineSegments(braces, this.germanScaffold));
      }
      sell = this.frameBox(b.w, b.h, m.height * 1.05, this.sellMat);
      root.add(scaffold, sell);
    }
    this.group.add(root);
    const v = { root, body, turret, spin, scaffold, sell, model: m, aim: Math.PI / 2, shot: b.lastShotTick ?? null, type: b.type, src: { owner: b.owner, type: b.type } };
    map.set(b.id, v);
    return v;
  }

  drop(map, id) {
    const v = map.get(id);
    if (!v) return;
    v.scaffold?.traverse(part => part.geometry?.dispose());
    v.sell?.geometry.dispose();
    this.group.remove(v.root);
    map.delete(id);
  }

  /** Vayron bo'ldi: xaroba (ko'rinadigan joyda), portlashni Effects3D chiqaradi. */
  onDestroyed(e) {
    const s = BUILDING_STATS[e.type];
    if (!s) return;
    const viewer = this.ctx.countryId;
    if (viewer && e.owner !== viewer && !tileVisibleTo(this.world, viewer, e.tx, e.ty)) return;
    if (e.type === 'wall') return;
    const mesh = new THREE.Mesh(ruinModel(s.w, s.h, e.buildingId % 997), vertexMat('ruin'));
    mesh.position.set(e.tx + s.w / 2, 0, e.ty + s.h / 2);
    mesh.scale.y = 0.6;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    this.ruins.push({ mesh, age: 0 });
  }

  /** LOD: zoom chegarasini kesib o'tsa — hamma bino geometriyasi almashadi (joyi va holati saqlanadi). */
  updateLod() {
    const z = this.ctx.camera?.zoom ?? 1;
    const lod = this.lod === 'hi' ? (z < STYLE3D.LOD_ZOOM_OUT ? 'lo' : 'hi') : (z > STYLE3D.LOD_ZOOM_IN ? 'hi' : 'lo');
    if (lod === this.lod) return;
    this.lod = lod;
    for (const map of [this.views, this.ghostViews]) {
      for (const [id, v] of map) {
        const e = this.world.entities.get(id) ?? v.src;
        if (!e) continue;
        const m = this.modelFor(e.owner, e.type);
        v.body.geometry = m.body;
        if (v.turret && m.turret) v.turret.geometry = m.turret;
        if (v.spin && m.spin) v.spin.geometry = m.spin;
        v.model = m;
      }
    }
  }

  update(_alpha, deltaMs) {
    // Shu kadrda o'tgan tiklar (x5/x10 tezlikda bir kadrda bir necha tik) — otish chaqnashi tushib qolmasin
    this.frameTicks = Math.max(1, this.world.tick - (this.lastTick ?? this.world.tick)) + 1;
    this.lastTick = this.world.tick;
    this.updateLod();
    const world = this.world;
    const viewer = this.ctx.countryId;
    const used = new Set();
    const t = this.scene.time.now;
    for (const e of world.entities.values()) {
      if (e.kind !== 'building' || e.hp <= 0) continue;
      used.add(e.id);
      const v = this.views.get(e.id) ?? this.makeView(e, this.views);
      const visible = !viewer || e.owner === viewer || isVisibleTo(world, viewer, e);
      v.root.visible = visible;
      if (!visible) continue;
      const done = e.completed;
      if (e.owner === 'germany' && e.type === 'wall') {
        const neighbour = (dx, dy) => {
          const b = world.getEntity(world.grid.occupantAt(e.tx + dx, e.ty + dy));
          return b?.type === 'wall' && b.owner === e.owner;
        };
        const ns = neighbour(0, 1) || neighbour(0, -1);
        const ew = neighbour(1, 0) || neighbour(-1, 0);
        v.root.rotation.y = ns ? Math.PI / 2 : 0;
        if (ns && ew && !v.join) {
          v.join = new THREE.Mesh(v.body.geometry, v.body.material);
          v.join.rotation.y = Math.PI / 2;
          v.root.add(v.join);
        }
        if (v.join) v.join.visible = ns && ew;
      }
      if (e.owner === 'germany' && !done) {
        v.scaffold.rotation.y = 0;
        v.scaffold.material.opacity = 0.66 + 0.19 * Math.sin(t / 272);
      }
      v.root.scale.y = done ? 1 : Math.max(0.05, e.buildProgress ?? 0);
      v.scaffold.visible = !done;
      if (v.scaffold.visible) v.scaffold.scale.y = 1 / v.root.scale.y; // iskala to'liq balandlikda
      v.sell.visible = Boolean(e.selling) && Math.floor(t / 250) % 2 === 0;
      const powered = e.type !== 'tower' || hasPower(world.countries[e.owner]);
      const mat = !powered ? this.dimMat : e.owner === 'germany'
        ? vertexMat('de-site', { roughness: 0.75, metalness: 0.16 }) : vertexMat('building');
      if (v.body.material !== mat) {
        v.body.material = mat;
        if (v.turret) v.turret.material = mat;
      }
      if (v.spin && done) v.spin.rotation.y += SPIN_SPEED * deltaMs / 1000;
      if (v.turret && done) this.aimTurret(e, v, powered);
      if (done && e.hp / e.maxHp < BURN_RATIO) this.ctx.fx?.smokeAt?.(`b${e.id}`, v.root.position.x, v.model.height * 0.8, v.root.position.z, true);
      if (done && powered) {
        for (const [i, p] of v.model.emitters.entries()) {
          this.ctx.fx?.steamAt?.(`e${e.id}-${i}`, v.root.position.x + p[0], p[1], v.root.position.z + p[2]);
        }
      }
    }
    for (const id of [...this.views.keys()]) if (!used.has(id)) this.drop(this.views, id);

    // Arvohlar (tumandagi dushman binosi oxirgi ko'ringan holatida)
    const ghostsUsed = new Set();
    if (viewer) {
      for (const g of ghostsOf(world, viewer)) {
        ghostsUsed.add(g.id);
        if (!this.ghostViews.has(g.id)) this.makeView(g, this.ghostViews, true);
      }
    }
    for (const id of [...this.ghostViews.keys()]) if (!ghostsUsed.has(id)) this.drop(this.ghostViews, id);

    // Xarobalar: DESIGN.RUIN_MS turadi, keyin cho'kib yo'qoladi
    const keep = [];
    for (const r of this.ruins) {
      r.age += deltaMs;
      const fadeStart = DESIGN.RUIN_MS - DESIGN.RUIN_FADE_MS;
      if (r.age > fadeStart) r.mesh.position.y = -0.5 * Math.min(1, (r.age - fadeStart) / DESIGN.RUIN_FADE_MS);
      if (r.age >= DESIGN.RUIN_MS) {
        this.group.remove(r.mesh);
        r.mesh.geometry.dispose();
      } else keep.push(r);
    }
    this.ruins = keep;
  }

  /** Minora quroli nishonga buriladi; otsa — stvol uchida chaqnash. */
  aimTurret(e, v, powered) {
    const cx = e.tx + e.w / 2;
    const cz = e.ty + e.h / 2;
    const target = e.targetId ? this.world.entities.get(e.targetId) : null;
    if (target && powered) v.aim = Math.atan2(target.y * U - cz, target.x * U - cx);
    v.turret.rotation.y = -v.aim;
    const shotTick = e.lastShotTick ?? null;
    if (shotTick !== null && shotTick !== v.shot) {
      const fresh = this.world.tick - shotTick <= (this.frameTicks ?? 1);
      v.shot = shotTick;
      if (fresh) {
        v.turret.updateWorldMatrix(true, false);
        const p = new THREE.Vector3(...v.model.muzzle).applyMatrix4(v.turret.matrixWorld);
        this.ctx.fx?.shot?.('tower', p, v.aim, e.owner);
      }
    }
  }

  /** Bino ustki nuqtasi (jon chizig'i uchun). */
  topOf(id) {
    const v = this.views.get(id);
    if (!v || !v.root.visible) return null;
    return { x: v.root.position.x / U, y: v.root.position.z / U, h: v.model.height * v.root.scale.y + 0.3 };
  }

  destroy() {
    this.offDestroyed?.();
    this.s3.remove(this.group);
    for (const m of this.models.values()) {
      m.body.dispose();
      m.turret?.dispose();
      m.spin?.dispose();
    }
    this.dimMat.dispose();
    this.ghostMat.dispose();
    this.germanScaffold.dispose();
    this.scaffoldMat.dispose();
    this.sellMat.dispose();
  }
}
