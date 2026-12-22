// binolar3d.js — Rossiya binolarining to'liq 3D modellari (zona.buildingModel3D, CONTRACTS §9.4).
// three va Builder import qilinmaydi (§9 import qoidasi): ular yadrodan `kit` bo'lib keladi.
// Uslub: og'ir temir-beton, qiya zirh etaklari (glasis), qum qoplar, portlashga qarshi devorlar,
// antenna va radarlar; ranglar — kulrang-ko'k "qishki" (texnikadagi skin.camo 'c' bilan bir xil his),
// tomlarda yupqa qor. Davlat rangi faqat ingichka belgi chizig'i. Bayroq, gerb, yulduz, haqiqiy nom yo'q.
// (0,0,0) — maydon markazi, 1 birlik = 1 plitka, hamma narsa w×h maydon ichida. +z — old tomon (port: suv).
// O'lcham (plitka) o'zgarmaydi — bu o'yin qoidasi; "katta" ko'rinish balandlik va qalin devor bilan.

let THREE;
let Builder;

/** Rossiya binolari ranglari (bo'yalmaydi — beton va metall; davlat rangi faqat chiziq). */
const C = Object.freeze({
  pad: 0x5c6367, // poydevor plitasi
  slab: 0x6e767b, // ichki beton plita
  concrete: 0x9aa3a8, // asosiy beton (sovuq kulrang)
  concreteDark: 0x747d83, // tom qirrasi, choklar
  armor: 0x5f6f78, // zirh plitalari (kulrang-ko'k)
  armorDark: 0x46535c, // qiya zirh etagi
  steel: 0x7d868c, // metall detal
  dark: 0x2a2f33, // eshik, stvol, panjara
  glass: 0x2f4b5a, // tor oynalar
  snow: 0xe2e8ec, // tomdagi qor
  sand: 0x8a8a7d, // qum qoplar (qishki, kulrangroq)
  earth: 0x6c7366, // tuproq bilan ko'milgan tom
  crate: 0x56604f, // yashiklar
  light: 0xffcf73, // chiroq
  red: 0xd8412f, // antenna chirog'i
  white: 0xd9dee1, // chiziqlar
});

const sides = [-1, 1];

/** Modellar shu o'lchamlar (plitka) uchun chizilgan; boshqa o'lcham kelsa — null (umumiy model, xavfsiz). */
const SIZES = Object.freeze({
  hq: [4, 4], barracks: [3, 3], powerPlant: [2, 3], supplyCenter: [3, 3], factory: [4, 3], techCenter: [3, 3],
  incomeBuilding: [3, 3], tower: [2, 2], wall: [1, 1], port: [3, 3], airfield: [4, 4], superweapon: [4, 4],
});

/** Kesik piramida (qiya devorli blok): pastki o'lcham w×d, ustki — (1-k) marta kichik. y — pastki tomoni. */
function frustum(b, w, d, h, k, color, x = 0, y = 0, z = 0) {
  const g = new THREE.CylinderGeometry(1 - k, 1, h, 4, 1);
  g.rotateY(Math.PI / 4);
  return b.add(g, color, { x, y: y + h / 2, z, sx: w / Math.SQRT2, sz: d / Math.SQRT2, shade: 0.03 });
}

/** Yarim silindr (yarim aylana tomli ombor/angar): o'qi x bo'ylab (alongZ — z bo'ylab), y — pastki tomoni. */
function halfCyl(b, r, len, color, x, y, z, alongZ = false) {
  const g = new THREE.CylinderGeometry(r, r, len, b.segs(16), 1, false, 0, Math.PI);
  g.rotateZ(Math.PI / 2);
  if (alongZ) g.rotateY(Math.PI / 2);
  return b.add(g, color, { x, y, z, shade: 0.03 });
}

/** Davlat rangidagi ingichka belgi chizig'i. */
function stripe(b, w, d, team, x, y, z) {
  b.box(w, 0.02, d, team, x, y, z, { shade: 0 });
}

/** Poydevor: qalin beton plita, panel choklari va old/orqa chetda davlat chizig'i. */
function pad(b, W, H, team) {
  b.box(W, 0.06, H, C.pad, 0, 0, 0);
  b.box(W - 0.14, 0.03, H - 0.14, C.slab, 0, 0.06, 0);
  if (!b.lo) {
    for (let i = 1; i < Math.round(W); i++) b.box(0.015, 0.006, H - 0.16, C.dark, -W / 2 + (i * W) / Math.round(W), 0.09, 0, { shade: 0 });
    for (let j = 1; j < Math.round(H); j++) b.box(W - 0.16, 0.006, 0.015, C.dark, 0, 0.09, -H / 2 + (j * H) / Math.round(H), { shade: 0 });
  }
  for (const s of sides) stripe(b, W * 0.86, 0.05, team, 0, 0.06, s * (H / 2 - 0.035));
}

/**
 * Og'ir zirhli korpus: pastda qiya zirh etagi, tik beton devor, zirh plitalari, tor oynalar,
 * davlat chizig'i, tom qirrasi va qor. Ustki balandlikni qaytaradi.
 */
