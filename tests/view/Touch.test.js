// Touch.test.js — sensorli ekran (telefon, planshet): ekranga moslash, imo-ishoralar va tugmalar
// (egasi: o'qituvchi, 2026-12-21; qonun 04, 16-band).
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('phaser', () => ({ default: { GameObjects: { Container: class {} } } }));

const { uiScale, isTouchDevice, renderPixelRatio } = await import('../../src/view/screen.js');
const { pinchStep, tapIntent, TouchControls } = await import('../../src/view/TouchControls.js');
const { SCREEN, TOUCH } = await import('../../src/sim/core/constants.js');
const { COMMANDS } = await import('../../src/sim/core/Commands.js');

/** Soxta brauzer oynasi: matchMedia natijalari va URL. */
const fakeWindow = ({ coarse = false, hover = true, touchPoints = 0, search = '', dpr = 1 } = {}) => ({
  location: { search },
  navigator: { maxTouchPoints: touchPoints },
  devicePixelRatio: dpr,
  matchMedia: (q) => ({ matches: q.includes('coarse') ? coarse : q.includes('hover') ? hover : false }),
});

describe('ekranga moslash (screen.js)', () => {
  it("katta ekranda masshtab 1, kichigida mutanosib kichrayadi", () => {
    expect(uiScale(1920, 1080)).toBe(1);
    expect(uiScale(844, 390)).toBe(1);
    expect(uiScale(568, 320)).toBeCloseTo(Math.min(568 / SCREEN.MIN_W, 320 / SCREEN.MIN_H));
    // Mantiqiy o'lcham hech qachon eng kichik chegaradan kichik bo'lmaydi
    for (const [w, h] of [[568, 320], [480, 300], [360, 640], [640, 360]]) {
      const s = uiScale(w, h);
      expect(w / s).toBeGreaterThanOrEqual(SCREEN.MIN_W - 1e-6);
      expect(h / s).toBeGreaterThanOrEqual(SCREEN.MIN_H - 1e-6);
    }
    expect(uiScale(0, 0)).toBe(1);
  });

  it('menyu uchun alohida chegara', () => {
    expect(uiScale(844, 390, SCREEN.MENU_MIN_W, SCREEN.MENU_MIN_H)).toBeCloseTo(390 / SCREEN.MENU_MIN_H);
  });

  it('sensorli qurilmani aniqlaydi; ?touch= bilan majburlash mumkin', () => {
    expect(isTouchDevice(fakeWindow({ coarse: true }))).toBe(true);
    expect(isTouchDevice(fakeWindow())).toBe(false);
    expect(isTouchDevice(fakeWindow({ touchPoints: 5, hover: true }))).toBe(false); // sensorli noutbuk — sichqoncha asosiy
    expect(isTouchDevice(fakeWindow({ touchPoints: 5, hover: false }))).toBe(true);
    expect(isTouchDevice(fakeWindow({ search: '?touch=1' }))).toBe(true);
    expect(isTouchDevice(fakeWindow({ coarse: true, search: '?touch=0' }))).toBe(false);
    expect(isTouchDevice(undefined)).toBe(false);
  });

  it('3D aniqligi telefonda cheklanadi', () => {
    expect(renderPixelRatio(fakeWindow({ coarse: true, dpr: 3 }))).toBe(SCREEN.MOBILE_PIXEL_RATIO);
    expect(renderPixelRatio(fakeWindow({ dpr: 3 }))).toBe(SCREEN.DESKTOP_PIXEL_RATIO);
    expect(renderPixelRatio(fakeWindow({ dpr: 1 }))).toBe(1);
  });
});

