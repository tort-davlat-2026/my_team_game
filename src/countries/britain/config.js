// config.js — Britaniya davlati sozlamasi (egasi: Salohiddin).
// Qoidalar: CONTRACTS.md §9.1, qonun README 1-qoida (farq faqat config va zona orqali), validator: `npm run validate`.
//
// USLUB: "Tez va ayyor" (docs/tz/salohiddin.md) — tez piyoda va tanklar, erta quduq egallash,
// yashirin (kamuflyaj) hujum. Evaziga artilleriya va tank joni biroz kam: katta to'qnashuvda zaifroq.
//
// Ball hisobi (foydali +5% = +1, zararli = −1; jami ≤ 8):
// | Birlik     | hp   | damage | speed | range | cost | Ball |
// | piyoda     |  0   |  +10   |  +15  |   0   |  0   | +5   |
// | tank       | −5   |  +10   |  +15  |   0   |  0   | +4   |
// | artilleriya| −10  |   0    |   0   |  +5   |  0   | −1   |
// Jami: 5 + 4 − 1 = 8 (to'liq byudjet).

export default {
  superweapon: 'nur',
  id: 'britain',
  name: 'Britaniya',
  colors: { primary: '#a855f7', secondary: '#4c1d95' },
  emblem: 'crown',

  // Modifierlar foizda: −20..+20, 5 ga karrali (CONTRACTS §9.1)
  modifiers: {
    infantry: { hp: 0, damage: 10, speed: 15, range: 0, cost: 0 },
    tank: { hp: -5, damage: 10, speed: 15, range: 0, cost: 0 },
    artillery: { hp: -10, damage: 0, speed: 0, range: 5, cost: 0 },
  },

  // Maxsus birlik: "Chaqmoq" — tez reyd tanki. Zavodda chiqadi, uzoqroqdan otadi, piyodaga va binoga kuchli.
  // Kuch (costFormula.powerRatio) ≈ 1.59 ≤ 1.6, narxi ≈ 320 (formula o'zi hisoblaydi).
  // Nega texnika (piyoda emas): 3D ko'rinishda maxsus birlik og'ir zanjirli korpus bilan chiziladi (skill oyin-dizayni, 15).
  special: {
    name: 'Chaqmoq',
    archetype: 'vehicle',
    producedAt: 'factory',
    hp: 550,
    damage: 45, // soniyasiga
    range: 6, // plitka
    speed: 1.7, // plitka/soniya — tankdan (1.2) ancha tez
    buildTime: 16, // soniya
    vsInfantry: 1.2,
    vsVehicle: 1.0,
    vsBuilding: 1.1,
  },

  // Maxsus qobiliyat: kamuflyaj — 10 ta birlik 12 soniya ko'rinmaydi (shablon oralig'i: units 5–15, duration 8–15).
  // Qayta tiklanish formuladan: ≈ 92 s.
  ability: { type: 'camouflage', units: 10, duration: 12 },

  aiPersonality: {
    aggression: 0.6, // 0..1 — hujumga moyil
    expandPriority: 0.8, // 0..1 — quduqlarni erta egallaydi
    preferredUnits: ['infantry', 'special', 'tank'],
    attackWhenArmyValue: 900, // qo'shin qiymati shunga yetganda birinchi to'lqin
  },
};
