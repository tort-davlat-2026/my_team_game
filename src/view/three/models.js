// models.js — 3D modellar: texnika, piyoda, binolar, daraxt, tosh (egasi: o'qituvchi, yadro ko'rinishi).
// Hammasi koddan (low-poly, o'zimizning shakllar): tashqi model fayli yo'q — litsenziya toza (skill: oyin-dizayni).
// Har model bitta geometriyaga birlashtiriladi, ranglari vertex'da: bitta material, kam chizish chaqiruvi.
//
// Lokal o'qlar: +x — oldinga (birlik yo'nalishi), y — yuqoriga, z — o'ngga. Birlik: plitka. (0,0,0) — yerdagi markaz.
// Binolarda: +x — xarita x, +z — xarita y; (0,0,0) — maydon markazi.
// Ko'rinish nomlari kutubxonadagi bilan bir xil (UNIT_LOOKS / BUILDING_LOOKS): zona.skin 3D da ham ishlaydi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL } from './style3d.js';

const TAU = Math.PI * 2;

/** Barqaror "tasodif" 0..1 (geometriya har safar bir xil chiqsin). */
function rnd(a, b = 0) {
  let h = (a * 374761393) ^ (b * 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Bo'laklardan bitta geometriya yig'uvchi. */
export class Builder {
  constructor(seed = 1) {
    this.parts = [];
    this.seed = seed;
  }

  /**
   * Geometriyani qo'shadi.
   * @param {THREE.BufferGeometry} geo
   * @param {number} color 0xRRGGBB
   * @param {{x?:number,y?:number,z?:number,rx?:number,ry?:number,rz?:number,sx?:number,sy?:number,sz?:number,shade?:number}} t
   */
  add(geo, color, t = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(t.x ?? 0, t.y ?? 0, t.z ?? 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(t.rx ?? 0, t.ry ?? 0, t.rz ?? 0, 'YXZ')),
      new THREE.Vector3(t.sx ?? 1, t.sy ?? 1, t.sz ?? 1),
    );
    g.applyMatrix4(m);
    // Har yuzga biroz boshqa ton — kir, eskirgan bo'yoq (skill: "eskirgan bo'yoq")
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    const c = new THREE.Color(color);
    const shade = t.shade ?? 0.1;
    const pi = this.parts.length;
    for (let f = 0; f < n / 3; f++) {
      const k = 1 + (rnd(this.seed * 131 + pi, f) - 0.5) * shade;
      for (let v = 0; v < 3; v++) {
        const i = (f * 3 + v) * 3;
        col[i] = c.r * k;
        col[i + 1] = c.g * k;
        col[i + 2] = c.b * k;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts.push(g);
    return this;
  }

  /** Quti: (x, z) markaz, y — PASTKI tomoni. */
  box(w, h, d, color, x = 0, y = 0, z = 0, r = {}) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, { x, y: y + h / 2, z, ...r });
  }

  /** Silindr (tik): y — pastki tomoni. */
  cyl(rTop, rBot, h, color, x = 0, y = 0, z = 0, seg = 10, r = {}) {
    return this.add(new THREE.CylinderGeometry(rTop, rBot, h, seg), color, { x, y: y + h / 2, z, ...r });
  }

  /** Stvol: +x bo'ylab, (x0 dan x0+len gacha), markaz balandligi y. */
  barrel(r, len, color, x0, y, z, seg = 8, rz = 0) {
    const g = new THREE.CylinderGeometry(r, r, len, seg);
    g.rotateZ(-Math.PI / 2);
    g.translate(len / 2, 0, 0);
    return this.add(g, color, { x: x0, y, z, rz, shade: 0.04 });
  }

  /** G'ildirak: z o'qi bo'ylab. */
  wheel(r, wdt, x, y, z) {
    const g = new THREE.CylinderGeometry(r, r, wdt, 10);
    g.rotateX(Math.PI / 2);
    return this.add(g, PAL.TIRE, { x, y, z, shade: 0.04 });
  }

  build() {
    if (this.parts.length === 0) return new THREE.BufferGeometry();
    const g = mergeGeometries(this.parts, false);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    for (const p of this.parts) p.dispose();
    this.parts = [];
    return g;
  }
}

// ---------------------------------------------------------------------------
// Texnika
// ---------------------------------------------------------------------------

/** Gusenitsali korpus. s — o'lcham ko'paytuvchisi. */
function trackedHull(b, s, camo, team, { skirts = true } = {}) {
  const L = 0.86 * s;
  const W = 0.56 * s;
  const trackW = 0.15 * s;
  const tz = W / 2 - trackW / 2;
  for (const side of [-1, 1]) {
    b.box(L, 0.18 * s, trackW, PAL.TRACK, 0, 0, side * tz, { shade: 0.05 });
    // Yo'naltiruvchi g'ildiraklar (yon tomondan ko'rinadi)
    for (let i = 0; i < 5; i++) {
      b.wheel(0.065 * s, 0.03 * s, (-0.32 + i * 0.16) * s, 0.075 * s, side * (W / 2 + 0.005 * s));
    }
    if (skirts) b.box(L * 0.98, 0.07 * s, 0.02 * s, camo, 0, 0.13 * s, side * (W / 2 + 0.012 * s));
  }
  // Korpus
  b.box(L * 0.92, 0.14 * s, W - 0.04 * s, camo, -0.02 * s, 0.12 * s, 0);
  // Old qiya zirh
  b.box(0.2 * s, 0.05 * s, W - 0.06 * s, camo, L * 0.4, 0.17 * s, 0, { rz: -0.45 });
  // Dvigatel to'ri (orqada), davlat belgisi — orqa qopqoqda (skill: rang — faqat belgi)
  b.box(0.18 * s, 0.015 * s, W * 0.5, PAL.METAL_DARK, -L * 0.34, 0.26 * s, 0);
  b.box(0.05 * s, 0.016 * s, W * 0.86, team, -L * 0.45, 0.26 * s, 0, { shade: 0 });
  // Asboblar qutisi va zaxira gusenitsa
  b.box(0.12 * s, 0.05 * s, 0.07 * s, PAL.METAL, -0.2 * s, 0.26 * s, W * 0.34);
  return { top: 0.26 * s, len: L };
}

/** G'ildirakli (yuk mashinasi) shassi. */
function truckChassis(b, s, camo, { cabColor = camo } = {}) {
  const L = 0.95 * s;
  const W = 0.46 * s;
  b.box(L, 0.07 * s, W * 0.8, PAL.METAL_DARK, 0, 0.1 * s, 0);
  for (const x of [0.32, -0.08, -0.3]) for (const side of [-1, 1]) b.wheel(0.09 * s, 0.08 * s, x * s, 0.09 * s, side * W * 0.47);
  // Kabina
  b.box(0.24 * s, 0.24 * s, W, cabColor, 0.33 * s, 0.15 * s, 0);
  b.box(0.04 * s, 0.1 * s, W * 0.86, PAL.GLASS, 0.45 * s, 0.25 * s, 0, { rz: 0.25, shade: 0.02 });
  b.box(0.06 * s, 0.05 * s, W * 0.9, PAL.METAL_DARK, 0.48 * s, 0.12 * s, 0); // bamper
  return { deckY: 0.17 * s, deckX0: -0.46 * s, deckX1: 0.2 * s, W };
}

/** Minora (tank) — pivot (0,0,0), +x — stvol yo'nalishi. */
function tankTurret(b, s, camo, team, { barrels = 1, barrelR = 0.03, barrelLen = 0.5, big = false } = {}) {
  const tw = (big ? 0.5 : 0.4) * s;
  const td = (big ? 0.42 : 0.34) * s;
  const th = (big ? 0.15 : 0.12) * s;
  b.box(tw, th, td, camo, 0, 0, 0);
  b.box(0.14 * s, th * 0.8, td * 0.86, camo, tw * 0.55, 0, 0, { rz: -0.35 }); // old qiya qism
  b.box(tw * 0.7, 0.012 * s, 0.02 * s, team, -0.02 * s, th * 0.55, td / 2 + 0.006 * s, { shade: 0 }); // davlat chizig'i
  b.box(tw * 0.7, 0.012 * s, 0.02 * s, team, -0.02 * s, th * 0.55, -td / 2 - 0.006 * s, { shade: 0 });
  b.cyl(0.055 * s, 0.06 * s, 0.05 * s, camo, -0.06 * s, th, -0.07 * s, 8); // komandir lyuki
  b.box(0.1 * s, 0.06 * s, 0.08 * s, PAL.METAL, -tw * 0.62, 0.02 * s, 0); // orqa savat
  const y = th * 0.5;
  const gap = barrels > 1 ? 0.055 * s : 0;
  const muzzleX = tw * 0.5 + barrelLen * s;
  for (let i = 0; i < barrels; i++) {
    const z = barrels > 1 ? (i === 0 ? -gap : gap) : 0;
    b.barrel(barrelR * s, barrelLen * s, PAL.BARREL, tw * 0.45, y, z);
    b.barrel(barrelR * 1.5 * s, 0.06 * s, PAL.METAL_DARK, muzzleX - 0.05 * s, y, z); // dulo tormozi
  }
  return { muzzle: [muzzleX + 0.02 * s, y, 0] };
}

/** Raketa bloki (minora o'rnida). */
function rocketPod(b, s, camo, team, { big = false } = {}) {
  const k = big ? 1.25 : 1;
  b.cyl(0.13 * s * k, 0.14 * s * k, 0.05 * s, PAL.METAL_DARK, 0, 0, 0, 10);
  const L = 0.5 * s * k;
  const W = 0.32 * s * k;
  const H = 0.18 * s * k;
  const tilt = 0.32;
  b.box(L, H, W, camo, 0.02 * s, 0.06 * s, 0, { rz: tilt });
  b.box(L * 0.8, 0.012 * s, 0.02 * s, team, 0.02 * s, 0.06 * s + H * 0.6, W / 2 + 0.006 * s, { rz: tilt, shade: 0 });
  // Old yuzdagi naychalar
  const fx = 0.02 * s + Math.cos(tilt) * L / 2;
  const fy = 0.06 * s + H / 2 + Math.sin(tilt) * L / 2;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      b.barrel(0.032 * s * k, 0.03 * s, PAL.METAL_DARK, fx - 0.012 * s, fy + (r - 0.5) * H * 0.42, (c - 1) * W * 0.3, 8, tilt);
    }
  }
  return { muzzle: [fx + 0.03 * s, fy, 0] };
}

