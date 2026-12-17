// models.js — 3D modellar: texnika, piyoda, binolar, daraxt, tosh (egasi: o'qituvchi, yadro ko'rinishi).
// Hammasi koddan (low-poly, o'zimizning shakllar): tashqi model fayli yo'q — litsenziya toza (skill: oyin-dizayni).
// Har model bitta geometriyaga birlashtiriladi, ranglari vertex'da: bitta material, kam chizish chaqiruvi.
//
// Lokal o'qlar: +x — oldinga (birlik yo'nalishi), y — yuqoriga, z — o'ngga. Birlik: plitka. (0,0,0) — yerdagi markaz.
// Binolarda: +x — xarita x, +z — xarita y; (0,0,0) — maydon markazi.
// Ko'rinish nomlari kutubxonadagi bilan bir xil (UNIT_LOOKS / BUILDING_LOOKS): zona.skin 3D da ham ishlaydi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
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
    // Har yuzga juda oz boshqa ton — jonli, lekin rang tiniq qoladi (o'qituvchi: "ranglar aniq, tiniq")
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    const c = new THREE.Color(color);
    const shade = t.shade ?? 0.04;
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

  /** Qirrasi yumshoq quti (fask): y — pastki tomoni; r.radius — fask o'lchami. */
  rbox(w, h, d, color, x = 0, y = 0, z = 0, r = {}) {
    const rad = Math.min(r.radius ?? 0.035, w / 2.2, h / 2.2, d / 2.2);
    return this.add(new RoundedBoxGeometry(w, h, d, 2, rad), color, { x, y: y + h / 2, z, ...r });
  }

  /** Quvur: a nuqtadan b nuqtagacha ([x, y, z]). */
  pipe(a, bb, r, color, seg = 10) {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...bb);
    const g = new THREE.CylinderGeometry(r, r, va.distanceTo(vb), seg);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()));
    const m = va.add(vb).multiplyScalar(0.5);
    return this.add(g, color, { x: m.x, y: m.y, z: m.z, shade: 0.02 });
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
// Binolar — har biri mayda detallar bilan (skill: oyin-dizayni, 15-bo'lim): yumshoq qirralar (fask), ramkali oyna
// va eshik, chiroq, zinapoya, panjara, ventilyator, quvur, ogohlantirish chiziqlari, bochka va yashiklar.
// Old tomon — +z (kamera standart holatda shu tomonni ko'radi), shuning uchun eng ko'p detal o'sha tomonda.
// ---------------------------------------------------------------------------

/** Qum qoplari qatori (x0..x1 bo'ylab, z da). Har qop biroz boshqa tonda — tabiiy. */
function sandbags(b, x0, x1, z, rows = 2, along = 'x') {
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 0.16));
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < n; i++) {
      const t = x0 + ((i + (r % 2) * 0.5) / n) * (x1 - x0);
      const g = new THREE.SphereGeometry(0.09, 8, 5);
      g.scale(1, 0.48, 0.68);
      const t0 = { y: 0.045 + r * 0.072, shade: 0.12 };
      if (along === 'x') b.add(g, PAL.SANDBAG, { ...t0, x: t, z });
      else b.add(g, PAL.SANDBAG, { ...t0, x: z, z: t, ry: Math.PI / 2 });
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
  b.add(g, color, { x, y, z, shade: 0.03 });
}

/**
 * Devor yuzasi: axis 'z' — devor z = at tekisligida, dir (+1/−1) tomonga qaraydi, u — x bo'yicha joy;
 * axis 'x' — devor x = at da, u — z bo'yicha joy.
 */
const face = (axis, at, dir = 1) => ({ axis, at, dir });

/** Devor yuzasiga yopishgan quti: su — devor bo'ylab eni, sh — balandligi, depth — qalinligi, out — devordan chiqishi. */
function faceBox(b, f, u, y, su, sh, depth, color, out = 0, r = {}) {
  const n = f.at + f.dir * (out + depth / 2);
  if (f.axis === 'z') return b.box(su, sh, depth, color, u, y, n, r);
  return b.box(depth, sh, su, color, n, y, u, r);
}

/** Oynalar qatori: ramka, oyna (yoki yonib turgan oyna), o'rta to'sin, pastida tokcha. y — oynaning pastki cheti. */
function windows(b, f, us, y, ww = 0.2, wh = 0.15, { lit = false } = {}) {
  for (const u of us) {
    faceBox(b, f, u, y - 0.025, ww + 0.06, wh + 0.05, 0.025, PAL.FRAME, 0, { shade: 0 });
    faceBox(b, f, u, y, ww, wh, 0.012, lit ? PAL.LAMP : PAL.GLASS, 0.025, { shade: 0 });
    faceBox(b, f, u, y, 0.014, wh, 0.012, PAL.FRAME, 0.035, { shade: 0 });
    faceBox(b, f, u, y - 0.05, ww + 0.1, 0.025, 0.07, PAL.CONCRETE_LIGHT, 0, { shade: 0 });
  }
}

/** Eshik: ramka, tabaqa (ikki panel), tutqich, tepasida chiroq, oldida zina. y — pol balandligi. */
function door(b, f, u, y, dw = 0.36, dh = 0.4, color = PAL.DOOR) {
  faceBox(b, f, u, y, dw + 0.08, dh + 0.05, 0.03, PAL.FRAME, 0, { shade: 0 });
  faceBox(b, f, u - dw / 4 - 0.004, y, dw / 2 - 0.012, dh, 0.015, color, 0.03, { shade: 0.02 });
  faceBox(b, f, u + dw / 4 + 0.004, y, dw / 2 - 0.012, dh, 0.015, color, 0.03, { shade: 0.02 });
  for (const s of [-1, 1]) faceBox(b, f, u + s * 0.03, y + dh * 0.45, 0.015, 0.05, 0.02, PAL.STEEL_LIGHT, 0.045, { shade: 0 });
  faceBox(b, f, u, y + dh + 0.06, 0.08, 0.04, 0.05, PAL.FRAME, 0, { shade: 0 });
  faceBox(b, f, u, y + dh + 0.06, 0.06, 0.025, 0.02, PAL.LAMP, 0.05, { shade: 0 });
  faceBox(b, f, u, y - 0.03, dw + 0.2, 0.035, 0.16, PAL.CONCRETE_LIGHT, 0, { shade: 0.02 });
}

/** Davlat lavhasi: oq hoshiya, ichida davlat rangi (bayroq emas — faqat rang). */
function teamPlate(b, f, u, y, s, team) {
  faceBox(b, f, u, y, s, s * 0.7, 0.02, PAL.WHITE, 0, { shade: 0 });
  faceBox(b, f, u, y + s * 0.08, s * 0.8, s * 0.54, 0.012, team, 0.02, { shade: 0 });
}

/** Devorga narvon (tik): u — joyi, y0 dan hgt balandlikkacha. */
function ladder(b, f, u, y0, hgt) {
  for (const s of [-1, 1]) faceBox(b, f, u + s * 0.05, y0, 0.016, hgt, 0.016, PAL.STEEL_LIGHT, 0.03, { shade: 0 });
  for (let yy = y0 + 0.06; yy < y0 + hgt - 0.02; yy += 0.075) faceBox(b, f, u, yy, 0.1, 0.012, 0.012, PAL.STEEL_LIGHT, 0.032, { shade: 0 });
}

