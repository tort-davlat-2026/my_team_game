import { drawStatusBar, drawVeterancy } from '../statusBar.js';
// Overlay3D.js — 3D dunyo ustidagi yordamchilar (egasi: o'qituvchi, yadro ko'rinishi):
// (1) jon va qurilish chiziqlari — interfeys qatlamida (2D, aniq), 3D modelning ustki nuqtasi ekranga proyeksiya qilinadi;
// (2) buyruq belgilari (Selection.markers) — yerda kichrayadigan halqa;
// (3) BuildMenu: joylanayotgan bino "arvohi" (yashil/qizil quti), sotish/ta'mir nishoni — ramka.
// Selection va BuildMenu holatini faqat O'QIYDI.
import * as THREE from 'three';
import { HEALTH_STATES, BUILDING_STATS, TERRAIN } from '../../sim/core/constants.js';
import { drawGarrisons } from '../garrisons.js';
import { drawDamage } from '../damageFx.js';
import { isVisibleTo } from '../../sim/core/Vision.js';
import { STYLE3D, U } from './style3d.js';

const COLORS = Object.freeze({ BG: 0x111827, HIGH: 0x22c55e, MID: 0xeab308, LOW: 0xef4444, BUILD: 0x38bdf8 });
const MARKER_MS = 600;

