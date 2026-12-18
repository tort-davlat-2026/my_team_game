// MilitaryUI.test.js — harbiy interfeys mavzusi (src/view/ui/military.js): ranglar, yordamchi funksiyalar,
// chizish yordamchilari chegaradan chiqmasligi va skill qoidalari (neon yo'q, shrift fayli yo'q).
import { describe, it, expect, vi } from 'vitest';

// Phaser brauzersiz yuklanmaydi: testda faqat Container sinfi kerak (MilButton undan meros oladi)
vi.mock('phaser', () => ({ default: { GameObjects: { Container: class {} } } }));

const { MIL, MIL_TEXT, stencil, shade, plate, buttonPlate, gauge, hazard, headerStrip } = await import('../../src/view/ui/military.js');

/** Soxta Graphics: har chizilgan to'rtburchakni yozib oladi. */
function fakeGraphics() {
  const rects = [];
  const g = {
    rects,
    fillStyle: () => g,
    lineStyle: () => g,
    fillRect: (x, y, w, h) => { rects.push({ x, y, w, h }); return g; },
    strokeRect: (x, y, w, h) => { rects.push({ x, y, w, h }); return g; },
    fillCircle: () => g,
    strokeCircle: () => g,
    fillTriangle: () => g,
    lineBetween: () => g,
    beginPath: () => g,
    moveTo: () => g,
    lineTo: () => g,
    closePath: () => g,
    fillPath: () => g,
    strokePath: () => g,
    fillPoints: () => g,
    slice: () => g,
  };
  return g;
}

/** Hamma to'rtburchak berilgan maydon ichidami (1 px chetga ruxsat — tashqi soya/qirra). */
function inside(rects, x, y, w, h, slack = 1) {
  return rects.every((r) => r.x >= x - slack && r.y >= y - slack && r.x + r.w <= x + w + slack && r.y + r.h <= y + h + slack);
}

describe('harbiy UI mavzusi', () => {
  it('stencil — katta harf, shade — rangni qoraytiradi/yoritadi va 0..255 da qoladi', () => {
    expect(stencil("O'yin")).toBe("O'YIN");
    expect(shade(0x808080, 0.5)).toBe(0x404040);
    expect(shade(0xffffff, 2)).toBe(0xffffff);
    expect(shade(0x102030, 0)).toBe(0);
  });

  it('ranglar xira harbiy: neon (juda to\'yingan va juda yorqin) rang yo\'q', () => {
    for (const [name, c] of Object.entries(MIL)) {
      if (typeof c !== 'number' || c > 0xffffff || !/^[A-Z_]+$/.test(name) || name.endsWith('_R')) continue;
      const r = (c >> 16) & 255;
      const g = (c >> 8) & 255;
      const b = c & 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      // neon = to'yinganlik ~1 va yorqinlik ~1 birga
      expect(sat > 0.9 && max > 230, `${name} neon`).toBe(false);
    }
  });

  it('shriftlar faqat tizim shriftlari (fayl yuklanmaydi, zaxira oilasi bor)', () => {
    for (const f of [MIL.FONT_HEAD, MIL.FONT_TEXT, MIL.FONT_MONO]) {
      expect(f).not.toMatch(/url\(|\.woff|\.ttf|\.otf/);
      expect(f).toMatch(/(sans-serif|monospace)$/);
    }
    for (const style of Object.values(MIL_TEXT)) expect(typeof style.fontFamily).toBe('string');
  });

  it('plate, buttonPlate, headerStrip, hazard, gauge o\'z maydonidan chiqmaydi', () => {
    const cases = [
      (g) => plate(g, 10, 20, 200, 120, { texture: true, hazardTop: true, accent: MIL.AMBER }),
      (g) => headerStrip(g, 10, 20, 200, 18),
      (g) => hazard(g, 10, 20, 200, 8),
    ];
    for (const draw of cases) {
      const g = fakeGraphics();
      draw(g);
      expect(g.rects.length).toBeGreaterThan(0);
      expect(inside(g.rects, 10, 20, 200, 120)).toBe(true);
    }
    for (const state of ['normal', 'hover', 'active', 'disabled', 'tool']) {
      const g = fakeGraphics();
      buttonPlate(g, 5, 5, 96, 42, state, MIL.AMBER);
      expect(inside(g.rects, 5, 5, 96, 42), state).toBe(true);
    }
    for (const ratio of [-1, 0, 0.35, 1, 3]) {
      const g = fakeGraphics();
      gauge(g, 0, 0, 100, 6, ratio);
      expect(inside(g.rects, 0, 0, 100, 6), `ratio ${ratio}`).toBe(true);
    }
  });
});
