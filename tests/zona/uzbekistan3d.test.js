// uzbekistan3d.test.js — O'zbekiston 3D shakli (egasi: Fozil): rasm3d.js detallari modelga qo'shiladi, xato bermaydi,
// va binolar/texnika shakli boshqa davlatlarnikidan farq qiladi (CLAUDE.md: "shakli bilan farq qilishi shart").
import { describe, it, expect } from 'vitest';
import { unitModel, buildingModel } from '../../src/view/three/models.js';
import { resolveSkin } from '../../src/view/media/library.js';
import { facade } from '../../src/view/architecture.js';
import { BUILDING_STATS, COUNTRY_IDS } from '../../src/sim/core/constants.js';
import { COUNTRIES } from '../../src/countries/index.js';
import { vehicleDetail3D, detail3D } from '../../src/countries/uzbekistan/rasm3d.js';

const team = 0x22c55e;
const VEHICLES = ['tank', 'special', 'artillery', 'builder', 'collector'];
const OTHERS = COUNTRY_IDS.filter((id) => id !== 'uzbekistan' && id !== 'germany'); // Germaniya modeli alohida modulda
const verts = (g) => g?.attributes?.position?.count ?? 0;
const zonaOf = (id) => COUNTRIES[id].zona ?? {};

function countryBuilding(id, type, lod = 'hi', detail = zonaOf(id).detail3D?.[type]) {
  const s = BUILDING_STATS[type];
  const look = resolveSkin(id, zonaOf(id).skin ?? null).buildings[type] ?? 'standart';
  return buildingModel(type, look, s.w, s.h, { team, detail, architecture: facade(id, zonaOf(id), type) }, lod);
}

function countryUnit(id, type, detail = zonaOf(id).vehicleDetail3D) {
  const look = resolveSkin(id, zonaOf(id).skin ?? null).units[type] ?? 'standart';
  const m = unitModel(type, look, { camo: 0xb79a68, team, detail });
  return { ...m, total: verts(m.hull) + verts(m.turret) };
}

describe("O'zbekiston 3D: binolar", () => {
  it('hamma bino turiga shakl berilgan va zona.js ga ulangan', () => {
    expect(Object.keys(detail3D).sort()).toEqual(Object.keys(BUILDING_STATS).sort());
    expect(zonaOf('uzbekistan').detail3D).toBe(detail3D);
    expect(zonaOf('uzbekistan').vehicleDetail3D).toBe(vehicleDetail3D);
  });

  for (const type of Object.keys(detail3D)) {
    it(`${type}: detal qo'shiladi, maydondan chiqmaydi, boshqa davlatlarnikidan farq qiladi`, () => {
      const plain = countryBuilding('uzbekistan', type, 'hi', null);
      const mine = countryBuilding('uzbekistan', type);
      expect(verts(mine.body)).toBeGreaterThan(verts(plain.body));
      expect(mine.height).toBeGreaterThanOrEqual(plain.height);
      expect(mine.body.attributes.position.array.every(Number.isFinite)).toBe(true);
      // Bizning detallar bino maydonidan tashqariga chiqmaydi (standart model chegarasi — istisno)
      mine.body.computeBoundingBox();
      plain.body.computeBoundingBox();
      const { w, h } = BUILDING_STATS[type];
      const box = mine.body.boundingBox;
      const base = plain.body.boundingBox;
      expect(box.max.x).toBeLessThanOrEqual(Math.max(w / 2, base.max.x) + 1e-6);
      expect(box.min.x).toBeGreaterThanOrEqual(Math.min(-w / 2, base.min.x) - 1e-6);
      expect(box.max.z).toBeLessThanOrEqual(Math.max(h / 2, base.max.z) + 1e-6);
      expect(box.min.z).toBeGreaterThanOrEqual(Math.min(-h / 2, base.min.z) - 1e-6);
      for (const id of OTHERS) expect(verts(mine.body), id).not.toBe(verts(countryBuilding(id, type).body));
    });

    it(`${type}: uzoqdan ko'rinish (lo) ham xatosiz va yengilroq`, () => {
      const lo = verts(countryBuilding('uzbekistan', type, 'lo').body);
      expect(lo).toBeGreaterThan(0);
      expect(lo).toBeLessThan(verts(countryBuilding('uzbekistan', type).body));
    });
  }

  it('zavod xumdonlaridan tutun chiqadi', () => {
    const plain = countryBuilding('uzbekistan', 'factory', 'hi', null);
    const mine = countryBuilding('uzbekistan', 'factory');
    expect(mine.emitters).toHaveLength(plain.emitters.length + 2);
    for (const p of mine.emitters) expect(p.every(Number.isFinite)).toBe(true);
  });
});

describe("O'zbekiston 3D: texnika", () => {
  for (const type of VEHICLES) {
    it(`${type}: detal qo'shiladi va shakli boshqa davlatlarnikidan farq qiladi`, () => {
      const mine = countryUnit('uzbekistan', type);
      expect(mine.total).toBeGreaterThan(countryUnit('uzbekistan', type, null).total);
      expect(mine.muzzle.every(Number.isFinite)).toBe(true);
      for (const id of OTHERS) expect(mine.total, id).not.toBe(countryUnit(id, type).total);
    });
  }
});