export class Overlay3D {
  constructor(scene, ctx, s3, units, buildings) {
    this.scene = scene;
    this.ctx = ctx;
    this.s3 = s3;
    this.units = units;
    this.buildings = buildings;
    this.g = scene.add.graphics();
    ctx.uiLayer.add(this.g);
    // Uchun: buyruq halqalari
    this.group = new THREE.Group();
    s3.add(this.group);
    this.markerGeo = new THREE.RingGeometry(0.75, 1, 28);
    this.markerGeo.rotateX(-Math.PI / 2);
    this.markers = new Map(); // marker obyekt → mesh
    // Bino arvohi
    this.ghostMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.35, depthWrite: false });
    this.ghost = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), this.ghostMat);
    this.ghostEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0x22c55e }));
    this.ghost.add(this.ghostEdge);
    this.ghost.visible = false;
    this.group.add(this.ghost);
  }

  /** Jon chizig'i (ekran px). */
  bar(x, y, w, h, ratio, color = null) {
    const c = color ?? (ratio > HEALTH_STATES.damaged ? COLORS.HIGH : ratio >= HEALTH_STATES.reallyDamaged ? COLORS.MID : COLORS.LOW);
    drawStatusBar(this.g, x, y, w, h, ratio, c, COLORS.BG);
  }

  drawBars(alpha = 0) {
    const cam = this.ctx.camera;
    const world = this.ctx.world;
    const viewer = this.ctx.countryId;
    const selected = new Set(this.scene.selection?.selectedIds ?? []);
    const W = this.scene.scale.width;
    const H = this.scene.scale.height;
    const k = Math.min(1.25, Math.max(0.7, cam.zoom));
    drawGarrisons(this.g, this.ctx, selected);
    for (const e of world.entities.values()) {
      if (e.hp <= 0 || e.garrisonId > 0) continue;
      const isB = e.kind === 'building';
      const showHp = e.hp < e.maxHp || selected.has(e.id);
      const building = isB && !e.completed;
      if (!showHp && !building && !e.veterancy) continue;
      if (viewer && e.owner !== viewer && !isVisibleTo(world, viewer, e)) continue;
      const top = isB ? this.buildings.topOf(e.id) : this.units.topOf(e.id);
      if (!top) continue;
      const p = cam.toScreen(top.x, top.y, top.h);
      if (!p || p.x < -60 || p.y < -30 || p.x > W + 60 || p.y > H + 30) continue;
      const size = isB ? STYLE3D.HP_BAR_BUILDING : STYLE3D.HP_BAR;
      drawDamage(this.g, e, p.x + (isB ? 12 : 4) * k, p.y + (isB ? 18 : 10) * k,
        (isB ? 1.5 : 0.8) * k, world.tick + alpha);
      if (showHp) this.bar(p.x, p.y - (building ? 20 : 0), size.w * k, size.h, e.hp / e.maxHp);
      if (e.veterancy) drawVeterancy(this.g, p.x - Math.max(34, size.w * k) / 2 - 9, p.y - 5, e.veterancy);
      if (building) this.bar(p.x, p.y, size.w * k, 3, e.buildProgress ?? 0, COLORS.BUILD);
    }
  }

  drawMarkers(deltaMs) {
    const list = this.scene.selection?.markers ?? [];
    const alive = new Set(list);
    for (const m of list) {
      let mesh = this.markers.get(m);
      if (!mesh) {
        mesh = new THREE.Mesh(this.markerGeo, new THREE.MeshBasicMaterial({ color: m.color, transparent: true, depthWrite: false }));
        const bridge = this.ctx.world.grid.terrainAt(Math.floor(m.x * U), Math.floor(m.y * U)) === TERRAIN.BRIDGE;
        mesh.position.set(m.x * U, 0.05 + (bridge ? STYLE3D.BRIDGE_HEIGHT : 0), m.y * U);
        this.group.add(mesh);
        this.markers.set(m, mesh);
      }
      const t = 1 - Math.min(1, (m.age + deltaMs) / MARKER_MS);
      mesh.scale.setScalar(0.25 + 0.4 * t);
      mesh.material.opacity = t;
    }
    for (const [m, mesh] of this.markers) {
      if (alive.has(m)) continue;
      this.group.remove(mesh);
      mesh.material.dispose();
      this.markers.delete(m);
    }
  }

  drawGhost() {
    const bm = this.scene.buildMenu;
    const mode = bm?.mode;
    this.ghost.visible = false;
    if (this.blueprint) this.blueprint.visible = false;
    if (!mode) return;
    if (mode.kind === 'place') {
      const a = bm.ghostArea(mode.type);
      const ok = bm.canPlace(mode.type, a);
      const col = ok ? 0x22c55e : 0xef4444;
      if (this.ctx.countryId === 'germany') {
        const model = this.buildings.modelFor('germany', mode.type);
        if (!this.blueprint) {
          this.blueprint = new THREE.Mesh(model.body, this.ghostMat);
          this.group.add(this.blueprint);
        }
        this.blueprint.geometry = model.body;
        this.blueprint.position.set(a.tx + a.w / 2, 0.024, a.ty + a.h / 2);
        this.blueprint.visible = true;
        this.ghostMat.color.set(ok ? 0xb7cb93 : 0xe63946);
        this.ghostMat.opacity = 0.56;
        return;
      }
      const hgt = mode.type === 'wall' ? 0.6 : 0.9;
      this.ghost.visible = true;
      this.ghost.scale.set(a.w, hgt, a.h);
      this.ghost.position.set(a.tx + a.w / 2, hgt / 2, a.ty + a.h / 2);
      this.ghostMat.color.set(col);
      this.ghostEdge.material.color.set(col);
      return;
    }
    const b = bm.ownBuildingAtPointer?.();
    if (!b || (mode.kind === 'boost' && !bm.canResearchAt(b, 'boost'))) return;
    const s = BUILDING_STATS[b.type];
    this.ghost.visible = true;
    this.ghost.scale.set(s.w + 0.1, 1.2, s.h + 0.1);
    this.ghost.position.set(b.tx + s.w / 2, 0.6, b.ty + s.h / 2);
    const col = mode.kind === 'sell' ? 0xf97316 : 0x38bdf8;
    this.ghostMat.color.set(col);
    this.ghostEdge.material.color.set(col);
  }

  update(alpha, deltaMs = 16) {
    this.g.clear();
    this.drawBars(alpha);
    this.drawMarkers(deltaMs);
    this.drawGhost();
  }

  destroy() {
    this.g.destroy();
    this.s3.remove(this.group);
    this.markerGeo.dispose();
    this.ghostMat.dispose();
  }
}