/**
 * Birlik modeli.
 * @param {string} type  @param {string} look — UNIT_LOOKS nomi  @param {{camo:number, team:number}} c  @param {boolean} loaded
 * @returns {{hull: THREE.BufferGeometry, turret: THREE.BufferGeometry|null, pivot: number[], muzzle: number[], height: number}}
 */
export function unitModel(type, look, c, loaded = false) {
  const hb = new Builder(type.length * 7 + look.length);
  const tb = new Builder(look.length * 13 + 3);
  let turret = false;
  let pivot = [0, 0, 0];
  let muzzle = [0.3, 0.2, 0];
  let height = 0.4;
  const { camo, team } = c;
  switch (type) {
    case 'infantry': {
      // Askar: oyoqlar, gavda, kaska, miltiq, yengida davlat rangi. Butun tana nishonga buriladi
      const s = 1.15;
      for (const z of [-0.04, 0.04]) hb.box(0.06 * s, 0.17 * s, 0.05 * s, PAL.METAL_DARK, 0, 0, z * s);
      hb.box(0.1 * s, 0.15 * s, 0.15 * s, camo, 0, 0.16 * s, 0);
      hb.box(0.11 * s, 0.03 * s, 0.155 * s, PAL.METAL_DARK, 0, 0.18 * s, 0); // kamar
      hb.box(0.06 * s, 0.09 * s, 0.12 * s, camo, -0.07 * s, 0.19 * s, 0); // ryukzak
      hb.add(new THREE.SphereGeometry(0.045 * s, 8, 6), PAL.SKIN, { x: 0.005 * s, y: 0.355 * s });
      hb.add(new THREE.SphereGeometry(0.058 * s, 8, 5, 0, TAU, 0, Math.PI / 2), camo, { y: 0.37 * s });
      hb.box(0.04 * s, 0.03 * s, 0.03 * s, team, 0, 0.26 * s, 0.085 * s, { shade: 0 }); // yeng belgisi
      hb.box(0.04 * s, 0.03 * s, 0.03 * s, team, 0, 0.26 * s, -0.085 * s, { shade: 0 });
      hb.box(0.3 * s, 0.025 * s, 0.025 * s, PAL.METAL_DARK, 0.1 * s, 0.24 * s, 0.05 * s); // miltiq
      muzzle = [0.25 * s, 0.25 * s, 0.05 * s];
      height = 0.45 * s;
      break;
    }
    case 'tank': {
      const light = look.startsWith('yengil');
      const s = light ? 0.86 : 1;
      const h = trackedHull(hb, s, camo, team, { skirts: !light });
      turret = true;
      pivot = [-0.03 * s, h.top, 0];
      muzzle = tankTurret(tb, s, camo, team, {
        barrels: look.endsWith('qosh') ? 2 : 1, barrelR: light ? 0.024 : 0.03, barrelLen: light ? 0.42 : 0.5,
      }).muzzle;
      height = h.top + 0.16 * s;
      break;
    }
    case 'artillery': {
      if (look === 'kichik') {
        const s = 0.9;
        const h = trackedHull(hb, s, camo, team, { skirts: false });
        turret = true;
        pivot = [-0.06 * s, h.top, 0];
        // Ochiq zambarak: qalqon + uzun stvol (yuqoriga ko'tarilgan)
        tb.box(0.26 * s, 0.1 * s, 0.32 * s, camo, -0.04 * s, 0, 0);
        tb.box(0.03 * s, 0.13 * s, 0.34 * s, camo, 0.1 * s, 0.02 * s, 0, { rz: -0.2 });
        tb.box(0.2 * s, 0.012 * s, 0.02 * s, team, -0.04 * s, 0.09 * s, 0.165 * s, { shade: 0 });
        tb.barrel(0.03 * s, 0.66 * s, PAL.BARREL, 0.02 * s, 0.07 * s, 0, 8, 0.3);
        muzzle = [0.02 * s + Math.cos(0.3) * 0.68 * s, 0.07 * s + Math.sin(0.3) * 0.68 * s, 0];
        height = 0.45 * s;
      } else {
        const s = 1;
        const ch = truckChassis(hb, s, camo);
        hb.box(0.6 * s, 0.05 * s, ch.W * 0.95, camo, -0.15 * s, ch.deckY, 0);
        hb.box(0.04 * s, 0.015 * s, ch.W * 0.9, team, -0.44 * s, ch.deckY + 0.05 * s, 0, { shade: 0 });
        turret = true;
        pivot = [-0.15 * s, ch.deckY + 0.05 * s, 0];
        muzzle = rocketPod(tb, s, camo, team).muzzle;
        height = 0.5;
      }
      break;
    }
    case 'special': {
      const s = 1.12;
      const h = trackedHull(hb, s, camo, team);
      hb.box(0.5 * s, 0.04 * s, 0.6 * s, camo, -0.1 * s, h.top - 0.02 * s, 0); // qo'shimcha zirh
      turret = true;
      pivot = [-0.05 * s, h.top + 0.02 * s, 0];
      muzzle = look === 'ogir-raketa'
        ? rocketPod(tb, s, camo, team, { big: true }).muzzle
        : tankTurret(tb, s, camo, team, { barrels: 1, barrelR: 0.045, barrelLen: 0.62, big: true }).muzzle;
      height = h.top + 0.22 * s;
      break;
    }
    case 'builder':
    case 'collector': {
      const s = 0.95;
      const ch = truckChassis(hb, s, camo);
      const x0 = ch.deckX0;
      const len = ch.deckX1 - x0;
      const mid = (x0 + ch.deckX1) / 2;
      if (look === 'sisterna') {
        const g = new THREE.CylinderGeometry(0.17 * s, 0.17 * s, len * 0.95, 12);
        g.rotateZ(Math.PI / 2);
        hb.add(g, camo, { x: mid, y: ch.deckY + 0.17 * s });
        hb.box(len * 0.6, 0.015 * s, 0.03 * s, team, mid, ch.deckY + 0.335 * s, 0, { shade: 0 });
      } else {
        hb.box(len, 0.05 * s, ch.W, camo, mid, ch.deckY, 0);
        for (const side of [-1, 1]) hb.box(len, 0.12 * s, 0.03 * s, camo, mid, ch.deckY + 0.05 * s, side * (ch.W / 2 - 0.015 * s));
        hb.box(0.03 * s, 0.12 * s, ch.W, camo, x0 + 0.015 * s, ch.deckY + 0.05 * s, 0);
        hb.box(len * 0.6, 0.015 * s, 0.035 * s, team, mid, ch.deckY + 0.17 * s, ch.W / 2, { shade: 0 });
        if (type === 'collector' && loaded) {
          for (let i = 0; i < 4; i++) {
            hb.box(0.13 * s, 0.11 * s, 0.13 * s, PAL.CRATE, x0 + 0.1 * s + (i % 2) * 0.16 * s, ch.deckY + 0.05 * s,
              (Math.floor(i / 2) - 0.5) * 0.17 * s, { ry: rnd(i, 3) * 0.3 });
          }
        }
      }
      if (type === 'builder') {
        // Quruvchi: sariq kran va mayoq (ishchi texnikasi belgisi)
        hb.cyl(0.04 * s, 0.05 * s, 0.1 * s, PAL.WARN, x0 + 0.12 * s, ch.deckY + 0.05 * s, 0, 8);
        hb.box(0.5 * s, 0.04 * s, 0.04 * s, PAL.WARN, x0 + 0.3 * s, ch.deckY + 0.18 * s, 0, { rz: 0.5 });
        hb.box(0.02 * s, 0.14 * s, 0.01 * s, PAL.METAL_DARK, x0 + 0.53 * s, ch.deckY + 0.12 * s, 0);
      }
      hb.box(0.04 * s, 0.03 * s, 0.1 * s, PAL.WARN, 0.32 * s, 0.39 * s, 0, { shade: 0 }); // kabina ustidagi chiroq
      height = 0.45;
      break;
    }
    default:
      hb.box(0.6, 0.3, 0.4, camo);
  }
  return { hull: hb.build(), turret: turret ? tb.build() : null, pivot, muzzle, height };
}

