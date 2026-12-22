// zona.js — DAVLATNING ERKIN ZONASI (egasi: shu papka egasi — CONTRACTS.md §12).
//
// Bu fayl va shu papkadagi har qanday yangi fayl — faqat sizniki. Boshqa hech kim tegmaydi,
// siz ham boshqaning papkasini kutmaysiz. Quyidagilarning HAR BIRI IXTIYORIY:
// null qoldirsangiz, umumiy (standart) versiya ishlaydi.
//
// Papkada xohlagancha fayl yaratishingiz mumkin (masalan, ai.js, rasmlar.js) va ularni
// shu yerga import qilasiz: import { MyAI } from './ai.js';
// Faqat o'z papkangizdan import qiling (yoki src/sim/core/constants.js, src/sim/core/Rng.js dan).
//
// Qoidalar (CONTRACTS.md §9.4):
// - Math.random(), Date.now() TAQIQLANADI (turnir har safar bir xil natija berishi kerak).
//   Tasodif kerak bo'lsa: new Rng(urug') (src/sim/core/Rng.js).
// - Rasm funksiyalari faqat g.fillStyle(color, alpha), g.fillRect, g.fillCircle, g.fillTriangle chaqiradi.
//   (0,0) — markaz. colors — {primary, secondary} SON ko'rinishida (0x3b82f6).
//   true qaytarsa — "men chizdim"; false yoki hech narsa — standart rasm chiziladi.

import { russianUnit } from './texnika3d.js';
import { russianBuilding } from './binolar3d.js';

export default {
  /**
   * O'z 3D modeli (CONTRACTS §9.4, o'qituvchi qarori #69): tank — past keng korpus, burchakli minora, zirh bloklari;
   * maxsus birlik (Raketa qurilmasi) — orqada aylanuvchi 3×4 naychali paket; samolyot, vertolyot, dron, kema, suv osti
   * kemasi, artilleriya, zenit, askar va mashinalar ham o'zimizniki (RU_UNIT_TYPES). Qolgan turlar — null (umumiy model).
   * Faqat ko'rinish — kuch config.js dan.
   */
  unitModel3D: russianUnit,
  /** O'z 3D binolari (binolar3d.js): qalin beton, zirh plitalari, qorli tom, antennalar — o'lchami o'zgarmaydi. */
  buildingModel3D: russianBuilding,

  /**
   * O'z AI'ingiz. (countryId, personality, difficulty) → { onTick(view) → buyruqlar[] }.
   * view shakli — CONTRACTS.md §8.5, buyruqlar — §6. null — umumiy AIController ishlaydi.
   * Rossiya: ai.js tayyor, lekin eski iqtisod uchun yozilgan (quruvchi, energiya, zinapoya yo'q edi) —
   * yangi qoidalarga moslanguncha umumiy (o'qituvchining Q2) AI ishlaydi.
   */
  createAI: null,

  /**
   * O'z binolaringiz rasmi. (g, type, colors, wPx, hPx) → true/false.
   * type: 'hq' | 'barracks' | 'factory' | 'tower' | 'wall'. wPx×hPx — bino o'lchami pikselda.
   */
  drawBuilding: null,

  /**
   * O'z birliklaringiz rasmi. (g, type, colors) → true/false.
   * type: 'infantry' | 'tank' | 'artillery' (maxsus birlik — special.js da). ~32×32, o'ngga (+x) qaragan.
   */
  drawUnit: null,

  /**
   * O'z bezaklaringiz. (g, kind, colors, wPx, hPx) → true/false.
   * kind — base.js dagi decor turi. Standart ro'yxatda (DECOR_KINDS) yo'q yangi tur o'ylab topsangiz,
   * uni shu yerda chizasiz (masalan, 'snowTree', 'fountain').
   */
  drawDecor: null,

  /**
   * Rossiya ko'rinishi — dizayn kutubxonasidan (skill oyin-dizayni, 8-bo'lim; CONTRACTS §9.4). Hech kim ishlatmagan
   * variantlar tanlandi, jangda Rossiya texnikasi bir qarashda ajralib tursin:
   *  - camo 'c' — kulrang-ko'k "qishki" kamuflyaj (boshqalar: zaytun yoki qum) + sovuq yengil tint;
   *  - tank 'orta-qosh' — qo'sh stvolli o'rta tank;
   *  - special 'ogir-raketa' — og'ir korpusda raketa bloki (Raketa qurilmasi, 3 raketa — rasmi ham shunday);
   *  - builder 'kuzov', collector 'sisterna' — boshqalarda aksincha;
   *  - tower 'platforma' — ochiq platformali minora (boshqalarda bunker).
   * Ko'rinish faqat ko'rinish: kuch config.js dan.
   */
  skin: {
    camo: 'c',
    tint: 0xdce3ea,
    units: { tank: 'orta-qosh', artillery: 'raketa', special: 'ogir-raketa', builder: 'kuzov', collector: 'sisterna' },
    buildings: { tower: 'platforma' },
  },
};
