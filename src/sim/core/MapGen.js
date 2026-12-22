// MapGen.js — urug'dan simmetrik xarita yaratish (egasi: Savron).
// Bitta chorak (shimoli-g'arb, standart 48×48) yaratiladi va 4 tomonga aks ettiriladi:
// markazda ko'l, mayda ko'llar, o'rmon bo'laklari, yakka daraxtlar, xaroba binolar, neft quduqlari,
// 4 burchakda (burchakdan ZONE_OFFSET ichkarida) bo'sh davlat zonasi — tepalikda (qoya va kirish yo'llari),
// yonida uy qudug'i (Generals'dagidek).
// O'lcham va miqdorlar o'qituvchining src/xarita/xarita.js rejasidan (constants.js orqali).
import { Rng } from './Rng.js';
import { valleyPlan, valleyRidges } from '../../xarita/vodiy.js';
import { MAP_TILES, BASE_SIZE, ZONE_OFFSET, TERRAIN, MAPGEN, COUNTRY_IDS, CORNERS, SUPPLY } from './constants.js';

const HALF = MAP_TILES / 2; // bitta chorak o'lchami (standart 48)
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Xarita yaratadi.
 * @param {number} seed
 * @returns {ReturnType<typeof mirror>}
 */
export function generateMap(seed) {
  const rng = new Rng(seed);
  for (let attempt = 0; attempt < MAPGEN.MAX_ATTEMPTS; attempt++) {
    const quarter = buildQuarter(rng, true);
    if (!quarter) continue;
    const map = mirror(seed, quarter);
    if (isConnected(map)) return map;
  }
  // Juda kam uchraydigan holat: o'rmonsiz, daraxtsiz, mayda ko'lsiz xarita
  const quarter = buildQuarter(rng, false);
  const map = quarter ? mirror(seed, quarter) : null;
  if (map && isConnected(map)) return map;
  // Bu faqat xarita rejasi (xarita.js) noto'g'ri bo'lsa bo'ladi: quduqlar sig'madi yoki yo'l yo'q
  throw new Error(
    "Xarita yasab bo'lmadi (src/xarita/xarita.js): " +
      (quarter ? "zonalar yoki quduqlar orasida yo'l yo'q — lakeRadius ni kichraytiring"
        : "quduqlar sig'madi — wellsPerQuadrant, wellMinDistFromZone yoki wellMinDistBetween ni kamaytiring, yoki mapTiles ni kattalashtiring"),
  );
}

