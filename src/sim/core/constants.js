// constants.js — o'yindagi BARCHA raqamlar shu yerda (egasi: Savron).
// Boshqa fayllarda "sehrli raqam" yozilmaydi: shu yerdan import qilinadi.
// O'zgartirish faqat Savronning PR'i orqali (balans raqamlari — jamoa kelishuvi bilan).
// ISTISNO: xarita o'lchami va relyefi o'qituvchining src/xarita/xarita.js faylidan olinadi.

import { ARSENAL } from './arsenal.js';
export { ARSENAL, arsenalAt } from './arsenal.js';
import MAP_PLAN from '../../xarita/xarita.js';
import { assertMapConfig } from './mapConfig.js';

// ---------------------------------------------------------------------------
// Davlatlar
// ---------------------------------------------------------------------------

/** Davlat ID'lari. Tartib muhim: buyruqlar va hisob-kitob shu tartibda yuradi. */
const cornerIds = ['usa', 'russia', 'britain', 'uzbekistan'];
export const COUNTRY_IDS = Object.freeze(MAP_PLAN.fifthBase ? [...cornerIds, 'germany'] : cornerIds);

/** Har davlat bazasining burchagi: o'ngdagilar x bo'yicha, pastdagilar y bo'yicha aks ettiriladi. */
export const CORNERS = Object.freeze({
  germany: Object.freeze({ flipX: false, flipY: false, shift: Math.floor(MAP_PLAN.mapTiles / 4) }),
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
/**
 * Onlayn (manba-kod R-2; Generals'da davriy CRC): har CHECKSUM_SECONDS da simulyatsiya holatining nazorat yig'indisi
 * (`world.checksum()`) `checksum` hodisasi bilan chiqadi; server o'zinikiga solishtiradi, mos kelmasa `desync` yuboradi.
 */
/**
 * MIN_PLAYERS — xonada shuncha o'yinchi bo'lsa, istalgan biri "Boshlash" bilan o'yinni boshlaydi;
 * bo'sh davlatlarni AI_DIFFICULTY darajadagi AI boshqaradi (server va har mijozda bir xil).
 */
export const ONLINE = Object.freeze({ CHECKSUM_SECONDS: 5, MIN_PLAYERS: 2, AI_DIFFICULTY: 'normal' });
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
  CLIFF: 3, // tepalik qoyasi, o'tib bo'lmaydi
  RUIN: 4, // egasiz xaroba bino, o'tib bo'lmaydi
  BRIDGE: 5, // daryo ustidagi ko'prik: quruqlik birligi ham, kema ham (ostidan) o'tadi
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
  RIVER_WIDTH: MAP_CONFIG.riverWidth, // daryo kengligi (plitka), 0 — daryo yo'q
  RIVER_MEANDER: 2, // daryo qirg'og'i shuncha plitka ilon izi bo'lib egiladi
  RIVER_MEANDER_PERIOD: 40, // ilon izi to'lqin uzunligi (plitka)
  BRIDGES: MAP_CONFIG.bridges, // har daryo yarmida ko'priklar soni
  BRIDGE_WIDTH: 4, // ko'prik kengligi (plitka)
  RIVER_BANK_CLEAR: 3, // daryo qirg'og'ida o'rmonsiz chiziq (plitka)
  PLATEAU: MAP_CONFIG.plateau, // zona tepalikda (qoya halqasi)
  CLIFF_DISTANCE: MAP_CONFIG.cliffDistance, // qoya zonadan shuncha uzoqda (plitka)
  CLIFF_THICKNESS: MAP_CONFIG.cliffThickness, // qoya qalinligi (plitka)
  RAMPS: MAP_CONFIG.ramps, // kirish yo'llari: 1 — diagonal, 2 — ikki yon, 3 — hammasi
  RAMP_WIDTH: MAP_CONFIG.rampWidth, // kirish yo'li kengligi (plitka)
  RAMP_APPROACH: 4, // kirish yo'li oldida qoya tashqarisida tozalanadigan masofa (plitka)
  APPROACH_GATHER_OUT: 8, // AI yo'llari (qonun 05, 8-band): to'planish nuqtasi qoya tashqi chetidan shuncha tashqarida
  HOME_WELL: MAP_CONFIG.homeWell, // har zona yonida o'z quduqi
  HOME_WELL_ZONE_DIST: 3, // uy qudug'i zonadan shuncha uzoqda (tepalik ichida)
  HOME_WELL_ALONG: 4, // uy qudug'i zona chetidan shuncha ichkarida (yon tomon bo'ylab)
  RUINS_PER_QUADRANT: MAP_CONFIG.ruins, // har chorakda xaroba binolar
  RUIN_SIZE_MIN: 2, // xaroba tomoni (plitka)
  RUIN_SIZE_MAX: 3,
  RUIN_RING_MIN: 3, // xaroba markaziy ko'l chetidan kamida shuncha uzoqda
  RUIN_RING_MAX: 16, // ... va ko'pi bilan shuncha uzoqda
  RUIN_GAP: 3, // xarobalar orasidagi eng kam bo'sh joy (plitka)
  RUIN_PLACE_TRIES: 200,
  MAX_ATTEMPTS: 30, // yaroqli xarita chiqmasa, qayta urinishlar soni
  // Ta'minot omborlari (qonun 05, 3-band). Hozircha standart joylar; o'qituvchi keyin xarita.js ga ko'chirishi mumkin.
  HOME_SUPPLY_ALONG: 2, // uy ombori: zonaning pastida, chap chetdan shuncha ichkarida (tepalik ichida)
  HOME_SUPPLY_OUT: 2, // ... zonadan shuncha pastda
  EXPANSION_SUPPLY_OUT: 12, // kengayish ombori: zona burchagidan diagonal bo'ylab shuncha tashqarida
  CENTER_PILE_OUT: 20, // kichik uyum: markaz tomonda, zona burchagidan shuncha tashqarida
  SUPPLY_WELL_GAP: 4, // quduq ombor markazidan kamida shuncha uzoqda
  SUPPLY_FOREST_CLEAR: 5, // ombor atrofida shuncha plitkagacha o'rmon tozalanadi (markaz va yig'uvchi joyi)
});

/**
 * Tuman (fog of war). Har davlat faqat o'z birlik va binolari ko'rgan plitkalarni ko'radi.
 * Ko'rish radiusi plitkada: birlik — range + UNIT_SIGHT_BONUS (kamida UNIT_SIGHT_MIN), bino — BUILDING_SIGHT.
 */
export const FOG = Object.freeze({
  ENABLED: MAP_CONFIG.fogOfWar, // o'qituvchi xarita.js da yoqadi/o'chiradi
  START_EXPLORED: MAP_CONFIG.startExplored, // true — butun xarita boshidan EXPLORED (qonun 05, 9-band)
  UNIT_SIGHT_BONUS: 2,
  UNIT_SIGHT_MIN: 6,
  BUILDING_SIGHT: Object.freeze({ airfield: 6, techCenter: 6, incomeBuilding: 5, superweapon: 5, hq: 9, barracks: 5, factory: 5, tower: 8, wall: 2, powerPlant: 5, supplyCenter: 5, port: 6 }),
  WELL_SIGHT: 4, // o'z qudug'i atrofini ko'rsatadi (plitka)
  HIDDEN: 0, // hali ko'rilmagan
  EXPLORED: 1, // ilgari ko'rilgan, hozir ko'rinmaydi (relyef va quduqlar ko'rinadi, dushman yo'q)
  VISIBLE: 2, // hozir ko'rinadi
  CLEAR_FACTOR: 1.5,
  LINGER_SECONDS: 5, // birlik ketgandan keyin joy shuncha soniya ochiq turadi (qonun 02, 12-band)
});