/** Tom cheti panjarasi: to'rtburchak (x0..x1, z0..z1), y — tom balandligi. */
function railRect(b, x0, x1, z0, z1, y, hgt = 0.13, col = PAL.STEEL_LIGHT) {
  const t = 0.013;
  const xm = (x0 + x1) / 2;
  const zm = (z0 + z1) / 2;
  for (const yy of [y + hgt - t, y + hgt * 0.5]) {
    for (const z of [z0, z1]) b.box(x1 - x0, t, t, col, xm, yy, z, { shade: 0 });
    for (const x of [x0, x1]) b.box(t, t, z1 - z0, col, x, yy, zm, { shade: 0 });
  }
  const nx = Math.max(1, Math.round((x1 - x0) / 0.25));
  const nz = Math.max(1, Math.round((z1 - z0) / 0.25));
  for (let i = 0; i <= nx; i++) for (const z of [z0, z1]) b.box(t, hgt, t, col, x0 + ((x1 - x0) * i) / nx, y, z, { shade: 0 });
  for (let i = 1; i < nz; i++) for (const x of [x0, x1]) b.box(t, hgt, t, col, x, y, z0 + ((z1 - z0) * i) / nz, { shade: 0 });
}

/** Tom parapeti — tom chetidagi past devorcha. */
function parapet(b, w, d, x, y, z, col = PAL.CONCRETE_LIGHT, hgt = 0.05, t = 0.05) {
  b.rbox(w, hgt, t, col, x, y, z - d / 2 + t / 2, { radius: 0.012 });
  b.rbox(w, hgt, t, col, x, y, z + d / 2 - t / 2, { radius: 0.012 });
  b.rbox(t, hgt, d - 2 * t, col, x - w / 2 + t / 2, y, z, { radius: 0.012 });
  b.rbox(t, hgt, d - 2 * t, col, x + w / 2 - t / 2, y, z, { radius: 0.012 });
}

/** Ventilyatsiya qutisi: panjarali tepasi. */
function vent(b, x, y, z, s = 0.18) {
  b.rbox(s, 0.09, s, PAL.STEEL, x, y, z, { radius: 0.015 });
  for (let i = -1; i <= 1; i++) b.box(s * 0.8, 0.012, 0.018, PAL.FRAME, x, y + 0.09, z + i * s * 0.25, { shade: 0 });
}

/** Konditsioner: quti, ustida parrak. */
function acUnit(b, x, y, z) {
  b.rbox(0.26, 0.13, 0.2, PAL.STEEL_LIGHT, x, y, z, { radius: 0.018 });
  b.cyl(0.07, 0.07, 0.012, PAL.FRAME, x, y + 0.13, z, 14);
  b.box(0.13, 0.008, 0.012, PAL.STEEL, x, y + 0.142, z, { shade: 0 });
  b.box(0.012, 0.008, 0.13, PAL.STEEL, x, y + 0.142, z, { shade: 0 });
}

/** Likopcha antenna: ustun, kosa, nur o'qi. */
function dish(b, x, y, z, r = 0.16, ry = 0.6) {
  b.cyl(0.02, 0.026, 0.18, PAL.STEEL, x, y, z, 8);
  const bowl = new THREE.SphereGeometry(r, 16, 6, 0, TAU, 0, Math.PI / 3.2);
  bowl.rotateX(-Math.PI / 2 + 0.5);
  b.add(bowl, PAL.WHITE, { x, y: y + 0.2 + r * 0.3, z, ry, shade: 0.02 });
  b.cyl(0.008, 0.008, r * 0.9, PAL.FRAME, x, y + 0.2, z, 5, { rx: 0.6, ry });
}

/** Antenna ustuni, uchida qizil chiroq. */
function antenna(b, x, y, z, hgt) {
  b.cyl(0.012, 0.022, hgt, PAL.STEEL, x, y, z, 6);
  for (let i = 1; i <= 2; i++) b.cyl(0.05 - i * 0.012, 0.05 - i * 0.012, 0.01, PAL.STEEL_LIGHT, x, y + hgt * (0.4 + i * 0.2), z, 6);
  b.add(new THREE.SphereGeometry(0.028, 8, 6), PAL.LAMP_RED, { x, y: y + hgt + 0.01, z, shade: 0 });
}

/** Chiroq ustuni. */
function lamp(b, x, y, z, hgt = 0.45, ry = 0) {
  b.cyl(0.014, 0.02, hgt, PAL.STEEL, x, y, z, 6);
  b.box(0.16, 0.018, 0.018, PAL.STEEL, x + Math.cos(ry) * 0.06, y + hgt, z - Math.sin(ry) * 0.06, { ry, shade: 0 });
  b.rbox(0.07, 0.03, 0.05, PAL.FRAME, x + Math.cos(ry) * 0.13, y + hgt - 0.025, z - Math.sin(ry) * 0.13, { ry, radius: 0.01 });
  b.box(0.05, 0.008, 0.035, PAL.LAMP, x + Math.cos(ry) * 0.13, y + hgt - 0.033, z - Math.sin(ry) * 0.13, { ry, shade: 0 });
}

/** Bochka: halqali, qopqoqli. */
function drum(b, x, y, z, col = PAL.BARREL_OIL) {
  b.cyl(0.055, 0.055, 0.16, col, x, y, z, 12, { shade: 0.03 });
  for (const yy of [0.03, 0.1]) b.cyl(0.058, 0.058, 0.012, PAL.FRAME, x, y + yy, z, 12, { shade: 0 });
  b.cyl(0.045, 0.045, 0.006, PAL.STEEL_LIGHT, x, y + 0.16, z, 12, { shade: 0 });
}

/** Yashik: yumshoq qirra, taxta chiziqlari. */
function crate(b, x, y, z, s = 0.2, ry = 0) {
  b.rbox(s, s * 0.85, s, PAL.CRATE, x, y, z, { ry, radius: 0.015 });
  b.box(s * 1.02, 0.02, s * 1.02, PAL.CRATE_DARK, x, y + s * 0.4, z, { ry, shade: 0 });
  b.box(s * 0.16, 0.012, s * 0.9, PAL.CRATE_DARK, x, y + s * 0.85, z, { ry, shade: 0 });
}

/** Ogohlantirish chiziqlari (sariq-qora): x0..x1 bo'ylab, c — ikkinchi koordinata. */
function hazard(b, x0, x1, y, c, along = 'x', t = 0.05, hgt = 0.012) {
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 0.08));
  const step = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const m = x0 + step * (i + 0.5);
    const col = i % 2 ? PAL.STRIPE : PAL.WARN;
    if (along === 'x') b.box(Math.abs(step), hgt, t, col, m, y, c, { shade: 0 });
    else b.box(t, hgt, Math.abs(step), col, c, y, m, { shade: 0 });
  }
}

/** Panel choklari: devor yuzasida tik ingichka chiziqlar. */
function panelLines(b, f, u0, u1, y, hgt, step = 0.32, col = PAL.CONCRETE_DARK) {
  for (let u = u0 + step; u < u1 - 0.05; u += step) faceBox(b, f, u, y, 0.016, hgt, 0.008, col, 0, { shade: 0 });
}

