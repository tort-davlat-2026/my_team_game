// GlbUnits3D.js — tayyor GLB modelli birliklar (egasi: o'qituvchi, yadro ko'rinishi; CONTRACTS §9.4 `unitGlb3D`).
// Zona faqat katalogdagi nomni tanlaydi (`zona.unitGlb3D = { tank: 'eisenwolf_a3' }`), fayl, o'lcham va animatsiya
// moslamasi shu yerda. Model yuklanguncha (yoki chegara to'lsa) protsedur model chiziladi — o'yin kutmaydi.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { withFog } from './materials.js';

// Draco dekoderi three paketidan nusxa (Apache-2.0), public/media/model/draco/.
const DRACO_PATH = 'media/model/draco/';

/**
 * GLB katalogi. Lokal o'qlar: GLB da +Z oldinga, Y yuqoriga → o'yinda +X oldinga (yaw = π/2).
 * scale — 1 plitka = 1 birlik; tankning korpusi protsedur Germaniya tanki bilan bir uzunlikda (≈1,31).
 */
export const GLB_MODELS = Object.freeze({
  eisenwolf_a3: Object.freeze({
    file: 'media/model/eisenwolf_a3.glb',
    scale: 0.18,
    yaw: Math.PI / 2,
    turretBone: 'A3 • Azimuth', // minora suyagi: lokal Z o'qi = yuqoriga
    loops: Object.freeze(['Drone Hover', 'Propeller Rotation']), // dronlar tank ustida doim muallaq
    move: 'Track Movement', // yurganda gusenitsa
    fire: 'Fire Animation', // otganda stvol orqaga tepadi
    maxInstances: 48, // ko'p bo'lsa qolganlari protsedur model (tezlik)
  }),
});

const cache = new Map(); // nom → { state: 'loading'|'ready'|'failed', gltf, fogged }
let loader = null;

function getLoader() {
  if (!loader) {
    const draco = new DRACOLoader();
    draco.setDecoderPath(DRACO_PATH);
    draco.setDecoderConfig({ type: 'wasm' });
    loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
  }
  return loader;
}

/** Zona tanlagan katalog nomi (noto'g'ri nom — null, protsedur model ishlaydi). */
export function glbNameFor(zona, type) {
  const name = zona?.unitGlb3D?.[type];
  return typeof name === 'string' && Object.hasOwn(GLB_MODELS, name) ? name : null;
}

/** Model tayyor bo'lsa gltf, aks holda null (birinchi so'rovda yuklash boshlanadi; brauzerdan tashqarida — yo'q). */
export function readyGlb(name) {
  let c = cache.get(name);
  if (!c) {
    c = { state: 'loading', gltf: null };
    cache.set(name, c);
    if (typeof window === 'undefined') {
      c.state = 'failed';
      return null;
    }
    getLoader().load(GLB_MODELS[name].file, (gltf) => {
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false; // skelet harakatida chegara qutisi eskiradi
        if (!o.material.userData.fogged) {
          withFog(o.material); // tuman shaderda qoraytiradi (boshqa birliklar bilan bir xil)
          o.material.userData.fogged = true;
        }
      });
      c.gltf = gltf;
      c.state = 'ready';
    }, undefined, (err) => {
      c.state = 'failed';
      console.warn(`[glb] ${name} yuklanmadi: ${err?.message ?? err} — protsedur model chiziladi`);
    });
  }
  return c.state === 'ready' ? c.gltf : null;
}

/** Bitta birlik uchun nusxa: o'z skeleti va mixer'i bor, geometriya va material umumiy. */
export function createGlbView(name, gltf) {
  const spec = GLB_MODELS[name];
  const obj = cloneSkinned(gltf.scene);
  obj.scale.setScalar(spec.scale);
  obj.rotation.y = spec.yaw;
  const mixer = new THREE.AnimationMixer(obj);
  const clip = (n) => gltf.animations.find((a) => a.name === n) ?? null;
  for (const n of spec.loops) {
    const c = clip(n);
    if (c) mixer.clipAction(c).play();
  }
  const moveClip = clip(spec.move);
  const move = moveClip ? mixer.clipAction(moveClip) : null;
  if (move) {
    move.play();
    move.paused = true;
  }
  const fireClip = clip(spec.fire);
  const fire = fireClip ? mixer.clipAction(fireClip) : null;
  if (fire) {
    fire.setLoop(THREE.LoopOnce, 1);
    fire.clampWhenFinished = false;
  }
  return { name, obj, mixer, move, fire, turret: obj.getObjectByName(spec.turretBone) ?? null };
}

/** Har kadr: minora nishonga, gusenitsa faqat yurganda, keyin animatsiya vaqti. */
export function updateGlbView(g, { turretYaw, moving, fired, deltaMs }) {
  if (g.move) g.move.paused = !moving;
  if (fired && g.fire) g.fire.reset().play();
  g.mixer.update(Math.max(0, deltaMs) / 1000);
  // Minora suyagi klipdan keyin qo'yiladi (Turret Rotation klipi o'ynatilmaydi)
  if (g.turret) g.turret.quaternion.setFromAxisAngle(Z_AXIS, turretYaw);
}

const Z_AXIS = new THREE.Vector3(0, 0, 1);

/** Nusxani to'xtatadi (geometriya/material umumiy — o'chirilmaydi). */
export function dropGlbView(g) {
  g.mixer.stopAllAction();
  g.mixer.uncacheRoot(g.obj);
  g.obj.removeFromParent();
}
