// xarita.js — XARITA REJASI (egasi: o'qituvchi). Faqat shu fayldagi raqamlarni o'zgartiring.
//
// Xarita 4 ta teng chorakdan iborat: bitta chorak shu sozlamalar bo'yicha yasaladi va
// 4 tomonga aks ettiriladi (hamma davlat uchun adolatli). Har chorakda bitta davlat zonasi.
//
// O'zgartirgandan keyin tekshiring:
//   npm run xarita            — xaritani terminalda chizadi va xatolarni ko'rsatadi
//   npm run xarita -- 7       — boshqa urug' (seed) bilan
//   npm test                  — hamma testlar
//   npm run dev               — o'yinda ko'rish (?seed=7 bilan boshqa xarita)
//
// Diqqat: zoneSize ni kichraytirsangiz, o'quvchilarning base.js dagi binolari zonadan chiqib
// qolishi mumkin — `npm run xarita` buni ko'rsatadi.

export default {
  // Xarita tomoni, plitkada (1 plitka = 32 px). Juft son, 64..160.
  mapTiles: 128,

  // Har davlat zonasi (boshlang'ich baza hududi) tomoni, plitkada. 16..xarita yarmi−16.
  zoneSize: 24,

  // Zona joyi: xarita burchagidan qancha plitka ichkarida (ikkala tomondan). 0 = aynan burchakda.
  // Kattaroq son — zona markazga yaqinroq, orqasida ham joy (o'rmon, yashirin yo'l) qoladi.
  zoneOffset: 6,

  // Zona atrofida o'rmonsiz bo'sh chiziq (plitka).
  zoneClearMargin: 3,

  // Markazdagi katta ko'l radiusi (plitka). 0 = ko'l yo'q.
  lakeRadius: 9,

  // Mayda ko'llar: har chorakda nechta va radiusi (plitka). 0 = yo'q.
  ponds: 3,
  pondRadiusMin: 2,
  pondRadiusMax: 4,

  // O'rmon: har chorakda nechta bo'lak va bir bo'lakdagi plitkalar soni. 0 bo'lak = o'rmon yo'q.
  forestClusters: 14,
  forestClusterMin: 10,
  forestClusterMax: 30,

  // Yakka daraxtlar: har chorakda nechta (o'tib bo'lmaydi). 0 = yo'q.
  trees: 40,

  // Xarita o'rta chiziqlari bo'ylab o'rmonsiz yo'lak kengligi (plitka).
  centerCorridor: 2,

  // Neft quduqlari: har chorakda nechta (jami ×4). 1..4.
  wellsPerQuadrant: 3,
  // Quduq zonadan kamida shuncha plitka uzoqda.
  wellMinDistFromZone: 8,
  // Bir chorakdagi quduqlar orasidagi eng kam masofa (plitka).
  wellMinDistBetween: 8,

  // Bulutlar: xarita ustida suzib yuradigan bezak (o'yinga ta'sir qilmaydi). 0 = yo'q.
  clouds: 16,

  // Tuman (Generals'dagidek): true — har davlat faqat o'z askarlari va binolari ko'rgan joyni ko'radi,
  // hali borilmagan joy qora. false — hamma hamma narsani ko'radi.
  fogOfWar: true,
};
