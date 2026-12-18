// models.js — texnika va binolarning "soxta 3D" modellari (faqat ko'rinish, o'yin qoidasi yo'q).
// Uslub: jiddiy harbiy — xira kamuflyaj rangi, davlat rangi faqat belgi va chiziqda, kir naqshi, ko'p detal.
// Shakllar o'zimizniki (asl o'yin modellaridan nusxa emas — CLAUDE.md, "Mexanika olinadi, ko'chirma qilinmaydi").
// Model koordinatalari — dunyo piksellari: birlikda (0,0) — markaz, oldi +x; binoda (0,0) — chap-yuqori burchak.
// Har bir funksiya `p` (IsoPainter) bilan chizadi va texnikada qurol uchun ma'lumot qaytaradi.
import { rect, ngon, rotZ, scaleRgb } from './Iso.js';

/** Umumiy ranglar ([r,g,b]). */
export const ART = Object.freeze({
  TRACK: [40, 38, 34],
  WHEEL: [32, 32, 30],
  STEEL: [58, 58, 52],
  DARK: [45, 45, 42],
  CRATE: [118, 96, 62],
  STOWAGE: [86, 82, 62],
  TARP: [120, 112, 84],
  GLASS: [70, 90, 100],
  CONCRETE: [128, 126, 118],
  CONCRETE_DARK: [104, 102, 96],
  ROOF: [92, 94, 90],
  HAZARD_Y: '#d4a017',
  HAZARD_K: '#1c1c1a',
  STEAM: 'rgba(235,235,230,.35)',
  ANTENNA: 'rgba(25,25,20,.85)',
  SKIN: [196, 160, 128],
});

/** Davlatlarning standart kamuflyaj ranglari (faqat ko'rinish; davlat zona.js orqali o'z rasmini bera oladi). */
export const CAMO = Object.freeze({
  usa: [96, 100, 66], // zaytun
  russia: [92, 104, 96], // yashil-kulrang
  britain: [160, 142, 102], // qum
  germany: [82, 97, 111],
  uzbekistan: [136, 128, 86], // xaki
});
export const DEFAULT_CAMO = [104, 110, 112];

const tone = (c, k) => scaleRgb(c, k);

// ---------------------------------------------------------------------------
// Texnika: korpus (hull) va minora (turret) alohida rasm — minora nishonga buriladi
// ---------------------------------------------------------------------------

/** Minoralarning aylanish nuqtasi (korpus markaziga nisbatan, oldinga +x) va stvol uchi (minora koordinatasida). */
export const TURRET = Object.freeze({
  tank: Object.freeze({ pivot: -2, muzzle: [24, 0, 9.7], height: 13 }),
  artillery: Object.freeze({ pivot: -3, muzzle: [27, 0, 10.3], height: 12 }),
  special: Object.freeze({ pivot: -2, muzzle: [7, 0, 10.5], height: 13 }),
});
/** Minorasiz birliklar: o'q chiqadigan nuqta va model balandligi (jon chizig'i uchun). */
export const BODY = Object.freeze({
  infantry: Object.freeze({ muzzle: [8, 1.5, 6], height: 10 }),
  builder: Object.freeze({ muzzle: [0, 0, 8], height: 16 }),
  collector: Object.freeze({ muzzle: [0, 0, 8], height: 12 }),
});

