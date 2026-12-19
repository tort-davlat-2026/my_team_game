// library.js — O'YIN DIZAYNI KUTUBXONASI (yagona manba). Egasi: o'qituvchi (yadro). Skill: .claude/skills/oyin-dizayni.
//
// Bu yerda: uslub raqamlari (DESIGN), texnika va bino ko'rinishlari (UNIT_LOOKS, BUILDING_LOOKS), davlatlarning
// standart terisi (DEFAULT_SKINS), effektlar (FX) va ovozlar (SOUNDS). Hammasi faqat MA'LUMOT — Phaser yo'q,
// shuning uchun Node testlari tekshira oladi (tests/view/MediaLibrary.test.js).
//
// Rasmlar: assets-src/rasm/<guruh>/<nom>.png → atlasga `npm run media` yig'adi → bu yerda 'guruh/nom' kaliti bilan.
// Davlat o'z terisini zona.js dagi `skin` bilan tanlaydi (CONTRACTS §9.4): faqat shu kutubxonadagi nomlardan.
import { FRAMES, SHEETS, SOUND_FILES } from './catalog.js';

/** Umumiy uslub raqamlari (faqat ko'rinish). Piksellar — dunyo koordinatasida. */
export const DESIGN = Object.freeze({
  /** Yorug'lik chap-yuqoridan: soya o'ngga-pastga tushadi (hamma rasmda bir xil!). */
  SHADOW_DX: 3,
  SHADOW_DY: 4,
  SHADOW_ALPHA: 0.38,
  /** Bino soyasi uzunroq (bino balandroq). */
  BUILDING_SHADOW_DX: 6,
  BUILDING_SHADOW_DY: 8,
  /** Davlat belgisi (tanib olish chizig'i): rang ulushi va shaffofligi. Rang — faqat belgi, butun rasm emas. */
  TEAM_MARK_ALPHA: 0.85,
  /** Zarba olganda oq "chaqnash" rasmi necha ms ko'rinadi. */
  HIT_FLASH_MS: 90,
  /** Yonib qolgan texnika (vayrona) qancha turadi va qancha vaqtda so'nadi. */
  WRECK_MS: 12000,
  WRECK_FADE_MS: 3000,
  /** Bino xarobasi qancha turadi. */
  RUIN_MS: 90000,
  RUIN_FADE_MS: 5000,
  /** Jon ulushi shundan past bo'lsa — tutun chiqadi. */
  SMOKE_HP_RATIO: 0.5,
  /** Ekranda bir vaqtda eng ko'p effekt (portlash, chaqnash, tutun). */
  FX_MAX: 90,
  /** Texnika rasmining asl o'lchamdan dunyoga ko'paytuvchisi (plitka 32 px, texnika ~20-28 px). */
  VEHICLE_SCALE: 0.62,
});

/** Davlat bo'yog'i (kamuflyaj) varianti: rasm nomiga qo'shimcha. '' — zaytun, 'b' — qum, 'c' — kulrang, 'd' — jigar. */
export const CAMO_VARIANTS = Object.freeze(['', 'b', 'c', 'd']);

/** Rasm kutubxonada bormi. */
export function hasFrame(id) {
  return Object.prototype.hasOwnProperty.call(FRAMES, id);
}

/** Bir nechta nomzoddan birinchi mavjudi (variant bo'lmasa — asosiysi). */
export function firstFrame(...ids) {
  return ids.find((id) => id && hasFrame(id)) ?? null;
}

/**
 * Tank oilasi (korpus + minora): nom → rasm qismlari. `camo` varianti bo'lmasa — asosiy rasm ishlatiladi.
 * Qurol rasmi stvoli YUQORIGA qaragan (`gunUp: true`), markazi — burilish nuqtasi.
 */
function tankParts(base, camo, gun) {
  const v = `texnika/${base}${camo}`;
  const b = `texnika/${base}`;
  return {
    body: firstFrame(`${v}_body`, `${b}_body`),
    hit: firstFrame(`${v}_body_hit`, `${b}_body_hit`),
    shadow: firstFrame(`${v}_body_shadow`, `${b}_body_shadow`),
    wreck: firstFrame(`${v}_body_destroyed`, `${b}_body_destroyed`),
    gun: firstFrame(`${v}_${gun}`, `${b}_${gun}`),
    gunHit: firstFrame(`${v}_${gun}_hit`, `${b}_${gun}_hit`),
    gunWreck: firstFrame(`${v}_${gun}_destroyed`, `${b}_${gun}_destroyed`, `${b}_gun_destroyed`),
  };
}

