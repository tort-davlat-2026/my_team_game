// style3d.js — 3D ko'rinishning uslub raqamlari (egasi: o'qituvchi, yadro ko'rinishi; skill: oyin-dizayni).
// Faqat ko'rinish: o'yin qoidasiga ta'sir qilmaydi. 3D dunyoda 1 birlik = 1 plitka (TILE_SIZE px).
// O'q tizimi: x — xarita x, z — xarita y, y — balandlik (yuqoriga).
import { TILE_SIZE } from '../../sim/core/constants.js';

/** Dunyo pikseli → 3D birlik. */
export const U = 1 / TILE_SIZE;

export const STYLE3D = Object.freeze({
  // Kamera (Generals'dagidek qiya RTS kamerasi, lekin aylantirsa bo'ladi)
  FOV: 38,
  DIST_AT_ZOOM1: 30, // zoom 1 da kamera nishondan shuncha uzoqda (plitka)
  PITCH: 0.78, // qiyalik (radian, ~45°): 0 — gorizont, π/2 — tik tepadan. O'zgarmaydi (qonun 04, 4-band)
  ROTATE_SPEED: 1.6, // Z/C tugmasi bilan aylanish (radian/soniya)
  DRAG_ROTATE: 0.006, // o'rta tugma bilan sudrash (radian/px)
  // LOD: kamera shu zoomdan yaqin bo'lsa — to'liq detal, uzoqroq bo'lsa — soddalashgan model (ikki chegara: titramasin)
  LOD_ZOOM_IN: 1.35,
  LOD_ZOOM_OUT: 1.25,
  LOD_MIN_SIZE: 0.07, // soddalashgan modelda bundan kichik detal (plitka) chizilmaydi
  NEAR: 0.5,
  FAR: 420,
  // Yorug'lik: quyosh chap-yuqorida (skill 3-bo'lim) — soya o'ngga-pastga
  SUN_DIR: Object.freeze([-0.55, 1, -0.42]),
  SUN_COLOR: 0xfff1dc,
  SUN_INTENSITY: 2.6,
  SKY_COLOR: 0xbcd3e6, // yarim shar yorug'ligi: osmon
  GROUND_COLOR: 0x94734a, // ... va yer aksi
  HEMI_INTENSITY: 1.15,
  SHADOW_MAP: 2048,
  SHADOW_MARGIN: 6, // soya kamerasi ko'rinish maydonidan shuncha katta (plitka)
  // Havo: uzoqdagi narsa biroz xira (chuqurlik hissi), xarita tashqarisi to'q yer
  HAZE_COLOR: 0xd9c7a5,
  HAZE_NEAR: 70,
  HAZE_FAR: 260,
  OUTSIDE_GROUND: 0xb99356, // xarita tashqarisidagi yer — o't rangida (chegara ko'rinmasin)
  OUTSIDE_FOREST_TILES: 14, // xarita atrofidagi o'rmon kengligi (plitka)
  OUTSIDE_FOREST_DENSITY: 0.55, // chetdagi o'rmon zichligi (plitkada daraxt ehtimoli)
  OUTSIDE_RIVER_TILES: 120, // daryo xarita chetidan tashqariga shuncha davom etadi (cheksiz ko'rinsin)
  OUTSIDE_RIVER_BANK: 0xcdb27e, // tashqi daryo qirg'og'i (qum)
  // Relyef
  TEX_PX_PER_TILE: 16, // yer teksturasi zichligi
  WATER_LEVEL: -0.14,
  BRIDGE_HEIGHT: 0.115, // asfaltning ustki yuzasi
  WATER_DEPTH: Object.freeze([-0.42, -0.7, -0.95, -1.15]), // qirg'oqdan 0, 1, 2, 3+ plitka ichkarida
  CLIFF_HEIGHT: 1.15,
  TREE_SCALE: 1,
  // Birliklar
  SELECT_RING: 0xf8fafc,
  HIT_FLASH_MS: 90,
  // Reaktiv samolyot (JetFlight): balandlik, qo'nish, qiyshayish va oq iz
  JET_ALT: 2.6, // parvoz balandligi (plitka)
  JET_LANDED: 0.32, // aerodromda turganda
  JET_CLIMB: 2.2, // balandlik o'zgarish silliqligi (1/soniya)
  JET_BANK_MAX: 0.75, // burilishda eng katta qiyshayish (radian)
  JET_BANK_GAIN: 0.55, // burilish tezligi (rad/s) → qiyshayish
  JET_TAIL: 0.42, // dum (iz chiqadigan joy) markazdan orqaga
  TRAIL_LIFE_MS: 1800, // iz qancha turadi
  TRAIL_SAMPLE_MS: 35, // iz nuqtalari oralig'i
  TRAIL_WIDTH: 0.07, // izning boshlang'ich yarim eni
  TRAIL_SPREAD: 2.2, // iz eskirgan sari shuncha baravar kengayadi
  TRAIL_ALPHA: 0.55,
  TRACK_CAPACITY: 768,
  TRACK_LIFE_MS: 5200,
  WRECK_SINK: 0.25, // qoldiq so'nayotganda shuncha pastga cho'kadi
  // Effektlar: sprite o'lchami (plitka) = kadr px × FX_PX × fx.scale
  FX_PX: 1 / 26,
  FX_LIFT: 0.25, // portlash yerdan shuncha balandda
  LIGHT_POOL: 4, // portlash yorug'ligi (nuqtali chiroq) soni
  LIGHT_MS: 220,
  TRACER: 0xfff1a8,
  SHELL_ARC: 2.4, // artilleriya snaryadi yoyi balandligi (plitka)
  // Jon chiziqlari (2D ustki qatlam)
  HP_BAR: Object.freeze({ w: 26, h: 4 }),
  HP_BAR_BUILDING: Object.freeze({ w: 56, h: 5 }),
});