/** Jami neft quduqlari (uy quduqlari bilan). */
export const WELL_COUNT = MAPGEN.WELLS_PER_QUADRANT * 4 + (MAPGEN.HOME_WELL ? COUNTRY_IDS.length : 0);

// ---------------------------------------------------------------------------
// Iqtisod
// ---------------------------------------------------------------------------

/** Boshlanish: 'shtab' — faqat shtab bilan (Generals'dagidek), 'baza' — base.js dagi tayyor baza bilan. */
export const START_WITH = MAP_CONFIG.startWith;
/** Bazalar base.js dagi devorlar bilan o'raladimi (xarita.js → baseWalls). false — baza ochiq. */
export const BASE_WALLS = MAP_CONFIG.baseWalls;
/** Boshlang'ich binolar byudjeti (BASE_RULES.START_BUILDINGS_BUDGET): 'shtab' rejimida pul bo'lib beriladi. */
const START_BUILDINGS_BUDGET = 790;
/** Boshlang'ich pul ('shtab' rejimida tayyor baza o'rniga uning byudjeti ham qo'shiladi). */
export const START_MONEY = 300 + (START_WITH === 'shtab' ? START_BUILDINGS_BUDGET : 0);
/**
 * Cheksiz pul (o'qituvchi qarori, 2026-12-18; qonun 01, 20-band): ro'yxatdagi davlatning puli hech qachon
 * tugamaydi — har tik oxirida `amount` gacha to'ldiriladi. Ekranda "∞" ko'rinadi.
 */
export const UNLIMITED_MONEY = Object.freeze({ countries: Object.freeze(['germany']), amount: 1_000_000 });
/**
 * Hammasi ochiq (o'qituvchi qarori, 2026-12-18; qonun 03, 12-band): ro'yxatdagi davlat uchun bino va texnikaning
 * `requires` talabi yo'q — hammasi boshidan quriladi/chiqariladi. Bino chegarasi (`limit`) va kim chiqarishi o'zgarmaydi.
 */
export const UNLOCK_ALL = Object.freeze({ countries: Object.freeze(['germany']) });
/** Shtab har soniyada beradigan pul: Q2 dan 0 — pul ombor va quduqlardan (qonun 01, 11-band). */
export const HQ_INCOME_PER_SEC = 0;
/** Quduq egallanganda bir martalik pul (qonun 01, 10-band). */
export const WELL_CAPTURE_BONUS = 250;
/** Daromad binosi uchun to'lov davri (soniya) va miqdori. */
export const INCOME_BUILDING_INTERVAL = 10;
export const INCOME_BUILDING_PAYOUT = 25;
/** Egallangan quduq har WELL_PAYOUT_SECONDS soniyada shuncha pul beradi (qonun 01, 10-band). */
export const WELL_PAYOUT = 50;
export const WELL_PAYOUT_SECONDS = 12;
/** Quduqni egallash uchun piyoda shu masofada turishi kerak (plitka). */
export const WELL_CAPTURE_RADIUS = 2;
/** Quduqni egallash uchun shuncha soniya turish kerak (yaqinda dushman bo'lmasa). */
export const WELL_CAPTURE_SECONDS = 25;
// Q4, 03-3. Faqat stansiya kuchaytirishi bino bilan birga yo'qoladi.
export const UPGRADES = Object.freeze({
  // buildingSeconds / buildingRadius — dushman binosini egallash (qonun 02, 9-band, Q5): piyoda bino chetidan shuncha
  // plitka ichida shuncha soniya tursa — bino egasi almashadi
  capture: Object.freeze({ building: 'barracks', cost: 250, seconds: 30, buildingSeconds: 20, buildingRadius: 2 }),
  boost: Object.freeze({ building: 'powerPlant', cost: 125, seconds: 30, local: true, power: 5 }),
  ammunition: Object.freeze({ building: 'factory', cost: 400, seconds: 45, damage: 1.25 }),
  training: Object.freeze({ building: 'techCenter', cost: 375, seconds: 60, xp: 2 }),
  composite: Object.freeze({ building: 'techCenter', cost: 500, seconds: 60, damageTaken: 0.8 }),
  // Minalar (Salohiddin taklifi #80, o'qituvchi qarori 2026-12-19): Q4, kazarma yaxshilashi (qonun 02, 11-band)
  mines: Object.freeze({ building: 'barracks', cost: 300, seconds: 30 }),
});
/**
 * Minalar (qonun 02, 11-band; #80). Yaxshilash tugagach har qurib bitkazilgan bino (devordan tashqari) atrofiga
 * PER_BUILDING ta mina qo'yiladi. Dushman ko'rmaydi. Dushmanning yer birligi TRIGGER_TILES ga yaqinlashsa — portlaydi
 * (RADIUS ichidagi dushman birliklariga DAMAGE, zarar turi — portlash). Dushman QURUVCHISI esa minani tozalaydi.
 */
export const MINES = Object.freeze({
  PER_BUILDING: 4, // bino burchaklari oldida
  OFFSET_TILES: 1, // bino chetidan shuncha tashqarida
  TRIGGER_TILES: 0.7,
  RADIUS_TILES: 1.5,
  DAMAGE: 160,
});
export const CAPTURE_RESEARCH = UPGRADES.capture;
/** Guruh, transport va garnizon xizmatlari uchun umumiy qiymatlar. */
export const TACTICS = Object.freeze({
  SCATTER_TILES: 4, LINE_GAP: 1.3, FOLLOW_TILES: 2, POST_RADIUS: 15,
  GARAGE_RADIUS: 4, REPAIR_PER_SECOND: 0.025, SAFE_SECONDS: 5, SEATS: 4,
  BOARD_TILES: 1.65, FLANK_MIN: 8, FLANK_SHARE: 1 / 3, OUTPOST_MIN: 6, OUTPOST_RANGE: 32,
});

/** Garnizon zaiflashganda ichidagilar chiqariladi va kirish yopiladi. */
export const GARRISON = Object.freeze({
  SLOTS: 5, // bitta xarobaga nechta piyoda
  RANGE_BONUS_TILES: 1, // ichidan otish masofasi + shuncha plitka
  HP: 1500, // xaroba joni
  ARMOR: 0.3, // xaroba zirhi (zarar × (1 − shu))
  EVICT_HP_RATIO: 0.35, // joni shu ulushdan tushsa — hamma chiqadi, kirish yopiq
  ENTER_TILES: 1.5, // piyoda xaroba chetidan shuncha plitka ichida bo'lsa kiradi
  DAMAGE_TYPE: 'structure', // zirh jadvalida xaroba oddiy bino kabi
});
/**
 * Davolash manbalari (qonun 01, 16-band; manba-kod J-5): STACK false — bir tikda bitta manba tuzatadi (quruvchi/bino
 * ta'miri → general kuchi → veteran o'z-o'zini davolash tartibida, birinchisi oladi), tezliklar qo'shilmaydi.
 */
export const HEALING = Object.freeze({ STACK: false });
/** Quruvchi binodan shu masofada (plitka, bino chetidan) tursa quradi/ta'mirlaydi; yig'uvchi ham shu masofada yuklaydi. */
export const BUILDER_REACH = 2;
/** Ta'minot markazi ombor chetidan kamida shuncha plitka uzoqda quriladi (qonun 01, 3-band). */
export const SUPPLY_CENTER_GAP = 3;
/** Ishchi maqsadga yetolmasa shuncha marta qayta yuboriladi, keyin vazifa bekor (tiqilib qolmasin). */
export const WORKER_RETRIES = 5;
/**
 * Bekor quruvchi (qonun 01, 16-band; manba-kod I-4): vazifasiz va buyruqsiz shuncha soniya turgan quruvchi
 * BUILDER_BORED_TILES (bino chetidan, plitka) ichidagi shikastlangan o'z binosini o'zi ta'mirlaydi.
 */