/** Gusenitsali korpus (tank). */
export function tankHull(p, ang, camo) {
  const P = (base, z0, z1) => p.prism(base, z0, z1, ang);
  const trL = P(rect(-14, -10, 14, -5), 0, 5);
  const trR = P(rect(-14, 5, 14, 10), 0, 5);
  const skL = P(rect(-12.5, -10.6, 12, -9), 3.5, 6);
  const skR = P(rect(-12.5, 9, 12, 10.6), 3.5, 6);
  const body = P([[-13, -6.5], [10, -6.5], [14, -4], [14, 4], [10, 6.5], [-13, 6.5]], 3, 7.5);
  const boxL = P(rect(-14.6, -6, -12, -1.5), 5, 8.5);
  const boxR = P(rect(-14.6, 1.5, -12, 6), 5, 8.5);
  p.shadow([trL, trR, body]);
  p.part(trL, ART.TRACK);
  p.part(trR, ART.TRACK);
  // gusenitsa tishlari
  for (const [y0, y1] of [[-10, -9], [9, 10]]) {
    for (let i = 0; i < 9; i++) {
      const x = -13 + i * 3.2;
      p.line(rotZ(ang, [x, y0, 5]), rotZ(ang, [x, y1, 5]), 'rgba(120,115,100,.6)', 0.8);
    }
  }
  p.part(body, camo);
  p.part(skL, tone(camo, 0.92));
  p.part(skR, tone(camo, 0.92));
  p.part(boxL, ART.STOWAGE);
  p.part(boxR, ART.STOWAGE);
  // dvigatel panjarasi
  for (let i = 0; i < 4; i++) p.line(rotZ(ang, [-11 + i * 1.4, -4, 7.5]), rotZ(ang, [-11 + i * 1.4, 4, 7.5]), 'rgba(20,20,12,.5)', 0.7);
}

/** Tank minorasi: burchakli minora, uch qismli stvol, lyuk, pulemyot, antenna, davlat rangidagi chiziq. */
export function tankTurret(p, ang, camo, team) {
  const T = (base, z0, z1, at = [0, 0]) => p.prism(base, z0, z1, ang, rotZ(ang, [at[0], at[1], 0]));
  const tur = T([[-6.5, -5.2], [3.2, -5.2], [6.5, -3], [6.5, 3], [3.2, 5.2], [-6.5, 5.2]], 7.5, 11.8);
  const band = T(rect(-6.8, -5.5, -4.5, 5.5), 9.4, 10.8);
  const mant = T(rect(6.2, -2, 8.2, 2), 8.2, 11);
  const barrel = T(rect(8, -0.75, 23, 0.75), 9, 10.4);
  const evac = T(rect(14.5, -1.1, 16.6, 1.1), 8.8, 10.7);
  const brake = T(rect(21.5, -1.25, 24, 1.25), 8.8, 10.7);
  const cup = T(ngon(8, 1.8), 11.8, 13.3, [-2, 2.6]);
  const mg = T(rect(-0.6, 2.9, 4, 3.4), 12.8, 13.3);
  const gun = () => {
    p.part(barrel, tone(camo, 0.85));
    p.part(evac, tone(camo, 0.8));
    p.part(brake, ART.STEEL);
  };
  const back = Math.sin(ang) < 0; // stvol ekranda yuqoriga qarasa — minora uni to'sadi
  if (back) gun();
  p.part(tur, camo);
  p.part(band, team, { sidesOnly: true });
  p.part(mant, tone(camo, 0.9));
  if (!back) gun();
  p.part(cup, tone(camo, 0.85));
  p.part(mg, ART.DARK);
  p.line(rotZ(ang, [-5.2, -3.9, 11.8]), rotZ(ang, [-5.8, -4.2, 24]), ART.ANTENNA, 0.6);
}

/** G'ildirakli korpus (artilleriya va maxsus birlik). */
export function wheeledHull(p, ang, camo) {
  const P = (base, z0, z1) => p.prism(base, z0, z1, ang);
  const wheels = [];
  for (const x of [-9, -2, 8]) for (const y of [-8.5, 6]) wheels.push(P(rect(x - 2.5, y, x + 2.5, y + 2.5), 0, 4.5));
  const body = P([[-13, -6.5], [9, -6.5], [13, -3.5], [13, 3.5], [9, 6.5], [-13, 6.5]], 3, 7.5);
  const cab = P(rect(7, -6, 12, 6), 7.5, 10);
  const glass = P(rect(11.6, -5, 12.4, 5), 8, 9.6);
  p.shadow([body, ...wheels]);
  wheels.forEach((w) => p.part(w, ART.WHEEL, { grime: false }));
  p.part(body, camo);
  p.part(cab, tone(camo, 0.95));
  p.part(glass, ART.GLASS, { grime: false });
}

