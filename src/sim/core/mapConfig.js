// mapConfig.js — o'qituvchining xarita rejasini (src/xarita/xarita.js) tekshirish.
// constants.js shu yerdan foydalanadi: reja noto'g'ri bo'lsa, o'yin aniq o'zbekcha xato bilan to'xtaydi.

/** Tekshiruv chegaralari: [eng kami, eng ko'pi]. */
export const MAP_CONFIG_LIMITS = Object.freeze({
  mapTiles: [64, 160],
  zoneSize: [16, null], // eng ko'pi: xarita yarmi − 16 (zona va markaz orasida joy qolsin)
  zoneOffset: [0, null], // eng ko'pi: xarita yarmi − zona − 12
  zoneClearMargin: [0, 8],
  lakeRadius: [0, null], // eng ko'pi: xarita yarmi − (zoneOffset + zona) − 4
  ponds: [0, 10],
  pondRadiusMin: [1, 8],
  pondRadiusMax: [1, 8],
  forestClusters: [0, 40],
  forestClusterMin: [1, 100],
  forestClusterMax: [1, 100],
  trees: [0, 300],
  centerCorridor: [0, 8],
  wellsPerQuadrant: [1, 4],
  wellMinDistFromZone: [2, 30],
  wellMinDistBetween: [3, 30],
  clouds: [0, 60],
});

/** Ha/yo'q sozlamalar (true/false). */
export const MAP_CONFIG_FLAGS = Object.freeze(['fogOfWar']);

/** Zona va markaz orasidagi eng kam masofa (plitka) — zonaSize ning yuqori chegarasi uchun. */
const ZONE_TO_CENTER_MIN = 16;
/** Ko'l va zona orasidagi eng kam masofa (plitka). */
const LAKE_TO_ZONE_MIN = 4;
/** Zona va xarita markazi orasida zoneOffset dan keyin ham qolishi kerak bo'lgan joy (plitka). */
const OFFSET_TO_CENTER_MIN = 12;

/**
 * Xarita rejasini tekshiradi.
 * @param {object} cfg — src/xarita/xarita.js dagi obyekt
 * @returns {string[]} xatolar (bo'sh bo'lsa — hammasi joyida)
 */
export function validateMapConfig(cfg) {
  const errors = [];
  if (!cfg || typeof cfg !== 'object') return ['xarita.js: obyekt bo\'lishi kerak (export default {...})'];

  const limits = { ...MAP_CONFIG_LIMITS };
  const half = Number.isInteger(cfg.mapTiles) ? cfg.mapTiles / 2 : 0;
  limits.zoneSize = [MAP_CONFIG_LIMITS.zoneSize[0], half - ZONE_TO_CENTER_MIN];
  limits.zoneOffset = [0, half - (cfg.zoneSize ?? 0) - OFFSET_TO_CENTER_MIN];
  limits.lakeRadius = [0, half - (cfg.zoneOffset ?? 0) - (cfg.zoneSize ?? 0) - LAKE_TO_ZONE_MIN];

  for (const [key, [min, max]] of Object.entries(limits)) {
    const v = cfg[key];
    if (!Number.isInteger(v)) {
      errors.push(`xarita.js: '${key}' butun son bo'lishi kerak (hozir: ${JSON.stringify(v)})`);
      continue;
    }
    if (v < min || v > max) errors.push(`xarita.js: '${key}' ${min}..${max} oralig'ida bo'lishi kerak (hozir: ${v})`);
  }
  if (Number.isInteger(cfg.mapTiles) && cfg.mapTiles % 2 !== 0) {
    errors.push(`xarita.js: 'mapTiles' juft son bo'lishi kerak (hozir: ${cfg.mapTiles}) — xarita 4 teng chorakka bo'linadi`);
  }
  for (const key of MAP_CONFIG_FLAGS) {
    if (typeof cfg[key] !== 'boolean') errors.push(`xarita.js: '${key}' true yoki false bo'lishi kerak (hozir: ${JSON.stringify(cfg[key])})`);
  }
  if (cfg.pondRadiusMax < cfg.pondRadiusMin) {
    errors.push("xarita.js: 'pondRadiusMax' 'pondRadiusMin' dan kichik bo'lmasin");
  }
  if (cfg.forestClusterMax < cfg.forestClusterMin) {
    errors.push("xarita.js: 'forestClusterMax' 'forestClusterMin' dan kichik bo'lmasin");
  }
  const known = new Set([...Object.keys(MAP_CONFIG_LIMITS), ...MAP_CONFIG_FLAGS]);
  for (const key of Object.keys(cfg)) {
    if (!known.has(key)) errors.push(`xarita.js: noma'lum sozlama '${key}' (bor sozlamalar: ${[...known].join(', ')})`);
  }
  return errors;
}

/** Tekshiradi va xato bo'lsa to'xtatadi. constants.js chaqiradi. */
export function assertMapConfig(cfg) {
  const errors = validateMapConfig(cfg);
  if (errors.length) throw new Error(`Xarita rejasida xato (src/xarita/xarita.js):\n- ${errors.join('\n- ')}`);
  return cfg;
}
