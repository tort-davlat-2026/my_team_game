// texnika3d.js — Rossiya texnikasining o'z 3D modellari (zona.unitModel3D, CONTRACTS §9.4; o'qituvchi qarori #69).
// Lokal o'qlar: +X oldinga, Y yuqoriga, Z o'ngga. 1 birlik = 1 plitka.
// three va Builder import qilinmaydi (§9 import qoidasi) — ular yadrodan `kit` bo'lib keladi.
// Haqiqiy texnika nomi, belgisi va bayrog'i yo'q (hurmat qoidasi) — shakl o'zimizniki:
//   tank — past keng korpus, burchakli (o'q uchli) minora, yon va old tomonda zirh bloklari, orqada 2 ta bochka;
//   maxsus birlik (Raketa qurilmasi) — uzun korpus, oldida kabina, orqada aylanuvchi 3×4 naychali paket;
//   gaubitsa, zenit, qiruvchi, zarbdor samolyot, vertolyot (qo'sh rotor), dron, suv osti kemasi, kreyser, piyoda —
//   pastdagi funksiyalarda; quruvchi/yig'uvchi — umumiy yuk mashinasi + Rossiya detali. Faqat ko'rinish: kuch o'zgarmaydi.

const sides = [-1, 1];

/** Rossiya ranglari (kamuflyaj yadrodan keladi, bular — detal ranglari). */
export const RU_COLORS = Object.freeze({
  rubber: 0x1b1e20, // gusenitsa
  dark: 0x2a2f33, // stvol, panjara
  steel: 0x6f777c, // metall detal
  block: 0x56615e, // zirh bloklari (kamuflyajdan biroz to'q)
  glass: 0x2b4552, // ko'rish asboblari
  tube: 0x3a4238, // raketa naychasi
});

/** Tank o'lchamlari (plitka). */
const TANK = Object.freeze({ length: 1.36, width: 0.66, roof: 0.27, gun: 0.8 });
/** Raketa qurilmasi o'lchamlari. */
const LAUNCHER = Object.freeze({ length: 1.5, width: 0.66, roof: 0.3, tubeLen: 0.66, tubeR: 0.042, tilt: 0.38 });

/** Gusenitsa, g'ildiraklar va yon zirh bloklari — tank va raketa qurilmasi uchun umumiy shassi. */
function chassis(h, length, width, roof, camo) {
  const { rubber, dark, steel, block } = RU_COLORS;
  const l = length / 2;
  const w = width / 2;
  // Pastki korpus va ustki paluba (gusenitsa ustiga chiqib turadi)
  h.box(length * 0.9, roof - 0.12, width * 0.78, camo, 0, 0.08, 0);
  h.rbox(length * 0.94, 0.07, width, camo, -0.02, roof - 0.07, 0, { radius: 0.02, seg: 1 });
  // Old qiya plita (glasis)
  h.box(0.26, 0.035, width * 0.92, camo, l - 0.1, roof - 0.13, 0, { rz: -0.55 });
  for (const side of sides) {
    const z = side * (w - 0.075);
    h.rbox(length * 0.96, 0.18, 0.15, rubber, 0, 0.005, z, { radius: 0.06, seg: 1 });
    for (let i = 0; i < 6; i++) {
      const x = (i / 5 - 0.5) * length * 0.78;
      h.wheel(0.07, 0.15, x, 0.08, z);
      h.pipe([x, 0.08, z], [x, 0.08, side * (w + 0.012)], 0.03, steel);
    }
    // Yon zirh bloklari (ekran) — gusenitsa ustida bir qator
    for (let i = 0; i < 7; i++) {
      h.box(length * 0.12, 0.09, 0.03, i % 2 ? block : camo, (i - 3) * length * 0.13, roof - 0.15, side * (w + 0.01));
    }
    // Faralar
    h.box(0.04, 0.035, 0.07, steel, l - 0.03, roof - 0.06, side * w * 0.7);
  }
  // Glasisdagi zirh bloklari (2 qator)
  for (let r = 0; r < 2; r++) {
    for (let i = -2; i <= 2; i++) h.box(0.08, 0.03, 0.11, block, l - 0.17 + r * 0.09, roof - 0.1 - r * 0.05, i * 0.12);
  }
  // Orqa: dvigatel panjarasi
  for (let i = 0; i < 5; i++) h.box(0.02, 0.012, width * 0.5, dark, -l + 0.12 + i * 0.045, roof, 0);
}

/** Davlat belgisi: orqa yonlardagi ingichka chiziq (skill oyin-dizayni: rang faqat belgi). */
function teamMark(h, length, width, roof, team) {
  for (const side of sides) h.box(0.2, 0.025, 0.012, team, -length / 2 + 0.2, roof - 0.04, side * (width / 2 + 0.026));
}

