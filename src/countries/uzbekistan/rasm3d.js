// rasm3d.js — O'zbekiston binolari va texnikasining o'ziga xos 3D shakli (egasi: Fozil).
// Qoida (CLAUDE.md, qonun 07 "Zona erkinligi"): har davlatning binolari SHAKLI bilan boshqalardan farq qiladi.
// Uslub: qadimiy qal'a — pastga kengaygan dumaloq g'isht burjlar, kungurali devor, peshtoq va feruza gumbazlar.
// Bu o'yin uslubiga ham mos: "Mustahkam mudofaa va qarshi hujum". Faqat ko'rinish — kuch config.js dan.
//
// Koordinatalar (view/three/models.js): +x — oldinga (texnikada), y — yuqoriga, +z — binoning old tomoni; birlik — plitka.
// detail3D[bino]: (b, {W, H, G, team, out}) — W×H bino maydoni (markaz 0,0), G — poydevor balandligi.
// Hech narsa import qilinmaydi.

const BRICK = 0xc79a63; // pishiq g'isht
const BRICK_DARK = 0x9a7042;
const BRICK_LIGHT = 0xdcb987;
const TURQUOISE = 0x2a9d9a; // feruza koshin
const TURQUOISE_LIGHT = 0x55bdb5;
const SHADOW = 0x3a2c1f; // peshtoq ichi
const BRASS = 0xc9a24a;
const WOOD = 0x6b4a2c;
const METAL = 0x2f312c;
const CANVAS = 0xb59d6e; // chodir matosi

/** Dumaloq burj: pastga kengaygan tana, davlat rangi belbog'i, tepasida kunguralar. Tepa balandligini qaytaradi. */
function bastion(b, x, z, r, h, y0, team) {
  b.cyl(r * 0.8, r, h, BRICK, x, y0, z, 16);
  b.cyl(r * 0.87, r * 0.89, 0.07, team, x, y0 + h * 0.68, z, 16, { shade: 0 });
  b.cyl(r * 0.9, r * 0.8, 0.07, BRICK_DARK, x, y0 + h, z, 16);
  const top = y0 + h + 0.07;
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    b.box(r * 0.3, 0.13, r * 0.36, BRICK_LIGHT, x + Math.cos(a) * r * 0.74, top, z + Math.sin(a) * r * 0.74, { ry: -a });
  }
  return top + 0.13;
}

/** Feruza gumbaz: g'isht baraban, qavat-qavat torayadigan gumbaz, uchida mis qubba. Tepa balandligini qaytaradi. */
function dome(b, x, y, z, r) {
  const drum = r * 0.5;
  b.cyl(r * 0.94, r * 0.94, drum, BRICK, x, y, z, 18);
  b.cyl(r, r, 0.05, TURQUOISE_LIGHT, x, y + drum - 0.02, z, 18);
  // Kesim: [radius ulushi, balandlik ulushi] — o'rtasi sal bo'rtgan, uchi o'tkir
  const profile = [[0.97, 0], [1, 0.25], [0.9, 0.55], [0.68, 0.83], [0.36, 1.07], [0.05, 1.25]];
  const y0 = y + drum + 0.03;
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, h0] = profile[i];
    const [r1, h1] = profile[i + 1];
    b.cyl(r * r1, r * r0, r * (h1 - h0), TURQUOISE, x, y0 + r * h0, z, 18);
  }
  const top = y0 + r * 1.25;
  b.cyl(0.012, 0.02, 0.16, BRASS, x, top - 0.02, z, 6);
  return top + 0.14;
}

/** Peshtoq: baland to'rtburchak darvoza, ichida uchli ravoq soyasi, chetida feruza hoshiya. z — old yuzi. */
function portal(b, x, z, w, h, y0, team) {
  const d = 0.26;
  b.box(w, h, d, BRICK, x, y0, z - d / 2);
  b.box(w * 0.86, h * 0.9, 0.03, TURQUOISE, x, y0, z);
  b.box(w * 0.72, h * 0.83, 0.03, BRICK_LIGHT, x, y0, z + 0.015);
  // Uchli ravoq: tepaga qarab torayadigan uch pog'ona
  const aw = w * 0.5;
  b.box(aw, h * 0.46, 0.03, SHADOW, x, y0, z + 0.03, { shade: 0 });
  b.box(aw * 0.76, h * 0.12, 0.03, SHADOW, x, y0 + h * 0.46, z + 0.03, { shade: 0 });
  b.box(aw * 0.4, h * 0.09, 0.03, SHADOW, x, y0 + h * 0.58, z + 0.03, { shade: 0 });
  b.box(w * 1.06, 0.07, d * 1.2, team, x, y0 + h, z - d / 2, { shade: 0 });
  return y0 + h + 0.07;
}

