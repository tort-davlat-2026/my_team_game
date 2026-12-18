const steel = 0x263644;
const panel = 0x637889;
const glass = 0x88cbdb;

// Yuqori qavat, oynali kuzatuv yo'lagi va tomdagi yorug'lik panellari.
function floor(b, x, z, w, d, y, team) {
  b.box(w, 0.37, d, steel, x, y, z);
  b.box(w + 0.04, 0.055, d + 0.04, team, x, y + 0.05, z);
  b.box(w + 0.09, 0.06, d + 0.09, panel, x, y + 0.37, z);
  const count = Math.floor(w / 0.25);
  for (let i = 0; i < count; i++) {
    const px = x + w * ((i + 0.5) / count - 0.5);
    b.box(w / count - 0.045, 0.16, d + 0.016, glass, px, y + 0.15, z);
    b.box(w / count - 0.03, 0.035, d * 0.72, 0x354e66, px, y + 0.43, z);
  }
}

export const workshops = {
  factory(b, { W, H, G, team, out }) {
    // Ikki sex orasida yuk ko'taruvchi ko'prik kran.
    const span = W * 0.43;
    const front = H * 0.36;
    for (const side of [-1, 1]) {
      b.box(0.17, 1.86, 0.2, steel, side * span, G, front);
      b.box(0.24, 0.18, 0.28, team, side * span, G, front);
      floor(b, side * W * 0.3, -H * 0.4, 1.02, 0.46, 1.46, team);
    }
    b.box(W * 0.94, 0.17, 0.2, team, 0, G + 1.86, front);
    b.box(W * 0.95, 0.04, 0.24, steel, 0, G + 2.03, front);
    b.box(0.48, 0.23, 0.29, panel, -0.62, G + 1.81, front);
    for (const x of [-0.72, -0.52]) b.box(0.022, 0.63, 0.022, steel, x, G + 1.18, front);
    b.box(0.32, 0.13, 0.15, team, -0.62, G + 1.05, front);
    out.height = Math.max(out.height, G + 2.07);
  },
  barracks(b, { W, H, team, out }) {
    floor(b, 0, -H * 0.16, W * 0.91, H * 0.52, 0.98, team);
    floor(b, 0, -H * 0.27, W * 0.64, H * 0.27, 1.445, team);
    out.height = Math.max(out.height, 1.91);
  },
  supplyCenter(b, { W, H, G, team, out }) {
    floor(b, -W * 0.36, -H * 0.28, 0.69, 0.91, 1.54, team);
    // Ikki yuk rampasi ustidagi soyabon.
    for (const x of [-0.26, 1.22]) b.box(0.09, 0.95, 0.09, steel, x, G, 1.17);
    b.box(1.75, 0.09, 1.18, panel, 0.48, G + 0.95, 0.75);
    b.box(1.75, 0.06, 0.04, team, 0.48, G + 0.95, 1.35);
    out.height = Math.max(out.height, 2.005);
  },
};

export function vehicleDetail3D(type, hull, turret, { team, pivot }) {
  if (['builder', 'collector', 'artillery'].includes(type)) {
    hull.box(0.14, 0.035, 0.4, steel, 0.32, 0.37, 0);
    for (const side of [-1, 1]) {
      hull.box(0.09, 0.045, 0.1, type === 'builder' ? 0xff942d : glass, 0.32, 0.405, side * 0.14);
      hull.box(0.53, 0.045, 0.04, team, -0.16, 0.19, side * 0.228);
    }
  }
  if (type !== 'tank' && type !== 'special') return;
  const s = type === 'special' ? 1.12 : 0.86;
  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.155 * s;
      hull.box(0.145 * s, 0.12 * s, 0.055 * s, i % 2 ? panel : steel, x, 0.1 * s, side * 0.285 * s);
      hull.box(0.13 * s, 0.018, 0.06 * s, team, x, 0.19 * s, side * 0.285 * s);
    }
    hull.box(0.05, 0.035, 0.08, 0xffedbc, 0.39 * s, pivot[1] * 0.62, side * 0.19 * s);
  }
  turret.box(0.08, 0.12, 0.09, steel, -0.12, 0.1, 0.1);
  turret.box(0.085, 0.035, 0.08, glass, -0.12, 0.18, 0.1);
}