/** Asfalt maydoncha va oq chiziq belgilar. */
function apron(b, w, d, x, z, y = 0.06) {
  b.box(w, 0.012, d, PAL.ASPHALT, x, y, z, { shade: 0.03 });
  b.box(w * 0.9, 0.004, 0.025, PAL.WHITE, x, y + 0.012, z, { shade: 0 });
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
  const G = 0.07; // poydevor balandligi
  // Beton poydevor: yumshoq qirra va chetida ingichka bordyur
  if (type !== 'wall') {
    b.rbox(W, G, H, PAL.CONCRETE_DARK, 0, 0, 0, { radius: 0.03, shade: 0.02 });
    parapet(b, W, H, 0, G, 0, PAL.CONCRETE, 0.018, 0.04);
  }
  switch (type) {
    case 'hq': buildHq(b, W, H, G, team, out); break;
    case 'barracks': if (look === 'uy') buildHouse(b, W, H, G, team, out); else buildBunker(b, W, H, G, team, out); break;
    case 'factory': buildFactory(b, W, H, G, team, out); break;
    case 'powerPlant': buildPower(b, W, H, G, team, out); break;
    case 'supplyCenter': buildSupply(b, W, H, G, team, out); break;
    case 'tower': buildTower(b, W, H, G, team, out, look); break;
    case 'wall': buildWall(b, team, out); break;
    default: b.rbox(W * 0.8, 0.6, H * 0.8, PAL.CONCRETE, 0, G, 0);
  }
  out.body = b.build();
  return out;
}

/** Shtab: zirhli qo'mondonlik bunkeri, ustida boshqaruv bloki, radar, antennalar. */
function buildHq(b, W, H, G, team, out) {
  const bw = W * 0.68;
  const bd = H * 0.62;
  const bz = -H * 0.07;
  const top = G + 0.8;
  const fz = bz + bd / 2; // old devor
  b.rbox(bw, 0.8, bd, PAL.CONCRETE, 0, G, bz, { radius: 0.05 });
  // Qiya zirh (old tomonda eshik uchun ochiq joy)
  const seg = (bw - 0.72) / 2;
  for (const s of [-1, 1]) b.rbox(seg, 0.5, 0.26, PAL.CONCRETE_LIGHT, s * (0.36 + seg / 2), G, fz + 0.1, { rx: -0.42, radius: 0.04 });
  b.rbox(bw, 0.5, 0.26, PAL.CONCRETE_LIGHT, 0, G, bz - bd / 2 - 0.1, { rx: 0.42, radius: 0.04 });
  for (const s of [-1, 1]) b.rbox(0.26, 0.5, bd, PAL.CONCRETE_LIGHT, s * (bw / 2 + 0.1), G, bz, { rz: s * 0.42, radius: 0.04 });
  // Davlat rangi — tom ostidagi keng chiziq; tom va parapet
  b.rbox(bw + 0.04, 0.07, bd + 0.04, team, 0, top - 0.16, bz, { radius: 0.02, shade: 0 });
  b.box(bw - 0.06, 0.02, bd - 0.06, PAL.CONCRETE_DARK, 0, top, bz, { shade: 0.02 });
  parapet(b, bw, bd, 0, top, bz);
  const front = face('z', fz, 1);
  panelLines(b, front, -bw / 2, -0.4, G + 0.5, 0.22);
  panelLines(b, front, 0.4, bw / 2, G + 0.5, 0.22);
  windows(b, front, [-bw * 0.36, -bw * 0.2, bw * 0.2, bw * 0.36], G + 0.55, 0.14, 0.07, { lit: true });
  // Kirish: chuqurcha, eshik, soyabon, lavha, chiroqlar, zina oldida ogohlantirish chizig'i
  door(b, front, 0, G, 0.42, 0.42);
  b.rbox(0.82, 0.05, 0.32, PAL.CONCRETE_LIGHT, 0, G + 0.5, fz + 0.14, { radius: 0.015 });
  b.box(0.84, 0.03, 0.02, team, 0, G + 0.51, fz + 0.3, { shade: 0 });
  teamPlate(b, front, 0, G + 0.6, 0.24, team);
  for (const s of [-1, 1]) faceBox(b, front, s * 0.33, G + 0.36, 0.05, 0.05, 0.04, PAL.LAMP, 0.02, { shade: 0 });
  apron(b, 1.3, 0.48, 0, fz + 0.5);
  hazard(b, -0.6, 0.6, G + 0.012, fz + 0.3);
  // Boshqaruv bloki: yonib turgan oynalar qatori, tomida panjara, antennalar, likopcha
  const cx = -bw * 0.17;
  const cz = bz - bd * 0.18;
  const cw = bw * 0.5;
  const cd = bd * 0.42;
  b.rbox(cw, 0.4, cd, PAL.CONCRETE_LIGHT, cx, top, cz, { radius: 0.04 });
  const cf = face('z', cz + cd / 2, 1);
  windows(b, cf, [-0.42, -0.21, 0, 0.21, 0.42].map((u) => cx + u * cw / 1.1), top + 0.16, 0.17, 0.13, { lit: true });
  b.rbox(cw + 0.06, 0.04, cd + 0.06, PAL.CONCRETE_DARK, cx, top + 0.4, cz, { radius: 0.015 });
  railRect(b, cx - cw / 2 + 0.03, cx + cw / 2 - 0.03, cz - cd / 2 + 0.03, cz + cd / 2 - 0.03, top + 0.44);
  ladder(b, face('x', cx + cw / 2, 1), cz + cd * 0.2, top, 0.44);
  antenna(b, cx - cw * 0.35, top + 0.44, cz - cd * 0.3, 0.75);
  antenna(b, cx + cw * 0.1, top + 0.44, cz - cd * 0.32, 0.5);
  dish(b, cx - cw * 0.05, top + 0.44, cz + cd * 0.15, 0.15, -0.5);
  // Tom: plita choklari, lyuk, suv baki, quyosh panellari
  for (let i = 1; i < 6; i++) b.box(0.012, 0.004, bd - 0.1, PAL.CONCRETE, -bw / 2 + (i * bw) / 6, top + 0.02, bz, { shade: 0 });
  for (let i = 1; i < 4; i++) b.box(bw - 0.1, 0.004, 0.012, PAL.CONCRETE, 0, top + 0.02, bz - bd / 2 + (i * bd) / 4, { shade: 0 });
  b.rbox(0.2, 0.05, 0.2, PAL.STEEL, bw * 0.38, top, bz - bd * 0.05, { radius: 0.015 });
  b.box(0.14, 0.012, 0.14, PAL.FRAME, bw * 0.38, top + 0.05, bz - bd * 0.05, { shade: 0 });
  b.cyl(0.13, 0.13, 0.22, PAL.WHITE, -bw * 0.38, top, bz - bd * 0.32, 16);
  b.cyl(0.135, 0.135, 0.02, PAL.FRAME, -bw * 0.38, top + 0.11, bz - bd * 0.32, 16, { shade: 0 });
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(0.02, 0.1, 0.02, PAL.STEEL, -bw * 0.38 + s * 0.08, top - 0.0, bz - bd * 0.32 + t * 0.08, { shade: 0 });
  for (let i = 0; i < 3; i++) {
    const px = -bw * 0.12 + i * 0.27;
    b.box(0.24, 0.02, 0.36, PAL.SOLAR, px, top + 0.06, bz + bd * 0.12, { rx: -0.35, shade: 0 });
    b.box(0.25, 0.008, 0.012, PAL.STEEL_LIGHT, px, top + 0.07, bz + bd * 0.12, { rx: -0.35, shade: 0 });
    b.box(0.02, 0.06, 0.02, PAL.STEEL, px, top, bz + bd * 0.12 + 0.12, { shade: 0 });
  }
  // Tomdagi uskunalar
  acUnit(b, bw * 0.2, top, bz + bd * 0.3);
  acUnit(b, bw * 0.34, top, bz + bd * 0.3);
  vent(b, -bw * 0.36, top, bz + bd * 0.33);
  vent(b, bw * 0.05, top, bz + bd * 0.36, 0.14);
  // Radar: tagligi tanada, aylanadigan qismi alohida
  const rx = bw * 0.27;
  const rz = bz - bd * 0.2;
  b.rbox(0.36, 0.08, 0.36, PAL.STEEL, rx, top, rz, { radius: 0.02 });
  hazard(b, rx - 0.18, rx + 0.18, top + 0.08, rz + 0.19, 'x', 0.02, 0.01);
  const r = new Builder(77);
  r.cyl(0.045, 0.06, 0.26, PAL.STEEL, 0, 0, 0, 10);
  r.rbox(0.12, 0.08, 0.12, PAL.FRAME, 0, 0.22, 0, { radius: 0.015 });
  r.rbox(0.05, 0.3, 0.92, PAL.STEEL_LIGHT, 0.07, 0.24, 0, { rz: 0.3, radius: 0.015 });
  for (let i = -3; i <= 3; i++) r.box(0.02, 0.28, 0.012, PAL.FRAME, 0.1, 0.25, i * 0.12, { rz: 0.3, shade: 0 });
  r.box(0.07, 0.035, 0.08, team, -0.02, 0.32, 0, { shade: 0 });
  out.spin = r.build();
  out.spinPos = [rx, top + 0.08, rz];
  // Qum qoplari, bochka va yashiklar
  sandbags(b, -W * 0.47, -W * 0.22, H * 0.45);
  sandbags(b, W * 0.22, W * 0.47, H * 0.45);
  for (const [x, z] of [[0.43, 0.2], [0.455, 0.28], [0.4, 0.3]]) drum(b, W * x, G, H * z);
  crate(b, -W * 0.42, G, H * 0.22, 0.22, 0.2);
  crate(b, -W * 0.36, G, H * 0.3, 0.18, -0.1);
  crate(b, -W * 0.42, G + 0.187, H * 0.22, 0.16, 0.5);
  for (const s of [-1, 1]) lamp(b, s * W * 0.3, G, H * 0.36, 0.42, s > 0 ? Math.PI : 0);
  out.height = top + 1.2;
}

