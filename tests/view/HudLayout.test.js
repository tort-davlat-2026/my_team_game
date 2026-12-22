// HudLayout.test.js — interfeys qismlari bir-birini yopmasligi (egasi: Fozil): taktik xarita va qurilish paneli,
// status bardagi asbob chizig'i va uning ustidagi qiymat.
import { describe, it, expect, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { GameObjects: { Container: class {} } } }));

const { minimapOrigin } = await import('../../src/view/Minimap.js');
const { HUD, CELL_H, fitPanel } = await import('../../src/view/HUD.js');

const SIZE = 192;
const FRAME = 8;
const SIDE = 14; // ramka + sektor raqamlari
const HEAD = 20;

/** Ramka va sarlavha bilan butun xarita to'rtburchagi. */
const outer = (o) => ({ x: o.x - SIDE, y: o.y - FRAME - HEAD, w: SIZE + SIDE + FRAME, h: SIZE + 2 * FRAME + HEAD });
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** Ekran pastidagi, o'rtadagi qurilish paneli (BuildMenu.layout kabi). */
const panelAt = (width, height, h) => {
  const w = Math.min(1064, width - 8);
  return { x: Math.round((width - w) / 2), y: height - h - 10, w, h };
};

describe('taktik xarita joyi', () => {
  it.each([
    [1280, 720, 124], [1280, 720, 172], [1024, 768, 124], [1366, 768, 172], [1920, 1080, 124], [1920, 1080, 172],
  ])('%i×%i, panel %i px: panelni yopmaydi va ekrandan chiqmaydi', (width, height, h) => {
    const panel = panelAt(width, height, h);
    const box = outer(minimapOrigin(width, height, SIZE, panel));
    expect(overlap(box, panel)).toBe(false);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.w).toBeLessThanOrEqual(width);
    expect(box.y + box.h).toBeLessThanOrEqual(height);
  });

  it("keng ekranda va panelsiz (kuzatuvchi) o'ng-past burchakda qoladi", () => {
    const corner = { x: 1920 - SIZE - 18, y: 1080 - SIZE - 18 };
    expect(minimapOrigin(1920, 1080, SIZE)).toEqual(corner);
    expect(minimapOrigin(1920, 1080, SIZE, panelAt(1920, 1080, 124))).toEqual(corner);
  });
});

describe('status bar eni', () => {
  // O'yinchi paneli: 5 oddiy katak, general kuchi, soat va 5 ta tugma
  const cells = [...Array(5).fill({ w: 112, flex: true }), { w: 176, flex: true }, { w: 112, flex: false }];

  it.each([1024, 1100, 1280, 1366, 1920])('%i px: hamma tezlik tugmasi ekranda', (width) => {
    const avail = width - 16;
    const fit = fitPanel(avail, cells, 5);
    expect(fit.total).toBeLessThanOrEqual(avail);
    expect(fit.widths.every((w) => w >= 72)).toBe(true);
  });

  it("keng ekranda hech narsa kichraymaydi; onlayn o'yinda (tugmasiz) ham sig'adi", () => {
    expect(fitPanel(1904, cells, 5)).toMatchObject({ badge: 184, widths: cells.map((c) => c.w) });
    expect(fitPanel(1008, cells, 0).total).toBeLessThanOrEqual(1008);
  });
});

describe('status bar katagi', () => {
  it("asbob chizig'i qiymat yozuviga tegmaydi va katakdan chiqmaydi", () => {
    const rects = [];
    const g = new Proxy({}, { get: (_t, k) => (k === 'fillRect' ? (x, y, w, h) => rects.push({ x, y, w, h }) : () => g) });
    let valueY = 0;
    const text = (onPos = () => {}) => {
      const t = { text: '', width: 50, setScale: () => t, setText: () => t, setColor: () => t, setCrop: () => t, setVisible: () => t, setPosition: (_x, y) => { onPos(y); return t; } };
      return t;
    };
    const cells = { ability: { label: text(), value: text((y) => { valueY = y; }) } };
    HUD.prototype.drawCell.call({ g, cells }, 'ability', 0, 0, 176, CELL_H, 'Q', 'TAYYOR', '#ffffff', 1);
    const DIGITS_BOTTOM = 15; // 16px Consolas: bosh harf va raqam tagi matn tepasidan shuncha pastda
    const gaugeRects = rects.slice(-12); // gauge(): fon, o'yiq, to'ldirish va 9 bo'lak chizig'i
    expect(gaugeRects).toHaveLength(12);
    expect(Math.min(...gaugeRects.map((r) => r.y))).toBeGreaterThanOrEqual(valueY + DIGITS_BOTTOM);
    expect(Math.max(...gaugeRects.map((r) => r.y + r.h))).toBeLessThanOrEqual(CELL_H);
  });
});
