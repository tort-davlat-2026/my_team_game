// base.js — AQSh boshlang'ich bazasi (egasi: Savron). Mahalliy koordinata 0..23 (chap-yuqori burchak).
//
// Sxema (har belgi 1 plitka, x o'ngga, y pastga; markaz o'ng-past tomonda):
//   y=2  ############          # — devor (2..13 to'rtburchak perimetri)
//   y=5    H = shtab (5..8)
//   y=7..9  sharqiy darvoza: x=13 da 3 plitka ochiq, yonida minora (14,10)
//   y=13 janubiy darvoza: x=7..9 da 3 plitka ochiq, yonida minora (10,14)
//   kazarma (16,16) — markaz tomonida, devor tashqarisida
// Devorlar: 12 + 9 + 10 + 7 = 38 ta (≤ 40).

const RING_MIN = 2;
const RING_MAX = 13;
const EAST_GATE = [7, 8, 9]; // x = RING_MAX dagi ochiq y lar
const SOUTH_GATE = [7, 8, 9]; // y = RING_MAX dagi ochiq x lar

function ringWalls() {
  const walls = [];
  for (let x = RING_MIN; x <= RING_MAX; x++) {
    walls.push([x, RING_MIN]); // shimoliy devor
    if (!SOUTH_GATE.includes(x)) walls.push([x, RING_MAX]); // janubiy devor (darvoza bilan)
  }
  for (let y = RING_MIN + 1; y < RING_MAX; y++) {
    walls.push([RING_MIN, y]); // g'arbiy devor
    if (!EAST_GATE.includes(y)) walls.push([RING_MAX, y]); // sharqiy devor (darvoza bilan)
  }
  return walls;
}

export default {
  buildings: [
    { type: 'hq', tx: 5, ty: 5 },
    { type: 'barracks', tx: 16, ty: 16 },
    { type: 'tower', tx: 14, ty: 10 }, // sharqiy darvoza yonida
    { type: 'tower', tx: 10, ty: 14 }, // janubiy darvoza yonida
  ],
  walls: ringWalls(),
  decor: [
    { kind: 'emblemPole', tx: 4, ty: 10 }, // yulduz belgili ustun
    { kind: 'helipad', tx: 10, ty: 10, w: 2, h: 2 }, // vertolyot maydonchasi (faqat bezak)
  ],
};
