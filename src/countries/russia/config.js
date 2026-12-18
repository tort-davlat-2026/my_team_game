// config.js — Rossiya davlati sozlamasi (egasi: Sardor).
// O'yin uslubi: "Ommaviy qo'shin va artilleriya" — arzon piyoda ko'p, uzoqdan artilleriya bosimi, tanklari zaifroq.
// Qoidalar: docs/TZ.md "Balans tizimi" va CONTRACTS.md §9.1. Reja o'qituvchi tomonidan tasdiqlangan (Issue #16).
//
// Ball hisobi (foydali +5% yoki narx −5% = +1 ball, zararli = −1 ball, jami ≤ 8):
// | Birlik     | Ko'rsatkich | Foiz | Ball |
// | ---------- | ----------- | ---- | ---- |
// | piyoda     | cost        | −20  |  +4  |  arzon — bir xil pulga ko'proq askar ("tezroq ko'payadi")
// | piyoda     | hp          | +10  |  +2  |
// | piyoda     | speed       |  +5  |  +1  |
// | artilleriya| range       | +15  |  +3  |  uzoqdan bosim: 9 → 10.35 plitka
// | tank       | hp          | −10  |  −2  |  tanklari zaifroq
// |            |             |      | = 8  |

export default {
  superweapon: 'zalp',
  id: 'russia',
  name: 'Rossiya',
  colors: { primary: '#ef4444', secondary: '#7f1d1d' },
  emblem: 'shield',

  modifiers: {
    infantry: { hp: 10, damage: 0, speed: 5, range: 0, cost: -20 },
    tank: { hp: -10, damage: 0, speed: 0, range: 0, cost: 0 },
    artillery: { hp: 0, damage: 0, speed: 0, range: 15, cost: 0 },
  },

  // "Raketa qurilmasi": o'yindagi eng uzoq masofa (13 plitka), piyoda tezligida yuradi, bir zarbada 3 ta raketa
  // (har biri 1 plitka splash), joni kam — yaqin jangga kirmasligi kerak.
  // Kuch (costFormula.powerRatio): ≈ 1.52 × tank (chegara 1.6) → narx ≈ 305, kuchli bo'lgani uchun qimmatroq.
  special: {
    name: 'Raketa qurilmasi',
    archetype: 'vehicle',
    producedAt: 'factory',
    hp: 160, // juda uzoq va tez — evaziga joni kam
    damage: 95, // soniyasiga, 3 raketaga bo'linadi (salvo — asosiy kuchi shu)
    range: 13, // plitka (artilleriya 9, minora 6)
    speed: 1.6, // plitka/soniya — oddiy piyoda tezligi (UNIT_STATS.infantry.speed)
    buildTime: 18, // soniya
    vsInfantry: 1.3, // piyoda to'dasiga eng xavfli
    vsVehicle: 0.8, // tankka qarshi zaifroq (tanklar uni quvib yetadi)
    vsBuilding: 1.1, // minora va devorlarni uzoqdan buzadi
    minRange: 3, // 3 plitkadan yaqinga otolmaydi
    splash: 1, // har raketa 1 plitka radiusga
    projectiles: 3, // bir zarbada 3 raketa
  },

  // Muzlatish: 4 plitka radiusdagi dushman 8 soniya 50% sekin yuradi.
  ability: { type: 'freeze', radius: 4, slow: 50, duration: 8 },

  aiPersonality: {
    aggression: 0.7,
    expandPriority: 0.6,
    preferredUnits: ['infantry', 'artillery', 'special'],
    attackWhenArmyValue: 1000,
  },
};
