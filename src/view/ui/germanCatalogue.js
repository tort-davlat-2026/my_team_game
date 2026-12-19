import { BUILDING_TYPES, UNIT_TYPES } from '../../sim/core/constants.js';

export const exhibitNames = {
  boxer: 'Boxer', f125: 'F125 Baden-Württemberg', f123: 'F123 Brandenburg',
  u212: 'Type 212A', tornado: 'Panavia Tornado', atlas: 'Airbus A400M Atlas', tiger: 'Eurocopter Tiger',
};
export const germanNames = {
  hq:'Shtab', powerPlant:'Stansiya', barracks:'Kazarma', supplyCenter:'Ta’minot',factory:'Zavod',
  tower:'Minora',wall:'Devor',port:'Port',techCenter:'Aviazavod',incomeBuilding:'Daromad',superweapon:'Strategik',
  builder:'Quruvchi',collector:'Yig‘uvchi',infantry:'Piyoda',rocket:'Raketachi',special:'Puma',
  ship:'K130 Braunschweig',sachsen:'F124 Sachsen', ...exhibitNames,
};
export const siteTypes = [...new Set([...BUILDING_TYPES,'superweapon'])];
export const exhibitTypes = [...Object.keys(exhibitNames), ...(!BUILDING_TYPES.includes('superweapon')?['superweapon']:[])];
// germany-command.png varag'idagi kadrlar tartibi QOTIRILGAN (2026-12-18 holati). Keyin qo'shilgan turlar
// (aerodrom, umumiy havo kuchlari va h.k., #73) varaqda yo'q — ular uchun portret 3D modeldan chiziladi.
const SHEET_BUILDINGS = ['hq','powerPlant','barracks','supplyCenter','factory','tower','wall','port','techCenter','incomeBuilding','superweapon'];
const SHEET_UNITS = ['infantry','rocket','tank','artillery','special','builder','collector','ship','gepard','ch53','typhoon','sachsen',
  'abrams','leopard8','k2','armata','himars','ford','zumwalt','type055','virginia','yasen','f22','f35','su57','j20','b21'];
export const sheetOrder = [...SHEET_BUILDINGS,...SHEET_UNITS,...Object.keys(exhibitNames)];
/** Varaq kadri (yo'q bo'lsa −1). */
export const sheetFrame = type => sheetOrder.indexOf(type);
export const portraits = [...new Set([...sheetOrder,...siteTypes,...UNIT_TYPES])];
export const FRAME_W = 320, FRAME_H = 208, COLS = 6;
