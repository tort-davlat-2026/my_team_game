// constants.js — o'yindagi BARCHA raqamlar shu yerda (egasi: Savron).
// Boshqa fayllarda "sehrli raqam" yozilmaydi: shu yerdan import qilinadi.
// O'zgartirish faqat Savronning PR'i orqali (balans raqamlari — jamoa kelishuvi bilan).
// ISTISNO: xarita o'lchami va relyefi o'qituvchining src/xarita/xarita.js faylidan olinadi.

import MAP_PLAN from '../../xarita/xarita.js';
import { assertMapConfig } from './mapConfig.js';

// ---------------------------------------------------------------------------
// Davlatlar
// ---------------------------------------------------------------------------

/** Davlat ID'lari. Tartib muhim: buyruqlar va hisob-kitob shu tartibda yuradi. */
export const COUNTRY_IDS = Object.freeze(['usa', 'russia', 'britain', 'uzbekistan']);

/** Har davlat bazasining burchagi: o'ngdagilar x bo'yicha, pastdagilar y bo'yicha aks ettiriladi. */
export const CORNERS = Object.freeze({
  usa: Object.freeze({ flipX: false, flipY: false }), // shimoli-g'arb (chap-yuqori)
  russia: Object.freeze({ flipX: true, flipY: false }), // shimoli-sharq (o'ng-yuqori)
  britain: Object.freeze({ flipX: false, flipY: true }), // janubi-g'arb (chap-past)
  uzbekistan: Object.freeze({ flipX: true, flipY: true }), // janubi-sharq (o'ng-past)
});

// ---------------------------------------------------------------------------
// Vaqt
// ---------------------------------------------------------------------------

/** Simulyatsiya soniyasiga 10 tik. */
export const TICKS_PER_SECOND = 10;
/** Bitta tik necha millisekund. */
export const TICK_MS = 1000 / TICKS_PER_SECOND;
/** O'yinning eng uzun davomiyligi: 25 daqiqa. */
export const MAX_GAME_SECONDS = 25 * 60;
/** 25 daqiqa = 15000 tik. Shundan keyin ochko bo'yicha g'olib. */
export const MAX_GAME_TICKS = MAX_GAME_SECONDS * TICKS_PER_SECOND;

// ---------------------------------------------------------------------------
// Xarita
// ---------------------------------------------------------------------------

/** 1 plitka necha piksel. */
export const TILE_SIZE = 32;
/**
 * O'qituvchining xarita rejasi (src/xarita/xarita.js), tekshirilgan.
 * Reja noto'g'ri bo'lsa, o'yin shu yerda aniq o'zbekcha xato bilan to'xtaydi.
 */
export const MAP_CONFIG = Object.freeze({ ...assertMapConfig(MAP_PLAN) });

/** Xarita tomoni plitkada (standart 96). O'qituvchi xarita.js da belgilaydi. */
export const MAP_TILES = MAP_CONFIG.mapTiles;
/** Xarita kengligi piksellarda (standart 3072). */
export const MAP_PX = MAP_TILES * TILE_SIZE;
/** Davlat zonasi (baza hududi) burchakda BASE_SIZE×BASE_SIZE plitka (standart 24). Mahalliy koordinata 0..BASE_SIZE−1. */
export const BASE_SIZE = MAP_CONFIG.zoneSize;
/** Zona xarita burchagidan shuncha plitka ichkarida (ikkala tomondan). O'qituvchi belgilaydi. */
export const ZONE_OFFSET = MAP_CONFIG.zoneOffset;

/** Plitka turlari (grid.terrain qiymatlari). */
export const TERRAIN = Object.freeze({
  GRASS: 0, // o'tsa bo'ladi
  WATER: 1, // ko'l, o'tib bo'lmaydi
  FOREST: 2, // o'rmon, o'tib bo'lmaydi
});