// ---------------------------------------------------------------------------
// Binolar
// ---------------------------------------------------------------------------

/** Qum qoplari qatori (x0..x1 bo'ylab, z da). */
function sandbags(b, x0, x1, z, rows = 2, along = 'x') {
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 0.16));
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < n; i++) {
      const t = x0 + ((i + (r % 2) * 0.5) / n) * (x1 - x0);
      const g = new THREE.SphereGeometry(0.09, 6, 4);
      g.scale(1, 0.5, 0.7);
      if (along === 'x') b.add(g, PAL.SANDBAG, { x: t, y: 0.045 + r * 0.075, z });
      else b.add(g, PAL.SANDBAG, { x: z, y: 0.045 + r * 0.075, z: t, ry: Math.PI / 2 });
    }
  }
}

/** Qiya tom (uchburchak prizma): eni w (z), uzunligi l (x), balandligi h. */
function gable(b, l, w, h, color, x, y, z) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: l, bevelEnabled: false });
  g.translate(0, 0, -l / 2);
  g.rotateY(Math.PI / 2);
  b.add(g, color, { x, y, z });
}

/**
 * Bino modeli. Qaytaradi: body (geometriya), turret (minora quroli) va uning pivot/muzzle, spin (aylanadigan radar),
 * emitters (mo'ri: tutun chiqadigan nuqtalar), height.
 * @param {string} type  @param {string} look  @param {number} w  @param {number} h — maydon (plitka)
 * @param {{team:number}} c
 */
