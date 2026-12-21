// texnika3d.js — Rossiya texnikasining o'z 3D modellari (zona.unitModel3D, CONTRACTS §9.4; o'qituvchi qarori #69).
// Lokal o'qlar: +X oldinga, Y yuqoriga, Z o'ngga. 1 birlik = 1 plitka.
// three va Builder import qilinmaydi (§9 import qoidasi) — ular yadrodan `kit` bo'lib keladi.
// Haqiqiy texnika nomi, belgisi va bayrog'i yo'q (hurmat qoidasi) — shakl o'zimizniki:
//   tank — past keng korpus, burchakli (o'q uchli) minora, yon va old tomonda zirh bloklari, orqada 2 ta bochka;
//   maxsus birlik (Raketa qurilmasi) — uzun korpus, oldida kabina, orqada aylanuvchi 3×4 naychali paket.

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

/**
 * zona.unitModel3D: Rossiya tanki va maxsus birligi; boshqa turlar uchun null (umumiy model + skin ishlaydi).
 * @param {string} type — birlik turi
 * @param {{lod?:'hi'|'lo', camo?:number, team?:number}} opts
 * @param {{Builder: Function}} kit — yadro asboblari
 */
export function russianUnit(type, opts, kit) {
  if (type !== 'tank' && type !== 'special') return null;
  const lod = opts?.lod === 'lo' ? 'lo' : 'hi';
  const camo = Number.isFinite(opts?.camo) ? opts.camo : 0x6b7570;
  const team = Number.isFinite(opts?.team) ? opts.team : 0xef4444;
  const h = new kit.Builder(type === 'tank' ? 71 : 73, lod);
  const t = new kit.Builder(type === 'tank' ? 41 : 43, lod);
  return type === 'tank' ? tank(h, t, camo, team) : launcher(h, t, camo, team);
}
