// zona.test.js — davlatlarning erkin zonasi (zona.js): o'z AI'si va rasmlari, xavfsiz chaqirish.
import { describe, it, expect, vi } from 'vitest';
import { checkSkin } from '../../src/view/media/library.js';
import { COUNTRY_IDS, BUILDING_TYPES } from '../../src/sim/core/constants.js';
import { COUNTRIES, TEMPLATE_COUNTRY, drawWithZona } from '../../src/countries/index.js';
import { createAI } from '../../src/countries/createAI.js';
import { AIController } from '../../src/sim/ai/AIController.js';
import { Simulation } from '../../src/sim/core/Simulation.js';

const ZONA_KEYS = ['createAI', 'drawBuilding', 'drawUnit', 'drawDecor'];
const all = [...COUNTRY_IDS.map((id) => [id, COUNTRIES[id]]), ['_template', TEMPLATE_COUNTRY]];

/** COUNTRIES nusxasi, bitta davlatning zona.js si almashtirilgan. */
function withZona(id, zona) {
  return { ...COUNTRIES, [id]: { ...COUNTRIES[id], zona: { ...COUNTRIES[id].zona, ...zona } } };
}

describe('zona.js shakli', () => {
  it.each(all)('%s: faqat ma\'lum kalitlar, funksiyalar va bino qismlari', (_id, c) => {
    expect(c.zona).toBeTypeOf('object');
    for (const key of Object.keys(c.zona)) expect([...ZONA_KEYS, 'skin', 'architecture', 'detail3D', 'vehicleDetail3D', 'unitModel3D', 'buildingModel3D', 'unitGlb3D']).toContain(key);
    if (c.zona.unitGlb3D != null) expect(c.zona.unitGlb3D).toBeTypeOf('object');
    if (c.zona.vehicleDetail3D) expect(c.zona.vehicleDetail3D).toBeTypeOf('function');
    for (const key of ['unitModel3D', 'buildingModel3D']) if (c.zona[key] != null) expect(c.zona[key]).toBeTypeOf('function');
    for (const [type, draw] of Object.entries(c.zona.detail3D ?? {})) {
      expect(BUILDING_TYPES).toContain(type);
      expect(draw).toBeTypeOf('function');
    }
    for (const parts of Object.values(c.zona.architecture ?? {})) {
      expect(Array.isArray(parts)).toBe(true);
      for (const part of parts) {
        expect(part).toHaveLength(5);
        expect(part.every(Number.isFinite)).toBe(true);
        const [x, z, w, h, height] = part;
        expect(w > 0 && h > 0 && height > 0).toBe(true);
        expect(Math.abs(x) + w / 2).toBeLessThanOrEqual(0.5);
        expect(Math.abs(z) + h / 2).toBeLessThanOrEqual(0.5);
      }
    }
    if ('skin' in c.zona) expect(checkSkin(c.zona.skin)).toEqual([]);
    for (const key of ZONA_KEYS) {
      const v = c.zona[key];
      expect(v === null || v === undefined || typeof v === 'function').toBe(true);
    }
  });
});

describe('createAI', () => {
  it("zona.js da AI yo'q — umumiy AIController", () => {
    const countries = withZona('russia', { createAI: null });
    expect(createAI('russia', 'hard', countries)).toBeInstanceOf(AIController);
  });

  it("zona.js dagi o'z AI'si ishlatiladi va buyruq yuboradi", () => {
    const seen = [];
    const countries = withZona('britain', {
      createAI: (id, personality, difficulty) => {
        seen.push([id, personality, difficulty]);
        return { onTick: (view) => (view.tick === 0 ? [{ type: 'STOP', unitIds: [] }] : []) };
      },
    });
    const ai = createAI('britain', 'easy', countries);
    expect(seen).toEqual([['britain', COUNTRIES.britain.config.aiPersonality, 'easy']]);
    expect(ai.onTick({ tick: 0 })).toHaveLength(1);
    expect(ai.onTick({ tick: 1 })).toEqual([]);
  });

  it("o'z AI'si xato bersa — o'yin to'xtamaydi, shu tikda buyruq yo'q", () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const countries = withZona('usa', { createAI: () => ({ onTick: () => { throw new Error('buzildi'); } }) });
    const controllers = { usa: createAI('usa', 'normal', countries) };
    const sim = new Simulation({ seed: 3, controllers });
    for (let i = 0; i < 20; i++) sim.step();
    expect(sim.tick).toBe(20);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("onTick yo'q obyekt — tushunarli xato", () => {
    const countries = withZona('usa', { createAI: () => ({}) });
    expect(() => createAI('usa', 'normal', countries)).toThrow(/onTick/);
  });
});

describe('drawWithZona', () => {
  it("rasm funksiyasi yo'q — false (standart rasm chiziladi)", () => {
    const original = COUNTRIES.uzbekistan.zona.drawUnit;
    COUNTRIES.uzbekistan.zona.drawUnit = null;
    expect(drawWithZona('uzbekistan', 'drawUnit', {}, 'tank', {})).toBe(false);
    COUNTRIES.uzbekistan.zona.drawUnit = () => false; // "chizmadim" — standart chiziladi
    expect(drawWithZona('uzbekistan', 'drawUnit', {}, 'tank', {})).toBe(false);
    COUNTRIES.uzbekistan.zona.drawUnit = original;
    expect(drawWithZona('yoq', 'drawUnit')).toBe(false);
  });

  it('xato bergan rasm funksiyasi o\'yinni buzmaydi', () => {
    const original = COUNTRIES.russia.zona.drawDecor;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    COUNTRIES.russia.zona.drawDecor = () => { throw new Error('xato'); };
    expect(drawWithZona('russia', 'drawDecor', {}, 'snowTree', {}, 32, 32)).toBe(false);
    COUNTRIES.russia.zona.drawDecor = () => true;
    expect(drawWithZona('russia', 'drawDecor', {}, 'snowTree', {}, 32, 32)).toBe(true);
    COUNTRIES.russia.zona.drawDecor = original;
    warn.mockRestore();
  });
});

describe('Zonalar bir-biriga bog\'lanmagan', () => {
  it("davlat papkasidagi fayllar faqat o'z papkasidan va constants/Rng dan import qiladi", async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const root = path.resolve('src/countries');
    const allowedOutside = ['src/sim/core/constants.js', 'src/sim/core/Rng.js'].map((f) => path.resolve(f));
    const bad = [];
    for (const dir of [...COUNTRY_IDS, '_template']) {
      const folder = path.join(root, dir);
      for (const file of fs.readdirSync(folder, { recursive: true })) {
        if (!String(file).endsWith('.js')) continue;
        const full = path.join(folder, String(file));
        const src = fs.readFileSync(full, 'utf8');
        for (const m of src.matchAll(/(?:import|from)\s*['"]([^'"]+)['"]/g)) {
          const target = path.resolve(path.dirname(full), m[1]);
          const inside = target.startsWith(folder + path.sep);
          if (!inside && !allowedOutside.includes(target)) bad.push(`${dir}/${file} → ${m[1]}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
