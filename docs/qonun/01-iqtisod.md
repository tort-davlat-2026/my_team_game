# 01 — Iqtisod: quruvchi, qurilish, ta'minot, quduqlar, energiya, ishlab chiqarish

Yadroda: Claude (o'qituvchi sessiyasi). Zonada (har kim o'zi): `base.js` qurish tartibi, AI iqtisodi. Band shakli va
belgilar — [README](README.md), 3-bo'lim. Bosqichlar (Q1–Q5) — [07-bosqichlar.md](07-bosqichlar.md).

**Bobning g'oyasi (Generals'da):** pul xaritada yotadi va tugaydi; uni yig'ish uchun mashina va bino kerak; bino
quruvchi bilan quriladi; har bino energiya yeydi. Shuning uchun iqtisod — doimiy qaror: yana yig'uvchimi, yana
zavodmi, yangi ombormi, energiyami. Pul to'plab o'tirish xato (06-ai-taktika, 3-band).

---

### 1-band. O'yin boshlanishi
- **Generals'da:** har o'yinchi faqat **bitta shtab** va **bitta quruvchi** bilan boshlaydi, boshqa bino yo'q.
  Boshlang'ich pul standart 10 000 (Zero Hour lobbida 5 000 / 10 000 / 20 000 / 50 000 tanlanadi). [T]
- **Bizda:** shtab + 1 quruvchi; pul `START_MONEY`. Shtab joyi `base.js` dan, qolganini o'yinchi (yoki AI) quradi.
- **Boshlang'ich qiymat:** pul 1090 (300 + 790). Quruvchi Q2 da qo'shiladi; unga qadar BUILD quruvchisiz ishlaydi.
- **Holat:** ✅ shtab + 1 quruvchi (CONTRACTS §5.4, `loadBase`).

### 2-band. Quruvchi birlik
- **Generals'da:** binoni **quruvchi birlik** quradi (navbatli "qurilish menyusi" emas). Quruvchi shtabda
  chiqariladi, qurol yo'q, tajriba olmaydi. Narxi asosiy tankdan biroz qimmat (≈1,25 tank). Bitta fraksiyada
  quruvchi ishchi piyoda bo'lib, u ta'minot ham yig'adi (arzon, 200). [T]
- **Bizda:** bitta quruvchi turi — `builder`, texnika (`vehicle`), **shtabda** chiqariladi, qurolsiz, tajriba olmaydi
  (02, 5-band), ta'minot yig'maydi. Hamma davlatda bir xil (balans modifierlari unga tegmaydi).
- **Boshlang'ich qiymat:** narx 250, jon 250, tezlik 1.4 plitka/s, tayyorlanish 10 s (Generals ÷ 4; jon va tezlik — bizning tanlov).
- **Holat:** ✅ Q2 (`UNIT_STATS.builder`, `BUILD.builderId`, `Workers.js`).

### 3-band. Bino qayerga qo'yiladi
- **Generals'da:** **qurilish radiusi yo'q.** Quruvchi binoni xaritaning istalgan joyiga qo'yadi, agar: joy
  ochilgan (hech qachon ko'rilmagan joyga — rad, "avval razvedka"), quruvchi yetib bora oladi, yer tekis, joy band
  emas, suv/qoya emas, xarita chetida emas. Yagona masofa qoidasi: ta'minot markazi ta'minot omboriga juda yaqin
  qo'yilmaydi. Joylashda binoni burish mumkin. [T]
- **Bizda:** BUILD sharti — (a) hamma plitkalar `GRASS` va bo'sh (`isAreaFree`); (b) plitkalar shu davlat uchun
  `FOG.HIDDEN` emas (ilgari ko'rilgan yoki ko'rinadi); (c) quruvchi u yerga yo'l topa oladi; (d) ta'minot markazi
  ombor chetidan kamida `SUPPLY_CENTER_GAP` plitka uzoqda. Burish yo'q (2D, binolar to'rtburchak).
- **Farq:** burish yo'q — top-down 2D'da shart emas.
- **Boshlang'ich qiymat:** `SUPPLY_CENTER_GAP` = 3 plitka.
- **Holat:** ✅ Q2: radius yo'q; `notExplored`, `noPath`, `nearSupply` (`placementProblem`). **Eshik** (2026-12-20, manba-kod I-3): birlik chiqaradigan binoning eshigi (xarita markaziga qaragan tomon o'rtasi, `exitTile`) oldiga bino qurilmaydi va eshikli yangi binoning o'z eshigi bo'sh bo'lishi kerak — `blocked` (`doorProblem`, `placementProblem` `exits`). Port eshigi suvda.
  Rad sabablari kontraktga: `notExplored`, `noPath`.

