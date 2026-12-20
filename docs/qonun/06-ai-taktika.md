# 06 — AI tuzilishi va taktika

Yadroda: Claude (o'qituvchi sessiyasi) — raqamlar (`AI.*`) va standart AI. Zonada (har kim o'zi): o'z `zona.createAI` si
— zona AI bermasa, standart AI o'ynaydi.
Band shakli — [README](README.md).

**Bobning g'oyasi (Generals'da):** skirmish AI ikki qatlam: (1) kichik "ijrochi" — baza shablonini quradi,
quruvchi va yig'uvchilarni boshqaradi, jamoalarni navbatga qo'yadi, bitta dushmanni tanlaydi, mudofaani yoy bo'ylab
qo'yadi, general kuchini eng qimmat to'plamga uradi; (2) "ssenariylar" — nima qachon quriladi va jamoalar qaysi
yo'ldan (markaz / qanot / orqa eshik) yuboriladi. **AI aldamaydi:** qiyinlik darajasi pul yoki jon qo'shmaydi.

**Bizda umumiy qoida:** AI faqat `view` ni o'qiydi va buyruq qaytaradi (kontrakt §8.4, §9.4); tumanni hurmat
qiladi (ko'rmagan dushmanni bilmaydi); odam bilan **bir xil** buyruq va qoidalar. Pul, jon yoki tezlik bonusi yo'q.

---

### 1-band. Baza shabloni
- **Generals'da:** har fraksiyaga **qat'iy baza shabloni**: har bino uchun joy (shtabga nisbatan), qayta qurish
  soni va "avtomatik qurilsinmi". Boshlanishda shablon AI shtabiga moslab suriladi. Faqat shtab avtomatik; qolganini
  ssenariy so'raydi. Shablon hajmi (misol): 1 shtab, 6 energiya, 1 kazarma, 2 zavod, 1 aerodrom, 1 texnologiya,
  1 strategik qurol, 4 daromad binosi, 1 mudofaa. [T]
- **Bizda:** shablon = davlatning `base.js` (binolar ro'yxati, mahalliy koordinatada; tartib = qurish tartibi).
  `startWith: 'shtab'` da o'yin faqat shtab bilan boshlanadi, AI shablondagi qolgan binolarni BUILD bilan quradi.
  Umumiy AI (Fozil) `base.js` tartibiga amal qiladi; davlat o'z `createAI` sida boshqa tartib yozishi mumkin.
- **Holat:** ✅ base.js; standart AI uni tartib bilan quradi (`AIController`, yadro).

### 2-band. Qurish sikli
- **Generals'da:** baza o'tishi **har 2 s** (va bino/birlik tayyor bo'lganda darhol): (1) qurilayotgan binoda
  quruvchi bormi — yo'q bo'lsa yangi quruvchi so'raladi va davom ettiriladi; (2) qurilgan yoki joyi xavfli
  bo'lgan yozuv o'tkazib yuboriladi; (3) birinchi navbatdagi yozuv quriladi — **bo'sh quruvchi va to'liq pul**
  bo'lsa, aks holda bu safar hech narsa. "Joy xavfsiz" — atrofida ko'rinib turgan muhim dushman yo'q (yig'uvchi
  va quruvchi hisob emas). Yo'q qilingan bino **30 s** dan keyin qayta quriladi. Quruvchi yo'q bo'lsa — navbat
  boshiga quruvchi qo'yiladi. Eng yaqin bo'sh quruvchi tanlanadi. [T]
- **Bizda:** aynan shunday: `AI.BUILD_PASS_SECONDS` 2, `AI.REBUILD_DELAY_SECONDS` 30, `AI.SAFE_RADIUS` 10 plitka (kontrakt §8.4).
  Bo'sh quruvchi, xavf bo'lmasa, joni `AI.REPAIR_BELOW` (0,6) dan tushgan bitgan binoni tuzatadi (2026-12-20, A-13);
  AI bino sotmaydi (Generals skirmish AI ham sotmaydi — qaror). **Sur'at puldan** (2026-12-20, manba-kod A-8; Generals'da
  "build pace"): pul `AI.PACE.POOR_MONEY` (300) dan kam — o'ylash oralig'i va navbat ×0,5; `WEALTHY_MONEY` (2 000) dan
  ko'p — ×2. Pul bonusi emas, faqat qaror tezligi.
- **Holat:** ✅ Q1 (quruvchisiz — BUILD to'g'ridan-to'g'ri, `AIController.buildPass`); Q2 — quruvchi bilan.

### 3-band. Iqtisod
- **Generals'da:** har ta'minot markazi qurilgach, AI kerakli yig'uvchi sonini yozib qo'yadi: **2 (+1 bepul)** —
  hamma qiyinlikda bir xil; yetmaganini navbat boshiga qo'yadi. Markaz faqat yonida zaxirasi bor ombor bo'lsa
  hisoblanadi. Kengayish: o'z bazasiga eng yaqin, zaxirasi yetarli, yonida o'z markazi yo'q va **dushmanga
  aniq yaqinroq bo'lmagan** ombor (rad: 0,4 × o'z masofasi² > 0,6 × dushman masofasi²). Yig'uvchi yoki quruvchi
  urilsa "iqtisodim hujumda" deb eslab qoladi va jamoani markaz qo'riqlashiga yuboradi. [T]
