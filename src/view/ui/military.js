// military.js — interfeysning yagona harbiy uslubi (o'qituvchi qarori 2026-12-17; skill oyin-dizayni, 17-bo'lim).
// Hamma panel, tugma, menyu shu yerdagi rang, shrift va chizish yordamchilaridan foydalanadi — o'yin bir xil ko'rinsin.
// Shrift fayllari yo'q (CLAUDE.md): faqat tizim shriftlari, bo'lmasa keyingisi.
import Phaser from 'phaser';

/** Uslub raqamlari: rang (son — Graphics, matn — CSS), shrift, o'lcham. */
export const MIL = Object.freeze({
  // Shriftlar: sarlavha — tor, qalin (shablon yozuvi kabi); matn — DIN uslubidagi; raqamlar — teng enli
  FONT_HEAD: 'Impact, Haettenschweiler, "Arial Narrow Bold", "Arial Black", sans-serif',
  FONT_TEXT: 'Bahnschrift, "DIN Alternate", "Segoe UI", "Arial Narrow", sans-serif',
  FONT_MONO: 'Consolas, "Lucida Console", "Courier New", monospace',
  // Metall va mato ranglari
  STEEL_DARK: 0x12150f,
  STEEL: 0x1f241b,
  OLIVE_DARK: 0x283020,
  OLIVE: 0x3a4529,
  OLIVE_LIGHT: 0x56653a,
  KHAKI: 0x8c8458,
  EDGE_LIGHT: 0x8a9566,
  EDGE_DARK: 0x070906,
  RIVET: 0x9a9c86,
  RIVET_DARK: 0x24261e,
  AMBER: 0xe0a526,
  AMBER_DARK: 0x7d5a12,
  HAZARD_DARK: 0x17170f,
  RED: 0xc2412d,
  GREEN: 0x7fae4a,
  GRID: 0x9fb07a,
  // Matn ranglari (CSS)
  TEXT: '#e6dfc2',
  TEXT_DIM: '#9d9b80',
  TEXT_AMBER: '#f2bb3c',
  TEXT_RED: '#ff8f72',
  TEXT_GREEN: '#b2dc82',
  TEXT_DARK: '#15180f',
  // O'lchamlar
  RIVET_R: 2.2,
  RIVET_INSET: 5,
  HAZARD_H: 5,
  HAZARD_STEP: 10,
  BRACKET: 9,
  PANEL_ALPHA: 0.93,
});

/** Tayyor matn uslublari (Phaser text style). */
export const MIL_TEXT = Object.freeze({
  TITLE: { fontFamily: MIL.FONT_HEAD, fontSize: '64px', color: MIL.TEXT, stroke: '#0b0d08', strokeThickness: 6 },
  HEAD: { fontFamily: MIL.FONT_HEAD, fontSize: '18px', color: MIL.TEXT_AMBER },
  LABEL: { fontFamily: MIL.FONT_TEXT, fontSize: '12px', color: MIL.TEXT_DIM },
  BODY: { fontFamily: MIL.FONT_TEXT, fontSize: '14px', color: MIL.TEXT },
  MONO: { fontFamily: MIL.FONT_MONO, fontSize: '14px', color: MIL.TEXT },
  BTN: { fontFamily: MIL.FONT_HEAD, fontSize: '18px', color: MIL.TEXT },
  SMALL_BTN: { fontFamily: MIL.FONT_TEXT, fontSize: '12px', color: MIL.TEXT, align: 'center' },
});

/** Matnni harbiy yozuvga: katta harf (o'zbekcha tutuq belgisi saqlanadi). */
export const stencil = (s) => String(s).toUpperCase();

/** Rangni yorituvchi/qoraytiruvchi (k > 1 — och). */
export function shade(color, k) {
  const r = Math.min(255, Math.round(((color >> 16) & 255) * k));
  const g = Math.min(255, Math.round(((color >> 8) & 255) * k));
  const b = Math.min(255, Math.round((color & 255) * k));
  return (r << 16) | (g << 8) | b;
}

