// Inspect3D.js — tanlangan bino yoki texnikani katta qilib ko'rish oynasi (egasi: o'qituvchi, yadro ko'rinishi; 2026-12-20).
// V — tanlangan narsa alohida oynada: sichqoncha bilan aylantirish, g'ildirak — yaqinlashtirish, Esc / V / × — yopish.
// Faqat ko'rinish: world'ni o'qiydi, buyruq bermaydi, o'yin to'xtamaydi. Model o'yindagi bilan bir xil (to'liq detal).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { COUNTRIES } from '../../countries/index.js';
import { BUILDING_STATS } from '../../sim/core/constants.js';
import { glbNameFor, readyGlb, createGlbView, updateGlbView, dropGlbView } from './GlbUnits3D.js';

const STYLE = Object.freeze({
  BACKDROP: 'rgba(8, 11, 14, 0.82)',
  PANEL: '#151b20',
  BORDER: '#d4bd79',
  TEXT: '#e8e4d2',
  MUTED: '#9aa4a8',
  SIZE: 0.86, // oyna ekranning shuncha qismi
  FOV: 32,
  FIT: 1.08, // model atrofida bo'sh joy
  AUTO_ROTATE: 1.4, // avto-aylanish tezligi (OrbitControls birligi)
  GROUND: 0x2a3036,
});

/**
 * Davlat tilidagi nom (holat panelidagi bilan bir xil tartib).
 * names — { units, buildings }: BuildMenu dagi COMMON_UNIT_NAMES va BUILDING_NAMES (GameScene beradi; Phaser bu yerga import qilinmaydi).
 */
export function inspectName(world, e, names = {}) {
  const cfg = world.countries[e.owner]?.config ?? COUNTRIES[e.owner]?.config;
  return cfg?.unitNames?.[e.type] ?? (e.type === 'special' ? cfg?.special?.name : null) ?? names.units?.[e.type]
    ?? names.buildings?.[e.type] ?? e.type;
}