function truckParts(base, camo) {
  const v = `texnika/${base}${camo}`;
  const b = `texnika/${base}`;
  return {
    body: firstFrame(`${v}_body`, `${b}_body`),
    hit: firstFrame(`${v}_body_hit`, `${b}_body_hit`),
    shadow: firstFrame(`${v}_body_shadow`, `${b}_body_shadow`),
    wreck: firstFrame(`${v}_destroyed`, `${b}_destroyed`),
    gun: null,
  };
}

/**
 * Texnika ko'rinishlari: birlik turi → ko'rinish nomi → ta'rif. Ta'rif maydonlari:
 *   kind: 'tank' | 'truck' | 'heavy' — rasm oilasi
 *   base, gun — rasm nomi asosi (camo varianti qo'shiladi)
 *   scale — dunyoga ko'paytuvchi; gunScale — qurolga alohida (bo'lmasa scale)
 *   gunOriginY — qurol rasmida burilish nuqtasi (bo'yi ulushida, odatda 0.5 — markaz)
 *   pivotY — qurol burilish nuqtasi korpus markazidan (asl px, manfiy — oldinga)
 *   muzzle — stvol uchi burilish nuqtasidan (asl px)
 *   loaded — yig'uvchi yuk bilan (boshqa mashina rasmi)
 *   mark — davlat belgisi chizig'i korpusda: [x0, y0, x1, y1] ulushlarda (0..1), rasm yuqoriga qaragan holda
 * Hamma texnika rasmi OLDI YUQORIGA (−y) qaragan; burchak = harakat burchagi + 90°.
 */
export const UNIT_LOOKS = Object.freeze({
  tank: Object.freeze({
    orta: { kind: 'tank', base: 'tank2', gun: 'gun', scale: 0.62, pivotY: 0, muzzle: 31, mark: [0.18, 0.80, 0.82, 0.88] },
    'orta-qosh': { kind: 'tank', base: 'tank2', gun: 'dualgun', scale: 0.62, pivotY: 0, muzzle: 30, mark: [0.18, 0.80, 0.82, 0.88] },
    yengil: { kind: 'tank', base: 'tank1', gun: 'gun', scale: 0.66, pivotY: 0, muzzle: 26, mark: [0.2, 0.80, 0.8, 0.88] },
    'yengil-qosh': { kind: 'tank', base: 'tank1', gun: 'dualgun', scale: 0.66, pivotY: 0, muzzle: 26, mark: [0.2, 0.80, 0.8, 0.88] },
    // Zamonaviy asosiy tank (Salohiddin #79): 3D da yon zirh modullari, orqa savat, uzunroq stvol
    zamonaviy: { kind: 'tank', base: 'tank2', gun: 'gun', scale: 0.64, pivotY: 0, muzzle: 32, mark: [0.18, 0.80, 0.82, 0.88] },
  }),
  artillery: Object.freeze({
    raketa: {
      kind: 'tank', base: 'tank1', gunImg: 'texnika/heavy_rocket_launcher', gunUp: false,
      scale: 0.66, gunScale: 0.5, gunOriginY: 0.44, pivotY: 2, muzzle: 28, mark: [0.2, 0.80, 0.8, 0.88],
    },
    kichik: { kind: 'tank', base: 'tank3', gun: 'gun', scale: 0.8, pivotY: 0, muzzle: 27, mark: [0.2, 0.80, 0.8, 0.9] },
    // O'ziyurar gaubitsa (Salohiddin #79): 3D da yopiq katta minora va uzun stvol
    gaubitsa: { kind: 'tank', base: 'tank3', gun: 'gun', scale: 0.84, pivotY: 0, muzzle: 30, mark: [0.2, 0.80, 0.8, 0.9] },
  }),
  special: Object.freeze({
    ogir: {
      kind: 'heavy', bodyImg: 'texnika/heavy_medium_tank', gunImg: 'texnika/heavy_big_gun', gunUp: false,
      scale: 0.42, gunScale: 0.42, gunOriginY: 0.42, pivotY: -4, muzzle: 32, mark: [0.25, 0.86, 0.75, 0.92],
    },
    // Piyoda jangovar mashinasi (Salohiddin #79): 3D da baland qutisimon korpus, kichik avtozambarak minorasi
    'piyoda-mashina': { kind: 'tank', base: 'tank1', gun: 'gun', scale: 0.72, pivotY: 2, muzzle: 22, mark: [0.2, 0.80, 0.8, 0.88] },
    'ogir-raketa': {
      kind: 'heavy', bodyImg: 'texnika/heavy_medium_tank', gunImg: 'texnika/heavy_rocket_launcher', gunUp: false,
      scale: 0.42, gunScale: 0.42, gunOriginY: 0.44, pivotY: -4, muzzle: 30, mark: [0.25, 0.86, 0.75, 0.92],
    },
  }),
  builder: Object.freeze({
    sisterna: { kind: 'truck', base: 'truck2', scale: 0.6, mark: [0.15, 0.06, 0.85, 0.12] },
    kuzov: { kind: 'truck', base: 'truck1', scale: 0.6, mark: [0.15, 0.06, 0.85, 0.12] },
  }),
  collector: Object.freeze({
    kuzov: { kind: 'truck', base: 'truck1', loaded: 'truck3', scale: 0.6, mark: [0.15, 0.06, 0.85, 0.12] },
    sisterna: { kind: 'truck', base: 'truck2', loaded: 'truck3', scale: 0.6, mark: [0.15, 0.06, 0.85, 0.12] },
  }),
  // Piyoda: kutubxonada piyoda rasmi yo'q — kodda chiziladi (art/models.js), shu uslub ranglarida.
});

