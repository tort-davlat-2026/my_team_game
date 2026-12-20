# 05 — Xarita qurish qoidalari

Egasi: o'qituvchi (`src/xarita/xarita.js`, `MapGen` ning relyef qismi, `RelyefRenderer`, `FogRenderer`). O'quvchilar
o'qiydi: o'z bazasi va AI'si xaritaga qanday tayanishini bilish uchun. Band shakli — [README](README.md).

**Bobning g'oyasi (Generals'da):** xarita adolatli bo'lishi uchun **simmetrik bo'lishi shart emas** — har o'rin
**kuch va resurs jihatidan teng** bo'lishi kerak. Bazaga bir nechta yo'l, o'rtada ko'p ochiq maydon, resurs
hammaga bir xil masofada. Bizda soddalik uchun xarita 4 tomonga aks ettiriladi (simmetriya — tenglikning eng oson yo'li).

**Miqyos:** Generals'da 1 katak = 10 birlik. Tank masofasi Generals'da 15 katak, bizda 5 plitka — shuning uchun
**1 plitka ≈ 3 katak**. Quyidagi "Bizda" raqamlari shu nisbat bilan.

---

### 1-band. Xarita anatomiyasi
- **Generals'da:** xarita — to'rtburchak balandlik to'ri. Tavsiya: 2 o'yinchiga ~250×250 katak, 8 ga ~450×450.
  Har o'yinchi nomlangan boshlanish nuqtasida **bitta shtab + bitta quruvchi** bilan paydo bo'ladi. [T]
- **Bizda:** 256×256 plitka (≈ 768 katak — Generals'ning 8 o'yinchilik xaritasidan ham katta; o'qituvchi qarori
  2026-12-17: davlatlar bir-birini tez topmasin, razvedka muhim). 5 zona, har birida shtab joyi `base.js` dan.
  To'rt davlat burchaklarda. Germaniya shimolda, (70, 6) dan boshlanadigan 24x24 zonada.
  Uning uy qudug'i, uchta ombori va kirish yo'llari alohida. 16 ta neytral quduq va 5 ta uy
  qudug'i bor. Kichik xaritalarda `fifthBase: false` bilan to'rt burchakli rejim ishlaydi.
  Xarita chekkasi ko'rinmaydi: tashqarisi o'rmonli yer (faqat bezak, u yerga borilmaydi).
  Bazalar **devorsiz** boshlanadi (`baseWalls: false`): Generals'da tayyor devor yo'q, devorni o'yinchi o'zi quradi.
  Zona atrofida **qoya halqasi yo'q** (`plateau: false`, o'qituvchi qarori 2026-12-17): baza har tomondan ochiq.
- **Holat:** ✅ (`mapTiles: 256`, `baseWalls: false`, `plateau: false`).

### 1a-band. Daryolar va ko'priklar (o'qituvchi qarori 2026-12-17)
- **Generals'da:** suv to'siq; ko'priklar — tor o'tish joylari, ularni ushlash taktik ahamiyatga ega. [T]
  Generals'da dengiz floti yo'q — kemalar **bizning qo'shimchamiz** (o'qituvchi qarori), 01-iqtisod 19-band.
