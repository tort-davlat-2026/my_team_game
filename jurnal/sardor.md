# Jurnal: Sardor (@saxobesanov2-hash) - Rossiya, birliklar

Eng yangi yozuv tepada. Shakl: [README](README.md).

## 2026-12-21 · sardor/rossiya-tank · PR (yangi)
**Holat:** tugadi (review kutyapti)
**Qildim:** Ustoz Issue'larni yopdi: #74 holat paneli va #96 (strategik qurol qurolni bir zarbada yo'q qiladi) — PR #98 da hamma uchun qilindi; #65 rad (Razvedka general kuchi bor); #69 — "o'z zonangizda 3D model chizing". Shu bo'yicha `src/countries/russia/texnika3d.js`: `zona.unitModel3D` tank va maxsus birlik uchun o'z modeli (kit.Builder bilan, three import qilinmaydi), qolgan turlar — null (umumiy model + skin). Brauzerda alohida sahnada ko'rildi. `sardor/rossiya` main'dan 41 commit orqada edi; merge commit'ni qo'riqchi begona fayl deb to'xtatdi — shuning uchun main'dan yangi branch ochildi.
**Fayllar:** src/countries/russia/texnika3d.js, src/countries/russia/zona.js, tests/units/russiaModel3D.test.js, PROGRESS.md, jurnal/sardor.md
**Boshqalarga ta'siri:** yo'q (faqat Rossiya ko'rinishi). Qo'riqchi: merge paytida `git diff --cached --merge-base origin/main` main'dan kelgan fayllarni ham ko'rsatadi — SKILL-TAKLIF bo'lishi mumkin.
**Keyingi qadam:** Rossiya AI'si (aiEconomy tayyor, aiArmy va ai.js — `git stash` da), benchmark, keyin zona.createAI yoqiladi; `aiPersonality.powerOrder` (#65 maslahati).
**Davom ettirish uchun:** `git stash list` → "russia AI wip (3 agent)".
**To'siq / savol:** yo'q.
**O'rgandim:** (Claude yozdi) Zona three.js ni import qilmaydi — yadro `kit` (THREE, Builder) beradi, shunda zona kodi turnirda (brauzersiz) ham yuklanadi.

## 2026-12-18 (4) · sardor/rossiya · Issue #96
**Holat:** kutyapti (o'qituvchi javobi)
**Qildim:** Sardor: "yadro qurolim juda kuchsiz, 1 zarbada raqib yadro qurolini yo'q qilsin". Strategik qurol (Rossiya — `zalp`) hali main'da yo'q (PR #70). Qonun 03-texnologiya 7-band: bino joni 2 000, eng kuchli zarba ham bir o'zi yiqitolmaydi — yadro qoidasi, hamma uchun bir xil. Kod o'zgartirilmadi; QONUN-TAKLIF Issue #96 ochildi (o'qituvchiga), muqobil: bino jonini kamaytirish yoki `vsBuilding` — hamma uchun.
**Fayllar:** PROGRESS.md, jurnal/sardor.md
**Boshqalarga ta'siri:** o'qituvchi - Issue #96 (strategik qurol balansi).
**Keyingi qadam:** javob kelsa va PR #70 merge bo'lsa — Rossiya AI'siga `zalp` ishlatishni qo'shish.
**Davom ettirish uchun:** https://github.com/tort-davlat-2026/my_team_game/issues/96
**To'siq / savol:** o'qituvchi qarori.
**O'rgandim:** (Claude yozdi) Qonunda "atayin" deb yozilgan qoida o'yin muvozanati uchun: raqib taymerni ko'rib, otilishdan oldin hujum qilishga ulguradi.

## 2026-12-18 (3) · sardor/rossiya · Issue #74
**Holat:** kutyapti (o'qituvchi javobi)
**Qildim:** PR #72 merge bo'ldi (ustoz tasdiqladi; CI `zona.test.js` dagi `skin` kaliti ustoz tomonidan tuzatildi), `main` branch'ga olindi. Sardor: "loyihaga status bar qo'sh". Qonun 04-1: pastki panelda tanlangan obyekt "portreti va joni" — hali yo'q; panel yadro UI, shuning uchun SO'ROV Issue #74: rasm (kutubxona + `zona.skin`), jon chizig'i, ko'rsatkichlar, buyruq/unvon, ko'p tanlovda sonlar.
**Fayllar:** PROGRESS.md, jurnal/sardor.md
**Boshqalarga ta'siri:** o'qituvchi - Issue #74; `Selection` tanlanganlar ro'yxatini panelga moslab beradi.
**Keyingi qadam:** javob kelsa — `Selection` dan kerakli ma'lumot.
**Davom ettirish uchun:** https://github.com/tort-davlat-2026/my_team_game/issues/74
**To'siq / savol:** o'qituvchi qarori.
**O'rgandim:** (Claude yozdi) So'rovni qonundagi bandga bog'lasak ("04-1: portret va joni"), u yangi g'oya emas, rejadagi ishni eslatish bo'ladi.

## 2026-12-18 (2) · sardor/rossiya · Issue #73
**Holat:** kutyapti (o'qituvchi javobi)
**Qildim:** Sardor: "qiruvchi samolyotlar va ularni chiqaradigan alohida zavod qo'sh, juda kuchli bo'lsin". Yangi birlik va bino turi yadroda (`UNIT_TYPES`, `BUILDING_STATS`, CONTRACTS), qonunda havo — Q5 (02-jang, 1-band), shuning uchun o'zimiz yozmadik: SO'ROV Issue #73 — aerodrom, qiruvchi samolyot, havo hujumiga qarshi muvozanat, hamma uchun bir xil.
**Fayllar:** PROGRESS.md, jurnal/sardor.md
**Boshqalarga ta'siri:** o'qituvchi - Issue #73.
**Keyingi qadam:** javob kelsa — config.js, AI'da aerodrom va samolyot, `zona.skin`.
**Davom ettirish uchun:** https://github.com/tort-davlat-2026/my_team_game/issues/73
**To'siq / savol:** o'qituvchi qarori.
**O'rgandim:** (Claude yozdi) "Faqat menda juda kuchli" so'rovni "hamma uchun adolatli qoida + davlat farqi config orqali" qilib yozsak, qabul qilinish ehtimoli ko'proq.

## 2026-12-18 · sardor/rossiya · PR (yangi)
**Holat:** tayyor (review kutyapti)
**Qildim:** Sardor: "raketali tanklar juda uzoqdan otsin, oddiy askar tezligida yursin". Zonada (config.js) mumkin bo'lgani qilindi: `special.range` 11 → 13, `speed` 0.8 → 1.6 (= `UNIT_STATS.infantry.speed`), `hp` 220 → 160 — kuch chegarasi (tank × 1.6) ichida qolish uchun. Kuch 1.461 → 1.519, narx avtomatik 305. Test: "sekin" o'rniga "piyoda tezligida". O'lchov (urug' 3000–3007, 15 daqiqa, hammasi standart AI): Rossiya 1-o'rin 1/8 → 4/8, o'rtacha o'rin 1.88 → 1.50, ochko ~31 700 → ~34 600.
Qilinmadi (yadro, hamma uchun bir xil qoida — qonun): minora masofasi/zarari, ta'minot markazidan 3 mashina, faqat Rossiyaga ko'proq birlik limiti, bomba radiusi (bomba — AQShniki, PR #70; Rossiyada `zalp`), kemalar, raketa aniqligi (bunday ko'rsatkich yo'q).
**Fayllar:** src/countries/russia/config.js, tests/units/russiaCountry.test.js, PROGRESS.md, jurnal/sardor.md
**Boshqalarga ta'siri:** Salohiddin (balans) — Rossiya maxsus birligi tezroq va uzoqroq, validate o'tadi.
**Keyingi qadam:** PR review; PR #70 merge bo'lgach `zalp` ni AI'da ishlatish.
**Davom ettirish uchun:** kuchni `powerRatio` (src/sim/balance/costFormula.js) bilan hisoblang, 1.6 dan oshmasin.
**To'siq / savol:** —
**O'rgandim:** (Claude yozdi) Birlik tezroq va uzoqroq bo'lsa, formulaga ko'ra joni kamayadi va narxi oshadi — kuchli birlik "tekin" bo'lmaydi.

## 2026-12-17 (6) · sardor/rossiya · o'lchov
**Holat:** tugadi (kod o'zgarmadi)
**Qildim:** Sardor: "Rossiyani kuchaytirishni davom ettir". Taxmin bilan o'zgartirmaslik uchun avval o'lchadik: vaqtinchalik skript Rossiyani standart AI bilan, boshqa 3 davlatni odatdagidek o'ynatdi (15 daqiqa, har xil urug'). (1) Baza tartibi, 12 o'yindan: hozirgi — o'rtacha o'rin 1.75, ochko ~32 600; "tez zavod" (kazarma → zavod → 2-kazarma → 1 minora) — 1.75, ~32 800; "zavod + 2 minora" — 1.75, ~32 200. (2) `aiPersonality`, 8 o'yindan: hozirgi (piyoda/artilleriya, hujum 1000) — 1.88; tank ustun (1500) — 1.88; aralash (1200) — 2.00; og'ir texnika (1400) — 2.13; quduqqa ko'proq (0.9) — 2.00. Farqlar shovqin darajasida, hozirgi sozlama eng yaxshilar qatorida — shuning uchun hech narsa o'zgartirilmadi. Skriptlar o'chirildi (repoga kirmadi).
**Fayllar:** PROGRESS.md, jurnal/sardor.md
**Boshqalarga ta'siri:** yo'q.
**Keyingi qadam:** PR #70/#71 (strategik qurol, `zalp`) merge bo'lgach — main'ni olish, Rossiya rejasiga texnika markazi va strategik qurol; Issue #65/#69 javobi.
**Davom ettirish uchun:** o'lchov g'oyasi: `new AIController('russia', personality, 'normal', base)` + qolganlari `createAI`, `new Simulation({ seed, controllers })`, 15 daqiqa `sim.step()`, `world.countries[id].score` bo'yicha o'rin.
**To'siq / savol:** —
**O'rgandim:** (Claude yozdi) "Kuchaytirish" dan oldin o'lchash kerak: chiroyli ko'ringan o'zgarish (tez zavod) amalda hech narsa bermasligi mumkin.

## 2026-12-17 (5) · sardor/rossiya · Issue #69
**Holat:** kutyapti (o'qituvchi javobi)
**Qildim:** Sardor: "zamonaviyroq tank va uzoqdan otadigan raketa tankini ustozdan so'ra". Rasm va 3D model faqat o'qituvchi kutubxonasida (skill oyin-dizayni, 8/11-bo'lim), shuning uchun SO'ROV Issue #69: `zamonaviy` (tank) va `raketa-tank` (gusenitsali ko'p naychali raketa qurilmasi) ko'rinishlari. Haqiqiy texnika nomi yozilmadi.
**Fayllar:** (kod yo'q)
**Boshqalarga ta'siri:** o'qituvchi - Issue #69.
**Keyingi qadam:** ko'rinishlar qo'shilsa — `zona.skin`: `tank: 'zamonaviy'`, `special: 'raketa-tank'`, `npx vitest run tests/view`.
**Davom ettirish uchun:** https://github.com/tort-davlat-2026/my_team_game/issues/69
**To'siq / savol:** o'qituvchi qarori.
**O'rgandim:** (Claude yozdi) So'rovda "nima" va "nega" bilan birga "o'zimiz nima qilamiz"ni ham yozsak, ustoz qaror qilishi osonlashadi.

## 2026-12-17 (4) · sardor/rossiya · Issue #65
**Holat:** kutyapti (o'qituvchi javobi)
**Qildim:** Sardor: "Rossiyada boshqalarning bazasini ko'rsatadigan bino bo'lsin, faqat Rossiyada". Bino turlari va tuman yadroda (o'qituvchi), shuning uchun o'zimiz yozmadik — Sardor roziligi bilan SO'ROV Issue #65: `intelCenter` ("Razvedka markazi"), davlat `config.js` da tanlaydi, qimmat, kech ochiladi, 1 ta limit; dushman bazasini vaqti-vaqti bilan ochadi.
**Fayllar:** (kod yo'q)
**Boshqalarga ta'siri:** o'qituvchi - Issue #65.
**Keyingi qadam:** javob kelsa — `config.js` da tanlash, AI'da qurish, `zona.skin`.
**Davom ettirish uchun:** https://github.com/tort-davlat-2026/my_team_game/issues/65
**To'siq / savol:** o'qituvchi qarori.
**O'rgandim:** (Claude yozdi) Yangi qoida kerak bo'lsa, uni hamma uchun adolatli qilib taklif qilish kerak: shunda qabul qilish osonroq.

## 2026-12-17 (3) · sardor/rossiya · PR (hali ochilmagan)
**Holat:** tayyor (ko'rinish)
**Qildim:** Sardor: "Rossiya texnikasi boshqalardan farqli bo'lsin". Skill `oyin-dizayni` (8-bo'lim) bo'yicha o'zimiz rasm chizmadik — `zona.js` ga `skin` yozdik, kutubxonadan tanladik. Boshqa davlatlarning hech biri `skin` yozmagan (standart: AQSh zaytun, Britaniya/O'zbekiston qum). Rossiyaga hech kim ishlatmagan variantlar: kamuflyaj `c` (kulrang-ko'k, qishki) + tint 0xdce3ea, tank `orta-qosh`, maxsus `ogir-raketa` (Raketa qurilmasiga mos), quruvchi `kuzov` va yig'uvchi `sisterna` (boshqalarda aksincha), minora `platforma`. 3D da ham ishlaydi (`zona.skin`).
**Fayllar:** src/countries/russia/zona.js, PROGRESS.md
**Boshqalarga ta'siri:** yo'q (faqat ko'rinish, kuch config.js dan).
**Keyingi qadam:** Rossiya AI'sini yangi iqtisodga qayta yozish.
**Davom ettirish uchun:** variantlar ro'yxati — `src/view/media/library.js` (`UNIT_LOOKS`, `BUILDING_LOOKS`, `CAMO_VARIANTS`), tekshiruv `npx vitest run tests/view`.
**To'siq / savol:** yo'q.
**O'rgandim:** (Claude yozdi) Ajralib turish uchun yangi rasm shart emas: boshqalar tanlamagan variantni olish yetarli.

## 2026-12-17 (2) · sardor/rossiya · PR (hali ochilmagan)
**Holat:** davom etyapti
**Qildim:** `origin/main` (45 commit: 3D ko'rinish, 256 xarita, daryolar va ko'priklar, devorsiz baza, Generals iqtisodi — quruvchi, energiya, zinapoya `requires`) birlashtirildi; konflikt faqat `PROGRESS.md` da (ikkala tomon saqlandi, sana bo'yicha). `npm install` (o'qituvchi qo'shgan `three`). Rossiya AI'si yangi iqtisodda `notUnlocked` bilan rad etilardi (zavodni zinapoyasiz qurmoqchi bo'ladi) — standart AI testlari yiqildi, shuning uchun `zona.createAI = null` (o'qituvchining Q2 AI'si ishlaydi); `ai.js` va uning testlari qoldi. Chiqish testi: kazarma yo'q (faqat shtab) → piyoda shtab yonidan, chiqish vaqti zona eni / tezlik × 1.5, nishon zonadan markaz tomonga 10 plitka (daryolardan oldin).
**Fayllar:** src/countries/russia/zona.js, tests/units/russiaCountry.test.js, tests/units/russiaAI.test.js, PROGRESS.md
**Boshqalarga ta'siri:** @Savron / o'qituvchi - `AIController` "determinizm" va `Simulation` "15000 tik" testlari to'liq to'plamda 5 s dan oshadi (sekin kompyuter), alohida o'tadi.
**Keyingi qadam:** Rossiya AI'sini yangi iqtisodga qayta yozish: quruvchi bilan qurish, stansiya → kazarma → ta'minot → zavod zinapoyasi, energiya.
**Davom ettirish uchun:** branch `sardor/rossiya`; qoidalar — CONTRACTS §6 BUILD, §8.2 `unlockProblem`, `BUILDING_STATS[type].requires`.
**To'siq / savol:** yo'q.
**O'rgandim:** (Claude yozdi) Yangilikni yuklagandan keyin testlar yiqilsa, avval o'z kodingni o'chirib ko'r: shunda aybdor kimligi darhol bilinadi.

## 2026-12-17 · sardor/rossiya · PR (hali ochilmagan)
**Holat:** davom etyapti (Rossiyani kuchaytirish, 2-qism: o'z AI)
**Qildim:** `src/countries/russia/ai.js` — Rossiyaning o'z AI'si, `zona.js` dagi `createAI` ga ulandi. O'qituvchining PR #37 (`startWith: 'shtab'`: o'yin faqat shtab va 1090 pul bilan boshlanadi) uchun tayyor: base.js dagi qal'a rejasini o'zi quradi — kazarma, zavod, minoralar, ikkinchi kazarma, keyin ortiqcha puldan devorlar. Ishlab chiqarish: tarkibga eng ko'p yetishmayotgan birlik (piyoda 0.5, artilleriya 0.25, Raketa qurilmasi 0.15, tank 0.1), har binoda navbatda 2 ta. 4 piyodalik guruhlar eng yaqin begona quduqlarga (expandPriority × 3 guruh). Dushman shtabdan 14 plitkada — hamma bo'sh birlik mudofaaga. `attackWhenArmyValue` (qiyinlikka ko'ra ×1.3/×1/×0.8) — hujum: piyoda/tank nishonga, artilleriya/raketa 5 plitka orqada; qo'shin 35% gacha tushsa — chekinish. Muzlatish: kamida 4 dushman to'dasiga, o'z qo'shinimiz yaqin bo'lsa. Qaror har 10 tikda (normal). Math.random yo'q, faqat constants.js va o'z papkasidan import.
**Fayllar:** src/countries/russia/ai.js, src/countries/russia/zona.js, tests/units/russiaAI.test.js
**Boshqalarga ta'siri:** @Salohiddin - AI `BUILD`/`PRODUCE` yuboradi; `placeBuilding`/`queueUnit` stub bo'lgani uchun hozircha `notImplemented` bilan rad etiladi (#27). @Fozil - `zona.createAI` endi null emas: Rossiya umumiy AIController o'rniga o'z AI'si bilan o'ynaydi.
**Keyingi qadam:** #27 tayyor bo'lgach turnirda boshqa davlatlarga qarshi sinash va AI raqamlarini (`AI_TUNING`) sozlash; PR #37 merge bo'lgach `homeWell` va kirish yo'llari yoniga minoralar.
**Davom ettirish uchun:** branch `sardor/rossiya`. AI raqamlari: `ai.js` tepasidagi `AI_TUNING`, `ARMY_MIX`, `DIFFICULTY`.
**To'siq / savol:** ishlab chiqarish va qurilish (Salohiddin, #27).
**O'rgandim:** (Claude yozdi) AI'ni o'yinsiz ham tekshirsa bo'ladi: soxta "view" berib, qaytgan buyruqlarga qaraladi.

## 2026-12-15 (kech, 3) · sardor/rossiya · PR (hali ochilmagan)
**Holat:** davom etyapti (Rossiyani qoidalar ichida kuchaytirish, 1-qism)
**Qildim:** Sardorning so'rovi: "Rossiya eng kuchli bo'lsin". Ishlatilmagan imkoniyatlar topildi: maxsus birlik kuchi 1.02 (chegara 1.6, AQSh 1.57), boshlang'ich binolar narxi 700 (chegara 790). (1) Raketa qurilmasi: zarar 50 → 95 (3 raketaga bo'linadi), vsInfantry 1.2 → 1.3, vsBuilding 1 → 1.1; hp 220, tezlik 0.8, masofa 11 o'zgarmadi (TZ: "jon kam, sekin, juda uzoq") — tavsiya formulasi bo'yicha 1.495. (2) Qal'a: ikkinchi qator — har darvoza oldida x=20 / y=20 chizig'ida 4 devorli voronka (6..7, 11..12), darvoza qarshisi ochiq; hujumchi 3 plitkali yo'lakka, minora o'qi ostiga majbur bo'ladi. 39 devor, narx 780. (3) Chiqish testi 128 xaritada yiqildi (markaz 66 plitka uzoqda, 40 s yetmadi — voronka emas, piyoda 10 s ichida chiqadi): endi "15 s da qal'adan chiqadi" + markazga yetish vaqti masofa/tezlikdan, qirg'oq `MAPGEN.LAKE_RADIUS` dan.
**Fayllar:** src/countries/russia/config.js, src/countries/russia/base.js, tests/units/russiaCountry.test.js
**Boshqalarga ta'siri:** @Salohiddin - `specialUnitCost`/`powerRatio` yozilganda Raketa qurilmasi kuchi 1.495 (tavsiya formulasi) — splash va 3 raketa hisobga olinmagan (Issue #15), narxi shunga qarab chiqsin.
**Keyingi qadam:** 2-qism — Rossiyaning o'z AI'si (`zona.js` → `createAI`): ishlab chiqarish, quduq egallash, artilleriya orqada, armiya qiymati yetganda hujum. Ishlab chiqarish (Salohiddin, Issue #27) tayyor bo'lgach turnirda sinash.
**Davom ettirish uchun:** branch `sardor/rossiya`. Kuch hisoblash: `tests/units/russiaCountry.test.js` dagi `powerRatio`.
**To'siq / savol:** turnir uchun ishlab chiqarish (#27) va AI kerak.
**O'rgandim:** (Claude yozdi) Test yiqilsa, avval sababini o'lchash kerak: bu safar aybdor yangi devor emas, kattalashgan xarita edi.

## 2026-12-15 (kech, 2) · sardor/rossiya · PR (hali ochilmagan)
**Holat:** davom etyapti (Issue #31 va #32 bajarildi, javob yozish kerak)
**Qildim:** `sardor/unit-types` birlashtirildi (tuman, `drawWithZona`, binolar xeshi). Issue #31, 2-band: Rossiya testida `24` o'rniga `BASE_SIZE`; "devor ≤ 40" o'rniga yangi adolat qoidasi — shtab `BASE_RULES.HQ_COUNT`, shtabdan tashqari binolar + devorlar narxi 700 ≤ `START_BUILDINGS_BUDGET` (790), darvozalar soni ≥ `MIN_GATES`, eni ≥ `GATE_WIDTH`. unit-types'da: binolar xeshi har tik emas, faqat binolar ro'yxati o'zgarganda (soni + id yig'indisi) qayta quriladi; test: bino qo'shilsa/yo'qolsa (soni bir xil bo'lsa ham) yangilanadi — faqat sonni tekshiradigan versiyada yiqilishi tekshirildi. `validate`, `xarita`, lint o'tadi; 208 test.
**Fayllar:** tests/units/russiaCountry.test.js (unit-types'da: src/sim/units/Combat.js, tests/units/Combat.test.js)
**Boshqalarga ta'siri:** @Savron - `tests/core/Simulation.test.js` dagi "determinizm" (1000 tik × 2) va "25 daqiqa" (15000 tik) testlari 128 xarita + tuman bilan `main`da ham ~4.7 s; xotirasi kam kompyuterda 5 s chegaradan oshib yiqiladi (bizning qismimiz 15000 tikda ~0.3 s, tuman ~1.7 s). Bu testlarga alohida timeout kerak bo'lishi mumkin.
**Keyingi qadam:** Issue #31/#32 ga javob (Sardor roziligi bilan); PR #18 merge → `tuning.js` → PR'lar; `russia/zona.js` (o'z rasmlari, qorli archalar).
**Davom ettirish uchun:** branch `sardor/rossiya` (unit-types ustida, `main` bilan bir xil holatda).
**To'siq / savol:** PR #18 (Savron).
**O'rgandim:** (Claude yozdi) Tezlikni o'lchashda kompyuter holatiga qarash kerak: xotira kam bo'lsa, o'zgarmagan kod ham 2 barobar sekin ko'rinadi.

## 2026-12-15 (kech) · sardor/unit-types · PR (hali ochilmagan, #18 ni kutyapti)
**Holat:** davom etyapti (o'qituvchining PR #29 zonalar va PR #35 xarita 128 + tuman ostiga moslash)
**Qildim:** `main` birlashtirildi (PR #29, #35). Issue #32 (tuman): `UnitRenderer` o'yinchi rejimida dushman birligini faqat `isVisibleTo(world, ctx.countryId, e)` bo'lsa chizadi; dushman o'qi va o'lim tutuni ham faqat ko'rinadigan plitkada (`tileVisibleTo`); kuzatuvchida hammasi. `Selection.isEnemyTarget` tumandagi dushmanni nishon qilmaydi (o'ng tugma u yerga MOVE beradi). Issue #31 (1-band): infantry/tank/artillery avval `drawWithZona(owner, 'drawUnit', g, type, colors)` (tank — korpus yo'nalishida), `true` bo'lmasa standart rasm; maxsus birlik avvalgidek `drawSpecial`. Tezlik: minora va birliklar dushman binosini endi hamma binodan emas, binolar xeshidan qidiradi (radiusga eng katta binoning yarim diagonali qo'shiladi, chunki masofa bino chetigacha). 15000 tik: jang 705 → 219 ms; Vitest'da "25 daqiqa" testi bizda 4.76 s, toza `main`da 4.75 s. 2 yangi test: 200 tasodifiy joylashuvda xesh natijasi = hamma binoni ko'rib chiqish natijasi; katta bino cheti masofada, markazi uzoqda (radiussiz versiyada ikkala test yiqilishi tekshirildi). `Pathfinding.test.js` da xarita markazi va baza burchagi endi `MAP_TILES`/`baseOrigin` dan. Brauzerda (128 xarita, Rossiya o'yinchi): o'z zonasi ochiq, tumandagi AQSh tanki chizilmaydi va nishon bo'lmaydi; sinov `drawUnit` (sariq tank) chizildi.
**Fayllar:** src/sim/units/Combat.js, src/sim/units/SpatialHash.js, src/view/UnitRenderer.js, src/view/Selection.js, tests/units/Combat.test.js, tests/units/Pathfinding.test.js
**Boshqalarga ta'siri:** @O'qituvchi - Issue #32, #31 (1-band) bajarildi; 15000 tik testi `main`da ham 5 s chegarasiga yaqin (tuman hisobi ~1.5 s / 15000 tik) — yuklangan kompyuterda vaqtga sig'may qolishi mumkin. 'attack' buyrug'idagi birlik nishon tumanga kirsa ham uni quvishda davom etadi (otish faqat ko'rish radiusi ichida) — kontrakt §5.3 da bu haqida qoida yo'q. @Savron - `BuildingRenderer` uchun ham shu tuman qoidasi (§5.3).
**Keyingi qadam:** `sardor/rossiya`: shu branch'ni birlashtirish, Rossiya testlarida `BASE_SIZE` va `START_BUILDINGS_BUDGET` (#31, 2-band).
**Davom ettirish uchun:** branch `sardor/unit-types`. Tuman tekshiruvi faqat view'da (sim'da Yadro `badTarget` qiladi). PR: #18 merge → `tuning.js` → `UNIT_TUNING` → PR.
**To'siq / savol:** PR #18 (Savron).
**O'rgandim:** (Claude yozdi) Brauzerda ekran qora bo'lsa, avval kamera qayerga qarayotganini tekshirish kerak: sichqoncha ekran chetida tursa, kamera o'sha tomonga surilib ketadi.

## 2026-12-15 · sardor/rossiya · PR (hali ochilmagan; sardor/unit-types ustiga qurilgan)
**Holat:** davom etyapti (2-vazifa: 3 fayl tayyor, turnir Salohiddin va Fozil qismlarini kutadi)
**Qildim:** Telegram botining 4 ishi: PR #11 izohlariga javob, PR #11 merge, PR #18 tasdiqlandi (o'z branch'im bilan birlashtirib 166/166 test), Issue #22 ga javob. Rossiya (o'qituvchi tasdiqlagan reja, Issue #16): `config.js` — 8 ball (piyoda cost −20, hp +10, speed +5; artilleriya range +15; tank hp −10), "Raketa qurilmasi" (vehicle, zavod, hp 220, damage 50, range 11, minRange 3, speed 0.8, 3 raketa, splash 1; tavsiya formulasi bo'yicha kuch ≈ 1.02), `freeze` radius 4 / 50% / 8 s, AI xarakteri. `base.js` "Qal'a": shtab orqa burchakda (3,3), kazarma (10,10) ikkala darvozaga yaqin, 31 devor (x=18 va y=18 chiziqlari), 2 darvoza 3 plitkadan, har darvozani bitta minora qoplaydi, archalar va qalqonli ustun. `special.js`: yuk mashinasi, kabina, 3 raketa trubasi. 12 test: ballar/chegaralar, kuch ≤ 1.6, qobiliyat oralig'i, baza ichida va ustma-ust yo'q, 2 darvoza (bittasi yopilsa ham chiqiladi), rasm 32×32 ichida, 20 piyoda 40 s ichida qal'adan chiqadi, maxsus birlik 3 raketa otadi. Brauzerda qal'a va rasm tekshirildi.
**Fayllar:** src/countries/russia/config.js, src/countries/russia/base.js, src/countries/russia/special.js, tests/units/russiaCountry.test.js
**Boshqalarga ta'siri:** @Salohiddin - `validateCountry` hali stub; yozganingizda Rossiya ham o'tishi kerak (testlarim §9 qoidalarini tekshiradi). Kuch formulasi `projectiles`/`splash` ni hisobga olsa, raketa kuchi 1.6 dan oshmasligini tekshiring (Issue #15). @Savron - TZ "qor bosgan archalar" deydi: `MapRenderer` dagi `tree` bezagiga davlatga qarab qor (oq) qo'shish mumkinmi? (shart emas)
**Keyingi qadam:** PR #18 merge → unit-types: `UNIT_TUNING` ga o'tish va PR; keyin shu branch'dan Rossiya PR'i. Turnir (15–35%) Salohiddinning iqtisodi va Fozilning AI'si tayyor bo'lgach.
**Davom ettirish uchun:** branch `sardor/rossiya` (`sardor/unit-types` ustida). Base rejasi `base.js` boshidagi izohda.
**To'siq / savol:** PR #18; turnir uchun iqtisod va AI.
**O'rgandim:** (Claude yozdi) JavaScript'da `-20 % 5` natijasi `-0`; Vitest `toBe(0)` uni `0` bilan teng deb hisoblamaydi.

## 2026-12-15 · sardor/unit-types · PR (hali ochilmagan, #18 ni kutyapti)
**Holat:** 1-vazifa tugadi (1-6-qadam), PR ochish kutilmoqda
**Qildim:** 6-qadam `Selection` (HumanController), tugmalar kontrakt §10 bo'yicha: chap tugma — tanlash; sudrab — ramka; Shift — qo'shish/olib tashlash; ikki marta bosish — ekrandagi shu turdagi hamma o'z birliklari; o'ng tugma — yerga MOVE, ko'rinadigan dushmanga (birlik yoki bino) ATTACK; F+chap — ATTACK_MOVE; X — STOP; Shift+1..9 saqlash, 1..9 tanlash (tez ikki marta — kamera guruhga); Q — ABILITY sichqoncha joyiga. Buyruqlar faqat `ctx.sim.issueCommand`. O'lganlar tanlovdan chiqadi; buyruq joyida yo'qoladigan rangli halqa. Brauzerda (Playwright, haqiqiy sichqoncha/klaviatura) tekshirildi: ramka 6/6, bosish, ikki marta bosish (3 tank), Shift, guruh 2, move/stop/attackMove/attack buyruqlari, dushman o'ldirildi, `commandRejected` yo'q. Issue #24 (Savron) va #25 (Fozil): davlat nomi va emblemini ko'rsatish.
**Fayllar:** src/view/Selection.js
**Boshqalarga ta'siri:** @Salohiddin - `BuildMenu` bino joylashtirayotganda chap tugmani o'zi ishlatsa, `scene.buildMenu.placing` kabi maydon bersangiz, Selection o'sha paytda tanlamaydi (hozir BuildMenu stub). @Fozil - HUD `scene.selection.selectedIds` ni o'qishi mumkin.
**Keyingi qadam:** PR #18 merge → `tuning.js` ni `UNIT_TUNING` ga almashtirish → PR'lar. Keyin 2-vazifa: Rossiya (config, base, special).
**Davom ettirish uchun:** branch `sardor/unit-types`; Q qobiliyati Salohiddinning `useAbility` stubi almashtirilgach ishlaydi.
**To'siq / savol:** PR #18 (Savron) merge bo'lishi kerak.
**O'rgandim:** (Claude yozdi) Simulyatsiya buyruqni darhol emas, keyingi tikda bajaradi: pauzada buyruq "ishlamayotgandek" ko'rinadi.

## 2026-12-15 · sardor/unit-types · PR (hali ochilmagan, #18 ni kutyapti)
**Holat:** davom etyapti (1-5-qadam tayyor, branch push qilingan)
**Qildim:** 5-qadam `UnitRenderer`: piyoda (doira, dubulg'a, miltiq), tank (korpus harakat yo'nalishiga, minora va stvol nishonga — `unit.angle`), artilleriya (g'ildiraklar, uzun stvol), maxsus — `COUNTRIES[owner].drawSpecial` (`translateCanvas`/`rotateCanvas` bilan), davlat ranglari, jon chizig'i (faqat zarar olganda; yashil/sariq/qizil), tanlov halqasi (`scene.selection.selectedIds`), otishda chaqnash (`lastShotTick`), o'qlar `sourceType` bo'yicha (o'q / snaryad / raketa), o'limda kulrang tutun (`unitKilled` hodisasi, qon yo'q), kamera tashqarisidagilar chizilmaydi. Brauzerda `?test=stress` bilan tekshirildi: 240 birlik, zoom 0.5/1/2 da 55/57/59 FPS, konsolda faqat favicon 404.
**Fayllar:** src/view/UnitRenderer.js
**Boshqalarga ta'siri:** @Savron - `UnitRenderer` ichida `STYLE`/`PALETTE` (faqat chizish o'lchamlari va ranglari) — `MAP_STYLE` kabi `constants.js` ga ko'chirish kerak bo'lsa ayting. @Fozil - minimap'da birlik rangi uchun `colorToNumber(config.colors.primary)`; `world.projectiles` ni chizish shart emas.
**Keyingi qadam:** TZ 1-vazifa, 6-qadam: `Selection.js` (tanlash, ramka, MOVE/ATTACK, F+chap, X, 1..9 / Shift+1..9, Q).
**Davom ettirish uchun:** branch `sardor/unit-types`. Tugmalar kontrakt §10 jadvalidan (TZ'dagi A/S/Ctrl eskirgan). PR: #18 merge → `git merge origin/main` → `tuning.js` ni o'chirib `UNIT_TUNING` dan import → test → PR'larni bo'lish (1-2 qadam, 3-4 qadam, 5-6 qadam), reviewer Salohiddin.
**To'siq / savol:** PR #18 (Savron) merge bo'lishi kerak.
**O'rgandim:** (Claude yozdi) Bitta o'lchovga ishonmaslik kerak: skrinshot paytida FPS 9 ko'rindi, qayta o'lchaganda 55-59 chiqdi.

## 2026-12-14 (kech, 2) · sardor/unit-types · PR (hali ochilmagan, #18 va #21 ni kutyapti)
**Holat:** davom etyapti (1-4-qadam tayyor, branch push qilingan)
**Qildim:** 4-qadam. `updateCombat`: nishon — eng yaqin dushman (birliklar binolardan oldin, ko'rinmas tanlanmaydi, teng masofada id kichigi), turgan va `attackMove` birlik `range + AUTO_ACQUIRE_BONUS` da sezadi va quvadi (uzoqlashsa tashlaydi, attackMove nuqtasiga qaytadi), `attack` — cheklovsiz quvadi, nishon o'lsa/ko'rinmas bo'lsa buyruq tugaydi, `move` — otmaydi. Zarba har `ATTACK_INTERVAL_SECONDS` (zarar = damage × interval). Ko'paytuvchilar `DAMAGE_MULTIPLIERS` va maxsusda `vs*`; zirh (faqat bino, `ARMOR_MAX`). Minora (qurilgan) markazidan `distanceTo` bilan. Piyoda — darhol tegadi; tank/minora — kuzatuvchi o'q; splash'li (artilleriya, raketa) — yerga, nishon nuqtasiga; `projectiles` > 1 bo'lsa zarar bo'linadi, snaryadlar splash aylanasiga tarqaladi. `updateProjectiles`: siljitish, prevX/prevY, splash radiusidagi dushmanlarga (ko'rinmasga ham), o'zlariga zarar yo'q. Harakatga quvish qo'shildi (`isEngaged`, `chase`). 19 test (jami 65). Stress: 240 birlik jangi, 150 s da 234 halok, qizg'in paytda 2.4 ms/tik.
**Fayllar:** src/sim/units/Combat.js, src/sim/units/Projectile.js, src/sim/units/Unit.js, tests/units/Combat.test.js
**Boshqalarga ta'siri:** @Salohiddin - kuch formulasi uchun: `projectiles` zararni KO'PAYTIRMAYDI, bo'ladi (damage — jami); `splash` radiusidagi har bir dushmanga to'liq zarar tegadi (Issue #15 da hisobga oling). `applyDamage` zirhni o'zi hisoblaydi — `effects.armor.bonus` ni yozish yetarli. @Fozil - AI uchun: `unit.targetId`, `unit.inRange` (ichki), `unit.lastShotTick` (renderer uchun). Turgan birlik dushmanni 5-10 plitkada o'zi sezadi. @Savron - o'q `id` uchun `world.nextId++` ishlatildi (kontrakt §4.4; `nextId` §3 jadvalida yo'q).
**Keyingi qadam:** TZ 1-vazifa, 5-qadam: `UnitRenderer.js` (chizish).
**Davom ettirish uchun:** branch `sardor/unit-types`. Renderer uchun: `world.projectiles` (`sourceType` bo'yicha o'q/snaryad/raketa), `unit.lastShotTick` (chaqnash), `unit.angle`. PR: #18 merge + #21 javobi → `git merge origin/main` → test → PR (reviewer Salohiddin).
**To'siq / savol:** PR #18 (Savron), Issue #21 (Savron), Issue #15 (Salohiddin).
**O'rgandim:** (Claude yozdi) Testda "faqat bitta narsani" tekshirish uchun qolganlarini o'chirib qo'yish kerak: jang to'g'ri ishlagani uchun "do'st" birlik ham otib, testni buzgan edi.

## 2026-12-14 (kech) · sardor/unit-types · PR (hali ochilmagan, #18 ni kutyapti)
**Holat:** davom etyapti (1-3-qadam tayyor, branch push qilingan)
**Qildim:** 3-qadam `updateMovement`: bino ostidan chiqarish (`nearestPassable`) → yangi buyruqlarni rejalash (bir nuqtaga yuborilgan guruh `formationSlots` bilan, uzoq joylar birinchi) → yo'l navbati (20/tik) → yurish (tezlik × `effects.slow`, devor bo'ylab sirpanish, oraliq plitkaga kirsa o'tildi — tor joydan bir necha qator o'tadi) → itarilish (`SpatialHash`, 4×4 katak; yurayotgan turganni surmaydi) → tiqilish (3 s da < 0.3 plitka → qayta hisoblash, ketma-ket 2 marta bo'lsa idle; yursa hisob 0). Guruh joylashuvi: yetib kelgan a'zoga joylashuv doirasida tekkan birlik ham to'xtaydi. TZ testi: 60 birlik 3 plitkali darvozadan 25.5 s da o'tadi (eng og'ir joylashuv), hech biri boshqasining ustida emas. 14 test (jami 46). Stress: 240 birlik, tik o'rtacha 1 ms, 1-tik 60 ms.
**Fayllar:** src/sim/units/Unit.js, src/sim/units/SpatialHash.js (yangi), src/sim/units/tuning.js (yangi, VAQTINCHA raqamlar), tests/units/Movement.test.js
**Boshqalarga ta'siri:** @Savron - (1) `tests/core/Contract11.test.js:20` `sim.step()` dan keyin `path === null` kutadi, endi harakat tizimi yo'lni shu tikda hisoblaydi (kontrakt §4.2 bo'yicha to'g'ri) — test stub'ga tayangan, #19 bilan bir xil holat. (2) `tuning.js` dagi 3 raqam (`STUCK_MIN_MOVE_TILES` 0.3, `STUCK_MAX_REPATHS` 2, `SPATIAL_CELL_TILES` 4) TZ'dan — `UNIT_TUNING` ga ko'chirish so'raladi. @Salohiddin - `effects.slow.factor` 0 bo'lsa birlik umuman yurmaydi va 9 s dan keyin buyrug'ini tashlaydi (freeze 30-60% bo'lgani uchun muammo emas). @Fozil - birlik nishonga aniq emas, guruh bo'lib "to'da" ko'rinishida to'xtaydi.
**Keyingi qadam:** TZ 1-vazifa, 4-qadam: `updateCombat` va `Projectile.js` (+ `?test=stress` FPS).
**Davom ettirish uchun:** branch `sardor/unit-types`. Ichki maydonlar: `plannedOrder` (qaysi buyruq rejalangan), `moveGoal` (slot), `formationRadius`, `arrivedKey`, `repaths`, `stuckX/Y`, `pathPending`, `noPath`. 'attack' buyrug'ida quvish hali yo'q — 4-qadamda `updateCombat` nishonga yo'l so'raydi (`requestPath`). PR: #18 merge bo'lgach `git merge origin/main` → test → PR ("Depends on #18"), reviewer Salohiddin.
**To'siq / savol:** PR #18 (Savron, #19 tuzatilgan) merge bo'lishi kerak; Contract11 testi va tuning raqamlari uchun SO'ROV.
**O'rgandim:** (Claude yozdi) Taxmin qilmasdan o'lchash kerak: tirbandlik darvozada emas, birliklar plitka markaziga intilib bir qatorga tizilganidan edi (42 s → 18 s).

## 2026-12-14 · sardor/unit-types · PR (hali ochilmagan, #19 ni kutyapti)
**Holat:** davom etyapti (1- va 2-qadam tayyor, push qilinmagan)
**Qildim:** 1-qadam: `getUnitStats` (asosiy × (100 + %) / 100, faqat `MODIFIABLE_STATS`; maxsus birlik `config.special` + standartlar `vs*`=1, `minRange`/`splash`=0, `projectiles`=1, narx `specialUnitCost`; WeakMap kesh, natija muzlatilgan), `createUnit` (+ ichki `pathIndex`, `stuckTicks`; 60 chegarasini tekshirmaydi — kontrakt §8.1). 2-qadam: `findPath` (8 yo'nalishli A*, burchak kesilmaydi, yopiq nishon → `nearestPassable`, bino ostidagi start → avval chiqish plitkasi, deterministik), `requestPath`/`processPathQueue` (`world.units.pathQueue`, 20 yo'l/tik), `formationSlots` (guruh nishon atrofida). 32 test; 20 ta eng uzun yo'l ≈ 36 ms.
**Fayllar:** src/sim/units/unitTypes.js, src/sim/units/Unit.js, src/sim/units/Pathfinding.js, tests/units/unitTypes.test.js, tests/units/Pathfinding.test.js
**Boshqalarga ta'siri:** @Savron - Issue #19: `tests/core/Simulation.test.js:197` AQSh tank narxini 200 deb qotirgan, modifier bilan 230 (ochko 430). @Salohiddin - `getUnitStats` natijasi muzlatilgan: o'zgartirish kerak bo'lsa `{ ...getUnitStats() }`; `queueUnit` narxni shundan olsin (modifierli). `getUnitStats(..., 'special').cost` sizning `specialUnitCost` dan keladi. @Fozil - AI birlik narxini `getUnitStats` dan olsin, `UNIT_STATS` dan emas.
**Keyingi qadam:** TZ 1-vazifa, 3-qadam: `updateMovement` (yo'l bo'ylab yurish, `effects.slow`, itarilish, tiqilish, bino ostidan chiqish, `formationSlots` bilan guruh).
**Davom ettirish uchun:** branch `sardor/unit-types` (lokal commit'lar d2e8f6e, 25642c9). #19 tuzatilgach: `git merge origin/main`, `npm test` → push → PR ("Depends on #19", reviewer Salohiddin). `updateMovement` da: `order` bor, `path === null` → `requestPath(world, unit, formationSlot)`, har tik boshida `processPathQueue(world)`; `unit.noPath` → idle.
**To'siq / savol:** Issue #19 (Savron). Issue #15 (Salohiddin, kuch formulasi) javobsiz.
**O'rgandim:** (Claude yozdi, Sardor tasdiqladi) TZ va kontrakt zid bo'lsa kontrakt ustun; begona fayldagi xatoni o'zim tuzatmay, SO'ROV Issue ochaman (#19); merge'dagi PROGRESS.md conflict'ida ikkala qator qoladi.

## 2026-12-13 · sardor/progress-jurnal · PR #11
**Holat:** tugadi (0-bosqich: Rossiya qog'ozdagi rejasi; kod yo'q)
**Qildim:** main birlashtirildi (5.6). PR #6 kontrakti (v1.1) qayta o'qildi: Issue #2 dagi 13 savolga javob bor, lekin 10-dekabrdagi 8 ta review izohim javobsiz - PR #6 ga eslatma yozildi (1-band: A tugmasi kamera bilan to'qnashadi, 4-band: `findPath` qiymati). Rossiya (3-hafta) rejasi tuzildi, quyida.
**Rossiya rejasi (3-hafta uchun, `src/countries/russia/`):**
- *Modifierlar (8 ball):* piyoda `cost` −20 (+4), `hp` +10 (+2), `speed` +5 (+1); artilleriya `range` +15 (+3); tank `hp` −10 (−2). Jami 8.
- *Maxsus birlik "Raketa qurilmasi":* `vehicle`, `factory`; hp 220, damage 50, range 11, minRange 3, speed 0.8, buildTime 18, projectiles 3, splash 1, vsInfantry 1.2, vsVehicle 0.8, vsBuilding 1. CONTRACTS §8.3 dagi tavsiya formulasi bo'yicha kuch = 1.02 (tank 1.00, chegara 1.6).
- *Qobiliyat:* `{ type: 'freeze', radius: 4, slow: 50, duration: 8 }` (TZ bo'yicha).
- *AI:* aggression 0.7, expandPriority 0.6, preferredUnits `['infantry','artillery','special']`, attackWhenArmyValue 1000.
- *base.js:* hq (3,3), barracks (10,10), tower (16,11), tower (11,16). Devor 31 ta: x=18 da y 0..7 va 11..18; y=18 da x 0..7 va 11..17. Darvozalar: sharq x=18, y 8..10; janub y=18, x 8..10 (3 plitka keng). Zavod uchun bo'sh joy (10,3) 4×3. Bezak: emblemPole (1,1), sandbags (15,8), crates (7,8). Kod bilan tekshirildi: 0..23 ichida, ustma-ust yo'q.
**Fayllar:** jurnal/sardor.md, PROGRESS.md
**Boshqalarga ta'siri:** @Salohiddin - §8.3 kuch formulasi `splash` va `projectiles` ni hisobga olmaydi: 3 snaryadli, splash'li birlik qog'ozda tankdek ko'rinadi, aslida kuchliroq (balans teshigi). @O'qituvchi - TZ "piyoda tezroq tayyorlanadi" deydi, lekin `buildTime` modifier ro'yxatida (`BALANCE.MODIFIABLE_STATS`) yo'q; hozircha arzonlik bilan almashtirildi.
**Keyingi qadam:** PR #6 merge bo'lgach - TZ 1-qadam: `getUnitStats` va `createUnit` (`sardor/unit-types`).
**Davom ettirish uchun:** `git pull origin main`, CONTRACTS.md ni qayta o'qish (8 izohga javob bo'yicha o'zgargan bo'lishi mumkin), `src/sim/units/unitTypes.js` dan boshlash. Rossiya rejasi shu yozuvda - 3-haftada `_template` dan nusxa olib shu qiymatlarni yozish.
- *TZ bilan farqlar (3-haftada tuzatish):* (1) TZ "ikki qator devor (qal'a)" talab qiladi - chizmada bitta qator (31 ta); devor ≤ 40 bo'lgani uchun ikkinchi qatorni faqat darvozalar atrofiga qo'yish yoki bazani kichraytirish kerak. (2) TZ bezagi "qor bosgan archalar va qalqon belgili ustun" - chizmada sandbags/crates; `tree` bilan almashtirish (emblemPole qoladi).
**To'siq / savol:** PR #6 dagi 8 izoh javobsiz (eslatma 2026-12-13). Ikki topilma Issue qilindi: #15 (Salohiddin - kuch formulasi splash/projectiles), #16 (o'qituvchi - buildTime modifier emas).
**O'rgandim:** Kontraktni o'zimiz tuzatmay, egasiga eslatma yozish kerak.

## 2026-12-10 · sardor/progress-jurnal · PR (yangi)
**Holat:** tugadi
**Qildim:** 0-bosqich tayyorgarligi. `docs/tz/sardor.md` va `docs/TZ.md` o'qildi; Savronga 13 ta savol (Issue #2) - javoblar CONTRACTS.md v1.1 ga kirdi. PR #6 kontraktini (4.2, 4.4, 8.1, 10) stub'lar bilan solishtirib, review izohi yozildi: 8 ta band. Claude skill 2-bo'lim bo'yicha sozlandi (noreply email, `jamoa.ism`), Node 20 (fnm). Kod yozilmadi - kontrakt hali merge bo'lmagan.
**Fayllar:** PROGRESS.md, jurnal/sardor.md
**Boshqalarga ta'siri:** @Savron - PR #6 dagi izohim: `CameraControl` A/S tugmalari Selection bilan to'qnashadi (taklif: F = attack-move, X = stop, Shift+1..9 = guruh); `findPath` yo'l yo'q bo'lsa `null`; o'qqa `sourceType`. @Salohiddin - bino birlik ustiga qurilsa uni `updateMovement` chiqarishini taklif qildim; spawn joyi va rally kim yozishi PR #6 da so'raldi; `mobilize` ham 60 chegarasini tekshirishi kerak. @Fozil - binogacha masofa va ko'rinmas birliklar `getView` da qoidasi so'raldi.
**Keyingi qadam:** PR #6 merge bo'lgach - TZ 1-qadam: `getUnitStats` va `createUnit` (`sardor/unit-types`).
**Davom ettirish uchun:** `git pull origin main`, CONTRACTS.md ni qayta o'qish (izohlarga javob bo'yicha o'zgargan bo'lishi mumkin), keyin `src/sim/units/unitTypes.js` dan boshlash.
**To'siq / savol:** PR #6 review izohi (8 band) javobsiz.
**O'rgandim:** main'ga to'g'ridan-to'g'ri yozilmaydi: branch -> commit -> push -> PR.