/** Plitkadan xarita markazigacha masofa (ko'l markazda). */
function lakeDistance(x, y) {
  const dx = x + 0.5 - HALF;
  const dy = y + 0.5 - HALF;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Chorakdagi zona chegaralari (zona burchakdan ZONE_OFFSET ichkarida). */
const ZONE_MIN = ZONE_OFFSET;
const ZONE_MAX = ZONE_OFFSET + BASE_SIZE - 1;

/** Plitkadan zonagacha masofa (Chebyshev, plitkada). Zona ichida — 0. */
function zoneDistance(x, y) {
  const dx = Math.max(ZONE_MIN - x, 0, x - ZONE_MAX);
  const dy = Math.max(ZONE_MIN - y, 0, y - ZONE_MAX);
  return Math.max(dx, dy);
}

/** Tepalik o'lchamlari (plitka): qoya zonadan D..D+T−1 masofada, kirish yo'li kengligi W. */
const D = MAPGEN.CLIFF_DISTANCE;
const T = MAPGEN.CLIFF_THICKNESS;
const W = MAPGEN.RAMP_WIDTH;
/** Yon kirish yo'llari zona o'rtasidan o'tadi: [LANE_MIN, LANE_MAX]. */
const LANE_MIN = ZONE_MIN + Math.floor(BASE_SIZE / 2) - Math.floor(W / 2);
const LANE_MAX = LANE_MIN + W - 1;

/**
 * Plitka kirish yo'li (yoki uning oldidagi tozalangan joy) ustidami.
 * Kirish yo'llari faqat markazga qaragan tomonlarda: o'ngga (yon qo'shni), pastga (yon qo'shni), diagonal (markaz).
 */
function onRamp(x, y) {
  const d = zoneDistance(x, y);
  if (d < D || d > D + T - 1 + MAPGEN.RAMP_APPROACH) return false;
  const sides = MAPGEN.RAMPS >= 2;
  const diagonal = MAPGEN.RAMPS !== 2;
  if (sides && x > ZONE_MAX && y >= LANE_MIN && y <= LANE_MAX) return true; // o'ng tomon
  if (sides && y > ZONE_MAX && x >= LANE_MIN && x <= LANE_MAX) return true; // past tomon
  // Diagonal: tepalikning markazga qaragan burchagi ochiq
  const cornerFrom = ZONE_MAX + D - Math.floor(W / 2);
  return diagonal && Math.min(x, y) >= cornerFrom;
}

/**
 * Bazaga 3 ta yo'l (qonun 05, 8-band), chorak koordinatasida: center — diagonal kirish (markazga qaragan burchak),
 * side1 — o'ng yon kirish, side2 — past yon kirish. Har biri: entry — kirish (qoya qatlami o'rtasi),
 * gather — qoya tashqarisidagi to'planish nuqtasi. Tepalik bo'lmasa ham shu joylar ishlatiladi.
 */
export function quarterApproaches() {
  const mid = Math.floor((LANE_MIN + LANE_MAX) / 2);
  const inCliff = ZONE_MAX + D + Math.floor(T / 2);
  const outside = ZONE_MAX + D + T + MAPGEN.APPROACH_GATHER_OUT;
  const diag = ZONE_MAX + D + T + Math.round(MAPGEN.APPROACH_GATHER_OUT / Math.SQRT2);
  return {
    center: { entry: { tx: inCliff, ty: inCliff }, gather: { tx: diag, ty: diag } },
    side1: { entry: { tx: inCliff, ty: mid }, gather: { tx: outside, ty: mid } },
    side2: { entry: { tx: mid, ty: inCliff }, gather: { tx: mid, ty: outside } },
  };
}

/** Uy qudug'i joyi (chorakda): zonaning o'ng tomonida, tepalik ichida. */
export function homeWellSpot() {
  return { tx: ZONE_MAX + MAPGEN.HOME_WELL_ZONE_DIST, ty: ZONE_MIN + MAPGEN.HOME_WELL_ALONG };
}

/** Daryo yarim kengligi (o'rta chiziqdan, plitka) va qirg'oq egilishi bilan eng uzoq chegarasi. */
const RIVER_HALF = MAPGEN.RIVER_WIDTH / 2;
const RIVER_REACH = RIVER_HALF > 0 ? RIVER_HALF + MAPGEN.RIVER_MEANDER : 0;
/** O'rta chiziqlar bo'ylab bo'sh yo'lak (plitka): daryo bo'lsa — daryo va uning o'rmonsiz qirg'og'i. */
const CORRIDOR = RIVER_HALF > 0 ? RIVER_REACH + MAPGEN.RIVER_BANK_CLEAR : MAPGEN.CENTER_CORRIDOR;

/** Daryoning o'rta chiziqdan yarim kengligi shu nuqtada (along — daryo bo'ylab koordinata): ilon izi. */
function riverHalfAt(along, phase) {
  return RIVER_HALF + Math.round(MAPGEN.RIVER_MEANDER * Math.sin((2 * Math.PI * along) / MAPGEN.RIVER_MEANDER_PERIOD + phase));
}

/** Ko'priklar joyi (daryo bo'ylab koordinata, ko'prikning boshlanishi): xarita chetidan ko'lgacha teng oraliqda. */
export function bridgeStarts() {
  if (RIVER_HALF <= 0) return [];
  const hi = HALF - MAPGEN.LAKE_RADIUS - 3 - MAPGEN.BRIDGE_WIDTH;
  const out = [];
  for (let k = 1; k <= MAPGEN.BRIDGES; k++) out.push(Math.round((k * hi) / (MAPGEN.BRIDGES + 1)));
  return out;
}

const shift = COUNTRY_IDS.includes('germany') ? CORNERS.germany.shift : 0;
const valley = valleyPlan({
  half: HALF, origin: ZONE_MIN, baseSize: BASE_SIZE, riverReach: RIVER_REACH, shift,
  ruinCount: MAPGEN.RUINS_PER_QUADRANT,
  plateau: MAPGEN.PLATEAU, crossings: bridgeStarts().map(b => b + MAPGEN.BRIDGE_WIDTH / 2),
});

/** Bu plitkaga o'rmon/daraxt qo'yish mumkinmi (zona atrofi va o'rta yo'laklar/daryo qirg'og'i bo'sh qoladi). */
function forestAllowed(x, y) {
  if (zoneDistance(x, y) <= MAPGEN.BASE_CLEAR_MARGIN) return false;
  if (x >= HALF - CORRIDOR || y >= HALF - CORRIDOR) return false;
  return true;
}

/**
 * Bitta chorakni yaratadi. withNature=false bo'lsa — o'rmonsiz, daraxtsiz va mayda ko'llarsiz
 * (yaroqli xarita chiqmasa oxirgi urinish).
 */
function buildQuarter(rng, withNature) {
  const t = new Uint8Array(HALF * HALF); // hammasi o't (0)
  const idx = (x, y) => y * HALF + x;
  const inQuarter = (x, y) => x >= 0 && y >= 0 && x < HALF && y < HALF;
  const ruins = [];

  // 1) Markaziy ko'l
  for (let y = 0; y < HALF; y++) {
    for (let x = 0; x < HALF; x++) {
      if (lakeDistance(x, y) < MAPGEN.LAKE_RADIUS) t[idx(x, y)] = TERRAIN.WATER;
    }
  }

  // 1.5) Daryolar: o'rta chiziqlar bo'ylab (aks ettirilganda markaziy ko'ldan 4 tomonga), ustida ko'priklar
  if (RIVER_HALF > 0) {
    const phase = rng.int(0, 628) / 100;
    for (let y = 0; y < HALF; y++) {
      for (let x = 0; x < HALF; x++) {
        if (HALF - 1 - x < riverHalfAt(y, phase) || HALF - 1 - y < riverHalfAt(x, phase)) t[idx(x, y)] = TERRAIN.WATER;
      }
    }
    for (const b0 of bridgeStarts()) {
      for (let a = b0; a < b0 + MAPGEN.BRIDGE_WIDTH; a++) {
        for (let d = HALF - 1 - RIVER_REACH - 1; d < HALF; d++) {
          if (t[idx(d, a)] === TERRAIN.WATER) t[idx(d, a)] = TERRAIN.BRIDGE; // o'ng daryo ustida
          if (t[idx(a, d)] === TERRAIN.WATER) t[idx(a, d)] = TERRAIN.BRIDGE; // past daryo ustida
        }
      }
    }
  }

  if (withNature) {
    if (valley) {
      valleyRidges(rng, (x, y) => {
        if (!valley.clear[idx(x, y)] && t[idx(x, y)] === TERRAIN.GRASS) t[idx(x, y)] = TERRAIN.CLIFF;
      });
      for (const site of valley.sites) {
        const { x, y, w, h } = site;
        ruins.push(site);
        for (let row = y; row < y + h; row++) t.fill(TERRAIN.RUIN, idx(x, row), idx(x + w, row));
      }
    }
    // 2) Mayda ko'llar (zonadan, yo'lakdan, markaziy ko'ldan va bir-biridan uzoqda)
    const ponds = [];
    for (let k = 0; k < MAPGEN.PONDS_PER_QUADRANT; k++) {
      const r = rng.int(MAPGEN.POND_RADIUS_MIN, MAPGEN.POND_RADIUS_MAX);
      const maxC = HALF - 1 - CORRIDOR - r - 1;
      for (let tries = 0; tries < MAPGEN.POND_PLACE_TRIES; tries++) {
        const cx = rng.int(r + 1, Math.max(r + 1, maxC));
        const cy = rng.int(r + 1, Math.max(r + 1, maxC));
        if (zoneDistance(cx, cy) <= r + MAPGEN.BASE_CLEAR_MARGIN + 1) continue;
        if (valley) {
          let blocked = false;
          for (let y = cy - r; y <= cy + r && !blocked; y++) {
            for (let x = cx - r; x <= cx + r; x++) {
              if (valley.clear[idx(x, y)] || t[idx(x, y)] !== TERRAIN.GRASS) { blocked = true; break; }
            }
          }
          if (blocked) continue;
        }
        if (MAPGEN.LAKE_RADIUS > 0 && lakeDistance(cx, cy) < MAPGEN.LAKE_RADIUS + r + MAPGEN.WELL_MIN_DIST_FROM_LAKE) continue;
        if (ponds.some((o) => Math.hypot(o.x - cx, o.y - cy) < o.r + r + MAPGEN.WELL_MIN_DIST_FROM_LAKE)) continue;
        ponds.push({ x: cx, y: cy, r });
        for (let y = cy - r; y <= cy + r; y++) {
          for (let x = cx - r; x <= cx + r; x++) {
            if (inQuarter(x, y) && Math.hypot(x - cx, y - cy) < r + 0.5) t[idx(x, y)] = TERRAIN.WATER;
          }
        }
        break;
      }
    }

    // 3) O'rmon bo'laklari (tasodifiy yurish)
    for (let k = 0; k < MAPGEN.FOREST_CLUSTERS_PER_QUADRANT; k++) {
      let x = rng.int(0, HALF - 1);
      let y = rng.int(0, HALF - 1);
      const size = rng.int(MAPGEN.FOREST_CLUSTER_MIN, MAPGEN.FOREST_CLUSTER_MAX);
      for (let s = 0; s < size; s++) {
        if (!valley?.clear[idx(x, y)] && forestAllowed(x, y) && t[idx(x, y)] === TERRAIN.GRASS) t[idx(x, y)] = TERRAIN.FOREST;
        const [dx, dy] = rng.pick(DIRS);
        x = Math.min(HALF - 1, Math.max(0, x + dx));
        y = Math.min(HALF - 1, Math.max(0, y + dy));
      }
    }

    // 4) Yakka daraxtlar
    let trees = 0;
    const tries = MAPGEN.TREES_PER_QUADRANT * MAPGEN.TREE_PLACE_TRIES_FACTOR;
    for (let k = 0; k < tries && trees < MAPGEN.TREES_PER_QUADRANT; k++) {
      const x = rng.int(0, HALF - 1);
      const y = rng.int(0, HALF - 1);
      if (valley?.clear[idx(x, y)] || !forestAllowed(x, y) || t[idx(x, y)] !== TERRAIN.GRASS) continue;
      t[idx(x, y)] = TERRAIN.FOREST;
      trees += 1;
    }
  }

  // 5) Egasiz xaroba binolar: markaziy ko'l atrofida, o'rta yo'laklardan tashqarida (to'siq, pana va garnizon — qonun 05, 5-band)
  if (withNature && !valley) {
    for (let k = 0; k < MAPGEN.RUINS_PER_QUADRANT; k++) {
      const w = rng.int(MAPGEN.RUIN_SIZE_MIN, MAPGEN.RUIN_SIZE_MAX);
      const h = rng.int(MAPGEN.RUIN_SIZE_MIN, MAPGEN.RUIN_SIZE_MAX);
      for (let tries = 0; tries < MAPGEN.RUIN_PLACE_TRIES; tries++) {
        const rx = rng.int(0, HALF - 1 - CORRIDOR - w);
        const ry = rng.int(0, HALF - 1 - CORRIDOR - h);
        const ring = lakeDistance(rx + w / 2, ry + h / 2) - MAPGEN.LAKE_RADIUS;
        if (ring < MAPGEN.RUIN_RING_MIN || ring > MAPGEN.RUIN_RING_MAX) continue;
        if (zoneDistance(rx, ry) <= D + T + MAPGEN.RAMP_APPROACH) continue;
        const g = MAPGEN.RUIN_GAP;
        if (ruins.some((o) => rx < o.x + o.w + g && o.x < rx + w + g && ry < o.y + o.h + g && o.y < ry + h + g)) continue;
        let free = true;
        for (let y = ry; y < ry + h && free; y++) for (let x = rx; x < rx + w; x++) if (t[idx(x, y)] !== TERRAIN.GRASS) free = false;
        if (!free) continue;
        ruins.push({ x: rx, y: ry, w, h });
        for (let y = ry; y < ry + h; y++) for (let x = rx; x < rx + w; x++) t[idx(x, y)] = TERRAIN.RUIN;
        break;
      }
    }
  }

  // 6) Tepalik: zona atrofida qoya halqasi, ichi bo'sh, kirish yo'llari va ularning oldi ochiq
  if (MAPGEN.PLATEAU) {
    for (let y = 0; y < HALF; y++) {
      for (let x = 0; x < HALF; x++) {
        const d = zoneDistance(x, y);
        if (onRamp(x, y) || d < D) t[idx(x, y)] = TERRAIN.GRASS;
        else if (d <= D + T - 1) t[idx(x, y)] = TERRAIN.CLIFF;
      }
    }
  }

  // 6.5) Ta'minot omborlari (qonun 05, 3-band): uy ombori (tepalik ichida), kengayish ombori, markaz tomonda uyum.
  // Ombor maydoni va atrofidagi 1 plitka o'tga aylantiriladi (o'rmon, suv, xaroba olinadi).
  const supplies = [];
  for (const s of supplySpots()) {
    if (s.tx < 1 || s.ty < 1 || s.tx + s.size + 1 > HALF || s.ty + s.size + 1 > HALF) continue; // kichik xaritada sig'madi
    for (let y = s.ty - 1; y <= s.ty + s.size; y++) for (let x = s.tx - 1; x <= s.tx + s.size; x++) t[idx(x, y)] = TERRAIN.GRASS;
    // Atrofida ta'minot markazi va yig'uvchi uchun joy: o'rmon tozalanadi (tepalik bo'lmasa ham)
    const m = MAPGEN.SUPPLY_FOREST_CLEAR;
    for (let y = s.ty - m; y < s.ty + s.size + m; y++) {
      for (let x = s.tx - m; x < s.tx + s.size + m; x++) if (inQuarter(x, y) && t[idx(x, y)] === TERRAIN.FOREST) t[idx(x, y)] = TERRAIN.GRASS;
    }
    supplies.push(s);
  }
  const nearSupply = (x, y) => supplies.some((s) => Math.hypot(s.tx + s.size / 2 - x, s.ty + s.size / 2 - y) < MAPGEN.SUPPLY_WELL_GAP);

  // Shimoliy zona va uning uchta ombori uchun ochiq maydon.
  if (shift) {
    for (let y = 0; y <= ZONE_MAX + 6; y++) {
      t.fill(TERRAIN.GRASS, idx(shift, y), idx(shift + ZONE_MAX + 7, y));
    }
    for (const s of supplies) {
      for (let y = s.ty - 2; y < s.ty + s.size + 2; y++) {
        t.fill(TERRAIN.GRASS, idx(shift + s.tx - 2, y), idx(shift + s.tx + s.size + 2, y));
      }
    }
  }
  // 7) Quduqlar (atrofida suv bo'lmasin). Uy qudug'i birinchi — tepalik ichida, zona yonida
  const wells = [];
  if (MAPGEN.HOME_WELL) {
    const h = homeWellSpot();
    t[idx(h.tx, h.ty)] = TERRAIN.GRASS;
    wells.push({ ...h, home: true });
  }
  const r = MAPGEN.WELL_CLEAR_RADIUS;
  const maxCoord = HALF - 1 - r - 1; // aks ettirilgan quduq bilan tegmasligi uchun
  const waterNear = (wx, wy) => {
    for (let y = wy - r; y <= wy + r; y++) {
      for (let x = wx - r; x <= wx + r; x++) if (inQuarter(x, y) && t[idx(x, y)] === TERRAIN.WATER) return true;
    }
    return false;
  };
  for (let w = 0; w < MAPGEN.WELLS_PER_QUADRANT; w++) {
    let placed = false;
    for (let tries = 0; tries < MAPGEN.WELL_PLACE_TRIES && !placed; tries++) {
      const x = rng.int(r, maxCoord);
      const y = rng.int(r, maxCoord);
      if (valley?.clear[idx(x, y)]) continue;
      if (zoneDistance(x, y) < MAPGEN.WELL_MIN_DIST_FROM_BASE) continue;
      if (MAPGEN.PLATEAU && zoneDistance(x, y) < D + T + 1) continue; // tepalik ichida yoki qoyada emas
      if (t[idx(x, y)] !== TERRAIN.GRASS && t[idx(x, y)] !== TERRAIN.FOREST) continue;
      if (lakeDistance(x, y) - MAPGEN.LAKE_RADIUS < MAPGEN.WELL_MIN_DIST_FROM_LAKE) continue;
      if (waterNear(x, y)) continue;
      if (nearSupply(x, y)) continue;
      if (shift && (zoneDistance(x - shift, y) < MAPGEN.WELL_MIN_DIST_FROM_BASE + 3 || nearSupply(x - shift, y))) continue;
      if (wells.some((o) => !o.home && Math.hypot(o.tx - x, o.ty - y) < MAPGEN.WELL_MIN_DIST_BETWEEN)) continue;
      wells.push({ tx: x, ty: y });
      placed = true;
    }
    if (!placed) return null; // bu urinish yaroqsiz
  }

  // Quduq atrofidagi o'rmonni tozalaymiz
  for (const wl of wells) {
    for (let y = wl.ty - r; y <= wl.ty + r; y++) {
      for (let x = wl.tx - r; x <= wl.tx + r; x++) {
        if (inQuarter(x, y) && t[idx(x, y)] === TERRAIN.FOREST) t[idx(x, y)] = TERRAIN.GRASS;
      }
    }
  }
  return { terrain: t, wells, supplies, ruins };
}

/** Chorakdagi ombor joylari (chap-yuqori burchak, plitka): uy, kengayish, markaz uyumi. */
function supplySpots() {
  const big = SUPPLY.SIZE.big;
  return [
    { kind: 'big', size: big, tx: ZONE_MIN + MAPGEN.HOME_SUPPLY_ALONG, ty: ZONE_MAX + MAPGEN.HOME_SUPPLY_OUT, home: true },
    { kind: 'big', size: big, tx: ZONE_MAX + MAPGEN.EXPANSION_SUPPLY_OUT, ty: ZONE_MAX + MAPGEN.EXPANSION_SUPPLY_OUT },
    { kind: 'small', size: SUPPLY.SIZE.small, tx: ZONE_MAX + MAPGEN.CENTER_PILE_OUT, ty: ZONE_MAX + MAPGEN.CENTER_PILE_OUT },
  ];
}

/** Chorakni 4 tomonga aks ettirib, to'liq xarita yasaydi. */
function mirror(seed, quarter) {
  const terrain = new Uint8Array(MAP_TILES * MAP_TILES);
  const last = MAP_TILES - 1;
  for (let y = 0; y < HALF; y++) {
    for (let x = 0; x < HALF; x++) {
      const v = quarter.terrain[y * HALF + x];
      terrain[y * MAP_TILES + x] = v;
      terrain[y * MAP_TILES + (last - x)] = v;
      terrain[(last - y) * MAP_TILES + x] = v;
      terrain[(last - y) * MAP_TILES + (last - x)] = v;
    }
  }
  // Quduqlar: har davlat burchagi tartibida (COUNTRY_IDS), id 0..N. Uy qudug'ida home = shu davlat ID'si
  const wells = [];
  for (const country of COUNTRY_IDS) {
    const c = CORNERS[country];
    for (const w of quarter.wells) {
      if (c.shift && !w.home) continue;
      wells.push({
        id: wells.length,
        tx: c.flipX ? last - w.tx : w.tx + (c.shift ?? 0),
        ty: c.flipY ? last - w.ty : w.ty,
        ...(w.home ? { home: country } : {}),
      });
    }
  }
  // Omborlar: aks ettirilganda to'rtburchak burchagi ham suriladi (o'lcham − 1). home — shu davlatniki yonidagi
  const supplies = [];
  for (const country of COUNTRY_IDS) {
    const c = CORNERS[country];
    for (const s of quarter.supplies ?? []) {
      supplies.push({
        id: supplies.length,
        kind: s.kind,
        tx: c.flipX ? last - s.tx - (s.size - 1) : s.tx + (c.shift ?? 0),
        ty: c.flipY ? last - s.ty - (s.size - 1) : s.ty,
        w: s.size,
        h: s.size,
        boxes: SUPPLY.BOXES[s.kind],
        home: s.home ? country : null,
      });
    }
  }
  // Xarobalar (garnizon binolari): to'rt burchakka aks ettiriladi (to'rtburchak burchagi o'lcham − 1 ga suriladi)
  const ruins = [];
  for (const country of COUNTRY_IDS) {
    const c = CORNERS[country];
    if (c.shift) continue; // surilgan (shimoliy) zona uchun alohida chorak yo'q
    for (const r of quarter.ruins ?? []) {
      ruins.push({
        tx: c.flipX ? last - r.x - (r.w - 1) : r.x,
        ty: c.flipY ? last - r.y - (r.h - 1) : r.y,
        style: r.style ?? 'ruin',
        w: r.w,
        h: r.h,
      });
    }
  }
  // AI yo'llari: har davlat burchagiga aks ettiriladi (o'tiladigan plitkaga World suradi)
  const approaches = {};
  const q = quarterApproaches();
  const flip = (c, p) => ({ tx: c.flipX ? last - p.tx : p.tx + (c.shift ?? 0), ty: c.flipY ? last - p.ty : p.ty });
  for (const country of COUNTRY_IDS) {
    const c = CORNERS[country];
    approaches[country] = {};
    for (const [name, a] of Object.entries(q)) approaches[country][name] = { entry: flip(c, a.entry), gather: flip(c, a.gather) };
  }
  return { seed, terrain, wells, supplies, approaches, ruins, roads: valley?.roads ?? [] };
}

/** Har bazadan har quduqqa va boshqa bazalarga yo'l bormi (BFS, relyef bo'yicha). */
export function isConnected(map) {
  const mid = ZONE_OFFSET + Math.floor(BASE_SIZE / 2); // zona markazi
  const reach = floodFrom(map.terrain, mid, mid);
  const at = (x, y) => reach[y * MAP_TILES + x] === 1;
  const last = MAP_TILES - 1;
  // Simmetriya tufayli bitta bazadan tekshirish yetarli, lekin 4 bazani ham tekshiramiz
  const baseCenters = [[mid, mid], [last - mid, mid], [mid, last - mid], [last - mid, last - mid]];
  if (COUNTRY_IDS.includes('germany')) baseCenters.push([mid + CORNERS.germany.shift, mid]);
  if (!baseCenters.every(([x, y]) => at(x, y))) return false;
  // Vodiydagi har garnizonning ochiq halqasiga bazadan ham yetib borish kerak.
  if (map.roads?.length && !map.ruins.every(r => at(r.tx - 1, r.ty))) return false;
  return map.wells.every((w) => at(w.tx, w.ty));
}

/** Relyef bo'yicha toshqin to'ldirish: yetib boriladigan plitkalar = 1. */
export function floodFrom(terrain, sx, sy) {
  const reach = new Uint8Array(MAP_TILES * MAP_TILES);
  if (terrain[sy * MAP_TILES + sx] !== TERRAIN.GRASS) return reach;
  const queue = [sy * MAP_TILES + sx];
  reach[queue[0]] = 1;
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head];
    const x = i % MAP_TILES;
    const y = (i - x) / MAP_TILES;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_TILES || ny >= MAP_TILES) continue;
      const ni = ny * MAP_TILES + nx;
      if (reach[ni] || (terrain[ni] !== TERRAIN.GRASS && terrain[ni] !== TERRAIN.BRIDGE)) continue;
      reach[ni] = 1;
      queue.push(ni);
    }
  }
  return reach;
}
