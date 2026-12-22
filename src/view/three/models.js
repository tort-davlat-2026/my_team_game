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
import { PAL, STYLE3D } from './style3d.js';

const TAU = Math.PI * 2;

/** Barqaror "tasodif" 0..1 (geometriya har safar bir xil chiqsin). */
function rnd(a, b = 0) {
  let h = (a * 374761393) ^ (b * 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Bo'laklardan bitta geometriya yig'uvchi. */
export class Builder {
  /**
   * @param {number} seed
   * @param {'hi'|'lo'} lod — 'lo' (kamera uzoqda): mayda detallar (LOD_MIN_SIZE dan kichik) tashlanadi,
   *   fask oddiy qutiga, silindr qirralari kamroq — ko'p birlikda FPS saqlanadi
   */
  constructor(seed = 1, lod = 'hi') {
    this.parts = [];
    this.seed = seed;
    this.lo = lod === 'lo';
  }

  /** Silindr qirralari soni (lo da kamroq). */
  segs(n) {
    return this.lo ? Math.min(n, 6) : n;
  }

  /**
   * Geometriyani qo'shadi.
   * @param {THREE.BufferGeometry} geo
   * @param {number} color 0xRRGGBB
   * @param {{x?:number,y?:number,z?:number,rx?:number,ry?:number,rz?:number,sx?:number,sy?:number,sz?:number,shade?:number}} t
   */
  add(geo, color, t = {}) {
    if (this.lo) {
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      const k = Math.max(Math.abs(t.sx ?? 1), Math.abs(t.sy ?? 1), Math.abs(t.sz ?? 1));
      if (Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) * k < STYLE3D.LOD_MIN_SIZE) return this;
    }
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

  /** Qirrasi yumshoq quti (fask): y — pastki tomoni; r.radius — fask o'lchami, r.seg — silliqlik (1 — yengil, texnika uchun). */
  rbox(w, h, d, color, x = 0, y = 0, z = 0, r = {}) {
    if (this.lo) return this.box(w, h, d, color, x, y, z, r);
    const rad = Math.min(r.radius ?? 0.035, w / 2.2, h / 2.2, d / 2.2);
    return this.add(new RoundedBoxGeometry(w, h, d, r.seg ?? 2, rad), color, { x, y: y + h / 2, z, ...r });
  }

  /** Quvur: a nuqtadan b nuqtagacha ([x, y, z]). */
  pipe(a, bb, r, color, seg = 10) {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...bb);
    const g = new THREE.CylinderGeometry(r, r, va.distanceTo(vb), this.segs(seg));
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()));
    const m = va.add(vb).multiplyScalar(0.5);
    return this.add(g, color, { x: m.x, y: m.y, z: m.z, shade: 0.02 });
  }

  /** Silindr (tik): y — pastki tomoni. */
  cyl(rTop, rBot, h, color, x = 0, y = 0, z = 0, seg = 10, r = {}) {
    return this.add(new THREE.CylinderGeometry(rTop, rBot, h, this.segs(seg)), color, { x, y: y + h / 2, z, ...r });
  }

  /** Stvol: +x bo'ylab, (x0 dan x0+len gacha), markaz balandligi y. */
  barrel(r, len, color, x0, y, z, seg = 8, rz = 0) {
    const g = new THREE.CylinderGeometry(r, r, len, this.segs(seg));
    g.rotateZ(-Math.PI / 2);
    g.translate(len / 2, 0, 0);
    return this.add(g, color, { x: x0, y, z, rz, shade: 0.04 });
  }

  /** G'ildirak: z o'qi bo'ylab. */
  wheel(r, wdt, x, y, z) {
    const g = new THREE.CylinderGeometry(r, r, wdt, this.segs(10));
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
// Texnika — mayda detallar bilan (skill: oyin-dizayni, 15-bo'lim). 240 birlik bir vaqtda bo'lishi mumkin:
// yirik qismlar yengil faskli (rbox seg 1), mayda qismlar oddiy quti — FPS saqlanadi.
// ---------------------------------------------------------------------------

/** Rangni qoraytirish/ochish (k < 1 — to'qroq). */
function tone(color, k) {
  return new THREE.Color(color).multiplyScalar(k).getHex();
}

const U1 = { seg: 1 }; // texnika uchun yengil fask

/** Yon tomondan ko'rinadigan g'ildirak gupchagi (z o'qi bo'ylab). */
function hub(b, r, x, y, z, color = PAL.STEEL) {
  const g = new THREE.CylinderGeometry(r, r, 0.01, 8);
  g.rotateX(Math.PI / 2);
  b.add(g, color, { x, y, z, shade: 0 });
}

/** Gusenitsali korpus. s — o'lcham ko'paytuvchisi. */
function trackedHull(b, s, camo, team, { skirts = true } = {}) {
  const L = 0.86 * s;
  const W = 0.56 * s;
  const tw = 0.15 * s;
  const tz = W / 2 - tw / 2;
  const dark = tone(camo, 0.72);
  for (const side of [-1, 1]) {
    // Gusenitsa: tasma, oldida yetaklovchi va orqada yo'naltiruvchi g'ildirak, ustida traklar
    b.rbox(L * 0.86, 0.15 * s, tw, PAL.TRACK, 0, 0.015 * s, side * tz, { ...U1, radius: 0.04 * s, shade: 0.02 });
    for (const x of [L * 0.43, -L * 0.43]) b.wheel(0.068 * s, tw * 0.9, x, 0.1 * s, side * tz);
    for (let i = 0; i < 10; i++) b.box(0.022 * s, 0.01 * s, tw * 1.03, PAL.TRACK_LIGHT, -L * 0.4 + (i * L * 0.8) / 9, 0.163 * s, side * tz, { shade: 0 });
    // Yo'l g'ildiraklari va gupchaklar
    for (let i = 0; i < 5; i++) {
      const x = (-0.3 + i * 0.15) * s;
      b.wheel(0.058 * s, 0.03 * s, x, 0.072 * s, side * (W / 2 + 0.004 * s));
      hub(b, 0.024 * s, x, 0.072 * s, side * (W / 2 + 0.021 * s));
    }
    if (skirts) {
      b.rbox(L * 0.94, 0.075 * s, 0.022 * s, camo, 0, 0.112 * s, side * (W / 2 + 0.03 * s), { ...U1, radius: 0.008 * s });
      b.box(L * 0.34, 0.018 * s, 0.004 * s, team, -L * 0.2, 0.15 * s, side * (W / 2 + 0.043 * s), { shade: 0 });
      for (let i = 0; i < 4; i++) b.box(0.006 * s, 0.07 * s, 0.004 * s, dark, -L * 0.36 + i * L * 0.24, 0.115 * s, side * (W / 2 + 0.042 * s), { shade: 0 });
    } else {
      b.box(L * 0.92, 0.012 * s, tw * 1.08, dark, 0, 0.175 * s, side * tz, { shade: 0.02 });
    }
  }
  // Korpus: pastki qism, ustki plita, old qiya zirh
  b.rbox(L * 0.9, 0.13 * s, W - 0.05 * s, camo, -0.01 * s, 0.1 * s, 0, { ...U1, radius: 0.02 * s });
  b.rbox(L * 0.62, 0.035 * s, W - 0.03 * s, camo, -0.1 * s, 0.225 * s, 0, { ...U1, radius: 0.01 * s });
  b.rbox(0.22 * s, 0.04 * s, W - 0.08 * s, camo, L * 0.35, 0.165 * s, 0, { ...U1, rz: -0.42, radius: 0.01 * s });
  // Faralar, zaxira traklar, shatakka olish ilgaklari
  for (const side of [-1, 1]) {
    b.box(0.025 * s, 0.03 * s, 0.045 * s, PAL.FRAME, L * 0.46, 0.2 * s, side * W * 0.36, { shade: 0 });
    b.box(0.006 * s, 0.02 * s, 0.032 * s, PAL.LAMP, L * 0.475, 0.205 * s, side * W * 0.36, { shade: 0 });
    b.box(0.03 * s, 0.02 * s, 0.02 * s, PAL.FRAME, L * 0.46, 0.12 * s, side * W * 0.22, { shade: 0 });
  }
  for (let i = -1; i <= 1; i++) b.box(0.045 * s, 0.012 * s, 0.1 * s, PAL.TRACK, L * 0.34, 0.205 * s, i * 0.12 * s, { rz: -0.42, shade: 0 });
  // Orqa: dvigatel panjarasi, chiqarish quvurlari, yoqilg'i bochkalari, davlat chizig'i
  for (let i = 0; i < 5; i++) b.box(0.012 * s, 0.006 * s, W * 0.5, PAL.FRAME, -L * 0.26 - i * 0.03 * s, 0.26 * s, 0, { shade: 0 });
  for (const side of [-1, 1]) {
    b.barrel(0.018 * s, 0.05 * s, PAL.STEEL, -L * 0.5, 0.17 * s, side * W * 0.24, 6);
    const drumG = new THREE.CylinderGeometry(0.035 * s, 0.035 * s, 0.11 * s, 8);
    drumG.rotateX(Math.PI / 2);
    b.add(drumG, tone(camo, 0.85), { x: -L * 0.42, y: 0.27 * s, z: side * W * 0.24 });
  }
  b.box(0.01 * s, 0.025 * s, W * 0.7, team, -L * 0.46, 0.19 * s, 0, { shade: 0 });
  b.box(0.12 * s, 0.05 * s, 0.07 * s, PAL.STEEL, -0.18 * s, 0.26 * s, W * 0.36, { shade: 0.02 });
  return { top: 0.26 * s, len: L };
}

/** G'ildirakli (yuk mashinasi) shassi: rama, 6 g'ildirak qanotlari bilan, kabina, fara, oyna, bak. */
function truckChassis(b, s, camo, { cabColor = camo } = {}) {
  const L = 0.95 * s;
  const W = 0.46 * s;
  const dark = tone(camo, 0.72);
  b.box(L, 0.06 * s, W * 0.5, PAL.FRAME, 0, 0.1 * s, 0, { shade: 0.02 });
  for (const x of [0.32, -0.1, -0.3]) {
    for (const side of [-1, 1]) {
      b.wheel(0.09 * s, 0.08 * s, x * s, 0.09 * s, side * W * 0.44);
      hub(b, 0.04 * s, x * s, 0.09 * s, side * (W * 0.44 + 0.042 * s), PAL.STEEL_LIGHT);
    }
    // Qanot (loy to'sqich)
    if (x > 0) for (const side of [-1, 1]) b.box(0.22 * s, 0.015 * s, 0.1 * s, dark, x * s, 0.19 * s, side * W * 0.44, { shade: 0 });
  }
  // Kabina: yumshoq qirra, old oyna ramka bilan, yon oynalar, tomida chiroq, ko'zgular
  b.rbox(0.25 * s, 0.24 * s, W, cabColor, 0.33 * s, 0.15 * s, 0, { ...U1, radius: 0.025 * s });
  b.rbox(0.1 * s, 0.09 * s, W * 0.98, cabColor, 0.44 * s, 0.13 * s, 0, { ...U1, radius: 0.015 * s }); // kapot
  b.box(0.012 * s, 0.09 * s, W * 0.84, PAL.GLASS, 0.455 * s, 0.26 * s, 0, { rz: 0.25, shade: 0 });
  b.box(0.012 * s, 0.1 * s, 0.012 * s, PAL.FRAME, 0.458 * s, 0.255 * s, 0, { rz: 0.25, shade: 0 });
  for (const side of [-1, 1]) {
    b.box(0.12 * s, 0.07 * s, 0.006 * s, PAL.GLASS, 0.34 * s, 0.27 * s, side * (W / 2 + 0.002 * s), { shade: 0 });
    b.box(0.012 * s, 0.05 * s, 0.03 * s, PAL.FRAME, 0.43 * s, 0.3 * s, side * (W / 2 + 0.02 * s), { shade: 0 }); // ko'zgu
    b.box(0.01 * s, 0.03 * s, 0.05 * s, PAL.LAMP, 0.495 * s, 0.17 * s, side * W * 0.34, { shade: 0 }); // fara
    b.box(0.08 * s, 0.012 * s, 0.05 * s, PAL.FRAME, 0.27 * s, 0.13 * s, side * (W / 2 + 0.02 * s), { shade: 0 }); // zinapoya
  }
  for (let i = -2; i <= 2; i++) b.box(0.006 * s, 0.05 * s, 0.012 * s, PAL.FRAME, 0.493 * s, 0.15 * s, i * 0.03 * s, { shade: 0 }); // panjara
  b.box(0.05 * s, 0.045 * s, W * 0.96, PAL.FRAME, 0.49 * s, 0.1 * s, 0, { shade: 0 }); // bamper
  // Yoqilg'i baki va chiqarish quvuri
  const tank = new THREE.CylinderGeometry(0.04 * s, 0.04 * s, 0.14 * s, 8);
  tank.rotateZ(Math.PI / 2);
  b.add(tank, PAL.STEEL, { x: 0.1 * s, y: 0.12 * s, z: -W * 0.36 });
  b.cyl(0.012 * s, 0.012 * s, 0.2 * s, PAL.FRAME, 0.2 * s, 0.2 * s, W * 0.46, 6);
  return { deckY: 0.17 * s, deckX0: -0.46 * s, deckX1: 0.2 * s, W };
}

/** Minora (tank) — pivot (0,0,0), +x — stvol yo'nalishi. */
function tankTurret(b, s, camo, team, { barrels = 1, barrelR = 0.03, barrelLen = 0.5, big = false } = {}) {
  const tw = (big ? 0.5 : 0.4) * s;
  const td = (big ? 0.42 : 0.34) * s;
  const th = (big ? 0.15 : 0.12) * s;
  const dark = tone(camo, 0.8);
  b.rbox(tw, th, td, camo, 0, 0, 0, { ...U1, radius: 0.02 * s });
  // Qiya old "yonoqlar" va niqob (mantlet)
  for (const side of [-1, 1]) b.rbox(0.13 * s, th * 0.85, td * 0.42, camo, tw * 0.45, 0, side * td * 0.24, { ...U1, ry: -side * 0.35, radius: 0.012 * s });
  b.rbox(0.07 * s, th * 0.7, 0.12 * s, dark, tw * 0.56, th * 0.15, 0, { ...U1, radius: 0.012 * s });
  if (big) {
    // Qo'shimcha zirh bloklari (reaktiv zirh)
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) b.box(0.05 * s, 0.04 * s, 0.05 * s, dark, tw * 0.5, th * 0.75, side * (0.08 + i * 0.055) * s, { shade: 0 });
  }
  for (const side of [-1, 1]) {
    b.box(tw * 0.7, 0.014 * s, 0.006 * s, team, -0.02 * s, th * 0.55, side * (td / 2 + 0.003 * s), { shade: 0 });
    // Tutun granatasi otgichlari
    for (let i = 0; i < 3; i++) b.barrel(0.011 * s, 0.04 * s, PAL.FRAME, tw * 0.15 - i * 0.025 * s, th * 0.7, side * (td / 2 + 0.01 * s), 6, 0.5);
  }
  // Komandir minorachasi: periskoplar, lyuk, pulemyot
  b.cyl(0.055 * s, 0.06 * s, 0.045 * s, camo, -0.06 * s, th, -0.07 * s, 10);
  b.cyl(0.042 * s, 0.042 * s, 0.012 * s, dark, -0.06 * s, th + 0.045 * s, -0.07 * s, 10, { shade: 0 });
  for (const a of [0, 1.2, -1.2]) b.box(0.012 * s, 0.014 * s, 0.022 * s, PAL.GLASS, -0.06 * s + Math.cos(a) * 0.055 * s, th + 0.02 * s, -0.07 * s + Math.sin(a) * 0.055 * s, { ry: -a, shade: 0 });
  b.barrel(0.007 * s, 0.14 * s, PAL.FRAME, -0.02 * s, th + 0.07 * s, -0.07 * s, 5);
  b.box(0.02 * s, 0.03 * s, 0.01 * s, PAL.FRAME, -0.03 * s, th + 0.045 * s, -0.07 * s, { shade: 0 });
  b.cyl(0.035 * s, 0.035 * s, 0.012 * s, dark, -0.06 * s, th, 0.08 * s, 10, { shade: 0 }); // o'qchi lyuki
  // Antenna va orqa savat (ichida yashik)
  b.cyl(0.004 * s, 0.005 * s, 0.32 * s, PAL.FRAME, -tw * 0.4, th, 0.11 * s, 4);
  b.rbox(0.09 * s, 0.06 * s, td * 0.86, PAL.FRAME, -tw * 0.58, 0.02 * s, 0, { ...U1, radius: 0.008 * s, shade: 0 });
  b.box(0.07 * s, 0.05 * s, 0.08 * s, PAL.SANDBAG, -tw * 0.58, 0.05 * s, -0.06 * s, { shade: 0.05 });
  b.box(0.06 * s, 0.04 * s, 0.07 * s, PAL.AMMO, -tw * 0.58, 0.05 * s, 0.07 * s, { shade: 0.05 });
  // Stvol: termo-g'ilof, ejektor, dulo tormozi
  const y = th * 0.5;
  const gap = barrels > 1 ? 0.055 * s : 0;
  const x0 = tw * 0.55;
  const muzzleX = x0 + barrelLen * s;
  for (let i = 0; i < barrels; i++) {
    const z = barrels > 1 ? (i === 0 ? -gap : gap) : 0;
    b.barrel(barrelR * s, barrelLen * s, PAL.BARREL, x0, y, z, 10);
    b.barrel(barrelR * 1.25 * s, barrelLen * 0.35 * s, dark, x0 + 0.03 * s, y, z, 10); // termo-g'ilof
    b.barrel(barrelR * 1.6 * s, 0.07 * s, PAL.BARREL, x0 + barrelLen * 0.5 * s, y, z, 10); // ejektor
    b.barrel(barrelR * 1.5 * s, 0.06 * s, PAL.FRAME, muzzleX - 0.05 * s, y, z, 8); // dulo tormozi
  }
  return { muzzle: [muzzleX + 0.02 * s, y, 0] };
}

