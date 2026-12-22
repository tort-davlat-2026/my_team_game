// Rossiya texnikasining o'z 3D modellari (src/countries/russia/texnika3d.js, zona.unitModel3D).
import { describe, it, expect } from 'vitest';
import { modelFromZona } from '../../src/view/three/zonaKit.js';
import { unitModel } from '../../src/view/three/models.js';
import { RU_UNIT_TYPES } from '../../src/countries/russia/texnika3d.js';
import { UNIT_TYPES, ARSENAL } from '../../src/sim/core/constants.js';
import russiaZona from '../../src/countries/russia/zona.js';

const opts = (lod = 'hi', extra = {}) => ({ lod, loaded: false, look: 'orta-qosh', camo: 0x6b7570, team: 0xef4444, ...extra });
const triangles = (geo) => (geo ? (geo.index ? geo.index.count : geo.attributes.position.count) / 3 : 0);
const total = (m) => triangles(m.hull) + triangles(m.turret) + (m.legs ?? []).reduce((n, l) => n + triangles(l.geo), 0);
const model = (type, o = opts()) => modelFromZona(russiaZona, 'unitModel3D', type, o, 'russia');

describe('Rossiya 3D texnikasi (zona.unitModel3D)', () => {
  it("har qamrab olingan tur uchun to'g'ri shakldagi model beradi", () => {
    for (const type of RU_UNIT_TYPES) {
      const m = model(type);
      expect(m, type).not.toBeNull();
      expect(m.hull.isBufferGeometry).toBe(true);
      expect(m.hull.attributes.position.count, type).toBeGreaterThan(0);
      if (m.turret != null) expect(m.turret.isBufferGeometry).toBe(true);
      expect(m.height).toBeGreaterThan(0);
      expect(m.pivot).toHaveLength(3);
      expect(m.muzzle).toHaveLength(3);
      for (const v of [...m.pivot, ...m.muzzle]) expect(Number.isFinite(v), type).toBe(true);
      expect(m.hull.attributes.position.array.every(Number.isFinite), type).toBe(true);
    }
  });

  it('qamrab olingan turlar — hamma davlat quradigan turlar (ARSENAL turlari yo\'q)', () => {
    for (const type of RU_UNIT_TYPES) {
      expect(UNIT_TYPES, type).toContain(type);
      expect(Object.hasOwn(ARSENAL, type), type).toBe(false);
    }
  });

  it("boshqa turlar (ARSENAL, boshqa davlat maxsus turlari) uchun null — umumiy model ishlaydi", () => {
    const rest = UNIT_TYPES.filter((t) => !RU_UNIT_TYPES.includes(t));
    expect(rest.length).toBeGreaterThan(0);
    for (const type of rest) expect(model(type), type).toBeNull();
  });

  it('stvol uchi oldinda (+x), raketa paketi yuqoriga qaragan', () => {
    expect(model('tank').muzzle[0]).toBeGreaterThan(0.5);
    expect(model('special').muzzle[1]).toBeGreaterThan(0.2);
    expect(model('artillery').muzzle[0]).toBeGreaterThan(0.9);
    for (const type of ['fighter', 'attackJet', 'drone', 'submarine']) expect(model(type).muzzle[0], type).toBeGreaterThan(0.2);
  });

  it('havo, flot va piyoda — yadro bilan bir xil tuzilish (rotor minora, oyoqlar, samolyotda minora yo\'q)', () => {
    for (const type of ['fighter', 'attackJet', 'drone', 'submarine']) expect(model(type).turret, type).toBeNull();
    for (const type of ['helicopter', 'ship', 'artillery', 'zenit']) expect(model(type).turret, type).not.toBeNull();
    expect(model('helicopter').pivot[1]).toBeGreaterThan(0.6); // rotor tepada
    for (const type of ['infantry', 'rocket']) {
      const m = model(type);
      expect(m.legs, type).toHaveLength(2);
      for (const l of m.legs) {
        expect(l.geo.isBufferGeometry).toBe(true);
        expect(l.pivot).toHaveLength(3);
      }
    }
  });

  it("havo, flot va piyoda o'lchami yadrodagi shu turga yaqin (0.6–1.6 barobar)", () => {
    // Gusenitsali texnika (tank, special, artillery, zenit) ataylab yirikroq — Rossiya shassisi (#69)
    for (const type of ['fighter', 'attackJet', 'helicopter', 'drone', 'submarine', 'ship', 'infantry', 'rocket']) {
      const mine = model(type).hull;
      const core = unitModel(type, 'standart', { camo: 0x6b7570, team: 0xef4444 }).hull;
      mine.computeBoundingBox();
      core.computeBoundingBox();
      const size = (g) => g.boundingBox.max.x - g.boundingBox.min.x;
      const k = size(mine) / size(core);
      expect(k, type).toBeGreaterThan(0.6);
      expect(k, type).toBeLessThan(1.6);
    }
  });

  it('yig\'uvchi yuk olganda modeli o\'zgaradi, quruvchi Rossiya detali bilan umumiydan farq qiladi', () => {
    const empty = model('collector', opts('hi', { look: 'standart' }));
    const full = model('collector', opts('hi', { look: 'standart', loaded: true }));
    expect(triangles(full.hull)).toBeGreaterThan(triangles(empty.hull));
    const core = unitModel('builder', 'kuzov', { camo: 0x6b7570, team: 0xef4444 });
    expect(triangles(model('builder', opts('hi', { look: 'kuzov' })).hull)).toBeGreaterThan(triangles(core.hull));
  });

  it("uzoq kamera (lo) — kamroq detal, FPS uchun", () => {
    for (const type of RU_UNIT_TYPES) {
      expect(total(model(type, opts('lo'))), type).toBeLessThan(total(model(type, opts('hi'))));
    }
  });

  it('bir xil kirish — bir xil model (deterministik)', () => {
    for (const type of RU_UNIT_TYPES) {
      const a = model(type);
      const b = model(type);
      expect(Array.from(a.hull.attributes.position.array), type).toEqual(Array.from(b.hull.attributes.position.array));
      expect(Array.from(a.hull.attributes.color.array), type).toEqual(Array.from(b.hull.attributes.color.array));
    }
  });
});