/** Kazarma (bunker): yarim ko'milgan, qiya zirh, kuzatuv qalpoqchasi. */
function buildBunker(b, W, H, G, team, out) {
  const bw = W * 0.76;
  const bd = H * 0.6;
  const bz = -H * 0.06;
  const top = G + 0.48;
  const fz = bz + bd / 2;
  b.rbox(bw, 0.48, bd, PAL.CONCRETE, 0, G, bz, { radius: 0.05 });
  const seg = (bw - 0.6) / 2;
  for (const s of [-1, 1]) b.rbox(seg, 0.36, 0.26, PAL.CONCRETE_LIGHT, s * (0.3 + seg / 2), G, fz + 0.09, { rx: -0.5, radius: 0.04 });
  b.rbox(bw, 0.36, 0.26, PAL.CONCRETE_LIGHT, 0, G, bz - bd / 2 - 0.09, { rx: 0.5, radius: 0.04 });
  for (const s of [-1, 1]) b.rbox(0.26, 0.36, bd, PAL.CONCRETE_LIGHT, s * (bw / 2 + 0.09), G, bz, { rz: s * 0.5, radius: 0.04 });
  b.rbox(bw + 0.04, 0.06, bd + 0.04, team, 0, top - 0.12, bz, { radius: 0.02, shade: 0 });
  b.box(bw - 0.06, 0.02, bd - 0.06, PAL.CONCRETE_DARK, 0, top, bz, { shade: 0.02 });
  parapet(b, bw, bd, 0, top, bz);
  const front = face('z', fz, 1);
  door(b, front, 0, G, 0.36, 0.34);
  b.rbox(0.62, 0.04, 0.26, PAL.CONCRETE_LIGHT, 0, G + 0.42, fz + 0.12, { radius: 0.012 });
  teamPlate(b, front, 0, G + 0.47, 0.18, team);
  hazard(b, -0.42, 0.42, G + 0.012, fz + 0.28);
  // Tom: plita choklari, lyuk, sariq belgili qopqoq
  for (let i = 1; i < 4; i++) b.box(0.012, 0.004, bd - 0.1, PAL.CONCRETE, -bw / 2 + (i * bw) / 4, top + 0.02, bz, { shade: 0 });
  b.box(bw - 0.1, 0.004, 0.012, PAL.CONCRETE, 0, top + 0.02, bz, { shade: 0 });
  b.rbox(0.2, 0.04, 0.2, PAL.STEEL, bw * 0.12, top, bz + bd * 0.25, { radius: 0.012 });
  hazard(b, bw * 0.12 - 0.1, bw * 0.12 + 0.1, top + 0.04, bz + bd * 0.25, 'x', 0.2, 0.006);
  b.rbox(0.12, 0.015, 0.12, PAL.STEEL_LIGHT, bw * 0.12, top + 0.046, bz + bd * 0.25, { radius: 0.006 });
  // Kuzatuv qalpoqchasi (o'q teshiklari bilan) va periskoplar
  const cz = bz - bd * 0.1;
  b.cyl(0.24, 0.27, 0.2, PAL.CONCRETE_LIGHT, -bw * 0.18, top, cz, 16);
  b.cyl(0.25, 0.25, 0.03, team, -bw * 0.18, top + 0.12, cz, 16, { shade: 0 });
  for (const a of [0, 0.8, -0.8, Math.PI]) {
    b.box(0.08, 0.035, 0.05, PAL.FRAME, -bw * 0.18 + Math.sin(a) * 0.255, top + 0.06, cz + Math.cos(a) * 0.255, { ry: a, shade: 0 });
  }
  b.cyl(0.08, 0.1, 0.05, PAL.STEEL, -bw * 0.18, top + 0.2, cz, 10);
  for (const x of [0.12, 0.28]) {
    b.cyl(0.035, 0.04, 0.12, PAL.STEEL, x * bw, top, cz + 0.1, 8);
    b.rbox(0.07, 0.04, 0.05, PAL.FRAME, x * bw, top + 0.12, cz + 0.11, { radius: 0.008 });
  }
  vent(b, bw * 0.3, top, bz + bd * 0.3, 0.15);
  antenna(b, bw * 0.38, top, bz - bd * 0.3, 0.55);
  ladder(b, face('x', bw / 2 + 0.2, 1), bz + bd * 0.1, G, 0.3);
  // Okop: qum qoplari, o'q-dori yashiklari, bochka
  sandbags(b, -W * 0.47, -W * 0.18, H * 0.45);
  sandbags(b, W * 0.18, W * 0.47, H * 0.45);
  sandbags(b, -H * 0.4, H * 0.25, -W * 0.46, 2, 'z');
  for (const [x, z, ry] of [[0.34, 0.25, 0.1], [0.4, 0.31, -0.2]]) {
    b.rbox(0.18, 0.08, 0.1, PAL.AMMO, W * x, G, H * z, { ry, radius: 0.012 });
    b.box(0.19, 0.012, 0.02, PAL.WARN, W * x, G + 0.05, H * z, { ry, shade: 0 });
  }
  drum(b, -W * 0.36, G, H * 0.27);
  drum(b, -W * 0.3, G, H * 0.3, PAL.RUST);
  out.height = top + 0.5;
}

