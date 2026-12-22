// GlbUnits3D.js — tayyor GLB modelli birliklar (egasi: o'qituvchi, yadro ko'rinishi; CONTRACTS §9.4 `unitGlb3D`).
// Zona faqat katalogdagi nomni tanlaydi (`zona.unitGlb3D = { tank: 'eisenwolf_a3' }`), fayl, o'lcham va animatsiya
// moslamasi shu yerda. Model yuklanguncha (yoki chegara to'lsa) protsedur model chiziladi — o'yin kutmaydi.
import * as THREE from 'three';
import { PropertyBinding } from 'three';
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
    rest: 'Idle', // boshlang'ich poza shu klipning birinchi kadridan (olov va tutun yashirin, dronlar tepada)
    loops: Object.freeze(['Drone Hover']), // dronlar tank ustida doim muallaq (propellerlar ham shu klipda)
    move: 'Track Movement', // yurganda gusenitsa
    fire: 'Fire Animation', // otganda stvol orqaga tepadi, og'izda olov va tutun
    // Dronlar: tank otganda navbatdagi dron nishon ustiga uchib, kichik bomba tashlaydi (faqat ko'rinish —
    // zarar tank o'qiniki, o'yin qoidasi o'zgarmaydi)
    drones: Object.freeze(['Drone / Corvus', 'Drone / Sable', 'Drone / Vega']),
    sortieMs: 1600, // uchib borish + tashlash + qaytish
    sortieAlt: 1.1, // nishon ustida balandlik (dunyo birligi, 1 plitka = 1)
    bombFallMs: 380, // bomba tushish vaqti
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
      c.rest = prepareClips(gltf, GLB_MODELS[name]);
      c.gltf = gltf;
      c.state = 'ready';
    }, undefined, (err) => {
      c.state = 'failed';
      console.warn(`[glb] ${name} yuklanmadi: ${err?.message ?? err} — protsedur model chiziladi`);
    });
  }
  return c.state === 'ready' ? c.gltf : null;
}

/** Trek qiymatlari vaqt bo'yicha o'zgaradimi (doimiy trek — faqat poza, animatsiya emas). */
export function trackVaries(track) {
  const v = track.values;
  const n = track.getValueSize();
  for (let i = n; i < v.length; i++) if (Math.abs(v[i] - v[i % n]) > 1e-4) return true;
  return false;
}

/**
 * Blender eksporti har klipga modeldagi HAMMA suyakni yozgan (615 trek). Bir nechta klip birga o'ynasa three.js
 * ularni o'rtachalaydi: otish tepkisi, olov va tutun ~4 baravar susayib ko'rinmay qolardi. Shuning uchun har klipdan
 * faqat haqiqatan harakatlanadigan treklar qoldiriladi, qolgan suyaklar boshlang'ich pozada turadi.
 * Natija — boshlang'ich poza: [{ node, prop, value }] (rest klipining birinchi kadri).
 */
export function prepareClips(gltf, spec) {
  const restClip = gltf.animations.find((a) => a.name === spec.rest);
  const rest = [];
  for (const t of restClip?.tracks ?? []) {
    const { nodeName, propertyName } = PropertyBinding.parseTrackName(t.name);
    rest.push({ node: nodeName, prop: propertyName, value: Array.from(t.values.slice(0, t.getValueSize())) });
  }
  for (const clip of gltf.animations) clip.tracks = clip.tracks.filter(trackVaries);
  return rest;
}

/** GLTFLoader suyak nomini tozalaydi ('A3 • Azimuth' → 'A3_•_Azimuth'): ikkala shaklini ham qidiradi. */
function findNode(obj, name) {
  return obj.getObjectByName(name) ?? obj.getObjectByName(PropertyBinding.sanitizeNodeName(name)) ?? null;
}

const bombGeo = new THREE.SphereGeometry(0.045, 8, 6);
const bombMat = new THREE.MeshStandardMaterial({ color: 0x2a2d2b, roughness: 0.6, metalness: 0.4 });

/** Bitta birlik uchun nusxa: o'z skeleti va mixer'i bor, geometriya va material umumiy. */
export function createGlbView(name, gltf) {
  const spec = GLB_MODELS[name];
  const obj = cloneSkinned(gltf.scene);
  // Boshlang'ich poza (mixer shu holatni "asl" deb eslab qoladi, klip tugasa shunga qaytadi)
  for (const r of cache.get(name)?.rest ?? []) {
    const node = obj.getObjectByName(r.node);
    const target = node?.[r.prop === 'translation' ? 'position' : r.prop === 'rotation' ? 'quaternion' : r.prop];
    target?.fromArray?.(r.value);
  }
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
  const drones = (spec.drones ?? []).map((n) => findNode(obj, n)).filter(Boolean);
  return { name, spec, obj, mixer, move, fire, turret: findNode(obj, spec.turretBone), drones, nextDrone: 0, sorties: [], bombs: [] };
}