function heavyHall(b, x, z, w, d, h, team, y = 0.09, wall = C.concrete) {
  frustum(b, w, d, 0.3, 0.1, C.armorDark, x, y, z);
  const cw = w * 0.9;
  const cd = d * 0.9;
  b.rbox(cw, h, cd, wall, x, y, z, { radius: 0.03, seg: 1 });
  // Zirh plitalari (old va orqa, yon tomonlar)
  for (const s of sides) {
    const nx = Math.max(1, Math.floor(cw / 0.5));
    for (let i = 0; i < nx; i++) {
      const px = x - cw / 2 + (cw * (i + 0.5)) / nx;
      b.box(cw / nx - 0.05, h * 0.42, 0.03, C.armor, px, y + 0.3, z + s * (cd / 2 + 0.015));
    }
    const nz = Math.max(1, Math.floor(cd / 0.5));
    for (let i = 0; i < nz; i++) {
      const pz = z - cd / 2 + (cd * (i + 0.5)) / nz;
      b.box(0.03, h * 0.42, cd / nz - 0.05, C.armor, x + s * (cw / 2 + 0.015), y + 0.3, pz);
    }
    // Tor (o'q otish) oynalari
    b.box(cw * 0.8, 0.05, 0.02, C.glass, x, y + h * 0.8, z + s * (cd / 2 + 0.01), { shade: 0 });
    b.box(0.02, 0.05, cd * 0.7, C.glass, x + s * (cw / 2 + 0.01), y + h * 0.8, z, { shade: 0 });
  }
  b.box(cw + 0.012, 0.035, cd + 0.012, team, x, y + h * 0.64, z, { shade: 0 });
  b.box(cw + 0.04, 0.07, cd + 0.04, C.concreteDark, x, y + h, z);
  b.box(cw - 0.08, 0.025, cd - 0.08, C.snow, x, y + h + 0.07, z, { shade: 0.02 });
  return y + h + 0.07;
}

/** Qiya devorli beton blok (bunker qavati) + tom qirrasi va qor. Ustki balandlikni qaytaradi. */
function slopedBlock(b, x, z, w, d, h, y, k = 0.14, color = C.concrete) {
  frustum(b, w, d, h, k, color, x, y, z);
  const tw = w * (1 - k);
  const td = d * (1 - k);
  b.box(tw + 0.03, 0.06, td + 0.03, C.concreteDark, x, y + h, z);
  b.box(tw - 0.06, 0.025, td - 0.06, C.snow, x, y + h + 0.06, z, { shade: 0.02 });
  return y + h + 0.06;
}

/** Antenna ustuni: ingichka mast, ko'ndalang tayoqlar, tepada qizil chiroq. */
function mast(b, x, y, z, h) {
  b.cyl(0.012, 0.028, h, C.steel, x, y, z, 6);
  for (let i = 1; i < 4; i++) b.box(0.26 - i * 0.05, 0.018, 0.018, C.dark, x, y + (i * h) / 4, z);
  b.box(0.05, 0.05, 0.05, C.red, x, y + h, z, { shade: 0 });
}

/** Chiroq (sariq). */
function lamp(b, x, y, z) {
  if (!b.lo) b.box(0.06, 0.04, 0.06, C.light, x, y, z, { shade: 0 });
}

/** Tomdagi ventilyatsiya qutisi. */
function vent(b, x, y, z, s = 0.22) {
  b.box(s, 0.12, s, C.steel, x, y, z);
  b.box(s + 0.04, 0.03, s + 0.04, C.dark, x, y + 0.12, z);
}

/** Qum qoplar devori: 2 qator, x (yoki z) bo'ylab a dan c gacha. */
function sandbags(b, a, c, fixed, alongX = true, rows = 2) {
  if (b.lo) {
    const len = c - a;
    const m = (a + c) / 2;
    if (alongX) b.box(len, 0.075 * rows, 0.11, C.sand, m, 0.09, fixed);
    else b.box(0.11, 0.075 * rows, len, C.sand, fixed, 0.09, m);
    return;
  }
  const n = Math.max(1, Math.floor((c - a) / 0.16));
  const step = (c - a) / n;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? step / 2 : 0;
    const cnt = r % 2 ? n - 1 : n;
    for (let i = 0; i < cnt; i++) {
      const p = a + step * (i + 0.5) + off;
      if (alongX) b.rbox(step - 0.012, 0.072, 0.11, C.sand, p, 0.09 + r * 0.074, fixed, { radius: 0.025, seg: 1 });
      else b.rbox(0.11, 0.072, step - 0.012, C.sand, fixed, 0.09 + r * 0.074, p, { radius: 0.025, seg: 1 });
    }
  }
}

/** Portlashga qarshi T-devor bo'laklari (x yoki z bo'ylab). */
function blastWall(b, a, c, fixed, alongX = true, h = 0.5) {
  const n = Math.max(1, Math.round((c - a) / 0.3));
  const step = (c - a) / n;
  for (let i = 0; i < n; i++) {
    const p = a + step * (i + 0.5);
    const [x, z] = alongX ? [p, fixed] : [fixed, p];
    const [w, d] = alongX ? [step - 0.025, 0.16] : [0.16, step - 0.025];
    const [tw, td] = alongX ? [step - 0.025, 0.07] : [0.07, step - 0.025];
    b.box(w, 0.1, d, C.concreteDark, x, 0.09, z);
    b.box(tw, h, td, C.concrete, x, 0.19, z);
    if (!b.lo) b.box(tw + 0.01, 0.02, td + 0.01, C.snow, x, 0.19 + h, z, { shade: 0 });
  }
}

