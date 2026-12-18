// Reaktiv samolyot izi: nuqtalar yoziladi, eskirib so'nadi, samolyot yo'qolsa iz tozalanadi.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { JetTrails3D } from '../../src/view/three/JetTrails3D.js';
import { STYLE3D } from '../../src/view/three/style3d.js';

describe('JetTrails3D', () => {
  it('iz o\'sadi, lenta chiziladi, qiymatlar chekli', () => {
    const group = new THREE.Group();
    const trails = new JetTrails3D(group);
    for (let i = 0; i < 20; i++) {
      trails.push(7, i * 0.2, 2.6, 0, i * STYLE3D.TRAIL_SAMPLE_MS);
      trails.update(i * STYLE3D.TRAIL_SAMPLE_MS);
    }
    expect(trails.size).toBe(1);
    const mesh = group.children[0];
    expect(mesh.geometry.drawRange.count).toBeGreaterThan(0);
    expect(Array.from(mesh.geometry.attributes.position.array).every(Number.isFinite)).toBe(true);
    const alpha = Array.from(mesh.geometry.attributes.alpha.array).slice(0, 40);
    expect(Math.max(...alpha)).toBeLessThanOrEqual(STYLE3D.TRAIL_ALPHA);
    trails.dispose();
  });

  it('samolyot yo\'qolsa iz so\'nib, o\'chiriladi', () => {
    const group = new THREE.Group();
    const trails = new JetTrails3D(group);
    trails.push(1, 0, 2, 0, 0);
    trails.push(1, 1, 2, 0, STYLE3D.TRAIL_SAMPLE_MS);
    trails.update(STYLE3D.TRAIL_SAMPLE_MS);
    expect(trails.size).toBe(1);
    trails.update(STYLE3D.TRAIL_LIFE_MS + 100); // push yo'q — nuqtalar eskirdi
    expect(trails.size).toBe(0);
    expect(group.children).toHaveLength(0);
    trails.dispose();
  });
});