/** Bitta parchin (bolt): soya, gardish, yaltirash. */
export function rivet(g, x, y, r = MIL.RIVET_R) {
  g.fillStyle(MIL.RIVET_DARK, 1);
  g.fillCircle(x + 0.6, y + 0.8, r + 0.5);
  g.fillStyle(MIL.RIVET, 1);
  g.fillCircle(x, y, r);
  g.fillStyle(0xffffff, 0.45);
  g.fillCircle(x - r * 0.35, y - r * 0.35, r * 0.4);
}

/**
 * Ogohlantirish chizig'i (sariq-qora qiya yo'llar) — to'rtburchak ichida.
 * Qiya yo'l chetdan chiqmasligi uchun nuqtalar to'rtburchakka qisiladi.
 */
export function hazard(g, x, y, w, h, step = MIL.HAZARD_STEP, alpha = 1) {
  g.fillStyle(MIL.HAZARD_DARK, alpha);
  g.fillRect(x, y, w, h);
  g.fillStyle(MIL.AMBER, alpha);
  const clampX = (v) => Math.max(x, Math.min(x + w, v));
  for (let sx = x - h; sx < x + w; sx += step) {
    const pts = [
      { x: clampX(sx), y: y + h },
      { x: clampX(sx + h), y },
      { x: clampX(sx + h + step / 2), y },
      { x: clampX(sx + step / 2), y: y + h },
    ];
    if (pts[0].x === pts[3].x && pts[1].x === pts[2].x) continue;
    g.fillPoints(pts, true);
  }
}

/** Burchak qavslari (nishon ramkasi kabi). */
export function brackets(g, x, y, w, h, color = MIL.AMBER, len = MIL.BRACKET, width = 2, alpha = 1) {
  g.lineStyle(width, color, alpha);
  const L = Math.min(len, w / 3, h / 3);
  g.beginPath();
  g.moveTo(x, y + L); g.lineTo(x, y); g.lineTo(x + L, y);
  g.moveTo(x + w - L, y); g.lineTo(x + w, y); g.lineTo(x + w, y + L);
  g.moveTo(x + w, y + h - L); g.lineTo(x + w, y + h); g.lineTo(x + w - L, y + h);
  g.moveTo(x + L, y + h); g.lineTo(x, y + h); g.lineTo(x, y + h - L);
  g.strokePath();
}

/**
 * Metall plita: qora gardish, asosiy rang, qiya yorug'lik (chap-yuqori och, o'ng-past to'q — quyosh qoidasi),
 * ixtiyoriy: cho'tkalangan metall chiziqlari, burchak parchinlari, tepada ogohlantirish chizig'i, burchak qavslari.
 */
export function plate(g, x, y, w, h, opts = {}) {
  const {
    fill = MIL.OLIVE_DARK, alpha = MIL.PANEL_ALPHA, rivets = true, bevel = true, texture = false,
    hazardTop = false, bracket = null, accent = null,
  } = opts;
  g.fillStyle(MIL.EDGE_DARK, Math.min(1, alpha + 0.05));
  g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(fill, alpha);
  g.fillRect(x, y, w, h);
  if (texture) {
    // Cho'tkalangan metall: ingichka, deyarli ko'rinmas gorizontal chiziqlar
    for (let yy = y + 2; yy < y + h - 1; yy += 3) {
      g.fillStyle(yy % 2 ? 0xffffff : 0x000000, 0.025);
      g.fillRect(x + 1, yy, w - 2, 1);
    }
  }
  if (bevel) {
    g.fillStyle(MIL.EDGE_LIGHT, 0.35);
    g.fillRect(x, y, w, 1);
    g.fillRect(x, y, 1, h);
    g.fillStyle(0x000000, 0.45);
    g.fillRect(x, y + h - 1, w, 1);
    g.fillRect(x + w - 1, y, 1, h);
  }
  if (accent !== null) {
    // Chapda davlat/holat rangi chizig'i
    g.fillStyle(accent, 1);
    g.fillRect(x + 1, y + 1, 4, h - 2);
  }
  if (hazardTop) hazard(g, x + 1, y + 1, w - 2, MIL.HAZARD_H, MIL.HAZARD_STEP, 0.95);
  if (rivets && w > 30 && h > 22) {
    const i = MIL.RIVET_INSET;
    const top = hazardTop ? y + MIL.HAZARD_H + i : y + i;
    rivet(g, x + i, top);
    rivet(g, x + w - i, top);
    rivet(g, x + i, y + h - i);
    rivet(g, x + w - i, y + h - i);
  }
  if (bracket !== null) brackets(g, x - 3, y - 3, w + 6, h + 6, bracket);
}