/** Kazarma (uy): g'isht-suvoq uy, ayvon, cherepitsa chiziqli tom, mo'ri. */
function buildHouse(b, W, H, G, team, out) {
  const bw = W * 0.82;
  const bd = H * 0.56;
  const bz = -H * 0.08;
  const wallH = 0.6;
  const fz = bz + bd / 2;
  b.rbox(bw, wallH, bd, PAL.PLASTER, 0, G, bz, { radius: 0.03 });
  b.rbox(bw + 0.02, 0.08, bd + 0.02, PAL.CONCRETE_DARK, 0, G, bz, { radius: 0.015 }); // sokol
  b.box(bw + 0.03, 0.06, bd + 0.03, team, 0, G + wallH - 0.08, bz, { shade: 0 });
  // Tom: osilgan qirralar, cherepitsa qatorlari, tizma
  gable(b, bw + 0.16, bd + 0.2, 0.42, PAL.ROOF_TILE, 0, G + wallH, bz);
  const slope = Math.atan2(0.42, (bd + 0.2) / 2);
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    for (const s of [-1, 1]) {
      b.box(bw + 0.17, 0.012, 0.03, PAL.ROOF_TILE_DARK, 0, G + wallH + 0.42 * t - 0.006, bz + s * (bd + 0.2) / 2 * (1 - t), { rx: -s * slope, shade: 0 });
    }
  }
  b.box(bw + 0.18, 0.04, 0.05, PAL.ROOF_TILE_DARK, 0, G + wallH + 0.41, bz, { shade: 0 });
  b.rbox(0.12, 0.34, 0.12, PAL.BRICK, bw * 0.3, G + wallH + 0.15, bz - bd * 0.15, { radius: 0.012 });
  b.rbox(0.15, 0.03, 0.15, PAL.CONCRETE_LIGHT, bw * 0.3, G + wallH + 0.49, bz - bd * 0.15, { radius: 0.008 });
  out.emitters.push([bw * 0.3, G + wallH + 0.6, bz - bd * 0.15]);
  const front = face('z', fz, 1);
  windows(b, front, [-bw * 0.34, -bw * 0.16, bw * 0.2, bw * 0.36], G + 0.26, 0.17, 0.18);
  for (const u of [-bw * 0.34, -bw * 0.16, bw * 0.2, bw * 0.36]) {
    for (const s of [-1, 1]) faceBox(b, front, u + s * 0.13, G + 0.24, 0.06, 0.22, 0.015, PAL.SHUTTER, 0.02, { shade: 0.03 });
  }
  door(b, front, bw * 0.02, G, 0.28, 0.42, PAL.CRATE_DARK);
  // Ayvon: ustunlar va soyabon
  for (const s of [-1, 1]) b.cyl(0.025, 0.025, 0.5, PAL.WHITE, bw * 0.02 + s * 0.24, G, fz + 0.26, 8);
  b.rbox(0.62, 0.035, 0.34, PAL.ROOF_TILE, bw * 0.02, G + 0.5, fz + 0.15, { rx: 0.15, radius: 0.01 });
  teamPlate(b, front, -bw * 0.25, G + 0.47, 0.13, team);
  const side = face('x', bw / 2, 1);
  windows(b, side, [bz - bd * 0.15, bz + bd * 0.2], G + 0.26, 0.17, 0.18);
  // Hovli: past qum qoplari, yashiklar, chiroq
  sandbags(b, -W * 0.46, -W * 0.05, H * 0.45, 1);
  sandbags(b, W * 0.12, W * 0.46, H * 0.45, 1);
  crate(b, W * 0.38, G, H * 0.24, 0.2, 0.3);
  drum(b, W * 0.43, G, H * 0.33);
  lamp(b, -W * 0.42, G, H * 0.28, 0.46, 0);
  out.height = G + wallH + 0.6;
}

/** Zavod: angar (yoysimon tom, tepasida yorug'lik oynasi), katta darvoza, ofis, mo'rilar, kran. */
function buildFactory(b, W, H, G, team, out) {
  const hw = W * 0.8;
  const hd = H * 0.68;
  const hx = -W * 0.07;
  const hz = -H * 0.08;
  const wallH = 0.55;
  const fz = hz + hd / 2;
  b.rbox(hw, wallH, hd, PAL.PANEL, hx, G, hz, { radius: 0.03 });
  const front = face('z', fz, 1);
  panelLines(b, front, hx - hw / 2, hx + hw / 2, G, wallH, 0.18, PAL.PANEL_DARK);
  panelLines(b, face('x', hx - hw / 2, -1), hz - hd / 2, hz + hd / 2, G, wallH, 0.18, PAL.PANEL_DARK);
  // Yoysimon tom, qovurg'alar, tepada yorug'lik oynasi
  const R = hd * 0.52;
  const roof = new THREE.CylinderGeometry(R, R, hw + 0.06, 24, 1, false, 0, Math.PI);
  roof.rotateZ(Math.PI / 2);
  roof.rotateX(Math.PI / 2);
  roof.scale(1, 0.5, 1);
  b.add(roof, PAL.ROOF, { x: hx, y: G + wallH, z: hz, shade: 0.02 });
  // Qovurg'alar: tomning o'zi bilan bir xil shakldagi yupqa halqa — tomga aniq yopishadi
  for (let i = 0; i <= 6; i++) {
    const rib = new THREE.CylinderGeometry(R + 0.015, R + 0.015, 0.03, 24, 1, false, 0, Math.PI);
    rib.rotateZ(Math.PI / 2);
    rib.rotateX(Math.PI / 2);
    rib.scale(1, 0.5, 1);
    b.add(rib, PAL.FRAME, { x: hx - hw / 2 + 0.03 + (i * (hw - 0.06)) / 6, y: G + wallH, z: hz, shade: 0 });
  }
  b.box(hw * 0.9, 0.025, 0.2, PAL.GLASS, hx, G + wallH + R * 0.5 - 0.005, hz, { shade: 0 });
  b.box(hw + 0.04, 0.07, hd + 0.04, team, hx, G + wallH - 0.1, hz, { shade: 0 });
  // Katta darvoza: ramka, qovurg'ali tabaqa, chetlarida ogohlantirish chiziqlari
  const dw = hw * 0.46;
  const dx = hx - hw * 0.12;
  faceBox(b, front, dx, G, dw + 0.1, 0.48, 0.035, PAL.FRAME, 0, { shade: 0 });
  faceBox(b, front, dx, G, dw, 0.43, 0.02, PAL.DOOR, 0.035, { shade: 0.02 });
  for (let i = 1; i < 8; i++) faceBox(b, front, dx, G + i * 0.053, dw, 0.012, 0.012, PAL.FRAME, 0.055, { shade: 0 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) faceBox(b, front, dx + s * (dw / 2 + 0.03), G + i * 0.08, 0.04, 0.08, 0.01, i % 2 ? PAL.STRIPE : PAL.WARN, 0.035, { shade: 0 });
  }
  teamPlate(b, front, dx, G + 0.5, 0.2, team);
  for (const s of [-1, 1]) faceBox(b, front, dx + s * (dw / 2 + 0.12), G + 0.42, 0.06, 0.04, 0.05, PAL.LAMP, 0, { shade: 0 });
  // Ofis bloki: yonib turgan oynalar, eshik, tomida konditsioner
  const oww = Math.min(0.62, W / 2 - (hx + hw / 2) - 0.02);
  const ox = hx + hw / 2 + oww / 2;
  const od = hd * 0.6;
  const oz = hz + hd / 2 - od / 2;
  b.rbox(oww, 0.46, od, PAL.CONCRETE_LIGHT, ox, G, oz, { radius: 0.03 });
  b.box(oww + 0.02, 0.05, od + 0.02, team, ox, G + 0.38, oz, { shade: 0 });
  const of = face('z', oz + od / 2, 1);
  windows(b, of, [ox], G + 0.22, 0.22, 0.12, { lit: true });
  door(b, face('x', ox + oww / 2, 1), oz + od * 0.25, G, 0.2, 0.3);
  windows(b, face('x', ox + oww / 2, 1), [oz - od * 0.15], G + 0.22, 0.18, 0.12, { lit: true });
  parapet(b, oww, od, ox, G + 0.46, oz, PAL.CONCRETE, 0.04, 0.035);
  acUnit(b, ox, G + 0.46, oz - od * 0.15);
  // Mo'rilar: halqalar, qizil-oq uchi, narvon; quvur angarga
  for (const [x, z] of [[hx + hw * 0.3, hz - hd * 0.5 + 0.18], [hx + hw * 0.44, hz - hd * 0.5 + 0.18]]) {
    b.cyl(0.1, 0.13, 1.3, PAL.CONCRETE, x, G, z, 16);
    for (let i = 1; i <= 4; i++) b.cyl(0.13 - i * 0.006, 0.13 - i * 0.006, 0.02, PAL.FRAME, x, G + i * 0.25, z, 16, { shade: 0 });
    b.cyl(0.103, 0.104, 0.1, PAL.LAMP_RED, x, G + 1.12, z, 16, { shade: 0 });
    b.cyl(0.101, 0.102, 0.06, PAL.WHITE, x, G + 1.04, z, 16, { shade: 0 });
    b.cyl(0.115, 0.115, 0.04, PAL.FRAME, x, G + 1.3, z, 16, { shade: 0 });
    out.emitters.push([x, G + 1.4, z]);
  }
  b.pipe([hx + hw * 0.3, G + 0.42, hz - hd * 0.5 + 0.18], [hx + hw * 0.3, G + 0.42, hz - hd * 0.5 + 0.02], 0.035, PAL.STEEL_LIGHT);
  // Kran (portal): ikki ustun, to'sin, ilmoq
  const kx = hx - hw * 0.3;
  const kz = fz + 0.42;
  for (const s of [-1, 1]) {
    b.box(0.05, 0.85, 0.05, PAL.WARN, kx + s * 0.55, G, kz, { shade: 0.02 });
    b.box(0.12, 0.03, 0.12, PAL.FRAME, kx + s * 0.55, G, kz, { shade: 0 });
  }
  b.box(1.2, 0.06, 0.06, PAL.WARN, kx, G + 0.85, kz, { shade: 0.02 });
  hazard(b, kx - 0.6, kx + 0.6, G + 0.85, kz + 0.035, 'x', 0.01, 0.06);
  b.box(0.08, 0.06, 0.08, PAL.FRAME, kx + 0.15, G + 0.79, kz, { shade: 0 });
  b.box(0.008, 0.36, 0.008, PAL.FRAME, kx + 0.15, G + 0.43, kz, { shade: 0 });
  b.box(0.06, 0.04, 0.03, PAL.WARN, kx + 0.15, G + 0.4, kz, { shade: 0 });
  // Maydoncha: asfalt, chiziq, yashik va bochkalar
  apron(b, hw * 0.7, 0.5, dx, fz + 0.3);
  hazard(b, dx - dw / 2, dx + dw / 2, G + 0.013, fz + 0.06);
  for (const [x, z] of [[0.42, 0.36], [0.36, 0.41]]) crate(b, W * x, G, H * z, 0.2, x);
  for (const [x, z] of [[-0.44, 0.38], [-0.4, 0.43], [-0.45, 0.45]]) drum(b, W * x, G, H * z, PAL.RUST);
  out.height = G + 1.45;
}

