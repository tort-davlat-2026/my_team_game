// zona.js — Britaniyaning ERKIN ZONASI (egasi: Salohiddin). Shartnoma: CONTRACTS.md §9.4.
//
// Ko'rinish faqat o'yinning dizayn kutubxonasidan tanlanadi (skill oyin-dizayni, 8-bo'lim):
// o'zimiz rasm chizmaymiz va fayl qo'shmaymiz. Ko'rinish — faqat ko'rinish: kuch config.js dan.
// Rasm ilgaklari (drawUnit/drawBuilding/drawDecor) ishlatilmaydi: ular faqat 2D da va kutubxona uslubiga mos emas.
//
// Nega aynan shu tanlov — boshqa 3 davlatdan farq qilsin (2026-12-17 holati):
// | Narsa       | AQSh      | Rossiya         | O'zbekiston | BRITANIYA            |
// | kamuflyaj   | zaytun '' | kulrang-ko'k 'c'| qum 'b'     | jigarrang 'd' (yolg'iz) |
// | tank        | orta      | orta-qosh       | orta        | yengil-qosh (yolg'iz) |
// | artilleriya | raketa    | raketa          | kichik      | kichik               |
// | maxsus      | ogir      | ogir-raketa     | ogir        | ogir                 |
// | quruvchi    | sisterna  | kuzov           | sisterna    | kuzov                |
// | yig'uvchi   | kuzov     | sisterna        | kuzov       | kuzov (ikkalasi bir xil) |
// | kazarma     | bunker    | bunker          | uy          | uy                   |
// | minora      | bunker    | platforma       | bunker      | platforma            |
// Binolar bo'yalmaydi, shuning uchun bino birikmasi (uy + platforma) ham faqat Britaniyada.

import { createBritainAI } from './ai.js';

export default {
  /** O'z AI'si (ai.js): kuchli iqtisod, "Chaqmoq" reydlari, orqa eshikdan hujum + kamuflyaj. */
  createAI: createBritainAI,

  drawBuilding: null,
  drawUnit: null,
  drawDecor: null,

  skin: {
    camo: 'd', // jigarrang kamuflyaj — boshqa hech kimda yo'q
    tint: 0xe4e0d2, // yengil "o'rmon-tuproq" siljishi (och rang — rasmni loy qilmaydi)
    units: {
      tank: 'yengil-qosh', // yengil korpus + qo'sh stvol: tez tankga mos
      artillery: 'kichik', // ixcham zambarak
      special: 'ogir', // "Chaqmoq": og'ir korpus, katta qurol
      builder: 'kuzov',
      collector: 'kuzov',
    },
    buildings: {
      barracks: 'uy',
      tower: 'platforma', // uch stvolli minora quroli
    },
  },
};