/**
 * Kichik tugma plitasi (panel ichidagi): holat — 'normal' | 'hover' | 'active' | 'disabled' | 'tool'.
 * Faol — sariq gardish va ichki yorug'lik (tanlangan rejim), yopiq — xira.
 */
export function buttonPlate(g, x, y, w, h, state = 'normal', accent = null) {
  const fills = {
    normal: MIL.OLIVE, hover: MIL.OLIVE_LIGHT, active: MIL.AMBER_DARK, disabled: MIL.STEEL, tool: MIL.STEEL,
  };
  const alpha = state === 'disabled' ? 0.75 : 1;
  g.fillStyle(MIL.EDGE_DARK, 1);
  g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(fills[state] ?? MIL.OLIVE, alpha);
  g.fillRect(x, y, w, h);
  // Yuqori yarmi biroz och — bo'rtiq plita
  g.fillStyle(0xffffff, state === 'disabled' ? 0.02 : 0.06);
  g.fillRect(x, y, w, Math.floor(h / 2));
  g.fillStyle(MIL.EDGE_LIGHT, state === 'disabled' ? 0.15 : 0.4);
  g.fillRect(x, y, w, 1);
  g.fillRect(x, y, 1, h);
  g.fillStyle(0x000000, 0.5);
  g.fillRect(x, y + h - 1, w, 1);
  g.fillRect(x + w - 1, y, 1, h);
  if (accent !== null) {
    g.fillStyle(accent, state === 'disabled' ? 0.4 : 1);
    g.fillRect(x + 1, y + h - 4, w - 2, 3);
  }
  if (state === 'active') {
    g.lineStyle(2, MIL.AMBER, 1);
    g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }
}

/** Sarlavha tasmasi: qora yo'l + sariq yozuv + chapda sariq kvadratcha (panel nomi). */
export function headerStrip(g, x, y, w, h = 18) {
  g.fillStyle(MIL.STEEL_DARK, 0.95);
  g.fillRect(x, y, w, h);
  g.fillStyle(MIL.AMBER, 1);
  g.fillRect(x + 4, y + h / 2 - 3, 6, 6);
  g.fillStyle(MIL.AMBER, 0.6);
  g.fillRect(x, y + h - 1, w, 1);
}

/** Jon/progress chizig'i (segmentli, harbiy asbob kabi). */
export function gauge(g, x, y, w, h, ratio, color = MIL.GREEN, segments = 10) {
  g.fillStyle(MIL.EDGE_DARK, 1);
  g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(MIL.STEEL_DARK, 1);
  g.fillRect(x, y, w, h);
  const r = Math.max(0, Math.min(1, ratio));
  g.fillStyle(color, 1);
  g.fillRect(x, y, Math.round(w * r), h);
  g.fillStyle(MIL.EDGE_DARK, 0.9);
  for (let i = 1; i < segments; i++) g.fillRect(Math.round(x + (w * i) / segments), y, 1, h);
}

// ---------------------------------------------------------------------------
// Sahna tugmasi (menyu, natija): Container = plita + yozuv, holatlar bilan
// ---------------------------------------------------------------------------

