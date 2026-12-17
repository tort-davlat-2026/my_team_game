// special.js — Britaniya maxsus birligi "Chaqmoq" rasmi (egasi: Salohiddin). CONTRACTS.md §9.3.
// ZAXIRA rasm: kutubxona yuklangan bo'lsa maxsus birlik zona.js dagi skin.units.special bilan chiziladi
// (skill oyin-dizayni, 8-bo'lim). Bu fayl validator, eski brauzer va 2D zaxira uchun kerak.
// Qoida: hech narsa import qilinmaydi; faqat g.fillStyle, g.fillRect, g.fillCircle, g.fillTriangle.
// Rasm (0,0) markazda, ~32×32 px ichida, o'ngga (+x) qaragan. Yorug'lik chap-yuqoridan, soya o'ng-pastda.
// colors — {primary, secondary} sonlar (0xRRGGBB). Davlat rangi faqat belgi (orqadagi chiziq).

const HULL_DARK = 0x3b3226; // jigarrang kamuflyaj — to'q
const HULL = 0x6b5a42; // asosiy
const HULL_LIGHT = 0x8a765a; // yorug' qirra (chap-yuqori)
const TRACK = 0x262421; // zanjir
const METAL = 0x4a4a46; // stvol

export function drawSpecial(g, colors) {
  // Soya (o'ngga-pastga)
  g.fillStyle(0x000000, 0.3);
  g.fillRect(-12, -8, 27, 19);
  // Zanjirlar
  g.fillStyle(TRACK, 1);
  g.fillRect(-14, -11, 26, 5);
  g.fillRect(-14, 6, 26, 5);
  // Korpus: oldi o'tkir (tezlik uchun ponasimon)
  g.fillStyle(HULL_DARK, 1);
  g.fillRect(-13, -7, 22, 14);
  g.fillTriangle(9, -7, 9, 7, 14, 0);
  g.fillStyle(HULL, 1);
  g.fillRect(-12, -6, 20, 12);
  g.fillStyle(HULL_LIGHT, 1);
  g.fillRect(-12, -6, 20, 2);
  // Kamuflyaj dog'lari
  g.fillStyle(HULL_DARK, 0.8);
  g.fillCircle(-6, 3, 2.5);
  g.fillCircle(4, -3, 2);
  // Davlat belgisi — orqa qismda ingichka chiziq
  g.fillStyle(colors.primary, 0.85);
  g.fillRect(-13, -5, 2, 10);
  // Minora va uzun stvol
  g.fillStyle(HULL_DARK, 1);
  g.fillCircle(-1, 0, 6);
  g.fillStyle(HULL_LIGHT, 1);
  g.fillCircle(-2, -1, 4);
  g.fillStyle(METAL, 1);
  g.fillRect(3, -1.5, 13, 3);
  g.fillRect(14, -2.5, 3, 5); // dulo tormozi
}
