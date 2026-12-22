// rasm3d.js — Britaniya texnikasi va binolarining o'ziga xos 3D shakli (egasi: Salohiddin).
// Qoida (CLAUDE.md, skill oyin-dizayni 8-bo'lim): har davlatning binolari va texnikasi SHAKLI bilan boshqalardan
// farq qilsin. G'oya — Salohiddin chizdirgan panel rasmi (zamonaviy tank, sovutish minorali stansiya, mo'rili zavod,
// sun'iy yo'ldosh antennali shtab, kuzatuv minorasi). Rasmning o'zi ishlatilmaydi: shakllar shu yerda oddiy
// qutilar va silindrlardan quriladi (Builder: box, rbox, cyl). Hech narsa import qilinmaydi.
//
// Koordinatalar (view/three/models.js): +x — oldinga (stvol tomoni), y — yuqoriga, z — yon; birlik — plitka.
// vehicleDetail3D: korpus (hull) va minora (turret, markazi pivot) ga qo'shiladi.
// detail3D[bino]: (b, {W, H, G, team, out}) — W×H bino maydoni (markaz 0,0), G — poydevor balandligi.

const CAMO = 0x5f4a33; // jigarrang kamuflyaj (skin.camo 'd' bilan bir ohang)
const CAMO_DARK = 0x3f3224;
const FRAME = 0x2b2a27; // qora metall (savat, antenna)
const LIGHT_METAL = 0x9aa3a8;
const CONCRETE = 0xb9b4a6;
const CONCRETE_DARK = 0x8d887c;
const WHITE = 0xe9e6dc;
const AMBER = 0xffa21a; // ogohlantirish chirog'i
const GLASS = 0x88b9c9;

/** Tank minorasi: ponasimon (o'qsimon) old zirh, orqa savat, ikki antenna. s — o'lcham, tw/td — minora o'lchami. */
function wedgeTurret(turret, s, tw, td) {
  for (const side of [-1, 1]) {
    // Ponasimon zirh: oldinga qarab torayadigan ikki qiya plita
    turret.box(0.2 * s, 0.1 * s, 0.15 * s, CAMO, tw * 0.55, 0.005 * s, side * td * 0.3, { ry: side * 0.55 });
    turret.box(0.18 * s, 0.012 * s, 0.13 * s, CAMO_DARK, tw * 0.55, 0.105 * s, side * td * 0.3, { ry: side * 0.55, shade: 0 });
    // Antenna (orqa burchakda)
    turret.cyl(0.004, 0.007, 0.34 * s, FRAME, -tw * 0.42, 0.1 * s, side * td * 0.38, 5);
  }
  // Orqa savat (yuk to'ri): pol, ikki yon panjara, orqa panjara
  turret.box(0.13 * s, 0.012 * s, td * 1.05, FRAME, -tw * 0.62, 0.02 * s, 0, { shade: 0 });
  for (const side of [-1, 1]) turret.box(0.13 * s, 0.05 * s, 0.008, FRAME, -tw * 0.62, 0.03 * s, side * td * 0.52, { shade: 0 });
  turret.box(0.008, 0.05 * s, td * 1.05, FRAME, -tw * 0.68 - 0.06 * s, 0.03 * s, 0, { shade: 0 });
  turret.box(0.1 * s, 0.04 * s, td * 0.7, CAMO_DARK, -tw * 0.6, 0.032 * s, 0); // savatdagi yuk
}

/** Korpusning orqa yuk qutilari va yon "panjarali" zirh (reyd tanki — tez, lekin himoyali). */
function hullKit(hull, s, top, team) {
  for (const side of [-1, 1]) {
    hull.box(0.14 * s, 0.07 * s, 0.12 * s, CAMO_DARK, -0.36 * s, top - 0.02, side * 0.17 * s);
    // Yon panjarali zirh: ingichka vertikal tayoqlar (orqa qismda)
    for (let i = 0; i < 5; i++) hull.box(0.012, 0.11 * s, 0.012, FRAME, (-0.4 + i * 0.05) * s, top - 0.12 * s, side * 0.31 * s, { shade: 0 });
    hull.box(0.22 * s, 0.012, 0.014, FRAME, -0.3 * s, top - 0.015, side * 0.31 * s, { shade: 0 });
  }
  hull.box(0.3 * s, 0.012, 0.03 * s, team, -0.25 * s, top + 0.001, 0, { shade: 0 }); // davlat rangi — korpus ustida chiziq
}

