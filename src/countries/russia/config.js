// config.js — Rossiya davlati sozlamasi (egasi: Sardor).
// O'yin uslubi: "Og'ir zirh" — o'yindagi eng baquvvat tanklar (jon, zarar va tezlik eng yuqori chegarada),
// orqasida uzoqdan otuvchi Raketa qurilmasi. Evaziga piyoda zaifroq. (Sardor qarori, 2026-12-22.)
// Qoidalar: CLAUDE.md "Asosiy qoidalar hamma davlat uchun bir xil" — farq faqat config ballari orqali.
//
// Ball hisobi (foydali +5% yoki narx −5% = +1 ball, zararli = −1 ball, jami ≤ 8; har biri −20..+20%):
// | Birlik | Ko'rsatkich | Foiz | Ball |
// | ------ | ----------- | ---- | ---- |
// | tank   | hp          | +20  |  +4  |  eng yuqori chegara
// | tank   | damage      | +20  |  +4  |  eng yuqori chegara
// | tank   | speed       | +10  |  +2  |
// | piyoda | hp          | −10  |  −2  |  evaziga piyoda zaifroq
// |        |             |      | = 8  |

export default {
  superweapon: 'zalp',
  id: 'russia',
  name: 'Rossiya',
  colors: { primary: '#ef4444', secondary: '#7f1d1d' },
  emblem: 'shield',

  // Buyruq paneli, holat paneli va V-oynadagi nomlar (faqat ko'rinish). Haqiqiy texnika nomi ishlatilmaydi (skill
  // oyin-dizayni, 12-bo'lim), shuning uchun harbiy uslubdagi o'z belgilarimiz: indeks + o'zbekcha nom.
  unitNames: {
    tank: "PT-21 Po'lat",
    artillery: 'SG-152 Zarb',
    zenit: 'HM-30 Qalqon',
    fighter: 'QS-50 Lochin',
    attackJet: "HS-25 Tig'",
    helicopter: "JV-52 Bo'ron",
    drone: "BD-7 Qirg'iy",
    ship: 'RK-3 Shimol',
    submarine: 'SK-9 Chuqurlik',
    infantry: 'Avtomatchi',
    rocket: 'Granatomyotchi',
  },

  modifiers: {
    infantry: { hp: -10, damage: 0, speed: 0, range: 0, cost: 0 },
    tank: { hp: 20, damage: 20, speed: 10, range: 0, cost: 0 },
    artillery: { hp: 0, damage: 0, speed: 0, range: 0, cost: 0 },
  },

  // "Raketa qurilmasi": o'yindagi eng uzoq masofa (13 plitka), piyoda tezligida yuradi, bir zarbada 3 ta raketa
  // (har biri 1 plitka splash), joni kam — yaqin jangga kirmasligi kerak.
  // Kuch (costFormula.powerRatio): ≈ 1.52 × tank (chegara 1.6) → narx ≈ 305, kuchli bo'lgani uchun qimmatroq.
  special: {
    name: 'RT-13 Yashin', // raketali tank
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
    preferredUnits: ['tank', 'special', 'artillery'],
    attackWhenArmyValue: 1000,
  },
};
