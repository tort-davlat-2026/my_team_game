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

import { detail3D, vehicleDetail3D } from './rasm3d.js';

/** Burjlar (2D da ko'rinadi; 3D da rasm3d.js dagi dumaloq burj ichida qoladi): [x, z, kenglik, chuqurlik, balandlik]. */
const FOUR_BASTIONS = [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].map(([x, z]) => [x, z, 0.1, 0.1, 0.5]);
const FRONT_BASTIONS = FOUR_BASTIONS.slice(2);

export default {
  /** Qal'a uslubi: dumaloq burjlar, kungurali devor, peshtoq, feruza gumbazlar (rasm3d.js). */
  detail3D,
  vehicleDetail3D,
  architecture: {
    default: FOUR_BASTIONS,
    barracks: FRONT_BASTIONS,
    factory: FRONT_BASTIONS,
    supplyCenter: FRONT_BASTIONS,
    powerPlant: FRONT_BASTIONS,
    port: FOUR_BASTIONS.slice(0, 2),
    incomeBuilding: [],
    wall: [],
  },

  /**
   * O'z AI'ingiz. (countryId, personality, difficulty) → { onTick(view) → buyruqlar[] }.
   * view shakli — CONTRACTS.md §8.5, buyruqlar — §6. null — umumiy AIController ishlaydi.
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
};