/** Elektr stansiyasi: sovutish minorasi, turbina binosi, transformatorlar. */
function buildPower(b, W, H, G, team, out) {
  const R = Math.min(W, H) * 0.42;
  const tz = -H * 0.2;
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    pts.push(new THREE.Vector2(R * (0.7 + 0.34 * (2 * t - 1) ** 2) * (1 - 0.1 * t), t * 1.65));
  }
  b.add(new THREE.LatheGeometry(pts, 28), PAL.CONCRETE_LIGHT, { y: G + 0.08, z: tz, shade: 0.015 });
  // Pastki tayanch ustunchalari va halqasi (havo kiradigan joy)
  b.add(new THREE.CylinderGeometry(R * 1.04, R * 1.06, 0.08, 28), PAL.CONCRETE_DARK, { y: G + 0.04, z: tz, shade: 0.02 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    b.box(0.03, 0.09, 0.03, PAL.CONCRETE, Math.cos(a) * R * 1.0, G + 0.04, tz + Math.sin(a) * R * 1.0, { ry: -a, shade: 0 });
  }
  b.add(new THREE.TorusGeometry(R * 0.705 * 0.9 + 0.012, 0.025, 5, 28), PAL.CONCRETE, { y: G + 1.73, z: tz, rx: Math.PI / 2, shade: 0 });
  b.add(new THREE.CylinderGeometry(R * 0.6, R * 0.6, 0.02, 24), PAL.FRAME, { y: G + 1.68, z: tz, shade: 0 });
  b.add(new THREE.CylinderGeometry(R * 0.995, R * 1.0, 0.1, 28, 1, true), team, { y: G + 0.52, z: tz, shade: 0 });
  b.add(new THREE.CylinderGeometry(R * 0.79, R * 0.8, 0.05, 28, 1, true), PAL.LAMP_RED, { y: G + 1.5, z: tz, shade: 0 });
  out.emitters.push([0, G + 1.8, tz]);
  // Turbina binosi
  const bz = H * 0.3;
  const bd = H * 0.26;
  const bw = W * 0.86;
  b.rbox(bw, 0.46, bd, PAL.PANEL, 0, G, bz, { radius: 0.03 });
  b.box(bw + 0.02, 0.05, bd + 0.02, team, 0, G + 0.38, bz, { shade: 0 });
  parapet(b, bw, bd, 0, G + 0.46, bz, PAL.CONCRETE, 0.04, 0.035);
  const front = face('z', bz + bd / 2, 1);
  panelLines(b, front, -bw / 2, bw / 2, G, 0.38, 0.16, PAL.PANEL_DARK);
  windows(b, front, [-bw * 0.3, bw * 0.3], G + 0.22, 0.16, 0.1, { lit: true });
  door(b, front, 0, G, 0.22, 0.3);
  // Tomda: turbina korpusi, ventilyator; quvurlar minoraga
  b.add(new THREE.CylinderGeometry(0.13, 0.13, bw * 0.5, 16), PAL.STEEL_LIGHT, { x: -bw * 0.12, y: G + 0.6, z: bz, rz: Math.PI / 2, shade: 0.02 });
  for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.145, 0.145, 0.025, 16), PAL.FRAME, { x: -bw * 0.12 + s * bw * 0.22, y: G + 0.6, z: bz, rz: Math.PI / 2, shade: 0 });
  vent(b, bw * 0.3, G + 0.46, bz, 0.14);
  for (const s of [-1, 1]) {
    const x = s * W * 0.22;
    b.pipe([x, G + 0.32, bz - bd / 2], [x, G + 0.32, tz + R * 0.85], 0.04, PAL.STEEL_LIGHT);
    b.cyl(0.055, 0.055, 0.02, PAL.FRAME, x, G + 0.32, bz - bd / 2 - 0.02, 12, { rx: Math.PI / 2, shade: 0 });
    b.box(0.03, 0.3, 0.03, PAL.STEEL, x, G, (bz - bd / 2 + tz + R) / 2, { shade: 0 });
  }
  // Transformatorlar: quti, qovurg'a, chinni izolyatorlar; ogohlantirish lavhasi
  const yz = H * 0.46;
  for (const s of [-1, 1]) {
    const x = s * W * 0.24;
    b.rbox(0.26, 0.2, 0.12, PAL.STEEL, x, G, yz, { radius: 0.015 });
    for (let i = -2; i <= 2; i++) b.box(0.012, 0.16, 0.14, PAL.FRAME, x + i * 0.045, G + 0.02, yz, { shade: 0 });
    for (const dx of [-0.07, 0, 0.07]) {
      for (let k = 0; k < 3; k++) b.cyl(0.018, 0.018, 0.018, PAL.WHITE, x + dx, G + 0.2 + k * 0.024, yz, 8, { shade: 0 });
    }
  }
  b.box(0.1, 0.08, 0.012, PAL.WARN, 0, G + 0.08, yz + 0.04, { shade: 0 });
  b.box(0.04, 0.03, 0.014, PAL.STRIPE, 0, G + 0.105, yz + 0.04, { shade: 0 });
  lamp(b, -W * 0.44, G, bz - bd * 0.7, 0.5, 0);
  out.height = G + 1.85;
}