export function buildingModel(type, look, w, h, c) {
  const b = new Builder(type.length * 31 + w * 7 + h);
  const team = c.team;
  const out = { turret: null, pivot: [0, 0, 0], muzzle: [0.5, 0, 0], spin: null, spinPos: [0, 0, 0], emitters: [], height: 1 };
  const W = w - 0.12; // maydon chetidan biroz ichkarida
  const H = h - 0.12;
  // Beton maydoncha (har binoda)
  if (type !== 'wall') b.box(W, 0.06, H, PAL.CONCRETE_DARK, 0, 0, 0, { shade: 0.05 });
  switch (type) {
    case 'hq': {
      b.box(W * 0.76, 0.85, H * 0.7, PAL.CONCRETE, 0, 0.06, -H * 0.04);
      // Qiya zirh devorlari
      b.box(W * 0.8, 0.5, 0.35, PAL.CONCRETE_LIGHT, 0, 0.06, H * 0.33, { rx: 0.45 });
      b.box(W * 0.8, 0.5, 0.35, PAL.CONCRETE_LIGHT, 0, 0.06, -H * 0.4, { rx: -0.45 });
      b.box(0.35, 0.5, H * 0.66, PAL.CONCRETE_LIGHT, W * 0.39, 0.06, -H * 0.04, { rz: -0.45 });
      b.box(0.35, 0.5, H * 0.66, PAL.CONCRETE_LIGHT, -W * 0.39, 0.06, -H * 0.04, { rz: 0.45 });
      b.box(W * 0.78, 0.09, H * 0.72, team, 0, 0.72, -H * 0.04, { shade: 0 }); // davlat belgisi — tom cheti
      b.box(W * 0.74, 0.04, H * 0.68, PAL.CONCRETE_DARK, 0, 0.88, -H * 0.04);
      // Qo'mondonlik bloki, oynalar
      b.box(W * 0.42, 0.5, H * 0.34, PAL.CONCRETE, -W * 0.08, 0.91, -H * 0.1);
      b.box(W * 0.43, 0.1, H * 0.35, PAL.GLASS, -W * 0.08, 1.2, -H * 0.1, { shade: 0.02 });
      b.box(W * 0.2, 0.06, W * 0.2, PAL.METAL, W * 0.2, 0.91, H * 0.12); // ventilyator
      // Antennalar
      b.cyl(0.02, 0.025, 1.1, PAL.METAL_DARK, -W * 0.25, 1.41, -H * 0.2, 6);
      b.cyl(0.015, 0.02, 0.8, PAL.METAL_DARK, W * 0.05, 1.41, -H * 0.24, 6);
      // Kirish va qum qoplari
      b.box(0.7, 0.35, 0.2, PAL.METAL_DARK, 0, 0.06, H * 0.42);
      sandbags(b, -W * 0.45, -W * 0.15, H * 0.47);
      sandbags(b, W * 0.15, W * 0.45, H * 0.47);
      // Radar (aylanadi)
      const r = new Builder(77);
      r.cyl(0.04, 0.05, 0.3, PAL.METAL_DARK, 0, 0, 0, 6);
      r.box(0.06, 0.32, 0.9, PAL.METAL, 0.04, 0.22, 0, { rz: 0.35 });
      r.box(0.08, 0.04, 0.06, team, 0, 0.3, 0, { shade: 0 });
      out.spin = r.build();
      out.spinPos = [W * 0.22, 0.91, -H * 0.18];
      out.height = 1.45;
      break;
    }
    case 'barracks': {
      if (look === 'uy') {
        b.box(W * 0.84, 0.62, H * 0.62, 0xb9ad91, 0, 0.06, -H * 0.05);
        gable(b, W * 0.9, H * 0.7, 0.42, PAL.ROOF, 0, 0.68, -H * 0.05);
        b.box(W * 0.86, 0.07, H * 0.64, team, 0, 0.6, -H * 0.05, { shade: 0 });
        for (let i = -1; i <= 1; i++) b.box(0.22, 0.18, 0.02, PAL.GLASS, i * W * 0.28, 0.32, H * 0.26 + 0.01, { shade: 0.02 });
        b.box(0.32, 0.42, 0.04, PAL.CRATE_DARK, W * 0.1, 0.06, H * 0.27);
        sandbags(b, -W * 0.45, W * 0.45, H * 0.44, 1);
        out.height = 1.1;
      } else {
        // Yarim ko'milgan bunker
        b.box(W * 0.8, 0.5, H * 0.66, PAL.CONCRETE, 0, 0.06, -H * 0.04);
        b.box(W * 0.84, 0.36, 0.3, PAL.CONCRETE_LIGHT, 0, 0.06, H * 0.3, { rx: 0.5 });
        b.box(W * 0.84, 0.36, 0.3, PAL.CONCRETE_LIGHT, 0, 0.06, -H * 0.38, { rx: -0.5 });
        b.box(W * 0.82, 0.08, H * 0.68, team, 0, 0.5, -H * 0.04, { shade: 0 });
        b.box(W * 0.6, 0.06, H * 0.5, PAL.CONCRETE_DARK, 0, 0.56, -H * 0.04);
        for (const x of [-0.5, 0, 0.5]) b.cyl(0.06, 0.07, 0.16, PAL.METAL, x * W * 0.5, 0.62, -H * 0.1, 8);
        b.box(0.55, 0.32, 0.12, PAL.METAL_DARK, 0, 0.06, H * 0.36);
        sandbags(b, -W * 0.45, -W * 0.16, H * 0.46);
        sandbags(b, W * 0.16, W * 0.45, H * 0.46);
        sandbags(b, -H * 0.4, H * 0.3, -W * 0.46, 2, 'z');
        out.height = 0.75;
      }
      break;
    }
    case 'factory': {
      // Angar: devorlar, yarim silindr tom, katta darvoza, mo'rilar
      b.box(W * 0.86, 0.55, H * 0.72, PAL.CONCRETE, -W * 0.04, 0.06, -H * 0.05);
      const roof = new THREE.CylinderGeometry(H * 0.37, H * 0.37, W * 0.88, 14, 1, false, 0, Math.PI);
      roof.rotateZ(Math.PI / 2);
      roof.rotateX(Math.PI / 2);
      roof.scale(1, 0.55, 1);
      b.add(roof, PAL.ROOF, { x: -W * 0.04, y: 0.61, z: -H * 0.05 });
      for (let i = 0; i < 6; i++) b.box(0.03, 0.03, H * 0.74, PAL.METAL_DARK, -W * 0.42 + i * W * 0.15, 0.6, -H * 0.05);
      b.box(W * 0.88, 0.08, H * 0.74, team, -W * 0.04, 0.52, -H * 0.05, { shade: 0 });
      b.box(W * 0.4, 0.46, 0.04, PAL.METAL_DARK, -W * 0.1, 0.06, H * 0.31); // darvoza
      for (let i = 0; i < 5; i++) b.box(W * 0.4, 0.012, 0.05, PAL.METAL, -W * 0.1, 0.1 + i * 0.09, H * 0.315);
      b.box(W * 0.22, 0.38, H * 0.3, PAL.CONCRETE_LIGHT, W * 0.38, 0.06, H * 0.18); // yon bino
      for (const [x, z] of [[W * 0.3, -H * 0.3], [W * 0.4, -H * 0.18]]) {
        b.cyl(0.1, 0.13, 1.25, PAL.CONCRETE_DARK, x, 0.06, z, 10);
        b.cyl(0.11, 0.11, 0.06, PAL.RUST, x, 1.25, z, 10);
        out.emitters.push([x, 1.35, z]);
      }
      // Kran
      b.box(0.05, 0.9, 0.05, PAL.WARN, -W * 0.44, 0.06, H * 0.36);
      b.box(0.9, 0.05, 0.05, PAL.WARN, -W * 0.25, 0.95, H * 0.36);
      out.height = 1.3;
      break;
    }
    case 'powerPlant': {
      // Sovutish minorasi (giperboloid) va reaktor bloki
      const pts = [];
      const R = Math.min(W, H) * 0.42;
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        pts.push(new THREE.Vector2(R * (0.72 + 0.32 * (2 * t - 1) ** 2) * (1 - 0.12 * t), t * 1.6));
      }
      b.add(new THREE.LatheGeometry(pts, 16), PAL.CONCRETE_LIGHT, { y: 0.06, z: -H * 0.18, shade: 0.04 });
      b.add(new THREE.CylinderGeometry(R * 0.82, R * 0.82, 0.02, 16), PAL.CONCRETE_DARK, { y: 1.62, z: -H * 0.18 });
      b.add(new THREE.CylinderGeometry(R * 1.02, R * 1.02, 0.1, 16), team, { y: 0.35, z: -H * 0.18, shade: 0 });
      out.emitters.push([0, 1.7, -H * 0.18]);
      b.box(W * 0.8, 0.5, H * 0.3, PAL.CONCRETE, 0, 0.06, H * 0.3);
      b.box(W * 0.82, 0.06, H * 0.32, PAL.METAL_DARK, 0, 0.56, H * 0.3);
      b.cyl(0.18, 0.2, 0.32, PAL.METAL, -W * 0.2, 0.56, H * 0.3, 12);
      const pipe = new THREE.CylinderGeometry(0.05, 0.05, H * 0.35, 8);
      pipe.rotateX(Math.PI / 2);
      b.add(pipe, PAL.METAL, { x: W * 0.25, y: 0.35, z: H * 0.05 });
      b.add(pipe.clone(), PAL.METAL, { x: -W * 0.25, y: 0.25, z: H * 0.05 });
      out.height = 1.7;
      break;
    }
    case 'supplyCenter': {
      b.box(W * 0.82, 0.62, H * 0.5, PAL.CONCRETE, -W * 0.02, 0.06, -H * 0.2);
      gable(b, W * 0.84, H * 0.54, 0.22, PAL.ROOF, -W * 0.02, 0.68, -H * 0.2);
      b.box(W * 0.84, 0.07, H * 0.52, team, -W * 0.02, 0.58, -H * 0.2, { shade: 0 });
      for (let i = -1; i <= 1; i++) b.box(W * 0.2, 0.42, 0.04, PAL.METAL_DARK, i * W * 0.26, 0.06, H * 0.06);
      b.box(W * 0.84, 0.18, H * 0.18, PAL.CONCRETE_DARK, -W * 0.02, 0.06, H * 0.14); // yuklash maydoni
      // Konteynerlar (davlat rangida chiziq) va qutilar
      b.box(0.85, 0.36, 0.36, PAL.METAL, -W * 0.26, 0.06, H * 0.38);
      b.box(0.86, 0.04, 0.37, team, -W * 0.26, 0.3, H * 0.38, { shade: 0 });
      for (let i = 0; i < 4; i++) b.box(0.2, 0.18, 0.2, PAL.CRATE, W * 0.18 + (i % 2) * 0.24, 0.06 + Math.floor(i / 2) * 0.18, H * 0.38);
      out.height = 0.95;
      break;
    }
    case 'tower': {
      const tb = new Builder(91);
      if (look === 'platforma') {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.08, 0.62, 0.08, PAL.METAL, sx * W * 0.32, 0.06, sz * H * 0.32);
        b.box(W * 0.76, 0.08, H * 0.76, PAL.METAL_DARK, 0, 0.66, 0);
        b.box(W * 0.78, 0.06, H * 0.78, team, 0, 0.6, 0, { shade: 0 });
        for (const sx of [-1, 1]) b.box(0.04, 0.012, H * 0.7, PAL.METAL, sx * W * 0.37, 0.88, 0);
        for (const sz of [-1, 1]) b.box(W * 0.7, 0.012, 0.04, PAL.METAL, 0, 0.88, sz * H * 0.37);
        tb.cyl(0.24, 0.27, 0.12, PAL.METAL, 0, 0, 0, 10);
        tb.box(0.4, 0.16, 0.36, PAL.METAL_DARK, 0.02, 0.1, 0);
        for (const z of [-0.09, 0, 0.09]) tb.barrel(0.028, 0.55, PAL.BARREL, 0.18, 0.18, z);
        out.pivot = [0, 0.74, 0];
        out.muzzle = [0.75, 0.18, 0];
        out.height = 1.05;
      } else {
        const oct = new THREE.CylinderGeometry(W * 0.4, W * 0.46, 0.45, 8);
        b.add(oct, PAL.CONCRETE, { y: 0.06 + 0.225, ry: Math.PI / 8 });
        b.add(new THREE.CylinderGeometry(W * 0.465, W * 0.465, 0.07, 8), team, { y: 0.34, ry: Math.PI / 8, shade: 0 });
        b.box(0.25, 0.12, 0.05, PAL.METAL_DARK, 0, 0.2, H * 0.43); // o'q teshigi
        sandbags(b, -W * 0.4, W * 0.4, H * 0.47, 1);
        tb.cyl(0.26, 0.3, 0.1, PAL.METAL_DARK, 0, 0, 0, 10);
        tb.box(0.46, 0.2, 0.42, PAL.METAL, 0, 0.08, 0);
        tb.box(0.18, 0.16, 0.4, PAL.METAL, 0.27, 0.08, 0, { rz: -0.4 });
        for (const z of [-0.08, 0.08]) tb.barrel(0.035, 0.62, PAL.BARREL, 0.2, 0.19, z);
        out.pivot = [0, 0.51, 0];
        out.muzzle = [0.84, 0.19, 0];
        out.height = 0.95;
      }
      out.turret = tb.build();
      break;
    }
    case 'wall': {
      // Beton blok: qo'shni bloklar yaxlit devor bo'lib ko'rinadi
      b.box(0.98, 0.42, 0.98, PAL.CONCRETE, 0, 0, 0, { shade: 0.06 });
      b.box(0.86, 0.12, 0.86, PAL.CONCRETE_LIGHT, 0, 0.42, 0);
      b.box(0.99, 0.04, 0.99, team, 0, 0.3, 0, { shade: 0 });
      out.height = 0.6;
      break;
    }
    default:
      b.box(W * 0.8, 0.6, H * 0.8, PAL.CONCRETE, 0, 0.06, 0);
  }
  out.body = b.build();
  return out;
}