- **Bizda:** aynan shu qoidalar (`AI.COLLECTORS_PER_CENTER` 2, Q2). Q1 da: quduqlarni egallash (eng yaqin, dushmanga
  yaqinroq bo'lmagani — xuddi shu formula bilan).
- **Holat:** ✅ quduq egallash Q1 (`AIController.captureWells`); ✅ ombor va yig'uvchi Q2 (`expand`, `tooRisky`, `produceWorkers`: markaz × `COLLECTORS_PER_CENTER`), 2026-12-20 (A-9) test bilan tasdiqlandi.

### 4-band. Jamoalar, to'lqinlar va yo'llar
- **Generals'da:** jamoa shabloni: tarkib (min/max), ustuvorlik, shart. Jamoa quriladi, agar: sharti rost, nusxalari
  maksimumdan kam, kerakli zavodlar bor va pul jamoa narxining kamida 10% i. Avval atrofdagi (≈ 17 plitka) mos
  birliklar jalb qilinadi, yetmagani chiqariladi. Tayyor jamoa yig'ilish nuqtasida hamma bo'sh bo'lguncha yoki
  **60 s** kutadi, keyin ishga tushadi. Hujum **to'lqinlar** bilan: keyingi to'lqin kattaroq va kuchliroq
  (oson — 3, o'rta — 4, qiyin — 5 to'lqingacha [Y]). Hujum yo'li: dushman bazasining **markaz / qanot / orqa
  eshik** yo'lidan biri; jamoa yo'l boshida to'planib, birga kiradi. [T]
- **Bizda:** xuddi shunday: jamoa = `{units: {...}, minSize, priority}`; to'planish va kirish — `view.approaches`
  (05, 8-band). Ketma-ket to'lqinlar **har xil yo'l**dan (bir xil yo'lni takrorlash — ma'lum zaif tomon, 10-band).
  `AI.TEAM_WAIT_SECONDS` 60 (Q2).
- **Holat:** 🟡 Q2 (`oqituvchi/q2-ai`) ✅: to'lqinlar — har to'lqin chegarasi `attackWhenArmyValue × (1 + AI.WAVE_GROWTH × n)`,
  `AI.WAVE_MAX` (3/4/5) to'lqindan keyin o'smaydi; yo'l navbat bilan: markaz → qanot → orqa eshik; qo'shin yo'l boshida
  (`gather`) to'planadi, hamma yig'ilsa yoki `AI.TEAM_WAIT_SECONDS` (60) o'tsa birga kirish nuqtasiga hujum qiladi, kirgach —
  shtab yoki eng yaqin bino (arvohi ham). Bazaga xavf bo'lsa to'planish bekor. `RETREAT_RATIO` dan tushsa — orqaga, keyingi
  to'lqin. ✅ Q6 (2026-12-20, A-10): jamoa shablonlari `aiPersonality.teams = [{units: {tur: soni}}]` — to'lqin raqami bo'yicha navbatma-navbat, qo'shin shu nisbatda chiqariladi (oldinda ketgan tur orqadagini kutadi; shablonda yo'q tur chiqarilmaydi); zona bermasa — `preferredUnits` aylanmasi. `minSize/priority/onSuccess/onFail` va atrofdagi birliklarni jalb qilish — hozircha yo'q (to'lqin chegarasi `attackWhenArmyValue` shu vazifani bajaradi).

### 5-band. Dushman tanlash
- **Generals'da:** dushman har **5 s** qayta baholanadi, lekin faqat joriy dushmanning birliklari yoki ishlab
  chiqaruvchi binosi qolmaganda almashtiriladi. Tanlov: bazalar orasidagi masofa (yaqini); birligi yoki zavodi
  yo'q dushman oxiriga; boshqa AI allaqachon hujum qilayotgan dushmanga jarima (≈ 17 plitka qo'shiladi) — AI'lar
  bitta odamga birdan yopirilmasin. [T]
- **Bizda:** aynan shu qoida. Bazaning joyi tumandan ma'lum (xarita ochiq, 05, 9-band), dushman binolari esa
  razvedkadan keyin.
- **Holat:** ✅ Q1 (`AIController.chooseEnemy`).

### 6-band. Nishon tanlash va qiyinlik
- **Generals'da:** birlik nishoni: `ustuvorlik jadvali − masofa / 100` (kamida 1), eng kattasi; ahamiyatsiz
  binolar e'tiborsiz. Jamoa dushman guruhiga hujum qilganda: **oson** — har kim tasodifiy a'zoga, **o'rta** —
  eng yaqiniga, **qiyin** — hammasi bitta nishonga (jamlangan o'q). AI texnikasi piyodani ataylab ezadi. AI birligi
  hujumchini ~20 katakdan uzoq quvmaydi. **Qiyinlik pul, jon yoki zarar bonusi bermaydi** — farq faqat qaysi
  jamoalar, to'lqinlar va nishon usuli ishlashida. [T]
- **Bizda:** `difficulty`: `easy` — tasodifiy nishon (AI o'z urug'li `Rng` i), kam jamoa, 3 to'lqin; `normal` — eng
  yaqin, 4 to'lqin; `hard` — jamlangan o'q, 5 to'lqin. Hech qaysi darajada pul/jon/zarar bonusi yo'q. Farq yana
  sezgirlikda (2026-12-20, manba-kod A-7): AI birligi avto-nishonni `AI.ACQUIRE_FACTOR` (1,0 / 1,2 / 1,5) baravar
  kengroq sezadi (02, 4-band) — Generals'dagi "ko'rish radiusining 1,1 baravari" kabi.
- **Holat:** ✅ Q1 nishon usuli (`AIController.engage`); ✅ Q2 to'lqinlar; ✅ sezgirlik (Q6).

### 7-band. General kuchlari va strategik qurol
- **Generals'da:** har fraksiyada 2 ta tartiblangan kuch ro'yxati (7 tadan); AI birinchi ochkoda bittasini tasodifan
  tanlaydi va keyin shu tartibda sotib oladi. Ishlatish: dushman binolari hududini (10×10 gacha nuqta) tekshirib,
  har nuqta atrofidagi dushman obyektlari **narxini** yig'adi (markazda vazn 1, chetda 0,5) va **eng qimmat**
  nuqtaga uradi; uchayotgan samolyotlar hisob emas. Mina kuchi — o'z bazasining kirishlaridan biriga. Strategik
  qurol — shablondagi oddiy bino. [T]
- **Bizda:** `config.aiPersonality.powerOrder` — sotib olish tartibi (03, 6-band); zarba kuchlari va strategik qurol
  — "eng qimmat nuqta" qoidasi bilan (faqat ko'rinayotgan yoki arvohi bor dushman obyektlari, 02, 12-band).
  Hozirgi qobiliyat (Q) uchun ham shu qoida.
- **Holat:** 🟡 qobiliyat ✅ Q1 (`AIController.useAbility`); kuchlar ✅ Q4 (2026-12-20): standart AI ochko bo'lganda
  `powerOrder` (yo'q bo'lsa `DEFAULT_AI.POWER_ORDER`: maxsus birlik → davlat kuchi → tayyorgarlik → zarba → desant →
  ta'mir → razvedka → og'ir zarba) bo'yicha sotib oladi va ishlatadi (`usePowers`: zarba — eng zich dushman to'plami,
  og'ir zarba — strategik qurol/shtab, desant — bazaga xavf yoki hujumdagi dushman binosi, ta'mir — joni yarmidan
  tushgan bino, razvedka — to'planishda dushman bazasi). Zona AI'si o'zi sotib olmasa — `createAI` o'rami standart
  tartibda sotib oladi; sotib olinmagan kuch buyrug'i jim tashlanadi. "Eng qimmat nuqta" ✅ (2026-12-20, A-12):
  `AIController.richestPoint` — nomzod har ko'rinayotgan dushman obyekti va arvoh bino, ball = radiusdagi narx × vazn
  (markazda 1, chetda 0,5), havodagi birlik hisob emas, dushman strategik quroli ×3 (`AI.VALUE_TARGET`); strategik
  qurol, zarba kuchlari va `airStrike` shu nuqtaga; `freeze` — eng zich to'plamga.

### 8-band. Mudofaa joylash
- **Generals'da:** mudofaa binolari baza markazi atrofidagi **aylana** ustida (radius = baza radiusi + qo'shimcha).
  "Old" mudofaa markaz yo'li yo'nalishidan boshlanadi va chap/o'ngga navbatma-navbat qo'yiladi (1 — o'rtada,
  2 — chapda, 3 — o'ngda, ...); "yon" mudofaa qanot va orqa eshik yo'nalishlarida navbatma-navbat. Erta
  ortiqcha mudofaa — xato (11-band). [T]
- **Bizda:** minoralar tepalik kirishlari yo'nalishida, shu tartibda; birinchisi — markaz (diagonal) kirishga. Zona
  `base.js` bergan minoralar o'z joyida; jami `AI.DEFENSE_TOWERS` (3) ga yetmasa qolgani avtomatik: shtab markazidan
  `DEFENSE_RING_TILES` (8) radiusdagi aylanada, `approaches` center → side1 → side2 tomonga (mavjud minoralar soni
  yo'nalishni tanlaydi), nuqta band bo'lsa `DEFENSE_SEARCH_TILES` (4) ichida eng yaqin bo'sh joy. Erta ortiqcha mudofaa yo'q:
  minoralar ishlab chiqarish binolaridan keyin rejada.
- **Holat:** ✅ base.js minoralari (zona); ✅ Q5 avtomatik aylana (2026-12-20, `AIController.defenseSpot`, manba-kod A-11).

### 9-band. Ochilish (birinchi daqiqalar)
- **Generals'da (strategiya qo'llanmalari):** hamma ochilishlar bir naqshda: **energiya birinchi** (kerak bo'lsa),
  darhol **ikkinchi quruvchi**, ochilishda **2 ta ombor** ishga tushadi, har biriga aynan to'yinadigan yig'uvchi
  soni, keyin matchga qarab 1–2 ishlab chiqaruvchi bino. Farqi — erta bosim yoki kech daromad tanlovi. [T, fikr]
- **Bizda (Q2 dan):** stansiya → 2-quruvchi → ta'minot markazi (bepul yig'uvchi + 1) → kazarma → kengayish ombori
  → zavod. Q1 da: kazarma → minora → zavod → quduqlar.
- **Holat:** ✅ Q2 (`oqituvchi/q2-ai`): standart AI stansiya → 2-quruvchi → ta'minot markazi → kazarma → … tartibda quradi;
  navbatdagi binoning talabi qurilayotgan bo'lsa, keyingisiga o'tmay pulni shunga saqlaydi. Tartibning o'zi — `base.js`.

### 10-band. Ma'lum zaif tomonlar (takrorlamang)
- **Generals'da (o'yinchilar kuzatuvi):** standart AI bir xil yo'llarni takrorlaydi, o'rtacha baza quradi, uzoq vaqt
  **pulni sarflamay** o'tiradi; birinchi to'lqin faqat texnika — arzon tankka qarshi piyoda uni to'xtatadi. [Y]
- **Bizda:** AI pul `AI.MONEY_FLOAT` (400) dan oshsa, albatta biror narsa quradi yoki chiqaradi; to'lqinlar yo'li
  almashadi; birinchi to'lqin aralash.
- **Holat:** ✅ Q1: pul `MONEY_FLOAT` dan oshsa navbat to'liq to'ldiriladi; qo'shin aralash (aylanma tur). To'lqin yo'llari ⏳ Q2.

### 11-band. Taktika tamoyillari (AI va o'yinchi uchun)
Generals strategiya qo'llanmalaridan (o'yinchilar fikri, lekin hammasida takrorlanadi):
1. **Iqtisod:** yig'uvchi to'yinish sonidan oshmasin; yig'uvchini birinchi himoya qil; **pul to'plab o'tirma**;
   o'yin oxiriga ikkilamchi daromad tayyorla.
2. **Razvedka va xarita nazorati:** resurslar, pana binolar va oldingi nuqtalarni ushlab turish — doimiy maqsad;
   razvedka to'g'ri qurilishni tanlash va dushmanning oldinga qo'ygan binosini erta topish uchun.
3. **Ta'qib (harassment):** armiyaga emas, **iqtisodga** — yig'uvchi, quruvchi, ta'minot markazi, zavod; tez
   birliklar bilan, urib-qochib, butun o'yin davomida.
4. **Armiya tarkibi:** har sinfning arzon javobi bor, lekin javoblar "yumshoq" — ko'p son o'z javobini ham yengadi.
   Asosiy juftlik (piyodani o'ldiradigan + texnika va binoni o'ldiradigan) va dushman ko'paytirayotgan narsaga javob.
5. **Boshqaruv:** jamlangan o'q (ortiqchasiz), hamma birdan jangga kirsin, shikastlanganni ta'mirga qaytar,
   **tajribali birliklarni asra**, relyef va binolardan foydalan, splash'ga qarshi tarqal.
6. **Baza joylashuvi:** muhim binolarni bitta zarba ikkitasini o'ldirmaydigan masofada joylash; iqtisod va zavodlarni
   ajrat; erta ortiqcha mudofaa qurma; energiyani himoya qil va darhol tikla; yo'qotiladigan binoni **sot** (50%).
7. **Texnologiya va kuchlar:** reja bilan mos birlik ochish, keyin zarba kuchlarini dushman iqtisodiga.
   Strategik qurolga javob: tarqal, qurolni yo'q qil, halok bo'ladigan binoni sot.
8. **Yangi boshlovchi xatolari:** yig'uvchi juda ko'p/kam, pul to'plash, kech daromad yo'q; bir xil birlik; binolar
   to'p-to'p; erta mudofaa; guruhlarsiz boshqaruv; chekinmaslik.

AI personality (`config.aiPersonality`) shu tamoyillarning **qaysi biriga ko'proq** urg'u berishini tanlaydi
(`aggression`, `expandPriority`, `preferredUnits`, `attackWhenArmyValue`, Q4 dan `powerOrder`), qoidalarni emas.
