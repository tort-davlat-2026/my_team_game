// GLB katalogi (§9.4 `unitGlb3D`): zona faqat katalogdagi nomni tanlaydi, fayl public/media da bor.
import fs from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { GLB_MODELS, glbNameFor, readyGlb, trackVaries, prepareClips, updateGlbView } from '../../src/view/three/GlbUnits3D.js';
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
      for (const c of [...spec.loops, spec.move, spec.fire, spec.rest]) expect(clips.has(c), `${name}: ${c}`).toBe(true);
      for (const d of spec.drones ?? []) expect(nodes.has(d), `${name}: ${d}`).toBe(true);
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

describe('GlbUnits3D animatsiyasi', () => {
  it("doimiy treklar olib tashlanadi (kliplar bir-birini o'rtachalab susaytirmaydi), poza rest klipidan", () => {
    const still = new THREE.VectorKeyframeTrack('Flash.scale', [0, 1], [0, 0, 0, 0, 0, 0]);
    const kick = new THREE.VectorKeyframeTrack('Slide.position', [0, 0.5, 1], [0, 0, 0, 0, 0.3, 0, 0, 0, 0]);
    const fire = new THREE.AnimationClip('Fire', 1, [still.clone(), kick]);
    const idle = new THREE.AnimationClip('Idle', 1, [still]);
    expect(trackVaries(kick)).toBe(true);
    expect(trackVaries(still)).toBe(false);
    const rest = prepareClips({ animations: [fire, idle] }, { rest: 'Idle' });
    expect(fire.tracks.map((t) => t.name)).toEqual(['Slide.position']);
    expect(idle.tracks).toEqual([]);
    expect(rest).toEqual([{ node: 'Flash', prop: 'scale', value: [0, 0, 0] }]);
  });

  it('tank otganda dron nishon ustiga uchadi, bomba nishonga tushadi, dron qaytadi', () => {
    const obj = new THREE.Group();
    obj.scale.setScalar(0.18);
    obj.position.set(10, 0, 10);
    const drone = new THREE.Object3D();
    drone.position.set(0, 5, 0); // tank tepasida (lokal)
    obj.add(drone);
    const spec = { ...GLB_MODELS.eisenwolf_a3 };
    const g = { spec, obj, mixer: new THREE.AnimationMixer(obj), move: null, fire: null, turret: null,
      drones: [drone], nextDrone: 0, sorties: [], bombs: [] };
    const home = drone.position.clone();
    const target = { x: 14, z: 10 };
    const step = (ms, fired = false) => updateGlbView(g, { turretYaw: 0, moving: false, fired, deltaMs: ms, target });
    expect(step(0, true)).toEqual([]);
    expect(g.sorties).toHaveLength(1);
    step(spec.sortieMs * 0.5);
    const w = drone.getWorldPosition(new THREE.Vector3());
    expect(w.x).toBeCloseTo(14, 1);
    expect(w.y).toBeCloseTo(spec.sortieAlt, 1);
    expect(g.bombs).toHaveLength(1);
    const impacts = step(spec.bombFallMs);
    expect(impacts).toEqual([target]);
    expect(g.bombs).toHaveLength(0);
    step(spec.sortieMs); // tugadi: mixer pozani qaytaradi, bu yerda dron sortie ro'yxatidan chiqadi
    expect(g.sorties).toHaveLength(0);
    // Hamma dron band bo'lsa yangi uchish boshlanmaydi
    drone.position.copy(home);
    step(0, true);
    step(0, true);
    expect(g.sorties).toHaveLength(1);
  });
});