/**
 * Ko'rinish ta'rifi + davlat bo'yog'i → aniq rasmlar ro'yxati.
 * @returns {null | {body, hit, shadow, wreck, gun, gunHit, gunWreck, gunUp, scale, gunScale, pivotY, muzzle, mark}}
 */
export function resolveUnitLook(type, lookName, camo = '', loaded = false) {
  const look = UNIT_LOOKS[type]?.[lookName];
  if (!look) return null;
  let parts;
  if (look.kind === 'truck') parts = truckParts(loaded && look.loaded ? look.loaded : look.base, camo);
  else if (look.kind === 'heavy') {
    parts = { body: look.bodyImg, hit: null, shadow: null, wreck: null, gun: look.gunImg, gunHit: null, gunWreck: null };
  } else {
    parts = tankParts(look.base, camo, look.gun ?? 'gun');
    if (look.gunImg) Object.assign(parts, { gun: look.gunImg, gunHit: null, gunWreck: null });
  }
  if (!parts.body) return null;
  return {
    ...parts,
    gunUp: look.gunUp !== false,
    scale: look.scale ?? DESIGN.VEHICLE_SCALE,
    gunScale: look.gunScale ?? look.scale ?? DESIGN.VEHICLE_SCALE,
    gunOriginY: look.gunOriginY ?? 0.5,
    pivotY: look.pivotY ?? 0,
    muzzle: look.muzzle ?? 0,
    mark: look.mark ?? null,
  };
}

/**
 * Bino ko'rinishlari: bino turi → ko'rinish nomi → qatlamlar. Bino o'z maydoniga (w×h plitka) joylanadi.
 * Qatlam: { img, at: [x, y] — markazi maydon ulushida, w — eni maydon eni ulushida (bo'yi rasm nisbatida),
 *           h — berilsa bo'yi ham (cho'ziladi), rot — gradus }.
 * base: true — asosiy qatlam (davlat belgisi chizig'i shu qatlam pastki chetiga).
 * gun — minoraning aylanadigan quroli (stvoli PASTGA qaragan rasm), ruin — vayron bo'lganda xaroba.
 */
