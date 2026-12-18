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
export const portraits = [...siteTypes,...UNIT_TYPES,...Object.keys(exhibitNames)];
export const FRAME_W = 320, FRAME_H = 208, COLS = 6;
