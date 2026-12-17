# Jurnal: Salohiddin (@alizoyka-cloud) - Britaniya, iqtisod va binolar

Eng yangi yozuv tepada. Shakl: [README](README.md).

## 2026-12-17 · salohiddin/britaniya-zona · PR (hali ochilmagan)
**Holat:** tugadi (1-qadam: zona); keyingi qadam — o'z AI'si
**Qildim:** Salohiddin: "zonam boshqalarnikiga o'xshamasin, kuchli harbiy zona bo'lsin". Hammasi faqat `src/countries/britain/` da, yadro o'zgarmadi.
- `config.js`: 8 ball to'liq — piyoda zarar +10/tezlik +15, tank jon −5/zarar +10/tezlik +15, artilleriya jon −10/masofa +5. Maxsus birlik **"Chaqmoq"** (zavod, texnika): jon 550, zarar 45, masofa 6, tezlik 1.7, vsInfantry 1.2 / vsBuilding 1.1 — kuch 1.59 (≤ 1.6), narx formuladan ≈ 320. Qobiliyat: kamuflyaj 10 birlik × 12 s (tiklanish ≈ 92 s). AI: aggression 0.6, expandPriority 0.8, hujum 900 da. Texnika tanlandi (TZ'dagi "Komandos" piyoda o'rniga), chunki 3D da maxsus birlik har doim og'ir zanjirli korpus bilan chiziladi.
- `base.js`: "Qal'a" — shtab orqa burchakda (3,3); standart AI uchun qurish tartibi: kazarma (12,3) → sharqiy minora (16,9) → zavod (3,12) → janubiy minora (9,16), byudjet 690/790. Bezaklar: 2 toj ustun, vertolyot maydonchasi, darvozalarda qum qoplari, yashiklar, orqa burchakda daraxtlar.
- `zona.js` → `skin` (kutubxonadan, skill oyin-dizayni 8): kamuflyaj `'d'` jigarrang + tint 0xe4e0d2, tank `yengil-qosh`, artilleriya `kichik`, maxsus `ogir`, quruvchi/yig'uvchi `kuzov`, kazarma `uy`, minora `platforma`. Kamuflyaj, tank va bino birikmasi boshqa 3 davlatda yo'q (test tekshiradi).
- `special.js`: zaxira 2D rasm — ponasimon korpus, jigarrang kamuflyaj, uzun stvol, orqada davlat chizig'i.
- `tests/zona/britain.test.js`: 10 test (validator, 8 ball, kuch ≤ 1.6, tiklanish 60–120, byudjet, skin toza va noyob, drawSpecial).
- Simulyatsiya (urug' 1, 4 ta AI, 10 daq): 3-daqiqada 2 minora, 2 zavod, 40 piyoda, 3 "Chaqmoq", 5 quduq; kamuflyaj 176, 268, 360, 452-soniyalarda; 10-daqiqada 4 davlat ham tirik.
**Fayllar:** src/countries/britain/config.js, base.js, zona.js, special.js; tests/zona/britain.test.js; PROGRESS.md; jurnal/salohiddin.md
**Boshqalarga ta'siri:** @O'qituvchi/@Savron — `tests/zona/zona.test.js` dagi `ZONA_KEYS` da `skin` yo'q (CONTRACTS §9.4 da bor), shuning uchun `skin` yozgan har zona (Britaniya, Rossiya `sardor/rossiya`) shu testda yiqiladi — SO'ROV. @Sardor — Britaniya kamuflyaji `'d'`, sizniki `'c'`: to'qnashuv yo'q.
**Keyingi qadam:** o'z AI'si (`src/countries/britain/ai.js`, `zona.createAI`): erta quduq egallash, yig'uvchilarga reyd, kamuflyaj bilan yashirin hujum, ko'proq minora; keyin turnir (15–35%).
**Davom ettirish uchun:** branch `salohiddin/britaniya-zona`. AI yozishda `src/sim/ai/AIController.js` ni namuna sifatida O'QISH mumkin, lekin import qilib bo'lmaydi (zona faqat o'z papkasi + constants.js + Rng.js dan import qiladi). `createAI` ga `base` uzatilmaydi — `./base.js` ni o'zi import qilsin.
**To'siq / savol:** `tests/zona/zona.test.js` — SO'ROV Issue (ochilishi kerak).
**O'rgandim:** (Salohiddin o'zi yozadi)