/** Zirhli eshik (old tomonda, +z yoki -z ga qaragan). */
function armoredDoor(b, x, z, w, h, s = 1) {
  b.box(w + 0.12, h + 0.08, 0.12, C.armorDark, x, 0.09, z);
  b.box(w, h, 0.03, C.dark, x, 0.09, z + s * 0.07);
  if (!b.lo) for (let i = 1; i < 4; i++) b.box(w - 0.04, 0.015, 0.01, C.steel, x, 0.09 + (i * h) / 4, z + s * 0.09, { shade: 0 });
  lamp(b, x, 0.09 + h + 0.1, z + s * 0.08);
}

/** Aylanuvchi radar (spin): tirgak va panjarali antenna. */
function radarSpin(kit, lod) {
  const t = new kit.Builder(57, lod);
  t.cyl(0.05, 0.07, 0.2, C.dark, 0, 0, 0, 8);
  t.box(0.7, 0.22, 0.05, C.steel, 0, 0.2, 0);
  if (!t.lo) for (let i = -3; i <= 3; i++) t.box(0.012, 0.2, 0.06, C.dark, i * 0.1, 0.21, 0, { shade: 0 });
  t.box(0.08, 0.08, 0.16, C.armor, 0, 0.27, -0.09);
  return t.build();
}

/** Ko'tarilgan likopcha antenna. */
function dish(b, x, y, z, r) {
  b.cyl(0.05, 0.09, 0.3, C.dark, x, y, z, 8);
  b.add(new THREE.SphereGeometry(r, b.segs(16), b.lo ? 4 : 8, 0, Math.PI * 2, 0, 1.2), C.white, { x, y: y + 0.32, z, rx: -0.6, sy: 0.35 });
  b.pipe([x, y + 0.32, z], [x, y + 0.52, z + 0.22], 0.02, C.dark);
}

// --- Binolar ------------------------------------------------------------------

/** Shtab: qiya zirhli asos, uch qavatli qo'mondonlik bunkeri, aylanuvchi radar, antennalar, qum qoplar. */
function hq(b, W, H, team, out, kit, lod) {
  frustum(b, 3.5, 3.3, 0.42, 0.08, C.armorDark, 0, 0.09, -0.15);
  const top1 = heavyHall(b, 0, -0.25, 2.8, 2.3, 0.95, team, 0.51);
  const top2 = slopedBlock(b, -0.1, -0.4, 1.9, 1.5, 0.55, top1, 0.16);
  // Qo'mondonlik kabinasi: oyna kamari va tom
  b.box(1.3, 0.2, 1.0, C.glass, -0.1, top2, -0.4, { shade: 0 });
  b.box(1.45, 0.07, 1.15, C.armor, -0.1, top2 + 0.2, -0.4);
  b.box(1.3, 0.02, 1.0, C.snow, -0.1, top2 + 0.27, -0.4, { shade: 0 });
  out.spin = radarSpin(kit, lod);
  out.spinPos = [0.25, top2 + 0.29, -0.45];
  mast(b, -1.2, top1, -1.1, 1.3);
  mast(b, 1.2, top1, -1.15, 1.0);
  for (const s of sides) {
    vent(b, s * 1.0, top1, 0.55);
    // Yon qo'shimcha bloklar
    heavyHall(b, s * 1.5, 0.75, 0.7, 0.9, 0.6, team);
    lamp(b, s * 1.5, 0.84, 1.22);
  }
  // Old kirish: zirhli eshik va qiya himoya
  frustum(b, 1.5, 0.7, 0.55, 0.2, C.armorDark, 0, 0.09, 1.25);
  armoredDoor(b, 0, 1.6, 0.66, 0.42);
  // Qum qoplar burchaklarda
  sandbags(b, -1.85, -0.75, 1.82);
  sandbags(b, 0.75, 1.85, 1.82);
  for (const s of sides) sandbags(b, 1.25, 1.75, s * 1.88, false);
  out.height = top2 + 0.75;
}