/** Kungurali devor (x yoki z bo'ylab): tana va tepasida tishlar. */
function rampart(b, x, z, len, h, y0, along) {
  const t = 0.16;
  const alongX = along === 'x';
  b.box(alongX ? len : t, h, alongX ? t : len, BRICK, x, y0, z);
  const n = Math.max(2, Math.round(len / 0.3));
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n - 0.5) * len;
    b.box(alongX ? 0.15 : t, 0.12, alongX ? t : 0.15, BRICK_LIGHT, x + (alongX ? u : 0), y0 + h, z + (alongX ? 0 : u));
  }
}

/** To'rt (yoki tanlangan) burchakka burj; tepa balandligini out ga yozadi. */
function corners(b, { W, H, G, team, out }, r, h, sides = [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
  for (const [sx, sz] of sides) {
    out.height = Math.max(out.height, bastion(b, sx * (W / 2 - r - 0.02), sz * (H / 2 - r - 0.02), r, h, G, team));
  }
}

export const detail3D = {
  // Shtab: to'rt burjli qal'a, old tomonda peshtoq, tomida katta gumbaz
  hq(b, c) {
    const { W, H, G, team, out } = c;
    const r = 0.36;
    corners(b, c, r, 1.2);
    const side = W / 2 - r;
    for (const s of [-1, 1]) {
      rampart(b, s * side, 0, H - 4 * r, 0.62, G, 'z');
      rampart(b, s * 1.05, H / 2 - r, 0.62, 0.55, G, 'x');
    }
    rampart(b, 0, -side, W - 4 * r, 0.62, G, 'x');
    portal(b, 0, H / 2 - 0.2, 1.3, 1.3, G, team);
    out.height = Math.max(out.height, dome(b, 0.72, G + 0.82, -0.2, 0.5));
  },
  // Stansiya: orqada baland shamol minorasi, oldida ikki past burj
  powerPlant(b, c) {
    const { W, H, G, team, out } = c;
    corners(b, c, 0.2, 0.62, [[-1, 1], [1, 1]]);
    const x = W / 2 - 0.3;
    const z = -H / 2 + 0.3;
    b.box(0.42, 1.5, 0.42, BRICK, x, G, z);
    // Shamol tirqishlari (to'rt tomonda) va yassi tom
    for (const s of [-0.1, 0.1]) {
      b.box(0.07, 0.42, 0.44, SHADOW, x + s, G + 0.95, z, { shade: 0 });
      b.box(0.44, 0.42, 0.07, SHADOW, x, G + 0.95, z + s, { shade: 0 });
    }
    b.box(0.46, 0.06, 0.46, team, x, G + 0.84, z, { shade: 0 });
    b.box(0.52, 0.07, 0.52, TURQUOISE, x, G + 1.5, z);
    out.height = Math.max(out.height, G + 1.57);
  },
  // Kazarma: old burchaklarda burjlar, peshtoqli kirish, orqada ikki kichik gumbaz
  barracks(b, c) {
    const { W, H, G, team, out } = c;
    corners(b, c, 0.28, 0.85, [[-1, 1], [1, 1]]);
    portal(b, 0, H / 2 - 0.12, 0.86, 1.0, G, team);
    for (const s of [-1, 1]) {
      rampart(b, s * 0.68, H / 2 - 0.3, 0.44, 0.42, G, 'x');
      b.box(0.62, 0.95, 0.5, BRICK, s * (W / 2 - 0.42), G, -H / 2 + 0.32);
      out.height = Math.max(out.height, dome(b, s * (W / 2 - 0.42), G + 0.95, -H / 2 + 0.32, 0.24));
    }
  },
  // Ta'minot markazi: karvonsaroy — orqada qator gumbazli hujralar, oldida ikki burj
  supplyCenter(b, c) {
    const { W, H, G, out } = c;
    corners(b, c, 0.24, 0.8, [[-1, 1], [1, 1]]);
    const z = -H / 2 + 0.3;
    b.box(W * 0.94, 1.0, 0.5, BRICK, 0, G, z);
    b.box(W * 0.95, 0.06, 0.52, BRICK_DARK, 0, G + 1.0, z);
    for (const x of [-0.95, 0, 0.95]) {
      b.box(0.42, 0.5, 0.03, SHADOW, x, G + 0.36, z + 0.26, { shade: 0 });
      b.box(0.22, 0.12, 0.03, SHADOW, x, G + 0.86, z + 0.26, { shade: 0 });
      out.height = Math.max(out.height, dome(b, x, G + 1.05, z, 0.26));
    }
  },
  // Zavod: to'rt burchakda burj, orqada g'ishtdan yasalgan ikki xumdon (tutun chiqadi)
  factory(b, c) {
    const { W, H, G, team, out } = c;
    corners(b, c, 0.26, 0.9, [[-1, 1], [1, 1]]);
    for (const s of [-1, 1]) {
      const x = s * (W / 2 - 0.42);
      const z = -H / 2 + 0.42;
      b.cyl(0.3, 0.4, 0.95, BRICK, x, G, z, 16);
      b.cyl(0.34, 0.35, 0.07, team, x, G + 0.6, z, 16, { shade: 0 });
      b.cyl(0.15, 0.3, 0.45, BRICK_DARK, x, G + 0.95, z, 16);
      b.cyl(0.17, 0.15, 0.22, TURQUOISE, x, G + 1.4, z, 14);
      out.emitters.push([x, G + 1.7, z]);
    }
    out.height = Math.max(out.height, G + 1.62);
  },
  // Minora: burchaklarda to'rt kichik burj va orasida kungurali devor — kichik qo'rg'on
  tower(b, c) {
    const { W, H, G } = c;
    corners(b, c, 0.2, 0.55);
    for (const s of [-1, 1]) {
      rampart(b, s * (W / 2 - 0.2), 0, H - 0.85, 0.32, G, 'z');
      rampart(b, 0, s * (H / 2 - 0.2), W - 0.85, 0.32, G, 'x');
    }
  },
  // Devor: har bo'lagi — kungurali kichik burj
  wall(b, { team, out }) {
    out.height = Math.max(out.height, bastion(b, 0, 0, 0.36, 0.66, 0, team));
  },
  // Texnologiya markazi: rasadxona — tomda zinasimon o'lchov yoyi (sekstant devori)
  techCenter(b, c) {
    const { H, G, team, out } = c;
    corners(b, c, 0.24, 1.05);
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      b.box(0.16, 0.2 + i * 0.16, 0.17, i % 2 ? BRICK : BRICK_LIGHT, 0.98, G + 0.85, H * 0.2 - i * 0.17);
    }
    out.height = Math.max(out.height, G + 0.85 + 0.2 + (steps - 1) * 0.16);
    portal(b, 0, H / 2 - 0.1, 0.8, 0.82, G, team);
  },
  // Daromad binosi: usti yopiq bozor — uchta gumbaz qator
  incomeBuilding(b, { W, G, out }) {
    for (const s of [-1, 0, 1]) {
      b.box(0.74, 1.0, 0.7, BRICK, s * W * 0.3, G, -0.85);
      b.box(0.34, 0.5, 0.03, SHADOW, s * W * 0.3, G + 0.3, -0.49, { shade: 0 });
      out.height = Math.max(out.height, dome(b, s * W * 0.3, G + 1.0, -0.85, s === 0 ? 0.34 : 0.27));
    }
  },
  // Port: quruqlik tomonda ikki qo'riqchi burj, birida mayoq chirog'i
  port(b, c) {
    const { W, H, G, out } = c;
    corners(b, c, 0.26, 1.15, [[-1, -1], [1, -1]]);
    const x = W / 2 - 0.28;
    const z = -H / 2 + 0.28;
    b.cyl(0.11, 0.13, 0.3, BRASS, x, G + 1.2, z, 10);
    b.cyl(0.02, 0.17, 0.14, TURQUOISE, x, G + 1.5, z, 12);
    out.height = Math.max(out.height, G + 1.64);
  },
  // Strategik qurol: to'rt baland burj va devor bilan o'ralgan maydon
  superweapon(b, c) {
    const { W, H, G } = c;
    corners(b, c, 0.3, 1.3);
    for (const s of [-1, 1]) rampart(b, s * (W / 2 - 0.3), 0, H - 1.3, 0.5, G, 'z');
    rampart(b, 0, -H / 2 + 0.3, W - 1.3, 0.5, G, 'x');
  },
  // Aerodrom (o'qituvchi qo'shdi, #90 ni main bilan birlashtirganda — main'da yangi bino): old burchaklarda ikki
  // burj, orqa-chapda g'isht boshqaruv minorasi feruza gumbaz bilan, o'ngda chodir angar va shamol yengi
  airfield(b, c) {
    const { W, H, G, team, out } = c;
    corners(b, c, 0.22, 0.7, [[-1, 1], [1, 1]]);
    const tx = -W / 2 + 0.42;
    const tz = -H / 2 + 0.42;
    b.box(0.5, 1.3, 0.5, BRICK, tx, G, tz);
    b.box(0.56, 0.06, 0.56, team, tx, G + 0.9, tz, { shade: 0 });
    b.box(0.58, 0.32, 0.58, TURQUOISE, tx, G + 1.3, tz); // shishaband kuzatuv xonasi
    out.height = Math.max(out.height, dome(b, tx, G + 1.62, tz, 0.26));
    // Chodir angar: yarim bochka shaklidagi mato tom, old tomoni ochiq
    const hx = W / 2 - 0.75;
    const hz = -H / 2 + 0.75;
    b.cyl(0.55, 0.55, 1.1, CANVAS, hx, G + 0.2, hz, 12, { rz: Math.PI / 2 });
    b.box(1.1, 0.2, 1.1, WOOD, hx, G, hz);
    // Shamol yengi: metall ustun va uchi torayadigan yeng
    const wx = W / 2 - 0.25;
    const wz = H / 2 - 0.9;
    b.cyl(0.03, 0.04, 1.4, METAL, wx, G, wz, 8);
    b.cyl(0.05, 0.12, 0.34, team, wx - 0.17, G + 1.25, wz, 10, { rz: Math.PI / 2 });
    out.height = Math.max(out.height, G + 1.75);
  },
};