/** Ta'minot markazi: ombor (qiya tom), ko'tariladigan darvozalar, yuklash rampasi, konteyner, forklift. */
function buildSupply(b, W, H, G, team, out) {
  const bw = W * 0.84;
  const bd = H * 0.48;
  const bz = -H * 0.2;
  const wallH = 0.56;
  const fz = bz + bd / 2;
  b.rbox(bw, wallH, bd, PAL.PANEL, 0, G, bz, { radius: 0.03 });
  gable(b, bw + 0.08, bd + 0.1, 0.24, PAL.ROOF, 0, G + wallH, bz);
  const slope = Math.atan2(0.24, (bd + 0.1) / 2);
  for (let i = 0; i < 9; i++) {
    for (const s of [-1, 1]) {
      b.box(0.012, 0.012, (bd + 0.1) / 2 / Math.cos(slope), PAL.ROOF_DARK, -bw / 2 + 0.05 + (i * (bw - 0.1)) / 8, G + wallH + 0.12, bz + s * (bd + 0.1) / 4, { rx: s * slope, shade: 0 });
    }
  }
  b.box(bw + 0.03, 0.06, bd + 0.03, team, 0, G + wallH - 0.09, bz, { shade: 0 });
  const front = face('z', fz, 1);
  // Yuklash rampasi: beton supa, sariq bamperlar
  b.rbox(bw, 0.16, 0.26, PAL.CONCRETE_LIGHT, 0, G, fz + 0.13, { radius: 0.02 });
  hazard(b, -bw / 2, bw / 2, G + 0.16, fz + 0.25, 'x', 0.02, 0.008);
  for (let i = -1; i <= 1; i++) {
    const u = i * bw * 0.31;
    faceBox(b, front, u, G + 0.16, 0.42, 0.34, 0.025, PAL.FRAME, 0, { shade: 0 });
    faceBox(b, front, u, G + 0.16, 0.36, 0.31, 0.012, PAL.DOOR_LIGHT, 0.025, { shade: 0.02 });
    for (let k = 1; k < 7; k++) faceBox(b, front, u, G + 0.16 + k * 0.044, 0.36, 0.008, 0.008, PAL.FRAME, 0.037, { shade: 0 });
    faceBox(b, front, u, G + 0.54, 0.08, 0.035, 0.05, PAL.LAMP, 0, { shade: 0 });
    for (const s of [-1, 1]) b.rbox(0.05, 0.08, 0.04, PAL.FRAME, u + s * 0.16, G + 0.06, fz + 0.28, { radius: 0.01 });
  }
  teamPlate(b, face('x', bw / 2, 1), bz, G + 0.25, 0.22, team);
  door(b, face('x', -bw / 2, -1), bz + bd * 0.2, G, 0.2, 0.32);
  // Konteyner: qovurg'ali devor, davlat chizig'i
  const cx = -W * 0.26;
  const cz = H * 0.36;
  b.rbox(0.9, 0.34, 0.34, PAL.CONTAINER, cx, G, cz, { radius: 0.015 });
  for (let i = -6; i <= 6; i++) b.box(0.02, 0.3, 0.355, PAL.CONTAINER_DARK, cx + i * 0.065, G + 0.02, cz, { shade: 0 });
  b.box(0.91, 0.04, 0.35, team, cx, G + 0.26, cz, { shade: 0 });
  for (const s of [-1, 1]) b.box(0.012, 0.3, 0.012, PAL.FRAME, cx + 0.455, G + 0.02, cz + s * 0.06, { shade: 0 });
  // Yashik va bochkalar (paddonda), forklift
  b.box(0.5, 0.03, 0.26, PAL.CRATE_DARK, W * 0.2, G, H * 0.37, { shade: 0.03 });
  for (let i = 0; i < 4; i++) crate(b, W * 0.12 + (i % 2) * 0.22, G + 0.03 + Math.floor(i / 2) * 0.17, H * 0.37, 0.2, i * 0.15);
  for (const [x, z] of [[0.43, 0.26], [0.44, 0.35]]) drum(b, W * x, G, H * z);
  const fx = W * 0.02;
  const fzz = H * 0.42;
  b.rbox(0.22, 0.1, 0.13, PAL.WARN, fx, G + 0.03, fzz, { radius: 0.02 });
  b.box(0.1, 0.12, 0.12, PAL.FRAME, fx - 0.04, G + 0.13, fzz, { shade: 0 });
  b.box(0.012, 0.22, 0.012, PAL.FRAME, fx + 0.12, G + 0.03, fzz - 0.04, { shade: 0 });
  b.box(0.012, 0.22, 0.012, PAL.FRAME, fx + 0.12, G + 0.03, fzz + 0.04, { shade: 0 });
  b.box(0.12, 0.01, 0.1, PAL.STEEL, fx + 0.18, G + 0.05, fzz, { shade: 0 });
  for (const s of [-1, 1]) for (const dx of [-0.07, 0.07]) b.wheel(0.03, 0.02, fx + dx, G + 0.03, fzz + s * 0.07);
  lamp(b, W * 0.44, G, H * 0.15, 0.5, Math.PI);
  out.height = G + wallH + 0.35;
}