/** Kazarma: tuproq bilan ko'milgan uzun bunker, beton old fasad, 2 eshik, kuzatuv minorasi, qum qoplar. */
function barracks(b, W, H, team, out) {
  frustum(b, 2.7, 1.8, 0.95, 0.32, C.earth, 0, 0.09, -0.4);
  b.box(2.7 * 0.68 - 0.1, 0.03, 1.8 * 0.68 - 0.1, C.snow, 0, 1.04, -0.4, { shade: 0.02 });
  // Old beton fasad
  b.rbox(2.3, 0.85, 0.22, C.concrete, 0, 0.09, 0.45, { radius: 0.03, seg: 1 });
  b.box(2.34, 0.07, 0.28, C.concreteDark, 0, 0.94, 0.45);
  b.box(2.31, 0.035, 0.23, team, 0, 0.62, 0.45, { shade: 0 });
  for (const x of [-0.6, 0.6]) armoredDoor(b, x, 0.6, 0.42, 0.45);
  for (const x of [-1.0, 0, 1.0]) b.box(0.22, 0.05, 0.02, C.glass, x, 0.75, 0.57, { shade: 0 });
  // Tomdagi ventilyatsiya va pechka mo'rilari
  for (const x of [-0.7, 0, 0.7]) vent(b, x, 1.04, -0.45, 0.18);
  for (const x of [-0.35, 0.35]) b.cyl(0.04, 0.04, 0.35, C.dark, x, 1.04, -0.15, 8);
  out.emitters.push([-0.35, 1.45, -0.15]);
  // Kuzatuv minorasi (orqa burchak)
  const tx = 1.1;
  const tz = -1.1;
  for (const sx of sides) for (const sz of sides) b.box(0.04, 1.05, 0.04, C.steel, tx + sx * 0.14, 0.09, tz + sz * 0.14);
  b.box(0.42, 0.06, 0.42, C.armor, tx, 1.14, tz);
  sandbags(b, tx - 0.2, tx + 0.2, tz + 0.18, true, 1);
  b.box(0.42, 0.06, 0.42, C.armorDark, tx, 1.42, tz);
  b.box(0.3, 0.22, 0.3, C.glass, tx, 1.2, tz);
  lamp(b, tx, 1.48, tz);
  // Old: qum qoplar va saf maydoni chiziqlari
  sandbags(b, -1.35, -0.45, 1.3);
  sandbags(b, 0.45, 1.35, 1.3);
  if (!b.lo) for (let i = 0; i < 5; i++) b.box(0.3, 0.006, 0.03, C.white, -0.9 + i * 0.45, 0.09, 0.95, { shade: 0 });
  out.height = 1.55;
}

/** Elektr stansiyasi: giperbolik sovutish minorasi, turbina zali, transformatorlar, quvurlar. */
function powerPlant(b, W, H, team, out) {
  const pts = [];
  const prof = [[0.74, 0], [0.66, 0.4], [0.54, 0.9], [0.48, 1.3], [0.5, 1.6], [0.56, 1.8]];
  for (const [r, y] of prof) pts.push(new THREE.Vector2(r, y));
  b.add(new THREE.LatheGeometry(pts, b.segs(20)), C.concrete, { x: 0, y: 0.09, z: -0.68, shade: 0.03 });
  b.cyl(0.5, 0.5, 0.02, C.dark, 0, 1.75, -0.68, 16);
  b.add(new THREE.CylinderGeometry(0.565, 0.565, 0.04, b.segs(20), 1, true), team, { x: 0, y: 1.83, z: -0.68, shade: 0 });
  out.emitters.push([0, 1.95, -0.68]);
  // Tayanch oyoqlari
  if (!b.lo) for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    b.box(0.05, 0.12, 0.05, C.concreteDark, Math.cos(a) * 0.7, 0.09, -0.68 + Math.sin(a) * 0.7);
  }
  // Turbina zali
  const top = heavyHall(b, 0, 0.5, 1.75, 0.9, 0.75, team);
  b.cyl(0.07, 0.09, 0.9, C.steel, 0.55, top, 0.4, 10);
  b.box(0.2, 0.05, 0.2, C.red, 0.55, top + 0.6, 0.4, { shade: 0 });
  out.emitters.push([0.55, top + 0.95, 0.4]);
  vent(b, -0.45, top, 0.5);
  // Transformatorlar (old)
  for (const x of [-0.45, 0.45]) {
    b.box(0.42, 0.32, 0.26, C.armor, x, 0.09, 1.2);
    if (!b.lo) for (let i = 0; i < 5; i++) b.box(0.02, 0.28, 0.3, C.dark, x - 0.16 + i * 0.08, 0.1, 1.2, { shade: 0 });
    for (const s of sides) b.cyl(0.025, 0.035, 0.2, C.white, x + s * 0.12, 0.41, 1.2, 6);
  }
  b.pipe([-0.3, 0.5, -0.1], [-0.3, 0.5, 0.06], 0.07, C.steel);
  b.pipe([0.3, 0.5, -0.1], [0.3, 0.5, 0.06], 0.07, C.steel);
  out.height = 1.95;
}

