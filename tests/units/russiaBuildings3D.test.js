// russiaBuildings3D.test.js — Rossiya binolarining o'z 3D modellari (src/countries/russia/binolar3d.js, CONTRACTS §9.4).
// Har bino turi: model to'g'ri shaklda, maydon (w×h) ichida, uzoqdan (lo) yengilroq va har safar bir xil.
import { describe, it, expect } from 'vitest';
import { BUILDING_STATS } from '../../src/sim/core/constants.js';
import { modelFromZona } from '../../src/view/three/zonaKit.js';
import { russianBuilding } from '../../src/countries/russia/binolar3d.js';

const zona = { buildingModel3D: russianBuilding };
const team = 0xdc2626;
const EPS = 1e-3;
const tris = (g) => (g?.attributes?.position?.count ?? 0) / 3;

function model(type, lod = 'hi') {
  const s = BUILDING_STATS[type];
  return modelFromZona(zona, 'buildingModel3D', type, { w: s.w, h: s.h, lod, look: 'standart', team }, 'russia-test');
}

describe('Rossiya binolari 3D', () => {
  for (const type of Object.keys(BUILDING_STATS)) {
    it(`${type}: to'g'ri model, maydon ichida, balandligi bor`, () => {
      const m = model(type);
      expect(m).not.toBeNull();
      expect(m.body.isBufferGeometry).toBe(true);
      expect(m.height).toBeGreaterThan(0);
      expect(Array.isArray(m.emitters)).toBe(true);
      expect(m.body.attributes.position.array.every(Number.isFinite)).toBe(true);
      m.body.computeBoundingBox();
      const box = m.body.boundingBox;
      const { w, h } = BUILDING_STATS[type];
      expect(box.max.x).toBeLessThanOrEqual(w / 2 + EPS);
      expect(box.min.x).toBeGreaterThanOrEqual(-w / 2 - EPS);
      expect(box.max.z).toBeLessThanOrEqual(h / 2 + EPS);
      expect(box.min.z).toBeGreaterThanOrEqual(-h / 2 - EPS);
      expect(box.min.y).toBeGreaterThanOrEqual(-EPS);
      expect(box.max.y).toBeLessThanOrEqual(m.height + 0.2);
      if (m.spin) {
        m.spin.computeBoundingBox();
        const r = Math.max(Math.abs(m.spin.boundingBox.min.x), m.spin.boundingBox.max.x, Math.abs(m.spin.boundingBox.min.z), m.spin.boundingBox.max.z);
        expect(Math.abs(m.spinPos[0]) + r).toBeLessThanOrEqual(w / 2 + EPS);
        expect(Math.abs(m.spinPos[2]) + r).toBeLessThanOrEqual(h / 2 + EPS);
      }
    });

    it(`${type}: uzoqdan (lo) kam detal, har safar bir xil`, () => {
      const hi = model(type);
      const lo = model(type, 'lo');
      expect(lo).not.toBeNull();
      expect(tris(lo.body)).toBeGreaterThan(0);
      expect(tris(lo.body)).toBeLessThan(tris(hi.body));
      const again = model(type);
      expect(Array.from(again.body.attributes.position.array)).toEqual(Array.from(hi.body.attributes.position.array));
      expect(Array.from(again.body.attributes.color.array)).toEqual(Array.from(hi.body.attributes.color.array));
    });
  }

  it('minorada aylanuvchi qurol bor (pivot, muzzle)', () => {
    const m = model('tower');
    expect(m.turret.isBufferGeometry).toBe(true);
    expect(m.pivot).toHaveLength(3);
    expect(m.muzzle[0]).toBeGreaterThan(0.5);
    expect(m.pivot[1]).toBeLessThan(m.height);
  });

  it("noma'lum tur yoki boshqa o'lcham — null (umumiy model ishlaydi)", () => {
    expect(modelFromZona(zona, 'buildingModel3D', 'nope', { w: 2, h: 2, lod: 'hi' })).toBeNull();
    expect(modelFromZona(zona, 'buildingModel3D', 'hq', { w: 3, h: 3, lod: 'hi' })).toBeNull();
  });
});
