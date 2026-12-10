// index.js — 4 davlat ro'yxati (egasi: faqat Savron). Ro'yxat qotirilgan: yangi davlat qo'shilmaydi.
// Har davlat papkasi _template nusxasi sifatida boshlanadi, egasi uni o'zgartiradi.
import usaConfig from './usa/config.js';
import usaBase from './usa/base.js';
import { drawSpecial as usaDrawSpecial } from './usa/special.js';
import russiaConfig from './russia/config.js';
import russiaBase from './russia/base.js';
import { drawSpecial as russiaDrawSpecial } from './russia/special.js';
import britainConfig from './britain/config.js';
import britainBase from './britain/base.js';
import { drawSpecial as britainDrawSpecial } from './britain/special.js';
import uzbekistanConfig from './uzbekistan/config.js';
import uzbekistanBase from './uzbekistan/base.js';
import { drawSpecial as uzbekistanDrawSpecial } from './uzbekistan/special.js';
import templateConfig from './_template/config.js';
import templateBase from './_template/base.js';
import { drawSpecial as templateDrawSpecial } from './_template/special.js';

/** id → {config, base, drawSpecial} */
export const COUNTRIES = Object.freeze({
  usa: { config: usaConfig, base: usaBase, drawSpecial: usaDrawSpecial },
  russia: { config: russiaConfig, base: russiaBase, drawSpecial: russiaDrawSpecial },
  britain: { config: britainConfig, base: britainBase, drawSpecial: britainDrawSpecial },
  uzbekistan: { config: uzbekistanConfig, base: uzbekistanBase, drawSpecial: uzbekistanDrawSpecial },
});

/** Namuna davlat (testlar va yangi davlat uchun nusxa). */
export const TEMPLATE_COUNTRY = Object.freeze({
  config: templateConfig, base: templateBase, drawSpecial: templateDrawSpecial,
});

/** '#rrggbb' → 0xrrggbb (Phaser uchun). */
export function colorToNumber(hex) {
  return parseInt(String(hex).replace('#', ''), 16);
}
