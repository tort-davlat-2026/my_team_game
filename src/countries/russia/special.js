// special.js — Rossiya maxsus birligi "Raketa qurilmasi" rasmi (egasi: Sardor).
// Qoida: hech narsa import qilinmaydi; faqat g.fillStyle, g.fillRect, g.fillCircle, g.fillTriangle.
// Rasm (0,0) markazda, ~32×32 px ichida, o'ngga (+x) qarab chiziladi. colors — {primary, secondary} sonlar (0xRRGGBB).
// Ko'rinishi: yuk mashinasi — oldida kabina, orqasida qiya turgan 3 ta raketa trubasi.

const DARK = 0x1f2937; // g'ildirak va truba og'zi
const GLASS = 0x93c5fd; // kabina oynasi
const ROCKET_TIP = 0xf97316; // raketa uchi (UnitRenderer'dagi raketa rangi bilan bir xil)

export function drawSpecial(g, colors) {
  // G'ildiraklar (3 juft)
  g.fillStyle(DARK, 1);
  for (const x of [-11, -3, 9]) {
    g.fillCircle(x, -9, 3);
    g.fillCircle(x, 9, 3);
  }
  // Rama (shassi)
  g.fillStyle(colors.secondary, 1);
  g.fillRect(-15, -8, 30, 16);
  // Kabina (oldinda, o'ngda)
  g.fillStyle(colors.primary, 1);
  g.fillRect(6, -7, 9, 14);
  g.fillStyle(GLASS, 1);
  g.fillRect(12, -5, 2, 10);
  // Raketa platformasi (orqada)
  g.fillStyle(colors.primary, 1);
  g.fillRect(-14, -7, 18, 14);
  // 3 ta raketa trubasi: orqadan oldinga qiya (yuqoridan qaralganda uzun to'rtburchak + uchi)
  for (const y of [-5, -1, 3]) {
    g.fillStyle(colors.secondary, 1);
    g.fillRect(-13, y, 15, 3);
    g.fillStyle(DARK, 1);
    g.fillRect(-13, y, 2, 3); // truba orqa og'zi
    g.fillStyle(ROCKET_TIP, 1);
    g.fillTriangle(2, y, 2, y + 3, 5, y + 1.5); // raketa uchi oldinga qaragan
  }
}
