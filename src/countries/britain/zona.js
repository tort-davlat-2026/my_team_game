// zona.js — Britaniyaning ERKIN ZONASI (egasi: Salohiddin). Shartnoma: CONTRACTS.md §9.4.
//
// Ko'rinish faqat o'yinning dizayn kutubxonasidan tanlanadi (skill oyin-dizayni, 8-bo'lim):
// o'zimiz rasm chizmaymiz va fayl qo'shmaymiz. Ko'rinish — faqat ko'rinish: kuch config.js dan.
// Rasm ilgaklari (drawUnit/drawBuilding/drawDecor) ishlatilmaydi: ular faqat 2D da va kutubxona uslubiga mos emas.
//
// Nega aynan shu tanlov — boshqa 3 davlatdan farq qilsin (2026-12-18 holati):
// | Narsa       | AQSh      | Rossiya         | O'zbekiston | BRITANIYA            |
// | kamuflyaj   | zaytun '' | kulrang-ko'k 'c'| qum 'b'     | jigarrang 'd' (yolg'iz) |
// | tank        | orta      | orta-qosh       | orta        | orta (Salohiddin rasmidagidek: bitta uzun stvol) |
// | artilleriya | raketa    | raketa          | kichik      | kichik               |
// | maxsus      | ogir      | ogir-raketa     | ogir        | ogir                 |
// | quruvchi    | sisterna  | kuzov           | sisterna    | kuzov                |
// | yig'uvchi   | kuzov     | sisterna        | kuzov       | kuzov (ikkalasi bir xil) |
// | kazarma     | bunker    | bunker          | uy          | uy                   |
// | minora      | bunker    | platforma       | bunker      | platforma            |
// Binolar bo'yalmaydi, shuning uchun bino birikmasi (uy + platforma) ham faqat Britaniyada.
// Tank shakli AQSh/O'zbekistonniki bilan bir xil, lekin jigarrang kamuflyaj uni ajratib turadi (Salohiddin qarori, 2026-12-18).
// 2026-12-19: Germaniyadagidek to'liq to'plam — hamma 12 bino uchun `architecture`, hamma binoga `detail3D`,
// yangi texnikaga ham (samolyot, vertolyot, dron, zenit, suv osti kemasi, kema) `vehicleDetail3D`.

import { createBritainAI } from './ai.js';
import { vehicleDetail3D, detail3D, architecture } from './rasm3d.js';

export default {
  /** O'z AI'si (ai.js): kuchli iqtisod, "Chaqmoq" reydlari, orqa eshikdan hujum + kamuflyaj. */
  createAI: createBritainAI,

  // 3D shakl (rasm3d.js): ponasimon minorali tank, sovutish minorali stansiya, mo'rili zavod, antennali shtab —
  // har davlatning shakli boshqacha bo'lishi shart (skill oyin-dizayni, 8-bo'lim)
  vehicleDetail3D,
  detail3D,
  // Me'moriy qismlar — Germaniyadagidek HAR bino uchun (12 tur), uslub "qal'a va g'isht":
  // soat minorasi, qal'a tishlari, g'isht mo'rilar, bankda ustunli peshayvon (Salohiddin, 2026-12-19)
  architecture,

  drawBuilding: null,
  drawUnit: null,
  drawDecor: null,

  skin: {
    camo: 'd', // jigarrang kamuflyaj — boshqa hech kimda yo'q
    tint: 0xe4e0d2, // yengil "o'rmon-tuproq" siljishi (och rang — rasmni loy qilmaydi)
    units: {
      // #79 (o'qituvchi qarori 2026-12-19): kutubxonaga qo'shilgan yangi ko'rinishlar Britaniya uchun
      tank: 'zamonaviy', // zamonaviy asosiy tank: yon zirh modullari, uzun stvol
      artillery: 'gaubitsa', // o'ziyurar gaubitsa
      special: 'piyoda-mashina', // "Chaqmoq" — piyoda jangovar mashinasi ko'rinishida
      builder: 'kuzov',
      collector: 'kuzov',
    },
    buildings: {
      barracks: 'uy',
      tower: 'platforma', // uch stvolli minora quroli
    },
  },
};
