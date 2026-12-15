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
  id: 'russia',
  name: 'Rossiya',
  colors: { primary: '#ef4444', secondary: '#7f1d1d' },
  emblem: 'shield',

  modifiers: {
    infantry: { hp: 10, damage: 0, speed: 5, range: 0, cost: -20 },
    tank: { hp: -10, damage: 0, speed: 0, range: 0, cost: 0 },
    artillery: { hp: 0, damage: 0, speed: 0, range: 15, cost: 0 },
  },

  // "Raketa qurilmasi": juda uzoqqa otadi, bir zarbada 3 ta raketa (har biri 1 plitka splash), sekin, joni kam.
  // Kuch (CONTRACTS §8.3 tavsiya formulasi): ≈ 1.02 × tank (chegara 1.6).
  special: {
    name: 'Raketa qurilmasi',
    archetype: 'vehicle',
    producedAt: 'factory',
    hp: 220,
    damage: 95, // soniyasiga, 3 raketaga bo'linadi (salvo — asosiy kuchi shu)
    range: 11, // plitka
    speed: 0.8, // plitka/soniya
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
