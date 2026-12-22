import * as THREE from 'three';
import { withFog } from './materials.js';
import { STYLE3D } from './style3d.js';

const { TRACK_CAPACITY: CAPACITY, TRACK_LIFE_MS: LIFE } = STYLE3D;

// Har ikki iz bitta geometriyada. Halqa to'lganda eng eski bo'lak almashadi.
export class GroundTracks3D {
  constructor(group) {
    this.next = 0;
    this.born = new Float64Array(CAPACITY).fill(-Infinity);
    this.pos = new THREE.BufferAttribute(new Float32Array(CAPACITY * 8 * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.colors = new THREE.BufferAttribute(new Float32Array(CAPACITY * 8 * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const indices = [];
    for (let i = 0; i < CAPACITY * 8; i += 4) indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
    const geo = new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position', this.pos);
    geo.setAttribute('color', this.colors);
    const mat = withFog(new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexColors: true,
    }));
    mat.forceSinglePass = true;
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    group.add(this.mesh);
  }

  sample(view, x, z, heavy, now) {
    const prev = view.track;
    if (prev) {
      const dx = x - prev.x;
      const dz = z - prev.z;
      const length = Math.hypot(dx, dz);
      if (length < 0.23) return;
      if (length < 1.2) {
        const slot = this.next++ % CAPACITY;
        this.born[slot] = now;
        for (let i = 0; i < 8; i++) {
          const end = i & 1 ? 0.95 : 0;
          const offset = ((i < 4 ? -1 : 1) * (heavy ? 0.28 : 0.19) +
            (i & 2 ? 1 : -1) * (heavy ? 0.074 : 0.04)) / length;
          this.pos.setXYZ(slot * 8 + i, prev.x + dx * end - dz * offset, 0.012, prev.z + dz * end + dx * offset);
        }
        this.pos.needsUpdate = true;
      }
    }
    view.track = { x, z };
  }

  update(now) {
    const count = Math.min(CAPACITY, this.next);
    let active = false;
    for (let i = 0; i < count; i++) {
      if (this.born[i] === -Infinity) continue;
      const alpha = Math.max(0, 1 - (now - this.born[i]) / LIFE) * 0.37;
      if (alpha === 0) this.born[i] = -Infinity;
      else active = true;
      for (let j = 0; j < 8; j++) this.colors.setXYZW(i * 8 + j, 0.045, 0.032, 0.019, alpha);
    }
    this.mesh.visible = active;
    if (active) {
      this.colors.needsUpdate = true;
      this.mesh.geometry.setDrawRange(0, count * 12);
    } else this.next = 0;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