/** Tank: past keng korpus + burchakli minora + uzun stvol. */
function tank(h, t, camo, team) {
  const { dark, steel, block, glass } = RU_COLORS;
  const { length, width, roof, gun } = TANK;
  chassis(h, length, width, roof, camo);
  teamMark(h, length, width, roof, team);
  // Orqadagi 2 ta yonilg'i bochkasi (ko'ndalang)
  for (const side of sides) h.pipe([-length / 2 - 0.03, roof - 0.02, side * 0.04], [-length / 2 - 0.03, roof - 0.02, side * 0.27], 0.05, dark);

  // Minora (pivot atrofida): o'rtasi past, oldi o'q uchidek burchakli
  t.box(0.42, 0.12, 0.48, camo, -0.06, 0, 0);
  for (const side of sides) {
    t.box(0.27, 0.11, 0.13, camo, 0.17, 0, side * 0.13, { ry: -side * 0.55 });
    // Oldi burchakdagi zirh bloklari
    t.box(0.12, 0.05, 0.1, block, 0.2, 0.11, side * 0.12, { ry: -side * 0.55 });
    // Tutun granata trubkalari
    if (!t.lo) for (let i = 0; i < 3; i++) t.barrel(0.014, 0.06, dark, -0.04 + i * 0.03, 0.12, side * 0.25, 6, 0.6);
  }
  t.box(0.36, 0.03, 0.42, camo, -0.07, 0.12, 0); // tom
  t.box(0.16, 0.08, 0.4, camo, -0.33, 0.02, 0); // orqa quti
  // Komandir lyuki, ko'rish asbobi, pulemyot
  t.cyl(0.07, 0.075, 0.035, camo, -0.1, 0.15, 0.1);
  t.box(0.07, 0.05, 0.08, dark, 0.05, 0.15, -0.12);
  t.box(0.012, 0.03, 0.06, glass, 0.09, 0.16, -0.12);
  t.barrel(0.008, 0.16, dark, -0.06, 0.2, 0.1, 6);
  // Stvol: ingichka uzun, o'rtasida issiqlik g'ilofi, uchida halqa
  const y = 0.065;
  t.barrel(0.024, gun, dark, 0.2, y, 0, 10);
  t.barrel(0.034, gun * 0.45, camo, 0.2, y, 0, 10);
  t.barrel(0.031, 0.05, steel, 0.2 + gun - 0.05, y, 0, 10);
  return { hull: h.build(), turret: t.build(), pivot: [-0.04, roof, 0], muzzle: [0.2 + gun, y, 0], height: roof + 0.2 };
}

/** Raketa qurilmasi: oldida kabina, orqada aylanuvchi 3×4 naychali paket (minora o'rnida). */
function launcher(h, t, camo, team) {
  const { dark, steel, glass, tube } = RU_COLORS;
  const { length, width, roof, tubeLen, tubeR, tilt } = LAUNCHER;
  const l = length / 2;
  chassis(h, length, width, roof, camo);
  teamMark(h, length, width, roof, team);
  // Kabina (old tomonda) va oynalar
  h.rbox(0.34, 0.16, width * 0.9, camo, l - 0.24, roof, 0, { radius: 0.03, seg: 1 });
  h.box(0.02, 0.05, width * 0.7, glass, l - 0.07, roof + 0.08, 0);
  // Paket ostidagi aylanma tayanch
  h.cyl(0.2, 0.22, 0.04, dark, -0.25, roof, 0, 12);

  // Paket (minora): ikki tayanch qo'l + 3 ustun × 4 qator naycha, yuqoriga qiya
  const x0 = -0.3;
  const base = 0.1;
  for (const side of sides) t.box(0.3, 0.1, 0.04, steel, -0.05, 0.02, side * 0.2);
  t.box(0.36, 0.06, 0.36, camo, -0.08, 0.04, 0);
  const step = tubeR * 2.25;
  for (let row = 0; row < 4; row++) {
    for (let col = -1; col <= 1; col++) {
      const y = base + row * step;
      t.barrel(tubeR, tubeLen, tube, x0, y, col * step, 8, tilt);
      // Naycha og'zi (qopqoq halqasi) — uzoqdan ko'rinmaydi, lo da tashlanadi
      t.barrel(tubeR * 1.1, 0.02, dark, x0 + Math.cos(tilt) * (tubeLen - 0.02), y + Math.sin(tilt) * (tubeLen - 0.02), col * step, 8, tilt);
    }
  }
  const top = base + 1.5 * step;
  return {
    hull: h.build(),
    turret: t.build(),
    pivot: [-0.25, roof + 0.04, 0],
    muzzle: [x0 + Math.cos(tilt) * tubeLen, top + Math.sin(tilt) * tubeLen, 0],
    height: roof + 0.6,
  };
}


// ---------------------------------------------------------------------------
// Hamma davlat quradigan boshqa birliklar — Rossiyaning o'z shakli (faqat ko'rinish; kuch config.js / constants.js dan).
// ---------------------------------------------------------------------------

let T3 = null; // kit.THREE — har chaqiruvda yadrodan keladi (import qilinmaydi)

