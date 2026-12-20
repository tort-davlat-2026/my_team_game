# 02 — Jang: birliklar, zarar va zirh, tajriba, holat, ezish, ko'rinmaslik, tuman

Yadroda: Claude (o'qituvchi sessiyasi). Zonada (har kim o'zi): maxsus birlik, AI jangi, birlik rasmi. Band shakli — [README](README.md), 3-bo'lim.

**Bobning g'oyasi (Generals'da):** "kim kimni yengadi" degan qotirilgan jadval yo'q. Yengish 5 narsadan kelib
chiqadi: **zarar turi × zirh foizi**, masofa va eng kam masofa, splash (portlash radiusi), qurol havoga ota
oladimi, va ezish. Shuning uchun yangi birlik qo'shish — yangi jadval yozish emas, shu 5 ta parametrni tanlash.

---

### 1-band. Birlik sinflari
- **Generals'da:** birlik "sinfi" — belgilar to'plami (piyoda, texnika, havo, bino, qahramon, transport...) + bitta
  zirh turi + 3 tagacha qurol. Har fraksiyada bir xil rollar bor: oddiy piyoda, tankka qarshi raketali piyoda,
  yengil tez texnika, asosiy tank, artilleriya, havo hujumiga qarshi, samolyot/vertolyot, quruvchi, yig'uvchi. [T]
