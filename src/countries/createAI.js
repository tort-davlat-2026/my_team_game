// createAI.js — davlat uchun AI boshqaruvchisini yaratish (egasi: Savron).
// Davlat zona.js da createAI bersa — uning AI'si, bermasa — umumiy AIController (yadro).
// GameScene va tools/tournament.js shu funksiyani ishlatadi.
import { AIController } from '../sim/ai/AIController.js';
import { nextPowerPurchase, dropLockedPowerCommands } from '../sim/ai/powers.js';
import { COUNTRIES } from './index.js';

/**
 * @param {string} id — davlat ID'si
 * @param {'easy'|'normal'|'hard'} [difficulty='normal']
 * @param {object} [countries=COUNTRIES] — testlar uchun
 * @returns {{onTick(view: object): object[]}}
 */
export function createAI(id, difficulty = 'normal', countries = COUNTRIES) {
  const country = countries[id];
  if (!country) throw new Error(`Noma'lum davlat: ${id}`);
  const personality = country.config.aiPersonality;
  const custom = country.zona?.createAI;
  // Standart AI qurish shabloni sifatida davlatning base.js ini oladi (qonun 06, 1-band)
  if (typeof custom !== 'function') return new AIController(id, personality, difficulty, country.base);

  const ai = custom(id, personality, difficulty);
  if (!ai || typeof ai.onTick !== 'function') {
    throw new Error(`[${id}] zona.js: createAI onTick(view) metodi bor obyekt qaytarishi kerak`);
  }
  return guardAI(id, ai);
}

/**
 * O'quvchi AI'sini o'raydi: onTick xato bersa yoki massiv qaytarmasa — o'sha tikda buyruq yo'q.
 * Shunda bitta davlat AI'sidagi xato butun o'yinni to'xtatmaydi.
 * General kuchlari (qonun 03, 4–6-band; "zona bermagan narsa — standart ishlaydi"): zona AI o'zi BUY_POWER bermasa,
 * o'ram ochko bo'lganda `aiPersonality.powerOrder` (yo'q bo'lsa DEFAULT_AI.POWER_ORDER) tartibida sotib oladi;
 * sotib olinmagan kuchni ishlatish buyrug'i (ABILITY, USE_POWER {power}) jim tashlanadi — rad etilmaydi.
 */
function guardAI(id, ai) {
  let warned = false;
  return {
    inner: ai,
    onTick(view) {
      try {
        const raw = ai.onTick(view);
        const cmds = dropLockedPowerCommands(view, Array.isArray(raw) ? raw : []);
        if (!cmds.some((c) => c?.type === 'BUY_POWER')) {
          const buy = nextPowerPurchase(view, view.config?.aiPersonality?.powerOrder);
          if (buy) cmds.push(buy);
        }
        return cmds;
      } catch (err) {
        if (!warned) {
          warned = true;
          console.warn(`[${id}] zona.js AI xato berdi: ${err.message} — shu tikda buyruq yuborilmadi`);
        }
        return [];
      }
    },
  };
}
