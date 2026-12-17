// Iso.js — "soxta 3D" chizish asosi (faqat ko'rinish). Oddiy Canvas 2D bilan ishlaydi, Phaser'ga bog'liq emas.
// Proyeksiya qiya (oblique): yer tekisligi xaritadagidek (yuqoridan), balandlik ekranda yuqoriga chiziladi:
//   ekran = (x, y − z × HEIGHT). Shuning uchun bino va texnikaning "oyog'i" plitkada qoladi.
// Model koordinatalari — dunyo piksellari (TILE_SIZE = 32). Yorug'lik chap-yuqori-orqadan.
// Tashqi rasm yo'q: hammasi ko'pburchaklar, tus va protsedural kir naqshi (CLAUDE.md, 3-bo'lim).

/** Uslub raqamlari (faqat ko'rinish). */
export const ISO = Object.freeze({
  HEIGHT: 0.8, // z birligi ekranda shuncha piksel yuqoriga
  AMBIENT: 0.5, // yorug'lik tushmagan yuzning yorqinligi
  DIFFUSE: 0.62, // yorug'lik qo'shadigan ulush
  SHADOW_ALPHA: 0.4,
  SHADOW_COLOR: '#14160c',
  EDGE_DARK: 0.42, // yuz chetining rangi = yuz rangi × shu
  EDGE_PX: 0.7,
  GRIME_SIZE: 64, // kir naqshi kattaligi (px)
  GRIME_DOTS: 900,
  GRIME_STAINS: 6,
});

const LIGHT = (() => {
  const v = [-0.45, -0.55, 0.7];
  const n = Math.hypot(...v);
  return v.map((a) => a / n);
})();
/** Ko'ruvchiga yo'nalish: qiya proyeksiyada (0, HEIGHT, 1) bo'ylab nuqtalar bitta joyga tushadi. */
const VIEW = [0, ISO.HEIGHT, 1];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** 0xRRGGBB → [r, g, b]. */
export function hexToRgb(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}
/** [r,g,b] × k (yorqinlik), 0..255 ga qisiladi. */
export function scaleRgb(c, k) {
  return c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
}
const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

/** Nuqtani z o'qi atrofida burish. */
export function rotZ(a, p) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2] ?? 0];
}

/** To'rtburchak asos (soat yo'nalishida, ekranda). */
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Muntazam n burchak (radius r). */
export function ngon(n, r, sx = 1, phase = Math.PI / n) {
  return Array.from({ length: n }, (_, i) => [Math.cos(phase + (i * 2 * Math.PI) / n) * r * sx, Math.sin(phase + (i * 2 * Math.PI) / n) * r]);
}

/** Kir va eskirish naqshi (bir marta, deterministik — Math.random emas). */
function makeGrime(ctx) {
  const n = document.createElement('canvas');
  n.width = n.height = ISO.GRIME_SIZE;
  const q = n.getContext('2d');
  let s = 3;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < ISO.GRIME_DOTS; i++) {
    q.fillStyle = r() < 0.5 ? `rgba(20,18,10,${0.25 * r()})` : `rgba(230,220,190,${0.16 * r()})`;
    q.fillRect(r() * ISO.GRIME_SIZE, r() * ISO.GRIME_SIZE, 1 + r() * 2, 1 + r() * 2);
  }
  for (let i = 0; i < ISO.GRIME_STAINS; i++) {
    q.fillStyle = 'rgba(60,45,25,.16)';
    q.beginPath();
    q.ellipse(r() * ISO.GRIME_SIZE, r() * ISO.GRIME_SIZE, 4 + r() * 8, 2 + r() * 4, r() * 3, 0, Math.PI * 2);
    q.fill();
  }
  return ctx.createPattern(n, 'repeat');
}

/**
 * Chizuvchi: ctx — Canvas 2D, (ox, oy) — model (0,0,0) nuqtasi canvasda, res — piksel zichligi (1 dunyo px = res).
 * Modellar quyidagilardan quriladi: prism() → part, so'ng part(), shadow().
 */
export class IsoPainter {
  constructor(ctx, ox, oy, res) {
    this.ctx = ctx;
    this.ox = ox;
    this.oy = oy;
    this.res = res;
    this.grime = makeGrime(ctx);
  }

  /** Model nuqtasi → canvas nuqtasi. */
  project(p) {
    return [this.ox + p[0] * this.res, this.oy + (p[1] - p[2] * ISO.HEIGHT) * this.res];
  }

