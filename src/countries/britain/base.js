// base.js — Britaniya boshlang'ich bazasi (egasi: Salohiddin). STUB: _template nusxasi — Salohiddin almashtiradi.
// Koordinatalar MAHALLIY: 0..23, doim chap-yuqori burchak uchun. Yadro bazani o'z burchagiga aks ettiradi.
// tx,ty — binoning chap-yuqori plitkasi. O'lchamlar: hq 4×4, barracks 3×3, factory 4×3, tower 2×2, wall 1×1.

export default {
  buildings: [
    { type: 'hq', tx: 4, ty: 4 },
    { type: 'barracks', tx: 11, ty: 5 },
    { type: 'tower', tx: 15, ty: 11 },
    { type: 'tower', tx: 11, ty: 15 },
  ],
  // Devor plitkalari [tx, ty], ko'pi bilan 40. Markazga kamida 2 ta, 3 plitka keng chiqish qolishi shart.
  walls: [
    [9, 9], [10, 9], [9, 10],
  ],
  // Bezaklar: faqat chiziladi. kind: 'emblemPole' | 'helipad' | 'tree' | 'rock' | 'sandbags' | 'crates'
  decor: [
    { kind: 'emblemPole', tx: 2, ty: 2 },
  ],
};