/** Artilleriya qurolxonasi: katta to'rtburchak minora va uzun stvol. */
export function artilleryTurret(p, ang, camo, team) {
  const T = (base, z0, z1, at = [0, 0]) => p.prism(base, z0, z1, ang, rotZ(ang, [at[0], at[1], 0]));
  const house = T([[-7, -5.5], [3, -5.5], [6, -3.5], [6, 3.5], [3, 5.5], [-7, 5.5]], 7.5, 12);
  const band = T(rect(-7.3, -5.8, -5, 5.8), 9.6, 11);
  const barrel = T(rect(6, -0.9, 26, 0.9), 9.6, 11.2);
  const brake = T(rect(25, -1.4, 28, 1.4), 9.4, 11.4);
  const gun = () => {
    p.part(barrel, tone(camo, 0.85));
    p.part(brake, ART.STEEL);
  };
  const back = Math.sin(ang) < 0;
  if (back) gun();
  p.part(house, camo);
  p.part(band, team, { sidesOnly: true });
  if (!back) gun();
  p.part(T(rect(-6, -1, -3, 1), 12, 13), tone(camo, 0.8));
}

/** Maxsus birlik (davlat o'z rasmini bermasa): raketa bloki. */
export function rocketTurret(p, ang, camo, team) {
  const T = (base, z0, z1, at = [0, 0]) => p.prism(base, z0, z1, ang, rotZ(ang, [at[0], at[1], 0]));
  const pod = T(rect(-5, -4.5, 6, 4.5), 8, 12.5);
  const band = T(rect(-5.3, -4.8, -3.2, 4.8), 9.5, 11);
  p.part(pod, camo);
  p.part(band, team, { sidesOnly: true });
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      const c = rotZ(ang, [3 + i * -2.8, -2 + j * 4, 0]);
      p.flat(ngon(8, 0.9).map(([x, y]) => [x + c[0], y + c[1]]), 12.5, '#1a1a18');
    }
  }
}

/** Piyoda askar (yuqori-qiya ko'rinish): oyoqlar, gavda, ryukzak, dubulg'a, miltiq, davlat rangidagi bilak bog'ichi. */
export function infantry(p, ang, camo, team, launcher = false) {
  const P = (base, z0, z1, at = [0, 0]) => p.prism(base, z0, z1, ang, rotZ(ang, [at[0], at[1], 0]));
  const legs = [P(rect(-1, -2.2, 1.2, -0.5), 0, 3.5), P(rect(-1, 0.5, 1.2, 2.2), 0, 3.5)];
  const torso = P(ngon(8, 2.6, 0.8), 3.3, 7);
  const pack = P(rect(-3.4, -1.8, -1.6, 1.8), 4, 6.8);
  const head = P(ngon(8, 1.5), 7, 8.6);
  const helmet = P(ngon(8, 1.9), 8.3, 9.6);
  const arm = P(rect(-0.6, -2.9, 0.9, -2), 5.6, 6.6);
  const rifle = launcher ? P(rect(-5, 1.1, 9, 3.4), 6, 8) : P(rect(0.5, 1.2, 8, 1.9), 5.6, 6.4);
  p.shadow([torso, head]);
  legs.forEach((l) => p.part(l, tone(camo, 0.8)));
  p.part(pack, ART.STOWAGE);
  const back = Math.sin(ang) < 0;
  if (back) p.part(rifle, ART.DARK, { grime: false });
  p.part(torso, camo);
  p.part(arm, team, { grime: false });
  p.part(head, ART.SKIN, { grime: false });
  p.part(helmet, tone(camo, 0.9));
  if (!back) p.part(rifle, ART.DARK, { grime: false });
}