/** Raketa bloki (minora o'rnida): ramka, ko'taruvchi silindr, naychalar halqali og'iz bilan. */
function rocketPod(b, s, camo, team, { big = false } = {}) {
  const k = big ? 1.25 : 1;
  b.cyl(0.13 * s * k, 0.14 * s * k, 0.05 * s, PAL.FRAME, 0, 0, 0, 12);
  b.rbox(0.18 * s * k, 0.06 * s, 0.2 * s * k, PAL.STEEL, -0.02 * s, 0.04 * s, 0, { ...U1, radius: 0.012 * s });
  const L = 0.5 * s * k;
  const W = 0.32 * s * k;
  const H = 0.18 * s * k;
  const tilt = 0.32;
  b.rbox(L, H, W, camo, 0.02 * s, 0.07 * s, 0, { ...U1, rz: tilt, radius: 0.015 * s });
  for (const side of [-1, 1]) {
    b.box(L * 0.8, 0.016 * s, 0.006 * s, team, 0.02 * s, 0.07 * s + H * 0.35, side * (W / 2 + 0.003 * s), { rz: tilt, shade: 0 });
    for (let i = 0; i < 3; i++) b.box(0.012 * s, H * 0.9, 0.006 * s, tone(camo, 0.75), -L * 0.3 + i * L * 0.3, 0.075 * s, side * (W / 2 + 0.004 * s), { rz: tilt, shade: 0 });
  }
  // Usti: ikki qopqoq paneli (chok bilan), mahkamlovchi tasmalar, tutqichlar, davlat belgisi
  const topY = (u) => 0.07 * s + H + Math.sin(tilt) * u; // qiya yuzadagi balandlik (u — markazdan x bo'yicha)
  const at = (u) => 0.02 * s + Math.cos(tilt) * u;
  b.box(L * 0.9, 0.006 * s, 0.01 * s, tone(camo, 0.7), at(0), topY(0) - 0.002 * s, 0, { rz: tilt, shade: 0 });
  for (const u of [-L * 0.28, L * 0.05, L * 0.32]) b.box(0.03 * s, 0.01 * s, W * 1.02, PAL.FRAME, at(u), topY(u) - 0.004 * s, 0, { rz: tilt, shade: 0 });
  for (const side of [-1, 1]) b.box(0.05 * s, 0.012 * s, 0.012 * s, PAL.STEEL_LIGHT, at(-L * 0.12), topY(-L * 0.12) + 0.002 * s, side * W * 0.25, { rz: tilt, shade: 0 });
  b.box(0.07 * s, 0.006 * s, 0.07 * s, team, at(L * 0.18), topY(L * 0.18), W * 0.25, { rz: tilt, shade: 0 });
  b.box(0.08 * s, 0.03 * s, 0.05 * s, PAL.FRAME, at(-L * 0.4), topY(-L * 0.4), -W * 0.3, { rz: tilt, shade: 0 }); // nishon qutisi
  // Ko'taruvchi gidravlika
  b.pipe([-0.1 * s, 0.04 * s, 0], [0.05 * s, 0.12 * s, 0], 0.018 * s, PAL.STEEL_LIGHT, 6);
  // Old yuzdagi naychalar: qora og'iz, halqa
  const fx = 0.02 * s + Math.cos(tilt) * L / 2;
  const fy = 0.07 * s + H / 2 + Math.sin(tilt) * L / 2;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const yy = fy + (r - 0.5) * H * 0.44;
      const zz = (c - 1) * W * 0.3;
      b.barrel(0.034 * s * k, 0.02 * s, PAL.STEEL, fx - 0.012 * s, yy, zz, 8, tilt);
      b.barrel(0.024 * s * k, 0.022 * s, PAL.FRAME, fx - 0.008 * s, yy, zz, 8, tilt);
      b.barrel(0.014 * s * k, 0.025 * s, PAL.LAMP_RED, fx - 0.01 * s, yy, zz, 6, tilt); // raketa uchi
    }
  }
  return { muzzle: [fx + 0.03 * s, fy, 0] };
}

/** Piyoda askar (masshtab 1 da quriladi, keyin kattalashtiriladi). +x — oldinga, miltiq oldinga qaragan. */
function soldier(b, camo, team) {
  const dark = tone(camo, 0.72);
  for (const z of [-0.035, 0.035]) {
    b.box(0.075, 0.04, 0.055, PAL.FRAME, 0.012, 0, z, { shade: 0 }); // etik
    b.rbox(0.058, 0.13, 0.05, camo, 0, 0.035, z, { ...U1, radius: 0.012 });
  }
  b.rbox(0.1, 0.16, 0.15, camo, 0, 0.15, 0, { ...U1, radius: 0.02 });
  b.rbox(0.116, 0.1, 0.158, dark, 0.004, 0.19, 0, { ...U1, radius: 0.016 }); // bronejilet
  for (const z of [-0.045, 0, 0.045]) b.box(0.02, 0.035, 0.035, PAL.AMMO, 0.065, 0.19, z, { shade: 0.03 }); // xaltachalar
  b.box(0.118, 0.018, 0.16, PAL.FRAME, 0, 0.16, 0, { shade: 0 }); // kamar
  // Qo'llar oldinga — miltiqni ushlab turibdi
  for (const side of [-1, 1]) {
    b.box(0.05, 0.12, 0.042, camo, 0.03, 0.17, side * 0.085, { rz: -0.95 });
    b.box(0.032, 0.03, 0.04, team, -0.005, 0.27, side * 0.086, { shade: 0 }); // yeng belgisi
    b.add(new THREE.SphereGeometry(0.018, 6, 4), PAL.SKIN, { x: 0.105, y: 0.225, z: side * 0.05, shade: 0 });
  }
  // Bosh, kaska (soyabonli), ko'zoynak
  b.add(new THREE.SphereGeometry(0.042, 10, 8), PAL.SKIN, { x: 0.005, y: 0.35, shade: 0 });
  b.add(new THREE.SphereGeometry(0.055, 10, 6, 0, TAU, 0, Math.PI / 2), camo, { y: 0.362, shade: 0.02 });
  b.cyl(0.062, 0.062, 0.008, dark, 0, 0.36, 0, 12, { shade: 0 });
  b.box(0.012, 0.012, 0.06, PAL.FRAME, 0.045, 0.385, 0, { shade: 0 });
  // Ryukzak va o'ralgan choyshab
  b.rbox(0.06, 0.11, 0.12, dark, -0.08, 0.17, 0, { ...U1, radius: 0.014 });
  const roll = new THREE.CylinderGeometry(0.024, 0.024, 0.13, 8);
  roll.rotateX(Math.PI / 2);
  b.add(roll, PAL.SANDBAG, { x: -0.08, y: 0.3, shade: 0.02 });
  // Miltiq: qo'ndoq, tana, magazin, stvol
  b.box(0.06, 0.035, 0.022, PAL.CRATE_DARK, 0.03, 0.215, 0.05, { shade: 0 });
  b.box(0.16, 0.03, 0.022, PAL.FRAME, 0.13, 0.225, 0.05, { shade: 0 });
  b.box(0.022, 0.05, 0.018, PAL.FRAME, 0.13, 0.18, 0.05, { rz: 0.2, shade: 0 });
  b.barrel(0.006, 0.08, PAL.FRAME, 0.21, 0.24, 0.05, 5);
  return { muzzle: [0.29, 0.24, 0.05], height: 0.42 };
}

