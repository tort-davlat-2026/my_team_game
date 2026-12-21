// Scene3D.js — 3D dunyo: Three.js renderer, yorug'lik, quyosh soyasi, havo, tuman teksturasi (egasi: o'qituvchi).
// Phaser kanvasi (interfeys) shaffof va USTIDA turadi, 3D kanvas — ostida. Kiritish Phaser orqali keladi.
// Simulyatsiyaga tegmaydi: faqat world'ni o'qiydi (CONTRACTS §10).
import * as THREE from 'three';
import { MAP_TILES, FOG, SKY } from '../../sim/core/constants.js';
import { STYLE3D } from './style3d.js';
import { FOW, disposeMaterials } from './materials.js';
import { renderPixelRatio } from '../screen.js';

export class Scene3D {
  /** @param {Phaser.Scene} scene  @param {object} ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.world = ctx.world;

    // Kanvas: Phaser kanvasidan oldin, uning ostida
    const phaserCanvas = scene.game.canvas;
    const parent = phaserCanvas.parentElement;
    parent.style.position = 'relative';
    phaserCanvas.style.position = 'relative';
    phaserCanvas.style.zIndex = '1';
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(renderPixelRatio()); // telefonda 1.5, kompyuterda 2 gacha (screen.js)
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Neutral — ranglarni xiralashtirmaydi (ACES sariq-kulrangga tortardi); bino ranglari tiniq chiqadi
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    const el = this.renderer.domElement;
    el.style.position = 'absolute';
    el.style.left = '0';
    el.style.top = '0';
    el.style.zIndex = '0';
    el.style.pointerEvents = 'none';
    parent.insertBefore(el, phaserCanvas);
    this.canvas = el;

    this.scene3 = new THREE.Scene();
    this.scene3.background = new THREE.Color(STYLE3D.HAZE_COLOR);
    this.scene3.fog = new THREE.Fog(STYLE3D.HAZE_COLOR, STYLE3D.HAZE_NEAR, STYLE3D.HAZE_FAR);
    this.camera = new THREE.PerspectiveCamera(STYLE3D.FOV, 1, STYLE3D.NEAR, STYLE3D.FAR);

    // Yorug'lik: osmon + yer aksi (yumshoq), quyosh (soya beradi)
    this.hemi = new THREE.HemisphereLight(STYLE3D.SKY_COLOR, STYLE3D.GROUND_COLOR, STYLE3D.HEMI_INTENSITY);
    this.scene3.add(this.hemi);
    this.sun = new THREE.DirectionalLight(STYLE3D.SUN_COLOR, STYLE3D.SUN_INTENSITY);
    if (ctx.countryId === 'germany') {
      this.hemi.color.set(0xd4deeb);
      this.hemi.groundColor.set(0x777962);
      this.hemi.intensity = 1.96;
      const fill = new THREE.DirectionalLight(0xd6e0ea, 1.06);
      fill.position.set(0.75, 0.36, 1);
      this.scene3.add(fill);
      this.sun.color.set(0xfff0d5);
      this.scene3.fog.color.set(0xb8bfb4);
      this.scene3.background.copy(this.scene3.fog.color);
    }
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(STYLE3D.SHADOW_MAP, STYLE3D.SHADOW_MAP);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    this.scene3.add(this.sun);
    this.scene3.add(this.sun.target);
    this.sunDir = new THREE.Vector3(...STYLE3D.SUN_DIR).normalize();

    // Tuman (fog of war) teksturasi: har plitka = 1 tekstel, chiziqli filtr — chegarasi yumshoq
    this.viewerId = ctx.countryId;
    this.fogMap = this.viewerId ? this.world.vision?.[this.viewerId] ?? null : null;
    const n = MAP_TILES;
    this.fogData = new Uint8Array(n * n * 4);
    this.fogTex = new THREE.DataTexture(this.fogData, n, n, THREE.RGBAFormat);
    this.fogTex.magFilter = THREE.LinearFilter;
    this.fogTex.minFilter = THREE.LinearFilter;
    this.fogTex.flipY = false;
    FOW.tex.value = this.fogTex;
    FOW.size.value.set(n, n);
    FOW.color.value.set(SKY.FOG_COLOR);
    FOW.on.value = this.fogMap ? 1 : 0;
    this.fogAlpha = {
      [FOG.HIDDEN]: Math.round(SKY.FOG_HIDDEN_ALPHA * 255),
      [FOG.EXPLORED]: Math.round(SKY.FOG_EXPLORED_ALPHA * 255),
      [FOG.VISIBLE]: 0,
    };
    this.lastFogTick = -1;
    this.updateFog();

    this.onResize = () => this.resize();
    // Phaser o'z o'lchamini window 'resize' dan keyin yangilaydi, shuning uchun hamma davlat Phaser'ning
    // o'z 'resize' hodisasini tinglaydi (Fozil taklifi, #95): oyna kattalashsa 3D maydon ham o'sadi.
    scene.scale.on('resize', this.onResize);
    this.resize();
  }

  add(obj) {
    this.scene3.add(obj);
    return obj;
  }

  remove(obj) {
    this.scene3.remove(obj);
  }

  resize() {
    const w = this.scene.scale.width;
    const h = this.scene.scale.height;
    // Kichik ekranda Phaser mantiqiy o'lchami CSS'dan katta (zoom < 1, screen.js): 3D kanvas CSS o'lchamda chiziladi,
    // nisbat bir xil — nur (raycast) koordinatani 0..1 ga keltirib hisoblaydi
    const z = this.scene.scale.zoom || 1;
    this.renderer.setSize(Math.round(w * z), Math.round(h * z), true);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  /** Tuman massivini teksturaga (faqat yangi tikda). */
  updateFog() {
    if (!this.fogMap) return;
    if (this.world.tick === this.lastFogTick) return;
    this.lastFogTick = this.world.tick;
    const d = this.fogData;
    const map = this.fogMap;
    for (let i = 0; i < map.length; i++) d[i * 4 + 3] = this.fogAlpha[map[i]];
    this.fogTex.needsUpdate = true;
  }

  /**
   * Quyosh soyasi kamera ko'rayotgan joyni qoplaydi: soya kamerasi nishon atrofida, kattaligi ko'rinish maydoniga qarab.
   * @param {THREE.Vector3} target — kamera nishoni (yerda)
   * @param {number} radius — ko'rinish radiusi (plitka)
   */
  fitSun(target, radius) {
    const r = radius + STYLE3D.SHADOW_MARGIN;
    const cam = this.sun.shadow.camera;
    cam.left = -r;
    cam.right = r;
    cam.top = r;
    cam.bottom = -r;
    cam.near = 1;
    cam.far = r * 4 + 60;
    cam.updateProjectionMatrix();
    // Soya "titramasin": markaz tekstel qadamiga yaxlitlanadi
    const step = (2 * r) / STYLE3D.SHADOW_MAP;
    const tx = Math.round(target.x / step) * step;
    const tz = Math.round(target.z / step) * step;
    this.sun.target.position.set(tx, 0, tz);
    this.sun.position.set(tx + this.sunDir.x * (r * 2 + 30), this.sunDir.y * (r * 2 + 30), tz + this.sunDir.z * (r * 2 + 30));
  }

  render() {
    this.updateFog();
    this.renderer.render(this.scene3, this.camera);
  }

  destroy() {
    this.scene.scale.off('resize', this.onResize);
    this.scene3.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    disposeMaterials();
    this.fogTex.dispose();
    this.renderer.dispose();
    this.canvas.remove();
  }
}