// ---------------------------------------------------------------------------
// Tabiat va xarita bezaklari
// ---------------------------------------------------------------------------

/** Qarag'ay (konuslar) — instanced uchun. */
export function pineModel() {
  const b = new Builder(5);
  b.cyl(0.05, 0.07, 0.35, 0x5a3f28, 0, 0, 0, 6);
  b.add(new THREE.ConeGeometry(0.42, 0.62, 7), 0x2e4a2a, { y: 0.55 });
  b.add(new THREE.ConeGeometry(0.33, 0.52, 7), 0x35552f, { y: 0.85 });
  b.add(new THREE.ConeGeometry(0.22, 0.42, 7), 0x3d6034, { y: 1.12 });
  return b.build();
}

/** Bargli daraxt (yumaloq toj). */
export function broadleafModel() {
  const b = new Builder(6);
  b.cyl(0.05, 0.08, 0.45, 0x5d432b, 0, 0, 0, 6);
  const crown = new THREE.IcosahedronGeometry(0.42, 0);
  b.add(crown, 0x3f5f2e, { y: 0.78, sy: 0.85 });
  b.add(new THREE.IcosahedronGeometry(0.28, 0), 0x4a6c34, { x: 0.16, y: 0.98, z: -0.08 });
  b.add(new THREE.IcosahedronGeometry(0.26, 0), 0x36522a, { x: -0.18, y: 0.86, z: 0.12 });
  return b.build();
}