export const BUILDING_LOOKS = Object.freeze({
  hq: Object.freeze({
    bunker: {
      layers: [
        { img: 'bino/bunkers_big', at: [0.5, 0.5], w: 1.0, h: 1.0, base: true },
        { img: 'bino/bunkers_big_top', at: [0.5, 0.4], w: 0.74 },
        { img: 'bino/platform_big_d', at: [0.2, 0.84], w: 0.2 },
        { img: 'bino/platform_big_d', at: [0.8, 0.84], w: 0.2 },
      ],
      ruin: 'bino/ruin_2',
    },
  }),
  barracks: Object.freeze({
    bunker: {
      layers: [
        { img: 'bino/bunkers_2x2', at: [0.5, 0.5], w: 1.0, h: 1.0, base: true },
        { img: 'bino/bunker_1x1_top', at: [0.5, 0.42], w: 0.42 },
        { img: 'bino/platform_medium_d', at: [0.18, 0.18], w: 0.18 },
      ],
      ruin: 'bino/ruin_3',
    },
    uy: {
      layers: [{ img: 'bino/house_1', at: [0.5, 0.5], w: 1.0, h: 1.0, base: true }],
      ruin: 'bino/ruin_1',
    },
  }),
  factory: Object.freeze({
    bunker: {
      layers: [
        { img: 'bino/bunkers_2x1', at: [0.5, 0.3], w: 1.0, h: 0.6, base: true },
        { img: 'bino/bunkers_2x1', at: [0.5, 0.72], w: 1.0, h: 0.56 },
        { img: 'bino/platform_big_d', at: [0.86, 0.25], w: 0.16 },
        { img: 'bino/platform_big_c', at: [0.14, 0.25], w: 0.16 },
      ],
      ruin: 'bino/ruin_2',
    },
  }),
  powerPlant: Object.freeze({
    reaktor: {
      layers: [
        { img: 'bino/bunkers_1x2', at: [0.5, 0.5], w: 1.0, h: 1.0, base: true },
        { img: 'bino/bunker_round_top_4way', at: [0.5, 0.27], w: 0.78 },
        { img: 'bino/bunker_round_top_4way', at: [0.5, 0.73], w: 0.78 },
      ],
      ruin: 'bino/ruin_4',
    },
  }),
  supplyCenter: Object.freeze({
    ombor: {
      layers: [
        { img: 'bino/house_2c', at: [0.42, 0.42], w: 0.8, h: 0.8, base: true },
        { img: 'quti/box_2x2', at: [0.84, 0.82], w: 0.26 },
        { img: 'quti/box_2x1', at: [0.55, 0.9], w: 0.26 },
        { img: 'quti/barrel_top', at: [0.88, 0.2], w: 0.12 },
        { img: 'quti/barrel_top', at: [0.88, 0.36], w: 0.12 },
      ],
      ruin: 'bino/ruin_5',
    },
  }),
  tower: Object.freeze({
    bunker: {
      layers: [{ img: 'bino/bunker_round_bottom', at: [0.5, 0.5], w: 1.0, h: 1.0, base: true }],
      gun: 'bino/gun_big_dual', gunWreck: 'bino/gun_big_dual_destroyed', gunScale: 0.85, muzzle: 24,
      ruin: 'bino/ruin_6',
    },
    platforma: {
      layers: [{ img: 'bino/bunker_1x1_bottom', at: [0.5, 0.5], w: 1.0, h: 1.0, base: true }],
      gun: 'bino/gun_big_tripple', gunWreck: 'bino/gun_big_tripple_destroyed', gunScale: 0.85, muzzle: 22,
      ruin: 'bino/ruin_6',
    },
  }),
  wall: Object.freeze({
    beton: { layers: [{ img: 'bino/bunker_1x1_bottom', at: [0.5, 0.5], w: 1.06, h: 1.06, base: true }], ruin: null },
  }),
});

/**
 * Davlatlarning standart terisi (zona.js `skin` bermasa). camo — bo'yoq varianti, tint — rangni biroz siljitish
 * (0xRRGGBB, oq — o'zgarishsiz), units/buildings — har tur uchun ko'rinish nomi.
 */
const DEFAULT_UNITS = Object.freeze({
  tank: 'orta', artillery: 'raketa', special: 'ogir', builder: 'sisterna', collector: 'kuzov',
});
const DEFAULT_BUILDINGS = Object.freeze({
  hq: 'bunker', barracks: 'bunker', factory: 'bunker', powerPlant: 'reaktor', supplyCenter: 'ombor', tower: 'bunker', wall: 'beton',
});
export const DEFAULT_SKINS = Object.freeze({
  usa: Object.freeze({ camo: '', tint: 0xffffff, units: DEFAULT_UNITS, buildings: DEFAULT_BUILDINGS }),
  russia: Object.freeze({ camo: '', tint: 0xc4d0cc, units: { ...DEFAULT_UNITS, tank: 'orta-qosh' }, buildings: DEFAULT_BUILDINGS }),
  britain: Object.freeze({ camo: 'b', tint: 0xffffff, units: { ...DEFAULT_UNITS, tank: 'yengil' }, buildings: DEFAULT_BUILDINGS }),
  germany: Object.freeze({
    camo: 'c', tint: 0xe5edf5,
    units: { ...DEFAULT_UNITS, tank: 'yengil-qosh', special: 'ogir-raketa' },
    buildings: { ...DEFAULT_BUILDINGS, tower: 'platforma' },
  }),
  uzbekistan: Object.freeze({ camo: 'b', tint: 0xf2d6b8, units: { ...DEFAULT_UNITS, artillery: 'kichik' }, buildings: { ...DEFAULT_BUILDINGS, barracks: 'uy' } }),
});
export const FALLBACK_SKIN = DEFAULT_SKINS.usa;

