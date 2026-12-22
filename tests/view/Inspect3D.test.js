// Ko'rish oynasi (V): nom holat panelidagi tartibda; brauzersiz ochilmaydi; zoom chegarasi.
import { describe, it, expect } from 'vitest';
import { inspectName, Inspect3D } from '../../src/view/three/Inspect3D.js';
import { COUNTRIES } from '../../src/countries/index.js';
import { VIEW } from '../../src/sim/core/constants.js';

const world = { countries: {} };

describe('Inspect3D', () => {
  it("nom: davlat unitNames → umumiy nom → bino nomi → tur", () => {
    expect(inspectName(world, { owner: 'germany', type: 'tank' })).toBe(COUNTRIES.germany.config.unitNames.tank);
    expect(inspectName(world, { owner: 'usa', type: 'drone' }, { units: { drone: 'Dron' } })).toBe('Dron');
    expect(inspectName(world, { owner: 'usa', type: 'hq' }, { buildings: { hq: 'Shtab' } })).toBe('Shtab');
    expect(inspectName(world, { owner: 'usa', type: 'yoq' })).toBe('yoq');
  });

  it("tanlov bo'sh bo'lsa yoki brauzer yo'q bo'lsa ochilmaydi", () => {
    const scene = { sim: { world: { entities: new Map() } }, selection: { selectedIds: [] } };
    const i = new Inspect3D(scene);
    i.toggle();
    expect(i.isOpen).toBe(false);
    i.open({ kind: 'unit', type: 'tank', owner: 'germany' });
    expect(i.isOpen).toBe(false);
  });

  it('kamera yaqindan ko\'rish uchun zoom 4 gacha', () => {
    expect(VIEW.ZOOM_MAX).toBe(4);
  });
});
