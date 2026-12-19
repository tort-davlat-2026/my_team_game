// Issue #99: zona o'z 3D modelini to'liq bera oladi (zona.unitModel3D / zona.buildingModel3D, CONTRACTS §9.4).
import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import { BUILDING_STATS } from '../../src/sim/core/constants.js';
import { COUNTRIES } from '../../src/countries/index.js';
import { KIT3D, modelFromZona, zonaModel3D } from '../../src/view/three/zonaKit.js';

describe('zona 3D model ilgaklari', () => {
  it('kit: THREE, Builder va umumiy modellar beriladi', () => {
    expect(KIT3D.THREE.BufferGeometry).toBeTypeOf('function');
    expect(KIT3D.Builder).toBeTypeOf('function');
    expect(KIT3D.unitModel).toBeTypeOf('function');
    expect(KIT3D.buildingModel).toBeTypeOf('function');
  });

  it('ilgak yo\'q yoki null qaytarsa — null (umumiy model ishlaydi)', () => {
    expect(modelFromZona({}, 'unitModel3D', 'tank', { lod: 'hi' })).toBeNull();
    expect(modelFromZona(undefined, 'buildingModel3D', 'hq', { w: 4, h: 4, lod: 'hi' })).toBeNull();
    expect(modelFromZona({ unitModel3D: () => null }, 'unitModel3D', 'tank', { lod: 'hi' })).toBeNull();
    expect(zonaModel3D('britain', 'unitModel3D', 'tank', { lod: 'hi' })).toBeNull();
  });

  it('ilgak kit bilan chaqiriladi va o\'z modelini qaytaradi', () => {
    const zona = {
      unitModel3D: vi.fn((type, opts, kit) => {
        const b = new kit.Builder(1, opts.lod);
        b.box(0.6, 0.3, 0.4, opts.team, 0, 0, 0);
        return { hull: b.build(), turret: null, pivot: [0, 0, 0], muzzle: [0.3, 0.2, 0], height: 0.3 };
      }),
      buildingModel3D: (type, { w, h, lod, team }, kit) => kit.buildingModel(type, 'standart', w, h, { team }, lod),
    };
    const u = modelFromZona(zona, 'unitModel3D', 'tank', { lod: 'hi', team: 0xff0000 });
    expect(u.hull.isBufferGeometry).toBe(true);
    expect(zona.unitModel3D).toHaveBeenCalledWith('tank', { lod: 'hi', team: 0xff0000 }, KIT3D);
    const s = BUILDING_STATS.hq;
    const b = modelFromZona(zona, 'buildingModel3D', 'hq', { w: s.w, h: s.h, lod: 'lo', team: 0x00ff00 });
    expect(b.body.isBufferGeometry).toBe(true);
    expect(b.height).toBeGreaterThan(0);
  });

  it('xato yoki noto\'g\'ri shakl — null va bitta ogohlantirish', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const broken = { unitModel3D: () => { throw new Error('buzildi'); }, buildingModel3D: () => ({ height: 1 }) };
    expect(modelFromZona(broken, 'unitModel3D', 'tank', { lod: 'hi' }, 'test1')).toBeNull();
    expect(modelFromZona(broken, 'unitModel3D', 'tank', { lod: 'hi' }, 'test1')).toBeNull();
    expect(modelFromZona(broken, 'buildingModel3D', 'hq', { w: 4, h: 4, lod: 'hi' }, 'test1')).toBeNull();
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('Germaniya shu ilgaklar orqali ishlaydi', () => {
    const z = COUNTRIES.germany.zona;
    expect(z.unitModel3D).toBeTypeOf('function');
    expect(z.buildingModel3D).toBeTypeOf('function');
    const tank = zonaModel3D('germany', 'unitModel3D', 'tank', { lod: 'hi', loaded: false });
    expect(tank.hull.isBufferGeometry).toBe(true);
    const s = BUILDING_STATS.factory;
    const factory = zonaModel3D('germany', 'buildingModel3D', 'factory', { w: s.w, h: s.h, lod: 'hi' });
    expect(factory.body.isBufferGeometry).toBe(true);
  });

  it("umumiy 3D kodda model tanlash uchun owner === 'germany' sharti yo'q", () => {
    for (const file of ['src/view/three/Units3D.js', 'src/view/three/Buildings3D.js']) {
      const src = fs.readFileSync(file, 'utf8');
      expect(src).not.toMatch(/germanUnit|germanBuilding|bundeswehr|germanSites/);
    }
  });
});