/** Xarita yaratish sozlamalari (MapGen). Relyef raqamlari o'qituvchining xarita.js faylidan. */
export const MAPGEN = Object.freeze({
  LAKE_RADIUS: MAP_CONFIG.lakeRadius, // markaziy ko'l radiusi (plitka), 0 = ko'l yo'q
  FOREST_CLUSTERS_PER_QUADRANT: MAP_CONFIG.forestClusters, // har chorakda o'rmon bo'laklari soni
  FOREST_CLUSTER_MIN: MAP_CONFIG.forestClusterMin, // bitta bo'lakdagi eng kam plitka
  FOREST_CLUSTER_MAX: MAP_CONFIG.forestClusterMax, // bitta bo'lakdagi eng ko'p plitka
  PONDS_PER_QUADRANT: MAP_CONFIG.ponds, // har chorakda mayda ko'llar
  POND_RADIUS_MIN: MAP_CONFIG.pondRadiusMin, // mayda ko'l radiusi (plitka)
  POND_RADIUS_MAX: MAP_CONFIG.pondRadiusMax,
  POND_PLACE_TRIES: 100, // bitta mayda ko'l uchun joy qidirish urinishlari
  TREES_PER_QUADRANT: MAP_CONFIG.trees, // har chorakda yakka daraxtlar
  TREE_PLACE_TRIES_FACTOR: 4, // yakka daraxt uchun urinishlar = soni × shu
  BASE_CLEAR_MARGIN: MAP_CONFIG.zoneClearMargin, // zona atrofida o'rmonsiz chiziq (plitka)
  WELLS_PER_QUADRANT: MAP_CONFIG.wellsPerQuadrant, // har chorakda quduqlar (jami ×4)
  WELL_CLEAR_RADIUS: 2, // quduq atrofi bo'sh (plitka)
  WELL_MIN_DIST_FROM_BASE: MAP_CONFIG.wellMinDistFromZone, // quduq zonadan kamida shuncha uzoqda
  WELL_MIN_DIST_FROM_LAKE: 3, // quduq ko'l chetidan kamida shuncha uzoqda
  WELL_MIN_DIST_BETWEEN: MAP_CONFIG.wellMinDistBetween, // bir chorakdagi quduqlar orasidagi masofa
  WELL_PLACE_TRIES: 300, // bitta quduq uchun joy qidirish urinishlari
  CENTER_CORRIDOR: MAP_CONFIG.centerCorridor, // xarita o'rta chiziqlari bo'ylab o'rmonsiz yo'lak (plitka)
  MAX_ATTEMPTS: 30, // yaroqli xarita chiqmasa, qayta urinishlar soni
});

/**
 * Tuman (fog of war). Har davlat faqat o'z birlik va binolari ko'rgan plitkalarni ko'radi.
 * Ko'rish radiusi plitkada: birlik — range + UNIT_SIGHT_BONUS (kamida UNIT_SIGHT_MIN), bino — BUILDING_SIGHT.
 */
export const FOG = Object.freeze({
  ENABLED: MAP_CONFIG.fogOfWar, // o'qituvchi xarita.js da yoqadi/o'chiradi
  UNIT_SIGHT_BONUS: 2,
  UNIT_SIGHT_MIN: 6,
  BUILDING_SIGHT: Object.freeze({ hq: 9, barracks: 5, factory: 5, tower: 8, wall: 2 }),
  HIDDEN: 0, // hali ko'rilmagan
  EXPLORED: 1, // ilgari ko'rilgan, hozir ko'rinmaydi (relyef va quduqlar ko'rinadi, dushman yo'q)
  VISIBLE: 2, // hozir ko'rinadi
});

/** Jami neft quduqlari. */
export const WELL_COUNT = MAPGEN.WELLS_PER_QUADRANT * 4;

// ---------------------------------------------------------------------------
// Iqtisod
// ---------------------------------------------------------------------------

/** Boshlang'ich pul. */
export const START_MONEY = 300;
/** Shtab har soniyada beradigan pul. */
export const HQ_INCOME_PER_SEC = 4;
/** Egallangan quduq har soniyada beradigan pul. */
export const WELL_INCOME_PER_SEC = 2;
/** Quduqni egallash uchun piyoda shu masofada turishi kerak (plitka). */
export const WELL_CAPTURE_RADIUS = 2;
/** Quduqni egallash uchun shuncha soniya turish kerak (yaqinda dushman bo'lmasa). */
export const WELL_CAPTURE_SECONDS = 8;
/** Bino faqat shtab yoki o'z binosidan shu radiusda quriladi (plitka). */
export const BUILD_RADIUS = 10;
/** Qurilish vaqti = narx ÷ 20 soniya. */
export const BUILD_TIME_DIVISOR = 20;
/** Bekor qilingan ishlab chiqarishda qaytariladigan ulush (1 = to'liq). */
export const CANCEL_REFUND_RATIO = 1;
/** Bitta binoning navbatidagi eng ko'p birlik. */
export const PRODUCTION_QUEUE_MAX = 5;