/**
 * Birlik modeli.
 * @param {string} type  @param {string} look — UNIT_LOOKS nomi  @param {{camo:number, team:number}} c  @param {boolean} loaded
 * @returns {{hull: THREE.BufferGeometry, turret: THREE.BufferGeometry|null, pivot: number[], muzzle: number[], height: number}}
 */
export function unitModel(type, look, c, loaded = false, lod = 'hi') {
  const hb = new Builder(type.length * 7 + look.length, lod);
  const tb = new Builder(look.length * 13 + 3, lod);
  let turret = false;
  let pivot = [0, 0, 0];
  let muzzle = [0.3, 0.2, 0];
  let height = 0.4;
  let hullScale = 1;
  const { camo, team } = c;
  switch (type) {
    case 'rocket':
    case 'infantry': {
      // Butun tana nishonga buriladi (minora yo'q)
      hullScale = 1.15;
      const m = soldier(hb, camo, team);
      if (type === 'rocket') hb.box(0.46, 0.07, 0.07, PAL.FRAME, 0.04, 0.29, 0.095);
      muzzle = m.muzzle.map((v) => v * hullScale);
      height = m.height * hullScale;
      break;
    }
    case 'abrams':
    case 'leopard8':
    case 'armata':
    case 'k2':
    case 'tank': {
      const light = look.startsWith('yengil');
      const s = ({ abrams: 1.12, leopard8: 1.17, k2: 0.97, armata: 1.08 })[type] ?? (light ? 0.86 : 1);
      const h = trackedHull(hb, s, camo, team, { skirts: !light });
      turret = true;
      pivot = [-0.03 * s, h.top, 0];
      const modern = look === 'zamonaviy';
      muzzle = tankTurret(tb, s, camo, team, {
        barrels: look.endsWith('qosh') ? 2 : 1, barrelR: light ? 0.024 : 0.03, barrelLen: light ? 0.42 : modern ? 0.6 : 0.5,
      }).muzzle;
      if (modern) {
        // Zamonaviy asosiy tank (#79): minora yonida ponasimon zirh modullari, orqada savat, korpusda ekran
        for (const side of [-1, 1]) {
          tb.box(0.36, 0.11, 0.07, tone(camo, 0.92), 0.04, 0.1, side * 0.2, { ry: side * 0.22 });
          hb.box(0.9, 0.09, 0.05, tone(camo, 0.85), 0, h.top - 0.12, side * 0.37);
        }
        tb.box(0.16, 0.12, 0.36, PAL.FRAME, -0.3, 0.06, 0);
        tb.box(0.05, 0.06, 0.05, PAL.GLASS, 0.0, 0.22, -0.1);
      }
      if (type !== 'tank') {
        const width = type === 'armata' ? 0.13 : 0.22;
        for (const side of [-1, 1]) {
          tb.box(0.42, 0.12, 0.085, camo, 0, 0.095, side * width, { ry: side * 0.16 });
          if (type === 'leopard8') hb.box(0.88, 0.1, 0.08, PAL.FRAME, 0, 0.2, side * 0.36);
        }
        if (type === 'abrams') tb.box(0.18, 0.16, 0.48, camo, -0.32, 0.1, 0);
        if (type === 'armata') tb.box(0.2, 0.13, 0.16, PAL.FRAME, -0.1, 0.22, 0);
        if (type === 'k2') tb.box(0.4, 0.035, 0.035, PAL.FRAME, 0.13, 0.22, 0.12);
      }
      height = h.top + 0.16 * s;
      break;
    }
    case 'himars':
    case 'artillery': {
      if (look === 'gaubitsa') {
        // O'ziyurar gaubitsa (#79): gusenitsali korpus, yopiq katta minora, juda uzun stvol, dulo tormozi
        const s = 1;
        const h = trackedHull(hb, s, camo, team, { skirts: true });
        turret = true;
        pivot = [-0.12 * s, h.top, 0];
        tb.rbox(0.56 * s, 0.24 * s, 0.46 * s, camo, -0.06 * s, 0, 0, { ...U1, radius: 0.03 * s });
        tb.box(0.58 * s, 0.03 * s, 0.48 * s, team, -0.06 * s, 0.24 * s, 0);
        tb.box(0.08 * s, 0.07 * s, 0.08 * s, PAL.FRAME, -0.2 * s, 0.27 * s, 0.12 * s);
        tb.barrel(0.035 * s, 0.86 * s, PAL.BARREL, 0.2 * s, 0.13 * s, 0, 10, 0.12);
        const ex = 0.2 * s + Math.cos(0.12) * 0.82 * s;
        tb.barrel(0.05 * s, 0.08 * s, PAL.FRAME, ex, 0.13 * s + Math.sin(0.12) * 0.82 * s, 0, 8, 0.12);
        muzzle = [0.2 * s + Math.cos(0.12) * 0.9 * s, 0.13 * s + Math.sin(0.12) * 0.9 * s, 0];
        height = h.top + 0.3 * s;
      } else if (look === 'kichik') {
        const s = 0.9;
        const h = trackedHull(hb, s, camo, team, { skirts: false });
        // Orqa tayanch (soshnik) — otishda yerga tiraladi
        hb.rbox(0.05 * s, 0.14 * s, 0.4 * s, tone(camo, 0.8), -0.45 * s, 0.06 * s, 0, { ...U1, rz: 0.5, radius: 0.01 * s });
        turret = true;
        pivot = [-0.06 * s, h.top, 0];
        // Ochiq zambarak: qalqon, beshik, qaytaruvchi silindrlar, uzun stvol, dulo tormozi
        tb.rbox(0.28 * s, 0.1 * s, 0.32 * s, camo, -0.04 * s, 0, 0, { ...U1, radius: 0.015 * s });
        tb.rbox(0.03 * s, 0.15 * s, 0.36 * s, camo, 0.11 * s, 0.02 * s, 0, { ...U1, rz: -0.2, radius: 0.008 * s });
        for (const side of [-1, 1]) {
          tb.box(0.22 * s, 0.016 * s, 0.006 * s, team, -0.04 * s, 0.085 * s, side * 0.163 * s, { shade: 0 });
          tb.barrel(0.014 * s, 0.24 * s, PAL.STEEL_LIGHT, -0.02 * s, 0.1 * s, side * 0.035 * s, 6, 0.3);
        }
        tb.rbox(0.08 * s, 0.07 * s, 0.07 * s, PAL.FRAME, -0.02 * s, 0.05 * s, 0, { ...U1, radius: 0.01 * s, rz: 0.3 });
        tb.barrel(0.03 * s, 0.66 * s, PAL.BARREL, 0.02 * s, 0.08 * s, 0, 10, 0.3);
        const ex = 0.02 * s + Math.cos(0.3) * 0.6 * s;
        const ey = 0.08 * s + Math.sin(0.3) * 0.6 * s;
        tb.barrel(0.046 * s, 0.07 * s, PAL.FRAME, ex, ey, 0, 8, 0.3);
        tb.box(0.08 * s, 0.05 * s, 0.06 * s, PAL.AMMO, -0.14 * s, 0.1 * s, 0.1 * s, { shade: 0.03 });
        muzzle = [0.02 * s + Math.cos(0.3) * 0.68 * s, 0.08 * s + Math.sin(0.3) * 0.68 * s, 0];
        height = 0.45 * s;
      } else {
        const s = 1;
        const ch = truckChassis(hb, s, camo);
        hb.rbox(0.62 * s, 0.05 * s, ch.W * 0.95, camo, -0.15 * s, ch.deckY, 0, { ...U1, radius: 0.01 * s });
        hb.box(0.012 * s, 0.025 * s, ch.W * 0.9, team, -0.46 * s, ch.deckY + 0.02 * s, 0, { shade: 0 });
        // Tayanch oyoqlari (yon tomonlarda)
        for (const side of [-1, 1]) {
          hb.box(0.04 * s, 0.14 * s, 0.04 * s, PAL.STEEL, -0.38 * s, 0.03 * s, side * ch.W * 0.55, { shade: 0 });
          hb.box(0.08 * s, 0.015 * s, 0.08 * s, PAL.FRAME, -0.38 * s, 0, side * ch.W * 0.55, { shade: 0 });
        }
        turret = true;
        pivot = [-0.15 * s, ch.deckY + 0.05 * s, 0];
        muzzle = rocketPod(tb, s, camo, team).muzzle;
        height = 0.5;
      }
      break;
    }
    case 'special': {
      if (look === 'piyoda-mashina') {
        // Piyoda jangovar mashinasi (#79): baland qutisimon korpus, orqa eshik, kichik avtozambarak minorasi
        const s = 1.02;
        const h = trackedHull(hb, s, camo, team, { skirts: true });
        hb.rbox(0.82 * s, 0.14 * s, 0.56 * s, camo, -0.05 * s, h.top - 0.02 * s, 0, { ...U1, radius: 0.02 * s });
        hb.box(0.04 * s, 0.13 * s, 0.26 * s, PAL.FRAME, -0.47 * s, h.top - 0.02 * s, 0);
        for (const side of [-1, 1]) hb.box(0.06 * s, 0.04 * s, 0.03 * s, PAL.GLASS, -0.2 * s, h.top + 0.07 * s, side * 0.29 * s);
        turret = true;
        pivot = [0.08 * s, h.top + 0.12 * s, 0];
        tb.rbox(0.3 * s, 0.11 * s, 0.26 * s, camo, 0, 0, 0, { ...U1, radius: 0.02 * s });
        tb.box(0.31 * s, 0.025 * s, 0.27 * s, team, 0, 0.11 * s, 0);
        tb.barrel(0.016 * s, 0.42 * s, PAL.BARREL, 0.12 * s, 0.06 * s, 0, 8, 0.03);
        muzzle = [0.56 * s, 0.07 * s, 0];
        height = h.top + 0.26 * s;
        break;
      }
      const s = 1.12;
      const h = trackedHull(hb, s, camo, team);
      hb.rbox(0.5 * s, 0.04 * s, 0.6 * s, camo, -0.1 * s, h.top - 0.02 * s, 0, { ...U1, radius: 0.012 * s }); // qo'shimcha zirh
      for (const side of [-1, 1]) for (let i = 0; i < 5; i++) b2bolt(hb, (-0.3 + i * 0.12) * s, h.top + 0.02 * s, side * 0.29 * s);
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
        const g = new THREE.CylinderGeometry(0.17 * s, 0.17 * s, len * 0.95, 16);
        g.rotateZ(Math.PI / 2);
        hb.add(g, camo, { x: mid, y: ch.deckY + 0.17 * s, shade: 0.02 });
        for (const f of [-0.42, -0.15, 0.15, 0.42]) {
          const ring = new THREE.CylinderGeometry(0.175 * s, 0.175 * s, 0.015 * s, 16);
          ring.rotateZ(Math.PI / 2);
          hb.add(ring, tone(camo, 0.75), { x: mid + f * len, y: ch.deckY + 0.17 * s, shade: 0 });
        }
        hb.cyl(0.05 * s, 0.05 * s, 0.03 * s, PAL.STEEL, mid, ch.deckY + 0.33 * s, 0, 10); // lyuk
        hb.box(len * 0.6, 0.015 * s, 0.006 * s, team, mid, ch.deckY + 0.17 * s, 0.173 * s, { shade: 0 });
        hb.box(len * 0.6, 0.015 * s, 0.006 * s, team, mid, ch.deckY + 0.17 * s, -0.173 * s, { shade: 0 });
        for (let i = 0; i < 4; i++) hb.box(0.008 * s, 0.008 * s, 0.07 * s, PAL.STEEL_LIGHT, x0 + 0.01 * s, ch.deckY + 0.06 * s + i * 0.06 * s, 0, { shade: 0 });
      } else {
        hb.box(len, 0.04 * s, ch.W, camo, mid, ch.deckY, 0);
        for (const side of [-1, 1]) {
          hb.rbox(len, 0.12 * s, 0.025 * s, camo, mid, ch.deckY + 0.04 * s, side * (ch.W / 2 - 0.0125 * s), { ...U1, radius: 0.006 * s });
          for (let i = 0; i < 5; i++) hb.box(0.012 * s, 0.12 * s, 0.006 * s, tone(camo, 0.75), x0 + 0.03 * s + i * len / 4.4, ch.deckY + 0.04 * s, side * (ch.W / 2 + 0.003 * s), { shade: 0 });
          hb.box(len * 0.5, 0.016 * s, 0.004 * s, team, mid, ch.deckY + 0.13 * s, side * (ch.W / 2 + 0.004 * s), { shade: 0 });
        }
        hb.rbox(0.025 * s, 0.12 * s, ch.W, camo, x0 + 0.0125 * s, ch.deckY + 0.04 * s, 0, { ...U1, radius: 0.006 * s });
        if (type === 'collector' && loaded) {
          for (let i = 0; i < 4; i++) {
            const cx = x0 + 0.1 * s + (i % 2) * 0.16 * s;
            const cz = (Math.floor(i / 2) - 0.5) * 0.17 * s;
            const ry = rnd(i, 3) * 0.3;
            hb.box(0.13 * s, 0.11 * s, 0.13 * s, PAL.CRATE, cx, ch.deckY + 0.04 * s, cz, { ry });
            hb.box(0.135 * s, 0.015 * s, 0.135 * s, PAL.CRATE_DARK, cx, ch.deckY + 0.085 * s, cz, { ry, shade: 0 });
          }
        }
      }
      if (type === 'builder') {
        // Oldingi surish pichog'i: gidravlik silindrlar, qirrasi va signal bo'yog'i.
        for (const z of [-0.18, 0.18]) {
          hb.pipe([0.28, 0.1, z], [0.57, 0.09, z], 0.027, PAL.STEEL);
          hb.pipe([0.39, 0.18, z], [0.55, 0.1, z], 0.019, PAL.STEEL_LIGHT);
        }
        hb.box(0.045, 0.21, 0.65, PAL.WARN, 0.56, 0.032, 0, { rz: 0.22 });
        hb.box(0.065, 0.042, 0.68, PAL.STEEL_LIGHT, 0.592, 0.02, 0);
        for (const z of [-0.28, -0.2, 0.2, 0.28]) {
          hb.box(0.008, 0.135, 0.044, PAL.STRIPE, 0.586, 0.07, z, { rz: 0.22, rx: Math.sign(z) * 0.32 });
        }
        // Quruvchi: aylanma asos, sariq strela (ogohlantirish chizig'i bilan), arqon va ilmoq, tayanch oyoqlar
        const bx = x0 + 0.12 * s;
        const by = ch.deckY + 0.04 * s;
        hb.cyl(0.06 * s, 0.07 * s, 0.06 * s, PAL.FRAME, bx, by, 0, 10);
        hb.rbox(0.1 * s, 0.08 * s, 0.1 * s, PAL.WARN, bx, by + 0.06 * s, 0, { ...U1, radius: 0.01 * s });
        hb.rbox(0.52 * s, 0.045 * s, 0.045 * s, PAL.WARN, bx + 0.2 * s, by + 0.2 * s, 0, { ...U1, rz: 0.5, radius: 0.008 * s });
        for (let i = 0; i < 5; i++) hb.box(0.04 * s, 0.047 * s, 0.047 * s, PAL.STRIPE, bx + 0.05 * s + i * 0.1 * s * Math.cos(0.5), by + 0.08 * s + i * 0.1 * s * Math.sin(0.5), 0, { rz: 0.5, shade: 0 });
        const tipX = bx + 0.2 * s + Math.cos(0.5) * 0.26 * s;
        const tipY = by + 0.2 * s + 0.0225 * s + Math.sin(0.5) * 0.26 * s;
        hb.box(0.006 * s, 0.16 * s, 0.006 * s, PAL.FRAME, tipX, tipY - 0.16 * s, 0, { shade: 0 });
        hb.box(0.03 * s, 0.03 * s, 0.02 * s, PAL.STEEL_LIGHT, tipX, tipY - 0.19 * s, 0, { shade: 0 });
        for (const side of [-1, 1]) hb.box(0.03 * s, 0.1 * s, 0.03 * s, PAL.WARN, x0 + 0.04 * s, 0.02 * s, side * ch.W * 0.56, { shade: 0 });
      }
      // Kabina ustida mayoq (ishchi texnikasi belgisi)
      hb.box(0.05 * s, 0.025 * s, 0.14 * s, PAL.FRAME, 0.32 * s, 0.39 * s, 0, { shade: 0 });
      for (const z of [-0.05, 0.05]) hb.box(0.035 * s, 0.025 * s, 0.035 * s, PAL.WARN, 0.32 * s, 0.41 * s, z * s, { shade: 0 });
      height = type === 'builder' ? 0.64 : 0.45;
      break;
    }
    case 'attackJet': {
      // Zarbdor samolyot (#73, Fozil): to'g'ri qanot, ikki dvigatel, qanot ostida bomba osmalari
      hb.rbox(1.36, 0.2, 0.24, camo, 0, 0.16, 0, { radius: 0.08 });
      hb.rbox(0.32, 0.13, 0.16, PAL.GLASS, 0.34, 0.27, 0, { radius: 0.06 });
      for (const side of [-1, 1]) {
        hb.box(0.42, 0.05, 0.98, camo, -0.02, 0.16, side * 0.6);
        hb.box(0.26, 0.04, 0.05, team, -0.02, 0.19, side * 1.02);
        hb.rbox(0.42, 0.15, 0.15, PAL.FRAME, -0.4, 0.3, side * 0.2, { radius: 0.06 });
        for (const z of [0.38, 0.66]) hb.box(0.26, 0.07, 0.07, PAL.FRAME, 0.02, 0.08, side * z);
        hb.box(0.28, 0.28, 0.04, camo, -0.6, 0.3, side * 0.24, { rz: 0.4 });
      }
      hb.box(0.3, 0.04, 0.6, camo, -0.6, 0.16, 0);
      muzzle = [0.7, 0.12, 0];
      height = 0.56;
      break;
    }
    case 'drone': {
      // Razvedka droni (#73, Fozil): ingichka korpus, uzun qanot, orqada vint, ostida kamera
      hb.rbox(0.62, 0.09, 0.1, 0xb9c0c4, 0, 0.12, 0, { radius: 0.04 });
      hb.box(0.16, 0.025, 1.2, 0xb9c0c4, 0.03, 0.16, 0);
      for (const side of [-1, 1]) hb.box(0.1, 0.02, 0.05, team, 0.03, 0.18, side * 0.58);
      hb.box(0.04, 0.16, 0.3, PAL.FRAME, -0.3, 0.12, 0);
      hb.box(0.15, 0.06, 0.06, PAL.GLASS, 0.18, 0.05, 0);
      muzzle = [0.3, 0.05, 0];
      height = 0.3;
      break;
    }
    case 'b21': {
      for (let i = 0; i < 15; i++) {
        const length = 1.04 - i * 0.061 + (i % 4) * 0.025;
        for (const side of [-1, 1]) {
          hb.box(length, 0.13 - i * 0.007, 0.105, 0x39444f, 0.62 - length / 2 - i * 0.078, 0.14, side * (0.05 + i * 0.1));
        }
      }
      hb.rbox(0.45, 0.15, 0.28, PAL.FRAME, 0.24, 0.2, 0, { radius: 0.07 });
      hb.box(0.1, 0.04, 0.17, PAL.GLASS, 0.39, 0.26, 0);
      for (const side of [-1, 1]) hb.box(0.12, 0.02, 0.19, team, -0.44, 0.18, side * 1.3);
      break;
    }
    case 'fighter':
    case 'f22':
    case 'f35':
    case 'su57':
    case 'j20':
    case 'typhoon': {
      const grey = ({ f22: 0x71808e, f35: 0x475463, su57: 0x819fb9, j20: 0x545c61 })[type] ?? 0x81939e;
      hb.rbox(1.56, 0.17, 0.21, grey, 0, 0.16, 0, { radius: 0.08 });
      hb.rbox(0.4, 0.13, 0.15, PAL.GLASS, 0.28, 0.25, 0, { radius: 0.06 });
      if (type === 'typhoon') hb.box(0.38, 0.33, 0.04, camo, -0.58, 0.35, 0, { rz: 0.45 });
      for (const side of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          hb.box(0.96 - i * 0.095, 0.045, 0.095, grey, -0.09 - i * 0.045, 0.14, side * (0.12 + i * 0.085));
        }
        if (type !== 'typhoon') {
          hb.box(0.34, 0.29, 0.038, grey, -0.56, 0.31, side * 0.19, { rx: side * 0.46, rz: 0.5 });
          hb.box(0.37, 0.035, 0.36, grey, -0.63, 0.14, side * 0.27, { ry: side * 0.32 });
        }
        if (type === 'j20' || type === 'typhoon') hb.box(0.24, 0.04, 0.38, camo, 0.35, 0.18, side * 0.19, { ry: side * 0.37 });
        hb.box(0.3, 0.05, 0.055, team, -0.45, 0.12, side * 0.81);
        hb.box(0.48, 0.12, 0.13, PAL.FRAME, -0.56, 0.14, side * 0.09);
      }
      if (type === 'f35') hullScale = 0.86;
      if (type === 'j20') hullScale = 1.14;
      if (type === 'su57') {
        for (const side of [-1, 1]) hb.box(0.94, 0.11, 0.13, camo, -0.21, 0.2, side * 0.19);
      }
      muzzle = [0.78 * hullScale, 0.16 * hullScale, 0];
      height = 0.53;
      break;
    }
    case 'helicopter':
    case 'ch53': {
      hb.rbox(1.28, 0.44, 0.47, camo, 0.1, 0.32, 0, { radius: 0.15 });
      hb.rbox(0.36, 0.23, 0.44, PAL.GLASS, 0.56, 0.39, 0, { radius: 0.1 });
      hb.box(1, 0.13, 0.14, camo, -0.86, 0.43, 0, { rz: -0.15 });
      hb.box(0.15, 0.45, 0.07, team, -1.28, 0.61, 0, { rz: 0.25 });
      for (const side of [-1, 1]) {
        hb.rbox(0.71, 0.17, 0.15, camo, -0.05, 0.16, side * 0.27, { radius: 0.06 });
        hb.box(0.53, 0.13, 0.16, PAL.FRAME, 0, 0.53, side * 0.19);
        for (const x of [-0.28, -0.06, 0.16]) hb.box(0.11, 0.1, 0.02, PAL.GLASS, x, 0.37, side * 0.235);
      }
      hb.box(0.08, 0.24, 0.08, PAL.FRAME, 0, 0.6, 0);
      turret = true;
      pivot = [0, 0.73, 0];
      for (let i = 0; i < 3; i++) tb.box(2.45, 0.02, 0.06, PAL.FRAME, 0, 0, 0, { ry: i * Math.PI / 3 });
      muzzle = [0, -0.45, 0];
      height = 0.84;
      break;
    }
    case 'zenit':
    case 'gepard': {
      const h = trackedHull(hb, 1, camo, team, { skirts: true });
      turret = true;
      pivot = [0, h.top, 0];
      tb.box(0.42, 0.23, 0.35, camo, 0, 0.12, 0);
      tb.box(0.06, 0.23, 0.44, team, -0.21, 0.34, 0, { rz: 0.24 });
      for (const side of [-1, 1]) tb.box(0.78, 0.05, 0.05, PAL.FRAME, 0.29, 0.19, side * 0.19, { rz: 0.18 });
      muzzle = [0.68, 0.26, 0];
      height = h.top + 0.46;
      break;
    }
    case 'submarine':
    case 'virginia':
    case 'yasen': {
      const length = type === 'virginia' ? 1.65 : 1.9;
      hb.rbox(length, 0.28, 0.33, 0x26333b, 0, 0, 0, { radius: 0.135 });
      hb.rbox(0.29, 0.22, 0.12, PAL.FRAME, 0.22, 0.2, 0, { radius: 0.045 });
      hb.box(0.025, 0.15, 0.025, team, 0.24, 0.36, 0);
      hb.box(0.19, 0.24, 0.04, PAL.FRAME, -length * 0.42, 0.12, 0, { rz: 0.42 });
      hb.box(0.15, 0.045, 0.6, camo, -length * 0.41, 0.05, 0);
      hb.box(0.07, 0.03, 0.32, team, -0.23, 0.1, 0);
      muzzle = [length / 2, 0.02, 0];
      height = 0.44;
      break;
    }
    case 'ford': {
      hb.rbox(2.8, 0.31, 0.78, camo, 0, 0.08, 0, { radius: 0.14 });
      hb.box(2.95, 0.09, 1.03, 0x444e58, 0, 0.26, 0);
      for (const z of [-0.32, 0.08]) hb.box(2.8, 0.012, 0.018, PAL.STEEL_LIGHT, 0, 0.31, z);
      hb.box(0.44, 0.36, 0.22, camo, -0.55, 0.48, 0.35);
      hb.box(0.48, 0.07, 0.24, PAL.GLASS, -0.55, 0.64, 0.35);
      hb.box(0.05, 0.29, 0.05, team, -0.54, 0.78, 0.35);
      for (const x of [-1, -0.48, 0.04]) {
        hb.box(0.38, 0.06, 0.08, PAL.STEEL_LIGHT, x, 0.36, -0.12);
        hb.box(0.13, 0.04, 0.33, team, x - 0.04, 0.36, -0.12);
      }
      height = 0.94;
      muzzle = [1.38, 0.33, 0];
      break;
    }
    case 'zumwalt':
    case 'type055':
    case 'sachsen':
    case 'ship': {
      const m = shipModel(hb, tb, camo, team);
      if (type !== 'ship') {
        hullScale = type === 'sachsen' ? 1.35 : 1.57;
        if (type === 'zumwalt') {
          for (let i = 0; i < 7; i++) hb.box(0.6 - i * 0.045, 0.07, 0.37 - i * 0.03, camo, -0.09, 0.26 + i * 0.06, 0);
        }
        if (type === 'type055') {
          for (let i = 0; i < 5; i++) hb.box(0.035, 0.13, 0.31, PAL.STEEL_LIGHT, -0.6 + i * 0.05, 0.29, 0);
        }
        m.pivot = m.pivot.map(n => n * hullScale);
        m.height *= hullScale;
        for (const side of [-1, 1]) {
          hb.box(0.27, 0.15, 0.1, PAL.FRAME, -0.48, 0.26, side * 0.15, { rz: -0.3 });
        }
      }
      turret = true;
      pivot = m.pivot;
      muzzle = m.muzzle;
      height = m.height;
      break;
    }
    default:
      hb.box(0.6, 0.3, 0.4, camo);
  }
  c.detail?.(type, hb, turret ? tb : null, { team, pivot });
  const hull = hb.build();
  if (hullScale !== 1) {
    hull.scale(hullScale, hullScale, hullScale);
    hull.computeBoundingSphere();
  }
  return { hull, turret: turret ? tb.build() : null, pivot, muzzle, height };
}