export const BUILDER_BORED_SECONDS = 3;
export const BUILDER_BORED_TILES = BUILDER_REACH * 3;
/** Sotilgan bino narxining qaytadigan ulushi va sotish vaqti (qonun 01, 15-band). Qurilayotgan bino — 100%. */
export const SELL_REFUND_RATIO = 0.5;
export const SELL_SECONDS = 6;
/** Quruvchi ta'miri: soniyasiga maksimal jonning shu ulushi, bepul (qonun 01, 20-band). */
export const REPAIR_RATE = 0.02;
export const REPAIR_REACH = 2;
/** Qurilish vaqti = narx ÷ 20 soniya. */
export const BUILD_TIME_DIVISOR = 20;
/** Bekor qilingan ishlab chiqarishda qaytariladigan ulush (1 = to'liq). */
export const CANCEL_REFUND_RATIO = 1;
/** Bitta binoning navbatidagi eng ko'p birlik. */
export const PRODUCTION_QUEUE_MAX = 9;

/**
 * Ta'minot (qonun 01, 7–9-band; 05, 3-band). Ombor — xarita obyekti (egasi yo'q, o'tib bo'lmaydi), quti qayta tiklanmaydi.
 * big — katta ombor (tugasa bo'sh qoladi), pile/small — uyum (tugasa yo'qoladi).
 */
export const SUPPLY = Object.freeze({
  BOX_VALUE: 20, // 1 quti = 20 pul
  BOXES: Object.freeze({ big: 400, pile: 150, small: 50 }),
  SIZE: Object.freeze({ big: 3, pile: 2, small: 2 }), // tomoni, plitka
  COLLECTOR_BOXES: 4, // yig'uvchi bir safarda olib ketadigan quti
  BOX_LOAD_SECONDS: 0.5, // bir qutini yuklash
  UNLOAD_SECONDS: 2, // markazda tushirish
  // Yig'uvchi ombor tanlashi (qonun 01, 8-band; manba-kod I-1): ombor chetidan shuncha plitka ichida ko'rinib turgan
  // dushman jangchisi bo'lsa ombor xavfli — boshqa xavfsiz ombor bo'lsa o'shanga boradi (narx = masofa, bo'sh ombor darhol tashlanadi)
  AVOID_ENEMY_TILES: 8,
});

/**
 * Energiya (qonun 01, 13-band). Kamomadda: minoralar otmaydi, qurilish va ishlab chiqarish tezligi
 * = ishlab chiqarilgan / iste'mol, lekin [MIN_RATE, MAX_RATE] oralig'ida.
 */
export const POWER = Object.freeze({
  MIN_RATE: 0.5,
  MAX_RATE: 0.8,
  // Kam energiya (brownout, qonun 01, 13-band) oqibatlari — hammasi yadroda (hujjat uchun ro'yxat):
  // radar (hasRadar → minimap o'chadi), minora otmaydi (Combat), strategik qurol va general kuchi taymeri
  // to'xtaydi (Superweapon, GeneralPowers), qurilish/ishlab chiqarish powerRate bilan sekinlashadi (Building)
  BROWNOUT: Object.freeze(['radar', 'tower', 'superweapon', 'powerCooldown', 'production']),
});

// ---------------------------------------------------------------------------
// Binolar (asosiy qiymatlar). w,h — plitkalarda.
// ---------------------------------------------------------------------------

export const BUILDING_TYPES = Object.freeze(['hq', 'powerPlant', 'barracks', 'supplyCenter', 'factory', 'tower', 'wall', 'port', 'techCenter', 'incomeBuilding', 'superweapon', 'airfield']);

// power — energiya: musbat — beradi, manfiy — yeydi (qonun 01, 13-band). requires — qurish uchun kerakli
// (qurib bo'lingan) binolar, limit — turga chegara (qonun 03, 1- va 9-band).
const NONE = Object.freeze([]);
export const SUPERWEAPON_REVEAL = 3;
export const SUPERWEAPONS = Object.freeze({
  nur: Object.freeze({ seconds: 240, duration: 10, dps: 200, radius: 1.5 }),
  zalp: Object.freeze({ seconds: 300, count: 9, spread: 6, inner: 1, damage: 250, radius: 5, splash: 75 }),
  // fire — bomba tushgan joyda yonib turgan zona (Fozil taklifi #84): seconds davomida radius ichidagi dushman
  // birlik va binolariga soniyasiga dps zarar (havodagi samolyotga tegmaydi).
  bomba: Object.freeze({ seconds: 360, damage: 1750, edge: 150, radius: 6,
    fire: Object.freeze({ seconds: 12, radius: 3, dps: 20 }) }),
});
/**
 * Strategik qurol zarbasi raqibning strategik qurol binosiga tegsa, uni bitta zarbada yo'q qiladi
 * (Sardor taklifi #96, o'qituvchi qarori 2026-12-19; qonun 03, 7-band). Hamma davlatga bir xil.
 */
export const SUPERWEAPON_KILLS_SUPERWEAPON = true;

export const BUILDING_STATS = Object.freeze({
  superweapon: Object.freeze({ cost: 1250, hp: 2000, w: 4, h: 4, produces: NONE, power: -10, requires: Object.freeze(['techCenter']), limit: 1 }),
  // Shtab narxi — faqat qayta qurish uchun (boshlang'ich shtab bepul). Generals 2000 ÷ 4 (qonun 03, 10-band)
  hq: Object.freeze({ cost: 500, hp: 2000, w: 4, h: 4, produces: Object.freeze(['builder']), power: 0, requires: NONE, limit: 1 }),
  powerPlant: Object.freeze({ cost: 200, hp: 750, w: 2, h: 3, produces: NONE, power: 5, requires: NONE }),
  barracks: Object.freeze({ cost: 150, hp: 600, w: 3, h: 3, produces: Object.freeze(['infantry', 'rocket']), power: 0, requires: NONE }),
  supplyCenter: Object.freeze({
    cost: 400, hp: 1000, w: 3, h: 3, produces: Object.freeze(['collector']), power: -1, requires: Object.freeze(['powerPlant']),
  }),
  factory: Object.freeze({
    cost: 300, hp: 900, w: 4, h: 3, produces: Object.freeze(['tank', 'artillery', 'zenit']), power: -1, requires: Object.freeze(['supplyCenter']),
  }),
  techCenter: Object.freeze({
    cost: 600, hp: 1200, w: 3, h: 3, produces: NONE, power: -2, requires: Object.freeze(['factory']), limit: 1,
  }),
  incomeBuilding: Object.freeze({
    cost: 600, hp: 900, w: 3, h: 3, produces: NONE, power: -2, requires: Object.freeze(['techCenter']),
  }),
  tower: Object.freeze({
    cost: 120, hp: 500, w: 2, h: 2, produces: NONE, damage: 12, range: 6, power: -3, requires: Object.freeze(['powerPlant']),
  }),
  wall: Object.freeze({ cost: 10, hp: 200, w: 1, h: 1, produces: NONE, power: 0, requires: NONE }),
  // Port (o'qituvchi qarori, 2026-12-17): daryo qirg'og'ida quriladi, kema chiqaradi (qonun 05, 1-band)
  port: Object.freeze({
    cost: 350, hp: 1000, w: 3, h: 3, produces: Object.freeze(['ship', 'submarine']), power: -1, requires: Object.freeze(['factory']),
  }),
  // Aerodrom (Sardor taklifi #73, o'qituvchi qarori 2026-12-19; qonun 02, 15-band): hamma davlatga bir xil.
  // Qimmat, kech ochiladi (texnologiya markazi kerak), energiya yeydi. Reaktivlar shu yerga qo'nib to'ldiradi.
  airfield: Object.freeze({
    cost: 900, hp: 1200, w: 4, h: 4, produces: Object.freeze(['fighter', 'attackJet', 'helicopter', 'drone']), power: -3,
    requires: Object.freeze(['techCenter']),
  }),
});