// ---------------------------------------------------------------------------
// Binolar (asosiy qiymatlar). w,h — plitkalarda.
// ---------------------------------------------------------------------------

export const BUILDING_TYPES = Object.freeze(['hq', 'barracks', 'factory', 'tower', 'wall']);

export const BUILDING_STATS = Object.freeze({
  hq: Object.freeze({ cost: 0, hp: 2000, w: 4, h: 4, produces: Object.freeze([]) }),
  barracks: Object.freeze({ cost: 150, hp: 600, w: 3, h: 3, produces: Object.freeze(['infantry']) }),
  factory: Object.freeze({ cost: 300, hp: 900, w: 4, h: 3, produces: Object.freeze(['tank', 'artillery']) }),
  tower: Object.freeze({ cost: 120, hp: 500, w: 2, h: 2, produces: Object.freeze([]), damage: 12, range: 6 }),
  wall: Object.freeze({ cost: 10, hp: 200, w: 1, h: 1, produces: Object.freeze([]) }),
});

// ---------------------------------------------------------------------------
// Birliklar (asosiy qiymatlar). damage — soniyasiga, range/speed — plitkada.
// buildTime — soniyada. archetype: 'infantry' (piyoda) yoki 'vehicle' (texnika).
// ---------------------------------------------------------------------------

export const UNIT_TYPES = Object.freeze(['infantry', 'tank', 'artillery', 'special']);

export const UNIT_STATS = Object.freeze({
  infantry: Object.freeze({ cost: 50, hp: 100, damage: 10, range: 4, speed: 1.6, buildTime: 5, archetype: 'infantry' }),
  tank: Object.freeze({ cost: 200, hp: 450, damage: 35, range: 5, speed: 1.2, buildTime: 12, archetype: 'vehicle' }),
  artillery: Object.freeze({
    cost: 250, hp: 200, damage: 60, range: 9, speed: 0.9, buildTime: 15, archetype: 'vehicle',
    minRange: 3, // 3 plitkadan yaqinga otolmaydi
    splash: 1, // 1 plitka radiusga zarar
  }),
});

/** Zarar ko'paytuvchilari. */
export const DAMAGE_MULTIPLIERS = Object.freeze({
  TANK_VS_INFANTRY: 1.5, // tank piyodaga +50%
  INFANTRY_VS_VEHICLE: 0.5, // piyoda texnikaga −50%
  ARTILLERY_VS_BUILDING: 1.5, // artilleriya binolarga +50%
});

/** Zirhning eng katta ulushi: zarar × (1 − min(ARMOR_MAX, armor + effects.armor.bonus)). */
export const ARMOR_MAX = 0.9;

/** Bir davlatda bir vaqtda eng ko'p birlik. */
export const UNIT_CAP = 60;
/** Tiqilib qolgan birlik shuncha soniyadan keyin yo'lni qayta hisoblaydi. */
export const REPATH_SECONDS = 3;

/** Birliklar tizimi sozlamalari (Sardor ishlatadi; o'zgartirish — Savronga SO'ROV). */
export const UNIT_TUNING = Object.freeze({
  PATHS_PER_TICK: 20, // bir tikda ko'pi bilan nechta A* yo'l hisoblanadi (navbat)
  RADIUS_PX: Object.freeze({ infantry: 8, vehicle: 12 }), // itarilish va tanlash uchun radius
  ATTACK_INTERVAL_SECONDS: 1, // zarba oralig'i (damage — soniyasiga, shuning uchun 1 s da bir zarba = damage)
  PROJECTILE_SPEED: 12, // o'q tezligi, plitka/soniya
  ARTILLERY_PROJECTILE_SPEED: 7, // artilleriya snaryadi tezligi, plitka/soniya
  ARRIVE_DISTANCE_PX: 6, // nuqtaga shuncha yaqinlashsa "yetdi" hisoblanadi
  AUTO_ACQUIRE_BONUS: 1, // bo'sh turgan birlik nishonni range + shuncha plitkada sezadi
});

