// zonaKit.js — davlat zonasining to'liq 3D modeli uchun ilgaklar (egasi: o'qituvchi, yadro ko'rinishi; CONTRACTS §9.4).
// Zona three.js va models.js ni import qilmaydi (§9 import qoidasi: zona kodi turnirda ham yuklanadi).
// Shuning uchun 3D asboblar ilgakka `kit` argumenti bo'lib beriladi.
import * as THREE from 'three';
import { COUNTRIES } from '../../countries/index.js';
import { Builder, unitModel, buildingModel } from './models.js';

/** Zonaga beriladigan 3D asboblar: THREE, Builder va umumiy modellar (ustiga qurish uchun). */
export const KIT3D = Object.freeze({ THREE, Builder, unitModel, buildingModel });

// Har (davlat, ilgak) bo'yicha bir marta ogohlantiriladi.
const warned = new Set();

function isGeometry(g) {
  return Boolean(g && g.isBufferGeometry);
}

/** Natija shaklini tekshiradi: birlikda hull, binoda body; balandlik musbat son. */
function validModel(hook, m) {
  if (!m || typeof m !== 'object' || !(Number.isFinite(m.height) && m.height > 0)) return false;
  if (hook === 'unitModel3D') return isGeometry(m.hull) && (m.turret == null || isGeometry(m.turret));
  return isGeometry(m.body);
}

/**
 * Zona ilgagini xavfsiz chaqiradi. Ilgak yo'q, null qaytardi, noto'g'ri shakl berdi yoki xato berdi — null:
 * chaqiruvchi umumiy modelni quradi. Bitta davlatning xatosi o'yinni to'xtatmaydi.
 * @param {object|undefined} zona
 * @param {'unitModel3D'|'buildingModel3D'} hook
 * @param {string} type — birlik yoki bino turi
 * @param {object} opts — birlik: { lod, loaded, look, camo, team }; bino: { w, h, lod, look, team }
 * @param {string} [label] — ogohlantirishdagi nom (davlat ID'si)
 */
export function modelFromZona(zona, hook, type, opts, label = '?') {
  const fn = zona?.[hook];
  if (typeof fn !== 'function') return null;
  try {
    const m = fn(type, opts, KIT3D);
    if (m == null) return null;
    if (validModel(hook, m)) return m;
    throw new Error("natija shakli noto'g'ri");
  } catch (err) {
    const key = `${label}:${hook}`;
    if (!warned.has(key)) {
      warned.add(key);
      console.warn(`[${label}] zona.js ${hook}(${type}) xato berdi: ${err.message} — umumiy model chizildi`);
    }
    return null;
  }
}

/** Davlat ID'si bo'yicha: COUNTRIES[owner].zona ilgagi. */
export function zonaModel3D(owner, hook, type, opts) {
  return modelFromZona(COUNTRIES[owner]?.zona, hook, type, opts, owner);
}