/** Kamuflyaj asosiy ranglari (skill 4-bo'lim: '' zaytun, b qum, c kulrang-ko'k, d jigarrang). */
export const CAMO_COLORS = Object.freeze({ '': 0x5a6440, b: 0xa38b5c, c: 0x6a7682, d: 0x6b5238 });

/** Umumiy materiallar ranglari. */
export const PAL = Object.freeze({
  TRACK: 0x26282b,
  METAL: 0x4b5157,
  METAL_DARK: 0x33373b,
  BARREL: 0x3a3e42,
  CONCRETE: 0x8d8f8c,
  CONCRETE_DARK: 0x62655f,
  CONCRETE_LIGHT: 0xa9aaa3,
  ROOF: 0x5f6468,
  RUST: 0x7a4b32,
  SANDBAG: 0xb39a69,
  CRATE: 0x8a5f34,
  CRATE_DARK: 0x5e3f22,
  BARREL_OIL: 0x4f5a38,
  GLASS: 0x9fc4d6,
  WARN: 0xd9a21b, // ishchi texnikasi sariq belgisi
  SKIN: 0xc8a07a,
  TIRE: 0x1f2022,
  WRECK: 0x2b2826,
  GHOST: 0x9aa3ad,
  // Bino detallari (tiniq, toza ranglar)
  STEEL: 0x5d656d,
  STEEL_LIGHT: 0x9aa3ab,
  FRAME: 0x25282b,
  DOOR: 0x3e4f5a,
  DOOR_LIGHT: 0x8a949b,
  LAMP: 0xffe39a,
  LAMP_RED: 0xd9372b,
  WHITE: 0xe9e7e0,
  STRIPE: 0x1d1d1f,
  ASPHALT: 0x3b3e41,
  PANEL: 0x8f9a8c,
  PANEL_DARK: 0x6c7669,
  ROOF_DARK: 0x474c51,
  ROOF_TILE: 0x9c4a32,
  ROOF_TILE_DARK: 0x713322,
  PLASTER: 0xd2c3a1,
  BRICK: 0x8d4a35,
  SHUTTER: 0x4f6a52,
  AMMO: 0x55603a,
  CONTAINER: 0x4f7a8c,
  CONTAINER_DARK: 0x3c5f6d,
  SOLAR: 0x24344f,
  TRACK_LIGHT: 0x3d4043,
  TARP: 0x5c6a45,
  DIRT: 0x6e6553,
});
