// special.js — AQSh maxsus birligi "Og'ir tank" rasmi (egasi: Savron).
// Faqat g.fillStyle/fillRect/fillCircle/fillTriangle. (0,0) markazda, o'ngga qaragan.

export function drawSpecial(g, colors) {
  // Ikki qator gusenitsa
  g.fillStyle(0x1f2937, 1);
  g.fillRect(-15, -13, 30, 7);
  g.fillRect(-15, 6, 30, 7);
  // Gusenitsa g'ildiraklari
  g.fillStyle(0x6b7280, 1);
  for (let x = -12; x <= 12; x += 6) {
    g.fillCircle(x, -9.5, 2);
    g.fillCircle(x, 9.5, 2);
  }
  // Keng korpus
  g.fillStyle(colors.secondary, 1);
  g.fillRect(-13, -7, 26, 14);
  g.fillStyle(colors.primary, 1);
  g.fillRect(-11, -5, 22, 10);
  // Old qismi (tumshuq)
  g.fillTriangle(11, -5, 11, 5, 14, 0);
  // Minora
  g.fillStyle(colors.secondary, 1);
  g.fillCircle(-1, 0, 6);
  // Uzun stvol
  g.fillRect(3, -1.5, 18, 3);
  g.fillRect(19, -2.5, 3, 5);
}