  /**
   * Prizma: asos ko'pburchagi (lokal x,y) z0..z1 balandlikda; `ang` ga burilib, `at` ga suriladi.
   * Asos soat yo'nalishida (ekranda) berilsa, yon yuzlar normali tashqariga qaraydi.
   */
  prism(base, z0, z1, ang = 0, at = [0, 0]) {
    const pts = base.map(([x, y]) => {
      const r = rotZ(ang, [x, y, 0]);
      return [r[0] + at[0], r[1] + at[1]];
    });
    const faces = [{ n: [0, 0, 1], v: pts.map((p) => [p[0], p[1], z1]) }];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      faces.push({
        n: [(b[1] - a[1]) / len, -(b[0] - a[0]) / len, 0],
        v: [[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]],
      });
    }
    return { faces };
  }

  /**
   * Tom (qiya): asos to'rtburchak x0..x1, y0..y1, devor balandligi z0, cho'qqi z1; qiyalik y bo'ylab (tizma x bo'ylab).
   */
  gable(x0, y0, x1, y1, z0, z1, ang = 0, at = [0, 0]) {
    const m = (y0 + y1) / 2;
    const P = (x, y, z) => {
      const r = rotZ(ang, [x, y, z]);
      return [r[0] + at[0], r[1] + at[1], z];
    };
    const sideN = (sy) => {
      const h = z1 - z0;
      const d = Math.abs(m - y0);
      const len = Math.hypot(h, d);
      return rotZ(ang, [0, (sy * h) / len, d / len]);
    };
    return {
      faces: [
        { n: sideN(-1), v: [P(x0, y0, z0), P(x1, y0, z0), P(x1, m, z1), P(x0, m, z1)] },
        { n: sideN(1), v: [P(x1, y1, z0), P(x0, y1, z0), P(x0, m, z1), P(x1, m, z1)] },
        { n: rotZ(ang, [1, 0, 0]), v: [P(x1, y0, z0), P(x1, y1, z0), P(x1, m, z1)] },
        { n: rotZ(ang, [-1, 0, 0]), v: [P(x0, y1, z0), P(x0, y0, z0), P(x0, m, z1)] },
      ],
    };
  }

  /**
   * Qismni chizish: ko'rinadigan yuzlar, yorug'lik bo'yicha tus, kir naqshi, ingichka to'q chet.
   * opts: {grime:false} — kirsiz, {sidesOnly:true} — faqat yon yuzlar (davlat rangidagi halqa), {bright} — yorqinlik.
   */
  part(part, color, opts = {}) {
    const ctx = this.ctx;
    for (const f of part.faces) {
      if (dot(f.n, VIEW) <= 0.01) continue;
      if (opts.sidesOnly && f.n[2] > 0.99) continue; // halqa (chiziq): faqat yon yuzlar, tom ustini yopmaydi
      const k = (ISO.AMBIENT + ISO.DIFFUSE * Math.max(0, dot(f.n, LIGHT))) * (opts.bright ?? 1);
      ctx.beginPath();
      f.v.forEach((p, i) => {
        const [x, y] = this.project(p);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.closePath();
      const c = scaleRgb(color, k);
      ctx.fillStyle = css(c);
      ctx.fill();
      if (opts.grime !== false) {
        ctx.fillStyle = this.grime;
        ctx.fill();
      }
      ctx.lineWidth = ISO.EDGE_PX * this.res;
      ctx.strokeStyle = css(scaleRgb(c, ISO.EDGE_DARK));
      ctx.stroke();
    }
  }

  /** Yerga soya: qismlar nuqtalari yorug'lik bo'ylab yerga tushiriladi, qavariq qobiq bo'yalaydi. */
  shadow(parts) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = ISO.SHADOW_ALPHA;
    ctx.fillStyle = ISO.SHADOW_COLOR;
    for (const part of parts) {
      const pts = [];
      for (const f of part.faces) {
        for (const p of f.v) pts.push(this.project([p[0] - (p[2] * LIGHT[0]) / LIGHT[2], p[1] - (p[2] * LIGHT[1]) / LIGHT[2], 0]));
      }
      const h = convexHull(pts);
      ctx.beginPath();
      h.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.fill();
    }
    ctx.restore();
  }

  /** Model nuqtalari orqali chiziq (antenna, sim). */
  line(a, b, color, widthPx = 1) {
    const ctx = this.ctx;
    ctx.strokeStyle = color;
    ctx.lineWidth = widthPx * this.res;
    ctx.beginPath();
    ctx.moveTo(...this.project(a));
    ctx.lineTo(...this.project(b));
    ctx.stroke();
  }

  /** Yerda yoki z balandlikda tekis ko'pburchak (belgi, chiziq, maydoncha). */
  flat(points, z, fill, alpha = 1) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fill;
    ctx.beginPath();
    points.forEach(([x, y], i) => {
      const [px, py] = this.project([x, y, z]);
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** Qavariq qobiq (monoton zanjir). */
function convexHull(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const q of p) {
    while (lower.length > 1 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper = [];
  for (const q of p.reverse()) {
    while (upper.length > 1 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}
