// GLB katalogi (§9.4 `unitGlb3D`): zona faqat katalogdagi nomni tanlaydi, fayl public/media da bor.
import fs from 'node:fs';
import { describe, it, expect } from 'vitest';
import { GLB_MODELS, glbNameFor, readyGlb } from '../../src/view/three/GlbUnits3D.js';
import { COUNTRIES } from '../../src/countries/index.js';

/** GLB faylining JSON qismi (sarlavha 12 bayt + bo'lak sarlavhasi 8 bayt). */
function glbJson(file) {
  const b = fs.readFileSync(file);
  expect(b.toString('ascii', 0, 4)).toBe('glTF');
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
}

describe('GlbUnits3D katalogi', () => {
  it('har model fayli bor, kerakli suyak va kliplar ichida', () => {
    for (const [name, spec] of Object.entries(GLB_MODELS)) {
      const j = glbJson(`public/${spec.file}`);
      const nodes = new Set(j.nodes.map(n => n.name));
      const clips = new Set(j.animations.map(a => a.name));
      expect(nodes.has(spec.turretBone), `${name}: ${spec.turretBone}`).toBe(true);
      for (const c of [...spec.loops, spec.move, spec.fire]) expect(clips.has(c), `${name}: ${c}`).toBe(true);
      if (j.extensionsRequired?.includes('KHR_draco_mesh_compression')) {
        expect(fs.existsSync('public/media/model/draco/draco_decoder.wasm')).toBe(true);
        expect(fs.existsSync('public/media/model/draco/draco_wasm_wrapper.js')).toBe(true);
      }
    }
  });

  it("zona nomi katalogda bo'lsa olinadi, noto'g'ri nom yoki yo'q bo'lsa — null", () => {
    expect(glbNameFor({ unitGlb3D: { tank: 'eisenwolf_a3' } }, 'tank')).toBe('eisenwolf_a3');
    expect(glbNameFor({ unitGlb3D: { tank: 'yoq' } }, 'tank')).toBe(null);
    expect(glbNameFor({ unitGlb3D: { tank: 'toString' } }, 'tank')).toBe(null);
    expect(glbNameFor({}, 'tank')).toBe(null);
    expect(glbNameFor(undefined, 'tank')).toBe(null);
  });

  it('Germaniya tanki EISENWOLF A3 ni tanlagan, boshqa davlatlar tanlovi katalogda', () => {
    expect(glbNameFor(COUNTRIES.germany.zona, 'tank')).toBe('eisenwolf_a3');
    for (const [id, c] of Object.entries(COUNTRIES)) {
      for (const [type, name] of Object.entries(c.zona?.unitGlb3D ?? {})) {
        expect(Object.hasOwn(GLB_MODELS, name), `${id}.${type}`).toBe(true);
      }
    }
  });

  it('brauzerdan tashqarida yuklamaydi (protsedur model qoladi)', () => {
    expect(readyGlb('eisenwolf_a3')).toBe(null);
  });

  it('model muallifi MUALLIFLAR.md da yozilgan', () => {
    const md = fs.readFileSync('public/media/MUALLIFLAR.md', 'utf8');
    for (const spec of Object.values(GLB_MODELS)) expect(md).toContain(spec.file.split('/').pop());
  });
});