/** Yuk mashinasi asosi (quruvchi va yig'uvchi uchun umumiy). */
function truckBase(p, ang, camo, team) {
  const P = (base, z0, z1) => p.prism(base, z0, z1, ang);
  const wheels = [];
  for (const x of [-9, -4, 7]) for (const y of [-7.5, 5.2]) wheels.push(P(rect(x - 2.2, y, x + 2.2, y + 2.3), 0, 4.2));
  const chassis = P(rect(-13, -6, 12.5, 6), 2.6, 5);
  const cab = P([[4.5, -6], [10, -6], [12.5, -4.2], [12.5, 4.2], [10, 6], [4.5, 6]], 5, 11);
  const hood = P(rect(10, -4.9, 13.6, 4.9), 5, 8.1);
  const glass = P(rect(9.6, -4.6, 10.1, 4.6), 8.1, 10.6);
  const plate = P(rect(5.8, -2.6, 8.4, 2.6), 11, 11.4);
  p.shadow([chassis, cab, hood]);
  wheels.forEach((w) => p.part(w, ART.WHEEL, { grime: false }));
  p.part(chassis, ART.STEEL);
  return () => {
    p.part(hood, camo);
    p.part(cab, camo);
    p.part(glass, ART.GLASS, { grime: false });
    p.part(plate, team, { grime: false });
    // sariq-qora ogohlantirish chizig'i kabina ustida (ishchi texnika belgisi)
    for (let i = 0; i < 4; i++) {
      p.flat([[5 + i * 1.3, -5.6], [6.3 + i * 1.3, -5.6], [6.3 + i * 1.3, -4.4], [5 + i * 1.3, -4.4]].map(([x, y]) => rotZ(ang, [x, y, 0])), 11,
        i % 2 ? ART.HAZARD_K : ART.HAZARD_Y);
    }
  };
}

/** Quruvchi: yuk mashinasi + kran. */
export function builder(p, ang, camo, team) {
  const cabin = truckBase(p, ang, camo, team);
  const P = (base, z0, z1) => p.prism(base, z0, z1, ang);
  const bed = P(rect(-13, -6, 4, 6), 5, 6.5);
  const craneBase = P(ngon(8, 2.6), 6.5, 9.5);
  p.part(bed, tone(camo, 0.85));
  p.part(craneBase, ART.STEEL);
  cabin();
  // kran strelasi (sariq) va ilgak
  const a = rotZ(ang, [0, 0, 9.5]);
  const b = rotZ(ang, [-12, -1, 17]);
  p.line([a[0], a[1], 9.5], [b[0], b[1], 17], '#3a3215', 2.6);
  p.line([a[0], a[1], 9.5], [b[0], b[1], 17], ART.HAZARD_Y, 1.8);
  p.line([b[0], b[1], 17], [b[0], b[1], 10], ART.ANTENNA, 0.5);
}

/** Yig'uvchi: yuk mashinasi; yuk bo'lsa — qutilar, bo'lmasa — brezent. */
export function collector(p, ang, camo, team, loaded) {
  const cabin = truckBase(p, ang, camo, team);
  const P = (base, z0, z1) => p.prism(base, z0, z1, ang);
  p.part(P(rect(-13, -6, 4, 6), 5, 6.5), tone(camo, 0.85));
  if (loaded) {
    for (const [x, y] of [[-12, -5.2], [-7.4, -5.2], [-2.8, -5.2], [-12, 0.4], [-7.4, 0.4], [-2.8, 0.4]]) {
      p.part(P(rect(x, y, x + 4.2, y + 4.6), 6.5, 10.2), ART.CRATE);
    }
  } else {
    p.part(P(rect(-12.6, -5.6, 3.6, 5.6), 6.5, 11.2), ART.TARP);
  }
  cabin();
}

// ---------------------------------------------------------------------------
// Binolar: (0,0) — chap-yuqori burchak, W×H piksel (plitka × TILE_SIZE)
// ---------------------------------------------------------------------------