/** Ishchi mashinalar: tomida ikki ogohlantirish chirog'i va oldida himoya ramkasi. */
function workerKit(hull) {
  for (const side of [-1, 1]) hull.box(0.05, 0.04, 0.05, AMBER, 0.3, 0.44, side * 0.1, { shade: 0 });
  hull.box(0.03, 0.12, 0.4, FRAME, 0.47, 0.08, 0, { shade: 0 });
}

/**
 * Texnika detali (Units3D chaqiradi: zona.vehicleDetail3D(type, hull, turret, {team, pivot})).
 * @param {string} type
 */
export function vehicleDetail3D(type, hull, turret, { team, pivot }) {
  const top = pivot?.[1] ?? 0.25;
  switch (type) {
    case 'tank': // skin "orta": s = 1, minora 0.4 × 0.34
      if (turret) wedgeTurret(turret, 1, 0.4, 0.34);
      hullKit(hull, 1, top, team);
      break;
    case 'special': // "Chaqmoq" (skin "ogir"): s = 1.12, katta minora 0.5 × 0.42
      if (turret) wedgeTurret(turret, 1.12, 0.56, 0.47);
      hullKit(hull, 1.12, top, team);
      break;
    case 'artillery':
      // Orqada yerga tiraladigan ikki tayanch (o'q uzganda turg'unlik uchun)
      for (const side of [-1, 1]) hull.box(0.16, 0.025, 0.06, FRAME, -0.48, 0.05, side * 0.2, { rz: 0.5, shade: 0 });
      break;
    case 'builder':
    case 'collector':
      workerKit(hull);
      break;
    // Yangi texnika (#73, 2026-12-19) — Germaniyadagidek hamma turga o'z detali (skill oyin-dizayni, 8-bo'lim)
    case 'fighter': // qiruvchi: burun oldida kichik "kanard" qanotchalar va dum ostida ikki qanotcha
      for (const side of [-1, 1]) {
        hull.box(0.18, 0.025, 0.2, CAMO, 0.42, 0.2, side * 0.17, { ry: side * 0.45 });
        hull.box(0.16, 0.12, 0.025, CAMO_DARK, -0.66, 0.06, side * 0.15, { rx: side * 0.5 });
      }
      hull.box(0.12, 0.02, 0.06, team, 0.42, 0.226, 0, { shade: 0 }); // davlat belgisi — burun ustida chiziq
      break;
    case 'attackJet': // zarbdor samolyot: qanot uchida yonilg'i baklari, burunda nishon ko'rgich (sariq)
      for (const side of [-1, 1]) hull.cyl(0.05, 0.05, 0.36, LIGHT_METAL, -0.02, -0.08, side * 0.94, 10, { rz: Math.PI / 2 }); // yotiq: markazi y≈0.1
      hull.box(0.06, 0.05, 0.06, AMBER, 0.66, 0.1, 0, { shade: 0 });
      break;
    case 'helicopter': // vertolyot: yon yonilg'i sponsonlari, burun ostida kuzatuv shari
      for (const side of [-1, 1]) hull.rbox(0.42, 0.13, 0.11, CAMO_DARK, -0.12, 0.2, side * 0.38, { radius: 0.05 });
      hull.cyl(0.07, 0.07, 0.12, FRAME, 0.66, 0.2, 0, 10);
      hull.box(0.05, 0.05, 0.08, GLASS, 0.72, 0.24, 0, { shade: 0 });
      break;
    case 'drone': // dron: ikki dumli to'sin va ustida sun'iy yo'ldosh antennasi gumbazi
      for (const side of [-1, 1]) hull.box(0.4, 0.025, 0.025, FRAME, -0.2, 0.15, side * 0.12);
      hull.cyl(0.06, 0.07, 0.05, WHITE, 0.1, 0.21, 0, 12);
      break;
    case 'zenit': // zenit: minora orqasida aylanuvchi radar va yon qutilarda raketalar
      if (turret) {
        turret.cyl(0.02, 0.03, 0.2, FRAME, -0.17, 0.35, 0, 6);
        turret.box(0.04, 0.08, 0.3, WHITE, -0.17, 0.55, 0);
        for (const side of [-1, 1]) turret.box(0.22, 0.09, 0.07, CAMO_DARK, -0.02, 0.24, side * 0.22);
      }
      hullKit(hull, 1, top, team);
      break;
    case 'submarine': // suv osti kemasi: kabinada periskop va antenna, orqada qo'shimcha qanot
      hull.cyl(0.012, 0.012, 0.2, LIGHT_METAL, 0.18, 0.42, 0.03, 5);
      hull.cyl(0.008, 0.008, 0.16, FRAME, 0.26, 0.42, -0.03, 5);
      hull.box(0.12, 0.02, 0.34, CAMO_DARK, 0.5, 0.06, 0);
      break;
    case 'ship': // kema: orqada panjarali machta, tepasida radar
      hull.box(0.05, 0.42, 0.05, FRAME, -0.42, 0.18, 0);
      hull.box(0.04, 0.03, 0.26, FRAME, -0.42, 0.42, 0);
      hull.box(0.08, 0.05, 0.2, WHITE, -0.42, 0.6, 0);
      hull.box(0.04, 0.04, 0.04, AMBER, -0.42, 0.65, 0, { shade: 0 });
      break;
    default:
      break;
  }
}