/** Port qirg'oqda: bino chetiga kamida shuncha suv plitkasi tegib tursin (kema chiqadigan joy). */
export const PORT_SHORE_MIN_WATER = 3;

// ---------------------------------------------------------------------------
// Q3, 02-6: 35% va 70% chegaralari shikastlangan holatga kiradi.
export const HEALTH_STATES = Object.freeze({
  damaged: 0.7,
  reallyDamaged: 0.35,
  // Og'ir shikastda tezlik ko'paytuvchisi arxetip bo'yicha (qonun 02, 6-band; manba-kod A-4)
  slowFactor: Object.freeze({ infantry: 0.5, vehicle: 0.8 }),
});

// Q3, 02-5. Bonuslar boshlang'ich ko'rsatkichlarga nisbatan.
export const VETERANCY = Object.freeze({
  levels: Object.freeze([
    Object.freeze({ threshold: 0, reward: 1, damage: 1, rate: 1, hp: 1 }),
    Object.freeze({ threshold: 2, reward: 1, damage: 1.1, rate: 1.2, hp: 1.2 }),
    Object.freeze({ threshold: 3, reward: 2, damage: 1.2, rate: 1.4, hp: 1.3 }),
    Object.freeze({ threshold: 6, reward: 3, damage: 1.3, rate: 1.6, hp: 1.5 }),
  ]),
  healDelay: 5 * TICKS_PER_SECOND,
  healPerTick: 10 / TICKS_PER_SECOND,
});

// Birliklar (asosiy qiymatlar). damage — soniyasiga, range/speed — plitkada.
// buildTime — soniyada. archetype: 'infantry' (piyoda) yoki 'vehicle' (texnika).
// ---------------------------------------------------------------------------

export const UNIT_TYPES = Object.freeze(['infantry', 'rocket', 'tank', 'artillery', 'special', 'builder', 'collector', 'ship', 'submarine', 'zenit', 'fighter', 'attackJet', 'helicopter', 'drone', 'gepard', 'ch53', 'typhoon', 'sachsen', ...Object.keys(ARSENAL)]);
/** Ishchi birliklar: qurolsiz, armiyaga kirmaydi, balans modifierlari tegmaydi (qonun 01, 2- va 8-band). */
export const WORKER_TYPES = Object.freeze(['builder', 'collector']);

export const UNIT_STATS = Object.freeze({
  ...ARSENAL,
  // Magazin (qonun 02, 3-band; manba-kod J-3): clip — o'qdon (0/yo'q = cheksiz), reloadSeconds — bo'shagach qayta yuklash.
  // Sikl = (clip − 1) × zarba oralig'i + reloadSeconds (Generals: qayta yuklash oxirgi o'qdan keyingi oraliqni almashtiradi).
  // Zarar/soniya o'rtacha o'zgarmaydi: raketachi 3 × 32 har 4 s = 24/s (avval 24 har soniya); zenit 5 × 14 har 5 s = 14/s.
  rocket: Object.freeze({ cost: 100, hp: 80, damage: 32, range: 5, speed: 1.4, buildTime: 8, archetype: 'infantry', clip: 3, reloadSeconds: 2 }),
  infantry: Object.freeze({ cost: 50, hp: 100, damage: 10, range: 4, speed: 1.6, buildTime: 5, archetype: 'infantry' }),
  tank: Object.freeze({ cost: 200, hp: 450, damage: 35, range: 5, speed: 1.2, buildTime: 12, archetype: 'vehicle' }),
  artillery: Object.freeze({
    requires: Object.freeze(['techCenter']), cost: 250, hp: 200, damage: 60, range: 9, speed: 0.9, buildTime: 15, archetype: 'vehicle',
    minRange: 3, // 3 plitkadan yaqinga otolmaydi
    splash: 1, // 1 plitka radiusga zarar
  }),
  // Quruvchi (qonun 01, 2-band): shtabda chiqadi, binolarni quradi va ta'mirlaydi
  builder: Object.freeze({ cost: 250, hp: 250, damage: 0, range: 0, speed: 1.4, buildTime: 10, archetype: 'vehicle' }),
  // Yig'uvchi (qonun 01, 8-band): ta'minot markazida chiqadi. buildTime 8 s — o'qituvchi tasdiqlagan (2026-12-16), turnirda sozlanadi
  collector: Object.freeze({ cost: 150, hp: 300, damage: 0, range: 0, speed: 1.3, buildTime: 8, archetype: 'vehicle' }),
  // Jangovar kema (o'qituvchi qarori, 2026-12-17): faqat suvda (daryo, ko'l) yuradi, qirg'oqqa va kemaga otadi
  gepard: Object.freeze({ cost: 320, hp: 380, damage: 22, range: 7, speed: 1.6, buildTime: 14, archetype: 'vehicle' }),
  ch53: Object.freeze({ cost: 470, hp: 510, damage: 24, range: 5, speed: 2.4, buildTime: 20, archetype: 'vehicle', airborne: true }),
  typhoon: Object.freeze({ cost: 690, hp: 290, damage: 72, range: 8, speed: 4, buildTime: 26, archetype: 'vehicle', airborne: true, jet: true }),
  sachsen: Object.freeze({ cost: 720, hp: 980, damage: 65, range: 10, speed: 1.2, buildTime: 30, archetype: 'vehicle', naval: true, requires: Object.freeze(['techCenter']) }),
  ship: Object.freeze({ cost: 300, hp: 600, damage: 30, range: 7, speed: 1.5, buildTime: 15, archetype: 'vehicle', naval: true }),
  // Havo kuchlari hamma davlatga (Sardor #73, Fozil qo'shimchasi; o'qituvchi qarori 2026-12-19). Aerodromda chiqadi.
  // Qiruvchi — tez, havodagi nishonga kuchli; zarbdor samolyot — sekinroq, zirhli, yer va binoga kuchli;
  // jangovar vertolyot — aerodrom o'rni kerak emas, piyodaga kuchli; razvedka droni — kuchsiz, ko'rishi katta.
  fighter: Object.freeze({ cost: 700, hp: 260, damage: 66, range: 8, speed: 4.2, buildTime: 26, archetype: 'vehicle', airborne: true, jet: true, requires: Object.freeze(['airfield']) }),
  attackJet: Object.freeze({ cost: 800, hp: 420, damage: 80, range: 7, speed: 3, buildTime: 30, archetype: 'vehicle', airborne: true, jet: true, splash: 1.5, requires: Object.freeze(['airfield']) }),
  helicopter: Object.freeze({ cost: 550, hp: 380, damage: 30, range: 6, speed: 2.6, buildTime: 22, archetype: 'vehicle', airborne: true, requires: Object.freeze(['airfield']) }),
  drone: Object.freeze({ cost: 200, hp: 90, damage: 6, range: 5, speed: 3.2, buildTime: 10, archetype: 'vehicle', airborne: true, sight: 14, requires: Object.freeze(['airfield']) }),
  // Zenit (havo hujumiga qarshi; Sardor #73, 3-band): zavodda, yerdagiga kuchsiz, havodagiga ANTI_AIR bo'yicha kuchli
  // Suv osti kemasi hamma davlatga (Salohiddin #79, 2-band): portda, kemaga kuchli
  submarine: Object.freeze({ cost: 650, hp: 520, damage: 58, range: 8, speed: 1.7, buildTime: 26, archetype: 'vehicle', naval: true, submarine: true }),
  zenit: Object.freeze({ cost: 300, hp: 300, damage: 14, range: 8, speed: 1.4, buildTime: 14, archetype: 'vehicle', clip: 5, reloadSeconds: 1 }),
});
/**
 * Birlik teglari (Generals KindOf analogi; manba-kod R-1). Yadro `type === 'tank'` kabi tekshiruv o'rniga teglarga
 * qaraydi — zona yangi birlik bersa yadro kodi o'zgarmaydi. Teglar ko'rsatkichlardan chiqariladi:
 *   infantry/vehicle — archetype; air — airborne; jet; naval; submarine; worker — qurolsiz ishchi (builder, harvester);
 *   heavy — tank zirhi (kema, og'ir tank, tank, maxsus birlik); crusher — piyodani ezadi; hero — maxsus birlik;
 *   capturer — quduq va binoni egallaydi (oddiy piyoda); garrison — xarobaga kiradi (piyoda archetype, maxsus emas).
 */