/** Ta'minot markazi: yarim aylana zirhli ombor, yuklash platformasi, yoqilg'i sisternalari, yashiklar. */
function supplyCenter(b, W, H, team, out) {
  halfCyl(b, 0.82, 2.4, C.armor, 0, 0.09, -0.55);
  if (!b.lo) for (let i = 0; i < 7; i++) halfCyl(b, 0.84, 0.05, C.armorDark, -1.08 + i * 0.36, 0.09, -0.55);
  b.box(2.42, 0.035, 0.06, team, 0, 0.3, 0.24, { shade: 0 });
  b.box(1.6, 0.03, 0.4, C.snow, 0, 0.9, -0.55, { shade: 0.02 });
  vent(b, -0.5, 0.89, -0.75, 0.18);
  vent(b, 0.5, 0.89, -0.75, 0.18);
  // Yuklash eshiklari va platforma
  for (const x of [-0.6, 0.6]) {
    b.box(0.78, 0.6, 0.3, C.armorDark, x, 0.09, 0.1);
    b.box(0.62, 0.48, 0.03, C.dark, x, 0.09, 0.26);
    lamp(b, x, 0.72, 0.27);
  }
  b.box(2.5, 0.22, 0.42, C.concreteDark, 0, 0.09, 0.5);
  b.box(2.5, 0.02, 0.05, C.white, 0, 0.31, 0.69, { shade: 0 });
  // Yoqilg'i sisternalari
  for (const z of [0.98, 1.3]) {
    b.pipe([-1.35, 0.3, z], [-0.35, 0.3, z], 0.14, C.steel, 14);
    for (const x of [-1.15, -0.55]) b.box(0.08, 0.16, 0.26, C.dark, x, 0.09, z);
  }
  // Yashiklar to'dasi
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = 0.55 + i * 0.36;
    const z = 0.98 + j * 0.34;
    b.box(0.3, 0.28, 0.28, C.crate, x, 0.09, z);
    b.box(0.3, 0.02, 0.28, C.snow, x, 0.37, z, { shade: 0 });
  }
  b.box(0.3, 0.28, 0.28, C.crate, 0.73, 0.39, 1.15);
  mast(b, 1.25, 0.09, -1.3, 1.45);
  out.height = 1.6;
}

/** Zavod: ulkan zirhli sex, arra tishli tom, ikki og'ir darvoza, mo'rilar, portlashga qarshi devorlar. */
function factory(b, W, H, team, out) {
  const top = heavyHall(b, 0, -0.3, 3.6, 2.0, 1.15, team);
  // Arra tishli tom (oynali)
  for (let i = 0; i < 5; i++) {
    const x = -1.36 + i * 0.68;
    b.box(0.66, 0.045, 1.6, C.armor, x, top + 0.12, -0.3, { rz: 0.42 });
    b.box(0.03, 0.26, 1.6, C.glass, x + 0.31, top, -0.3, { shade: 0 });
  }
  // Mo'rilar (tutun)
  for (const x of [-1.45, -1.05]) {
    b.cyl(0.11, 0.14, 1.1, C.concreteDark, x, top, -1.05, 12);
    b.cyl(0.12, 0.12, 0.05, team, x, top + 0.9, -1.05, 12, { shade: 0 });
    out.emitters.push([x, top + 1.15, -1.05]);
  }
  mast(b, 1.55, top, -1.05, 0.9);
  // Ikki og'ir darvoza
  for (const s of sides) {
    b.box(1.34, 1.0, 0.16, C.armorDark, s * 0.85, 0.09, 0.74);
    b.box(1.14, 0.86, 0.03, C.dark, s * 0.85, 0.09, 0.835);
    if (!b.lo) for (let i = 1; i < 6; i++) b.box(1.1, 0.014, 0.01, C.steel, s * 0.85, 0.09 + i * 0.143, 0.855, { shade: 0 });
    lamp(b, s * 0.85, 1.12, 0.84);
  }
  // Old maydon: sinov yo'lagi chiziqlari va devorlar
  if (!b.lo) for (let i = 0; i < 6; i++) b.box(0.24, 0.006, 0.04, C.white, -1.25 + i * 0.5, 0.09, 1.05, { shade: 0 });
  blastWall(b, -1.9, -1.15, 1.3, true, 0.42);
  blastWall(b, 1.15, 1.9, 1.3, true, 0.42);
  out.height = top + 1.2;
}

/** Texnologiya markazi: qiya asos, laboratoriya korpusi, gumbazli minora, katta likopcha va antenna qatori. */
function techCenter(b, W, H, team, out) {
  frustum(b, 2.6, 2.4, 0.5, 0.1, C.armorDark, 0, 0.09, -0.1);
  const top = heavyHall(b, -0.25, -0.2, 1.9, 1.7, 0.75, team, 0.59);
  // Laboratoriya minorasi
  b.cyl(0.3, 0.34, 1.6, C.concrete, 0.9, 0.09, -0.8, 8);
  b.cyl(0.32, 0.32, 0.18, C.glass, 0.9, 1.2, -0.8, 8, { shade: 0 });
  b.cyl(0.312, 0.312, 0.03, team, 0.9, 0.9, -0.8, 8, { shade: 0 });
  b.add(new THREE.SphereGeometry(0.31, b.segs(16), b.lo ? 4 : 8, 0, Math.PI * 2, 0, Math.PI / 2), C.white, { x: 0.9, y: 1.69, z: -0.8 });
  mast(b, 0.9, 1.98, -0.8, 0.4);
  dish(b, -0.7, top, -0.55, 0.38);
  for (const x of [-0.1, 0.25]) mast(b, x, top, -0.85, 0.7);
  vent(b, 0.15, top, 0.25);
  // Old: oynali kirish
  b.box(0.9, 0.5, 0.2, C.armorDark, -0.25, 0.59, 0.78);
  b.box(0.72, 0.36, 0.02, C.glass, -0.25, 0.62, 0.885, { shade: 0 });
  sandbags(b, 0.5, 1.3, 1.3);
  sandbags(b, -1.3, -0.9, 1.3);
  out.height = 2.4;
}