/**
 * Jangovar kema (daryo kemasi): uchli korpus (suv chizig'i qizil), paluba, kapitan ko'prigi (oynalar), radar machtasi,
 * mo'ri, qutqaruv qayig'i, langar; oldinda aylanadigan to'p minorasi (tb). +x — burun. y=0 — suv sathi.
 */
function shipModel(hb, tb, camo, team) {
  const L = 1.5;
  const B = 0.46;
  const grey = tone(camo, 1.05);
  const dark = tone(camo, 0.7);
  // Korpus: suv osti (qizil) va borti — burun uchli (yon plitalar burilgan), orqa to'mtoq
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-L / 2, -B / 2);
  hullShape.lineTo(L * 0.22, -B / 2);
  hullShape.quadraticCurveTo(L * 0.44, -B * 0.42, L / 2, 0);
  hullShape.quadraticCurveTo(L * 0.44, B * 0.42, L * 0.22, B / 2);
  hullShape.lineTo(-L / 2, B / 2);
  hullShape.closePath();
  const extrude = (h, scale, color, y, shade = 0.03) => {
    const g = new THREE.ExtrudeGeometry(hullShape, { depth: h, bevelEnabled: false, curveSegments: hb.lo ? 3 : 6 });
    g.rotateX(-Math.PI / 2); // shakl xz tekisligida, balandlik +y
    g.scale(scale, 1, scale);
    hb.add(g, color, { y, shade });
  };
  extrude(0.08, 0.94, PAL.LAMP_RED, -0.08); // suv osti qismi
  extrude(0.02, 0.97, PAL.STRIPE, 0, 0); // suv chizig'i
  extrude(0.14, 1, grey, 0.02); // bort
  extrude(0.015, 0.97, PAL.ROOF_DARK, 0.16, 0.01); // paluba
  // Bort bo'ylab davlat chizig'i va illyuminatorlar
  for (const side of [-1, 1]) {
    hb.box(L * 0.55, 0.022, 0.006, team, -L * 0.1, 0.1, side * (B / 2 + 0.002), { shade: 0 });
    for (let i = 0; i < 6; i++) hb.box(0.02, 0.02, 0.006, PAL.FRAME, -L * 0.38 + i * 0.11, 0.055, side * (B / 2 + 0.002), { shade: 0 });
  }
  // Panjara (paluba chetida)
  for (const side of [-1, 1]) {
    hb.box(L * 0.7, 0.008, 0.008, PAL.STEEL_LIGHT, -L * 0.12, 0.215, side * (B / 2 - 0.02), { shade: 0 });
    for (let i = 0; i < 8; i++) hb.box(0.006, 0.05, 0.006, PAL.STEEL_LIGHT, -L * 0.46 + i * 0.15, 0.175, side * (B / 2 - 0.02), { shade: 0 });
  }
  // Kapitan ko'prigi: ikki qavat, old oynalar qatori, tomida radar machtasi
  const sx = -0.12;
  hb.rbox(0.42, 0.16, B * 0.7, grey, sx, 0.175, 0, { seg: 1, radius: 0.02 });
  hb.rbox(0.26, 0.12, B * 0.6, grey, sx + 0.04, 0.335, 0, { seg: 1, radius: 0.02 });
  hb.box(0.012, 0.05, B * 0.5, PAL.GLASS, sx + 0.171, 0.375, 0, { shade: 0 });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) hb.box(0.05, 0.04, 0.006, PAL.GLASS, sx - 0.12 + i * 0.1, 0.24, side * (B * 0.35 + 0.002), { shade: 0 });
    hb.box(0.1, 0.01, 0.08, grey, sx + 0.12, 0.44, side * B * 0.32, { shade: 0 }); // ko'prik qanoti
  }
  hb.cyl(0.012, 0.015, 0.36, PAL.STEEL_LIGHT, sx, 0.455, 0, 6);
  hb.box(0.02, 0.012, 0.24, PAL.STEEL_LIGHT, sx, 0.68, 0, { shade: 0 }); // radar ko'ndalangi
  hb.box(0.03, 0.03, 0.03, PAL.LAMP, sx, 0.815, 0, { shade: 0 });
  hb.box(0.08, 0.02, 0.06, PAL.WHITE, sx + 0.02, 0.6, 0, { shade: 0 }); // radar
  // Mo'ri (qora qalpoqli, davlat chizig'i) va antennalar
  hb.rbox(0.13, 0.2, 0.15, grey, -0.42, 0.175, 0, { seg: 1, radius: 0.03, rz: 0.12 });
  hb.box(0.135, 0.04, 0.155, team, -0.43, 0.32, 0, { rz: 0.12, shade: 0 });
  hb.box(0.135, 0.03, 0.155, PAL.STRIPE, -0.44, 0.37, 0, { rz: 0.12, shade: 0 });
  hb.cyl(0.004, 0.005, 0.28, PAL.FRAME, -0.58, 0.175, 0.1, 4);
  // Qutqaruv qayig'i (yon tomonda), langar, orqada bayroqcha ustuni va bochkalar
  for (const side of [-1, 1]) {
    hb.rbox(0.2, 0.05, 0.07, PAL.WARN, -0.25, 0.2, side * B * 0.38, { seg: 1, radius: 0.025 });
  }
  hb.box(0.03, 0.06, 0.006, PAL.FRAME, L * 0.36, 0.06, B * 0.36, { shade: 0 });
  hb.box(0.03, 0.06, 0.006, PAL.FRAME, L * 0.36, 0.06, -B * 0.36, { shade: 0 });
  for (const z of [-0.1, 0.1]) drum(hb, -L * 0.44, 0.175, z, dark);
  hb.cyl(0.004, 0.004, 0.2, PAL.FRAME, -L * 0.49, 0.175, 0, 4);
  hb.box(0.006, 0.05, 0.08, team, -L * 0.49, 0.32, 0.04, { shade: 0 });
  // Old to'p minorasi (alohida — nishonga buriladi): pivot burunga yaqin
  const pivot = [0.36, 0.175, 0];
  tb.cyl(0.11, 0.12, 0.04, dark, 0, 0, 0, 12);
  tb.rbox(0.2, 0.09, 0.17, grey, -0.01, 0.03, 0, { seg: 1, radius: 0.025 });
  tb.rbox(0.06, 0.07, 0.1, dark, 0.1, 0.035, 0, { seg: 1, radius: 0.012 });
  tb.barrel(0.018, 0.34, PAL.BARREL, 0.12, 0.07, 0, 8);
  tb.barrel(0.026, 0.05, PAL.FRAME, 0.42, 0.07, 0, 8);
  tb.box(0.2, 0.012, 0.004, team, -0.01, 0.09, 0.087, { shade: 0 });
  tb.box(0.2, 0.012, 0.004, team, -0.01, 0.09, -0.087, { shade: 0 });
  return { pivot, muzzle: [0.48, 0.07, 0], height: 0.5 };
}

