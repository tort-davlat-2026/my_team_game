// index.js — 4 davlat ro'yxati (egasi: faqat Savron). Ro'yxat qotirilgan: yangi davlat qo'shilmaydi.
// Har davlat papkasi _template nusxasi sifatida boshlanadi, egasi uni o'zgartiradi.
// zona.js — davlatning erkin qismi (o'z AI'si, binolar/birliklar/bezak rasmi), hammasi ixtiyoriy (CONTRACTS §9.4).
import usaConfig from './usa/config.js';
import usaBase from './usa/base.js';
import { drawSpecial as usaDrawSpecial } from './usa/special.js';
import usaZona from './usa/zona.js';
import russiaConfig from './russia/config.js';
import russiaBase from './russia/base.js';
import { drawSpecial as russiaDrawSpecial } from './russia/special.js';
import russiaZona from './russia/zona.js';
import britainConfig from './britain/config.js';
import britainBase from './britain/base.js';
import { drawSpecial as britainDrawSpecial } from './britain/special.js';
import britainZona from './britain/zona.js';
import uzbekistanConfig from './uzbekistan/config.js';
import uzbekistanBase from './uzbekistan/base.js';
import { drawSpecial as uzbekistanDrawSpecial } from './uzbekistan/special.js';
import uzbekistanZona from './uzbekistan/zona.js';
import templateConfig from './_template/config.js';
import templateBase from './_template/base.js';
import { drawSpecial as templateDrawSpecial } from './_template/special.js';
import templateZona from './_template/zona.js';

/** id → {config, base, drawSpecial, zona} */
export const COUNTRIES = Object.freeze({
  usa: { config: usaConfig, base: usaBase, drawSpecial: usaDrawSpecial, zona: usaZona },
  russia: { config: russiaConfig, base: russiaBase, drawSpecial: russiaDrawSpecial, zona: russiaZona },
  britain: { config: britainConfig, base: britainBase, drawSpecial: britainDrawSpecial, zona: britainZona },
  uzbekistan: { config: uzbekistanConfig, base: uzbekistanBase, drawSpecial: uzbekistanDrawSpecial, zona: uzbekistanZona },
});

/** Namuna davlat (testlar va yangi davlat uchun nusxa). */
export const TEMPLATE_COUNTRY = Object.freeze({
  config: templateConfig, base: templateBase, drawSpecial: templateDrawSpecial, zona: templateZona,
});

/** '#rrggbb' → 0xrrggbb (Phaser uchun). */
export function colorToNumber(hex) {
  return parseInt(String(hex).replace('#', ''), 16);
}

// Bir xil xato konsolni to'ldirmasligi uchun: har (davlat, funksiya) bir marta ogohlantiriladi.
const warnedZonaErrors = new Set();

/**
 * Davlat zonasidagi rasm funksiyasini xavfsiz chaqiradi (Renderer'lar ishlatadi).
 * Funksiya yo'q, false qaytardi yoki xato berdi — false: chaqiruvchi standart rasmni chizadi.
 * Bitta davlatning xatosi boshqalarning o'yinini buzmaydi.
 * @param {string} id — davlat ID'si
 * @param {'drawBuilding'|'drawUnit'|'drawDecor'} hook
 * @returns {boolean} true — davlat o'zi chizdi
 */
export function drawWithZona(id, hook, ...args) {
  const fn = COUNTRIES[id]?.zona?.[hook];
  if (typeof fn !== 'function') return false;
  try {
    return fn(...args) === true;
  } catch (err) {
    const key = `${id}:${hook}`;
    if (!warnedZonaErrors.has(key)) {
      warnedZonaErrors.add(key);
      console.warn(`[${id}] zona.js ${hook} xato berdi: ${err.message} — standart rasm chizildi`);
    }
    return false;
  }
}