/** Binolarning eng baland nuqtasi (rasm kattaligi uchun, piksel). */
export const BUILDING_TOP = Object.freeze({ techCenter: 66, incomeBuilding: 36, superweapon: 42, hq: 80, powerPlant: 70, barracks: 30, factory: 64, supplyCenter: 36, tower: 30, wall: 14 });


export function incomeBuilding(p, W, H, camo, team) {
  const vault = p.prism(rect(9, 9, W - 9, H - 30), 1.5, 23);
  const roof = p.prism(rect(7, 7, W - 7, H - 28), 23, 27);
  p.shadow([vault, roof]);
  slab(p, W, H);
  p.part(vault, camo);
  p.part(roof, team);
  for (const x of [14, 40, 66]) {
    p.part(p.prism(rect(x, 16, x + 16, 55), 27, 32), [218, 162, 56]);
    p.part(p.prism(rect(x, H - 30, x + 16, H - 28), 2, 18), ART.DARK);
    hazard(p, x, x + 16, H - 22, H - 17, 1.6);
  }
}

function slab(p, W, H, pad = 2) {
  const s = p.prism(rect(pad, pad, W - pad, H - pad), 0, 1.5);
  p.part(s, ART.CONCRETE);
}

/** Ogohlantirish chizig'i (tekis, z balandlikda), x0..x1 bo'ylab. */
function hazard(p, x0, x1, y0, y1, z) {
  const n = Math.max(2, Math.round((x1 - x0) / 4));
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) p.flat(rect(x0 + i * w, y0, x0 + (i + 1) * w, y1), z, i % 2 ? ART.HAZARD_K : ART.HAZARD_Y);
}

/** Shtab: beton qo'mondonlik binosi, ikkinchi qavat, radar, antennalar, vertolyot maydonchasi. */
export function techCenter(p, W, H, camo, team) {
  const lab = p.prism(rect(8, 12, W - 8, H - 12), 1.5, 25);
  const deck = p.prism(rect(14, 18, W - 14, H - 18), 25, 36);
  p.shadow([lab, deck]);
  slab(p, W, H);
  p.part(lab, camo);
  p.part(deck, '#527788');
  p.part(p.prism(rect(12, 16, W - 12, H - 16), 36, 39), team);
  p.part(p.prism(ngon(12, 12), 39, 46, 0, [W / 2, H / 2]), '#c7d3d9');
}

export function superweapon(p, W, H, camo, team) {
  const center = [W / 2, H / 2];
  const silo = p.prism(ngon(24, W * 0.4), 1.5, 16, 0, center);
  p.shadow([silo]);
  slab(p, W, H);
  p.part(silo, camo);
  p.part(p.prism(ngon(24, W * 0.37), 16, 19, 0, center), team);
  p.part(p.prism(ngon(24, W * 0.32), 19, 23, 0, center), '#354454');
  for (const x of [12, W - 12]) for (const y of [12, H - 12]) {
    p.part(p.prism(rect(x - 6, y - 6, x + 6, y + 6), 1.5, 35), camo);
    p.part(p.prism(rect(x - 6, y - 6, x + 6, y + 6), 35, 39), team);
  }
}