/** Daromad binosi (gaz kompressor stansiyasi): ikki shar rezervuar, kompressor zali, quvur estakadasi, mash'ala. */
function incomeBuilding(b, W, H, team, out) {
  for (const x of [-0.7, 0.7]) {
    const cy = 1.12;
    b.add(new THREE.SphereGeometry(0.5, b.segs(16), b.lo ? 6 : 12), C.white, { x, y: cy, z: -0.6, shade: 0.03 });
    b.cyl(0.505, 0.505, 0.04, team, x, cy - 0.02, -0.6, 16, { shade: 0 });
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      b.cyl(0.025, 0.025, 0.85, C.steel, x + Math.cos(a) * 0.36, 0.09, -0.6 + Math.sin(a) * 0.36, 6);
    }
    if (!b.lo) b.add(new THREE.TorusGeometry(0.52, 0.015, 4, 20), C.dark, { x, y: cy + 0.22, z: -0.6, rx: Math.PI / 2, shade: 0 });
  }
  const top = heavyHall(b, -0.2, 0.68, 2.2, 0.85, 0.6, team);
  vent(b, -0.7, top, 0.68);
  vent(b, 0.3, top, 0.68);
  // Quvurlar: rezervuarlardan zalga
  for (const x of [-0.7, 0.7]) b.pipe([x, 0.45, -0.1], [x, 0.45, 0.3], 0.05, C.steel);
  b.pipe([-0.7, 0.28, 0.0], [1.2, 0.28, 0.0], 0.045, C.armor);
  // Mash'ala minorasi
  b.cyl(0.035, 0.07, 2.0, C.steel, 1.25, 0.09, 1.1, 8);
  b.box(0.12, 0.08, 0.12, C.red, 1.25, 2.09, 1.1, { shade: 0 });
  out.emitters.push([1.25, 2.25, 1.1]);
  sandbags(b, -1.35, -0.35, 1.3);
  out.height = 2.2;
}

/** Himoya minorasi: qiya beton dot, qalin qavat, aylanuvchi minora (qo'sh og'ir stvol + raketa bloki). */
function tower(b, W, H, team, out, kit, lod) {
  frustum(b, 1.8, 1.8, 0.5, 0.16, C.armorDark, 0, 0.09, 0);
  const top = slopedBlock(b, 0, 0, 1.45, 1.45, 0.45, 0.59, 0.14);
  for (const s of sides) {
    b.box(0.5, 0.05, 0.02, C.dark, 0, 0.82, s * 0.655, { shade: 0 });
    b.box(0.02, 0.05, 0.5, C.dark, s * 0.655, 0.82, 0, { shade: 0 });
  }
  b.box(1.27, 0.035, 1.27, team, 0, 0.9, 0, { shade: 0 });
  b.cyl(0.5, 0.54, 0.08, C.steel, 0, top, 0, 16);
  if (!b.lo) for (const sx of sides) for (const sz of sides) b.box(0.06, 0.04, 0.06, C.light, sx * 0.58, 0.59, sz * 0.58, { shade: 0 });
  sandbags(b, -0.85, -0.3, 0.88, true, 1);
  sandbags(b, 0.3, 0.85, 0.88, true, 1);
  // Minora (aylanadi): +x — stvol yo'nalishi
  const t = new kit.Builder(93, lod);
  t.cyl(0.4, 0.44, 0.1, C.armorDark, 0, 0, 0, 16);
  frustum(t, 0.78, 0.62, 0.26, 0.22, C.armor, -0.02, 0.1, 0);
  t.box(0.3, 0.16, 0.36, C.armorDark, 0.2, 0.12, 0);
  for (const z of [-0.09, 0.09]) {
    t.barrel(0.04, 0.8, C.dark, 0.22, 0.22, z, 10);
    t.barrel(0.055, 0.1, C.steel, 0.9, 0.22, z, 10);
  }
  // Raketa bloki (yonda)
  t.box(0.36, 0.16, 0.16, C.armorDark, -0.05, 0.18, -0.38);
  if (!t.lo) for (const y of [0.22, 0.29]) for (const z of [-0.42, -0.34]) t.barrel(0.025, 0.02, C.dark, 0.13, y, z, 8);
  t.box(0.08, 0.1, 0.08, C.glass, -0.18, 0.36, 0.14);
  out.turret = t.build();
  out.pivot = [0, top + 0.08, 0];
  out.muzzle = [1.0, 0.22, 0];
  out.height = top + 0.5;
}

/** Devor: qalin qiya beton to'siq, zirh qopqoq, davlat chizig'i, tepada qor. */
function wall(b, team, out) {
  b.box(0.98, 0.1, 0.98, C.concreteDark, 0, 0, 0);
  frustum(b, 0.94, 0.94, 0.58, 0.2, C.concrete, 0, 0.1, 0);
  b.box(0.79, 0.035, 0.79, team, 0, 0.42, 0, { shade: 0 });
  b.box(0.8, 0.08, 0.8, C.armor, 0, 0.68, 0);
  b.box(0.72, 0.025, 0.72, C.snow, 0, 0.76, 0, { shade: 0 });
  if (!b.lo) for (const s of sides) {
    b.box(0.012, 0.4, 0.86, C.concreteDark, s * 0.2, 0.12, 0, { shade: 0 });
    b.box(0.86, 0.4, 0.012, C.concreteDark, 0, 0.12, s * 0.2, { shade: 0 });
  }
  out.height = 0.8;
}

