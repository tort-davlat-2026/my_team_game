# Jurnal: Salohiddin (@alizoyka-cloud) - Britaniya, iqtisod va binolar

Eng yangi yozuv tepada. Shakl: [README](README.md).

## 2026-12-18 · salohiddin/britaniya-zona · PR (hali ochilmagan)
**Holat:** tugadi (2-qadam: Britaniyaning o'z AI'si); keyingi qadam — balans (config) va reyd masofasini turnir bilan sozlash
**Qildim:** Salohiddin: "yangiliklar va qurollar qo'sh, ko'p pul yig'ishni bilmayman". Yangi birlik/qurol — yadro (Q3/Q4, o'qituvchi sessiyasi), shuning uchun zonada Britaniyaning o'z AI'si yozildi; yadro o'zgarmadi.
- `main` birlashtirildi (PROGRESS conflict — ikkala tomon qatorlari qoldi). `zona.test.js` dagi `skin` muammosi main'da hal bo'lgan (`checkSkin`) — SO'ROV kerak emas.
- `src/countries/britain/ai.js` — `BritainAI` (`zona.createAI`). Qonun 06 qoidalari umumiy AI bilan bir xil (2 s qurish, 30 s qayta qurish, xavfsiz joy, kengayish formulasi, dushman 5 s, nishon usuli, MONEY_FLOAT). Uslub (`BRITAIN_AI`): IQTISOD — har markazga 3 yig'uvchi, zavoddan keyin 2-markaz, har quduqqa 2 piyoda; REYD — 3 "Chaqmoq" 90 plitka ichidagi ko'rilgan dushman ta'minot markazini va yig'uvchilarini ovlaydi; AYYOR HUJUM — yo'l tartibi orqa eshik → qanot → markaz, kirishda kamuflyaj; UR-QOCH — qo'shin 30% ga tushsa yoki bazaga 8+ dushman kelsa qaytadi; pul 400 dan oshsa har tikda sarflaydi. Port/flot qurmaydi.
- Zona `Building.js`/`geometry.js`/`Commands.js` dan import qila olmaydi (§9) — `canPlace`, `isUnlocked`, `distanceTo`, `rectGap` ai.js da qayta yozildi; test ularni yadro funksiyalari bilan solishtiradi (1000+ joy).
- `tests/zona/britainAI.test.js`: 11 test (ulanish, yadro bilan bir xil tekshiruv, "Chaqmoq" narxi taxmini, 5 daqiqalik o'yin: rad yo'q, 2 markaz, >4 yig'uvchi, quduqlar; determinizm; reyd nishoni). Hammasi: 395 test, lint toza, validate ✔.
- O'lchov (8 o'yin, 15 daqiqa, urug' 1000–1007, ochko = qo'shin + o'ldirish + quduq×50): umumiy AI bilan Britaniya 22 722 (tirik 8/8); yangi AI 21 881–22 046 (variantlar). Ya'ni kuch bo'yicha teng (8 o'yin shovqini ichida), ustun EMAS. Birinchi versiya (chekinmasdan qirilardi) 4/8 tirik edi — ur-qoch va uyga qaytish tuzatdi. Reyd bu o'yinlarda deyarli ishga tushmadi (90 plitka ichida dushman markazi ko'rinmaydi; xarita 256).
**Fayllar:** src/countries/britain/ai.js (yangi), src/countries/britain/zona.js, tests/zona/britainAI.test.js (yangi), PROGRESS.md, jurnal/salohiddin.md
**Boshqalarga ta'siri:** turnirda Britaniyani endi `ai.js` boshqaradi. `tests/ai/AIController.test.js` (MONEY_FLOAT) Britaniyani ham tekshiradi — o'tadi. @O'qituvchi: SO'ROV matnlari tayyor (xaritada pul manbalari belgisi; kutubxonaga yangi ko'rinishlar), QONUN-TAKLIF (minalar Q4 ga, kamuflyajga qarshi aniqlovchi) — Issue ochish Salohiddin roziligi bilan.
**Keyingi qadam:** 25 daqiqalik turnir (`npm run tournament`); Britaniya ochkosi oxirgi o'rinda — `config.js` ballarini qayta ko'rish (artilleriya −10 jon), `RAID_MAX_TILES` ni oshirib sinash.
**Davom ettirish uchun:** uslub raqamlari `BRITAIN_AI` da. Yadroda AI qoidasi o'zgarsa (`AI.*`, BUILDING_STATS, yangi bino) — `canPlace`/`isUnlocked` testi yiqiladi, shunga moslang.
**To'siq / savol:** Salohiddin ChatGPT'da chizilgan rasmlar va panel maketini (Germaniya, Leopard, Eurofighter...) qo'shishni so'radi — AI bilan chizilgan rasm kutubxonaga kirmaydi (skill oyin-dizayni), haqiqiy bayroq/qurol nomlari va 5-davlat — qonunga zid; g'oyalar SO'ROV/QONUN-TAKLIF orqali.
**O'rgandim:** (Salohiddin o'zi yozadi)
**Qo'shimcha (o'sha kun, PR #77 ochilgandan keyin):**
- Issue'lar ochildi: #78 (SO'ROV: xaritada pul manbalari belgisi), #79 (SO'ROV: kutubxonaga yangi texnika va panel g'oyalari — Salohiddin rasmidan), #80 (QONUN-TAKLIF: minalar Q4 ga), #81 (QONUN-TAKLIF: kamuflyajga qarshi aniqlovchi). PR #77 CI yashil.
- Sozlash tajribalari (8 o'yin, 15 daq): reyd 140 plitka — 21 881 (reyd baribir ishga tushmadi), tank joni 0 / tezlik +10 — 21 916, artilleriyasiz zavod — 20 209, hujum 1200 — 21 949. Hech biri foyda bermadi → AI va config o'zgartirilmadi. Britaniya ~22 000, boshqalar ~30 000 — sababi AI raqamlarida emas (umumiy AI bilan ham shunday edi), keyin chuqurroq tekshirish kerak.
- Salohiddin qarori: tank ko'rinishi `yengil-qosh` → `orta` (o'zi chizdirgan rasmdagidek bitta uzun stvol). Shakli AQSh/O'zbekiston bilan bir xil, 3D da jigarrang kamuflyaj (`'d'`) ajratib turadi; 2D zaxirada tank2 ning `'d'` rasmi yo'q — zaytun rangda chiqadi. `britain.test.js` yangilandi: kamuflyaj noyob, tank+bo'yoq birikmasi noyob.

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