/** Bolt boshi (og'ir zirh plitalarida). */
function b2bolt(b, x, y, z) {
  b.box(0.018, 0.012, 0.018, PAL.STEEL_LIGHT, x, y, z, { shade: 0 });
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
export function buildingModel(type, look, w, h, c, lod = 'hi') {
  const b = new Builder(type.length * 31 + w * 7 + h, lod);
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
    case 'superweapon':
      b.cyl(1.65, 1.8, 0.48, PAL.STEEL, 0, G, 0, 24);
      b.cyl(1.46, 1.47, 0.11, team, 0, G + 0.48, 0, 24);
      b.cyl(1.31, 1.4, 0.16, PAL.FRAME, 0, G + 0.59, 0, 24);
      for (const x of [-1.48, 1.48]) for (const z of [-1.48, 1.48]) {
        b.box(0.48, 1.28, 0.48, PAL.CONCRETE, x, G, z);
        b.box(0.51, 0.12, 0.51, team, x, G + 1.24, z);
        antenna(b, x, G + 1.36, z, 0.54);
      }
      for (let i = -3; i <= 3; i++) b.box(0.31, 0.06, 2.3 - 0.14 * i * i, PAL.STEEL_LIGHT, i * 0.34, G + 0.75, 0);
      out.height = 2.1;
      break;
    case 'hq': buildHq(b, W, H, G, team, out); break;
    case 'barracks': if (look === 'uy') buildHouse(b, W, H, G, team, out); else buildBunker(b, W, H, G, team, out); break;
    case 'factory': buildFactory(b, W, H, G, team, out); break;
    case 'powerPlant': buildPower(b, W, H, G, team, out); break;
    case 'supplyCenter': buildSupply(b, W, H, G, team, out); break;
    case 'tower': buildTower(b, W, H, G, team, out, look); break;
    case 'wall': buildWall(b, team, out); break;
    case 'techCenter': {
      b.rbox(W * 0.8, 0.8, H * 0.7, PAL.CONCRETE, 0, G, 0);
      b.box(W * 0.82, 0.2, H * 0.72, PAL.GLASS, 0, G + 0.52, 0);
      b.box(W * 0.84, 0.1, H * 0.74, team, 0, G + 0.75, 0);
      b.cyl(0.64, 0.68, 0.12, PAL.FRAME, 0, G + 0.85, 0, 16);
      b.add(new THREE.SphereGeometry(0.6, 16, 8, 0, TAU, 0, Math.PI / 2), 0xb3d5e2, { x: 0, y: G + 0.97, z: 0 });
      b.cyl(0.015, 0.04, 1.1, PAL.FRAME, -0.9, G + 0.85, -0.6, 6);
      b.box(0.5, 0.48, 0.06, PAL.FRAME, 0, G, H * 0.35);
      out.height = G + 1.6;
      break;
    }
    case 'incomeBuilding': {
      b.rbox(W * 0.82, 0.75, H * 0.6, PAL.CONCRETE, 0, G, -0.25);
      b.box(W * 0.86, 0.1, H * 0.64, team, 0, G + 0.75, -0.25);
      for (const x of [-0.8, 0, 0.8]) {
        b.rbox(0.52, 0.18, 1.2, 0xdaa238, x, G + 0.85, -0.25);
        b.box(0.54, 0.56, 0.06, PAL.FRAME, x, G, H * 0.3 - 0.25);
        b.box(0.54, 0.04, 0.18, 0xdaa238, x, G, H * 0.3 + 0.15);
      }
      out.height = G + 1.03;
      break;
    }
    case 'port': buildPort(b, W, H, G, team, out); break;
    case 'airfield': {
      // Aerodrom (#73): uchish yo'lagi (chiziqlari bilan), yarim aylana angar va dispetcher minorasi
      b.box(W * 0.94, 0.03, H * 0.34, 0x3b4046, 0, G, H * 0.26);
      for (let i = 0; i < 7; i++) b.box(W * 0.07, 0.035, 0.05, 0xe8e4d2, -W * 0.4 + i * W * 0.135, G + 0.01, H * 0.26);
      for (const side of [-1, 1]) b.box(W * 0.94, 0.035, 0.03, team, 0, G + 0.01, H * 0.26 + side * H * 0.16);
      const hw = W * 0.5;
      b.cyl(hw * 0.5, hw * 0.5, H * 0.42, PAL.STEEL, -W * 0.18, G, -H * 0.2, 16, { rx: Math.PI / 2 });
      b.box(hw, 0.08, H * 0.42, team, -W * 0.18, G, -H * 0.2);
      b.box(hw * 0.7, hw * 0.38, 0.05, PAL.FRAME, -W * 0.18, G, H * 0.01);
      b.cyl(0.16, 0.2, 1.25, PAL.CONCRETE, W * 0.33, G, -H * 0.28, 10);
      b.cyl(0.32, 0.26, 0.26, PAL.GLASS, W * 0.33, G + 1.25, -H * 0.28, 10);
      b.cyl(0.34, 0.34, 0.06, team, W * 0.33, G + 1.51, -H * 0.28, 10);
      antenna(b, W * 0.33, G + 1.57, -H * 0.28, 0.4);
      out.height = G + 1.97;
      break;
    }
    default: b.rbox(W * 0.8, 0.6, H * 0.8, PAL.CONCRETE, 0, G, 0);
  }
  // Birlashtirilgan geometriya: yangi qismlar alohida chizish chaqiruvi talab qilmaydi.
  for (const [x, z, width, depth, height] of c.architecture ?? []) {
    const y = type === 'wall' ? 0.46 : G;
    const top = Math.max(y + 0.12, height);
    b.box(W * width, top - y, H * depth, 0x354151, W * x, y, H * z);
    b.box(W * width * 1.04, 0.06, H * depth * 1.04, team, W * x, top - 0.1, H * z);
    b.box(W * width * 0.85, 0.04, H * depth * 0.85, 0x8999a5, W * x, top, H * z);
    out.height = Math.max(out.height, top + 0.04);
  }
  c.detail?.(b, { W, H, G, team, out });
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
  const r = new Builder(77, b.lo ? 'lo' : 'hi');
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

/** Port: beton pristan (bollardlar, shina-amortizatorlar), ombor, portal kran (sariq), mayoq chirog'i, yashiklar. */
function buildPort(b, W, H, G, team, out) {
  // Pristan — old (+z) tomonda, suvga qarab: yog'och taxta qatlami, chetida qora shinalar va bollardlar
  const pz = H * 0.3;
  const pd = H * 0.36;
  b.box(W * 0.96, 0.03, pd, PAL.CRATE_DARK, 0, G, pz, { shade: 0.03 });
  for (let i = 0; i < 12; i++) b.box(0.012, 0.005, pd, tone(PAL.CRATE_DARK, 0.8), -W * 0.46 + i * W * 0.084, G + 0.03, pz, { shade: 0 });
  for (let i = 0; i < 5; i++) {
    const x = -W * 0.4 + i * W * 0.2;
    b.cyl(0.035, 0.04, 0.07, PAL.FRAME, x, G + 0.03, pz + pd / 2 - 0.06, 8); // bollard
    const tire = new THREE.TorusGeometry(0.05, 0.02, 4, 10);
    b.add(tire, PAL.TIRE, { x: x + W * 0.1, y: G - 0.02, z: pz + pd / 2 + 0.015, shade: 0 });
  }
  hazard(b, -W / 2 + 0.05, W / 2 - 0.05, G + 0.03, pz + pd / 2 - 0.015, 'x', 0.025, 0.006);
  // Ombor: gofrirlangan devor, yarim aylana tom, darvoza, davlat chizig'i
  const wz = -H * 0.18;
  const ww = W * 0.6;
  const wd = H * 0.42;
  const wx = -W * 0.17;
  b.rbox(ww, 0.38, wd, PAL.PANEL, wx, G, wz, { radius: 0.025 });
  const roof = new THREE.CylinderGeometry(wd / 2, wd / 2, ww, 16, 1, false, 0, Math.PI);
  roof.rotateZ(Math.PI / 2);
  roof.rotateX(Math.PI / 2);
  b.add(roof, PAL.ROOF, { x: wx, y: G + 0.38, z: wz, sy: 0.5, shade: 0.04 });
  for (let i = 0; i < 9; i++) b.box(0.01, 0.36, 0.006, PAL.PANEL_DARK, wx - ww / 2 + 0.05 + i * (ww - 0.1) / 8, G, wz + wd / 2 + 0.003, { shade: 0 });
  b.box(ww * 0.4, 0.28, 0.01, PAL.DOOR, wx, G, wz + wd / 2 + 0.006, { shade: 0.02 });
  b.box(ww + 0.01, 0.04, wd + 0.01, team, wx, G + 0.3, wz, { shade: 0 });
  teamPlate(b, face('x', wx - ww / 2, -1), wz, G + 0.2, 0.16, team);
  // Portal kran: to'rt oyoq, ko'prik, aravacha, arqon va ilmoq
  const cx = W * 0.3;
  const cz = H * 0.12;
  for (const dx of [-0.16, 0.16]) for (const dz of [-0.22, 0.22]) b.box(0.035, 0.62, 0.035, PAL.WARN, cx + dx, G, cz + dz, { shade: 0.02 });
  for (const dx of [-0.16, 0.16]) b.box(0.04, 0.05, 0.6, PAL.WARN, cx + dx, G + 0.6, cz + 0.05, { shade: 0.02 });
  hazard(b, cz - 0.24, cz + 0.36, G + 0.65, cx + 0.16, 'z', 0.03, 0.006);
  b.box(0.36, 0.05, 0.05, PAL.WARN, cx, G + 0.6, cz - 0.22, { shade: 0.02 });
  b.rbox(0.36, 0.06, 0.1, PAL.STEEL, cx, G + 0.65, cz + 0.2, { radius: 0.01 });
  b.box(0.008, 0.3, 0.008, PAL.FRAME, cx, G + 0.35, cz + 0.2, { shade: 0 });
  b.box(0.05, 0.04, 0.04, PAL.FRAME, cx, G + 0.31, cz + 0.2, { shade: 0 });
  // Konteynerlar va yashiklar (pristanda)
  b.rbox(0.42, 0.16, 0.16, PAL.CONTAINER, -W * 0.18, G + 0.03, pz, { radius: 0.01 });
  for (let i = -3; i <= 3; i++) b.box(0.012, 0.14, 0.165, PAL.CONTAINER_DARK, -W * 0.18 + i * 0.055, G + 0.04, pz, { shade: 0 });
  for (let i = 0; i < 3; i++) crate(b, W * 0.1 + i * 0.13, G + 0.03, pz - 0.05, 0.11, i * 0.3);
  drum(b, -W * 0.42, G + 0.03, pz - 0.04);
  // Mayoq: ustun, yashil va qizil chiroq
  b.cyl(0.02, 0.025, 0.5, PAL.WHITE, W * 0.44, G + 0.03, pz + pd / 2 - 0.08, 8);
  b.box(0.05, 0.05, 0.05, 0x5ad16b, W * 0.44, G + 0.53, pz + pd / 2 - 0.08, { shade: 0 });
  b.cyl(0.02, 0.025, 0.5, PAL.WHITE, -W * 0.44, G + 0.03, pz + pd / 2 - 0.08, 8);
  b.box(0.05, 0.05, 0.05, PAL.LAMP_RED, -W * 0.44, G + 0.53, pz + pd / 2 - 0.08, { shade: 0 });
  lamp(b, W * 0.1, G, -H * 0.42, 0.45, 0);
  out.height = G + 0.7;
}

/** Mudofaa minorasi: bunker (sakkiz qirrali) yoki platforma; qurol alohida (nishonga buriladi). */
function buildTower(b, W, H, G, team, out, look) {
  const tb = new Builder(91, b.lo ? 'lo' : 'hi');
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
// Tabiat va xarita bezaklari — detal bilan (daraxtlar ko'p: instancing, shuning uchun o'rtacha murakkablikda)
// ---------------------------------------------------------------------------

/** Geometriya uchlarini barqaror siljitish (tabiiy notekislik). */
function jitter(g, seed, amt) {
  const p = g.attributes.position;
  const key = new Map(); // bir xil nuqta bir xil siljisin (yoriq chiqmasin)
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!key.has(k)) key.set(k, key.size);
    const n = key.get(k);
    p.setXYZ(i, p.getX(i) + (rnd(seed, n * 3) - 0.5) * amt, p.getY(i) + (rnd(seed, n * 3 + 1) - 0.5) * amt, p.getZ(i) + (rnd(seed, n * 3 + 2) - 0.5) * amt);
  }
  return g;
}