export function hq(p, W, H, camo, team) {
  const wall = tone(camo, 1.05);
  const main = p.prism(rect(14, 26, W - 30, H - 30), 1.5, 30);
  const band = p.prism(rect(13.4, 25.4, W - 29.4, H - 29.4), 25, 28);
  const upper = p.prism(rect(28, 36, W - 46, H - 50), 30, 44);
  const door = p.prism(rect(40, H - 30, 58, H - 28.6), 1.5, 13);
  const dishBase = p.prism(ngon(8, 5), 1.5, 26, 0, [W - 16, 22]);
  const dish = p.prism(ngon(12, 11, 1), 26, 28, 0, [W - 16, 22]);
  const ac = [p.prism(rect(32, 70, 42, 78), 44, 48), p.prism(rect(46, 70, 56, 78), 44, 48)];
  p.shadow([main, upper, dishBase, dish]);
  slab(p, W, H);
  // vertolyot maydonchasi (oq H — oddiy belgi)
  p.flat(ngon(16, 11).map(([x, y]) => [x + 24, y + H - 14]), 1.6, '#3a3d38');
  p.flat(rect(19, H - 21, 21, H - 7), 1.7, '#e5e3da');
  p.flat(rect(27, H - 21, 29, H - 7), 1.7, '#e5e3da');
  p.flat(rect(21, H - 15, 27, H - 13), 1.7, '#e5e3da');
  p.part(main, wall);
  p.part(band, team, { sidesOnly: true });
  p.part(door, ART.DARK);
  p.part(upper, tone(camo, 0.95));
  ac.forEach((a) => p.part(a, ART.STEEL));
  p.part(dishBase, ART.STEEL);
  p.part(dish, [190, 192, 186]);
  p.line([34, 42, 44], [34, 42, 76], ART.ANTENNA, 0.8);
  p.line([W - 52, 42, 44], [W - 52, 42, 66], ART.ANTENNA, 0.8);
}

/** Energiya stansiyasi: ikki sovutish minorasi, turbina binosi, quvurlar, bug'. */
export function powerPlant(p, W, H, camo, team) {
  const tower = (cx, cy) => {
    const rings = [[13, 0, 10], [11, 10, 22], [10, 22, 32], [11, 32, 40]];
    return rings.map(([r, z0, z1]) => p.prism(ngon(14, r), 1.5 + z0, 1.5 + z1, 0, [cx, cy]));
  };
  const t1 = tower(20, 22);
  const t2 = tower(20, H - 26);
  const turb = p.prism(rect(38, 10, W - 4, H - 10), 1.5, 20);
  const band = p.prism(rect(37.4, 9.4, W - 3.4, H - 9.4), 16, 18.5);
  const pipes = [p.prism(rect(30, 20, 40, 24), 6, 10), p.prism(rect(30, H - 28, 40, H - 24), 6, 10)];
  p.shadow([...t1, ...t2, turb]);
  slab(p, W, H);
  p.part(turb, tone(camo, 1.05));
  p.part(band, team, { sidesOnly: true });
  pipes.forEach((x) => p.part(x, ART.STEEL));
  hazard(p, 40, W - 6, H / 2 - 2, H / 2 + 2, 20.1);
  for (const t of [t1, t2]) t.forEach((r) => p.part(r, ART.CONCRETE));
  for (const cy of [22, H - 26]) {
    p.flat(ngon(14, 9).map(([x, y]) => [x + 20, y + cy]), 41.6, '#2c2c28');
    for (let i = 0; i < 3; i++) p.flat(ngon(12, 7 + i * 3).map(([x, y]) => [x + 20 - i * 3, y + cy - i * 2]), 46 + i * 9, ART.STEAM);
  }
}

/** Kazarma: ikki uzun barak (qiya tom), qum qoplari, eshiklar. */
export function barracks(p, W, H, camo, team) {
  const huts = [[10, 36], [48, 74]];
  const parts = [];
  for (const [y0, y1] of huts) {
    parts.push({ wall: p.prism(rect(8, y0, W - 8, y1), 1.5, 12), roof: p.gable(6, y0 - 2, W - 6, y1 + 2, 12, 22), y0, y1 });
  }
  p.shadow(parts.flatMap((h) => [h.wall, h.roof]));
  slab(p, W, H);
  for (const h of parts) {
    p.part(h.wall, tone(camo, 1.05));
    p.part(p.prism(rect(W / 2 - 5, h.y1, W / 2 + 5, h.y1 + 1.2), 1.5, 9), ART.DARK);
    p.part(h.roof, ART.ROOF);
    p.flat(rect(8, (h.y0 + h.y1) / 2 - 1.2, W - 8, (h.y0 + h.y1) / 2 + 1.2), 22.2, `rgb(${team.join(',')})`);
  }
  // qum qoplari old tomonda
  for (let i = 0; i < 9; i++) p.part(p.prism(ngon(6, 3, 1.4), 1.5, 4.5, 0, [12 + i * 8.5, H - 8]), [150, 136, 100]);
}