/** Sinov rejimi (?test=stress): 4 davlat × 60 birlik = 240 birlik — unumdorlikni tekshirish uchun. */
export const STRESS_TEST = Object.freeze({
  UNITS_PER_COUNTRY: 60,
  MIX: Object.freeze(['infantry', 'infantry', 'tank', 'artillery']), // aylanma tartibda
});

// ---------------------------------------------------------------------------
// Ochko va g'alaba
// ---------------------------------------------------------------------------

/** Har bir egallangan quduq uchun ochko. */
export const WELL_SCORE = 50;

// ---------------------------------------------------------------------------
// Balans tizimi (validateCountry, costFormula)
// ---------------------------------------------------------------------------

export const BALANCE = Object.freeze({
  POINT_BUDGET: 8, // har davlatda 8 ball
  MOD_MIN: -20, // modifier eng kami (%)
  MOD_MAX: 20, // modifier eng ko'pi (%)
  MOD_STEP: 5, // modifier qadami (%) — 1 ball
  MODIFIABLE_UNITS: Object.freeze(['infantry', 'tank', 'artillery']),
  MODIFIABLE_STATS: Object.freeze(['hp', 'damage', 'speed', 'range', 'cost']),
  SPECIAL_POWER_MAX_RATIO: 1.6, // maxsus birlik kuchi ≤ tank × 1.6
  SPECIAL_ARCHETYPES: Object.freeze(['infantry', 'vehicle']),
  SPECIAL_PRODUCED_AT: Object.freeze(['barracks', 'factory']),
});

/** Davlat emblemi uchun ruxsat etilgan shakllar (MapRenderer/HUD chizadi). */
export const EMBLEMS = Object.freeze(['star', 'shield', 'crown', 'cotton', 'circle']);

// ---------------------------------------------------------------------------
// Maxsus qobiliyatlar (5 ta shablon). [min, max] — ruxsat etilgan oraliq.
// ---------------------------------------------------------------------------

export const ABILITY_TYPES = Object.freeze(['airStrike', 'freeze', 'camouflage', 'mobilize', 'fortify']);

export const ABILITY_TEMPLATES = Object.freeze({
  airStrike: Object.freeze({ radius: [2, 4], damage: [100, 250], delaySeconds: 3 }),
  freeze: Object.freeze({ radius: [3, 5], slow: [30, 60], duration: [5, 10] }),
  camouflage: Object.freeze({ units: [5, 15], duration: [8, 15] }),
  mobilize: Object.freeze({ soldiers: [4, 10] }),
  fortify: Object.freeze({ repair: [20, 50], armor: [20, 40], duration: 10 }),
});

/** Qobiliyat qayta tiklanishining eng kam vaqti (soniya). */
export const ABILITY_MIN_COOLDOWN_SECONDS = 60;

// ---------------------------------------------------------------------------
// Boshlang'ich baza qoidalari (base.js)
// ---------------------------------------------------------------------------

// Zona erkin: bino turlari, soni, devor va bezak — davlat egasining xohishi.
// Adolat uchun faqat: shtab 1 ta, boshlang'ich binolar narxi byudjetdan oshmaydi, chiqish yo'llari bor.
export const BASE_RULES = Object.freeze({
  HQ_COUNT: 1, // shtab aynan 1 ta (shtab yiqilsa — davlat chiqadi)
  // Shtabdan tashqari boshlang'ich binolar va devorlarning BUILDING_STATS narxlari yig'indisi ≤ shu.
  // 790 = kazarma 150 + 2 minora 240 + 40 devor 400 (eski qat'iy bazaning narxi).
  START_BUILDINGS_BUDGET: 790,
  MIN_GATES: 2, // markazga kamida 2 chiqish yo'li
  GATE_WIDTH: 3, // har biri kamida 3 plitka keng
});

