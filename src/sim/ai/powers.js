// powers.js — AI uchun general kuchlari yordamchisi (yadro; qonun 06, 7-band; qonun 03, 4–6-band).
// Standart AI (AIController) va zona AI'lari o'rami (createAI → guardAI) shu funksiyalarni ishlatadi:
// zona AI kuch sotib olmasa — standart tartibda o'zi sotib olinadi; sotib olinmagan kuch buyrug'i tashlab yuboriladi.
import { COMMANDS } from '../core/Commands.js';
import { GENERAL_POWERS, DEFAULT_AI } from '../core/constants.js';
import { powerLevelOf } from '../economy/GeneralPowers.js';

/** view.me bo'yicha kuch darajasi (UNLOCK_ALL hisobga olinadi). */
export function viewPowerLevel(view, power) {
  return powerLevelOf(view.countryId, view.me?.powers, power);
}

/**
 * Ochko bo'lsa — tartibdagi birinchi mumkin bo'lgan kuchni sotib olish buyrug'i (bir tikda bittasi).
 * @param {object} view — sim.getView
 * @param {string[]} [order] — zona `aiPersonality.powerOrder`, bo'lmasa DEFAULT_AI.POWER_ORDER
 * @returns {object|null} BUY_POWER buyrug'i yoki null
 */
export function nextPowerPurchase(view, order = null) {
  const me = view?.me;
  if (!me || !(me.powerPoints >= 1)) return null;
  const list = Array.isArray(order) && order.length ? order : DEFAULT_AI.POWER_ORDER;
  for (const power of list) {
    const spec = GENERAL_POWERS[power];
    if (!spec || me.rank < spec.rank) continue;
    if (viewPowerLevel(view, power) >= spec.levels) continue;
    return { type: COMMANDS.BUY_POWER, power };
  }
  return null;
}

/** Sotib olinmagan kuchni ishlatish buyruqlarini olib tashlaydi (rad etish o'rniga jim tashlanadi). */
export function dropLockedPowerCommands(view, cmds) {
  return cmds.filter((cmd) => {
    if (!cmd || typeof cmd !== 'object') return true;
    if (cmd.type === COMMANDS.ABILITY) return viewPowerLevel(view, 'ability') > 0;
    if (cmd.type === COMMANDS.USE_POWER && cmd.power !== undefined) return viewPowerLevel(view, cmd.power) > 0;
    return true;
  });
}