/** Mudofaa minorasi: bunker (sakkiz qirrali) yoki platforma; qurol alohida (nishonga buriladi). */
function buildTower(b, W, H, G, team, out, look) {
  const tb = new Builder(91);
  if (look === 'platforma') {
    const L = 0.62;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.cyl(0.035, 0.045, L, PAL.STEEL, sx * W * 0.32, G, sz * H * 0.32, 8);
      b.rbox(0.12, 0.04, 0.12, PAL.CONCRETE_LIGHT, sx * W * 0.32, G, sz * H * 0.32, { radius: 0.01 });
    }
    // X shaklidagi tirgaklar
    for (const s of [-1, 1]) {
      b.pipe([-W * 0.32, G + 0.05, s * H * 0.32], [W * 0.32, G + L - 0.05, s * H * 0.32], 0.012, PAL.STEEL_LIGHT);
      b.pipe([W * 0.32, G + 0.05, s * H * 0.32], [-W * 0.32, G + L - 0.05, s * H * 0.32], 0.012, PAL.STEEL_LIGHT);
      b.pipe([s * W * 0.32, G + 0.05, -H * 0.32], [s * W * 0.32, G + L - 0.05, H * 0.32], 0.012, PAL.STEEL_LIGHT);
    }
    const dk = G + L;
    b.rbox(W * 0.8, 0.07, H * 0.8, PAL.STEEL, 0, dk, 0, { radius: 0.015 });
    for (let i = -4; i <= 4; i++) b.box(W * 0.78, 0.006, 0.012, PAL.FRAME, 0, dk + 0.07, i * H * 0.085, { shade: 0 });
    b.box(W * 0.82, 0.05, H * 0.82, team, 0, dk - 0.05, 0, { shade: 0 });
    hazard(b, -W * 0.4, W * 0.4, dk - 0.002, H * 0.41, 'x', 0.012, 0.05);
    railRect(b, -W * 0.38, W * 0.38, -H * 0.38, H * 0.38, dk + 0.07, 0.15);
    ladder(b, face('z', H * 0.32, 1), W * 0.12, G, L);
    tb.cyl(0.24, 0.27, 0.1, PAL.STEEL, 0, 0, 0, 16);
    tb.rbox(0.42, 0.17, 0.36, PAL.STEEL_LIGHT, 0.02, 0.09, 0, { radius: 0.035 });
    tb.box(0.44, 0.03, 0.37, team, 0.02, 0.2, 0, { shade: 0 });
    tb.rbox(0.12, 0.08, 0.1, PAL.FRAME, -0.08, 0.26, 0.1, { radius: 0.015 });
    tb.box(0.02, 0.04, 0.06, PAL.GLASS, -0.015, 0.28, 0.1, { shade: 0 });
    tb.rbox(0.1, 0.12, 0.3, PAL.STEEL, 0.24, 0.11, 0, { radius: 0.02 });
    for (const z of [-0.09, 0, 0.09]) {
      tb.barrel(0.026, 0.55, PAL.BARREL, 0.25, 0.18, z, 10);
      tb.barrel(0.036, 0.16, PAL.FRAME, 0.3, 0.18, z, 10);
      tb.barrel(0.032, 0.04, PAL.FRAME, 0.76, 0.18, z, 10);
    }
    out.pivot = [0, dk + 0.08, 0];
    out.muzzle = [0.82, 0.18, 0];
    out.height = dk + 0.5;
  } else {
    const r0 = W * 0.42;
    const bh = 0.46;
    b.add(new THREE.CylinderGeometry(r0 * 0.9, r0, bh, 8), PAL.CONCRETE, { y: G + bh / 2, ry: Math.PI / 8, shade: 0.03 });
    b.add(new THREE.CylinderGeometry(r0 * 0.78, r0 * 0.9, 0.08, 8), PAL.CONCRETE_LIGHT, { y: G + bh + 0.04, ry: Math.PI / 8, shade: 0.03 });
    b.add(new THREE.CylinderGeometry(r0 * 0.955, r0 * 0.965, 0.06, 8), team, { y: G + bh - 0.12, ry: Math.PI / 8, shade: 0 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      const rr = r0 * 0.955;
      b.box(0.012, bh - 0.16, 0.012, PAL.CONCRETE_DARK, Math.cos(a) * rr, G + 0.02, Math.sin(a) * rr, { shade: 0 });
    }
    // O'q teshiklari: old va yonlarda, ramkali
    for (const a of [Math.PI / 2, Math.PI / 2 + 0.8, Math.PI / 2 - 0.8]) {
      const rr = r0 * 0.94;
      b.box(0.24, 0.07, 0.05, PAL.FRAME, Math.cos(a) * rr, G + 0.2, Math.sin(a) * rr, { ry: -a + Math.PI / 2, shade: 0 });
      b.box(0.28, 0.02, 0.07, PAL.CONCRETE_LIGHT, Math.cos(a) * (rr + 0.01), G + 0.18, Math.sin(a) * (rr + 0.01), { ry: -a + Math.PI / 2, shade: 0 });
    }
    ladder(b, face('x', -r0 * 0.93, -1), -0.1, G, bh);
    sandbags(b, -W * 0.44, W * 0.44, H * 0.47, 1);
    b.rbox(0.16, 0.07, 0.1, PAL.AMMO, W * 0.36, G, H * 0.3, { ry: 0.5, radius: 0.012 });
    tb.cyl(0.27, 0.3, 0.08, PAL.FRAME, 0, 0, 0, 16);
    tb.rbox(0.48, 0.2, 0.42, PAL.STEEL, 0, 0.07, 0, { radius: 0.05 });
    tb.rbox(0.2, 0.16, 0.36, PAL.STEEL_LIGHT, 0.27, 0.09, 0, { rz: -0.35, radius: 0.03 });
    tb.box(0.5, 0.03, 0.43, team, 0, 0.21, 0, { shade: 0 });
    tb.cyl(0.07, 0.08, 0.05, PAL.STEEL_LIGHT, -0.1, 0.27, -0.08, 10);
    tb.rbox(0.08, 0.06, 0.06, PAL.FRAME, -0.06, 0.27, 0.12, { radius: 0.01 });
    tb.box(0.02, 0.03, 0.04, PAL.GLASS, -0.02, 0.29, 0.12, { shade: 0 });
    for (const z of [-0.08, 0.08]) {
      tb.barrel(0.034, 0.62, PAL.BARREL, 0.24, 0.19, z, 10);
      tb.barrel(0.046, 0.08, PAL.FRAME, 0.8, 0.19, z, 10);
    }
    out.pivot = [0, G + bh + 0.08, 0];
    out.muzzle = [0.88, 0.19, 0];
    out.height = G + bh + 0.45;
  }
  out.turret = tb.build();
}

/** Devor bloki: beton, qopqog'i, chok va ko'tarish halqalari; qo'shni bloklar yaxlit devor bo'lib ko'rinadi. */
function buildWall(b, team, out) {
  // Pastki keng tovon, qiya tanasi, ustki qopqoq — haqiqiy beton to'siq shakli
  b.rbox(0.98, 0.1, 0.98, PAL.CONCRETE_DARK, 0, 0, 0, { radius: 0.03, shade: 0.02 });
  b.rbox(0.94, 0.36, 0.94, PAL.CONCRETE, 0, 0.1, 0, { radius: 0.04, shade: 0.02 });
  b.rbox(0.9, 0.06, 0.9, PAL.CONCRETE_LIGHT, 0, 0.46, 0, { radius: 0.025 });
  b.box(0.95, 0.04, 0.95, team, 0, 0.36, 0, { shade: 0 });
  for (const s of [-1, 1]) {
    // Har yuzda: o'rtadagi chok, pastda kir chizig'i, ikki armatura teshigi
    b.box(0.012, 0.24, 0.95, PAL.CONCRETE_DARK, s * 0.235, 0.11, 0, { shade: 0 });
    b.box(0.95, 0.24, 0.012, PAL.CONCRETE_DARK, 0, 0.11, s * 0.235, { shade: 0 });
    b.box(0.955, 0.035, 0.955, PAL.DIRT, 0, 0.1, 0, { shade: 0 });
    for (const t of [-1, 1]) {
      b.cyl(0.018, 0.018, 0.01, PAL.FRAME, t * 0.3, 0.26, s * 0.474, 8, { rx: Math.PI / 2, shade: 0 });
      b.cyl(0.018, 0.018, 0.01, PAL.FRAME, s * 0.474, 0.26, t * 0.3, 8, { rz: Math.PI / 2, shade: 0 });
    }
    b.add(new THREE.TorusGeometry(0.035, 0.01, 5, 12), PAL.STEEL_LIGHT, { x: s * 0.22, y: 0.555, z: 0, shade: 0 });
  }
  out.height = 0.62;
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
