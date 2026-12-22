// Models3D.test.js — 3D modellar butunligi (skill: oyin-dizayni). Kutubxonadagi HAR ko'rinish nomi (zona.skin tanlashi
// mumkin bo'lgan) 3D modelga ega bo'lishi, qurolli texnikada minora va stvol uchi bo'lishi kerak.
import { describe, it, expect } from 'vitest';
import { UNIT_LOOKS, BUILDING_LOOKS } from '../../src/view/media/library.js';
import { BUILDING_STATS } from '../../src/sim/core/constants.js';
import {
  unitModel, buildingModel, supplyModel, ruinModel, outpostModel, wellModel, pineModel, broadleafModel, rockModel, planeModel,
} from '../../src/view/three/models.js';
import { CAMO_COLORS } from '../../src/view/three/style3d.js';

const C = { camo: 0x5a6440, team: 0x3b82f6 };
const verts = (g) => g?.attributes?.position?.count ?? 0;

describe('3D modellar', () => {
  it('har birlik ko\'rinishi (va piyoda) model quradi; qurollilarda minora va stvol uchi bor', () => {
    const cases = [['infantry', 'standart']];
    for (const [type, looks] of Object.entries(UNIT_LOOKS)) for (const name of Object.keys(looks)) cases.push([type, name]);
    for (const [type, name] of cases) {
      for (const loaded of [false, true]) {
        const m = unitModel(type, name, C, loaded);
        expect(verts(m.hull), `${type}/${name}`).toBeGreaterThan(0);
        expect(m.muzzle.every(Number.isFinite)).toBe(true);
        expect(m.height).toBeGreaterThan(0);
        if (['tank', 'artillery', 'special'].includes(type)) expect(verts(m.turret), `${type}/${name} minora`).toBeGreaterThan(0);
        if (m.hull.attributes.color) expect(m.hull.attributes.color.count).toBe(m.hull.attributes.position.count);
      }
    }
  });

  it('yuk ortilgan yig\'uvchi boshqa model (qutilar ko\'rinadi)', () => {
    const empty = unitModel('collector', 'kuzov', C, false);
    const full = unitModel('collector', 'kuzov', C, true);
    expect(verts(full.hull)).toBeGreaterThan(verts(empty.hull));
  });

  it('har bino ko\'rinishi model quradi; minorada aylanuvchi qurol bor', () => {
    for (const [type, looks] of Object.entries(BUILDING_LOOKS)) {
      const s = BUILDING_STATS[type];
      for (const name of Object.keys(looks)) {
        const m = buildingModel(type, name, s.w, s.h, { team: 0xef4444 });
        expect(verts(m.body), `${type}/${name}`).toBeGreaterThan(0);
        expect(m.height).toBeGreaterThan(0);
        if (type === 'tower') expect(verts(m.turret)).toBeGreaterThan(0);
        // Model maydondan chiqmaydi (qo'shni bino bilan ustma-ust ko'rinmasin)
        m.body.computeBoundingBox();
        const bb = m.body.boundingBox;
        expect(bb.max.x - bb.min.x).toBeLessThanOrEqual(s.w + 0.05);
        expect(bb.max.z - bb.min.z).toBeLessThanOrEqual(s.h + 0.05);
      }
    }
  });

  it('modellar barqaror: bir xil kirishda bir xil geometriya (tasodif yo\'q)', () => {
    const a = buildingModel('hq', 'bunker', 4, 4, { team: 1 });
    const b = buildingModel('hq', 'bunker', 4, 4, { team: 1 });
    expect(Array.from(a.body.attributes.color.array.slice(0, 60))).toEqual(Array.from(b.body.attributes.color.array.slice(0, 60)));
  });

  it('xarita modellari: uyum kamaysa kichrayadi, xaroba, quduq, daraxt, tosh, samolyot', () => {
    expect(verts(supplyModel(3, 3, 1, 1))).toBeGreaterThan(verts(supplyModel(3, 3, 0.25, 1)));
    expect(verts(ruinModel(3, 2, 5))).toBeGreaterThan(0);
    const w = wellModel();
    expect(verts(w.base)).toBeGreaterThan(0);
    expect(verts(w.beam)).toBeGreaterThan(0);
    for (const g of [pineModel(), broadleafModel(), rockModel(3), planeModel()]) expect(verts(g)).toBeGreaterThan(0);
  });

  it.each([['relay', 2, 3], ['garage', 3, 2]])('%s garnizoni o‘z maydoniga sig‘adi', (style, w, h) => {
    const geo = outpostModel(style, w, h, 42);
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox;
    expect(Math.max(-min.x, max.x)).toBeLessThanOrEqual(w / 2);
    expect(Math.max(-min.z, max.z)).toBeLessThanOrEqual(h / 2);
    expect(max.y).toBeGreaterThan(style === 'relay' ? 2 : 1);
    expect(geo.attributes.color.array.every(Number.isFinite)).toBe(true);
    geo.dispose();
  });

  it('kamuflyaj ranglari kutubxonadagi variantlarning hammasiga bor', async () => {
    const { CAMO_VARIANTS } = await import('../../src/view/media/library.js');
    for (const v of CAMO_VARIANTS) expect(Number.isInteger(CAMO_COLORS[v])).toBe(true);
  });
});
