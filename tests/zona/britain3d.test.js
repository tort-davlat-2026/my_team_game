// britain3d.test.js — Britaniya 3D shakli (egasi: Salohiddin): rasm3d.js detallari modelga qo'shiladi, xato bermaydi,
// va Britaniya texnikasi/binolari shakli boshqa davlatlarnikidan farq qiladi (CLAUDE.md: "shakli bilan farq qilishi shart").
import { describe, it, expect } from 'vitest';
import { unitModel, buildingModel } from '../../src/view/three/models.js';
import { resolveSkin } from '../../src/view/media/library.js';
import { facade } from '../../src/view/architecture.js';
import { BUILDING_STATS, COUNTRY_IDS } from '../../src/sim/core/constants.js';

const BUILDING_TYPES = Object.keys(BUILDING_STATS);
import { COUNTRIES } from '../../src/countries/index.js';
import zona from '../../src/countries/britain/zona.js';
import { vehicleDetail3D, detail3D, architecture } from '../../src/countries/britain/rasm3d.js';

const team = 0xa855f7;
const verts = (g) => g?.attributes?.position?.count ?? 0;
const skin = resolveSkin('britain', zona.skin);

/** Davlatning birlik modeli (Units3D bilan bir xil: ko'rinish skin dan, detal zona dan). */
function countryUnit(id, type) {
  const s = resolveSkin(id, COUNTRIES[id].zona?.skin ?? null);
  return unitModel(type, s.units[type] ?? 'standart', { camo: 0x5a6440, team, detail: COUNTRIES[id].zona?.vehicleDetail3D });
}

describe('Britaniya 3D: texnika (vehicleDetail3D)', () => {
  it('zona.js ulangan', () => {
    expect(zona.vehicleDetail3D).toBe(vehicleDetail3D);
    expect(zona.detail3D).toBe(detail3D);
  });

  // Germaniyadagidek hamma texnika turi (#73 dan keyingi havo va suv texnikasi ham)
  for (const type of ['tank', 'special', 'artillery', 'builder', 'collector', 'fighter', 'attackJet', 'helicopter', 'drone', 'zenit', 'submarine', 'ship']) {
    it(`${type}: detal qo'shiladi (geometriya ko'payadi), minora va o'lchamlar butun`, () => {
      const look = skin.units[type] ?? 'standart'; // Units3D kabi
      const plain = unitModel(type, look, { camo: 0x5f4a33, team });
      const mine = unitModel(type, look, { camo: 0x5f4a33, team, detail: vehicleDetail3D });
      const total = (m) => verts(m.hull) + verts(m.turret);
      expect(total(mine)).toBeGreaterThan(total(plain));
      expect(mine.height).toBeGreaterThan(0);
      expect(mine.muzzle.every(Number.isFinite)).toBe(true);
    });
  }

  it('tank SHAKLI boshqa davlatlarnikidan farq qiladi (ko\'rinish "orta" umumiy bo\'lsa ham)', () => {
    const mine = countryUnit('britain', 'tank');
    for (const id of COUNTRY_IDS.filter((x) => x !== 'britain' && x !== 'germany')) {
      const other = countryUnit(id, 'tank');
      expect(verts(mine.hull) + verts(mine.turret), id).not.toBe(verts(other.hull) + verts(other.turret));
    }
  });
});

describe('Britaniya 3D: binolar (detail3D)', () => {
  for (const type of Object.keys(detail3D)) {
    it(`${type}: detal qo'shiladi, balandlik oshadi yoki saqlanadi`, () => {
      const s = BUILDING_STATS[type];
      expect(s, type).toBeTruthy();
      const look = skin.buildings[type] ?? 'standart';
      const base = { team, architecture: facade('britain', zona, type) };
      const plain = buildingModel(type, look, s.w, s.h, base);
      const mine = buildingModel(type, look, s.w, s.h, { ...base, detail: detail3D[type] });
      expect(verts(mine.body)).toBeGreaterThan(verts(plain.body));
      expect(mine.height).toBeGreaterThanOrEqual(plain.height);
    });
  }

  it('Germaniyadagidek HAR bino turiga detal va me\'moriy qismlar bor', () => {
    expect(zona.architecture).toBe(architecture);
    for (const type of BUILDING_TYPES) {
      expect(detail3D[type], type).toBeTypeOf('function');
      expect(architecture[type]?.length, type).toBeGreaterThan(0);
    }
  });

  it.each(BUILDING_TYPES)('%s: me\'moriy chizma boshqa davlatlarnikidan farq qiladi va model butun', (type) => {
    const mine = JSON.stringify(facade('britain', zona, type));
    for (const id of COUNTRY_IDS.filter((x) => x !== 'britain')) {
      expect(JSON.stringify(facade(id, COUNTRIES[id].zona, type)), id).not.toBe(mine);
    }
    const s = BUILDING_STATS[type];
    const m = buildingModel(type, skin.buildings[type] ?? 'standart', s.w, s.h, { team, architecture: architecture[type], detail: detail3D[type] });
    expect(m.body.attributes.position.array.every(Number.isFinite)).toBe(true);
    expect(m.height).toBeGreaterThan(0);
  });

  it('stansiya va zavod mo\'risidan tutun chiqadi (emitters)', () => {
    for (const type of ['powerPlant', 'factory']) {
      const s = BUILDING_STATS[type];
      const plain = buildingModel(type, 'standart', s.w, s.h, { team });
      const mine = buildingModel(type, 'standart', s.w, s.h, { team, detail: detail3D[type] });
      expect(mine.emitters.length, type).toBe(plain.emitters.length + 2);
      for (const p of mine.emitters) expect(p.every(Number.isFinite)).toBe(true);
    }
  });
});