/** Qarag'ay: ildizli tana, 4 qavat notekis shoxlar (pastdagilar to'qroq), uchi. */
export function pineModel() {
  const b = new Builder(5);
  b.cyl(0.045, 0.075, 0.4, 0x5a3f28, 0, 0, 0, 7, { shade: 0.12 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.4;
    b.box(0.16, 0.035, 0.05, 0x4e3622, Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07, { ry: -a, shade: 0.1 });
  }
  const layers = [[0.46, 0.5, 0.42, 0x2b4628], [0.38, 0.46, 0.68, 0x325230], [0.29, 0.42, 0.92, 0x3a5d34], [0.19, 0.38, 1.14, 0x44693a]];
  layers.forEach(([r, h, y, col], i) => {
    // Daraxt minglab — har qavat yengil (8 qirra), notekislik bilan; yuz tonlari farqi — yaproq jonliligi
    const g = jitter(new THREE.ConeGeometry(r, h, 8, 1), 50 + i, 0.08);
    b.add(g, col, { y, ry: i * 0.5, shade: 0.2 });
  });
  return b.build();
}

/** Bargli daraxt: ayri tana, shoxlar, bir nechta notekis yaproq to'plami (yorug' tomon ochroq). */
export function broadleafModel() {
  const b = new Builder(6);
  b.cyl(0.05, 0.085, 0.5, 0x5d432b, 0, 0, 0, 7, { shade: 0.12 });
  b.pipe([0, 0.42, 0], [0.16, 0.7, -0.06], 0.03, 0x5d432b, 5);
  b.pipe([0, 0.42, 0], [-0.15, 0.66, 0.1], 0.028, 0x5d432b, 5);
  const clumps = [
    [0, 0.82, 0, 0.36, 0x3f5f2e], [0.2, 0.92, -0.1, 0.27, 0x4d7136], [-0.2, 0.82, 0.13, 0.26, 0x36532a],
    [0.04, 1.08, 0.06, 0.24, 0x55793b], [-0.08, 0.95, -0.2, 0.22, 0x45672f], [0.12, 0.76, 0.2, 0.2, 0x3a5a2c],
    [-0.22, 1.0, -0.02, 0.18, 0x507438],
  ];
  clumps.forEach(([x, y, z, r, col], i) => {
    b.add(jitter(new THREE.IcosahedronGeometry(r, 0), 70 + i, r * 0.3), col, { x, y, z, sy: 0.85, shade: 0.2 });
  });
  return b.build();
}

/** Tosh: notekis, qirralari sinig'i, tepasi yo'sinli (tepaga qaragan yuzlar yashilroq). */
export function rockModel(seed) {
  const g = new THREE.DodecahedronGeometry(0.5, 1);
  const p = g.attributes.position;
  const key = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!key.has(k)) key.set(k, key.size);
    const n = key.get(k);
    const f = 0.78 + rnd(seed, n) * 0.38;
    p.setXYZ(i, p.getX(i) * f, Math.max(-0.12, p.getY(i) * f * 0.75), p.getZ(i) * f);
  }
  const out = new Builder(seed).add(g, 0x8a8076, { shade: 0.22 }).build();
  // Yo'sin: tepaga qaragan yuzlar
  const nrm = out.attributes.normal;
  const col = out.attributes.color;
  const moss = new THREE.Color(0x6a7a45);
  for (let f = 0; f < nrm.count / 3; f++) {
    if (nrm.getY(f * 3) < 0.75 || rnd(seed + 5, f) < 0.35) continue;
    for (let v = 0; v < 3; v++) {
      const i = f * 3 + v;
      col.setXYZ(i, (col.getX(i) + moss.r) / 2, (col.getY(i) + moss.g) / 2, (col.getZ(i) + moss.b) / 2);
    }
  }
  return out;
}