### 4-band. Narx qachon olinadi
- **Generals'da:** **har doim oldindan va to'liq.** Bino — joylanganda; birlik va yaxshilash — navbatga qo'yilganda
  (navbatda oxirgi bo'lsa ham). Puli yetmagan narsani joylab ham, navbatga qo'yib ham bo'lmaydi. [T]
- **Bizda:** xuddi shunday: `placeBuilding` va `queueUnit` narxni darhol oladi; yetmasa `notEnoughMoney`.
- **Holat:** ✅ (kontrakt §8.2).

### 5-band. Qurilish jarayoni
- **Generals'da:** joylangan zahoti maydonda bino "skeleti" paydo bo'ladi: **1 jon, 0%**. Jon va foiz **birga**
  o'sadi va faqat quruvchi yonida ishlayotganda o'sadi. Quruvchi o'lsa yoki boshqa ishga ketsa, yarim bino qoladi;
  **istalgan** quruvchi kelib davom ettiradi. Bir nechta quruvchi tezlatmaydi. Qurilayotgan bino energiya
  bermaydi/olmaydi va faqat o'z maydonini ko'radi. 100% bo'lganda bino ishga tushadi, quruvchi chetga chiqadi. [T]
- **Bizda:** xuddi shunday: `building.completed=false`, `buildProgress` 0→1, `hp = maxHp × buildProgress` (kamida 1),
  o'sish faqat biriktirilgan quruvchi `BUILDER_REACH` ichida turganda. Qurilish vaqti — **narx ÷ 20 soniya**
  (`BUILD_TIME_DIVISOR`), energiya yetmasa sekinlashadi (11-band).
- **Farq:** Generals'da har binoning vaqti alohida yozilgan; bizda formula (davlatlar narxni o'zgartirmaydi, adolatli).
- **Boshlang'ich qiymat:** `BUILDER_REACH` = 2 plitka.
- **Holat:** ✅ Q2: bino faqat quruvchi yonida o'sadi; quruvchi ketsa to'xtaydi, REPAIR bilan istalgan quruvchi davom ettiradi. O'yinchi: quruvchini tanlab chala binoga **o'ng tugma** (yoki "Ta'mir" tugmasi) — 2026-12-17.

### 6-band. Qurilishni bekor qilish
- **Generals'da:** tugallanmagan binoni bekor qilsa pul **100%** qaytadi (ma'lumot faylida 50% yozilgan, lekin kod
  uni o'qimaydi — amalda 100%). [T]
- **Bizda:** qurilayotgan bino uchun SELL/CANCEL → 100% qaytadi, bino o'chadi.
- **Holat:** ✅ Q2 (SELL chala binoda — darhol 100%).

### 7-band. Ta'minot ombori (asosiy pul manbai)
- **Generals'da:** pul xaritadagi omborlarda "quti" ko'rinishida turadi, **1 quti = 75**. Katta ombor 400 quti
  (30 000), o'rtacha uyum 150 quti (11 250), kichik uyum 50 quti (3 750). Zaxira **qayta tiklanmaydi**: uyum
  tugasa yo'qoladi, katta ombor bo'sh bezak bo'lib qoladi. Bir vaqtda **bitta** yig'uvchi yuklaydi. [T]
- **Bizda:** `world.supplies[i] = {id, tx, ty, w, h, boxes, kind}` — xarita obyekti (bino emas, egasi yo'q,
  o'tib bo'lmaydi). Bir vaqtda bitta yig'uvchi yuklaydi, qolganlari navbat kutadi. `boxes = 0` — tugagan (uyum
  yo'qoladi, katta ombor qoladi).
