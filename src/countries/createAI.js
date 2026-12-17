// createAI.js — davlat uchun AI boshqaruvchisini yaratish (egasi: Savron).
// Davlat zona.js da createAI bersa — uning AI'si, bermasa — umumiy AIController (yadro).
// GameScene va tools/tournament.js shu funksiyani ishlatadi.
import { AIController } from '../sim/ai/AIController.js';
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
 */
function guardAI(id, ai) {
  let warned = false;
  return {
    inner: ai,
    onTick(view) {
      try {
        const cmds = ai.onTick(view);
        return Array.isArray(cmds) ? cmds : [];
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
