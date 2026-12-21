// screen.js — ekran: o'lchamga moslash, sensorli qurilmani aniqlash, to'liq ekran (egasi: o'qituvchi, 2026-12-21).
// Qonun 04, 16-band. Faqat ko'rinish: simulyatsiyaga tegmaydi.
import { SCREEN } from '../sim/core/constants.js';

/** Interfeys masshtabi: kichik ekranda < 1 (hamma narsa mutanosib kichrayadi), katta ekranda 1. */
export function uiScale(width, height, minW = SCREEN.MIN_W, minH = SCREEN.MIN_H) {
  if (!(width > 0) || !(height > 0)) return 1;
  return Math.min(1, width / minW, height / minH);
}

/**
 * Sensorli qurilmami (telefon, planshet). URL dagi ?touch=1 / ?touch=0 — kompyuterda sinash uchun majburlash.
 * @param {Window} win
 */
export function isTouchDevice(win = globalThis.window) {
  if (!win) return false;
  const forced = new URLSearchParams(win.location?.search ?? '').get('touch');
  if (forced === '1') return true;
  if (forced === '0') return false;
  if (win.matchMedia?.('(pointer: coarse)').matches) return true;
  // Sichqonchasi ham bor sensorli noutbuk — "hover" bor bo'lsa sichqoncha asosiy hisoblanadi
  return (win.navigator?.maxTouchPoints ?? 0) > 0 && !win.matchMedia?.('(hover: hover)').matches;
}

/** 3D renderer piksel zichligi: telefonda kamroq (FPS va batareya), kompyuterda 2 gacha. */
export function renderPixelRatio(win = globalThis.window) {
  const cap = isTouchDevice(win) ? SCREEN.MOBILE_PIXEL_RATIO : SCREEN.DESKTOP_PIXEL_RATIO;
  return Math.min(win?.devicePixelRatio || 1, cap);
}

/** Oynaning CSS o'lchami. */
export function viewportSize(win = globalThis.window) {
  return { width: Math.max(1, Math.round(win.innerWidth)), height: Math.max(1, Math.round(win.innerHeight)) };
}

/**
 * O'yin kanvasini oynaga moslaydi: mantiqiy o'lcham = CSS o'lcham / masshtab, kanvas CSS'da oynani to'ldiradi.
 * Phaser kiritish koordinatalarini o'zi qayta hisoblaydi (displayScale). Oyna o'zgarsa yoki burilsa — qaytadan.
 * @param {Phaser.Game} game
 */
export function fitGame(game, win = globalThis.window) {
  const apply = () => {
    const { width, height } = viewportSize(win);
    const s = uiScale(width, height);
    const w = Math.round(width / s);
    const h = Math.round(height / s);
    const scale = game.scale;
    if (scale.zoom !== s) scale.setZoom(s);
    if (scale.width !== w || scale.height !== h) scale.resize(w, h);
    // Kanvas CSS o'lchami doim oynaniki (Phaser zoom 1 ga qaytganda eski style qolib ketmasin)
    const style = game.canvas.style;
    style.width = width + 'px';
    style.height = height + 'px';
    scale.refresh();
  };
  let timer = null;
  const later = () => {
    apply();
    // Telefon burilganda o'lcham bir necha kadrdan keyin aniq bo'ladi
    clearTimeout(timer);
    timer = setTimeout(apply, 250);
  };
  win.addEventListener('resize', later);
  win.addEventListener('orientationchange', later);
  win.visualViewport?.addEventListener('resize', later);
  apply();
  return apply;
}

/** To'liq ekran API bormi (iPhone Safari'da yo'q — u yerda "Bosh ekranga qo'shish" ishlaydi). */
export function canFullscreen(doc = globalThis.document) {
  return Boolean(doc?.fullscreenEnabled && doc.documentElement?.requestFullscreen);
}

export function isFullscreen(doc = globalThis.document) {
  return Boolean(doc?.fullscreenElement);
}

/** To'liq ekranga o'tish va (iloji bo'lsa) ekranni yotiq holatda qulflash. Faqat foydalanuvchi bosganda ishlaydi. */
export function enterFullscreen(doc = globalThis.document, win = globalThis.window) {
  if (!canFullscreen(doc) || isFullscreen(doc)) return;
  doc.documentElement.requestFullscreen({ navigationUI: 'hide' })
    .then(() => win.screen?.orientation?.lock?.('landscape'))
    .catch(() => {}); // brauzer rad etsa — oddiy oynada davom etadi
}

export function toggleFullscreen(doc = globalThis.document, win = globalThis.window) {
  if (isFullscreen(doc)) doc.exitFullscreen?.().catch(() => {});
  else enterFullscreen(doc, win);
}

/** Sensorli qurilmada birinchi bosishda to'liq ekranga o'tadi (brauzer manzil qatori xaritani yopmasin). */
export function autoFullscreen(doc = globalThis.document, win = globalThis.window) {
  if (!isTouchDevice(win) || !canFullscreen(doc)) return;
  const once = () => enterFullscreen(doc, win);
  doc.addEventListener('touchend', once, { once: true, passive: true });
}
