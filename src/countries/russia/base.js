// base.js — Rossiya boshlang'ich bazasi "Qal'a" (egasi: Sardor).
// Koordinatalar MAHALLIY: 0..23, doim chap-yuqori burchak uchun. Yadro bazani o'z burchagiga aks ettiradi.
// tx,ty — binoning chap-yuqori plitkasi. O'lchamlar: hq 4×4, barracks 3×3, factory 4×3, tower 2×2, wall 1×1.
//
// Reja (. — bo'sh, # — devor, D — darvoza, H — shtab, B — kazarma, T — minora):
//        x: 0       8 10    16 18
//   y=0..7    H (3,3)          #   ← sharqiy devor x=18
//   y=8..10                    D   ← sharqiy darvoza (3 plitka)
//   y=10..12        B (10,10) T(16,11)
//   y=11..17                   #
//   y=16..17        T(11,16)
//   y=18   ########DDD#######     ← janubiy devor y=18, darvoza x=8..10
// Shtab orqa burchakda, oldida ochiq maydon; kazarma ikkala darvozaga yaqin; har darvozani bitta minora qoplaydi.
// Zavod uchun bo'sh joy: (10,3) 4×3.

const WALL_LINE = 18; // devor chizig'i (x ham, y ham)
const GATE_FROM = 8; // darvoza 8..10 (3 plitka)
const GATE_TO = 10;

/** Devor plitkalari: x=18 va y=18 chiziqlari, darvozalar bo'sh qoladi. */
function makeWalls() {
  const walls = [];
  for (let i = 0; i <= WALL_LINE; i++) {
    if (i >= GATE_FROM && i <= GATE_TO) continue;
    walls.push([WALL_LINE, i]); // sharqiy devor (burchak (18,18) shu yerda)
    if (i < WALL_LINE) walls.push([i, WALL_LINE]); // janubiy devor
  }
  return walls; // 31 ta
}

export default {
  buildings: [
    { type: 'hq', tx: 3, ty: 3 },
    { type: 'barracks', tx: 10, ty: 10 },
    { type: 'tower', tx: 16, ty: 11 }, // sharqiy darvozani qoplaydi
    { type: 'tower', tx: 11, ty: 16 }, // janubiy darvozani qoplaydi
  ],
  walls: makeWalls(),
  // Bezaklar: faqat chiziladi, plitkani band qilmaydi.
  decor: [
    { kind: 'emblemPole', tx: 1, ty: 1 }, // qalqon belgili ustun
    { kind: 'tree', tx: 0, ty: 9 }, // archalar qal'a ichida
    { kind: 'tree', tx: 1, ty: 13 },
    { kind: 'tree', tx: 9, ty: 0 },
    { kind: 'tree', tx: 14, ty: 1 },
    { kind: 'tree', tx: 21, ty: 3 }, // va qal'a tashqarisida
    { kind: 'tree', tx: 3, ty: 21 },
    { kind: 'sandbags', tx: 15, ty: 8 },
    { kind: 'crates', tx: 7, ty: 8 },
  ],
};
