// mapConfig.js — o'qituvchining xarita rejasini (src/xarita/xarita.js) tekshirish.
// constants.js shu yerdan foydalanadi: reja noto'g'ri bo'lsa, o'yin aniq o'zbekcha xato bilan to'xtaydi.

/** Tekshiruv chegaralari: [eng kami, eng ko'pi]. */
export const MAP_CONFIG_LIMITS = Object.freeze({
  mapTiles: [64, 160],
  zoneSize: [16, null], // eng ko'pi: xarita yarmi − 16 (zona va markaz orasida joy qolsin)
  zoneClearMargin: [0, 8],
  lakeRadius: [0, null], // eng ko'pi: xarita yarmi − zona − 4
  forestClusters: [0, 30],
  forestClusterMin: [1, 100],
  forestClusterMax: [1, 100],
  centerCorridor: [0, 8],
  wellsPerQuadrant: [1, 4],
  wellMinDistFromZone: [2, 30],
  wellMinDistBetween: [3, 30],
});

/** Zona va markaz orasidagi eng kam masofa (plitka) — zonaSize ning yuqori chegarasi uchun. */
const ZONE_TO_CENTER_MIN = 16;
/** Ko'l va zona orasidagi eng kam masofa (plitka). */
const LAKE_TO_ZONE_MIN = 4;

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
  limits.lakeRadius = [0, half - (cfg.zoneSize ?? 0) - LAKE_TO_ZONE_MIN];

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
  if (cfg.forestClusterMax < cfg.forestClusterMin) {
    errors.push("xarita.js: 'forestClusterMax' 'forestClusterMin' dan kichik bo'lmasin");
  }
  const known = new Set(Object.keys(MAP_CONFIG_LIMITS));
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