- **Bizda:** xarita o'rtasidan xoch shaklida ikki **keng daryo** (`riverWidth` 16 plitka, egri-bugri) o'tadi va
  davlatlarni ajratadi. Har daryo yarmida `bridges` ta ko'prik (`TERRAIN.BRIDGE`): quruqlik birligi faqat ko'prikdan
  o'tadi, kema ko'prik ostidan suzadi. Ko'prik ustiga bino qurilmaydi. Daryo xarita chetidan tashqariga davom etadi
  (faqat ko'rinish). Xarita doim simmetrik.
- **Holat:** ✅ (`riverWidth: 16`, `bridges: 2`).

### 2-band. Baza maydoni
- **Generals'da:** boshlanish joyida **tekislangan, quriladigan maydon ≈ 5×5 shtab** (taxminan 60×70 katak); qurilish
  radiusi yo'q, kengayishni faqat relyef (qoya, suv) cheklaydi. Baza orqasida ham joy bo'lsin. [T]
- **Bizda:** zona 24×24 plitka (≈ 72 katak — mos) tepalikda, qoya halqasigacha `cliffDistance` 5 plitka bo'sh;
  zona burchakdan `zoneOffset` 6 plitka ichkarida (orqada joy). Zona chizig'i chizilmaydi (`zoneBorders: false`).
- **Holat:** ✅.

### 3-band. Resurslar: ta'minot omborlari
- **Generals'da:** EA qoidasi: **har o'yinchiga 40 000–60 000** ta'minot (odatda 30 000 lik 2 ta ombor), hammaga
  **teng miqdorda va teng masofada**. Rasmiy xaritalarda eng yaqin ombor boshlanish nuqtasidan ~52 katak (37–60),
  ikkinchisi ~93 katak (70–125) uzoqda — ikkinchisi "kengayish" joyi. Ombor hech qachon dushmanga yaqinroq
  bo'lmasin. Zaxira tiklanmaydi. [T]
- **Bizda (Q2):** har davlatga: **uy ombori** — tepalik ichida, shtab joyidan ~17 plitka (8 000); **kengayish ombori**
  — tepalikdan tashqarida, ~31 plitka (8 000); markazga yaqin 1–2 **kichik uyum** (1 000–3 000). Jami ≈ 10 000–15 000
  (Generals ÷ 4). Hozirgi `homeWell` (uy qudug'i) uy omboriga almashtiriladi; quduqlar 6-banddagi neytral binolar bo'lib qoladi.
- **Holat:** ⏳ Q2 (`xarita.js`: `homeSupply`, `expansionSupply`, `supplyPiles`; `MapGen` — `world.supplies`).

### 4-band. Kirish yo'llari va tor joylar
- **Generals'da (rasmiy xarita qo'llanmasi):** har bazaga **kamida 3 ta kirish** (2 ta to'g'ri, 1 ta aylanma);
  hech bir kirish yoki tor joy **5 tank uzunligidan** (≈ 13–15 katak) tor emas; har bazada **ko'pi bilan bitta** tor
  joy; baza faqat ko'prik orqali ulanmasin; bazalar orasida ko'p ochiq, talashiladigan maydon. [T]
- **Bizda:** 3 kirish (`ramps: 3`: ikki yon — "to'g'ri", diagonal — markazga). Kenglik **kamida 5 plitka** (`rampWidth: 5`)
  (≈ 15 katak). Ko'prik yo'q.
- **Holat:** ✅

### 5-band. Fuqaro binolari (garnizon va pana)
- **Generals'da:** deyarli har fuqaro binosiga 10 tagacha piyoda kiradi; qo'llanma ularni "kichik kuch katta kuchni
  to'xtatadigan" vosita deydi, tor joylar yoniga qo'yiladi. Ular buziladi; 35% jondan pastda garnizon chiqariladi. [T]
- **Bizda:** markaz atrofidagi xarobalar (`ruins`, xarita.js) — o'tib bo'lmaydigan pana ✅ va **garnizon binosi**
  (02, 8-band): `world.ruins` ro'yxati, hammasi kiriladigan, xarita to'rt burchakka aks ettiriladi (adolat).
- **Holat:** ✅ pana; ✅ Q5 garnizon (2026-12-20).

### 6-band. Neytral texno-binolar
- **Generals'da:** egasiz, piyoda egallaydigan binolar; foydasi butun o'yinchiga: **neft qudug'i** (+1 000 bir marta,
  har 12 s +200), neftni qayta ishlash zavodi (texnika 10% arzon), shifoxona (hamma piyoda 2 jon/s tuzaladi),
  ta'mirxona, bepul tank chiqaruvchi bino, egallanadigan to'p. Rasmiy xaritalarda ular uy resursidan ~2 baravar
  uzoqda — talashish uchun. [T]
- **Bizda:** **neft quduqlari** (`wellsPerQuadrant: 3`, zonadan ≥ 8 plitka) ✅ — eng muhim texno-bino. Q5
  (ixtiyoriy): shifoxona va ta'mirxona (har chorakda 1 tadan, markazga yaqin).
- **Holat:** ✅ quduqlar; ⏳ Q5 boshqalari.