/** Rangni qoraytirish/ochish (k < 1 — to'qroq). */
function tone(color, k) {
  const ch = (shift) => Math.min(255, Math.round(((color >> shift) & 255) * k));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** Yassi plastina (qanot, stabilizator): pts — [x, z] nuqtalar, y — pastki tomoni. */
function plate(b, pts, y, color, thick = 0.03) {
  const shape = new T3.Shape(pts.map(([x, z]) => new T3.Vector2(x, -z)));
  const geo = new T3.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  b.add(geo, color, { y });
}

/** Simmetrik plastina: o'ng yarmi [x, z] (z ≥ 0) beriladi, chap yarmi oynadek qo'shiladi. */
function mirrored(b, half, y, color, thick) {
  const left = half.slice().reverse().map(([x, z]) => [x, -z]);
  plate(b, [...half, ...left], y, color, thick);
}

/** +X bo'ylab yotgan silindr/konus: x — markaz, rFront — oldi radiusi, rBack — orqasi. */
function spindle(b, len, rFront, rBack, color, x, y, z = 0, seg = 12) {
  b.add(new T3.CylinderGeometry(rFront, rBack, len, b.segs(seg)), color, { x, y, z, rz: -Math.PI / 2 });
}

/** Ellipsoid (kabina oynasi, burun, bomba). */
function ovoid(b, x, y, z, sx, sy, sz, color) {
  b.add(new T3.SphereGeometry(1, b.lo ? 7 : 12, b.lo ? 5 : 8), color, { x, y, z, sx, sy, sz });
}

const AIR = Object.freeze({ glass: 0x3c5a6b, missile: 0xc9ced2, nozzle: 0x26292c });

/** Qiruvchi: keng "yassi" korpus, bir-biridan uzoq ikki dvigatel, tashqariga qiya ikki dum, qanot ostida raketalar. */
function fighter(h, camo, team) {
  const { dark, steel } = RU_COLORS;
  const coat = tone(camo, 1.18);
  const splinter = tone(coat, 0.74); // ikki tonli "parcha" bo'yoq
  const y = 0.15;
  // Burun, fyuzelyaj, kabina
  spindle(h, 0.8, 0.075, 0.07, coat, 0.05, y + 0.04);
  spindle(h, 0.42, 0.004, 0.075, coat, 0.66, y + 0.04);
  h.barrel(0.006, 0.12, steel, 0.86, y + 0.04, 0, 5);
  ovoid(h, 0.42, y + 0.1, 0, 0.17, 0.06, 0.055, AIR.glass);
  // Dvigatellar orasidagi yassi korpus va old "tilcha" (LERX)
  mirrored(h, [[0.56, 0], [0.26, 0.13], [-0.04, 0.25], [-0.6, 0.25], [-0.68, 0]], y - 0.02, coat, 0.06);
  for (const s of sides) {
    // Dvigatel: korpus, pastki havo olgich, soplo
    spindle(h, 0.78, 0.06, 0.065, coat, -0.33, y - 0.01, s * 0.15);
    h.box(0.18, 0.08, 0.1, dark, 0.12, y - 0.08, s * 0.15);
    h.barrel(0.06, 0.1, AIR.nozzle, -0.82, y - 0.01, s * 0.15, 12);
    h.barrel(0.04, 0.02, steel, -0.83, y - 0.01, s * 0.15, 10);
    // Katta trapetsiya qanot, uchida raketa relsi
    plate(h, [[0.06, s * 0.25], [-0.48, s * 0.8], [-0.62, s * 0.8], [-0.6, s * 0.25]], y, coat, 0.025);
    if (!h.lo) plate(h, [[-0.12, s * 0.36], [-0.38, s * 0.64], [-0.5, s * 0.62], [-0.34, s * 0.36]], y + 0.026, splinter, 0.004);
    h.barrel(0.014, 0.34, AIR.missile, -0.6, y + 0.01, s * 0.82, 6);
    // Qanot ostidagi ikki raketa
    for (const z of [0.42, 0.6]) h.barrel(0.018, 0.36, AIR.missile, -0.36, y - 0.03, s * z, 6);
    // Gorizontal stabilizator
    plate(h, [[-0.6, s * 0.24], [-0.84, s * 0.5], [-0.93, s * 0.48], [-0.88, s * 0.22]], y, coat, 0.02);
    // Tashqariga qiya dum va uning uchidagi ingichka davlat chizig'i
    h.box(0.3, 0.3, 0.022, coat, -0.62, y + 0.02, s * 0.2, { rx: s * 0.28, rz: 0.5 });
    h.box(0.12, 0.03, 0.026, team, -0.73, y + 0.27, s * 0.27, { rx: s * 0.28, rz: 0.5 });
  }
  // Ustki tizma chizig'i
  h.box(0.34, 0.01, 0.02, team, -0.22, y + 0.11, 0);
  return { hull: h.build(), turret: null, pivot: [0, 0, 0], muzzle: [0.86, y + 0.04, 0], height: 0.55 };
}

/** Zarbdor samolyot: zirhli kabina, baland o'rnatilgan uzun qanot, qanot ostida ko'p osma (raketa bloki va bomba). */
function attackJet(h, camo, team) {
  const { dark, steel, block } = RU_COLORS;
  const coat = tone(camo, 1.08);
  const y = 0.2;
  spindle(h, 1.1, 0.085, 0.07, coat, -0.05, y);
  spindle(h, 0.26, 0.01, 0.085, coat, 0.63, y);
  // Zirhli kabina "vannasi" va oyna
  h.rbox(0.26, 0.1, 0.18, block, 0.4, y - 0.02, 0, { radius: 0.03, seg: 1 });
  ovoid(h, 0.4, y + 0.09, 0, 0.13, 0.06, 0.07, AIR.glass);
  h.barrel(0.014, 0.24, dark, 0.52, y - 0.07, 0.05, 6); // burun ostidagi zambarak
  for (const s of sides) {
    // Korpus yonidagi dvigatel gondolasi
    spindle(h, 0.56, 0.065, 0.06, coat, -0.08, y - 0.05, s * 0.16);
    h.barrel(0.068, 0.025, dark, 0.2, y - 0.05, s * 0.16, 12);
    h.barrel(0.055, 0.08, AIR.nozzle, -0.44, y - 0.05, s * 0.16, 12);
    // Uzun, biroz orqaga qiya qanot va uchidagi tormoz qutisi
    plate(h, [[0.16, s * 0.08], [-0.12, s * 0.98], [-0.3, s * 0.98], [-0.2, s * 0.08]], y + 0.04, coat, 0.03);
    h.rbox(0.26, 0.04, 0.05, dark, -0.18, y + 0.035, s * 0.98, { radius: 0.015, seg: 1 });
    h.box(0.12, 0.008, 0.035, team, -0.19, y + 0.072, s * 0.86);
    // Osmalar: raketa bloki (silindr) va bomba (ellipsoid) navbatma-navbat
    for (const [i, z] of [0.32, 0.48, 0.64, 0.8].entries()) {
      const px = -0.05 - z * 0.27;
      h.box(0.1, 0.05, 0.015, dark, px, y - 0.01, s * z);
      if (i % 2 === 0) {
        spindle(h, 0.26, 0.036, 0.036, coat, px, y - 0.05, s * z, 10);
        h.barrel(0.03, 0.01, dark, px + 0.13, y - 0.05, s * z, 10);
      } else ovoid(h, px, y - 0.05, s * z, 0.14, 0.035, 0.035, steel);
    }
    plate(h, [[-0.62, s * 0.04], [-0.76, s * 0.34], [-0.86, s * 0.34], [-0.84, s * 0.04]], y + 0.05, coat, 0.025);
  }
  // Baland yagona dum va davlat chizig'i
  h.box(0.32, 0.32, 0.03, coat, -0.68, y + 0.03, 0, { rz: 0.5 });
  h.box(0.12, 0.03, 0.034, team, -0.8, y + 0.28, 0, { rz: 0.5 });
  return { hull: h.build(), turret: null, pivot: [0, 0, 0], muzzle: [0.76, y - 0.07, 0.05], height: 0.58 };
}

/** Vertolyot: soqov o'qli ikki qavat rotor (dum vinti yo'q), qisqa qanotlarda raketa bloklari, yonda zambarak. */
function helicopter(h, t, camo, team) {
  const { dark, steel, block } = RU_COLORS;
  const y = 0.16;
  // Korpus, burun, kabina
  h.rbox(0.82, 0.3, 0.26, camo, 0.02, y, 0, { radius: 0.1, seg: 1 });
  h.rbox(0.26, 0.2, 0.22, camo, 0.5, y + 0.03, 0, { radius: 0.08, seg: 1 });
  ovoid(h, 0.42, y + 0.25, 0, 0.17, 0.09, 0.11, AIR.glass);
  h.box(0.12, 0.08, 0.2, block, 0.6, y + 0.02, 0); // burundagi zirh
  ovoid(h, 0.66, y + 0.02, 0, 0.04, 0.04, 0.04, AIR.glass); // nishon olish sferasi
  // Dvigatel o'rkachi, chiqarish quvurlari, ustun
  h.rbox(0.48, 0.14, 0.24, tone(camo, 0.85), -0.06, y + 0.29, 0, { radius: 0.05, seg: 1 });
  h.cyl(0.035, 0.05, 0.2, dark, 0, y + 0.42, 0, 8);
  // Dum to'sini (torayib boradi), stabilizator va ikki chetki kil
  spindle(h, 0.82, 0.075, 0.04, camo, -0.78, y + 0.2);
  plate(h, [[-1.0, 0], [-1.02, 0.24], [-1.14, 0.24], [-1.16, 0]], y + 0.18, camo, 0.025);
  plate(h, [[-1.0, 0], [-1.16, 0], [-1.14, -0.24], [-1.02, -0.24]], y + 0.18, camo, 0.025);
  for (const s of sides) {
    h.barrel(0.035, 0.18, dark, -0.4, y + 0.36, s * 0.1, 8);
    h.box(0.2, 0.2, 0.02, camo, -1.1, y + 0.1, s * 0.24, { rz: 0.3 });
    h.box(0.18, 0.016, 0.006, team, -0.6, y + 0.22, s * 0.065); // dum to'sinidagi ingichka chiziq
    // Qisqa qanot: ichki — raketa bloki, tashqi — 4 naychali raketa qatori
    plate(h, [[0.12, s * 0.12], [0.02, s * 0.5], [-0.18, s * 0.5], [-0.2, s * 0.12]], y + 0.16, camo, 0.03);
    spindle(h, 0.3, 0.045, 0.045, tone(camo, 0.8), -0.04, y + 0.09, s * 0.3, 10);
    h.barrel(0.038, 0.01, dark, 0.11, y + 0.09, s * 0.3, 10);
    for (const dz of [-0.025, 0.025]) for (const dy of [0, 0.05]) h.barrel(0.016, 0.3, RU_COLORS.tube, -0.2, y + 0.07 + dy, s * (0.46 + dz), 6);
    // G'ildirakli shassi
    h.pipe([0.3, y + 0.02, s * 0.08], [0.3, 0.05, s * 0.16], 0.012, steel);
    h.wheel(0.05, 0.04, 0.3, 0.05, s * 0.16);
  }
  h.wheel(0.04, 0.03, -0.85, 0.06, 0);
  // Yon zambarak (o'ng tomonda)
  h.box(0.2, 0.07, 0.06, dark, 0.12, y + 0.02, 0.16);
  h.barrel(0.015, 0.4, dark, 0.2, y + 0.06, 0.16, 6);

  // Rotor (minora o'rnida): pastki va ustki uch parrakli disk, oralig'ida ustun
  for (const [k, ry] of [[0, 0], [0.14, Math.PI / 3]]) {
    t.cyl(0.07, 0.07, 0.035, steel, 0, k, 0, 10);
    for (let i = 0; i < 3; i++) {
      const a = ry + (i * Math.PI * 2) / 3;
      t.box(1.1, 0.016, 0.07, dark, 0.58 * Math.cos(a), k + 0.01, -0.58 * Math.sin(a), { ry: a });
      t.box(0.08, 0.018, 0.072, team, 1.08 * Math.cos(a), k + 0.01, -1.08 * Math.sin(a), { ry: a });
    }
  }
  t.cyl(0.03, 0.03, 0.12, dark, 0, 0.03, 0, 8);
  t.cyl(0.02, 0.06, 0.06, steel, 0, 0.175, 0, 8);
  return { hull: h.build(), turret: t.build(), pivot: [0, y + 0.62, 0], muzzle: [0.6, -0.56, 0.16], height: 0.95 };
}

/** Zarbdor dron: "uchuvchi qanot" (dumsiz), ustida havo olgich, ostida ikki kichik bomba va kamera sferasi. */
function drone(h, camo, team) {
  const { dark } = RU_COLORS;
  const coat = tone(camo, 0.72);
  const y = 0.12;
  mirrored(h, [[0.44, 0], [0.12, 0.3], [-0.04, 0.64], [-0.16, 0.62], [-0.12, 0.36], [-0.3, 0.2], [-0.22, 0.08], [-0.34, 0]], y, coat, 0.04);
  ovoid(h, 0.06, y + 0.03, 0, 0.34, 0.06, 0.12, coat);
  h.box(0.12, 0.04, 0.1, dark, 0.2, y + 0.06, 0); // havo olgich
  h.box(0.08, 0.025, 0.14, AIR.nozzle, -0.27, y + 0.03, 0); // yassi soplo
  ovoid(h, 0.3, y - 0.02, 0, 0.035, 0.035, 0.035, AIR.glass);
  for (const s of sides) {
    ovoid(h, 0.02, y - 0.02, s * 0.2, 0.11, 0.025, 0.025, AIR.missile);
    h.box(0.1, 0.008, 0.03, team, -0.08, y + 0.041, s * 0.56);
    if (!h.lo) plate(h, [[0.1, s * 0.16], [-0.02, s * 0.42], [-0.08, s * 0.4], [0.02, s * 0.16]], y + 0.041, tone(coat, 0.8), 0.003);
  }
  return { hull: h.build(), turret: null, pivot: [0, 0, 0], muzzle: [0.3, y - 0.02, 0], height: 0.32 };
}

/** Suv osti kemasi: katta uzun korpus, uzun minora (rubka), orqasida raketa "o'rkachi", xochsimon dum va reaktiv halqa. */
function submarine(h, camo, team) {
  const { steel } = RU_COLORS;
  const coat = tone(camo, 0.46);
  const dark = tone(coat, 0.8);
  const y = 0.08;
  spindle(h, 1.4, 0.15, 0.15, coat, 0, y, 0, 16);
  ovoid(h, 0.7, y, 0, 0.3, 0.15, 0.15, coat);
  spindle(h, 0.44, 0.15, 0.05, coat, -0.92, y, 0, 16);
  // Raketa o'rkachi va lyuklari (2 qator)
  h.rbox(0.6, 0.06, 0.2, coat, -0.3, y + 0.12, 0, { radius: 0.03, seg: 1 });
  for (let i = 0; i < 6; i++) for (const s of sides) h.box(0.06, 0.008, 0.06, dark, -0.54 + i * 0.095, y + 0.18, s * 0.05);
  // Uzun rubka, uning ustidagi machtalar, burun gorizontal rullari
  h.rbox(0.44, 0.2, 0.09, coat, 0.34, y + 0.12, 0, { radius: 0.04, seg: 1 });
  h.box(0.2, 0.012, 0.094, team, 0.3, y + 0.25, 0); // rubka yonidagi ingichka chiziq
  for (const [dx, hh] of [[0.24, 0.12], [0.32, 0.09], [0.4, 0.07]]) h.cyl(0.008, 0.01, hh, steel, dx, y + 0.32, 0, 6);
  mirrored(h, [[0.66, 0.1], [0.62, 0.26], [0.54, 0.26], [0.54, 0.1]], y + 0.02, dark, 0.02);
  // Xochsimon dum va reaktiv halqa
  mirrored(h, [[-0.94, 0], [-0.98, 0.3], [-1.08, 0.3], [-1.1, 0]], y - 0.01, dark, 0.02);
  h.box(0.16, 0.2, 0.02, dark, -1.02, y + 0.04, 0, { rz: 0.35 });
  h.add(new T3.CylinderGeometry(0.075, 0.075, 0.08, h.segs(14), 1, true), dark, { x: -1.16, y, rz: -Math.PI / 2 });
  return { hull: h.build(), turret: null, pivot: [0, 0, 0], muzzle: [1.0, y, 0], height: 0.5 };
}

/** Kreyser: uzun uchli korpus, zinapoyasimon ustqurma, piramida machta, yonlarda qiya katta raketa konteynerlari. */
function ship(h, t, camo, team) {
  const { dark, steel } = RU_COLORS;
  const L = 1.8;
  const B = 0.42;
  const grey = tone(camo, 1.12);
  const deck = tone(camo, 0.62);
  const shape = new T3.Shape();
  shape.moveTo(-L / 2, -B / 2);
  shape.lineTo(L * 0.18, -B / 2);
  shape.quadraticCurveTo(L * 0.42, -B * 0.4, L / 2, 0);
  shape.quadraticCurveTo(L * 0.42, B * 0.4, L * 0.18, B / 2);
  shape.lineTo(-L / 2, B / 2);
  shape.closePath();
  const layer = (hh, k, color, y) => {
    const g = new T3.ExtrudeGeometry(shape, { depth: hh, bevelEnabled: false, curveSegments: h.lo ? 3 : 6 });
    g.rotateX(-Math.PI / 2);
    g.scale(k, 1, k);
    h.add(g, color, { y, shade: 0.03 });
  };
  layer(0.08, 0.94, 0x7a2f2a, -0.08); // suv osti (to'q qizil)
  layer(0.02, 0.97, 0x1d2124, 0); // suv chizig'i
  layer(0.15, 1, grey, 0.02);
  layer(0.012, 0.97, deck, 0.17);
  for (const s of sides) h.box(L * 0.4, 0.016, 0.006, team, -L * 0.18, 0.12, s * (B / 2 + 0.003));
  // Zinapoyasimon ustqurma, ko'prik oynasi, piramida machta va radarlar
  h.rbox(0.56, 0.14, 0.3, grey, -0.08, 0.18, 0, { radius: 0.02, seg: 1 });
  h.rbox(0.32, 0.12, 0.24, grey, 0.0, 0.32, 0, { radius: 0.02, seg: 1 });
  h.box(0.012, 0.04, 0.2, AIR.glass, 0.161, 0.38, 0);
  h.cyl(0.02, 0.12, 0.4, grey, -0.04, 0.44, 0, 4, { ry: Math.PI / 4 });
  h.box(0.05, 0.05, 0.26, dark, -0.04, 0.8, 0);
  h.box(0.12, 0.07, 0.07, 0xd9dde0, -0.04, 0.86, 0);
  h.box(0.04, 0.18, 0.2, dark, -0.3, 0.36, 0, { rz: 0.35 }); // katta tekis radar
  h.rbox(0.14, 0.18, 0.16, grey, -0.42, 0.18, 0, { radius: 0.03, seg: 1, rz: 0.1 }); // mo'ri
  h.box(0.14, 0.03, 0.165, dark, -0.43, 0.35, 0, { rz: 0.1 });
  // Yonlarda qiya raketa konteynerlari (har tomonda 4 ta)
  for (const s of sides) {
    for (let i = 0; i < 4; i++) h.barrel(0.035, 0.3, steel, 0.06 + i * 0.012, 0.2 + i * 0.012, s * (0.13 + (i % 2) * 0.035), 10, 0.22);
    h.box(0.26, 0.04, 0.09, dark, 0.15, 0.18, s * 0.14);
    h.cyl(0.03, 0.035, 0.07, 0xd9dde0, -0.6, 0.18, s * 0.12, 8); // yaqin himoya qurilmasi
  }
  // Burundagi vertikal start lyuklari, orqadagi vertolyot maydonchasi
  if (!h.lo) for (let i = 0; i < 4; i++) for (let j = -1; j <= 1; j++) h.box(0.05, 0.006, 0.05, dark, 0.3 + i * 0.06, 0.182, j * 0.06);
  h.box(0.28, 0.008, 0.3, dark, -0.74, 0.182, 0);
  h.box(0.2, 0.004, 0.012, 0xd9dde0, -0.74, 0.19, 0);

  // Burundagi qo'sh stvolli to'p minorasi
  t.cyl(0.1, 0.11, 0.035, dark, 0, 0, 0, 12);
  t.rbox(0.2, 0.09, 0.17, grey, -0.01, 0.03, 0, { radius: 0.03, seg: 1 });
  for (const z of [-0.035, 0.035]) t.barrel(0.014, 0.32, dark, 0.08, 0.07, z, 8);
  return { hull: h.build(), turret: t.build(), pivot: [0.5, 0.182, 0], muzzle: [0.4, 0.07, 0], height: 0.8 };
}

/** O'ziyurar gaubitsa: Rossiya shassisi, orqaga surilgan katta qutisimon minora, juda uzun stvol, dulo tormozi. */
function artillery(h, t, camo, team) {
  const { dark, steel, block, glass } = RU_COLORS;
  const length = 1.42;
  const width = 0.68;
  const roof = 0.27;
  chassis(h, length, width, roof, camo);
  teamMark(h, length, width, roof, team);
  h.box(0.06, 0.12, 0.44, dark, -length / 2 - 0.02, 0.04, 0, { rz: 0.4 }); // orqa tayanch (soshnik)
  // Minora: baland quti, oldi qiya, yonlarda zirh bloklari, tomda lyuk va pulemyot
  t.box(0.62, 0.24, 0.56, camo, -0.06, 0, 0);
  t.box(0.2, 0.18, 0.52, camo, 0.28, 0, 0, { rz: 0.35 });
  t.box(0.56, 0.03, 0.5, tone(camo, 0.9), -0.08, 0.24, 0);
  for (const side of sides) {
    for (let i = 0; i < 3; i++) t.box(0.15, 0.1, 0.03, block, -0.25 + i * 0.17, 0.08, side * 0.29);
    t.box(0.08, 0.06, 0.06, dark, -0.34, 0.27, side * 0.16);
  }
  t.cyl(0.06, 0.065, 0.04, camo, -0.16, 0.27, 0.12);
  t.barrel(0.008, 0.16, dark, -0.12, 0.33, 0.12, 6);
  t.box(0.06, 0.05, 0.07, dark, 0.05, 0.27, -0.14);
  t.box(0.01, 0.03, 0.05, glass, 0.08, 0.28, -0.14);
  // Stvol: mantelet, uzun stvol, o'rtada tutun so'rgich, uchida dulo tormozi
  const tilt = 0.14;
  const gx = 0.32;
  const gy = 0.12;
  const len = 1.0;
  t.box(0.1, 0.14, 0.18, dark, gx - 0.02, gy - 0.07, 0);
  t.barrel(0.03, len, dark, gx, gy, 0, 10, tilt);
  t.barrel(0.043, 0.12, camo, gx + Math.cos(tilt) * 0.4, gy + Math.sin(tilt) * 0.4, 0, 10, tilt);
  t.barrel(0.048, 0.08, steel, gx + Math.cos(tilt) * (len - 0.08), gy + Math.sin(tilt) * (len - 0.08), 0, 8, tilt);
  return {
    hull: h.build(),
    turret: t.build(),
    pivot: [-0.2, roof, 0],
    muzzle: [gx + Math.cos(tilt) * len, gy + Math.sin(tilt) * len, 0],
    height: roof + 0.36,
  };
}

/** Zenit: Rossiya shassisi, minora yonlarida qo'sh avtozambarak va 2×2 raketa naychasi, orqada radar plitasi. */
function zenit(h, t, camo, team) {
  const { dark, steel, tube } = RU_COLORS;
  const length = 1.3;
  const width = 0.66;
  const roof = 0.27;
  chassis(h, length, width, roof, camo);
  teamMark(h, length, width, roof, team);
  t.box(0.5, 0.2, 0.44, camo, -0.04, 0, 0);
  t.box(0.16, 0.14, 0.4, camo, 0.24, 0, 0, { rz: 0.4 });
  // Orqada aylanuvchi qidiruv radari (qiya plita), oldida kuzatuv radari
  t.pipe([-0.2, 0.2, 0], [-0.2, 0.3, 0], 0.02, dark, 6);
  t.box(0.04, 0.16, 0.34, dark, -0.22, 0.28, 0, { rz: 0.35 });
  t.cyl(0.06, 0.07, 0.04, steel, 0.12, 0.2, 0, 10);
  t.box(0.03, 0.1, 0.12, dark, 0.15, 0.24, 0);
  const tilt = 0.32;
  for (const side of sides) {
    t.box(0.3, 0.14, 0.08, tone(camo, 0.86), 0.04, 0.05, side * 0.27);
    for (const dz of [-0.025, 0.025]) t.barrel(0.014, 0.52, dark, 0.12, 0.12, side * 0.27 + dz, 6, tilt);
    for (const dz of [-0.03, 0.03]) for (const dy of [0, 0.06]) t.barrel(0.028, 0.34, tube, -0.12, 0.22 + dy, side * (0.27 + dz), 8, tilt);
  }
  return {
    hull: h.build(),
    turret: t.build(),
    pivot: [-0.04, roof, 0],
    muzzle: [0.12 + Math.cos(tilt) * 0.52, 0.12 + Math.sin(tilt) * 0.52, 0],
    height: roof + 0.5,
  };
}

/** Quruvchi va yig'uvchi: umumiy yuk mashinasi (skin ko'rinishi, yuk holati) + Rossiya detali — kabina panjarasi, zirh. */
function truckDetail(type, b) {
  const { dark, steel, block } = RU_COLORS;
  const s = 0.95; // umumiy yuk mashinasi o'lchami (models.js truckChassis)
  for (let i = -3; i <= 3; i++) b.box(0.01, 0.1 * s, 0.012, dark, 0.462 * s, 0.24 * s, i * 0.055 * s, { rz: 0.25 }); // oyna panjarasi
  b.box(0.06 * s, 0.015 * s, 0.46 * s, dark, 0.47 * s, 0.33 * s, 0); // panjara ramkasi
  b.box(0.2 * s, 0.025 * s, 0.4 * s, steel, 0.31 * s, 0.39 * s, 0); // tomdagi yuk tokchasi
  for (const side of sides) {
    b.box(0.14 * s, 0.1 * s, 0.015 * s, block, 0.33 * s, 0.16 * s, side * 0.238 * s); // eshik zirhi
    b.box(0.05 * s, 0.07 * s, 0.03 * s, tone(block, 0.85), 0.42 * s, 0.13 * s, side * 0.2 * s); // kanistr
  }
  if (type === 'builder') b.box(0.18 * s, 0.012 * s, 0.4 * s, dark, 0.16 * s, 0.4 * s, 0);
}

function truck(type, opts, kit, camo, team) {
  return kit.unitModel(type, opts?.look ?? 'standart', { camo, team, detail: truckDetail }, Boolean(opts?.loaded), opts?.lod === 'lo' ? 'lo' : 'hi');
}

/** Piyoda: qishki kamuflyajli kombinezon, oq-kulrang qoplamali kaska, bronejilet, ikki yuradigan oyoq. */
function soldier(type, h, lod, camo, team, Builder) {
  const { dark, tube } = RU_COLORS;
  const hip = 0.2;
  const armor = tone(camo, 0.72);
  const helmet = tone(camo, 1.35);
  const legs = [];
  for (const side of sides) {
    const leg = new Builder(side > 0 ? 23 : 24, lod);
    leg.pipe([0, 0, 0], [0.015, -0.1, 0], 0.03, camo, 6);
    leg.pipe([0.015, -0.095, 0], [-0.01, -0.18, 0], 0.025, tone(camo, 0.88), 6);
    leg.rbox(0.08, 0.04, 0.05, 0x1b1e20, 0.012, -0.21, 0, { seg: 1, radius: 0.012 });
    legs.push({ geo: leg.build(), pivot: [0, hip, side * 0.036] });
  }
  h.cyl(0.075, 0.06, 0.18, camo, 0, hip - 0.01, 0, 9, { sx: 0.85 });
  h.rbox(0.11, 0.12, 0.15, armor, 0.005, hip + 0.04, 0, { seg: 1, radius: 0.015 });
  for (const z of [-0.04, 0.04]) h.box(0.02, 0.035, 0.03, dark, 0.06, hip + 0.06, z);
  h.rbox(0.07, 0.12, 0.12, armor, -0.08, hip + 0.03, 0, { seg: 1, radius: 0.014 }); // ryukzak
  for (const side of sides) {
    h.pipe([-0.005, hip + 0.15, side * 0.08], [0.03, hip + 0.07, side * 0.09], 0.024, camo, 6);
    h.pipe([0.03, hip + 0.07, side * 0.09], [0.12, hip + 0.1, side * 0.04], 0.02, camo, 6);
    h.box(0.03, 0.012, 0.03, team, -0.005, hip + 0.13, side * 0.085); // yengdagi ingichka belgi
  }
  // Bosh: balaklava, kaska (qishki qoplama), ko'zoynak
  ovoid(h, 0.006, hip + 0.22, 0, 0.042, 0.048, 0.04, 0x2c3034);
  h.add(new T3.SphereGeometry(0.056, h.lo ? 7 : 12, h.lo ? 4 : 6, 0, Math.PI * 2, 0, Math.PI / 2), helmet, { y: hip + 0.235 });
  h.box(0.02, 0.018, 0.06, AIR.glass, 0.043, hip + 0.22, 0);
  if (type === 'rocket') {
    // Yelkadagi raketa trubkasi
    h.barrel(0.034, 0.44, tube, -0.2, hip + 0.18, 0.07, 8);
    h.box(0.06, 0.05, 0.03, dark, 0.06, hip + 0.12, 0.07);
    return { hull: h.build(), turret: null, pivot: [0, 0, 0], muzzle: [0.24, hip + 0.18, 0.07], height: 0.5, legs };
  }
  // Avtomat: qo'ndoq, tana, egri magazin, stvol
  h.box(0.06, 0.03, 0.02, dark, 0.03, hip + 0.09, 0.05);
  h.box(0.15, 0.03, 0.02, dark, 0.12, hip + 0.095, 0.05);
  h.box(0.02, 0.05, 0.016, dark, 0.14, hip + 0.055, 0.05, { rz: 0.3 });
  h.barrel(0.006, 0.09, dark, 0.19, hip + 0.11, 0.05, 5);
  return { hull: h.build(), turret: null, pivot: [0, 0, 0], muzzle: [0.28, hip + 0.11, 0.05], height: 0.48, legs };
}

/** Rossiya o'z modelini beradigan turlar. ARSENAL / boshqa davlatning maxsus turlari — null (umumiy model). */
export const RU_UNIT_TYPES = Object.freeze([
  'tank', 'special', 'artillery', 'zenit', 'fighter', 'attackJet', 'helicopter', 'drone', 'submarine', 'ship',
  'builder', 'collector', 'infantry', 'rocket',
]);
const SEEDS = Object.freeze({
  tank: [71, 41], special: [73, 43], artillery: [75, 45], zenit: [77, 47], fighter: [79, 49], attackJet: [81, 51],
  helicopter: [83, 53], drone: [85, 55], submarine: [87, 57], ship: [89, 59], infantry: [91, 61], rocket: [93, 63],
});

/**
 * zona.unitModel3D: Rossiya texnikasi, havo kuchlari, flot va piyodasining o'z shakli; boshqa turlar uchun null.
 * @param {string} type — birlik turi
 * @param {{lod?:'hi'|'lo', loaded?:boolean, look?:string, camo?:number, team?:number}} opts
 * @param {{THREE: object, Builder: Function, unitModel: Function}} kit — yadro asboblari
 */
export function russianUnit(type, opts, kit) {
  if (!RU_UNIT_TYPES.includes(type)) return null;
  T3 = kit.THREE;
  const lod = opts?.lod === 'lo' ? 'lo' : 'hi';
  const camo = Number.isFinite(opts?.camo) ? opts.camo : 0x6b7570;
  const team = Number.isFinite(opts?.team) ? opts.team : 0xef4444;
  if (type === 'builder' || type === 'collector') return truck(type, opts, kit, camo, team);
  const [hs, ts] = SEEDS[type];
  const h = new kit.Builder(hs, lod);
  const t = new kit.Builder(ts, lod);
  switch (type) {
    case 'tank': return tank(h, t, camo, team);
    case 'special': return launcher(h, t, camo, team);
    case 'artillery': return artillery(h, t, camo, team);
    case 'zenit': return zenit(h, t, camo, team);
    case 'fighter': return fighter(h, camo, team);
    case 'attackJet': return attackJet(h, camo, team);
    case 'helicopter': return helicopter(h, t, camo, team);
    case 'drone': return drone(h, camo, team);
    case 'submarine': return submarine(h, camo, team);
    case 'ship': return ship(h, t, camo, team);
    default: return soldier(type, h, lod, camo, team, kit.Builder);
  }
}