/** O'yindagi model geometriyasidan oddiy material bilan nusxa (o'yin tumani shaderisiz). */
function proceduralObject(m, material) {
  const root = new THREE.Group();
  const parts = [[m.body ?? m.hull, [0, 0, 0]], [m.turret, m.pivot ?? [0, 0, 0]], [m.spin, m.spinPos ?? [0, 0, 0]]];
  for (const { geo, pivot } of m.legs ?? []) parts.push([geo, pivot]);
  for (const [geo, at] of parts) {
    if (!geo) continue;
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(...at);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  return root;
}

export class Inspect3D {
  /** @param {Phaser.Scene} scene — GameScene (world, units3d, buildings3d, selection) */
  constructor(scene, names = {}) {
    this.scene = scene;
    this.names = names;
    this.state = null; // ochiq oyna holati
    this.onKey = (ev) => {
      if (!this.state) return;
      if (ev.key === 'Escape' || ev.key === 'v' || ev.key === 'V') {
        ev.preventDefault();
        ev.stopImmediatePropagation(); // Esc bino joylashni bekor qilmasin, V qayta ochmasin
        this.close();
      }
    };
    this.onResize = () => this.resize();
  }

  get isOpen() {
    return Boolean(this.state);
  }

  /** V bosildi: ochiq bo'lsa yopadi, aks holda tanlangan birinchi narsani ochadi. */
  toggle() {
    if (this.state) return this.close();
    const world = this.scene.sim.world;
    const id = this.scene.selection?.selectedIds?.[0];
    const e = id != null ? world.entities.get(id) : null;
    if (e && (e.kind === 'unit' || e.kind === 'building')) this.open(e);
  }

  /** Model: GLB tayyor bo'lsa animatsiyali nusxa, aks holda o'yindagi protsedur model (to'liq detal). */
  buildModel(e) {
    if (e.kind === 'unit') {
      const name = glbNameFor(COUNTRIES[e.owner]?.zona, e.type);
      const gltf = name ? readyGlb(name) : null;
      if (gltf) {
        const glb = createGlbView(name, gltf);
        glb.obj.traverse((o) => {
          if (!o.isMesh) return;
          o.material = o.material.clone();
          o.material.onBeforeCompile = () => {}; // o'yin tumani shu oynada kerak emas
        });
        return { obj: glb.obj, glb };
      }
    }
    const mod = e.kind === 'unit' ? this.scene.units3d : this.scene.buildings3d;
    if (!mod) return null;
    const lod = mod.lod;
    mod.lod = 'hi';
    let m = null;
    try {
      m = e.kind === 'unit' ? mod.modelFor({ type: e.type, owner: e.owner, carry: e.carry ?? 0 }) : mod.modelFor(e.owner, e.type);
    } finally {
      mod.lod = lod;
    }
    if (!m) return null;
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.64, metalness: 0.2, flatShading: true });
    const obj = proceduralObject(m, material);
    if (e.kind === 'building') {
      const s = BUILDING_STATS[e.type];
      obj.userData.footprint = s ? Math.max(s.w, s.h) : 2;
    }
    return { obj, material };
  }

  open(e) {
    if (typeof document === 'undefined') return;
    const built = this.buildModel(e);
    if (!built) return;
    const world = this.scene.sim.world;

    const wrap = document.createElement('div');
    wrap.style.cssText = `position:fixed;inset:0;z-index:50;background:${STYLE.BACKDROP};display:flex;align-items:center;justify-content:center;`;
    const panel = document.createElement('div');
    panel.style.cssText = `position:relative;background:${STYLE.PANEL};border:2px solid ${STYLE.BORDER};border-radius:6px;overflow:hidden;font-family:sans-serif;`;
    const title = document.createElement('div');
    title.style.cssText = `position:absolute;left:14px;top:10px;color:${STYLE.TEXT};font-size:18px;font-weight:bold;pointer-events:none;`;
    const ownerName = (world.countries[e.owner]?.config ?? COUNTRIES[e.owner]?.config)?.name ?? e.owner;
    title.textContent = `${inspectName(world, e, this.names)} · ${ownerName}`;
    const hint = document.createElement('div');
    hint.style.cssText = `position:absolute;left:14px;bottom:10px;color:${STYLE.MUTED};font-size:13px;pointer-events:none;`;
    hint.textContent = "Sichqoncha bilan aylantiring · g'ildirak — yaqinlashtirish · o'ng tugma — surish · Esc yoki V — yopish";
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '×';
    closeBtn.title = 'Yopish (Esc)';
    closeBtn.style.cssText = `position:absolute;right:10px;top:6px;background:none;border:none;color:${STYLE.TEXT};font-size:28px;cursor:pointer;line-height:1;`;
    closeBtn.onclick = () => this.close();
    wrap.addEventListener('pointerdown', (ev) => ev.target === wrap && this.close()); // fonni bosish — yopish

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      return; // WebGL yo'q — oyna ochilmaydi
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(STYLE.PANEL);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.add(new THREE.HemisphereLight(0xdfe8f0, 0x4a4e3e, 1.2));
    const sun = new THREE.DirectionalLight(0xfff2da, 2.4);
    scene.add(sun);
    scene.add(sun.target);

    // Model markazga, yerga qo'yiladi
    const obj = built.obj;
    scene.add(obj);
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj, true);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    obj.position.x -= center.x;
    obj.position.z -= center.z;
    obj.position.y -= box.min.y;
    const radius = Math.max(size.length() / 2, 0.25); // model atrofidagi shar radiusi
    const groundGeo = new THREE.CircleGeometry(radius * 1.25, 48);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({ color: STYLE.GROUND, roughness: 0.95 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    scene.add(ground);
    // Soya kamerasi model o'lchamiga
    sun.position.set(-radius * 1.6, radius * 2.4, radius * 1.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: 0.01, far: radius * 8 });
    sun.shadow.bias = -0.0005;

    const camera = new THREE.PerspectiveCamera(STYLE.FOV, 1, radius * 0.01, radius * 40);
    const dist = (radius * STYLE.FIT) / Math.tan(THREE.MathUtils.degToRad(STYLE.FOV / 2));
    const target = new THREE.Vector3(0, size.y * 0.45, 0);
    camera.position.set(dist * 0.62, size.y * 0.45 + dist * 0.42, dist * 0.66);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(target);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = STYLE.AUTO_ROTATE;
    controls.minDistance = radius * 0.8;
    controls.maxDistance = dist * 3;
    controls.maxPolarAngle = Math.PI * 0.49; // yer ostiga tushmaydi
    controls.addEventListener('start', () => { controls.autoRotate = false; });
    controls.update();

    panel.append(renderer.domElement, title, hint, closeBtn);
    wrap.append(panel);
    document.body.append(wrap);

    const clock = new THREE.Clock();
    const loop = () => {
      if (!this.state) return;
      const dt = clock.getDelta() * 1000;
      if (built.glb) updateGlbView(built.glb, { turretYaw: 0, moving: false, fired: false, deltaMs: dt });
      controls.update();
      renderer.render(scene, camera);
      this.state.raf = requestAnimationFrame(loop);
    };
    this.state = { wrap, panel, renderer, scene, camera, controls, built, env, pmrem, groundGeo, groundMat, raf: 0 };
    this.resize();
    window.addEventListener('keydown', this.onKey, true);
    window.addEventListener('resize', this.onResize);
    this.state.raf = requestAnimationFrame(loop);
  }

  resize() {
    const s = this.state;
    if (!s) return;
    const w = Math.round(window.innerWidth * STYLE.SIZE);
    const h = Math.round(window.innerHeight * STYLE.SIZE);
    s.renderer.setSize(w, h);
    s.camera.aspect = w / h;
    s.camera.updateProjectionMatrix();
  }

  close() {
    const s = this.state;
    if (!s) return;
    this.state = null;
    cancelAnimationFrame(s.raf);
    window.removeEventListener('keydown', this.onKey, true);
    window.removeEventListener('resize', this.onResize);
    s.controls.dispose();
    if (s.built.glb) dropGlbView(s.built.glb);
    s.built.obj.traverse((o) => o.isMesh && s.built.glb && o.material.dispose());
    s.built.material?.dispose(); // geometriya o'yin keshida — o'chirilmaydi
    s.groundGeo.dispose();
    s.groundMat.dispose();
    s.env.dispose();
    s.pmrem.dispose();
    s.renderer.dispose();
    s.renderer.forceContextLoss();
    s.wrap.remove();
  }

  destroy() {
    this.close();
  }
}