export const UNIT_TAG_NAMES = Object.freeze(['infantry', 'vehicle', 'air', 'jet', 'naval', 'submarine', 'worker', 'builder', 'harvester', 'heavy', 'crusher', 'hero', 'capturer', 'garrison']);
export function unitTags(type, s) {
  const tags = [s.archetype];
  if (s.airborne) tags.push('air');
  if (s.jet) tags.push('jet');
  if (s.naval) tags.push('naval');
  if (s.submarine) tags.push('submarine');
  if (WORKER_TYPES.includes(type)) tags.push('worker');
  if (type === 'builder') tags.push('builder');
  if (type === 'collector') tags.push('harvester');
  if (type === 'special') tags.push('hero');
  if (s.naval || s.heavyTank || type === 'tank' || type === 'special') tags.push('heavy');
  if (type === 'tank' || s.heavyTank) tags.push('crusher');
  if (type === 'infantry') tags.push('capturer');
  if (s.archetype === 'infantry' && type !== 'special') tags.push('garrison');
  return Object.freeze(tags);
}
/** Standart turlar teglari: type → teglar. Maxsus birlik (`special`) teglari davlat sozlamasidan (`getUnitStats(...).tags`). */
export const UNIT_TAGS = Object.freeze(Object.fromEntries(Object.entries(UNIT_STATS).map(([type, s]) => [type, unitTags(type, s)])));
/** Birlik (entity, `tags` maydoni bilan) yoki tur nomi shu tegga egami. Bino uchun doim false. */
export function hasTag(unitOrType, tag) {
  if (typeof unitOrType === 'string') return UNIT_TAGS[unitOrType]?.includes(tag) ?? false;
  return (unitOrType?.tags ?? UNIT_TAGS[unitOrType?.type] ?? []).includes(tag);
}

/**
 * Havoga otadigan qurollar (Sardor #73, 3-band; qonun 02, 15-band): havodagi (airborne) nishonga zarar ko'paytuvchisi.
 * Ro'yxatda yo'q qurol havoga oddiy zarar beradi.
 */
export const ANTI_AIR = Object.freeze({ gepard: 4, zenit: 4, tower: 2, rocket: 1.5 });

/** Zarar ko'paytuvchilari. */
function armorRow(bullet, armorPiercing, missile, explosion, flame, crush) {
  return Object.freeze({ bullet, armorPiercing, missile, explosion, flame, crush });
}
export const ARMOR_TABLE = Object.freeze({
  infantry: armorRow(1, 0.1, 0.1, 1, 1.5, 2),
  tank: armorRow(0.25, 1, 1, 1, 0.25, 0.5),
  lightVehicle: armorRow(0.5, 1, 0.5, 1, 1, 0.5),
  structure: armorRow(0.5, 1, 0.5, 1, 0.5, 1),
  hqStructure: armorRow(0.5, 1, 0.5, 0.8, 0.5, 1),
  defense: armorRow(0.5, 1, 0.25, 1, 0.5, 1),
});

export const DAMAGE_TYPES = Object.freeze({
  ...Object.fromEntries(Object.entries(ARSENAL).map(([id, spec]) => [id, spec.damageType])),
  infantry: 'bullet', rocket: 'missile', tank: 'armorPiercing', tower: 'armorPiercing', mine: 'explosion',
  zenit: 'bullet', submarine: 'missile', fighter: 'missile', attackJet: 'explosion', helicopter: 'bullet', drone: 'bullet',
  gepard: 'armorPiercing', ch53: 'bullet', typhoon: 'explosion', sachsen: 'armorPiercing', ship: 'armorPiercing', artillery: 'explosion', crush: 'crush',
});

/** Zirhning eng katta ulushi: zarar × (1 − min(ARMOR_MAX, armor + effects.armor.bonus)). */
export const ARMOR_MAX = 0.9;

/** Bir davlatda bir vaqtda eng ko'p birlik. */
export const UNIT_CAP = 60;
/**
 * Birlik chegarasi yo'q davlatlar — faqat ularni ODAM boshqarganda (o'qituvchi qarori, 2026-12-18; qonun 01, 21-band).
 * AI boshqarsa UNIT_CAP qoladi: cheksiz AI 25 daqiqada ~1200 birlik chiqarib o'yinni qotiradi.
 */
export const UNLIMITED_UNITS = Object.freeze({ countries: Object.freeze(['germany']) });
/**
 * Davlatning birlik chegarasi.
 * @param {string} owner
 * @param {boolean} human — davlatni odam boshqaradimi (country.controller === null)
 */
export function unitCapOf(owner, human) {
  return human && UNLIMITED_UNITS.countries.includes(owner) ? Infinity : UNIT_CAP;
}
/** Tiqilib qolgan birlik shuncha soniyadan keyin yo'lni qayta hisoblaydi. */
export const REPATH_SECONDS = 3;

/** Birliklar tizimi sozlamalari (Sardor ishlatadi; o'zgartirish — Savronga SO'ROV). */
export const CHASE_MAX_SECONDS = 10;
export const CHASE_MAX_TILES = 8;
/**
 * Javob hujumi (qonun 02, 4-band; manba-kod A-6): bekor turgan birlik shu radiusda (plitka) o'z birligi yoki binosi
 * oxirgi RETALIATE_SECONDS ichida zarar olganini ko'rsa, hujumchiga o'zi qarshi chiqadi. Quvish — CHASE_MAX_TILES.
 */
export const RETALIATE_TILES = 6;
export const RETALIATE_SECONDS = 2;

/**
 * Reaktiv samolyot parvozi (o'qituvchi qarori 2026-12-18; qonun 02, 15-band). Samolyot to'xtamaydi: burilish tezligi
 * cheklangan, nishonga sho'ng'ib zarba beradi, o'tib ketib aylanib qaytadi; o'q-dori tugasa aerodromga
 * (o'z Aviazavodi yoki Ford kemasi) qo'nib to'ldiradi va ta'mirlanadi.
 */
