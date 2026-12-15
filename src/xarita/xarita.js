// xarita.js — XARITA REJASI (egasi: o'qituvchi). Faqat shu fayldagi raqamlarni o'zgartiring.
//
// Xarita 4 ta teng chorakdan iborat: bitta chorak shu sozlamalar bo'yicha yasaladi va
// 4 tomonga aks ettiriladi (hamma davlat uchun adolatli). Har chorak burchagida bitta davlat zonasi.
//
// O'zgartirgandan keyin tekshiring:
//   npm run xarita            — xaritani terminalda chizadi va xatolarni ko'rsatadi
//   npm run xarita -- 7       — boshqa urug' (seed) bilan
//   npm test                  — hamma testlar
//   npm run dev               — o'yinda ko'rish (?seed=7 bilan boshqa xarita)
//
// Diqqat: zonaSize ni kichraytirsangiz, o'quvchilarning base.js dagi binolari zonadan chiqib
// qolishi mumkin — `npm run validate` buni ko'rsatadi.

export default {
  // Xarita tomoni, plitkada (1 plitka = 32 px). Juft son, 64..160. Standart: 96.
  mapTiles: 96,

  // Har davlat zonasi (boshlang'ich baza hududi) tomoni, plitkada. 16..xarita yarmi−16. Standart: 24.
  zoneSize: 24,

  // Zona atrofida o'rmonsiz bo'sh chiziq (plitka). Standart: 3.
  zoneClearMargin: 3,

  // Markazdagi ko'l radiusi (plitka). 0 = ko'l yo'q. Standart: 7.
  lakeRadius: 7,

  // O'rmon: har chorakda nechta bo'lak va bir bo'lakdagi plitkalar soni. 0 bo'lak = o'rmon yo'q.
  forestClusters: 9,
  forestClusterMin: 10,
  forestClusterMax: 26,

  // Xarita o'rta chiziqlari bo'ylab o'rmonsiz yo'lak kengligi (plitka). Standart: 2.
  centerCorridor: 2,

  // Neft quduqlari: har chorakda nechta (jami ×4). 1..4. Standart: 2 (jami 8).
  wellsPerQuadrant: 2,
  // Quduq zonadan kamida shuncha plitka uzoqda. Standart: 8.
  wellMinDistFromZone: 8,
  // Bir chorakdagi quduqlar orasidagi eng kam masofa (plitka). Standart: 8.
  wellMinDistBetween: 8,
};