export class MilButton extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x — markaz
   * @param {number} y — markaz
   * @param {string} label
   * @param {() => void} onClick
   * @param {{w?:number, h?:number, accent?:number|null, size?:string, sub?:string}} [opts]
   */
  constructor(scene, x, y, label, onClick, opts = {}) {
    super(scene, x, y);
    const { w = 220, h = 48, accent = null, size = '20px', sub = null } = opts;
    this.w = w;
    this.h = h;
    this.accent = accent;
    this.selected = false; // tanlangan (masalan, qiyinlik). 'active' — Phaser'ning o'z xossasi, band qilinmaydi
    this.hover = false;
    this.g = scene.add.graphics();
    this.label = scene.add.text(accent !== null ? 6 : 0, sub ? -7 : 0, stencil(label), { ...MIL_TEXT.BTN, fontSize: size }).setOrigin(0.5);
    this.add([this.g, this.label]);
    if (sub) {
      this.sub = scene.add.text(accent !== null ? 6 : 0, 12, sub, { ...MIL_TEXT.LABEL, fontSize: '11px' }).setOrigin(0.5);
      this.add(this.sub);
    }
    this.setSize(w, h);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerover', () => { this.hover = true; this.redraw(); });
    this.on('pointerout', () => { this.hover = false; this.redraw(); });
    this.on('pointerdown', () => onClick());
    this.redraw();
    scene.add.existing(this);
  }

  setSelected(on) {
    this.selected = on;
    this.redraw();
    return this;
  }

  redraw() {
    const g = this.g;
    g.clear();
    const x = -this.w / 2;
    const y = -this.h / 2;
    let state = 'normal';
    if (this.hover) state = 'hover';
    if (this.selected) state = 'active';
    buttonPlate(g, x, y, this.w, this.h, state);
    if (this.accent !== null) {
      g.fillStyle(this.accent, 1);
      g.fillRect(x + 1, y + 1, 8, this.h - 2);
      g.fillStyle(0x000000, 0.3);
      g.fillRect(x + 8, y + 1, 1, this.h - 2);
    }
    if (this.hover || this.selected) brackets(g, x - 4, y - 4, this.w + 8, this.h + 8, MIL.AMBER, 8, 2);
    this.label.setColor(this.selected ? '#fff3cf' : MIL.TEXT);
  }
}

// ---------------------------------------------------------------------------
// Taktik xarita foni (menyu va natija sahnasi): kamuflyaj dog'lari, relyef chiziqlari, koordinata to'ri
// ---------------------------------------------------------------------------