/** Tosh (notekis ko'pyoqli). */
export function rockModel(seed) {
  const g = new THREE.DodecahedronGeometry(0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.75 + rnd(seed, i) * 0.45;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k);
  }
  return new Builder(seed).add(g, 0x8a7f72, { shade: 0.2 }).build();
}

/** Neft qudug'i (kachalka): asos va ramka; tebranuvchi shayin alohida (beam). */
export function wellModel() {
  const b = new Builder(11);
  b.box(1.0, 0.08, 0.6, PAL.CONCRETE_DARK, 0, 0, 0);
  b.box(0.3, 0.2, 0.3, PAL.METAL_DARK, -0.3, 0.08, 0); // dvigatel
  for (const z of [-0.12, 0.12]) b.box(0.06, 0.62, 0.06, PAL.METAL, 0.02, 0.08, z, { rz: 0.12 });
  b.cyl(0.07, 0.09, 0.3, PAL.METAL_DARK, 0.38, 0.08, 0, 8); // quvur boshi
  b.add(new THREE.SphereGeometry(0.18, 8, 6), 0x111111, { x: 0.15, y: 0.02, z: 0.25, sy: 0.12 }); // neft dog'i
  const beam = new Builder(12);
  beam.box(0.95, 0.07, 0.08, PAL.RUST, 0, 0, 0);
  beam.box(0.12, 0.22, 0.1, PAL.RUST, 0.47, -0.12, 0); // "ot boshi"
  beam.box(0.14, 0.14, 0.14, PAL.METAL_DARK, -0.45, -0.08, 0); // posangi
  return { base: b.build(), beam: beam.build(), beamPos: [0.02, 0.7, 0] };
}