export const JET = Object.freeze({
  TURN_DEG_PER_SEC: 120, // burilish tezligi
  AMMO: 4, // bir parvozdagi raketalar — reaktivning magazini (`unit.clip/ammo`), faqat aerodromda to'ladi (J-3)
  SHOTS_PER_PASS: 2, // bir o'tishda ko'pi bilan
  SHOT_GAP_SECONDS: 0.4, // bir o'tishdagi raketalar orasi
  STRIKE_MULT: 2.5, // raketa zarari = damage × ATTACK_INTERVAL × shu (o'q-dori kam — zarba kuchli)
  FIRE_CONE_DEG: 30, // nishon burun oldidagi shu burchakda bo'lsa otadi
  SIGHT_BONUS_TILES: 4, // nishonni masofa + shuncha plitkadan sezadi
  BREAK_TILES: 1.5, // nishonga shuncha yaqinlashsa o'tib ketadi
  EXTEND_TILES: 4, // nishondan o'tib, shuncha uchib keyin qaytadi
  ORBIT_TILES: 3, // buyruqsiz — nuqta atrofida shu radiusda aylanadi
  LAND_TILES: 1, // aerodromga shuncha yaqin — qo'ndi
  PAD_SLOTS: 4, // bitta aerodromda bir vaqtda nechta samolyot
  REARM_SECONDS_PER_SHOT: 2, // bitta raketani to'ldirish vaqti
  REPAIR_PER_SECOND: 0.05, // qo'nganda soniyasiga maxHp ulushi tiklanadi
  EDGE_MARGIN_TILES: 1, // xarita chetidan chiqmaydi
});

export const UNIT_TUNING = Object.freeze({
  PATHS_PER_TICK: 20, // bir tikda ko'pi bilan nechta A* yo'l hisoblanadi (navbat)
  RADIUS_PX: Object.freeze({ infantry: 8, vehicle: 12 }), // itarilish va tanlash uchun radius
  ATTACK_INTERVAL_SECONDS: 1, // zarba oralig'i (damage — soniyasiga, shuning uchun 1 s da bir zarba = damage)
  PROJECTILE_SPEED: 12, // o'q tezligi, plitka/soniya
  ARTILLERY_PROJECTILE_SPEED: 7, // artilleriya snaryadi tezligi, plitka/soniya
  ARRIVE_DISTANCE_PX: 6, // nuqtaga shuncha yaqinlashsa "yetdi" hisoblanadi
  AUTO_ACQUIRE_BONUS: 1, // bo'sh turgan birlik nishonni range + shuncha plitkada sezadi
  STUCK_MIN_MOVE_TILES: 0.3, // REPATH_SECONDS ichida shundan kam yurgan birlik "tiqilgan"
  STUCK_MAX_REPATHS: 2, // ketma-ket shuncha qayta hisoblashdan keyin ham yurmasa — idle
  SPATIAL_CELL_TILES: 4, // itarilish uchun spatial hash katagi, plitka
  GROUP_SPEED: true, // bir buyruqdagi guruh eng sekin a'zosi tezligida yuradi — birga yetib boradi (qonun 02, 14-band; manba-kod A-3)
  // A* sifati (qonun 02, 14-band; manba-kod A-2): burilish jarimasi (teng uzunlikda to'g'riroq yo'l), bekor turgan
  // o'z birligi turgan plitka jarimasi (aylanib o'tadi, lekin yo'l yopilmaydi), yo'lni tekislash (ko'rinadigan nuqtalargacha to'g'ri)
  TURN_COST: 0.2, // plitka birligida, har yo'nalish o'zgarishiga
  ALLY_COST: 0.5, // bekor turgan ittifoqchi plitkasi uchun qo'shimcha narx
  SMOOTH_PATH: true, // yo'l navbatida topilgan yo'l tekislanadi (string-pulling)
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
  // Kuch formulasi (powerRatio, CONTRACTS §8.3): tank = 1. Splash — ustunlik, minRange — kamchilik.
  // damage — soniyasiga JAMI zarar (projectiles uni bo'ladi, ko'paytirmaydi), shuning uchun projectiles kuchga kirmaydi.
  SPLASH_POWER_PER_TILE: 0.15, // har 1 plitka splash kuchni +15%
  MIN_RANGE_POWER_PER_TILE: 0.05, // har 1 plitka minRange kuchni −5%
  COST_ROUND: 5, // maxsus birlik narxi shu songa yaxlitlanadi
  // Qobiliyat qayta tiklanishi = ABILITY_MIN_COOLDOWN_SECONDS × (1 + o'rtacha kuch ulushi × shu). Kuch ulushi —
  // har parametrning ruxsat etilgan oralig'idagi o'rni (min = 0, max = 1). Natija: 60..120 s.
  ABILITY_COOLDOWN_SPREAD: 1,
});

/** Davlat emblemi uchun ruxsat etilgan shakllar (MapRenderer/HUD chizadi). */
export const EMBLEMS = Object.freeze(['star', 'shield', 'crown', 'cotton', 'circle']);

// ---------------------------------------------------------------------------
// Maxsus qobiliyatlar (5 ta shablon). [min, max] — ruxsat etilgan oraliq.
// ---------------------------------------------------------------------------

export const ABILITY_TYPES = Object.freeze(['airStrike', 'freeze', 'camouflage', 'mobilize', 'fortify']);

export const ABILITY_TEMPLATES = Object.freeze({
  airStrike: Object.freeze({ radius: [2, 4], damage: [100, 250], delaySeconds: 3 }),
  // affects (manba-kod J-8, Generals EMP naqshi): piyodaga ta'sir qilmaydi, havodagi reaktivni yiqitadi, qolganini sekinlashtiradi
  freeze: Object.freeze({ radius: [3, 5], slow: [30, 60], duration: [5, 10], affects: Object.freeze({ infantry: false, jet: 'kill' }) }),
  camouflage: Object.freeze({ units: [5, 15], duration: [8, 15] }),
  mobilize: Object.freeze({ soldiers: [4, 10] }),
  fortify: Object.freeze({ repair: [20, 50], armor: [20, 40], duration: 10 }),
});

/** Qobiliyat qayta tiklanishining eng kam vaqti (soniya). */
export const ABILITY_MIN_COOLDOWN_SECONDS = 60;

/**
 * Kamuflyajni buzish (qonun 02, 10-band; Salohiddin #81, o'qituvchi qarori 2026-12-20): otish ko'rinmaslikni buzadi;
 * aniqlovchi binolar har `intervalSeconds` da o'z ko'rish radiusidagi (BUILDING_SIGHT) dushman ko'rinmaslarini ochadi.
 * Hamma davlat uchun bir xil.
 */
export const CAMOUFLAGE_BREAK = Object.freeze({
  onFire: true,
  detectors: Object.freeze(['tower']),
  intervalSeconds: 1,
  // Otgandan yoki zarar olgandan keyin shuncha soniya qayta yashirina olmaydi (kamuflyaj qobiliyati uni o'tkazib
  // yuboradi) — Generals'dagi stealth "qaytish vaqti" (manba-kod J-6)
  recloakSeconds: 3,
});

/**
 * General unvoni (qonun 03, 4-band; manba-kod 03 §5): davlat tajribasi faqat dushman birlik va binolarini yo'q
 * qilishdan keladi (xpValue — qonun 02, 5-band, qurbon darajasi bo'yicha). 5 unvon; har unvon kuch sotib olish
 * ochkosi beradi. Boshlang'ich: 1-unvon va 1 ochko. Raqamlar Generals ÷ 4.
 */