/** Zavod: katta angar, arra tishli tom, katta darvoza, mo'rilar. */
export function factory(p, W, H, camo, team) {
  const walls = p.prism(rect(8, 12, W - 8, H - 12), 1.5, 26);
  const teeth = [];
  const n = 4;
  const tw = (W - 16) / n;
  for (let i = 0; i < n; i++) teeth.push(p.gable(12, -(8 + (i + 1) * tw), H - 12, -(8 + i * tw), 26, 36, Math.PI / 2));
  const chim = [p.prism(ngon(8, 4), 1.5, 56, 0, [W - 20, 18]), p.prism(ngon(8, 3.5), 1.5, 50, 0, [W - 32, 18])];
  const door = p.prism(rect(W / 2 - 22, H - 12, W / 2 + 22, H - 10.5), 1.5, 20);
  const band = p.prism(rect(W / 2 - 24, H - 12, W / 2 + 24, H - 10.2), 20, 23);
  p.shadow([walls, ...teeth, ...chim]);
  slab(p, W, H);
  p.part(walls, tone(camo, 1.05));
  p.part(door, ART.STEEL);
  for (let i = 1; i < 6; i++) p.line([W / 2 - 22 + i * 7.3, H - 10.5, 1.5], [W / 2 - 22 + i * 7.3, H - 10.5, 20], 'rgba(20,20,16,.45)', 0.6);
  p.part(band, team, { sidesOnly: true });
  hazard(p, W / 2 - 22, W / 2 + 22, H - 9, H - 6, 1.6);
  teeth.forEach((t) => p.part(t, ART.ROOF));
  chim.forEach((c) => p.part(c, ART.CONCRETE_DARK));
  for (let i = 0; i < 3; i++) p.flat(ngon(12, 5 + i * 3).map(([x, y]) => [x + W - 20 - i * 3, y + 18 - i * 2]), 60 + i * 8, ART.STEAM);
}

/** Ta'minot markazi: ombor (qiya tom), yuk maydonchasi, qutilar, konveyer. */
export function supplyCenter(p, W, H, camo, team) {
  const house = p.prism(rect(8, 8, W / 2 + 12, H / 2 + 6), 1.5, 20);
  const roof = p.gable(6, 6, W / 2 + 14, H / 2 + 8, 20, 30);
  const conv = p.prism(rect(W / 2 + 16, 14, W - 8, 24), 1.5, 9);
  const dock = p.prism(rect(8, H / 2 + 10, W - 8, H - 8), 1.5, 3);
  p.shadow([house, roof, conv]);
  slab(p, W, H);
  p.part(house, tone(camo, 1.05));
  p.part(p.prism(rect(20, H / 2 + 6, 40, H / 2 + 7.4), 1.5, 15), ART.DARK);
  p.part(roof, ART.ROOF);
  p.flat(rect(8, (6 + H / 2 + 8) / 2 - 1.3, W / 2 + 12, (6 + H / 2 + 8) / 2 + 1.3), 30.2, `rgb(${team.join(',')})`);
  p.part(conv, ART.STEEL);
  p.part(dock, ART.CONCRETE_DARK);
  hazard(p, 10, W - 10, H / 2 + 10, H / 2 + 12.5, 3.1);
  for (const [x, y, z] of [[14, H / 2 + 18, 0], [24, H / 2 + 18, 0], [14, H / 2 + 18, 1], [52, H / 2 + 22, 0], [62, H / 2 + 22, 0]]) {
    p.part(p.prism(rect(x, y, x + 9, y + 9), 3 + z * 8, 11 + z * 8), ART.CRATE);
  }
}