### 7-band. Relyef
- **Generals'da:** balandlik to'ri; qiyalik ~45° dan oshsa — o'tib bo'lmaydigan qoya; suvga tegib turgan katak —
  suv; bino uchun maydon tekis bo'lishi kerak; ko'priklar buziladi va tuzatiladi, lekin hech qachon yagona yo'l
  bo'lmasin. Ob-havo va kun vaqti faqat **bezak** (o'yinga ta'siri yo'q). [T]
- **Bizda:** `TERRAIN`: o't (yuriladi va quriladi), suv, o'rmon, qoya, xaroba (o'tib bo'lmaydi). Balandlik yo'q —
  tepalik qoya halqasi bilan ifodalanadi. Bulutlar — faqat bezak ✅.
- **Holat:** ✅.

### 8-band. AI uchun xarita belgilari
- **Generals'da:** skirmish AI uchun xaritada: har baza atrofida **ichki** (AI quradigan joy) va **tashqi**
  (yaqinlashayotgan dushmanni sezadigan halqa) hudud; bazalar orasidagi hamma joy — bitta **jang hududi**; har
  bazaga **3 ta nomlangan yo'l**: **markaz** (eng to'g'ri), **qanot** (yondan), **orqa eshik** (boshqa tomondan yoki
  orqadan) — ular jang hududidan boshlanib, ichki hudud ichida tugaydi. AI hujumchilari yo'l boshida to'planib,
  keyin kiradi. [T]
- **Bizda:** ichki hudud = zona; tashqi hudud = tepalik (qoya halqasigacha); 3 kirish = 3 yo'l.
  `MapGen` har davlat uchun `world.approaches[id] = {center, flank, backdoor}` beradi: har biri — kirish
  oldidagi to'planish nuqtasi va kirishning o'zi (plitka). `center` — diagonal kirish, `flank`/`backdoor` — yon
  kirishlar (hujumchiga yaqinrog'i flank).
- **Holat:** ✅ Q2 (`oqituvchi/q2-ai`). `MapGen` chorakdan 4 burchakka aks ettiradi; `world.approaches[id] = {center, side1, side2}`,
  har biri `{entry, gather}` (plitka, o'tiladigan joyga surilgan, burchaklar uchun simmetrik, Germaniya uchun sharqqa surilgan). Qaysi yon kirish "qanot",
  qaysisi "orqa eshik" — hujumchiga bog'liq, uni AI hisoblaydi (`routesTo`: o'z bazasiga yaqin yon kirish — qanot).
  To'planish nuqtasi qoyadan `MAPGEN.APPROACH_GATHER_OUT` (8) plitka tashqarida. `view.approaches` (faqat o'qish).

### 9-band. Xarita boshida ochiqmi
- **Generals'da:** onlayn/skirmish sozlamasida qora qatlam o'chiq: o'yin boshida butun xarita bir marta ochiladi va
  **tumanga** o'tadi — relyef ko'rinadi, dushman ko'rinmaydi. [T]
- **Bizda:** `xarita.js` da `startExplored: true` — butun xarita boshidan `FOG.EXPLORED`. Razvedka baribir kerak:
  dushman birliklari va binolari faqat ko'ringanda chiziladi.
- **Holat:** ✅ (`startExplored`, `FOG.START_EXPLORED`; o'chirish — `startExplored: false`).

### 10-band. Cheklovlar va unumdorlik
- **Generals'da:** qo'llanma byudjeti: o'yinchiga ~100 obyekt, "o'rmon"ga 40 daraxt, 6 ta sayr qiluvchi fuqaro;
  muharrir 3 000 obyektda ogohlantiradi. [T]
- **Bizda:** obyektlar soni brauzerda 30 FPS talabiga bo'ysunadi (TZ). Xarita o'zgarsa: `npm run xarita` va `npm test`.
- **Holat:** ✅.

### 11-band. Xarita o'zgarsa o'quvchilar nima qiladi
- Kodda `MAP_TILES`, `BASE_SIZE`, `ZONE_OFFSET` qotirilmaydi; zona joyi faqat `grid.baseOrigin(id)` va `localToMap` dan.
- Bazangiz zonaga sig'masa (`npm run xarita` ko'rsatadi) — o'z `base.js` ingizni moslang.
- Yangi xarita obyekti (ombor, yo'l belgilari) kontraktga kirgach — `getView` orqali o'qiladi.