/** Butun sonli xesh → 0..1 (fon "tasodifi" har ochilishda bir xil). */
function rand01(i) {
  let h = (i * 374761393) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Fon teksturasi: bir marta canvas'ga chiziladi (key 'mil-backdrop-WxH'), keyin rasm sifatida qo'yiladi.
 * @returns {Phaser.GameObjects.Image}
 */
export function tacticalBackdrop(scene, width, height) {
  const key = `mil-backdrop-${width}x${height}`;
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, width, height);
    const c = tex.getContext();
    // Asos: to'q zaytun
    c.fillStyle = '#1b2116';
    c.fillRect(0, 0, width, height);
    // Kamuflyaj dog'lari (yumshoq, uch rangda)
    const camo = ['rgba(52,63,38,0.55)', 'rgba(36,44,28,0.6)', 'rgba(78,74,48,0.35)'];
    for (let i = 0; i < 70; i++) {
      const cx = rand01(i * 7 + 1) * width;
      const cy = rand01(i * 7 + 2) * height;
      const r = 40 + rand01(i * 7 + 3) * 140;
      c.fillStyle = camo[i % camo.length];
      // Silliq dog': nuqtalar orasidan o'rta nuqtalar orqali egri chiziq
      const pts = [];
      for (let k = 0; k < 10; k++) {
        const t = (k / 10) * Math.PI * 2;
        const rr = r * (0.6 + 0.4 * rand01(i * 31 + k));
        pts.push([cx + Math.cos(t) * rr * 1.3, cy + Math.sin(t) * rr]);
      }
      const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      c.beginPath();
      const start = mid(pts[9], pts[0]);
      c.moveTo(start[0], start[1]);
      for (let k = 0; k < 10; k++) {
        const m = mid(pts[k], pts[(k + 1) % 10]);
        c.quadraticCurveTo(pts[k][0], pts[k][1], m[0], m[1]);
      }
      c.closePath();
      c.fill();
    }
    // Relyef (gorizontal) chiziqlari: bir necha "tepalik" atrofida notekis halqalar
    c.lineWidth = 1;
    for (let hIdx = 0; hIdx < 7; hIdx++) {
      const hx = rand01(hIdx * 13 + 100) * width;
      const hy = rand01(hIdx * 13 + 101) * height;
      const rings = 5 + Math.floor(rand01(hIdx * 13 + 102) * 6);
      for (let k = 1; k <= rings; k++) {
        c.strokeStyle = k % 5 === 0 ? 'rgba(200,190,140,0.20)' : 'rgba(200,190,140,0.09)';
        c.beginPath();
        const base = k * 26;
        for (let a = 0; a <= 48; a++) {
          const t = (a / 48) * Math.PI * 2;
          const wob = Math.sin(t * 3 + hIdx) * 0.12 + Math.sin(t * 5 + k * 0.7) * 0.07;
          const px = hx + Math.cos(t) * base * (1 + wob) * 1.25;
          const py = hy + Math.sin(t) * base * (1 + wob);
          if (a === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        c.closePath();
        c.stroke();
      }
    }
    // Koordinata to'ri va kvadrat belgilari (A1, B2 ...)
    const cell = 96;
    c.strokeStyle = 'rgba(159,176,122,0.13)';
    for (let x = 0; x <= width; x += cell) {
      c.beginPath(); c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, height); c.stroke();
    }
    for (let y = 0; y <= height; y += cell) {
      c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(width, y + 0.5); c.stroke();
    }
    c.fillStyle = 'rgba(200,205,160,0.28)';
    c.font = '11px Consolas, monospace';
    for (let gx = 0; gx * cell < width; gx++) {
      for (let gy = 0; gy * cell < height; gy++) {
        c.fillText(`${String.fromCharCode(65 + (gx % 26))}${gy + 1}`, gx * cell + 4, gy * cell + 13);
      }
    }
    // Chekka qorong'ilashuvi (vinyetka) — ko'z markazga tushsin
    const grad = c.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.25, width / 2, height / 2, Math.max(width, height) * 0.75);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.72)');
    c.fillStyle = grad;
    c.fillRect(0, 0, width, height);
    tex.refresh();
  }
  return scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(-10);
}

/** Radar supurgichi: fon ustida sekin aylanadigan yashil-sariq nur (faqat bezak). */
export function radarSweep(scene, x, y, r) {
  const g = scene.add.graphics().setDepth(-5);
  g.lineStyle(1, MIL.GRID, 0.18);
  for (let k = 1; k <= 4; k++) g.strokeCircle(0, 0, (r * k) / 4);
  g.lineBetween(-r, 0, r, 0);
  g.lineBetween(0, -r, 0, r);
  const beam = scene.add.graphics().setDepth(-5);
  for (let i = 0; i < 24; i++) {
    beam.fillStyle(MIL.GRID, 0.11 * (1 - i / 24));
    beam.slice(0, 0, r, Phaser.Math.DegToRad(-i * 1.5 - 1.5), Phaser.Math.DegToRad(-i * 1.5), false);
    beam.fillPath();
  }
  g.setPosition(x, y);
  beam.setPosition(x, y);
  scene.tweens.add({ targets: beam, angle: 360, duration: 6000, repeat: -1 });
  return { ring: g, beam };
}