/** Neft qudug'i (kachalka): rama, A-tayanch, motor va qayish qopqog'i, krivoship, quvur boshi; shayin alohida (beam). */
export function wellModel() {
  const b = new Builder(11);
  b.rbox(1.05, 0.08, 0.62, PAL.CONCRETE_DARK, 0, 0, 0, { radius: 0.025 });
  b.box(0.98, 0.05, 0.08, PAL.FRAME, 0, 0.08, -0.16, { shade: 0 });
  b.box(0.98, 0.05, 0.08, PAL.FRAME, 0, 0.08, 0.16, { shade: 0 });
  // Motor, qayish qopqog'i (sariq), krivoship va posangi diski
  b.rbox(0.18, 0.13, 0.16, PAL.STEEL, -0.4, 0.13, 0.12, { radius: 0.02 });
  b.box(0.2, 0.012, 0.012, PAL.FRAME, -0.4, 0.19, 0.205, { shade: 0 });
  b.rbox(0.26, 0.2, 0.05, PAL.WARN, -0.3, 0.13, 0.2, { radius: 0.015 });
  hazard(b, -0.43, -0.17, 0.28, 0.226, 'x', 0.006, 0.03);
  for (const z of [-0.1, 0.1]) {
    const crank = new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16);
    crank.rotateX(Math.PI / 2);
    b.add(crank, PAL.RUST, { x: -0.36, y: 0.32, z, shade: 0.04 });
  }
  // A-tayanch (ustunlar va tirgak), narvon
  for (const z of [-0.13, 0.13]) {
    b.pipe([-0.12, 0.13, z], [0.02, 0.72, z * 0.4], 0.025, PAL.STEEL);
    b.pipe([0.16, 0.13, z], [0.02, 0.72, z * 0.4], 0.025, PAL.STEEL);
  }
  b.pipe([-0.06, 0.4, -0.1], [-0.06, 0.4, 0.1], 0.012, PAL.STEEL_LIGHT, 6);
  b.rbox(0.1, 0.05, 0.12, PAL.FRAME, 0.02, 0.7, 0, { radius: 0.01 });
  // Quvur boshi: kalonna, ventillar (qizil g'ildirak), quvur yerga
  b.cyl(0.06, 0.08, 0.22, PAL.STEEL, 0.43, 0.08, 0, 10);
  b.cyl(0.08, 0.08, 0.02, PAL.FRAME, 0.43, 0.2, 0, 10, { shade: 0 });
  b.add(new THREE.TorusGeometry(0.04, 0.008, 4, 12), PAL.LAMP_RED, { x: 0.43, y: 0.33, z: 0, rx: Math.PI / 2, shade: 0 });
  b.pipe([0.43, 0.14, 0], [0.43, 0.14, 0.3], 0.025, PAL.STEEL_LIGHT, 8);
  b.add(new THREE.SphereGeometry(0.2, 10, 6), 0x15130f, { x: 0.2, y: 0.02, z: -0.22, sy: 0.08, shade: 0 }); // neft dog'i
  const beam = new Builder(12);
  beam.rbox(0.95, 0.07, 0.08, PAL.RUST, 0, 0, 0, { radius: 0.012 });
  beam.box(0.7, 0.012, 0.082, PAL.WARN, -0.05, 0.06, 0, { shade: 0 });
  // "Ot boshi": yoysimon qism
  const head = new THREE.CylinderGeometry(0.17, 0.17, 0.1, 12, 1, false, -0.2, 1.4);
  head.rotateX(Math.PI / 2);
  beam.add(head, PAL.RUST, { x: 0.38, y: -0.06, shade: 0.04 });
  beam.box(0.006, 0.4, 0.006, PAL.FRAME, 0.55, -0.38, 0, { shade: 0 }); // arqon
  beam.rbox(0.14, 0.14, 0.14, PAL.STEEL, -0.45, -0.1, 0, { radius: 0.02 }); // posangi
  for (const z of [-0.06, 0.06]) beam.box(0.012, 0.3, 0.012, PAL.STEEL_LIGHT, -0.4, -0.36, z, { shade: 0 }); // shatun
  return { base: b.build(), beam: beam.build(), beamPos: [0.02, 0.76, 0] };
}

/** Ta'minot uyumi: paddonlarda yashiklar, halqali bochkalar, brezent yopilgan to'p; fill (0..1) bo'yicha kamayadi. */
export function supplyModel(w, h, fill, seed) {
  const b = new Builder(seed);
  b.box(w - 0.2, 0.025, h - 0.2, 0x6b5a3e, 0, 0, 0, { shade: 0.15 });
  // Katta omborning relsli yuk krani. Zaxira tugasa faqat bo'sh maydon qoladi.
  if (w >= 3 && h >= 3 && fill > 0) {
    const rail = w / 2 - 0.13;
    const z = -h * 0.22;
    for (const side of [-1, 1]) {
      const x = side * rail;
      b.box(0.13, 0.065, h - 0.15, PAL.STEEL, x, 0, 0);
      b.box(0.16, 0.1, 0.96, PAL.FRAME, x, 0.06, z);
      for (const end of [-1, 1]) {
        b.pipe([x, 0.14, z + end * 0.39], [x, 1.24, z], 0.067, PAL.WARN, 6);
      }
      b.box(0.12, 0.07, 0.12, PAL.LAMP_RED, x, 1.41, z);
    }
    b.box(w - 0.08, 0.18, 0.2, PAL.WARN, 0, 1.23, z);
    b.box(w - 0.08, 0.045, 0.24, PAL.STEEL, 0, 1.2, z);
    const hook = (fill - 0.5) * 1.5;
    b.box(0.44, 0.13, 0.32, PAL.STEEL, hook, 1.14, z);
    for (const dx of [-0.07, 0.07]) b.cyl(0.011, 0.011, 0.33, PAL.FRAME, hook + dx, 0.81, z, 5);
    hazard(b, hook - 0.18, hook + 0.18, 0.73, z, 'x', 0.13, 0.09);
    b.box(0.32, 0.36, 0.36, PAL.WARN, -rail + 0.2, 0.85, z);
    b.box(0.33, 0.17, 0.37, PAL.GLASS, -rail + 0.2, 0.96, z);
  }
  const cols = Math.max(2, Math.round((w - 0.3) / 0.36));
  const rows = Math.max(2, Math.round((h - 0.3) / 0.36));
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([c, r]);
  // Markazdan chetga: kamaygan sari chetlari bo'shaydi
  cells.sort((a, b2) => Math.hypot(a[0] - (cols - 1) / 2, a[1] - (rows - 1) / 2) - Math.hypot(b2[0] - (cols - 1) / 2, b2[1] - (rows - 1) / 2));
  const n = Math.round(cells.length * fill);
  for (let i = 0; i < n; i++) {
    const [c, r] = cells[i];
    const x = (c - (cols - 1) / 2) * 0.36;
    const z = (r - (rows - 1) / 2) * 0.36;
    const kind = rnd(seed + c, r);
    if (kind < 0.25) {
      for (const [dx, dz] of [[-0.07, -0.07], [0.07, -0.06], [0, 0.08]]) drum(b, x + dx, 0.025, z + dz, kind < 0.12 ? PAL.BARREL_OIL : PAL.RUST);
    } else if (kind < 0.35 && i < n * 0.5) {
      // Brezent bilan yopilgan to'p, arqon bilan bog'langan
      b.rbox(0.3, 0.22, 0.3, PAL.TARP, x, 0.025, z, { radius: 0.06, seg: 2 });
      b.box(0.31, 0.012, 0.02, PAL.SANDBAG, x, 0.2, z, { shade: 0 });
      b.box(0.02, 0.012, 0.31, PAL.SANDBAG, x, 0.2, z, { shade: 0 });
    } else {
      b.box(0.32, 0.035, 0.32, PAL.CRATE_DARK, x, 0.025, z, { shade: 0.06 }); // paddon
      const stack = fill > 0.5 && i < n * 0.4 ? 2 : 1;
      for (let s = 0; s < stack; s++) crate(b, x, 0.06 + s * 0.24, z, 0.27, (rnd(c, r + s) - 0.5) * 0.4);
    }
  }
  return b.build();
}

/** Yo'l bo'yidagi egasiz garnizonlar. Aloqa postining minorasi va ustaxona angari. */
export function outpostModel(style, w, h, seed) {
  if (style !== 'garage' && style !== 'relay') return ruinModel(w, h, seed);
  const b = new Builder(seed);
  b.box(w - 0.04, 0.06, h - 0.04, PAL.CONCRETE_DARK);
  if (style === 'relay') {
    b.box(1.62, 0.86, 1.68, 0xbda27b, 0, 0.06, -0.42);
    b.box(1.76, 0.08, 1.8, PAL.ROOF, 0, 0.92, -0.42);
    door(b, face('z', 0.42), -0.32, 0.07, 0.43, 0.57);
    windows(b, face('z', 0.42), [0.35], 0.4, 0.37, 0.24);
    for (const side of [-1, 1]) {
      windows(b, face('x', side * 0.81, side), [-0.92, -0.42, 0.08], 0.47, 0.28, 0.2);
      b.box(0.88, 0.07, 0.86, PAL.CONCRETE_LIGHT, -0.28, 1.4 + side * 0.26, -0.68);
    }
    b.box(0.75, 0.23, 0.75, PAL.CONCRETE, -0.28, 1, -0.68);
    b.box(0.76, 0.43, 0.76, PAL.GLASS, -0.28, 1.23, -0.68);
    for (const x of [-0.64, 0.08]) for (const z of [-1.04, -0.32]) {
      b.box(0.05, 0.45, 0.05, PAL.STEEL_LIGHT, x, 1.21, z);
    }
    antenna(b, -0.48, 1.73, -0.88, 0.87);
    dish(b, 0.42, 1, -0.06, 0.34);
    ladder(b, face('x', -0.81, -1), -0.17, 0.08, 0.94);
    sandbags(b, -0.14, 0.83, 1.21, 3);
    crate(b, 0.59, 0.06, 0.77, 0.32);
    drum(b, 0.26, 0.06, 0.8, PAL.RUST);
  } else {
    b.box(2.68, 0.92, 1.28, 0xb19d7e, 0, 0.06, -0.25);
    gable(b, 2.8, 1.48, 0.31, 0x874e38, 0, 0.98, -0.25);
    for (const side of [-1, 1]) {
      windows(b, face('x', side * 1.34, side), [-0.58, -0.14], 0.41, 0.27, 0.21);
      for (let i = -6; i <= 6; i++) {
        b.pipe([i * 0.22, 1.3, -0.25], [i * 0.22, 0.99, -0.25 + side * 0.74], 0.014, 0xad7151, 5);
      }
    }
    for (const x of [-0.74, 0.21]) {
      b.box(0.83, 0.78, 0.04, PAL.FRAME, x, 0.06, 0.4);
      for (let i = 0; i < 5; i++) b.box(0.75, 0.083, 0.04, 0x617778, x, 0.35 + 0.09 * i, 0.43);
      hazard(b, x - 0.4, x + 0.4, 0.06, 0.53, 'x', 0.13);
    }
    door(b, face('z', 0.39), 0.99, 0.08);
    vent(b, -0.76, 1.21, -0.24, 0.25);
    for (let i = 0; i < 3; i++) b.cyl(0.15, 0.15, 0.09, PAL.TIRE, -1.19, 0.06 + i * 0.1, 0.74);
    drum(b, 0.62, 0.06, 0.8);
  }
  return b.build();
}