/**
 * Texnika detali (Units3D chaqiradi: zona.vehicleDetail3D(type, hull, turret, {team, pivot})).
 * Cho'l texnikasi: orqada yonilg'i bochkalari, o'ralgan chodir, minorada dumaloq qalqon.
 */
export function vehicleDetail3D(type, hull, turret, { team, pivot }) {
  const top = pivot?.[1] ?? 0.25;
  if (type === 'tank' || type === 'special') {
    const s = type === 'special' ? 1.12 : 1;
    for (const side of [-1, 1]) {
      // Orqa yonlarda yonilg'i bochkalari, ikki belbog'i bilan
      hull.barrel(0.06 * s, 0.26 * s, BRICK_DARK, -0.52 * s, top + 0.03, side * 0.19 * s, 10);
      for (const x of [-0.46, -0.34]) hull.barrel(0.065 * s, 0.02, METAL, x * s, top + 0.03, side * 0.19 * s, 10);
    }
    hull.box(0.05 * s, 0.015, 0.3 * s, team, -0.22 * s, top + 0.005, 0, { shade: 0 });
    if (turret) {
      // Komandir tuynugi atrofida burjga o'xshash dumaloq qalqon
      turret.cyl(0.085 * s, 0.1 * s, 0.07 * s, BRICK, -0.06 * s, 0.11 * s, 0.07 * s, 12);
      turret.cyl(0.06 * s, 0.06 * s, 0.015, METAL, -0.06 * s, 0.18 * s, 0.07 * s, 12);
    }
    return;
  }
  if (type === 'artillery') {
    for (const side of [-1, 1]) hull.barrel(0.05, 0.3, CANVAS, -0.36, 0.2, side * 0.25, 8); // o'ralgan chodirlar
    return;
  }
  if (type === 'builder' || type === 'collector') {
    // Kabina tomida yuk savati va o'ralgan chodir, oldida yog'och bamper
    hull.box(0.2, 0.03, 0.34, WOOD, 0.3, 0.42, 0);
    hull.barrel(0.04, 0.18, CANVAS, 0.21, 0.48, -0.08, 8);
    hull.barrel(0.04, 0.18, type === 'builder' ? BRASS : TURQUOISE, 0.21, 0.48, 0.08, 8);
    hull.box(0.04, 0.09, 0.4, WOOD, 0.49, 0.09, 0);
  }
}