/**
 * Davlat terisi: standart + zona.skin (faqat to'g'ri qiymatlar olinadi, noto'g'risi e'tiborsiz — o'yin buzilmaydi).
 * @param {string} countryId  @param {object|null} zonaSkin — zona.js dagi `skin`
 */
export function resolveSkin(countryId, zonaSkin = null) {
  const base = DEFAULT_SKINS[countryId] ?? FALLBACK_SKIN;
  const s = zonaSkin && typeof zonaSkin === 'object' ? zonaSkin : {};
  const camo = CAMO_VARIANTS.includes(s.camo) ? s.camo : base.camo;
  const tint = Number.isInteger(s.tint) && s.tint >= 0 && s.tint <= 0xffffff ? s.tint : base.tint;
  const units = { ...base.units };
  for (const [type, name] of Object.entries(s.units ?? {})) if (UNIT_LOOKS[type]?.[name]) units[type] = name;
  const buildings = { ...base.buildings };
  for (const [type, name] of Object.entries(s.buildings ?? {})) if (BUILDING_LOOKS[type]?.[name]) buildings[type] = name;
  return { camo, tint, units, buildings };
}

/**
 * zona.skin ni tekshirish (validate va testlar uchun): xatolar ro'yxati (bo'sh — hammasi to'g'ri).
 */
export function checkSkin(zonaSkin) {
  const errors = [];
  if (zonaSkin === null || zonaSkin === undefined) return errors;
  if (typeof zonaSkin !== 'object') return ['skin obyekt bo\'lishi kerak'];
  const known = new Set(['camo', 'tint', 'units', 'buildings']);
  for (const k of Object.keys(zonaSkin)) if (!known.has(k)) errors.push(`skin.${k}: noma'lum maydon`);
  if (zonaSkin.camo !== undefined && !CAMO_VARIANTS.includes(zonaSkin.camo)) {
    errors.push(`skin.camo: ${JSON.stringify(zonaSkin.camo)} — faqat ${CAMO_VARIANTS.map((c) => `'${c}'`).join(', ')}`);
  }
  if (zonaSkin.tint !== undefined && !(Number.isInteger(zonaSkin.tint) && zonaSkin.tint >= 0 && zonaSkin.tint <= 0xffffff)) {
    errors.push('skin.tint: 0x000000..0xffffff son bo\'lishi kerak');
  }
  for (const [type, name] of Object.entries(zonaSkin.units ?? {})) {
    if (!UNIT_LOOKS[type]?.[name]) errors.push(`skin.units.${type}: '${name}' yo'q (bor: ${Object.keys(UNIT_LOOKS[type] ?? {}).join(', ') || '—'})`);
  }
  for (const [type, name] of Object.entries(zonaSkin.buildings ?? {})) {
    if (!BUILDING_LOOKS[type]?.[name]) errors.push(`skin.buildings.${type}: '${name}' yo'q (bor: ${Object.keys(BUILDING_LOOKS[type] ?? {}).join(', ') || '—'})`);
  }
  return errors;
}

/**
 * Effektlar: nom → lenta (SHEETS dagi), tezlik (kadr/s), o'lcham ko'paytuvchisi, aralashtirish ('add' — yorug',
 * olov/chaqnash uchun; 'normal' — tutun), ovoz (SOUNDS dagi nom yoki null).
 */