/** Port: +z — suv. Beton qirg'oq, kemabog'lar, portal kran, ombor, sisternalar, konteynerlar. */
function port(b, W, H, team, out) {
  b.box(W, 0.14, 0.85, C.concreteDark, 0, 0.06, 1.0);
  b.box(W, 0.03, 0.05, team, 0, 0.2, 1.38, { shade: 0 });
  for (const x of [-1.1, -0.35, 0.35, 1.1]) {
    b.cyl(0.05, 0.06, 0.1, C.dark, x, 0.2, 1.25, 8);
    b.box(0.22, 0.12, 0.05, C.dark, x, 0.05, 1.42);
  }
  // Ombor
  const top = heavyHall(b, -0.5, -0.75, 1.8, 1.0, 0.8, team);
  vent(b, -0.9, top, -0.75);
  armoredDoor(b, -0.5, -0.2, 0.6, 0.48);
  // Portal kran
  for (const x of [0.55, 1.25]) for (const z of [0.1, 0.9]) b.box(0.07, 1.4, 0.07, C.steel, x, 0.2, z);
  for (const z of [0.1, 0.9]) b.box(0.8, 0.1, 0.08, C.armor, 0.9, 1.6, z);
  b.box(0.2, 0.1, 1.3, C.armor, 0.9, 1.7, 0.75);
  b.box(0.28, 0.2, 0.26, C.armorDark, 0.9, 1.5, 0.55);
  b.pipe([0.9, 1.5, 1.2], [0.9, 0.9, 1.2], 0.01, C.dark);
  b.box(0.12, 0.06, 0.12, C.dark, 0.9, 0.84, 1.2);
  // Sisternalar va konteynerlar
  b.cyl(0.3, 0.3, 0.7, C.white, 1.05, 0.09, -0.95, 14);
  b.cyl(0.305, 0.305, 0.03, team, 1.05, 0.55, -0.95, 14, { shade: 0 });
  for (const [x, z, c] of [[-1.05, 0.35, C.armor], [-0.35, 0.35, C.crate], [-0.7, 0.35, C.armorDark]]) {
    b.box(0.3, 0.3, 0.62, c, x, 0.09, z);
    if (!b.lo) for (let i = 0; i < 4; i++) b.box(0.31, 0.3, 0.015, C.dark, x, 0.09, z - 0.24 + i * 0.16, { shade: 0 });
  }
  mast(b, 0.25, 0.09, -1.3, 1.3);
  out.height = 2.0;
}

/** Aerodrom: uchish yo'lagi, ikki mustahkam (beton) angar, dispetcher minorasi va radar. */
function airfield(b, W, H, team, out, kit, lod) {
  b.box(3.8, 0.03, 1.1, C.dark, 0, 0.09, 1.2);
  if (!b.lo) {
    for (let i = 0; i < 8; i++) b.box(0.25, 0.006, 0.05, C.white, -1.6 + i * 0.46, 0.12, 1.2, { shade: 0 });
    for (const s of sides) for (let i = 0; i < 10; i++) b.box(0.05, 0.03, 0.05, C.light, -1.8 + i * 0.4, 0.12, 1.2 + s * 0.5, { shade: 0 });
  }
  for (const s of sides) stripe(b, 3.8, 0.04, team, 0, 0.12, 1.2 + s * 0.53);
  // Mustahkam angarlar (yarim silindr + beton qoplama)
  for (const [x, r, len] of [[-1.0, 0.78, 1.8], [0.55, 0.6, 1.5]]) {
    halfCyl(b, r + 0.06, len, C.concreteDark, x, 0.09, -0.65, true);
    halfCyl(b, r, len + 0.06, C.concrete, x, 0.09, -0.65, true);
    b.box(r * 0.8, 0.03, len * 0.8, C.snow, x, 0.09 + r + 0.03, -0.65, { shade: 0 });
    b.box(r * 1.5, r * 0.85, 0.08, C.armorDark, x, 0.09, -0.65 + len / 2 + 0.02);
    b.box(r * 1.3, r * 0.75, 0.02, C.dark, x, 0.09, -0.65 + len / 2 + 0.07);
    b.box(r * 1.5, 0.03, 0.09, team, x, 0.09 + r * 0.85, -0.65 + len / 2 + 0.02, { shade: 0 });
  }
  // Dispetcher minorasi
  const tx = 1.5;
  const tz = -1.4;
  b.cyl(0.18, 0.24, 1.4, C.concrete, tx, 0.09, tz, 8);
  b.cyl(0.36, 0.28, 0.28, C.glass, tx, 1.49, tz, 8, { shade: 0 });
  b.cyl(0.4, 0.4, 0.07, C.armor, tx, 1.77, tz, 8);
  out.spin = radarSpin(kit, lod);
  out.spinPos = [tx, 1.84, tz];
  mast(b, 1.0, 0.09, -1.75, 1.2);
  sandbags(b, 1.0, 1.85, 0.4);
  out.height = 2.3;
}

