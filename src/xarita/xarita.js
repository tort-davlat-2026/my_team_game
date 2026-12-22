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
  // Xarita tomoni, plitkada (1 plitka = 32 px). Juft son, 64..256.
  // 256 — katta xarita: davlatlar bir-birini tez topmaydi, razvedka kerak (o'qituvchi qarori, 2026-12-17).
  mapTiles: 256,
  fifthBase: true, // shimoliy sanoat zonasi

  // Har davlat zonasi (boshlang'ich baza hududi) tomoni, plitkada. 16..xarita yarmi−16.
  zoneSize: 24,

  // Zona joyi: xarita burchagidan qancha plitka ichkarida (ikkala tomondan). 0 = aynan burchakda.
  // Kattaroq son — zona markazga yaqinroq, orqasida ham joy (o'rmon, yashirin yo'l) qoladi.
  zoneOffset: 6,

  // Zona atrofida o'rmonsiz bo'sh chiziq (plitka).
  zoneClearMargin: 3,

  // Boshlanish (Generals'dagidek): 'shtab' — har davlat faqat shtab bilan boshlaydi (shtab joyi base.js dan),
  // qolgan bazani o'yin davomida o'zi quradi; boshlang'ich baza byudjeti (790) pulga qo'shiladi.
  // 'baza' — base.js dagi tayyor baza (binolar, devorlar) bilan boshlanadi.
  startWith: 'shtab',

  // Bazalar devor bilan o'raladimi (base.js dagi walls). false — devor qurilmaydi, baza ochiq
  // (Generals'da tayyor devor yo'q; o'qituvchi qarori, 2026-12-17). Devorni o'yinchi o'zi qurishi mumkin.
  baseWalls: false,

  // Zona tepalikda (Generals'dagidek): atrofida o'tib bo'lmaydigan qoya, ichiga faqat kirish yo'llaridan kiriladi.
  // false — baza ochiq dalada, qoya halqasi yo'q (o'qituvchi qarori, 2026-12-17).
  plateau: false,
  // Qoya zonadan qancha plitka uzoqda (orasida baza kengayadi). 3..10.
  cliffDistance: 5,
  // Qoya qalinligi (plitka). 1..4.
  cliffThickness: 2,
  // Kirish yo'llari: 1 — faqat markaz tomonga (diagonal), 2 — ikki qo'shni tomonga, 3 — hammasi.
  ramps: 3,
  // Kirish yo'li kengligi (plitka). 3..8. Generals: kirish 5 tank uzunligidan tor bo'lmasin (qonun 05, 4-band).
  rampWidth: 5,

  // Uy qudug'i: har zona yonida (tepalik ichida) o'z quduqi, boshidan shu davlatniki.
  homeWell: true,

  // Garnizonlar soni har chorakda. "Sakkiz ko'prik" rejasida (vodiy.js)
  // yo'l bo'yidagi aloqa postlari, garaj va xarobalar. Boshqa rejalarda ko'l atrofida.
  ruins: 10,

  // Zona atrofida rangli to'rtburchak chizilsinmi. Generals'da chiziq yo'q: false.
  zoneBorders: false,

  // Markazdagi katta ko'l radiusi (plitka). 0 = ko'l yo'q.
  lakeRadius: 14,

  // Daryolar: xarita o'rta chiziqlari bo'ylab markaziy ko'ldan 4 tomonga oqadi (davlatlar orasida), kema yuradi.
  // riverWidth — daryo kengligi (plitka, juft son), 0 = daryo yo'q. bridges — har daryoning har yarmida ko'priklar soni.
  riverWidth: 16,
  bridges: 2,

  // Mayda ko'llar: har chorakda nechta va radiusi (plitka). 0 = yo'q.
  ponds: 8,
  pondRadiusMin: 2,
  pondRadiusMax: 4,

  // O'rmon: har chorakda nechta bo'lak va bir bo'lakdagi plitkalar soni. 0 bo'lak = o'rmon yo'q.
  forestClusters: 40,
  forestClusterMin: 15,
  forestClusterMax: 50,

  // Yakka daraxtlar: har chorakda nechta (o'tib bo'lmaydi). 0 = yo'q.
  trees: 150,

  // Xarita o'rta chiziqlari bo'ylab o'rmonsiz yo'lak kengligi (plitka).
  centerCorridor: 2,

  // Neft quduqlari: har chorakda nechta (jami ×4). 1..4.
  wellsPerQuadrant: 4,
  // Quduq zonadan kamida shuncha plitka uzoqda.
  wellMinDistFromZone: 8,
  // Bir chorakdagi quduqlar orasidagi eng kam masofa (plitka).
  wellMinDistBetween: 8,

  // Bulutlar: xarita ustida suzib yuradigan bezak (o'yinga ta'sir qilmaydi). 0 = yo'q.
  clouds: 40,

  // Tuman (Generals'dagidek): true — har davlat faqat o'z askarlari va binolari ko'rgan joyni ko'radi,
  // hali borilmagan joy qora. false — hamma hamma narsani ko'radi.
  fogOfWar: true,

  // Xarita boshidan ochiq (Generals'ning onlayn o'yinidagidek, qonun 05, 9-band): true — butun xarita relyefi
  // boshidan "ilgari ko'rilgan" (qorong'i), dushman esa faqat ko'rib turganda ko'rinadi.
  // false — faqat o'z hududi ma'lum, qolgani qora (razvedka bilan ochiladi).
  startExplored: true,
};