export const FX = Object.freeze({
  muzzle: { sheet: 'muzzle2', fps: 60, scale: 0.45, blend: 'add', frames: [0, 7] },
  hit: { sheet: 'hit', fps: 30, scale: 0.7, blend: 'add', sound: 'zarba' },
  shellHit: { sheet: 'expl_05', fps: 40, scale: 1.0, blend: 'add', sound: 'zarba' },
  splash: { sheet: 'expl_01', fps: 40, scale: 0.8, blend: 'add', sound: 'portlash-kichik' },
  vehicleDeath: { sheet: 'expl_06', fps: 36, scale: 0.9, blend: 'add', sound: 'portlash-kichik' },
  infantryDeath: { sheet: 'expl_07', fps: 30, scale: 0.8, blend: 'normal', sound: null },
  buildingDeath: { sheet: 'expl_09', fps: 30, scale: 1.4, blend: 'add', sound: 'portlash-bino' },
  buildingDeathExtra: { sheet: 'expl_11', fps: 32, scale: 0.9, blend: 'add', sound: null },
  smoke: { sheet: 'puff_smoke_01', fps: 24, scale: 0.6, blend: 'normal', alpha: 0.7 },
  airstrike: { sheet: 'expl_10', fps: 30, scale: 1.1, blend: 'add', sound: 'portlash-katta' },
});

/** Effekt lentasi kutubxonada bormi (testlar uchun). */
export function hasSheet(name) {
  return Object.prototype.hasOwnProperty.call(SHEETS, name);
}

/**
 * Ovoz shinalari (bus): umumiy balandlik. Mixer: jang ovozi interfeysdan past, ogohlantirish eng aniq.
 */
export const SOUND_BUS = Object.freeze({ ui: 0.55, combat: 0.5, alert: 0.8 });

/**
 * Ovozlar: nom → { files — variantlar (tasodifiy biri), bus, volume, maxVoices — bir vaqtda eng ko'p,
 *   gapMs — ketma-ket eng kam oraliq, detune — ±tsent (har safar biroz boshqacha), positional — joyga bog'liq
 *   (kameradan uzoqlashsa pasayadi, chap/o'ng), priority/repeatMs/expireMs — e'lonchi (qonun 04, 8-band) }.
 */