export const RANK = Object.freeze({
  XP: Object.freeze([0, 200, 375, 625, 1250]), // 1..5-unvon uchun kerakli tajriba
  POINTS: Object.freeze([1, 1, 1, 1, 3]), // har unvon beradigan ochko (jami 7)
  SUPERWEAPON_XP: 100, // strategik qurol binosi yo'q qilinganda beriladigan tajriba
});

/**
 * General kuchlari (qonun 03, 5–6-band). Har daraja 1 ochko turadi; `rank` — ochiladigan unvon; `levels` — darajalar.
 * Taymer davlatga bitta va har kuch uchun alohida (`cooldownSeconds`), kam energiyada to'xtaydi; shtab yo'q — kuch yo'q.
 * `passive` kuchlar ishlatilmaydi, o'zi ta'sir qiladi: `special` — maxsus birlikka ruxsat, `drill` — piyoda tajribali
 * (`veterancy` daraja) chiqadi. `ability` — davlat kuchi (`config.ability`), taymeri `abilityCooldownSeconds`.
 * Hamma davlat uchun bir xil menyu; UNLOCK_ALL dagi davlatda hammasi eng yuqori darajada ochiq (qonun 03, 12-band).
 */
export const GENERAL_POWERS = Object.freeze({
  special: Object.freeze({ rank: 1, levels: 1, passive: true }),
  ability: Object.freeze({ rank: 1, levels: 1 }),
  drill: Object.freeze({ rank: 1, levels: 1, passive: true, veterancy: 1 }),
  paradrop: Object.freeze({ rank: 3, levels: 3, cooldownSeconds: 240, soldiers: Object.freeze([4, 8, 16]), unitType: 'infantry' }),
  strike: Object.freeze({ rank: 3, levels: 3, cooldownSeconds: 240, blasts: Object.freeze([1, 2, 3]), damage: 150, radius: 1.5, scatter: 1, delaySeconds: 3 }),
  repair: Object.freeze({ rank: 3, levels: 3, cooldownSeconds: 240, radius: 3, percentPerSecond: Object.freeze([3, 5, 8]), seconds: 10 }),
  scout: Object.freeze({ rank: 3, levels: 1, cooldownSeconds: 90, radius: 6, seconds: 30 }),
  heavyStrike: Object.freeze({ rank: 5, levels: 1, cooldownSeconds: 360, damage: 1000, radius: 3, delaySeconds: 3 }),
});

/** Kuch ishlatilgan nuqta atrofi shuncha vaqt ko'rinib turadi (qonun 03, 5-band). Plitka, soniya. */
export const POWER_REVEAL = Object.freeze({ radius: 3, seconds: 30 });

// ---------------------------------------------------------------------------
// AI qoidalari (O'yin qonuni 06-ai-taktika.md, Q1). Hamma AI uchun bir xil: umumiy AIController ham,
// davlatning zona.createAI si ham. Qiyinlik pul, jon yoki zarar bonusi BERMAYDI.
// ---------------------------------------------------------------------------

/** Qiyinlik darajalari. */
export const AI_DIFFICULTIES = Object.freeze(['easy', 'normal', 'hard']);

export const AI = Object.freeze({
  // 06, 2-band: qurish sikli
  BUILD_PASS_SECONDS: 2, // baza ro'yxati har 2 s tekshiriladi (bino/birlik tayyor bo'lsa — darhol)
  REBUILD_DELAY_SECONDS: 30, // yo'q qilingan bino 30 s dan keyin qayta quriladi
  SAFE_RADIUS: 10, // plitka: shu radiusda ko'rinib turgan dushman jangchisi bo'lsa joy xavfli (quruvchi/yig'uvchi hisob emas)
  // 06, 3-band: kengayish (quduq/ombor tanlash). Rad etiladi, agar
  // EXPAND_OWN_WEIGHT × (o'z bazasigacha masofa)² > EXPAND_ENEMY_WEIGHT × (eng yaqin dushman bazasigacha masofa)²
  EXPAND_OWN_WEIGHT: 0.4,
  EXPAND_ENEMY_WEIGHT: 0.6,
  // 06, 2-band: bo'sh quruvchi joni shu ulushdan tushgan bitgan binoni tuzatadi (xavf bo'lmasa; manba-kod A-13)
  REPAIR_BELOW: 0.6,
  // 06, 8-band: mudofaa aylanasi (manba-kod A-11). Zona base.js bergan minoralar hisobga kiradi; yetmagani avtomatik —
  // shtab markazidan DEFENSE_RING_TILES radiusdagi aylanada, kirish yo'llari (approaches: center, side1, side2) tomonga
  DEFENSE_TOWERS: 3, // jami minora (base.js dagilar + avtomatik)
  DEFENSE_RING_TILES: 8, // aylana radiusi (plitka, shtab markazidan)
  DEFENSE_SEARCH_TILES: 4, // aylanadagi nuqta band bo'lsa shu radiusda eng yaqin bo'sh joy
  // 06, 5-band: dushman tanlash
  ENEMY_REASSESS_SECONDS: 5, // har 5 s qayta baholanadi (joriy dushmanning birlik yoki zavodi qolmasa almashadi)
  ENEMY_TARGETED_PENALTY: 17, // plitka: boshqa AI hujum qilayotgan dushmanga masofa jarimasi
  // 06, 6-band: nishon tanlash usuli qiyinlik bo'yicha
  TARGETING: Object.freeze({ easy: 'random', normal: 'closest', hard: 'focus' }),
  // 06, 6-band / 02, 4-band (manba-kod A-7): AI birligi avto-nishonni (range + bonus) × shuncha masofada sezadi.
  // Generals'da AI ko'rish radiusining 1,1 baravarida jangga kiradi. Pul/jon/zarar bonusi emas — faqat sezgirlik.
  ACQUIRE_FACTOR: Object.freeze({ easy: 1.0, normal: 1.2, hard: 1.5 }),
  // 06, 10-band: pul to'plab o'tirmaslik — bundan ko'p pul bo'lsa albatta biror narsa qurish/chiqarish
  MONEY_FLOAT: 400,
  // 06, 2-band (manba-kod A-8): AI sur'ati puldan — kambag'al (POOR_MONEY dan kam) o'ylash oralig'i va navbat ×POOR_FACTOR,
  // boy (WEALTHY_MONEY dan ko'p) ×WEALTHY_FACTOR. Pul bonusi emas — faqat qaror tezligi.
  PACE: Object.freeze({ POOR_MONEY: 300, POOR_FACTOR: 0.5, WEALTHY_MONEY: 2000, WEALTHY_FACTOR: 2 }),
  // 06, 7-band: zarba kuchlari va strategik qurol nishoni — "eng qimmat nuqta" (manba-kod A-12). Nomzod nuqta —
  // har ko'rinayotgan dushman obyekti (va arvoh bino); ball = radiusdagi obyektlar narxi × vazn (markazda 1,
  // chetda EDGE_WEIGHT); havodagi birlik hisob emas; dushman strategik quroli SUPERWEAPON_WEIGHT bilan
  VALUE_TARGET: Object.freeze({ EDGE_WEIGHT: 0.5, SUPERWEAPON_WEIGHT: 3, MIN_VALUE: 300 }),
  // 06, 4-band: to'lqinlar va yo'llar
  TEAM_WAIT_SECONDS: 60, // jamoa to'planish nuqtasida hamma yig'ilguncha, ko'pi bilan shuncha kutadi
  WAVE_MAX: Object.freeze({ easy: 3, normal: 4, hard: 5 }), // to'lqin shu raqamgacha kattalashadi
  WAVE_GROWTH: 0.25, // har keyingi to'lqin chegarasi attackWhenArmyValue × (1 + shu × to'lqin raqami)
});

