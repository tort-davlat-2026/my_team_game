// zona.js — DAVLATNING ERKIN ZONASI (egasi: shu papka egasi).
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

export default {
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

  /**
   * To'liq o'z 3D texnikangiz (CONTRACTS.md §9.4). (type, { lod, loaded, look, camo, team }, kit) →
   * { hull, turret, pivot, muzzle, height } yoki null (umumiy model). three'ni import qilmang:
   * kit.Builder, kit.THREE va kit.unitModel ilgakka o'zi keladi.
   */
  unitModel3D: null,

  /**
   * To'liq o'z 3D binolaringiz. (type, { w, h, lod, look, team }, kit) → { body, height } yoki null.
   */
  buildingModel3D: null,
};