export const SOUNDS = Object.freeze({
  // Qurollar (joyga bog'liq)
  'otish-piyoda': { files: ['miltiq_1', 'miltiq_2', 'miltiq_3', 'avtomat'], bus: 'combat', volume: 0.35, maxVoices: 4, gapMs: 45, detune: 120, positional: true },
  'otish-tank': { files: ['zambarak_1', 'zambarak_2', 'zambarak_3', 'tank_zarbi'], bus: 'combat', volume: 0.55, maxVoices: 4, gapMs: 70, detune: 80, positional: true },
  'otish-artilleriya': { files: ['artilleriya_1', 'artilleriya_2', 'gaubitsa'], bus: 'combat', volume: 0.6, maxVoices: 3, gapMs: 90, detune: 60, positional: true },
  'otish-minora': { files: ['minora_1', 'minora_2', 'pulemyot'], bus: 'combat', volume: 0.5, maxVoices: 3, gapMs: 80, detune: 80, positional: true },
  'otish-maxsus': { files: ['ogir_otish_1', 'ogir_otish_2', 'ogir_zarba', 'raketa_start'], bus: 'combat', volume: 0.6, maxVoices: 3, gapMs: 90, detune: 60, positional: true },
  zarba: { files: ['zarba_metall_1', 'zarba_metall_2', 'zarba_metall_3', 'zarba_metall_4'], bus: 'combat', volume: 0.3, maxVoices: 4, gapMs: 40, detune: 150, positional: true },
  'portlash-kichik': { files: ['portlash_kichik_1', 'portlash_kichik_2', 'portlash_kichik_3'], bus: 'combat', volume: 0.6, maxVoices: 4, gapMs: 60, detune: 100, positional: true },
  'portlash-katta': { files: ['portlash_katta_1', 'portlash_katta_2', 'portlash_past', 'portlash_uzoq'], bus: 'combat', volume: 0.75, maxVoices: 3, gapMs: 120, detune: 60, positional: true },
  'portlash-bino': { files: ['portlash_bino', 'bino_qulash', 'portlash_katta_2'], bus: 'combat', volume: 0.85, maxVoices: 2, gapMs: 200, detune: 40, positional: true },
  // Reaktiv samolyot raketasi (JetFlight; o'qituvchi qarori 2026-12-18) — kutubxonadagi mavjud fayl
  'otish-raketa': { files: ['raketa_start'], bus: 'combat', volume: 0.55, maxVoices: 3, gapMs: 120, detune: 120, positional: true },
  samolyot: { files: ['samolyot'], bus: 'combat', volume: 0.5, maxVoices: 1, gapMs: 1500, detune: 0, positional: true },
  // Interfeys (joyga bog'liq emas, faqat o'yinchining o'z harakati)
  'ui-tugma': { files: ['ui_tugma'], bus: 'ui', volume: 0.5, maxVoices: 2, gapMs: 40, detune: 0 },
  'ui-tanlash': { files: ['ui_tanlash'], bus: 'ui', volume: 0.45, maxVoices: 1, gapMs: 120, detune: 40 },
  'ui-buyruq': { files: ['ui_buyruq'], bus: 'ui', volume: 0.5, maxVoices: 1, gapMs: 120, detune: 40 },
  'ui-hujum': { files: ['ui_hujum'], bus: 'ui', volume: 0.45, maxVoices: 1, gapMs: 150, detune: 0 },
  'ui-xato': { files: ['ui_xato'], bus: 'ui', volume: 0.55, maxVoices: 1, gapMs: 300, detune: 0 },
  'ui-joylash': { files: ['ui_joylash'], bus: 'ui', volume: 0.6, maxVoices: 1, gapMs: 100, detune: 0 },
  'quduq-olindi': { files: ['quduq'], bus: 'ui', volume: 0.45, maxVoices: 1, gapMs: 500 },
  'ui-pul': { files: ['ui_pul'], bus: 'ui', volume: 0.35, maxVoices: 1, gapMs: 250, detune: 60 },
  'ui-tayyor': { files: ['ui_tayyor'], bus: 'ui', volume: 0.45, maxVoices: 1, gapMs: 250, detune: 0 },
  'ui-ochish': { files: ['ui_ochish'], bus: 'ui', volume: 0.4, maxVoices: 1, gapMs: 200, detune: 0 },
  'bino-tayyor': { files: ['bino_tayyor'], bus: 'ui', volume: 0.5, maxVoices: 1, gapMs: 400, detune: 0 },
  // E'lonchi (qonun 04, 8-band): ustuvorlik, takrorlanish oralig'i va eskirish
  'ogoh-bino-yoqotildi': { files: ['sirena_yuqotish'], bus: 'alert', volume: 0.62, priority: 8, repeatMs: 10000, expireMs: 5000 },
  'ogoh-baza-hujumda': { files: ['sirena_baza'], bus: 'alert', volume: 0.62, priority: 7, repeatMs: 10000, expireMs: 5000 },
  'ogoh-havo': { files: ['sirena_havo'], bus: 'alert', volume: 0.62, priority: 8, repeatMs: 12000, expireMs: 3500 },
  'ogoh-strategik': { files: ['ogoh_kuch'], bus: 'alert', volume: 0.8, priority: 5, repeatMs: 10000, expireMs: 5000 },
  'ogoh-pul-yetmaydi': { files: ['ogoh_yengil'], bus: 'alert', volume: 0.7, priority: 3, repeatMs: 10000, expireMs: 5000 },
  'ogoh-energiya-kam': { files: ['ogoh_kuch'], bus: 'alert', volume: 0.7, priority: 2, repeatMs: 10000, expireMs: 5000 },
  galaba: { files: ['galaba'], bus: 'alert', volume: 0.8, priority: 9, repeatMs: 0, expireMs: 5000 },
  maglubiyat: { files: ['maglubiyat'], bus: 'alert', volume: 0.8, priority: 9, repeatMs: 0, expireMs: 5000 },
});

/** O'q/qurol turi → otish ovozi. */
export const SHOT_SOUND = Object.freeze({
  infantry: 'otish-piyoda', tank: 'otish-tank', artillery: 'otish-artilleriya', tower: 'otish-minora', special: 'otish-maxsus',
  // Reaktiv samolyotlar — raketa
  typhoon: 'otish-raketa', f22: 'otish-raketa', f35: 'otish-raketa', su57: 'otish-raketa', j20: 'otish-raketa', b21: 'otish-raketa',
});

/** Ovoz fayli kutubxonada bormi (testlar uchun). */
export function hasSoundFile(name) {
  return SOUND_FILES.includes(name);
}

/** Kutubxona yo'llari (public/ ichida, sahifaga nisbatan — GitHub Pages pastki papkasida ham ishlaydi). */
export const MEDIA_PATH = Object.freeze({ atlas: 'media/atlas/', fx: 'media/effekt/', sound: 'media/ovoz/' });