/** Mudofaa minorasi asosi (bunker); minoraning o'zi — towerTurret (alohida, nishonga buriladi). */
export function towerBase(p, W, H, camo, team) {
  const c = [W / 2, H / 2];
  const base = p.prism(ngon(8, W / 2 - 5), 1.5, 9, 0, c);
  const upper = p.prism(ngon(8, W / 2 - 12), 9, 14, 0, c);
  const band = p.prism(ngon(8, W / 2 - 11.6), 11.5, 13, 0, c);
  p.shadow([base, upper]);
  slab(p, W, H);
  // qum qoplari halqasi
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    p.part(p.prism(ngon(6, 2.6, 1.3), 1.5, 4, a + Math.PI / 2, [c[0] + Math.cos(a) * (W / 2 - 3), c[1] + Math.sin(a) * (H / 2 - 3)]), [150, 136, 100]);
  }
  p.part(base, ART.CONCRETE);
  p.part(upper, tone(camo, 1.0));
  p.part(band, team, { sidesOnly: true });
}

/** Minora quroli: qo'sh stvol, nishonga buriladi. (0,0) — minora markazi. */
export function towerTurret(p, ang, camo, team) {
  const T = (base, z0, z1, at = [0, 0]) => p.prism(base, z0, z1, ang, rotZ(ang, [at[0], at[1], 0]));
  const house = T(ngon(8, 6.5), 14, 19.5);
  const band = T(rect(-6.8, -2, -5, 2), 15.5, 18);
  const barrels = [T(rect(4, -2.6, 18, -1.2), 16, 17.4), T(rect(4, 1.2, 18, 2.6), 16, 17.4)];
  const back = Math.sin(ang) < 0;
  if (back) barrels.forEach((b) => p.part(b, ART.STEEL));
  p.part(house, tone(camo, 0.95));
  p.part(band, team, { sidesOnly: true });
  if (!back) barrels.forEach((b) => p.part(b, ART.STEEL));
}
export const TOWER_MUZZLE = Object.freeze([18, 0, 16.7]);

/** Devor: beton to'siq bloki, ustida davlat rangidagi chiziq. */
export function wall(p, W, H, camo, team) {
  const base = p.prism(rect(2, 3, W - 2, H - 3), 0, 8);
  const top = p.prism(rect(5, 6, W - 5, H - 6), 8, 11);
  p.shadow([base, top]);
  p.part(base, ART.CONCRETE);
  p.part(top, ART.CONCRETE_DARK);
  p.flat(rect(5, H / 2 - 1, W - 5, H / 2 + 1), 11.05, `rgb(${team.join(',')})`);
}

/** Ta'minot ombori: taxtalar ustida qutilar uyumi; `fill` 0..1 — qancha quti qolgan. */
export function supplyPile(p, W, H, fill) {
  const pallet = p.prism(rect(3, 3, W - 3, H - 3), 0, 1.5);
  p.part(pallet, [110, 92, 60]);
  if (fill <= 0) {
    for (let i = 0; i < 4; i++) p.part(p.prism(rect(8 + i * 10, H / 2 - 4 + (i % 2) * 6, 14 + i * 10, H / 2 + (i % 2) * 6), 1.5, 3), [92, 78, 54]);
    return;
  }
  const q = 10;
  const cols = Math.floor((W - 6) / (q + 1));
  const rows = Math.floor((H - 6) / (q + 1));
  const total = cols * rows;
  const shown = Math.max(1, Math.ceil(total * fill));
  for (let i = 0; i < shown; i++) {
    const cx = 4 + (i % cols) * (q + 1);
    const cy = 4 + Math.floor(i / cols) * (q + 1);
    const stack = (i * 7) % 3 === 0 ? 2 : 1; // deterministik balandlik
    for (let s = 0; s < stack; s++) p.part(p.prism(rect(cx, cy, cx + q, cy + q), 1.5 + s * 8, 9.5 + s * 8), ART.CRATE);
  }
}