describe('ikki barmoq (pinchStep)', () => {
  const P = (x, y) => ({ x, y });
  it("cho'zish — zoom nisbati, o'rta nuqta", () => {
    const s = pinchStep(P(100, 100), P(200, 100), P(50, 100), P(250, 100));
    expect(s.ratio).toBeCloseTo(2);
    expect(s.rotation).toBeCloseTo(0);
    expect(s.mid0).toEqual(P(150, 100));
    expect(s.mid1).toEqual(P(150, 100));
  });
  it('soat mili bo\'yicha burish — musbat, -π..π oralig\'ida', () => {
    const s = pinchStep(P(0, 0), P(100, 0), P(0, 0), P(0, 100)); // ekranda y pastga — soat mili
    expect(s.rotation).toBeCloseTo(Math.PI / 2);
    const back = pinchStep(P(0, 0), P(-100, 1), P(0, 0), P(-100, -1)); // π chegarasidan o'tadi
    expect(Math.abs(back.rotation)).toBeLessThan(0.1);
  });
  it('ikki barmoq birga siljisa — faqat surish', () => {
    const s = pinchStep(P(100, 100), P(200, 100), P(130, 140), P(230, 140));
    expect(s.ratio).toBeCloseTo(1);
    expect(s.mid1).toEqual(P(180, 140));
  });
  it("barmoqlar ustma-ust bo'lsa zoom o'zgarmaydi", () => {
    expect(pinchStep(P(5, 5), P(5, 5), P(5, 5), P(9, 9)).ratio).toBe(1);
  });
});

describe('bosish nima qiladi (tapIntent)', () => {
  it.each([
    [{ armed: 'ability', ownUnit: true }, 'armed'],
    [{ ownUnit: true, hasSelection: true }, 'select'],
    [{ ownBuilding: true, hasSelection: true, canRepair: true }, 'repair'],
    [{ ownBuilding: true, hasSelection: true }, 'inspect'],
    [{ ownBuilding: true }, 'inspect'],
    [{ hasSelection: true }, 'command'],
    [{}, 'clear'],
  ])('%j → %s', (input, expected) => {
    expect(tapIntent(input)).toBe(expected);
  });
});

// ---------- TouchControls: soxta sahna bilan imo-ishoralar ----------

/** Phaser obyektlarining kerakli qismi. */
const gfx = () => {
  const o = {};
  for (const k of ['clear', 'fillStyle', 'fillRect', 'lineStyle', 'strokeRect', 'lineBetween']) o[k] = () => o;
  o.setDepth = () => o;
  o.destroy = () => {};
  return o;
};
const txt = () => {
  const o = { text: '' };
  for (const k of ['setOrigin', 'setDepth', 'setVisible', 'setPosition', 'setColor']) o[k] = () => o;
  o.setText = (t) => { o.text = t; return o; };
  o.destroy = () => {};
  return o;
};

function makeScene({ selected = [], entities = [] } = {}) {
  const listeners = {};
  const world = {
    entities: new Map(entities.map((e) => [e.id, e])),
    countries: { usa: { id: 'usa', alive: true } },
    superweapons: [],
  };
  const camera = {
    worldZoom: 1,
    panBy: vi.fn(),
    zoomAt: vi.fn(),
    rotateBy: vi.fn(),
    toWorld: (x, y) => ({ x, y }),
  };
  const selection = {
    selectedIds: [...selected],
    drag: null,
    toWorld: (x, y) => ({ x, y }),
    entityAt: (x, y, f) => [...world.entities.values()].find((e) => e.kind === 'unit' && Math.hypot(e.x - x, e.y - y) < 10 && f(e)) ?? null,
    ownBuildingAt: () => null,
    clickSelect: vi.fn(),
    rightClick: vi.fn(),
    repairClick: vi.fn(),
    inspect: vi.fn(),
    clear: vi.fn(),
    boxSelect: vi.fn(),
    selectSameType: vi.fn(),
    selectAllOnScreen: vi.fn(),
    abilityAt: vi.fn(),
    attackMove: vi.fn(),
    guardAt: vi.fn(),
    forceFireAt: vi.fn(),
    rallyClick: vi.fn(),
    stop: vi.fn(),
    hunt: vi.fn(),
  };
  const scene = {
    scale: { width: 1280, height: 720 },
    add: { graphics: gfx, text: txt },
    input: { on: (ev, fn) => { listeners[ev] = fn; }, off: () => {} },
    selection,
    buildMenu: { mode: null, panelContains: () => false, cancelMode: vi.fn(), placeAtAnchor: vi.fn() },
    uiModules: [],
  };
  const ctx = { sim: { world }, countryId: 'usa', camera, uiLayer: { add: () => {} } };
  const tc = new TouchControls(scene, ctx);
  tc.seenTouch = true;
  scene.uiModules.push(tc);
  return { tc, scene, selection, camera, listeners };
}