/** Sun'iy yo'ldosh antennasi: ustun, qiya likopcha, nurlatgich. */
function dish(b, x, z, mastH, r, base = 0) {
  b.cyl(0.04, 0.06, mastH, FRAME, x, base, z, 8);
  b.cyl(r, r * 0.92, 0.05, WHITE, x + 0.05, base + mastH, z, 18, { rz: 0.55 });
  b.cyl(0.012, 0.012, r * 0.9, FRAME, x + r * 0.35, base + mastH + 0.05, z, 5, { rz: -0.9 });
}

/** Binolar detali (Buildings3D chaqiradi: zona.detail3D[type](b, {W, H, G, team, out})). */
export const detail3D = {
  // Shtab: orqa burchakda katta sun'iy yo'ldosh antennasi va radio ustuni
  hq(b, { W, H, G, out }) {
    dish(b, -W * 0.36, -H * 0.36, 1.05, 0.36, G);
    b.cyl(0.02, 0.035, 1.9, FRAME, W * 0.4, G, -H * 0.4, 6);
    b.cyl(0.03, 0.03, 0.05, AMBER, W * 0.4, G + 1.9, -H * 0.4, 6);
    out.height = Math.max(out.height, G + 1.95);
  },
  // Energiya stansiyasi: orqada ikki sovutish minorasi (bug' chiqaradi)
  powerPlant(b, { W, H, G, team, out }) {
    for (const side of [-1, 1]) {
      const x = side * W * 0.24;
      const z = -H * 0.3;
      b.cyl(0.26, 0.36, 1.25, CONCRETE, x, G, z, 18);
      b.cyl(0.27, 0.27, 0.06, team, x, G + 1.0, z, 18);
      b.cyl(0.27, 0.26, 0.05, CONCRETE_DARK, x, G + 1.25, z, 18);
      out.emitters.push([x, G + 1.35, z]);
    }
    out.height = Math.max(out.height, G + 1.32);
  },
  // Zavod: orqa burchaklarda qizil-oq halqali ikki baland mo'ri
  factory(b, { W, H, G, team, out }) {
    for (const side of [-1, 1]) {
      const x = side * W * 0.4;
      const z = -H * 0.38;
      b.cyl(0.09, 0.13, 1.75, CONCRETE, x, G, z, 12);
      for (const y of [0.9, 1.3, 1.62]) b.cyl(0.1, 0.1, 0.07, y === 1.3 ? team : 0xb8352b, x, G + y, z, 12);
      out.emitters.push([x, G + 1.85, z]);
    }
    out.height = Math.max(out.height, G + 1.8);
  },
  // Kazarma: tomda suv baki va antenna
  barracks(b, { W, H, G, out }) {
    b.cyl(0.03, 0.04, 0.5, FRAME, W * 0.32, G + 0.9, -H * 0.3, 6);
    b.cyl(0.18, 0.18, 0.28, LIGHT_METAL, W * 0.32, G + 1.4, -H * 0.3, 14);
    b.cyl(0.01, 0.015, 0.7, FRAME, -W * 0.36, G + 0.9, -H * 0.36, 5);
    out.height = Math.max(out.height, G + 1.7);
  },
  // Mudofaa minorasi: burchakda yoritgich ustuni (projektor)
  tower(b, { W, H, G, out }) {
    const x = -W * 0.38;
    const z = H * 0.38;
    b.cyl(0.025, 0.035, 1.15, FRAME, x, G, z, 6);
    b.box(0.12, 0.09, 0.12, FRAME, x, G + 1.15, z);
    b.box(0.03, 0.07, 0.09, 0xfff2b0, x + 0.07, G + 1.16, z, { shade: 0 });
    out.height = Math.max(out.height, G + 1.25);
  },
  // Ta'minot markazi: yuk ko'taruvchi kran strelasi
  supplyCenter(b, { W, H, G, team, out }) {
    const x = W * 0.38;
    const z = -H * 0.36;
    b.box(0.12, 1.4, 0.12, AMBER, x, G, z);
    b.box(1.3, 0.08, 0.08, AMBER, x - 0.55, G + 1.4, z);
    b.box(0.2, 0.16, 0.16, team, x + 0.12, G + 1.32, z);
    b.cyl(0.006, 0.006, 0.6, FRAME, x - 1.1, G + 0.8, z, 4);
    out.height = Math.max(out.height, G + 1.5);
  },
  // Texnologiya markazi: ikki kichik antenna likopchasi va oynali kuzatuv xonasi
  techCenter(b, { W, H, G, out }) {
    dish(b, W * 0.38, H * 0.36, 0.55, 0.2, G);
    dish(b, -W * 0.38, H * 0.36, 0.55, 0.2, G);
    b.box(0.5, 0.22, 0.4, GLASS, 0, G + 1.55, 0);
    out.height = Math.max(out.height, G + 1.8);
  },
  // Strategik qurol: to'rt qal'a minorasida sariq ogohlantirish chiroqlari, markazda chaqmoq qaytargich ustun
  superweapon(b, { W, H, G, out }) {
    for (const [x, z] of [[0, -0.44], [0, 0.44], [-0.44, 0], [0.44, 0]]) {
      b.box(0.1, 0.08, 0.1, AMBER, W * x, 1.54, H * z, { shade: 0 }); // minora qopqog'i ustida
    }
    b.cyl(0.02, 0.05, 1.5, FRAME, 0, G + 0.75, 0, 6);
    b.cyl(0.05, 0.05, 0.06, AMBER, 0, G + 2.25, 0, 8);
    out.height = Math.max(out.height, G + 2.31);
  },
  // Daromad binosi ("bank"): ustunlar ustida to'sin, zinapoyali peshtoq va undagi soat (oq siferblat, qora millar)
  incomeBuilding(b, { W, H, out }) {
    const z = H * 0.42;
    b.box(W * 0.76, 0.1, H * 0.1, CONCRETE, 0, 0.99, z);
    for (let i = 0; i < 3; i++) b.box(W * (0.6 - i * 0.18), 0.08, H * 0.08, CONCRETE_DARK, 0, 1.09 + i * 0.08, z);
    // Soat (Salohiddin: "kichkina ko'rinyapti" → 2 baravar katta, qora gardish bilan). Yotqizilgan silindrning
    // y argumenti = markaz − qalinlik/2 (Builder silindrni markazidan aylantiradi).
    const front = z + H * 0.05 + 0.03; // to'sin old yuzidan biroz oldinda
    const cy = 1.24; // soat markazi balandligi
    const R = 0.19; // siferblat radiusi
    b.cyl(R + 0.035, R + 0.035, 0.03, FRAME, 0, cy - 0.015, front - 0.015, 20, { rx: Math.PI / 2 }); // gardish
    b.cyl(R, R, 0.03, WHITE, 0, cy - 0.015, front + 0.005, 20, { rx: Math.PI / 2 }); // siferblat
    const face = front + 0.025;
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      b.box(0.03, 0.03, 0.01, FRAME, dx * R * 0.8, cy + dy * R * 0.8 - 0.015, face, { shade: 0 }); // 12, 3, 6, 9 belgilari
    }
    b.box(0.025, R * 0.8, 0.01, FRAME, 0, cy, face, { shade: 0 }); // katta mil (12 ga)
    b.box(R * 0.55, 0.025, 0.01, FRAME, R * 0.275, cy - 0.0125, face, { shade: 0 }); // kichik mil (3 ga)
    out.height = Math.max(out.height, cy + R + 0.035);
  },
  // Port: orqa burchakdagi mayoq minorasi tepasida chiroq va qora-oq halqa
  port(b, { W, H, out }) {
    const x = -W * 0.4;
    const z = -H * 0.38;
    b.cyl(0.2, 0.22, 0.08, WHITE, x, 1.34, z, 12); // architecture minorasi qopqog'i (1.34) ustida
    b.cyl(0.1, 0.1, 0.14, 0xfff2b0, x, 1.42, z, 10, { shade: 0 });
    b.cyl(0.02, 0.13, 0.1, FRAME, x, 1.56, z, 10);
    out.height = Math.max(out.height, 1.66);
  },
  // Devor: ikki qal'a tishi (architecture) ustida tosh qopqoq
  wall(b, { W, H, out }) {
    for (const x of [-0.3, 0.3]) b.box(W * 0.26, 0.05, H * 0.94, CONCRETE, W * x, 0.82, 0);
    out.height = Math.max(out.height, 0.87);
  },
  // Aerodrom: orqa burchakda shamol yo'nalishi ko'rsatkichi (ustun + to'q sariq yeng)
  airfield(b, { W, H, G, out }) {
    const x = W * 0.06;
    const z = -H * 0.44;
    b.cyl(0.015, 0.025, 1.0, FRAME, x, G + 0.55, z, 6);
    b.cyl(0.03, 0.06, 0.28, 0xf07a1a, x + 0.14, G + 1.42, z, 8, { rz: Math.PI / 2 });
    out.height = Math.max(out.height, G + 1.55);
  },
};