/**
 * Standart bezak (decor) turlari — faqat chiziladi, o'yinga ta'sir qilmaydi, plitkani band qilmaydi.
 * Davlat o'z zona.js faylida drawDecor bersa, o'zining yangi turlarini ham qo'sha oladi.
 */
export const DECOR_KINDS = Object.freeze(['emblemPole', 'helipad', 'tree', 'rock', 'sandbags', 'crates']);

// ---------------------------------------------------------------------------
// Ko'rinish (view) raqamlari — o'yin qoidasi emas, lekin raqamlar bir joyda turadi
// ---------------------------------------------------------------------------

export const VIEW = Object.freeze({
  SPEED_OPTIONS: Object.freeze([1, 2, 5, 10]), // tezlik tugmalari
  MAX_STEPS_PER_FRAME: 40, // bir kadrda eng ko'p tik (sekin kompyuterda qotib qolmaslik uchun)
  ZOOM_MIN: 0.5,
  ZOOM_MAX: 2,
  ZOOM_STEP: 0.1, // g'ildirak bir marta aylanganda
  PAN_SPEED: 900, // kamera tezligi, px/soniya (zoom 1 da)
  EDGE_SCROLL_MARGIN: 12, // ekran chetidan necha px ichida kamera suriladi
  RESULT_DELAY_MS: 1500, // o'yin tugagach natija sahnasigacha kutish
});

/** Tuman va bulutlar ko'rinishi (FogRenderer, CloudRenderer). */
export const SKY = Object.freeze({
  FOG_COLOR: 0x070a10, // tuman rangi
  FOG_HIDDEN_ALPHA: 1, // hali ko'rilmagan joy — butunlay qora
  FOG_EXPLORED_ALPHA: 0.55, // ilgari ko'rilgan joy — qorong'i
  CLOUD_COUNT: MAP_CONFIG.clouds, // bulutlar soni (o'qituvchi xarita.js da)
  CLOUD_SPEED_MIN: 6, // bulut tezligi, px/soniya
  CLOUD_SPEED_MAX: 16,
  CLOUD_WIND_X: 1, // shamol yo'nalishi (birlik vektor emas, nisbat)
  CLOUD_WIND_Y: 0.35,
  CLOUD_PUFFS_MIN: 4, // bitta bulutdagi "paxta" doiralari
  CLOUD_PUFFS_MAX: 8,
  CLOUD_PUFF_RADIUS_MIN: 28, // px
  CLOUD_PUFF_RADIUS_MAX: 64,
  CLOUD_SPREAD: 90, // doiralar bulut markazidan qancha tarqaladi, px
  CLOUD_ALPHA: 0.42,
  CLOUD_COLOR: 0xf8fafc,
  CLOUD_SHADOW_COLOR: 0x000000,
  CLOUD_SHADOW_ALPHA: 0.13,
  CLOUD_SHADOW_OFFSET: 70, // soya bulutdan pastga-o'ngga, px
});