/** Ta'minot uyumi: qutilar va bochkalar, fill (0..1) bo'yicha kamayadi. */
export function supplyModel(w, h, fill, seed) {
  const b = new Builder(seed);
  b.box(w - 0.2, 0.03, h - 0.2, 0x6b5a3e, 0, 0, 0, { shade: 0.15 });
  const cols = Math.max(2, Math.round((w - 0.3) / 0.34));
  const rows = Math.max(2, Math.round((h - 0.3) / 0.34));
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([c, r]);
  // Markazdan chetga: kamaygan sari chetlari bo'shaydi
  cells.sort((a, b2) => Math.hypot(a[0] - (cols - 1) / 2, a[1] - (rows - 1) / 2) - Math.hypot(b2[0] - (cols - 1) / 2, b2[1] - (rows - 1) / 2));
  const n = Math.round(cells.length * fill);
  for (let i = 0; i < n; i++) {
    const [c, r] = cells[i];
    const x = (c - (cols - 1) / 2) * 0.34;
    const z = (r - (rows - 1) / 2) * 0.34;
    const kind = rnd(seed + c, r);
    if (kind < 0.3) b.cyl(0.12, 0.12, 0.32, PAL.BARREL_OIL, x, 0.03, z, 10);
    else {
      const stack = fill > 0.5 && i < n * 0.4 ? 2 : 1;
      for (let s = 0; s < stack; s++) b.box(0.28, 0.24, 0.28, s ? PAL.CRATE_DARK : PAL.CRATE, x, 0.03 + s * 0.24, z, { ry: (rnd(c, r + s) - 0.5) * 0.4 });
    }
  }
  return b.build();
}