/**
 * Me'moriy qismlar (skill oyin-dizayni, 8-bo'lim; Germaniyaning `architecture` i kabi har bino uchun).
 * Har qism: [x, z, kenglik, chuqurlik, balandlik] — dastlabki to'rttasi bino o'lchamiga nisbatan (markaz 0,0),
 * balandlik plitkada. Bir xil chizma 2D va 3D da ishlaydi (view/architecture.js).
 * Uslub — "qal'a va g'isht": burchakda qal'a minoralari, orqada mo'rilar qatori, baland soat minorasi.
 * Joylar detail3D dagi antenna, mo'ri, kran bilan to'qnashmaydigan qilib tanlangan.
 */
const keep = (x, z, size, height) => [x, z, size, size, height]; // kvadrat qal'a minorasi
export const architecture = {
  // Shtab: orqa o'rtada baland soat minorasi, old burchaklarda ikki qal'a minorasi
  hq: [[0, -0.42, 0.14, 0.14, 2.1], keep(-0.42, 0.42, 0.14, 1.0), keep(0.42, 0.42, 0.14, 1.0)],
  // Kazarma: orqa devorda ikki g'isht mo'ri, old eshik ustida ayvon
  barracks: [[-0.12, -0.44, 0.08, 0.08, 1.45], [0.12, -0.44, 0.08, 0.08, 1.45], [0, 0.43, 0.3, 0.12, 0.55]],
  // Zavod: ikki yonida uzun g'isht omborlar
  factory: [[-0.43, 0.2, 0.12, 0.5, 0.8], [0.43, 0.2, 0.12, 0.5, 0.8]],
  // Stansiya: oldida ikki transformator bloki
  powerPlant: [[-0.3, 0.38, 0.22, 0.16, 0.45], [0.3, 0.38, 0.22, 0.16, 0.45]],
  // Ta'minot markazi: chap tomonda ikki qavatli yuk ombori va ayvon
  supplyCenter: [[-0.32, -0.32, 0.3, 0.3, 0.9], [-0.32, 0.3, 0.3, 0.25, 0.5]],
  // Texnologiya markazi: orqada soat minorasi, ikki yon qanot
  techCenter: [[0, -0.42, 0.14, 0.12, 1.9], [-0.43, -0.1, 0.1, 0.4, 0.85], [0.43, -0.1, 0.1, 0.4, 0.85]],
  // Daromad binosi ("bank"): oldida to'rt ustunli peshayvon
  incomeBuilding: [-0.33, -0.11, 0.11, 0.33].map((x) => [x, 0.42, 0.06, 0.06, 0.95]),
  // Strategik qurol: to'rt tomon o'rtasida qal'a minoralari
  superweapon: [[0, -0.44, 0.16, 0.1, 1.5], [0, 0.44, 0.16, 0.1, 1.5], [-0.44, 0, 0.1, 0.16, 1.5], [0.44, 0, 0.1, 0.16, 1.5]],
  // Port: orqa burchakda mayoq, yonida kichik ombor
  port: [keep(-0.4, -0.38, 0.16, 1.3), [0.36, -0.4, 0.24, 0.14, 0.7]],
  // Devor: ikki qal'a tishi (kungura)
  wall: [[-0.3, 0, 0.24, 0.9, 0.78], [0.3, 0, 0.24, 0.9, 0.78]],
  // Minora: uch burchakda qal'a tishi (to'rtinchisida yoritgich ustuni — detail3D)
  tower: [keep(0.38, 0.38, 0.18, 0.8), keep(0.38, -0.38, 0.18, 0.8), keep(-0.38, -0.38, 0.18, 0.8)],
  // Aerodrom: orqada ikki portlashdan himoya devori (uchish yo'lagi oldinda bo'sh qoladi)
  airfield: [keep(-0.44, -0.44, 0.1, 0.75), [-0.2, -0.44, 0.2, 0.1, 0.55]],
};
