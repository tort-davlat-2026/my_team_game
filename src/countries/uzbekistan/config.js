// config.js — O'zbekiston davlati sozlamasi (egasi: Fozil).
// O'yin uslubi (TZ, Fozil 2-vazifa): "Mustahkam mudofaa va qarshi hujum" — bazani himoya qilish oson,
// dushman kuchsizlanganda qaytarib zarba beradi. Erta hujumda sustroq.
// Qoidalar: CONTRACTS.md §9.1, qonun 02-jang 16-band (o'ziga xoslik faqat config orqali).
//
// Ball hisobi (byudjet 8, BALANCE.POINT_BUDGET):
// | Birlik     | Ko'rsatkich | O'zgarish | Foydali/zararli | Ball |
// | ---------- | ----------- | --------- | --------------- | ---- |
// | piyoda     | hp          | +20%      | foydali         | +4   |
// | piyoda     | range       | +10%      | foydali         | +2   |
// | tank       | cost        | −15%      | foydali         | +3   |
// | artilleriya| damage      | −5%       | zararli         | −1   |
// | JAMI       |             |           |                 | 8 = 8 |
// Turnir natijasiga qarab faqat shu modifierlar sozlanadi (g'alaba ulushi 15–35%).

export default {
  // Strategik qurol: bitta katta portlash — markazda 1750, 6 plitkada 150 gacha kamayadi, har 6 daqiqada (qonun 03, 7-band)
  superweapon: 'bomba',
  id: 'uzbekistan',
  name: "O'zbekiston",
  colors: { primary: '#22c55e', secondary: '#0e7490' },
  emblem: 'cotton',

  // Modifierlar foizda: −20..+20, 5 ga karrali. Foydali +5% (narxda −5%) = 1 ball, zararli = −1 ball. Jami ≤ 8.
  modifiers: {
    infantry: { hp: 20, damage: 0, speed: 0, range: 10, cost: 0 },
    tank: { hp: 0, damage: 0, speed: 0, range: 0, cost: -15 },
    artillery: { hp: 0, damage: -5, speed: 0, range: 0, cost: 0 },
  },

  // "Tog' otryadi": og'ir qurollangan piyoda guruhi — jon ko'p, piyodaga qarshi juda kuchli,
  // texnika va binoga qarshi sustroq. Kazarmada chiqadi, shuning uchun zavodsiz ham mudofaa qiladi.
  // Kuch formulasi (costFormula.powerRatio) bo'yicha ≈ 1.45 × tank (chegara 1.6), narxi ≈ 290.
  special: {
    name: "Tog' otryadi",
    archetype: 'infantry',
    producedAt: 'barracks',
    hp: 750,
    damage: 35, // soniyasiga
    range: 5, // plitka
    speed: 1.3, // plitka/soniya — tankdan biroz tez, piyodadan sekin
    buildTime: 15, // soniya
    vsInfantry: 1.6, // piyodaga qarshi kuchli
    vsVehicle: 0.9,
    vsBuilding: 0.8,
  },

  // Qobiliyat "Mustahkamlash" (fortify): binolar 40% ta'mirlanadi, zirh +30% (davomiyligi shablonda — 10 s).
  // Qayta tiklanish formulaga ko'ra ≈ 95 s.
  ability: { type: 'fortify', repair: 40, armor: 30 },

  aiPersonality: {
    aggression: 0.4, // 0..1 — erta hujumga shoshilmaydi
    expandPriority: 0.7, // 0..1 — quduqlarga qiziqish yuqori
    preferredUnits: ['infantry', 'special', 'tank'],
    attackWhenArmyValue: 1800, // katta qo'shin yig'ib, keyin qarshi hujum
  },
};