/** Strategik qurol: qo'sh shaxta majmuasi — qiya zirhli asos, ikki shaxta qopqog'i, panjarali ko'targich, boshqaruv bunkeri. */
function superweapon(b, W, H, team, out) {
  frustum(b, 3.7, 3.7, 0.35, 0.06, C.armorDark, 0, 0.09, 0);
  b.box(3.2, 0.2, 2.2, C.concrete, 0, 0.44, -0.3);
  b.box(3.22, 0.035, 2.22, team, 0, 0.55, -0.3, { shade: 0 });
  for (const s of sides) {
    const x = s * 0.8;
    b.cyl(0.64, 0.7, 0.25, C.concreteDark, x, 0.64, -0.3, 20);
    b.add(new THREE.CylinderGeometry(0.655, 0.67, 0.04, b.segs(20), 1, true), team, { x, y: 0.8, z: -0.3, shade: 0 });
    b.cyl(0.56, 0.56, 0.02, C.dark, x, 0.89, -0.3, 20);
    // Ikki yarim qopqoq (yopiq)
    for (const [a, dz] of [[Math.PI / 2, -0.012], [-Math.PI / 2, 0.012]]) {
      b.add(new THREE.CylinderGeometry(0.56, 0.56, 0.08, b.segs(20), 1, false, a, Math.PI), C.armor, { x, y: 0.93, z: -0.3 + dz });
    }
    b.box(0.86, 0.09, 0.02, C.dark, x, 0.89, -0.3, { shade: 0 });
    if (!b.lo) for (const z of [-0.2, 0.2]) b.box(0.1, 0.04, 0.1, C.steel, x - 0.45, 0.89, -0.3 + z);
    // Yon portlashga qarshi devorlar
    blastWall(b, -1.25, 0.6, s * 1.72, false, 0.55);
  }
  // Panjarali ko'targich minorasi (orqada)
  const gx = 0;
  const gz = -1.25;
  for (const sx of sides) for (const sz of sides) b.box(0.05, 2.1, 0.05, C.steel, gx + sx * 0.18, 0.64, gz + sz * 0.15);
  if (!b.lo) for (let i = 1; i < 8; i++) {
    const y = 0.64 + i * 0.26;
    b.box(0.41, 0.025, 0.025, C.dark, gx, y, gz + 0.15);
    b.box(0.41, 0.025, 0.025, C.dark, gx, y, gz - 0.15);
  }
  b.box(0.5, 0.08, 0.4, C.armor, gx, 2.74, gz);
  b.box(0.06, 0.06, 0.06, C.red, gx, 2.82, gz, { shade: 0 });
  // Boshqaruv bunkeri (old)
  slopedBlock(b, 0, 1.25, 1.7, 0.85, 0.5, 0.09, 0.18);
  armoredDoor(b, 0, 1.7, 0.5, 0.32);
  for (const s of sides) {
    mast(b, s * 1.6, 0.44, 1.5, 1.1);
    sandbags(b, s > 0 ? 0.95 : -1.75, s > 0 ? 1.75 : -0.95, 1.82);
  }
  out.height = 2.9;
}

/**
 * Rossiya binosining 3D modeli (zona.buildingModel3D, CONTRACTS §9.4).
 * @param {string} type — BUILDING_STATS kaliti
 * @param {{ w: number, h: number, lod?: 'hi'|'lo', look?: string, team?: number }} opts
 * @param {{ THREE: object, Builder: Function }} kit — yadro asboblari
 * @returns {{ body, height, emitters, turret, pivot, muzzle, spin, spinPos } | null}
 */
export function russianBuilding(type, opts, kit) {
  ({ THREE, Builder } = kit);
  const size = SIZES[type];
  const w = opts?.w;
  const h = opts?.h;
  if (!size || size[0] !== w || size[1] !== h) return null; // noma'lum tur yoki o'lcham — umumiy model
  const lod = opts?.lod === 'lo' ? 'lo' : 'hi';
  const team = Number.isFinite(opts?.team) ? opts.team : 0xef4444;
  const b = new Builder(type.length * 29 + w * 5 + h, lod);
  const out = { turret: null, pivot: [0, 0, 0], muzzle: [0.5, 0, 0], spin: null, spinPos: [0, 0, 0], emitters: [], height: 1 };
  const W = w - 0.1; // maydon chetidan biroz ichkarida
  const H = h - 0.1;
  if (type !== 'wall') pad(b, W, H, team);
  switch (type) {
    case 'hq': hq(b, W, H, team, out, kit, lod); break;
    case 'barracks': barracks(b, W, H, team, out); break;
    case 'powerPlant': powerPlant(b, W, H, team, out); break;
    case 'supplyCenter': supplyCenter(b, W, H, team, out); break;
    case 'factory': factory(b, W, H, team, out); break;
    case 'techCenter': techCenter(b, W, H, team, out); break;
    case 'incomeBuilding': incomeBuilding(b, W, H, team, out); break;
    case 'tower': tower(b, W, H, team, out, kit, lod); break;
    case 'wall': wall(b, team, out); break;
    case 'port': port(b, W, H, team, out); break;
    case 'airfield': airfield(b, W, H, team, out, kit, lod); break;
    case 'superweapon': superweapon(b, W, H, team, out); break;
    default: return null;
  }
  return { ...out, body: b.build() };
}