- **Boshlang'ich qiymat:** quti 20; katta ombor 400 quti (8 000), uyum 150 (3 000), kichik uyum 50 (1 000).
- **Holat:** ✅ Q2: `world.supplies`, joyini hozircha `MapGen` beradi (keyin `xarita.js` ga ko'chirish mumkin).

### 8-band. Yig'uvchi
- **Generals'da:** yig'uvchi omborga boradi, qutilarni **bittadan** (har biriga vaqt) yuklaydi, eng yaqin o'z
  ta'minot markaziga olib boradi va **bir harakatda** tushiradi — pul shu zahoti hisobga tushadi. Yuk miqdori
  fraksiyaga qarab 8 / 4 / 1 quti (600 / 300 / 75). Har yangi ta'minot markazi **bitta bepul yig'uvchi** bilan
  keladi. Bitta omborga 2 ta yuk mashinasi yetarli ("to'yinish"), ortig'i navbatda turib qoladi. Yig'uvchi tajriba olmaydi. [T]
- **Bizda:** bitta tur — `collector` (texnika, qurolsiz, ta'minot markazida chiqariladi). Sikl: eng yaqin
  bo'sh bo'lmagan omborga borish → `COLLECTOR_BOXES` quti yuklash (har biri `BOX_LOAD_SECONDS`) → eng yaqin o'z
  ta'minot markaziga borish → `UNLOAD_SECONDS` dan keyin `boxes × BOX_VALUE` pul. Buyruqsiz qolsa sikl o'zi davom etadi.
  Markaz qurilganda 1 ta bepul yig'uvchi. **Ombor tanlash** (2026-12-20, manba-kod I-1): narx — masofa (Generals'da masofa²,
  tartib bir xil); bo'sh ombor darhol tashlanadi; yonida (`SUPPLY.AVOID_ENEMY_TILES` 8) ko'rinib turgan dushman jangchisi
  bo'lgan ombor — faqat xavfsizi qolmaganda. Qidiruv radiusi cheklanmaydi (xarita kichik — qaror).
- **Boshlang'ich qiymat:** narx 150, jon 300, tezlik 1.3; `COLLECTOR_BOXES` 4 (80 pul), `BOX_LOAD_SECONDS` 0.5,
  `UNLOAD_SECONDS` 2 (yuk hajmi Generals'dagi o'rta fraksiyadek; vaqtlar — bizning tanlov, turnirda sozlanadi).
- **Holat:** ✅ Q2 (`UNIT_STATS.collector`, `updateCollectors`; yaratish vaqti 8 s — o'qituvchi tasdiqlagan, 2026-12-16).

### 9-band. Ta'minot markazi
- **Generals'da:** yig'uvchilar pul tushiradigan bino; 1 energiya yeydi; narxi zavodga yaqin (1 500–2 000). [T]
- **Bizda:** `supplyCenter` binosi, yig'uvchi chiqaradi, 1 energiya yeydi, ombordan `SUPPLY_CENTER_GAP` uzoqda.
- **Boshlang'ich qiymat:** narx 400, jon 1000, o'lcham 3×3.
- **Holat:** ✅ Q2 (`BUILDING_STATS.supplyCenter`, qurilganda bepul yig'uvchi).

### 10-band. Neft qudug'i (egallanadigan daromad)
- **Generals'da:** neytral quduq binosi. Uni piyoda **egallaydi**: bu bir martalik o'yinchi yaxshilashi (kazarmada,
  1 000, 30 s) bilan ochiladi, egallash ~25 s davom etadi (3 s tayyorlanish + 20 s + 2 s). Egallaganda **+1 000
  bir marta**, keyin **har 12 s +200** — cheksiz. Quduqni dushman qayta egallashi mumkin. [T]
- **Bizda:** `world.wells` — egallanadigan quduq. Egallanganda bir martalik pul va doimiy daromad.
- **Egallash:** kazarmada Y bilan 250 pulga 30 s tadqiqot. Oddiy piyodani tanlab quduqqa o'ng tugmani bosing.
  Piyoda 2 katak ichida 25 s turadi. Dushman shu hududga kirsa jarayon noldan boshlanadi.
- **Holat:** ✅ Q3. Egallaganda +250, keyin har 12 s +50.

### 11-band. Shtab pul bermaydi
- **Generals'da:** shtab daromad bermaydi. Pul faqat ombor, quduq va ikkilamchi daromaddan (12-band). [T]
- **Bizda:** Q2 dan boshlab `HQ_INCOME_PER_SEC` = 0. Q1 da (yig'uvchi yo'q paytda) shtab +4/s beradi.
- **Holat:** ✅ Q2: `HQ_INCOME_PER_SEC = 0`.

### 12-band. Ikkilamchi (cheksiz) daromad
- **Generals'da:** har fraksiyada xaritaga bog'liq bo'lmagan "tomchi" daromad bor: masalan bino har 2 daqiqada
  1 500, yoki bino har 2 s 20, yoki birlik har 2 s 5. O'yin oxirida omborlar tugaganda shu asosiy daromad bo'ladi. [T]
- **Bizda:** bitta umumiy bino — **daromad binosi** (`incomeBuilding`): texnologiya markazidan keyin ochiladi,
  har `INCOME_BUILDING_INTERVAL` soniyada pul beradi, 2 energiya yeydi. Kam energiyada ham to'laydi (Generals'da
  tomchi daromad energiyaga bog'liq emas) — faqat chala, sotilayotgan yoki vayron bino to'lamaydi.
- **Boshlang'ich qiymat:** narx 600, har 10 s +25 (≈ 2,5/s).
- **Holat:** ✅ Q4 (2026-12-20, manba-kod I-2): `updateEconomy`, texnologiya markazidan keyin (03-1), testlar
  `tests/economy/Technology.test.js`.

### 13-band. Energiya
- **Generals'da:** oddiy balans: **ishlab chiqarilgan ≥ iste'mol** bo'lishi kerak. Stansiya +5 (bir martalik
  yaxshilash bilan +10) yoki +10 beradi. Iste'mol: shtab va kazarma 0; ta'minot markazi, zavod, aerodrom 1;
  texnologiya binosi 2; mudofaa minorasi 3; ikkilamchi daromad binosi 4; strategik qurol 10. Faqat **qurib
  bo'lingan** binolar hisoblanadi. Energiya yetmasa ("brown-out"):
  1. **radar o'chadi** (minimap ishlamaydi);
  2. **mudofaa minoralari va strategik qurol o'chadi** (otmaydi, taymer yurmaydi);
  3. **qurilish va ishlab chiqarish sekinlashadi:** tezlik = ishlab chiqarilgan/iste'mol, lekin 0,5 dan kam emas
     va 0,8 dan ko'p emas — ya'ni har qanday kamomad kamida 1,25 baravar, katta kamomad 2 baravar sekinlashtiradi.
  Formula xususiyati: stansiyasi umuman yo'q o'yinchi (ishlab chiqarish 0) eng sekin tezlikda (0,5) quradi —
  shuning uchun o'yin "avval energiya" deb boshlanadi. Bitta fraksiya energiyasiz o'ynaydi. [T]
- **Bizda:** hamma davlat energiya tizimida. `country.power = {produced, used}`, binolar ro'yxati o'zgarganda
  qayta hisoblanadi. Kamomadda yuqoridagi 3 ta oqibat aynan shunday (formula ham, 0,5/0,8 chegarasi ham).
  Ishlab chiqarish 0 bo'lsa — tezlik 0,5.
- **Boshlang'ich qiymat:** stansiya narx 200, jon 750, o'lcham 2×3, +5 energiya; "kuchaytirish" yaxshilashi
  (stansiya ustida, 125, 30 s) +5. Iste'mol: shtab 0, kazarma 0, ta'minot markazi 1, zavod 1, minora 3,
  texnologiya markazi 2, daromad binosi 2, strategik qurol 10, devor 0.
- **Holat:** ✅ Q2 (`country.power`, `powerRate`, minora kamomadda o'chadi, HUD'da energiya qatori); ✅ Q4 to'liq
  (2026-12-20, manba-kod I-6): radar (`hasRadar` → taktik xarita o'chadi), strategik qurol va general kuchi taymeri
  to'xtaydi. Ro'yxat `POWER.BROWNOUT`, test `tests/economy/Brownout.test.js`.

### 14-band. Birlik ishlab chiqarish
- **Generals'da:** har bino **bir vaqtda bittadan** chiqaradi; navbat **9** tagacha; narx navbatga qo'yilganda
  olinadi; navbatdagi istalgan birlikni bekor qilish mumkin — pul 100% qaytadi; bino sotilsa navbatdagi hamma
  pul qaytadi. Ikkinchi zavod — ikkinchi parallel navbat, lekin bitta birlikni tezlashtirmaydi (ko'paytuvchi 1,0).
  Har ishlab chiqaruvchi binoda yig'ilish nuqtasi (rally) bor. [T]
- **Bizda:** xuddi shunday; birlik chiqish joyi va rally — kontrakt §8.2. Energiya kamomadi sekinlashtiradi (13-band).
- **Farq:** hozir navbat 5 va CANCEL oxirgisini bekor qiladi.
- **Boshlang'ich qiymat:** `PRODUCTION_QUEUE_MAX` 9.
- **Holat:** ✅ navbat 9, oldindan to'lov, 100% qaytarish, CANCEL `index`, rally (`SET_RALLY {buildingId, x, y}`,
  2026-12-20: bino tanlanganda o'ng tugma — nuqta, bino ustiga — o'chirish; AI ham o'rnatadi).

### 15-band. Binoni sotish
- **Generals'da:** istalgan o'z binosini sotish mumkin: **50%** narx, ~6 s "sotish" animatsiyasi tugaganda
  to'lanadi. Shtab sotilsa — quruvchi chiqarib bo'lmaydi, radar va general kuchlari yo'qoladi (qayta qurilguncha). [T]
- **Bizda:** `SELL {buildingId}` — `SELL_SECONDS` dan keyin 50% pul (`SELL_REFUND_RATIO`), bino yo'qoladi
  (hodisa `buildingSold`). Qurilayotgan bino — 100% (6-band).
- **Boshlang'ich qiymat:** `SELL_REFUND_RATIO` 0,5; `SELL_SECONDS` 6.
- **Holat:** ✅ Q2 (`SELL`, `buildingSold`). AI sotishi ⏳.

### 16-band. Ta'mir va davolash
- **Generals'da:** hech narsa o'zi tuzalmaydi (istisno: saralangan/qahramon birliklar, 02, 5-band; bitta
  fraksiyaning binolari). Binoni **quruvchi bepul** ta'mirlaydi: soniyasiga maksimal jonning 2%, bir binoga bir
  quruvchi. Texnika — zavodda (ichiga kirib) bepul; piyoda — kazarmada; samolyot — aerodromda. [T]
- **Bizda:** REPAIR buyrug'i: quruvchi binoni 2%/s bepul ta'mirlaydi. Texnika zavod yoniga (`REPAIR_REACH`)
  kelsa, piyoda kazarma yoniga kelsa — soniyasiga 2% tuzaladi (bino ichiga kirish yo'q — 2D soddalashtirish).
- **Boshlang'ich qiymat:** `REPAIR_RATE` 0,02/s; `REPAIR_REACH` 2 plitka.
- **Holat:** ✅ Q2 (quruvchi ta'miri, 2%/s, bepul), ✅ Q3 (zavod/kazarma ta'miri). Masofa bino chetidan o'lchanadi. Zavod quruqlik texnikasiga xizmat qiladi. Bir nechta bino ta'siri qo'shilmaydi.
  **Manbalar qo'shilmaydi (2026-12-20, manba-kod J-5):** bir tikda tuzatish yig'ilmaydi — quruvchi/bino ta'miri, general ta'mir kuchi, veteran o'z-o'zini davolash, aerodrom ta'miri bir vaqtda bo'lsa **eng kattasi** qoladi (`HEALING.STACK` false, `unit.healedTick/healedAmount`). Generals'da ham tezliklar yig'ilmaydi.
  **Bekor quruvchi (2026-12-20, manba-kod I-4):** vazifasiz va buyruqsiz `BUILDER_BORED_SECONDS` (3) turgan quruvchi `BUILDER_BORED_TILES` (6, bino chetidan) ichidagi shikastlangan bitgan o'z binosini o'zi ta'mirlaydi (boshqa quruvchi band bo'lmasa) — odam va AI uchun bir xil; Generals'da bekor quruvchi yaqin binoni o'zi tuzatadi.

### 17-band. Birlik chegarasi
- **Generals'da:** **umumiy birlik chegarasi yo'q.** Faqat ba'zi turlarga: qahramon 1 ta, ba'zi binolar 1 ta,
  aerodromda 4 samolyot o'rni, (Zero Hour'da ixtiyoriy) strategik qurol 1 ta. [T]
- **Bizda:** `UNIT_CAP` 60.
- **Farq:** brauzerda 240 birlikda 30 FPS talabi (TZ). Turga chegara: strategik qurol 1 ta (03, 9-band).
- **Holat:** ✅.

### 18-band. Narx va vaqt miqyosi (yo'l-yo'riq)
Generals'dagi tipik narxlar va bizning taklif (÷ 4). Haqiqiy raqam — `constants.js`, turnir bilan sozlanadi.

| Rol | Generals narxi, vaqti [T] | Bizda (taklif) |
| --- | --- | --- |
| Quruvchi | 1 000 | 250 |
| Energiya stansiyasi | 800–1 000, 10 s | 200 |
| Kazarma | 500–600, 10 s | 150 ✅ |
| Ta'minot markazi | 1 500–2 000, 10–15 s | 400 |
| Zavod | 2 000–2 500, 15–20 s | 300 ✅ (keyin 500 ko'rib chiqiladi) |
| Mudofaa minorasi | 900–1 200, 15–25 s | 120 ✅ (keyin 250 ko'rib chiqiladi) |
| Texnologiya markazi | 2 000–2 500, 45–60 s | 600 |
| Strategik qurol | 5 000, 60 s | 1 250 |
| Shtab (qayta qurish) | 2 000, 45 s | 500 |
| Piyoda / tank / artilleriya | 150–300 / 600–900 / 900–1 600 | 50 / 200 / 250 ✅ |

Qurilish vaqti bizda formula bilan (5-band), shuning uchun jadvalda faqat narx.

### 19-band. Port va kema (o'qituvchi qarori 2026-12-17)
- **Generals'da:** dengiz floti yo'q. Bu — **o'qituvchi qarori** bilan qo'shilgan mexanika (daryolar, 05-xarita 1a-band).
- **Bizda:** **Port** (3×3, 350, energiya −1, talab: zavod) faqat **qirg'oqda** quriladi: bino chetiga kamida
  `PORT_SHORE_MIN_WATER` (3) suv plitkasi tegib turadi, aks holda `notShore`. Port **kema** chiqaradi
  (300, jon 600, zarar 30, masofa 7, tezlik 1,5). Kema faqat suvda (va ko'prik ostida) suzadi, quruqlikka chiqmaydi;
  qirg'oqdagi nishonlarni masofadan otadi. Kema ham birlik chegarasiga (17-band) kiradi.
- **AI:** zavoddan keyin eng yaqin asosiy daryo qirg'og'iga port quradi, ko'pi bilan `DEFAULT_AI.MAX_SHIPS` (4) kema;
  `FLEET_MIN` (2) yig'ilsa — dushman bazasi yonidagi suvga hujum yurishi.
- **Holat:** ✅

### 20-band. Germaniyaning cheksiz puli (o'qituvchi qarori 2026-12-18)
- **Generals'da:** yo'q. Bu o'yin qoidasi emas, **o'qituvchi qarori** bilan qo'shilgan istisno: "qoida hamma uchun
  bir xil" tamoyilidan ataylab chetga chiqiladi.
- **Bizda:** Germaniya (`germany`) puli **doimo va hamma o'yinda** (yakka, onlayn, turnir) cheksiz:
  `UNLIMITED_MONEY.countries` ro'yxatidagi davlat boshida `UNLIMITED_MONEY.amount` (1 000 000) bilan boshlaydi va har tik
  oxirida shu miqdorgacha to'ldiriladi. Ekranda pul o'rniga **∞**. To'ldirish "yig'ilgan pul" statistikasiga kirmaydi.
  Energiya, qurilish vaqti, birlik chegarasi (17-band) va boshqa cheklovlar Germaniya uchun ham o'zgarmaydi.
- **Boshqa davlatlar:** bu band ularga taalluqli emas; o'quvchi o'z zonasida cheksiz pul qo'sha olmaydi.
- **Holat:** ✅

### 21-band. Germaniyaning cheksiz birlik soni (o'qituvchi qarori 2026-12-18)
- **Generals'da:** yo'q (birlik chegarasi hammaga bir xil). Bu **o'qituvchi qarori** bilan qo'shilgan istisno
  (20-band — cheksiz pul bilan birga).
- **Bizda:** `UNLIMITED_UNITS.countries` dagi davlatni (`germany`) **odam** boshqarganda 17-banddagi birlik chegarasi
  (`UNIT_CAP`, 60) **yo'q**: `unitCapOf(owner, human)` → `Infinity`. **AI** boshqarsa 60 qoladi (cheksiz AI 25 daqiqada
  ~1200 birlik chiqarib, bir tik 228 ms gacha cho'ziladi — o'yin qotadi). Navbatga qo'yish, yig'uvchi, Ford bilan keladigan samolyot va safarbarlik
  shu funksiyadan foydalanadi. Ekranda "Birlik N/∞". Boshqa davlatlarga 60 chegarasi o'zgarmaydi.
- **O'zgarmaydi:** navbat uzunligi (`PRODUCTION_QUEUE_MAX`), qurilish vaqti — birliklar baribir bittadan chiqadi.
- **Holat:** ✅
