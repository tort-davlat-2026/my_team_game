// config.js — AQSh davlati sozlamasi (egasi: Savron).
// O'yin uslubi: "Texnologik ustunlik" — kam, lekin qimmat va kuchli texnika. Sekin boshlaydi, o'rta o'yinda kuchli.
//
// Ball hisobi (byudjet 8):
// | Birlik  | Ko'rsatkich | O'zgarish | Foydali/zararli | Ball |
// | ------- | ----------- | --------- | --------------- | ---- |
// | tank    | hp          | +20%      | foydali         | +4   |
// | tank    | damage      | +20%      | foydali         | +4   |
// | tank    | cost        | +15%      | zararli         | −3   |
// | piyoda  | speed       | −10%      | zararli         | −2   |
// | JAMI    |             |           |                 | 3 ≤ 8 |
// Turnir natijasiga qarab faqat shu modifierlar sozlanadi (g'alaba ulushi 15–35%).

export default {
  superweapon: 'bomba',
  id: 'usa',
  name: 'AQSh',
  colors: { primary: '#3b82f6', secondary: '#1e3a8a' },
  emblem: 'star',

  modifiers: {
    infantry: { hp: 0, damage: 0, speed: -10, range: 0, cost: 0 },
    tank: { hp: 20, damage: 20, speed: 0, range: 0, cost: 15 },
    artillery: { hp: 0, damage: 0, speed: 0, range: 0, cost: 0 },
  },

  // "Og'ir tank": juda ko'p jon, sekin, piyodaga qarshi kuchsiz, bino va tanklarga kuchli.
  // Tavsiya etilgan kuch formulasi (CONTRACTS.md) bo'yicha ≈ 1.57 × tank (chegara 1.6).
  special: {
    name: "Og'ir tank",
    archetype: 'vehicle',
    producedAt: 'factory',
    hp: 900,
    damage: 40,
    range: 5,
    speed: 0.8,
    buildTime: 18,
    vsInfantry: 0.6,
    vsVehicle: 1.3,
    vsBuilding: 1.5,
  },

  ability: { type: 'airStrike', radius: 3, damage: 180 },

  aiPersonality: {
    aggression: 0.5,
    expandPriority: 0.4,
    preferredUnits: ['tank', 'special', 'artillery'],
    attackWhenArmyValue: 1500,
  },
};
