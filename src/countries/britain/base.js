// base.js — Britaniya bazasi (egasi: Salohiddin). Qoidalar: CONTRACTS.md §9.2.
// Koordinatalar MAHALLIY: 0..BASE_SIZE−1 (24×24), doim chap-yuqori burchak uchun. Markaz tomoni — o'ng-past.
// Yadro bazani o'z burchagiga (janubi-g'arb) aks ettiradi.
//
// Xarita 'shtab' rejimida: o'yin boshida faqat SHTAB joyi va BEZAKLAR olinadi. Qolgan binolar ro'yxati —
// AI uchun QURISH TARTIBI (qonun 06, 1-band): standart AI avval energiya + ta'minot markazini, keyin shu
// ro'yxatni tartib bilan quradi. Byudjet (shtabsiz) ≤ 790: kazarma 150 + zavod 300 + 2 minora 240 = 690.
//
// Sxema ("QAL'A"): shtab orqada, ikki darvoza (sharq va janub) oldida minora va qum qoplari.
//   H — shtab (3,3) 4×4, orqa burchakda (eng xavfsiz joy)
//   K — kazarma (12,3) 3×3, sharqiy qanot;  Z — zavod (3,12) 4×3, janubiy qanot
//   M — minoralar (16,9) va (9,16) 2×2: markazdan keladigan ikki yo'lni qoplaydi
//   v — vertolyot maydonchasi (8,8), P — toj belgili ustunlar, qum qoplari minoralar oldida
// Baza ochiq (devor yo'q: xarita baseWalls=false), markazga 2 dan ko'p keng chiqish bor.

export default {
  buildings: [
    { type: 'hq', tx: 3, ty: 3 },
    { type: 'barracks', tx: 12, ty: 3 }, // 1) piyoda — erta quduq egallash uchun
    { type: 'tower', tx: 16, ty: 9 }, // 2) sharqiy darvoza minorasi
    { type: 'factory', tx: 3, ty: 12 }, // 3) tank va "Chaqmoq"
    { type: 'tower', tx: 9, ty: 16 }, // 4) janubiy darvoza minorasi
  ],
  walls: [],
  // Bezaklar: faqat chiziladi, plitkani band qilmaydi (3D da ham ko'rinadi).
  decor: [
    { kind: 'emblemPole', tx: 8, ty: 3 }, // toj belgili ustun shtab yonida
    { kind: 'emblemPole', tx: 8, ty: 6 },
    { kind: 'helipad', tx: 8, ty: 8, w: 2, h: 2 }, // vertolyot maydonchasi
    { kind: 'sandbags', tx: 18, ty: 9, w: 1, h: 2 }, // sharqiy darvoza qum qoplari
    { kind: 'sandbags', tx: 9, ty: 18, w: 2, h: 1 }, // janubiy darvoza qum qoplari
    { kind: 'crates', tx: 8, ty: 12 }, // zavod yonida yashiklar
    { kind: 'crates', tx: 8, ty: 13 },
    { kind: 'crates', tx: 16, ty: 3 }, // kazarma yonida
    { kind: 'tree', tx: 0, ty: 20 }, // orqa burchaklarda daraxtlar (niqob)
    { kind: 'tree', tx: 1, ty: 22 },
    { kind: 'tree', tx: 20, ty: 0 },
    { kind: 'tree', tx: 22, ty: 1 },
    { kind: 'rock', tx: 0, ty: 0 },
  ],
};
