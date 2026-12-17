// config.js — NAMUNA davlat sozlamasi (egasi: Savron). Yangi davlat shu fayldan nusxa olib boshlanadi.
// Qoidalar: docs/TZ.md "Balans tizimi" va CONTRACTS.md "Davlat sxemasi".

export default {
  superweapon: 'nur',
  id: 'template', // davlat papkasida: 'usa' | 'russia' | 'britain' | 'uzbekistan'
  name: 'Namuna',
  colors: { primary: '#9ca3af', secondary: '#4b5563' }, // '#rrggbb'
  emblem: 'circle', // 'star' | 'shield' | 'crown' | 'cotton' | 'circle'

  // Modifierlar foizda: −20..+20, 5 ga karrali. Foydali +5% (narxda −5%) = 1 ball, zararli = −1 ball. Jami ≤ 8.
  modifiers: {
    infantry: { hp: 0, damage: 0, speed: 0, range: 0, cost: 0 },
    tank: { hp: 0, damage: 0, speed: 0, range: 0, cost: 0 },
    artillery: { hp: 0, damage: 0, speed: 0, range: 0, cost: 0 },
  },

  // Maxsus birlik: ko'rsatkichlari erkin, narxini costFormula hisoblaydi. Kuchi ≤ tank × 1.6.
  special: {
    name: 'Maxsus birlik',
    archetype: 'vehicle', // 'infantry' | 'vehicle'
    producedAt: 'factory', // 'barracks' | 'factory'
    hp: 450,
    damage: 35, // soniyasiga
    range: 5, // plitka
    speed: 1.2, // plitka/soniya
    buildTime: 12, // soniya
    vsInfantry: 1, // zarar ko'paytuvchilari (ixtiyoriy, standart 1)
    vsVehicle: 1,
    vsBuilding: 1,
  },

  // Maxsus qobiliyat: 5 shablondan biri, parametrlar ruxsat etilgan oraliqda.
  ability: { type: 'airStrike', radius: 2, damage: 100 },

  aiPersonality: {
    aggression: 0.5, // 0..1
    expandPriority: 0.5, // 0..1 — quduqlarga qiziqish
    preferredUnits: ['infantry', 'tank', 'artillery'],
    attackWhenArmyValue: 1000, // qo'shin qiymati shunga yetganda hujum
  },
};