/** Xaroba bino: singan devorlar (sinig'i qirrali), deraza o'rinlari, ichida vayrona, armatura, kuygan dog'lar. */
export function ruinModel(w, h, seed) {
  const b = new Builder(seed);
  b.box(w - 0.1, 0.05, h - 0.1, PAL.CONCRETE_DARK, 0, 0, 0, { shade: 0.2 });
  for (let i = 0; i < 3; i++) {
    b.add(new THREE.CircleGeometry(0.3 + rnd(seed, i) * 0.3, 10), 0x2a2724, {
      x: (rnd(seed, i + 9) - 0.5) * (w - 0.6), y: 0.052, z: (rnd(seed, i + 19) - 0.5) * (h - 0.6), rx: -Math.PI / 2, shade: 0.1,
    });
  }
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
      const col = r > 0.7 ? PAL.CONCRETE_LIGHT : PAL.CONCRETE;
      const tilt = (rnd(si, i + 50) - 0.5) * 0.12;
      if (along === 'z') b.box(wallT, hh, seg * 0.98, col, at, 0.05, t + seg / 2, { rx: tilt, shade: 0.06 });
      else b.box(seg * 0.98, hh, wallT, col, t + seg / 2, 0.05, at, { rz: tilt, shade: 0.06 });
      // Sinig'i tepasi — qiya bo'lak
      const cap = 0.06 + rnd(si, i + 80) * 0.08;
      if (along === 'z') b.box(wallT * 0.9, cap, seg * 0.6, col, at, 0.05 + hh - 0.02, t + seg * 0.4, { rx: 0.5, shade: 0.06 });
      else b.box(seg * 0.6, cap, wallT * 0.9, col, t + seg * 0.4, 0.05 + hh - 0.02, at, { rz: 0.5, shade: 0.06 });
      // Deraza o'rni (qoraygan teshik) baland bo'laklarda
      if (hh > 0.6) {
        if (along === 'z') b.box(wallT + 0.01, 0.14, seg * 0.45, 0x1c1a18, at, 0.05 + hh * 0.55, t + seg / 2, { shade: 0 });
        else b.box(seg * 0.45, 0.14, wallT + 0.01, 0x1c1a18, t + seg / 2, 0.05 + hh * 0.55, at, { shade: 0 });
      }
    }
  });
  for (let i = 0; i < 16; i++) {
    const x = (rnd(seed, i * 3) - 0.5) * (w - 0.4);
    const z = (rnd(seed, i * 3 + 1) - 0.5) * (h - 0.4);
    const s = 0.08 + rnd(seed, i * 3 + 2) * 0.22;
    const col = rnd(i, seed) > 0.6 ? PAL.CONCRETE_LIGHT : rnd(i, seed + 1) > 0.5 ? PAL.BRICK : PAL.CONCRETE_DARK;
    b.box(s, s * 0.55, s * 1.3, col, x, 0.05, z, { ry: rnd(i, 9) * 3, rx: (rnd(i, 4) - 0.5) * 0.8, shade: 0.12 });
  }
  for (let i = 0; i < 4; i++) {
    b.box(0.02, 0.45 + rnd(seed, i + 30) * 0.35, 0.02, PAL.RUST, (rnd(seed, i + 40) - 0.5) * (w - 0.5), 0.05, (rnd(seed, i + 41) - 0.5) * (h - 0.5), {
      rz: (rnd(seed, i + 42) - 0.5) * 1.2, rx: (rnd(seed, i + 43) - 0.5) * 1.2, shade: 0.05,
    });
  }
  return b.build();
}

/** Bayroq ustuni (davlat ranglari, o'yinning o'z bayrog'i — haqiqiy emas): zinali poydevor, shar uchi, hilpiragan bayroq. */
export function polModel(primary, secondary) {
  const b = new Builder(21);
  b.rbox(0.36, 0.06, 0.36, PAL.CONCRETE_DARK, 0, 0, 0, { radius: 0.015 });
  b.rbox(0.24, 0.06, 0.24, PAL.CONCRETE, 0, 0.06, 0, { radius: 0.012 });
  b.cyl(0.022, 0.03, 1.6, PAL.STEEL_LIGHT, 0, 0.12, 0, 8);
  b.add(new THREE.SphereGeometry(0.04, 10, 8), PAL.WARN, { y: 1.74, shade: 0 });
  b.box(0.006, 1.3, 0.006, PAL.FRAME, 0.028, 0.16, 0, { shade: 0 }); // arqon
  // Bayroq: 6 bo'lak, to'lqinli (hilpirash shakli)
  const segs = 6;
  const fw = 0.56 / segs;
  for (let i = 0; i < segs; i++) {
    const z = 0.04 + fw * (i + 0.5);
    const x = Math.sin(i * 1.1) * 0.03;
    const ry = Math.cos(i * 1.1) * 0.35;
    b.box(0.012, 0.32, fw * 1.04, primary, x, 1.26, z, { ry, shade: 0 });
    b.box(0.014, 0.08, fw * 1.04, secondary, x, 1.38, z, { ry, shade: 0 });
  }
  return b.build();
}

/** Vertolyot maydonchasi: beton doira, oq va sariq halqalar, aniq "H", chetida chiroqlar. */
export function helipadModel(size) {
  const b = new Builder(22);
  const R = size * 0.47;
  b.cyl(R, R + 0.02, 0.05, 0x3b4048, 0, 0, 0, 28, { shade: 0.03 });
  b.add(new THREE.TorusGeometry(R * 0.82, 0.022, 4, 32), PAL.WHITE, { y: 0.052, rx: Math.PI / 2, shade: 0 });
  b.add(new THREE.TorusGeometry(R * 0.96, 0.012, 4, 32), PAL.WARN, { y: 0.052, rx: Math.PI / 2, shade: 0 });
  b.box(0.08, 0.008, 0.5, PAL.WHITE, -0.14, 0.05, 0, { shade: 0 });
  b.box(0.08, 0.008, 0.5, PAL.WHITE, 0.14, 0.05, 0, { shade: 0 });
  b.box(0.22, 0.008, 0.08, PAL.WHITE, 0, 0.05, 0, { shade: 0 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    b.cyl(0.025, 0.03, 0.035, PAL.FRAME, Math.cos(a) * R * 0.93, 0.04, Math.sin(a) * R * 0.93, 8, { shade: 0 });
    b.cyl(0.018, 0.018, 0.015, i % 2 ? PAL.LAMP : 0x7fd26b, Math.cos(a) * R * 0.93, 0.075, Math.sin(a) * R * 0.93, 8, { shade: 0 });
  }
  return b.build();
}

/**
 * Ko'prik (daryo ustida): asfalt yo'l, o'rtada oq chiziq, beton bordyur va panjara, suvdagi tayanchlar, chiroq ustunlari.
 * span — uzunligi (x bo'ylab), width — eni (z bo'ylab), plitkada. Markazi (0,0,0).
 */
export function bridgeModel(span, width) {
  const b = new Builder(41);
  const surface = STYLE3D.BRIDGE_HEIGHT;
  const deckY = surface - 0.015;
  const W = width - 0.1;
  b.rbox(span, 0.12, W, PAL.CONCRETE, 0, deckY - 0.12, 0, { radius: 0.03 });
  b.box(span - 0.05, 0.015, W - 0.3, PAL.ASPHALT, 0, deckY, 0, { shade: 0.01 });
  // Yo'l chiziqlari ko'prikda ham shu kenglik va oraliqda davom etadi.
  const dashes = Math.floor(span / 1.54);
  for (let i = 0; i < dashes; i++) {
    b.box(0.86, 0.004, 0.105, 0xe5d4a3, (i - (dashes - 1) / 2) * 1.54, surface, 0, { shade: 0 });
  }
  for (const side of [-1, 1]) {
    b.box(span - 0.05, 0.004, 0.075, 0xd3c8a6, 0, surface, side * (W / 2 - 0.32), { shade: 0 });
    const z = side * (W / 2 - 0.07);
    b.rbox(span, 0.07, 0.14, PAL.CONCRETE_LIGHT, 0, deckY, z, { radius: 0.02 }); // bordyur
    b.box(span, 0.025, 0.025, PAL.STEEL_LIGHT, 0, deckY + 0.24, z, { shade: 0 }); // panjara
    for (let x = -span / 2 + 0.2; x <= span / 2 - 0.2; x += 0.4) b.box(0.025, 0.17, 0.025, PAL.STEEL_LIGHT, x, deckY + 0.07, z, { shade: 0 });
    for (const x of [-span * 0.3, span * 0.3]) {
      b.cyl(0.02, 0.025, 0.6, PAL.STEEL, x, deckY + 0.07, z, 6);
      b.box(0.12, 0.03, 0.05, PAL.STEEL, x + 0.05, deckY + 0.66, z, { shade: 0 });
      b.box(0.06, 0.02, 0.04, PAL.LAMP, x + 0.09, deckY + 0.64, z, { shade: 0 });
    }
  }
  // Suvdagi tayanchlar (oyoqlar) — oraliqlarda
  const piers = Math.max(1, Math.round(span / 4));
  for (let i = 1; i <= piers; i++) {
    const x = -span / 2 + (i * span) / (piers + 1);
    b.rbox(0.4, 0.5, W * 0.8, PAL.CONCRETE_DARK, x, -0.5, 0, { radius: 0.06 });
  }
  return b.build();
}

/** Samolyot (havo zarbasi): kulrang, belgisiz (haqiqiy belgi yo'q). +x — oldinga. Strelasimon qanot, kabina, raketalar. */
export function planeModel() {
  const b = new Builder(31);
  const GREY = 0x7c858e;
  const DARK = 0x5d666f;
  const body = new THREE.CylinderGeometry(0.16, 0.12, 2.2, 14);
  body.rotateZ(-Math.PI / 2);
  b.add(body, GREY, { shade: 0.03 });
  b.add(new THREE.ConeGeometry(0.16, 0.55, 14), DARK, { x: 1.37, rz: -Math.PI / 2, shade: 0.03 });
  // Strelasimon qanot (yassi shakl)
  const wing = new THREE.Shape();
  wing.moveTo(0.35, 0);
  wing.lineTo(-0.45, 1.25);
  wing.lineTo(-0.7, 1.25);
  wing.lineTo(-0.55, 0);
  wing.closePath();
  for (const side of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(wing, { depth: 0.04, bevelEnabled: false });
    g.rotateX(side * Math.PI / 2); // o'ng qanot +z ga, chap −z ga (ko'zgu emas — yuzlar to'g'ri qoladi)
    b.add(g, GREY, { y: -0.02, shade: 0.03 });
    // Raketa osmalari
    b.barrel(0.035, 0.5, 0xe3e1da, -0.3, -0.1, side * 0.6, 8);
    b.add(new THREE.ConeGeometry(0.035, 0.12, 8), DARK, { x: 0.26, y: -0.1, z: side * 0.6, rz: -Math.PI / 2, shade: 0 });
    b.box(0.2, 0.06, 0.012, DARK, -0.15, -0.06, side * 0.6, { shade: 0 });
    // Havo olgichlari
    b.rbox(0.4, 0.14, 0.1, DARK, 0.2, -0.08, side * 0.17, { radius: 0.03 });
    // Ikki dum qanoti (qiya)
    b.box(0.35, 0.45, 0.03, DARK, -0.95, 0.05, side * 0.12, { rx: -side * 0.35, shade: 0.03 });
    b.box(0.3, 0.025, 0.55, GREY, -1.0, -0.01, side * 0.3, { shade: 0.03 });
  }
  // Kabina oynasi va ramkasi, reaktiv soplo
  b.add(new THREE.SphereGeometry(0.15, 12, 8, 0, TAU, 0, Math.PI / 2), 0x2c4a63, { x: 0.65, y: 0.1, sx: 2.2, sy: 0.9, shade: 0 });
  b.box(0.012, 0.13, 0.012, PAL.FRAME, 0.55, 0.12, 0, { shade: 0 });
  b.barrel(0.13, 0.15, PAL.FRAME, -1.25, 0, 0, 14);
  b.barrel(0.09, 0.02, 0xff9a3c, -1.27, 0, 0, 12);
  return b.build();
}
