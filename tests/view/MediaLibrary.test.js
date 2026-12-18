// Dizayn kutubxonasi butunligi (skill: .claude/skills/oyin-dizayni). Bu test yiqilsa — kimdir rasm/ovoz nomini
// noto'g'ri yozgan, `npm run media` ni unutgan yoki litsenziyasiz fayl qo'shgan.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ATLASES, SHEETS, SOUND_FILES } from '../../src/view/media/catalog.js';
import {
  UNIT_LOOKS, BUILDING_LOOKS, DEFAULT_SKINS, CAMO_VARIANTS, FX, SOUNDS, SHOT_SOUND, SOUND_BUS,
  resolveUnitLook, resolveSkin, checkSkin, hasFrame,
} from '../../src/view/media/library.js';
import { spatialize, nextAnnouncement } from '../../src/view/media/Sound.js';
import { COUNTRY_IDS } from '../../src/sim/core/constants.js';
import { COUNTRIES } from '../../src/countries/index.js';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SRC = path.join(ROOT, 'assets-src', 'rasm');

describe('Kutubxona fayllari', () => {
  it('har atlas va effekt lentasi diskda bor', () => {
    for (const a of ATLASES) {
      expect(fs.existsSync(path.join(ROOT, 'public/media/atlas', `${a}.png`)), a).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'public/media/atlas', `${a}.json`)), a).toBe(true);
    }
    for (const s of Object.keys(SHEETS)) expect(fs.existsSync(path.join(ROOT, 'public/media/effekt', `${s}.png`)), s).toBe(true);
  });

  it('catalog.js eskirmagan: assets-src dagi har rasm atlasda (aks holda `npm run media`)', () => {
    for (const g of fs.readdirSync(SRC)) {
      if (g === 'effekt') continue;
      for (const f of fs.readdirSync(path.join(SRC, g))) {
        if (!f.endsWith('.png')) continue;
        expect(hasFrame(`${g}/${f.replace(/\.png$/, '')}`), `${g}/${f}`).toBe(true);
      }
    }
  });

  it('har ovoz .ogg va .mp3 holida bor', () => {
    for (const s of SOUND_FILES) {
      expect(fs.existsSync(path.join(ROOT, 'public/media/ovoz', `${s}.ogg`)), s).toBe(true);
      expect(fs.existsSync(path.join(ROOT, 'public/media/ovoz', `${s}.mp3`)), s).toBe(true);
    }
  });

  it('har rasm guruhi va ovoz MUALLIFLAR.md da ko\'rsatilgan (litsenziya)', () => {
    const credits = fs.readFileSync(path.join(ROOT, 'public/media/MUALLIFLAR.md'), 'utf8');
    for (const g of fs.readdirSync(SRC)) expect(credits.includes(`\`${g}/\``), `guruh ${g}`).toBe(true);
    expect(credits.includes('`ovoz/`')).toBe(true);
    // Faqat ruxsat berilgan litsenziyalar
    expect(credits.split('## Uslub namunalari')[0]).not.toMatch(/licenses\/by-n[cd]|by-sa|NonCommercial|NoDerivatives/i);
  });
});

