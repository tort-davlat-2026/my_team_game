// portraits.js — buyruq panelidagi rasmli kartalar uchun portretlar (Sardor #74, Salohiddin #79; o'qituvchi, 2026-12-19).
// Yangi rasm fayli YO'Q: portret davlatning o'z 3D modelidan (dizayn kutubxonasi + zona.skin) bir marta kichik
// kanvasga chiziladi va keshlanadi. Haqiqiy texnika fotosi va nomi ishlatilmaydi. Germaniyada eski rasm varag'i qoladi.
import * as THREE from 'three';
import { BUILDING_STATS } from '../../sim/core/constants.js';

export const PORTRAIT_W = 320;
export const PORTRAIT_H = 208;

let shared = null; // bitta yashirin WebGL chizg'ich (hamma portret uchun)

function renderer() {
  if (shared) return shared;
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1);
    r.setSize(PORTRAIT_W, PORTRAIT_H, false);
    r.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xdfe8f0, 0x4a4e3e, 2.1));
    const sun = new THREE.DirectionalLight(0xfff2da, 2.2);
    sun.position.set(3, 5, 4);
    scene.add(sun);
    const camera = new THREE.PerspectiveCamera(30, PORTRAIT_W / PORTRAIT_H, 0.05, 100);
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.12, flatShading: true });
    shared = { r, scene, camera, material };
  } catch {
    shared = false; // WebGL yo'q — portretsiz ishlaydi
  }
  return shared || null;
}

export class PortraitSheet {
  /** @param {Phaser.Scene} scene — GameScene (units3d, buildings3d)  @param {string} owner — davlat */
  constructor(scene, owner) {
    this.scene = scene;
    this.owner = owner;
    this.cache = new Map();
  }

  /** Model qismlari (Units3D / Buildings3D keshidan — o'yindagi bilan bir xil). */
  model(type) {
    if (BUILDING_STATS[type]) return this.scene.buildings3d?.modelFor(this.owner, type) ?? null;
    return this.scene.units3d?.modelFor({ type, owner: this.owner, carry: 0 }) ?? null;
  }

  /** Portret kanvasi (birinchi so'rovda chiziladi) yoki null. */
  get(type) {
    if (!type) return null;
    if (this.cache.has(type)) return this.cache.get(type);
    let out = null;
    const g = renderer();
    let m = null;
    try { m = g ? this.model(type) : null; } catch { m = null; }
    if (g && m) {
      const root = new THREE.Group();
      const parts = [[m.body ?? m.hull, [0, 0, 0]], [m.turret, m.pivot ?? [0, 0, 0]], [m.spin, m.spinPos ?? [0, 0, 0]]];
      for (const [geo, at] of parts) {
        if (!geo) continue;
        const mesh = new THREE.Mesh(geo, g.material);
        mesh.position.set(...at);
        root.add(mesh);
      }
      for (const leg of m.legs ?? []) {
        const mesh = new THREE.Mesh(leg.geo, g.material);
        mesh.position.set(...leg.pivot);
        root.add(mesh);
      }
      root.rotation.y = -0.6; // uch chorak ko'rinish
      g.scene.add(root);
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const radius = Math.max(0.3, size.length() / 2);
      const dist = radius / Math.sin(THREE.MathUtils.degToRad(g.camera.fov / 2)) * 0.82;
      g.camera.position.set(center.x + dist * 0.62, center.y + dist * 0.5, center.z + dist * 0.6);
      g.camera.lookAt(center);
      g.r.setClearColor(0x000000, 0);
      g.r.render(g.scene, g.camera);
      g.scene.remove(root);
      out = document.createElement('canvas');
      out.width = PORTRAIT_W;
      out.height = PORTRAIT_H;
      out.getContext('2d').drawImage(g.r.domElement, 0, 0);
    }
    this.cache.set(type, out);
    return out;
  }
}