/**
 * Har kadr: minora nishonga, gusenitsa faqat yurganda, keyin animatsiya vaqti va dron uchishlari.
 * target — {x, z} dunyo koordinatasi (otgan bo'lsa nishon). Qaytaradi: shu kadrda yerga tushgan bombalar [{x, z}].
 */
export function updateGlbView(g, { turretYaw, moving, fired, deltaMs, target = null }) {
  const dt = Math.max(0, deltaMs);
  if (g.move) g.move.paused = !moving;
  if (fired && g.fire) g.fire.reset().play();
  if (fired && target) startSortie(g, target);
  g.mixer.update(dt / 1000);
  // Minora suyagi klipdan keyin qo'yiladi (Turret Rotation klipi o'ynatilmaydi)
  if (g.turret) g.turret.quaternion.setFromAxisAngle(Z_AXIS, turretYaw);
  return updateSorties(g, dt);
}

const Z_AXIS = new THREE.Vector3(0, 0, 1);
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const smooth = (t) => t * t * (3 - 2 * t);

/** Bo'sh dron nishonga uchadi (hammasi band bo'lsa — bu safar uchmaydi). */
function startSortie(g, target) {
  for (let i = 0; i < g.drones.length; i++) {
    const k = (g.nextDrone + i) % g.drones.length;
    const drone = g.drones[k];
    if (g.sorties.some((s) => s.drone === drone)) continue;
    g.nextDrone = (k + 1) % g.drones.length;
    g.sorties.push({ drone, t: 0, target: { x: target.x, z: target.z }, dropped: false });
    return;
  }
}

/** Dron yo'li: 0–45 % nishonga, 45 % da bomba, keyin muallaq turadi va qaytadi. Mixer bergan pozaning ustidan yoziladi. */
function updateSorties(g, dt) {
  const impacts = [];
  if (!g.sorties.length && !g.bombs.length) return impacts;
  const { sortieMs, sortieAlt, bombFallMs } = g.spec;
  g.obj.updateWorldMatrix(true, true);
  // Avval tushayotgan bombalar (shu kadrda tashlangani keyingi kadrdan tushadi)
  g.bombs = g.bombs.filter((b) => {
    b.t += dt / bombFallMs;
    if (b.t >= 1) {
      b.bomb.removeFromParent();
      impacts.push(b.to);
      return false;
    }
    const y = b.from.y * (1 - b.t * b.t); // erkin tushish
    b.bomb.position.copy(g.obj.worldToLocal(tmpA.set(b.to.x, y, b.to.z)));
    b.bomb.scale.setScalar(1 / g.spec.scale); // obj masshtabini bekor qiladi
    return true;
  });
  g.sorties = g.sorties.filter((s) => {
    s.t += dt / sortieMs;
    if (s.t >= 1) return false; // mixer keyingi kadrda dronni yana muallaq pozaga qo'yadi
    const parent = s.drone.parent;
    const home = parent.localToWorld(tmpA.copy(s.drone.position)); // mixer bergan muallaq joy (dunyoda)
    const over = tmpB.set(s.target.x, sortieAlt, s.target.z);
    const k = s.t < 0.45 ? smooth(s.t / 0.45) : s.t < 0.6 ? 1 : 1 - smooth((s.t - 0.6) / 0.4);
    const world = home.lerp(over, k);
    if (!s.dropped && s.t >= 0.45) {
      s.dropped = true;
      const bomb = new THREE.Mesh(bombGeo, bombMat);
      bomb.castShadow = true;
      g.obj.add(bomb);
      g.bombs.push({ bomb, t: 0, from: world.clone(), to: { x: s.target.x, z: s.target.z } });
    }
    s.drone.position.copy(parent.worldToLocal(world));
    return true;
  });
  return impacts;
}

/** Nusxani to'xtatadi (geometriya/material umumiy — o'chirilmaydi). */
export function dropGlbView(g) {
  for (const b of g.bombs) b.bomb.removeFromParent();
  g.mixer.stopAllAction();
  g.mixer.uncacheRoot(g.obj);
  g.obj.removeFromParent();
}