/** Ranglar (hex son ko'rinishida, Phaser uchun). Davlat ranglari config.js da. */
export const COLORS = Object.freeze({
  BACKGROUND: 0x10141c,
  GRASS: 0x4d7c3a,
  GRASS_ALT: 0x557f40, // shaxmat naqshi uchun
  WATER: 0x2f6fa8,
  WATER_EDGE: 0x24598a,
  FOREST: 0x2c5a2a,
  FOREST_DARK: 0x1f4520,
  WELL: 0x1b1b1b,
  WELL_NEUTRAL: 0x9ca3af,
  TEXT: 0xe5e7eb,
  // Xarita uslubi (MapRenderer)
  GRASS_DARK: 0x3f6e2f, // o't: shovqin bo'yicha shu ikki rang orasida
  GRASS_LIGHT: 0x6a9a45,
  GRASS_BLADE_DARK: 0x355e27, // o't tolalari
  GRASS_BLADE_LIGHT: 0x86b35a,
  FLOWER_A: 0xf4e285, // mayda gullar
  FLOWER_B: 0xf8fafc,
  SAND: 0xcdb682, // ko'l qirg'og'i
  SAND_DARK: 0xb39c66,
  WATER_SHALLOW: 0x3f8fc4, // sayoz suv (qirg'oqda)
  WATER_DEEP: 0x1d4f86, // chuqur suv (markazda)
  WATER_FOAM: 0xd8eef8, // qirg'oqdagi ko'pik
  WATER_SPARKLE: 0xffffff, // suvdagi yaltirash
  FOREST_FLOOR: 0x2f5426, // daraxt ostidagi yer
  TREE_SHADOW: 0x10240e,
  TREE_LIGHT: 0x4f8a3a, // daraxt tojidagi yorug'lik
  BASE_GROUND: 0x8a8058, // baza ichidagi oyoq osti yer
  WELL_DIRT: 0x3b2f22, // quduq atrofidagi neftli tuproq
  WELL_GLOW: 0xfbbf24, // quduq "yonib-o'chishi"
  MAP_FRAME: 0x0b0f16, // xarita chegarasi
  BANNER_POLE: 0xcbd5e1, // bayroq ustuni
  BANNER_POLE_TOP: 0xfacc15, // ustun uchidagi shar
});

/** Xarita chizish uslubi (MapRenderer). Faqat ko'rinish: o'yin qoidalariga ta'sir qilmaydi. */
export const MAP_STYLE = Object.freeze({
  NOISE_SCALE_TILES: 7, // o't rangi dog'larining kattaligi (plitka)
  GROUND_SUBDIV: 4, // plitka shuncha × shuncha kichik katakka bo'linib bo'yaladi (silliq dog'lar)
  FOREST_FLOOR_MIX: 0.35, // o'rmon ostidagi yer qancha to'qlashadi (0..1)
  BLADES_PER_TILE: 3, // bitta plitkadagi o't tolalari
  FLOWER_CHANCE: 0.02, // plitkada gul bo'lish ehtimoli
  SHORE_DEPTH_TILES: 3, // shu chuqurlikdan keyin suv eng to'q rangda
  TREES_PER_TILE: 2, // o'rmon plitkasidagi daraxtlar
  BASE_GROUND_MIX: 0.3, // baza ichida yer rangi qancha aralashadi (0..1)
  BASE_CORNER_TILES: 3, // baza burchak belgilarining uzunligi
  SPARKLE_CHANCE: 0.3, // suv plitkasida yaltirash bo'lish ehtimoli
  SPARKLE_SPEED: 0.0025, // yaltirash tezligi (radian/ms)
  WELL_PULSE_SPEED: 0.004, // quduq yonib-o'chish tezligi (radian/ms)
  FRAME_WIDTH: 6, // xarita chegara chizig'i (px)
  // Davlat bayroqlari (o'yinning o'z bayroqlari: davlat ranglari + emblem; haqiqiy bayroq emas)
  BANNER_INSET_TILES: 1.5, // baza burchagidan ichkariga
  BANNER_POLE_HEIGHT: 64, // ustun balandligi (px)
  BANNER_WIDTH: 40, // mato eni (px)
  BANNER_HEIGHT: 26, // mato bo'yi (px)
  BANNER_SEGMENTS: 8, // mato bo'laklari (hilpirash silliqligi)
  BANNER_WAVE_AMPLITUDE: 3, // hilpirash balandligi (px)
  BANNER_WAVE_SPEED: 0.006, // hilpirash tezligi (radian/ms)
  BANNER_WAVE_LENGTH: 0.25, // mato bo'ylab to'lqin qisqaligi (radian/px)
  // Baza ustidagi davlat nomi (Issue #24)
  NAME_FONT_SIZE: 34, // px
  NAME_FONT: 'Arial Black, Arial, sans-serif', // tizim shrifti (tashqi shrift fayli yo'q)
  NAME_STROKE: 7, // matn atrofidagi to'q chiziq qalinligi (px)
  NAME_INSET_TILES: 1.6, // bazaning markazga qaragan chetidan ichkariga
  NAME_ALPHA: 0.92,
  // Emblem ustuni (base.js decor 'emblemPole') kattaligi
  EMBLEM_POLE_SCALE: 2.2,
});
