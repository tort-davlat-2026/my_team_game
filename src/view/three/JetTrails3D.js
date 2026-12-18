// JetTrails3D.js — reaktiv samolyot ortidagi oq iz (kondensat), faqat ko'rinish (yadro; o'qituvchi qarori 2026-12-18).
// Har samolyotga bitta lenta: dum nuqtalari vaqt bilan yoziladi, eski nuqta kengayib so'nadi. Fayl/rasm ishlatilmaydi.
import * as THREE from 'three';
import { STYLE3D } from './style3d.js';

const MAX_POINTS = Math.ceil(STYLE3D.TRAIL_LIFE_MS / STYLE3D.TRAIL_SAMPLE_MS) + 2;

/** Bitta iz: nuqtalar halqasi va lenta geometriyasi. */
function makeTrail(group, material) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(MAX_POINTS * 2 * 3);
  const alpha = new Float32Array(MAX_POINTS * 2);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  const index = [];
  for (let i = 0; i < MAX_POINTS - 1; i++) {
    const a = 2 * i;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geo.setIndex(index);
  geo.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false; // nuqtalar har kadr o'zgaradi
  mesh.renderOrder = 2;
  group.add(mesh);
  return { geo, mesh, points: [], lastSample: -Infinity, alive: true };
}

export class JetTrails3D {
  constructor(group) {
    this.group = group;
    this.trails = new Map(); // id → iz
    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { color: { value: new THREE.Color(0xf3f5f7) } },
      vertexShader: 'attribute float alpha; varying float vAlpha;\n'
        + 'void main() { vAlpha = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 color; varying float vAlpha;\n'
        + 'void main() { gl_FragColor = vec4(color, vAlpha); }',
    });
  }

  /**
   * Samolyot dumi shu kadrda (x, y, z) da (3D birlikda). Har TRAIL_SAMPLE_MS da yangi nuqta, oraliqda — oxirgisi siljiydi.
   * @param {number} id
   * @param {number} now — ms (scene.time.now)
   */
  push(id, x, y, z, now) {
    let t = this.trails.get(id);
    if (!t) {
      t = makeTrail(this.group, this.material);
      this.trails.set(id, t);
    }
    t.alive = true;
    const last = t.points[t.points.length - 1];
    if (last && now - t.lastSample < STYLE3D.TRAIL_SAMPLE_MS) {
      last.x = x;
      last.y = y;
      last.z = z;
      return;
    }
    t.points.push({ x, y, z, born: now });
    t.lastSample = now;
    if (t.points.length > MAX_POINTS) t.points.shift();
  }

  /** Har kadr: eski nuqtalarni olib tashlaydi, lentani qayta quradi. Shu kadrda push bo'lmagan iz so'nib yo'qoladi. */
  update(now) {
    for (const [id, t] of this.trails) {
      t.points = t.points.filter((p) => now - p.born < STYLE3D.TRAIL_LIFE_MS);
      if (!t.alive && t.points.length === 0) {
        this.group.remove(t.mesh);
        t.geo.dispose();
        this.trails.delete(id);
        continue;
      }
      t.alive = false; // keyingi kadrda push bo'lmasa — samolyot yo'q/qo'ngan, iz faqat so'nadi
      this.rebuild(t, now);
    }
  }

  rebuild(t, now) {
    const pts = t.points;
    const n = pts.length;
    if (n < 2) {
      t.geo.setDrawRange(0, 0);
      return;
    }
    const pos = t.geo.attributes.position.array;
    const alpha = t.geo.attributes.alpha.array;
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const q = pts[Math.min(n - 1, i + 1)];
      const o = pts[Math.max(0, i - 1)];
      // Lenta yo'nalishiga perpendikulyar (gorizontal tekislikda)
      let dx = q.x - o.x;
      let dz = q.z - o.z;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len;
      dz /= len;
      const age = Math.min(1, (now - p.born) / STYLE3D.TRAIL_LIFE_MS);
      const w = STYLE3D.TRAIL_WIDTH * (1 + age * STYLE3D.TRAIL_SPREAD);
      const fadeIn = Math.min(1, (n - 1 - i) / 2 + 0.25); // samolyot yonida keskin boshlanmasin
      const a = STYLE3D.TRAIL_ALPHA * (1 - age) * (1 - age) * fadeIn;
      pos.set([p.x - dz * w, p.y, p.z + dx * w, p.x + dz * w, p.y, p.z - dx * w], i * 6);
      alpha[2 * i] = a;
      alpha[2 * i + 1] = a;
    }
    t.geo.attributes.position.needsUpdate = true;
    t.geo.attributes.alpha.needsUpdate = true;
    t.geo.setDrawRange(0, (n - 1) * 6);
  }

  /** Nechta iz bor (test uchun). */
  get size() {
    return this.trails.size;
  }

  dispose() {
    for (const t of this.trails.values()) {
      this.group.remove(t.mesh);
      t.geo.dispose();
    }
    this.trails.clear();
    this.material.dispose();
  }
}