describe('Ko\'rinishlar', () => {
  it('har texnika ko\'rinishi har bo\'yoqda mavjud rasmlarga ochiladi', () => {
    for (const [type, looks] of Object.entries(UNIT_LOOKS)) {
      for (const name of Object.keys(looks)) {
        for (const camo of CAMO_VARIANTS) {
          for (const loaded of [false, true]) {
            const r = resolveUnitLook(type, name, camo, loaded);
            expect(r, `${type}.${name}.${camo}`).not.toBeNull();
            for (const k of ['body', 'gun', 'wreck', 'gunWreck']) if (r[k]) expect(hasFrame(r[k]), `${type}.${name}.${k}=${r[k]}`).toBe(true);
            expect(r.scale).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it('har bino ko\'rinishi qatlamlari, quroli va xarobasi mavjud', () => {
    for (const [type, looks] of Object.entries(BUILDING_LOOKS)) {
      for (const [name, look] of Object.entries(looks)) {
        expect(look.layers.length, `${type}.${name}`).toBeGreaterThan(0);
        expect(look.layers.filter((l) => l.base).length, `${type}.${name}: bitta asosiy qatlam`).toBe(1);
        for (const l of look.layers) expect(hasFrame(l.img), `${type}.${name}: ${l.img}`).toBe(true);
        for (const k of ['gun', 'gunWreck', 'ruin']) if (look[k]) expect(hasFrame(look[k]), `${type}.${name}.${k}`).toBe(true);
      }
    }
  });

  it('effektlar va ovozlar bir-biriga bog\'langan', () => {
    for (const [name, fx] of Object.entries(FX)) {
      expect(SHEETS[fx.sheet], `FX.${name}`).toBeDefined();
      if (fx.sound) expect(SOUNDS[fx.sound], `FX.${name}.sound`).toBeDefined();
    }
    for (const [name, def] of Object.entries(SOUNDS)) {
      expect(SOUND_BUS[def.bus], `${name}.bus`).toBeDefined();
      for (const f of def.files) expect(SOUND_FILES.includes(f), `${name}: ${f}`).toBe(true);
    }
    for (const s of Object.values(SHOT_SOUND)) expect(SOUNDS[s]).toBeDefined();
  });
});

describe('Davlat terisi (zona.skin)', () => {
  it('har davlatning standart terisi bor va to\'liq', () => {
    for (const id of COUNTRY_IDS) {
      const s = resolveSkin(id, null);
      expect(DEFAULT_SKINS[id], id).toBeDefined();
      for (const type of Object.keys(UNIT_LOOKS)) expect(UNIT_LOOKS[type][s.units[type]], `${id}.${type}`).toBeDefined();
      for (const type of Object.keys(BUILDING_LOOKS)) expect(BUILDING_LOOKS[type][s.buildings[type]], `${id}.${type}`).toBeDefined();
    }
  });

  it('har davlat zona.js dagi skin qoidaga mos (checkSkin)', () => {
    for (const id of COUNTRY_IDS) expect(checkSkin(COUNTRIES[id]?.zona?.skin), id).toEqual([]);
  });

  it('noto\'g\'ri skin xato beradi, lekin o\'yin standartni oladi', () => {
    const bad = { camo: 'pushti', tint: -1, units: { tank: 'yoq' }, buildings: { hq: 'saroy' }, bayroq: 1 };
    expect(checkSkin(bad).length).toBe(5);
    const s = resolveSkin('usa', bad);
    expect(s.camo).toBe(DEFAULT_SKINS.usa.camo);
    expect(s.units.tank).toBe(DEFAULT_SKINS.usa.units.tank);
    expect(s.buildings.hq).toBe(DEFAULT_SKINS.usa.buildings.hq);
  });

  it('to\'g\'ri skin qabul qilinadi', () => {
    const s = resolveSkin('russia', { camo: 'c', units: { tank: 'yengil-qosh' }, buildings: { tower: 'platforma' } });
    expect(s.camo).toBe('c');
    expect(s.units.tank).toBe('yengil-qosh');
    expect(s.buildings.tower).toBe('platforma');
  });
});

describe('Ovoz rejissyori (sof funksiyalar)', () => {
  const view = { x: 0, y: 0, width: 1000, height: 600 };
  const pos = { positional: true };

  it('ekran ichida — to\'liq, chetdan uzoqda — eshitilmaydi, chap/o\'ng', () => {
    expect(spatialize(pos, view, 500, 300)).toEqual({ volume: 1, pan: 0 });
    expect(spatialize(pos, view, 5000, 300)).toBeNull();
    const right = spatialize(pos, view, 1000, 300);
    expect(right.pan).toBeGreaterThan(0);
    const far = spatialize(pos, view, 1200, 300);
    expect(far.volume).toBeLessThan(1);
    expect(far.volume).toBeGreaterThan(0);
  });

  it('interfeys ovozi joyga bog\'liq emas', () => {
    expect(spatialize({ positional: false }, view, 99999, 99999)).toEqual({ volume: 1, pan: 0 });
  });

  it('e\'lonchi: eng muhimi birinchi, eskirgani tashlanadi (qonun 04, 8-band)', () => {
    const q = [
      { name: 'ogoh-energiya-kam', priority: 2, at: 1000 },
      { name: 'ogoh-bino-yoqotildi', priority: 8, at: 1100 },
      { name: 'ogoh-pul-yetmaydi', priority: 3, at: 0 },
    ];
    const { next, rest } = nextAnnouncement(q, 5500);
    expect(next.name).toBe('ogoh-bino-yoqotildi');
    // 'ogoh-pul-yetmaydi' 5,5 s oldin kelgan — eskirgan (5 s)
    expect(rest.map((a) => a.name)).toEqual(['ogoh-energiya-kam']);
  });
});