/** Barmoq hodisasi. */
const touch = (id, x, y) => ({ id, x, y, wasTouch: true });

describe('TouchControls', () => {
  let clock;
  beforeEach(() => {
    clock = 0;
    vi.spyOn(globalThis.performance, 'now').mockImplementation(() => clock);
  });

  it("bosish: tanlov bor — buyruq (o'ng tugma bilan bir xil); tanlov yo'q — tozalash", () => {
    const a = makeScene({ selected: [7] });
    a.tc.pointerDown(touch(1, 600, 300));
    a.tc.pointerUp(touch(1, 602, 301));
    expect(a.selection.rightClick).toHaveBeenCalledOnce();
    const b = makeScene();
    b.tc.pointerDown(touch(1, 600, 300));
    b.tc.pointerUp(touch(1, 600, 300));
    expect(b.selection.clear).toHaveBeenCalledOnce();
    expect(b.selection.rightClick).not.toHaveBeenCalled();
  });

  it("o'z birligini bosish — tanlash", () => {
    const { tc, selection } = makeScene({ selected: [7], entities: [{ id: 3, kind: 'unit', owner: 'usa', x: 600, y: 300 }] });
    tc.pointerDown(touch(1, 600, 300));
    tc.pointerUp(touch(1, 600, 300));
    expect(selection.clickSelect).toHaveBeenCalledOnce();
    expect(selection.rightClick).not.toHaveBeenCalled();
  });

  it('bir barmoq sudrash — kamera suriladi, buyruq berilmaydi', () => {
    const { tc, selection, camera } = makeScene({ selected: [7] });
    tc.pointerDown(touch(1, 600, 300));
    tc.pointerMove(touch(1, 600 + TOUCH.TAP_MOVE_PX + 5, 300));
    tc.pointerMove(touch(1, 700, 320));
    tc.pointerUp(touch(1, 700, 320));
    expect(camera.panBy).toHaveBeenCalledTimes(2);
    expect(camera.panBy).toHaveBeenLastCalledWith(600 + TOUCH.TAP_MOVE_PX + 5, 300, 700, 320);
    expect(selection.rightClick).not.toHaveBeenCalled();
  });

  it("ikki barmoq — zoom; keyin qolgan barmoq bosish bo'lmaydi", () => {
    const { tc, selection, camera } = makeScene({ selected: [7] });
    tc.pointerDown(touch(1, 500, 300));
    tc.pointerDown(touch(2, 600, 300));
    tc.pointerMove(touch(2, 700, 300)); // masofa 100 → 200
    expect(camera.zoomAt).toHaveBeenCalledWith(2, 600, 300);
    tc.pointerUp(touch(2, 700, 300));
    tc.pointerUp(touch(1, 500, 300));
    expect(selection.rightClick).not.toHaveBeenCalled();
    expect(tc.mode).toBe('idle');
  });

  it('bosib turish + sudrash — ramka bilan tanlash', () => {
    const { tc, selection } = makeScene();
    tc.pointerDown(touch(1, 300, 200));
    clock = TOUCH.LONG_PRESS_MS + 1;
    tc.update(0, 16);
    expect(tc.mode).toBe('box');
    tc.pointerMove(touch(1, 500, 400));
    tc.pointerUp(touch(1, 500, 400));
    expect(selection.boxSelect).toHaveBeenCalledWith({ sx: 300, sy: 200, ex: 500, ey: 400 }, false);
    expect(selection.drag).toBe(null);
  });

  it("bosib turib qo'yib yuborilsa (ramka yo'q) — tanlov o'zgarmaydi", () => {
    const { tc, selection } = makeScene({ selected: [7] });
    tc.pointerDown(touch(1, 300, 200));
    clock = TOUCH.LONG_PRESS_MS + 1;
    tc.update(0, 16);
    tc.pointerUp(touch(1, 302, 201));
    expect(selection.boxSelect).not.toHaveBeenCalled();
    expect(selection.rightClick).not.toHaveBeenCalled();
  });

  it("birlik ustida bosib turish — ekrandagi shu turdagi hammasi", () => {
    const unit = { id: 3, kind: 'unit', owner: 'usa', x: 300, y: 200, type: 'tank' };
    const { tc, selection } = makeScene({ entities: [unit] });
    tc.pointerDown(touch(1, 300, 200));
    clock = TOUCH.LONG_PRESS_MS + 1;
    tc.update(0, 16);
    expect(selection.selectSameType).toHaveBeenCalledWith(unit, false);
    tc.pointerUp(touch(1, 300, 200));
    expect(selection.clickSelect).not.toHaveBeenCalled();
  });

  it('tugma (Kuch) → keyingi bosish nishon: ABILITY', () => {
    const { tc, selection } = makeScene();
    tc.layout();
    const btn = tc.buttons.find((b) => b.label === 'Kuch');
    expect(btn.visible).toBe(true);
    tc.pointerDown(touch(1, btn.x + 5, btn.y + 5));
    tc.pointerUp(touch(1, btn.x + 5, btn.y + 5));
    expect(tc.armed).toBe('ability');
    expect(selection.clear).not.toHaveBeenCalled(); // tugma bosilishi xaritaga o'tmaydi
    tc.pointerDown(touch(1, 640, 200));
    tc.pointerUp(touch(1, 640, 200));
    expect(selection.abilityAt).toHaveBeenCalledWith(expect.objectContaining({ x: 640, y: 200 }), COMMANDS.ABILITY);
    expect(tc.armed).toBe(null);
  });

  it("Navbat tugmasi Shift o'rnida (mods), tanlovga qarab pastki tugmalar chiqadi", () => {
    const fighter = { id: 7, kind: 'unit', owner: 'usa', x: 0, y: 0, damage: 10, type: 'tank' };
    const { tc } = makeScene({ selected: [7], entities: [fighter] });
    tc.toggleMod('SHIFT');
    expect(tc.mods.has('SHIFT')).toBe(true);
    tc.layout();
    const shown = tc.buttons.filter((b) => b.visible).map((b) => b.label);
    expect(shown).toEqual(expect.arrayContaining(["To'xta", 'Hujum', "Qo'riq", 'Ov', 'Otish', 'Tozalash']));
    expect(shown).not.toContain('Qurish');
    // Tugmalar bir-birini yopmaydi va ekrandan chiqmaydi
    const vis = tc.buttons.filter((b) => b.visible);
    for (const b of vis) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(1280);
      for (const c of vis) {
        if (b === c) continue;
        expect(b.x < c.x + c.w && c.x < b.x + b.w && b.y < c.y + c.h && c.y < b.y + b.h).toBe(false);
      }
    }
  });

  it("kompyuterda (barmoq tegmagan) tugmalar ko'rinmaydi, sichqoncha hodisasini o'qimaydi", () => {
    const { tc, selection } = makeScene({ selected: [7] });
    tc.seenTouch = false;
    tc.layout();
    expect(tc.buttons.some((b) => b.visible)).toBe(false);
    tc.pointerDown({ id: 0, x: 10, y: 10, wasTouch: false });
    tc.pointerUp({ id: 0, x: 10, y: 10, wasTouch: false });
    expect(selection.rightClick).not.toHaveBeenCalled();
    expect(tc.touchCount).toBe(0);
  });
});
