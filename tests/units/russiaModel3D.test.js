// Rossiya texnikasining o'z 3D modellari (src/countries/russia/texnika3d.js, zona.unitModel3D).
import { describe, it, expect } from 'vitest';
import { modelFromZona } from '../../src/view/three/zonaKit.js';
import russiaZona from '../../src/countries/russia/zona.js';

const opts = (lod = 'hi') => ({ lod, loaded: false, look: 'orta-qosh', camo: 0x6b7570, team: 0xef4444 });
const triangles = (geo) => (geo.index ? geo.index.count : geo.attributes.position.count) / 3;

describe('Rossiya 3D texnikasi (zona.unitModel3D)', () => {
  it("tank va maxsus birlik uchun to'g'ri shakldagi model beradi", () => {
    for (const type of ['tank', 'special']) {
      const m = modelFromZona(russiaZona, 'unitModel3D', type, opts(), 'russia');
      expect(m, type).not.toBeNull();
      expect(m.hull.isBufferGeometry).toBe(true);
      expect(m.turret.isBufferGeometry).toBe(true);
      expect(m.height).toBeGreaterThan(0);
      expect(m.pivot).toHaveLength(3);
      expect(m.muzzle).toHaveLength(3);
      for (const v of [...m.pivot, ...m.muzzle]) expect(Number.isFinite(v)).toBe(true);
    }
  });

  it('boshqa turlar uchun null — umumiy model ishlaydi', () => {
    for (const type of ['infantry', 'artillery', 'builder', 'collector']) {
      expect(modelFromZona(russiaZona, 'unitModel3D', type, opts(), 'russia')).toBeNull();
    }
  });

  it('stvol uchi oldinda (+x), raketa paketi yuqoriga qaragan', () => {
    const tank = modelFromZona(russiaZona, 'unitModel3D', 'tank', opts(), 'russia');
    expect(tank.muzzle[0]).toBeGreaterThan(0.5);
    const rocket = modelFromZona(russiaZona, 'unitModel3D', 'special', opts(), 'russia');
    expect(rocket.muzzle[1]).toBeGreaterThan(0.2);
  });

  it("uzoq kamera (lo) — kamroq detal, FPS uchun", () => {
    for (const type of ['tank', 'special']) {
      const hi = modelFromZona(russiaZona, 'unitModel3D', type, opts('hi'), 'russia');
      const lo = modelFromZona(russiaZona, 'unitModel3D', type, opts('lo'), 'russia');
      expect(triangles(lo.hull) + triangles(lo.turret)).toBeLessThan(triangles(hi.hull) + triangles(hi.turret));
    }
  });

  it('bir xil kirish — bir xil model (deterministik)', () => {
    const a = modelFromZona(russiaZona, 'unitModel3D', 'tank', opts(), 'russia');
    const b = modelFromZona(russiaZona, 'unitModel3D', 'tank', opts(), 'russia');
    expect(Array.from(a.hull.attributes.position.array)).toEqual(Array.from(b.hull.attributes.position.array));
  });
});
