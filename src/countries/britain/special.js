// special.js — Britaniya maxsus birlik rasmi (egasi: Salohiddin). STUB: _template nusxasi — Salohiddin almashtiradi.
// Qoida: hech narsa import qilinmaydi; faqat g.fillStyle, g.fillRect, g.fillCircle, g.fillTriangle.
// Rasm (0,0) markazda, ~32×32 px ichida, o'ngga (+x) qarab chiziladi. colors — {primary, secondary} sonlar (0xRRGGBB).

export function drawSpecial(g, colors) {
  // Korpus
  g.fillStyle(colors.secondary, 1);
  g.fillRect(-12, -10, 24, 20);
  g.fillStyle(colors.primary, 1);
  g.fillRect(-10, -8, 20, 16);
  // Minora va stvol
  g.fillStyle(colors.secondary, 1);
  g.fillCircle(0, 0, 5);
  g.fillRect(3, -2, 11, 4);
}