- **Bizda:** sinf = `archetype` (`infantry` | `vehicle`) + `armorType` + qurol (`damageType`, zarar, masofa...).
  Rollar ro'yxati (hamma davlatda bir xil): piyoda, **raketachi** (tankka qarshi piyoda), tank, artilleriya,
  quruvchi, yig'uvchi, maxsus birlik (davlatniki, `config.special`), **zenit** (havo hujumiga qarshi, zavodda) va
  **havo kuchlari** — aerodromda (o'qituvchi qarori 2026-12-19, #73; 15-band).
- **Holat:** ✅ Raketachi kazarmada tayyorlanadi. Boshlang'ich qiymatlar: narx 100, jon 80, zarar 24/s, masofa 5, tezlik 1,4, tayyorlash 8 s.

### 2-band. Zarar turi × zirh jadvali
- **Generals'da:** har qurolda **bitta zarar turi**, har obyektda **bitta zirh turi**. Zirh — har zarar turiga foiz;
  yozilmagan tur — 100%. **Yakuniy zarar = qurol zarari × zirh foizi** (0 dan kam bo'lmaydi). Asl jadvaldan
  (foizda) [T]:

  | Zarar turi | Piyoda | Tank | Yengil texnika | Bino | Mudofaa binosi |
  | --- | --- | --- | --- | --- | --- |
  | O'q (avtomat) | 100 | 25 | 50 | 50 | 50 |
  | Zirhteshar (tank to'pi) | 10 | 100 | 100 | 100 | 100 |
  | Piyoda raketasi | 10 | 100 | 50 | 50 | 25 |
  | Portlash | 100 | 100 | 100 | 100 | 100 |
  | Olov | 150 | 25 | 100 | 50 | 50 |
  | Ezish | 200 | 50 | 50 | 100 | 100 |

  Shtab zirhi mustahkamroq: portlashdan 80%. Ma'nosi: tank to'pi piyodaga deyarli ta'sir qilmaydi (piyodani tank
  **ezib** o'ldiradi), avtomat tankka zaif, raketachi tankni yengadi, artilleriya hammaga teng.
- **Bizda:** aynan shu jadval `constants.js` da `ARMOR_TABLE[armorType][damageType]` bo'ladi:
  - zarar turlari: `bullet` (o'q), `armorPiercing` (zirhteshar), `missile` (piyoda raketasi), `explosion`, `flame`, `crush`;
  - zirh turlari: `infantry`, `tank`, `lightVehicle`, `structure`, `hqStructure`, `defense`;
  - qurollar: piyoda — `bullet`; raketachi — `missile`; tank — `armorPiercing`; artilleriya — `explosion`;
    minora — `armorPiercing`; maxsus birlik — `config.special.damageType` (ro'yxatdan biri).
  - zirhlar: piyoda va raketachi — `infantry`; tank — `tank`; artilleriya, quruvchi, yig'uvchi — `lightVehicle`;
    binolar — `structure`; shtab — `hqStructure`; minora — `defense`.
  Maxsus birlik damageType bermasa eski vs* sozlamalari saqlanadi. Fortify zirhi
  (`effects.armor`) jadvaldan keyin qo'llanadi (kontrakt §8.1 formulasi).
  **Yakuniy formula (2026-12-20, manba-kod J-4; `Combat.applyDamage`):**
  `zarar = asos × yaxshilash (o'q-dori 1,25 · kompozit 0,8) × veteran (1 / 1,1 / 1,2 / 1,3) × holat (garnizon, kuch) × zirh jadvali × (1 − zirh ulushi)`
  — hamma bonus **ko'paytma**; Generals'da bonuslar qo'shiluvchi (stack) edi — biz ataylab ko'paytmani tanladik (soddaroq, tartibdan mustaqil). 0 dan kam bo'lmaydi.
- **Farq:** asl o'yinda 30+ zarar turi bor; bizga 6 tasi yetadi. Raqamlar asl jadvaldan o'zgarmasdan.
- **Holat:** ✅ Jadval ishlaydi. Balansni to'liq turnirda tekshirish qolgan.

### 3-band. Qurol parametrlari
- **Generals'da:** qurolning asosiy maydonlari: zarar va zarar turi; asosiy va ikkinchi splash radiusi; masofa va
  eng kam masofa; o'qlar orasidagi vaqt; o'qdon (klip) hajmi va qayta o'qlash; snaryad (uchadigan) yoki bir zumda
  tegish; piyodaga qarshi tarqalish; havoga/yerga ota oladimi. Tipik: asosiy tank — har 2 s da 60 zarar, masofa 150
  (≈ 15 katak). [T]
- **Bizda:** qurol = `{damage (soniyasiga), damageType, range, minRange?, splash?, projectiles?, clip?, reloadSeconds?}`
  (kontrakt §4.2, §9.1). Zarba oralig'i `UNIT_TUNING.ATTACK_INTERVAL_SECONDS`. **Magazin (2026-12-20):** `clip` ta o'q
  ketma-ket, bo'shagach `reloadSeconds` jim (nishonni ushlab turadi) — Generals'dagidek qayta yuklash oxirgi o'qdan keyingi
  oraliqni almashtiradi: sikl = (clip − 1) × oraliq + reload. Zarar/soniya o'rtacha saqlanadi: raketachi 3 × 32 / 4 s,
  zenit 5 × 14 / 5 s; qolganlari cheksiz. Reaktiv samolyot magazini `JET.AMMO`, faqat aerodromda to'ladi (15-band).
  Maxsus birlik `special.clip/reloadSeconds` berishi mumkin. Tarqalish — yo'q.
- **Holat:** ✅ Zarar turi manba qurolidan. ✅ Magazin (manba-kod J-3; `unit.clip/ammo/reloadUntilTick`). Pips — Fozil.

### 4-band. Nishon tanlash va buyruqlar
- **Generals'da:** bo'sh turgan birlik ko'rish radiusidagi dushmanga o'zi hujum qiladi. Buyruqlar: yurish, hujum,
  hujum bilan yurish (yo'lda uchraganga otadi), majburiy otish (yerga/o'z obyektiga), to'xtash, qo'riqlash (joyini
  himoya qiladi), tarqalish, yo'l nuqtalari (waypoint). AI birliklari ko'rish radiusining 1,1 baravarida jangga
  kiradi, 1,33 baravarigacha quvadi, ko'pi bilan 10 s; hujumchini 200 birlikdan (≈ 20 katak) uzoq quvmaydi
  ("artilleriya ortidan quvib ketmasin"). [T]
- **Bizda:** avtomatik nishon (`AUTO_ACQUIRE_BONUS`), MOVE, ATTACK, ATTACK_MOVE, STOP ✅. Avtomatik quvish
  chegarasi `CHASE_MAX_SECONDS` 10 va `CHASE_MAX_TILES` 8 (ATTACK buyrug'isiz o'zi topgan nishon uchun);
  GUARD joyga borib, jangdan keyin qaytadi. Shift + o'ng tugma yo'lga nuqta qo'shadi.
  **Javob hujumi** (2026-12-20, manba-kod A-6): bekor turgan (buyruqsiz) birlik `RETALIATE_TILES` (6) ichida o'z birligi
  yoki binosi oxirgi `RETALIATE_SECONDS` (2) da zarar olganini ko'rsa, hujumchiga o'zi qarshi chiqadi (shu jumladan
  jabrlanuvchining o'zi — uzoqdan otgan artilleriyaga yuguradi); boshlang'ich joyidan `CHASE_MAX_TILES` dan uzoq quvmaydi.
  GUARD/ATTACK_MOVE'dagi birlik javob bermaydi — o'z buyrug'ida. **AI sezgirligi** (A-7): AI birligi avto-nishonni
  (range + bonus) × `AI.ACQUIRE_FACTOR` (oson 1,0 / o'rta 1,2 / qiyin 1,5) masofada sezadi — Generals'dagi 1,1 kabi;
  pul/jon/zarar bonusi emas. **Ov — HUNT** (A-5, Generals'da "hunt"): tanlangan jangchilar xaritadagi eng yaqin
  ko'rinadigan dushmanga masofa cheklovisiz boradi, u o'lsa keyingisiga; dushman qolmasa joyida kutadi (interfeys: H).
- **Holat:** 🟡 asosiy buyruqlar ✅; quvish chegarasi, GUARD, yo'l nuqtalari ✅. Alt + o'ng tugma bilan nuqtaga majburiy otish ✅. O'z kuchlariga ham zarar tegadi. Javob hujumi ✅, AI sezgirligi ✅, HUNT ✅.

### 5-band. Tajriba (veteranlik)
- **Generals'da:** 4 daraja: **oddiy → tajribali → saralangan → qahramon**. Tajriba **faqat o'ldirib** olinadi:
  o'ldiruvchi qurbonning "tajriba qiymati"ni oladi (qurbon darajasiga qarab: 1×, 1×, 2×, 3×). Ittifoqchi, o'z,
  neytral yoki qurilayotgan obyektdan tajriba yo'q. Har tur uchun chegara alohida yozilgan, lekin naqsh bir xil:
  tajribali = o'z qiymatining 2 baravari, saralangan = 3, qahramon = 6 (masalan piyoda: qiymati 20, chegaralar
  40/60/120; tank: 100, chegaralar 200/300/600). Bitta katta o'ldirish darajadan sakratib o'tkazishi mumkin.
  Binolar ham tajriba beradi (kazarma 100, zavod va shtab 200). Bonuslar (hamma birlikka bir xil):

  | Daraja | Zarar | Otish tezligi | Maks. jon | O'zi tuzalish |
  | --- | --- | --- | --- | --- |
  | Tajribali | ×1,1 | ×1,2 | ×1,2 | yo'q |
  | Saralangan | ×1,2 | ×1,4 | ×1,3 | 10 jon/s, oxirgi zarardan 5 s keyin |
  | Qahramon | ×1,3 | ×1,6 | ×1,5 | 10 jon/s, oxirgi zarardan 5 s keyin |

  Darajaga ko'tarilganda jon **ulushi** saqlanadi. Quruvchi va yig'uvchi daraja olmaydi. Daraja belgisi hammaga
  ko'rinadi. Ba'zi general kuchlari birlikni darhol "tajribali" qilib chiqaradi (03, 6-band). [T]
- **Bizda:** aynan shu qoidalar. Qiymat formulasi (Generals'dagi naqsh, narxdan):
  `xpValue = cost ÷ 10` (qurbon darajasi bo'yicha ×1, ×1, ×2, ×3); chegaralar = o'z `xpValue` × 2 / 3 / 6.
  Binolar: shtab, zavod, minora 50; kazarma va boshqalar 25; devor 0. `unit.veterancy` (0..3), `unit.xp`.
  Hodisa `unitPromoted {unitId, owner, level}`. Bonuslar va o'zi tuzalish — jadvaldagidek.
- **Farq:** Generals'da har tur qiymati qo'lda yozilgan; bizda narxdan formula (davlatlar narxni o'zgartiradi, adolat saqlanadi).
- **Holat:** ✅ Darajalar, bonuslar, tuzalish va 2D/3D belgilar ishlaydi.

### 6-band. Holat chegaralari (shikast)
- **Generals'da:** 4 holat: **butun** (jon > 70%), **shikastlangan** (35–70%), **og'ir shikast** (< 35%), vayron (0).
  Og'ir shikastda harakat sekinlashadi (piyoda 2 baravar, tank ~0,83, yengil texnika 2 baravar). Shikastda tutun
  va olov ko'rinadi; garnizonli bino 35% dan pastda ichidagilarni chiqarib yuboradi. Yo'q qilingan texnika qisqa
  vaqt (≈ 1,5 s) bezak "qoldiq" bo'lib qoladi. [T]
- **Bizda:** `HEALTH_STATES = {damaged: 0.7, reallyDamaged: 0.35, slowFactor: {infantry: 0.5, vehicle: 0.8}}`; og'ir
  shikastda tezlik: piyoda ×0,5, texnika ×0,8 (raqamlar konstantada, 2026-12-20 A-4).
  Ko'rinishda: shikastlangan — tutun, og'ir — olov va ko'proq tutun (UnitRenderer, BuildingRenderer).
- **Holat:** ✅ Q3. Tezlik va 2D/3D jon ranglari tayyor. Texnika va bitgan binolarda (devordan tashqari) 35–70% da tutun, 35% dan pastda olov va quyuq tutun ko'rinadi.

### 7-band. Ezish
- **Generals'da:** "ezuvchi daraja" > "eziladigan daraja" bo'lsa, ezadi. Oddiy piyoda 0, tank va boshqa texnika 2
  (bir-birini ezmaydi), eng og'ir tank 3. Ittifoqchi hech qachon ezilmaydi. Artilleriya va tez razvedka mashinalari
  piyodani **o'z-o'zidan** ezmaydi (faqat buyruq bilan). AI texnikasi piyodani ataylab ezishga harakat qiladi. [T]
- **Bizda:** `crusher` (texnika: tank 2, maxsus texnika config bo'yicha 2 yoki 3) va `crushable` (piyoda 0,
  texnika 2). Ezuvchi dushman piyoda ustidan o'tsa — piyoda o'ladi (`crush` zarari, killer — ezuvchi).
  Artilleriya o'zi ezmaydi.
- **Holat:** ✅ Tank dushman piyodasiga qarab harakatlanib, unga tekkanda ezadi.

### 8-band. Garnizon va pana
- **Generals'da:** fuqaro binolariga (odatda 10 tagacha) piyoda kiradi va ichidan masofa/zarar bonusi bilan otadi;
  bino 35% jondan pastga tushsa, hamma chiqariladi va yangi kirish yo'q. Garnizonni olov, zahar kabi maxsus
  qurollar tozalaydi. Bundan tashqari: transport mashinalari (ichida yo'lovchilar) va bunkerlar. [T]
- **Bizda:** markaz atrofidagi **hamma xaroba** garnizon binosi (05-xarita, 5-band): `ENTER` bilan 5 tagacha piyoda
  kiradi (bir vaqtda bitta davlat), ichidan masofa +1 plitka, ichidagilar nishon bo'lmaydi va dushmanga ko'rinmaydi —
  dushman xarobani otadi (jon 1 500, zirh 30 %, egasiz xaroba nishon emas). Xaroba joni 35 % dan tushsa hamma
  chiqariladi va u qayta kirilmaydi (tiklanmaydi). Har qanday harakat buyrug'i ichidagini chiqaradi. Transport — yo'q.
  Raqamlar `GARRISON` da. Ko'rinish: o'ng tugma xarobaga (piyoda tanlangan).
- **Holat:** ✅ Q5 (2026-12-20, `src/sim/units/Garrison.js`, manba-kod J-7). Ko'rinishda garnizon belgisi — Fozil (U).

### 9-band. Bino egallash (piyoda)
- **Generals'da:** oddiy piyoda bir martalik yaxshilashdan keyin (kazarmada, 1 000, 30 s) binoni egallay oladi:
  yoniga borib ~25 s "egallash" qiladi; muvaffaqiyatda tajriba oladi. Neytral texno-binolar (quduq va h.k.) va
  dushman binolari egallanadi. [T]
- **Bizda:** CAPTURE buyrug'i — neft quduqlari va dushman binolari uchun. Yaxshilash 250, 30 s. Bino: bitgan,
  sotilmayotgan, ko'rinadigan, devor emas; piyoda bino chetidan **2 plitka** ichida **20 s** tursa (Generals 25) —
  egasi almashadi; ikki davlat bir vaqtda egallasa — hech kimga; navbat bekor (pul qaytmaydi), strategik qurol o'rni
  yangi egaga (uning o'z turi bilan). Ko'rinish: **C** + o'ng tugma. Raqamlar `CAPTURE_RESEARCH.buildingSeconds/buildingRadius`.
- **Holat:** quduqlar ✅ Q3 (01, 10-band). Dushman binolari ✅ Q5 (2026-12-20, manba-kod J-11; hodisa `buildingCaptured`).

### 10-band. Ko'rinmaslik va aniqlash
- **Generals'da:** ko'rinmaslik — birlikning moduli: (a) tug'ma yoki yaxshilash bilan; (b) qaysi harakat uni
  buzadi (yurish, otish, qobiliyat, zarar olish); (c) harakatdan keyin qancha vaqtda qaytadi. Aniqlovchi (maxsus
  birlik yoki mudofaa) har necha soniyada o'z radiusidagi ko'rinmaslarni ochadi (radius = ko'rish radiusi).
  Ko'rinmas birlikka splash zarari tegadi. [T]
- **Bizda:** `camouflage` qobiliyati `effects.hidden` beradi (kontrakt §8.1: splash tegadi, avtomatik nishon
  yo'q) ✅. **Buzilish va aniqlash (Salohiddin #81, o'qituvchi qarori 2026-12-20: Q5 dan Q4 ga):** otish
  ko'rinmaslikni buzadi; **minora** — aniqlovchi: har 1 s da o'z ko'rish radiusidagi (`FOG.BUILDING_SIGHT.tower`)
  dushman ko'rinmaslarini ochadi. Raqamlar `CAMOUFLAGE_BREAK` da, hamma davlat uchun bir xil. Kamuflyajga javob —
  bazaga minora qurish yoki ko'rinmas birlik otguncha kutish.
- **Qayta yashirinish (manba-kod J-6):** otgan yoki zarar olgan birlik `CAMOUFLAGE_BREAK.recloakSeconds` (3 s) davomida
  qayta yashirina olmaydi — kamuflyaj qobiliyati uni o'tkazib yuboradi. Bor kamuflyaj zarardan o'chmaydi (faqat otishdan).
- **Holat:** ✅ asosiy, buzilish va aniqlash (2026-12-20); ✅ qayta yashirinish kechikishi (2026-12-20).

### 11-band. Mina va tuzoqlar
- **Generals'da:** minalar binolar atrofiga yaxshilash bilan yoki general kuchi bilan tashlanadi; quruvchi ularni
  tozalaydi. [T]
- **Bizda (Salohiddin taklifi #80, o'qituvchi qarori 2026-12-19 — Q4):** kazarmada "Minalar" yaxshilashi
  (`UPGRADES.mines`). Tugagach davlatning har qurib bitkazilgan binosi (devordan tashqari) burchaklari oldiga
  `MINES.PER_BUILDING` ta mina qo'yiladi, keyin qurilganlarga ham. Mina dushmanga ko'rinmaydi. Dushmanning yer
  birligi `TRIGGER_TILES` ga yaqinlashsa portlaydi: `RADIUS_TILES` ichidagi dushman birliklariga `DAMAGE` (portlash).
  Dushman **quruvchisi** minani portlatmasdan tozalaydi. Havodagi va suvdagi birlik minaga tegmaydi.
- **Boshlang'ich qiymat:** yaxshilash 300, 30 s; 4 mina, 1 plitka tashqarida, sezish 0,7, portlash 1,5 plitka, 160 zarar.
- **Holat:** ✅ Q4 (`src/sim/economy/Mines.js`). Quruvchi tozalashi darhol (vaqtsiz) — manba-kod J-9 shu bilan yopildi (2026-12-20).

### 12-band. Tuman (fog of war)
- **Generals'da:** har plitka har o'yinchi uchun 3 holatda: **ko'rilmagan** (qora), **tuman** (ilgari ko'rilgan,
  yarim qorong'i), **ochiq**. Qo'shimcha qoidalar [T]:
  1. Birlik ketgandan yoki o'lgandan keyin joy yana **5 s** ochiq turadi, keyin tumanga qaytadi (qoraga emas).
  2. Tumanda dushman **birliklari ko'rinmaydi**, lekin ilgari ko'rilgan dushman **binosi** "oxirgi ko'ringan
     holatda" (arvoh) qoladi — keyingi shikast yoki yo'q qilinishi joy qayta ko'rilguncha bilinmaydi.
  3. Har obyektda ikki radius: **ko'rish** (dushmanni sezish va nishonga olish) va **tumanni ochish** (odatda 2
     baravar katta). Masalan tank ko'rishi 150, ochishi 300.
  4. Qurilayotgan bino faqat o'z maydonini ko'radi.
  5. Onlayn/skirmish o'yinda qora qatlam o'chiq: xarita relyefi **boshidan tumanda** (ko'rilgan) — joy ma'lum,
     dushman esa ko'rinmaydi.
  6. Yengilgan o'yinchiga butun xarita ochiladi (u kuzatuvchi bo'ladi).
- **Bizda:** 3 holat, `isVisibleTo`, tumandagi dushmanga ATTACK yo'q ✅ (kontrakt §5.3). Qo'shiladi: (1) 5 s
  kechikish `FOG.LINGER_SECONDS`; (2) dushman binosining "arvohi" — `world.ghosts[viewerId]`, chizish
  BuildingRenderer va Minimap'da; (3) ochish radiusi = ko'rish radiusi × `FOG.CLEAR_FACTOR`; (4) qurilayotgan bino
  faqat o'zini ochadi; (5) xarita boshidan `EXPLORED` (o'qituvchi `xarita.js` da `startExplored`);
  (6) yengilgan davlatga hamma ochiq.
- **Boshlang'ich qiymat:** `LINGER_SECONDS` 5; `CLEAR_FACTOR` 1,5 (xaritamiz Generals'dan kichik, 2 juda keng).
- **Holat:** ✅ 3 holat, (1) 5 s kechikish, (2) arvohlar, (4) qurilayotgan bino, (5), (6) yengilganga ochiq (Q2); (3) ✅ Q3. Birliklar, qurib bitkazilgan binolar va o'z quduqlari tumanni 1,5 baravar kengroq ochadi.

### 13-band. Radar (minimap)
- **Generals'da:** radar o'z-o'zidan berilmaydi: bir fraksiyada shtab bilan bepul, boshqasida shtabda yaxshilash
  (500, 20 s), uchinchisida maxsus mashina. Energiya yetmasa radar **o'chadi**. Radarda ham tuman bor, tumandagi
  obyektlar chizilmaydi. [T]
- **Bizda:** minimap faqat davlatda **qurilgan shtab** bo'lsa va energiya yetarli bo'lsa ishlaydi (shtab radarni
  bepul beradi — hamma davlatga bir xil). Aks holda minimap o'rnida "Radar yo'q" yozuvi. Kuzatuvchida doim bor.
- **Holat:** ✅ Q2 (`hasRadar`: qurilgan shtab + energiya; minimap "Radar yo'q"; kuzatuvchida doim).

### 14-band. Harakat
- **Generals'da:** harakat "lokomotor" yozuvi bilan: qaysi yerda yura oladi, tezlik, burilish tezligi, tezlanish,
  og'ir shikastdagi tezlik. Yo'l topish katakli to'rda; bo'sh turgan o'z birliklari yo'l beradi, dushman va binolar
  to'sadi. [T]
- **Bizda:** A*, itarilish, tiqilganda qayta hisoblash ✅ (kontrakt §8.1). Og'ir shikast tezligi — 6-band.
  **Guruh tezligi** (2026-12-20, manba-kod A-3): bir buyruqda bir nuqtaga yuborilgan birliklar eng sekin a'zosi
  tezligida yuradi — birga yetib boradi (`UNIT_TUNING.GROUP_SPEED`, `unit.groupSpeed`); jangga kirgan birlik o'z
  tezligida; reaktiv samolyot guruhga kirmaydi. **Yo'l hududlari** (2026-12-20, manba-kod A-1; Generals'da "zone"):
  bog'langan plitkalar bitta hudud (`grid.regionOf`), boshlanish va manzil hududi har xil bo'lsa yo'l darhol yo'q —
  A* butun xaritani aylanmaydi (ko'l orqasi, devor bilan o'ralgan joy). Kema qatlami o'z hududlari bilan.
  **A* sifati** (2026-12-20, manba-kod A-2): burilish jarimasi `TURN_COST` 0,2 (teng uzunlikda to'g'riroq yo'l), bekor
  turgan o'z birligi plitkasi `ALLY_COST` 0,5 (aylanib o'tadi, yo'l yopilmaydi — Generals'da bo'sh ittifoqchi yo'l beradi),
  yo'l tekislash `SMOOTH_PATH` (ko'rinadigan nuqtagacha to'g'ri chiziq — zinapoya emas).
- **Holat:** ✅; guruh tezligi ✅; yo'l hududlari ✅; A* sifati ✅.

### 15-band. Havo kuchlari
- **Generals'da:** samolyotda kichik o'qdon bor, u faqat **o'z aerodromiga** qo'nib to'ldiriladi; aerodromda
  4 o'rin, u yerda ta'mirlanadi. Vertolyot o'rin talab qilmaydi. Havoga faqat "havoga otadigan" qurollar tegadi
  (uzoq masofali). [T]
- **Bizda (o'qituvchi qarori, 2026-12-18):** reaktiv samolyotlar (`jet: true` — Typhoon, F-22, F-35, Su-57, J-20, B-21)
  havoda to'xtamaydi: burun yo'nalishi soniyasiga ko'pi bilan `JET.TURN_DEG_PER_SEC` buriladi, buyruqsiz o'z nuqtasi
  atrofida aylanadi. Zarba **o'tish** bilan: nishon burun oldidagi `FIRE_CONE_DEG` ichida bo'lsa, bir o'tishda
  `SHOTS_PER_PASS` raketa, so'ng `EXTEND_TILES` o'tib ketib qaytadi. O'q-dori `JET.AMMO`; tugasa eng yaqin o'z
  **Aviazavodi yoki Ford** kemasiga qaytadi (`PAD_SLOTS` = 4 o'rin), qo'nib to'ldiradi va ta'mirlanadi; aerodrom
  bo'lmasa — otmasdan aylanib kutadi. Raketa zarari × `STRIKE_MULT` (o'q-dori kamligi o'rniga). Vertolyot (CH-53)
  o'rin talab qilmaydi va avvalgidek muallaq turadi.
- **Hamma davlatga (Sardor #73, Fozil qo'shimchasi; o'qituvchi qarori 2026-12-19):** **Aerodrom** binosi
  (`airfield`: narx 900, jon 1 200, 4×4, energiya −3, texnologiya markazidan keyin) — reaktivlar shu yerga ham qo'nadi.
  Aerodromda: **qiruvchi** (reaktiv, tez, raketa), **zarbdor samolyot** (reaktiv, sekinroq, zirhli, portlash + splash),
  **jangovar vertolyot** (o'rin talab qilmaydi, piyodaga kuchli), **razvedka droni** (kuchsiz, ko'rish 14 plitka).
  Zavodda **zenit**. Nomlar o'zimizniki, haqiqiy model nomi yo'q; ko'rinish — dizayn kutubxonasi va `zona.skin`.
  Transport vertolyoti (Fozil, ixtiyoriy) — Q5.
- **Reaktivlar soni (2026-12-20, manba-kod J-10):** davlatning reaktivlari (tirik + navbatdagi) qo'nish joylari
  (aerodrom, texnologiya markazi — bitgan, sotilmayotgan) × `PAD_SLOTS` (4) dan oshmaydi — PRODUCE `limitReached`.
  Qo'nish joyi yo'qolsa mavjud samolyot o'lmaydi: avvalgidek otmasdan aylanib kutadi (qonun o'zgarmadi).
- **Havoga otadigan qurol (#73, 3-band):** `ANTI_AIR` — havodagi nishonga zarar ko'paytuvchisi: zenit va Gepard ×4,
  minora ×2, raketachi ×1,5. Ro'yxatda yo'q qurol havoga oddiy zarar beradi.
- **Holat:** ✅ reaktivlar (`src/sim/units/JetFlight.js`, `Combat.js` `updateJetCombat`); ✅ aerodrom va umumiy havo
  kuchlari; ✅ `ANTI_AIR`.

### 16-band. Davlatning o'ziga xos birligi
- **Generals'da:** har fraksiyada 1–2 tizimli o'ziga xoslik va bitta qahramon (bir vaqtda 1 ta, ko'rinmas, 1 500). [T]
- **Bizda:** o'ziga xoslik faqat `config.special` (maxsus birlik, kuchi ≤ tank × 1,6) va qobiliyat orqali. Qahramon yo'q.
- **Farq:** 4 davlat bir xil qoida bilan; o'ziga xoslik balans byudjeti ichida (TZ, Balans tizimi).
- **Holat:** ✅.