/** Xaroba bino (egasiz, w×h plitka): singan devorlar, ichida vayrona, atrofda bo'laklar. */
export function ruinModel(w, h, seed) {
  const b = new Builder(seed);
  b.box(w - 0.1, 0.06, h - 0.1, PAL.CONCRETE_DARK, 0, 0, 0, { shade: 0.2 });
  const wallT = 0.16;
  const sides = [
    [-w / 2 + 0.1, 'z', h], [w / 2 - 0.1, 'z', h], [-h / 2 + 0.1, 'x', w], [h / 2 - 0.1, 'x', w],
  ];
  sides.forEach(([at, along, len], si) => {
    const n = Math.max(3, Math.round(len / 0.3));
    for (let i = 0; i < n; i++) {
      const r = rnd(seed * 7 + si, i);
      if (r < 0.25) continue; // devorda teshik
      const hh = 0.25 + r * 0.9 * (si % 2 ? 0.8 : 1);
      const t = -len / 2 + 0.15 + (i / n) * (len - 0.3);
      const seg = (len - 0.3) / n;
      if (along === 'z') b.box(wallT, hh, seg, PAL.CONCRETE, at, 0.06, t + seg / 2);
      else b.box(seg, hh, wallT, PAL.CONCRETE, t + seg / 2, 0.06, at);
    }
  });
  for (let i = 0; i < 10; i++) {
    const x = (rnd(seed, i * 3) - 0.5) * (w - 0.4);
    const z = (rnd(seed, i * 3 + 1) - 0.5) * (h - 0.4);
    const s = 0.12 + rnd(seed, i * 3 + 2) * 0.2;
    b.box(s, s * 0.6, s * 1.3, rnd(i, seed) > 0.5 ? PAL.CONCRETE_LIGHT : PAL.CONCRETE_DARK, x, 0.06, z, { ry: rnd(i, 9) * 3, rx: 0.3 });
  }
  b.box(0.04, 0.7, 0.04, PAL.RUST, w * 0.2, 0.06, -h * 0.2, { rz: 0.4 }); // armatura
  b.box(0.04, 0.6, 0.04, PAL.RUST, -w * 0.15, 0.06, h * 0.1, { rx: -0.5 });
  return b.build();
}

/** Bayroq ustuni (davlat ranglari, o'yinning o'z bayrog'i — haqiqiy emas). */
export function polModel(primary, secondary) {
  const b = new Builder(21);
  b.cyl(0.12, 0.15, 0.08, PAL.CONCRETE_DARK, 0, 0, 0, 8);
  b.cyl(0.025, 0.03, 1.6, PAL.METAL, 0, 0.08, 0, 6);
  b.box(0.02, 0.3, 0.5, primary, 0, 1.3, 0.26, { shade: 0 });
  b.box(0.022, 0.1, 0.5, secondary, 0, 1.4, 0.26, { shade: 0 });
  return b.build();
}

/** Vertolyot maydonchasi. */
export function helipadModel(size) {
  const b = new Builder(22);
  b.cyl(size * 0.46, size * 0.48, 0.05, 0x3b4048, 0, 0, 0, 20);
  b.add(new THREE.TorusGeometry(size * 0.38, 0.025, 4, 24), 0xf1f2ee, { y: 0.055, rx: Math.PI / 2 });
  b.box(0.08, 0.012, 0.5, 0xf1f2ee, -0.14, 0.05, 0);
  b.box(0.08, 0.012, 0.5, 0xf1f2ee, 0.14, 0.05, 0);
  b.box(0.22, 0.012, 0.08, 0xf1f2ee, 0, 0.05, 0);
  return b.build();
}

/** Samolyot (havo zarbasi): kulrang, belgisiz (haqiqiy belgi yo'q). +x — oldinga. */
export function planeModel() {
  const b = new Builder(31);
  const body = new THREE.CylinderGeometry(0.16, 0.1, 2.2, 10);
  body.rotateZ(-Math.PI / 2);
  b.add(body, 0x7a838c, { shade: 0.05 });
  b.add(new THREE.ConeGeometry(0.16, 0.5, 10), 0x6b737b, { x: 1.35, rz: -Math.PI / 2 });
  b.box(0.7, 0.04, 2.4, 0x737c85, -0.1, -0.04, 0); // qanot
  b.box(0.35, 0.03, 0.9, 0x737c85, -0.95, 0.02, 0); // dum qanoti
  b.box(0.35, 0.5, 0.04, 0x6b737b, -0.95, 0.02, 0); // dum
  b.box(0.35, 0.08, 0.16, 0x2d3a46, 0.6, 0.13, 0); // kabina
  return b.build();
}