/**
 * Umumiy (standart) AIController sozlamalari. Bu QOIDA emas — faqat standart AI'ning uslubi.
 * Davlatning zona.createAI si o'z uslubini tanlaydi, lekin yuqoridagi AI qoidalariga amal qiladi.
 */
export const DEFAULT_AI = Object.freeze({
  THINK_SECONDS: 1, // ishlab chiqarish, qo'shin va qobiliyat qarorlari shu oraliqda
  QUEUE_TARGET: 2, // har bino navbatida odatda shuncha birlik (pul MONEY_FLOAT dan oshsa — to'liq navbat)
  WELL_GUARDS: 1, // har nishondagi quduqqa yuboriladigan piyoda soni
  RETREAT_RATIO: 0.3, // hujumdagi qo'shin qiymati attackWhenArmyValue × shu dan tushsa — orqaga
  ENGAGE_RADIUS: 8, // plitka: birlik atrofida shu radiusdagi ko'rinib turgan dushmanga nishon beriladi
  RALLY_DISTANCE: 4, // plitka: yig'ilish nuqtasi shtabdan xarita markazi tomonga shuncha uzoqda
  ABILITY_MIN_TARGETS: 3, // havo zarbasi/muzlatish kamida shuncha dushmanga tegsa ishlatiladi
  FORTIFY_HP_RATIO: 0.6, // binolar joni shu ulushdan tushsa — mustahkam mudofaa
  PLACE_MARGIN: 1, // plitka: avtomatik qo'yilgan bino atrofida bo'sh joy (yo'llar yopilmasin)
  BUILDERS: 2, // quruvchilar soni (qonun 07, Q2: "AI: 2-quruvchi")
  COLLECTORS_PER_CENTER: 2, // har ta'minot markaziga yig'uvchi (bittasi markaz bilan bepul keladi)
  GATHER_RADIUS: 5, // plitka: to'planish nuqtasidan shu radiusda turgan birlik "yig'ilgan" hisoblanadi
  ENTRY_RADIUS: 4, // plitka: kirish nuqtasiga shu radiusda yetgan birlik bo'lsa — jamoa bazaga kirgan
  EXPAND_SUPPLY_TILES: 12, // eng yaqin qutili ombor markazlardan shundan uzoq bo'lsa — uning yoniga yangi markaz
  PORT_SEARCH_TILES: 140, // plitka: port joyi shtabdan shu radiusda (daryo xarita o'rtasida), asosiy suv qirg'og'ida
  MAX_SHIPS: 4, // AI kemalari soni (tirik + navbatda) shundan oshmaydi
  FLEET_MIN: 2, // shuncha kema yig'ilsa — flot dushman tomonga daryo bo'ylab suzadi
  // General kuchlari (qonun 06, 7-band): sotib olish tartibi (zona `aiPersonality.powerOrder` bersa — o'shaniki)
  POWER_ORDER: Object.freeze(['special', 'ability', 'drill', 'strike', 'paradrop', 'repair', 'scout', 'heavyStrike']),
  REPAIR_POWER_HP_RATIO: 0.5, // o'z binosi joni shu ulushdan tushsa — shoshilinch ta'mir kuchi
});

// ---------------------------------------------------------------------------
// Boshlang'ich baza qoidalari (base.js)
// ---------------------------------------------------------------------------

// Zona erkin: bino turlari, soni, devor va bezak — davlat egasining xohishi.
// Adolat uchun faqat: shtab 1 ta, boshlang'ich binolar narxi byudjetdan oshmaydi, chiqish yo'llari bor.
export const BASE_RULES = Object.freeze({
  HQ_COUNT: 1, // shtab aynan 1 ta (shtab yiqilsa — davlat chiqadi)
  // Shtabdan tashqari boshlang'ich binolar va devorlarning BUILDING_STATS narxlari yig'indisi ≤ shu.
  // 790 = kazarma 150 + 2 minora 240 + 40 devor 400 (eski qat'iy bazaning narxi).
  START_BUILDINGS_BUDGET,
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
  ZOOM_MAX: 4, // yaqindan ko'rish (2026-12-20: 2 → 4)
  ZOOM_STEP: 0.1, // g'ildirak bir marta aylanganda
  PAN_SPEED: 900, // kamera tezligi, px/soniya (zoom 1 da)
  EDGE_SCROLL_MARGIN: 12, // ekran chetidan necha px ichida kamera suriladi
  RIGHT_DRAG_MIN_PX: 6, // o'ng tugma shundan ko'p sudralsa — kamera suriladi (buyruq berilmaydi), qonun 04-2
  RESULT_DELAY_MS: 1500, // o'yin tugagach natija sahnasigacha kutish
});

/**
 * Sensorli ekran (telefon, planshet) — qonun 04, 16-band (o'qituvchi qarori, 2026-12-21). Faqat kiritish usuli:
 * buyruqlar sichqonchadagi bilan bir xil, o'yin qoidasi o'zgarmaydi.
 */
export const TOUCH = Object.freeze({
  TAP_MOVE_PX: 12, // barmoq shundan kam siljisa — bosish (ko'p bo'lsa — kamerani surish)
  LONG_PRESS_MS: 450, // bosib turish: ramka bilan tanlash (birlik ustida — shu turdagi hammasi)
  FLING_DECAY: 0.006, // qo'yib yuborilgan kamera sekinlashishi (1/ms)
  FLING_MIN_SPEED: 0.04, // shundan sekin bo'lsa to'xtaydi (px/ms)
  FLING_MAX_IDLE_MS: 80, // barmoq to'xtab, shundan keyin qo'yilsa — kamera davom etmaydi
  FLING_SMOOTH: 0.5, // tezlikni o'rtachalash (0 — faqat oxirgi harakat)
  MAX_POINTERS: 3, // bir vaqtda kuzatiladigan barmoqlar
  VIBRATE_MS: 15, // bosib turish sezildi — qisqa titrash (Android)
});

/**
 * Ekranga moslash: shundan kichik ekranda butun interfeys mutanosib kichrayadi (Phaser zoom),
 * katta ekranda 1:1. Menyu o'z kattaligiga qarab alohida moslanadi (MENU_MIN_*).
 */
export const SCREEN = Object.freeze({
  MIN_W: 640,
  MIN_H: 360,
  MENU_MIN_W: 600, // bosh menyu to'liq sig'ishi uchun
  MENU_MIN_H: 640,
  MOBILE_PIXEL_RATIO: 1.5, // telefonda 3D aniqligi (batareya va FPS uchun)
  DESKTOP_PIXEL_RATIO: 2,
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

/** Tepalik qoyasi va xaroba binolar rangi (RelyefRenderer, o'qituvchi). */
export const RELYEF = Object.freeze({
  CLIFF: 0x7c6a55, // qoya asosi
  CLIFF_DARK: 0x5a4b3c, // dog'lar va soya tomoni
  CLIFF_LIGHT: 0x9c8870, // yorug' tomoni (yuqori-chap)
  CLIFF_EDGE: 4, // chetdagi yorug'/soya chizig'i qalinligi (px)
  RUIN: 0x8b8f94, // xaroba devori (beton)
  RUIN_DARK: 0x5b6066, // ichi (vayron)
  RUIN_RUBBLE: 0xa9adb2, // g'isht bo'laklari
  RUIN_INSET: 5, // vayron ichki qismning chetdan masofasi (px)
});
