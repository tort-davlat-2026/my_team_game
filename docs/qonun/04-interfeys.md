# 04 — Interfeys: boshqaruv, ekran, belgilar, xabarlar

Yadroda: Claude (o'qituvchi sessiyasi) va interfeys fayllari egalari. Zonada (har kim o'zi): `drawBuilding`, `drawUnit`,
`drawDecor` rasmlari. Band shakli — [README](README.md).

**Bobning g'oyasi (Generals'da):** ekran — bitta pastki "buyruq paneli", u **tanlangan narsaga qarab** o'zgaradi.
Ma'lumot kam va kerakli paytda ko'rsatiladi: jon chizig'i faqat tanlanganda, ovozli xabar faqat xavf, yo'qotish va
pul haqida. "Bosganda nima bo'ladi?" degan savolga javobni **kursor** beradi.

**Ko'chirma emas:** quyidagilar — *funksional qoidalar* (nima, qachon, qayerda). Rang, shakl, shrift, ikonka, ovoz
— o'zimizniki: o'yinning yagona dizayn kutubxonasi (ochiq litsenziyali CC0/CC-BY material, Generals'dan hech narsa
yo'q), qoidalari — skill `.claude/skills/oyin-dizayni`.

---

### 1-band. Ekran hududlari
- **Generals'da:** pastda buyruq paneli: chapda **radar** (minimap), o'rtada ikki qator **buyruq tugmalari**
  (tanlangan obyektning imkoniyatlari), o'ngda tanlangan obyekt **portreti va joni** yoki **ishlab chiqarish
  navbati**; panelning yuqori chetida **pul** va ingichka **energiya chizig'i**; o'ng-yuqori burchakda general
  kuchlari tugmasi (Zero Hour'da yon panelda kuch tugmalari). Strategik qurol taymerlari — jang maydonining
  o'ng-yuqorisida, egasining rangida. [T]
- **Bizda:** pastki panel (BuildMenu) — **kontekstli**: quruvchi tanlansa — binolar; kazarma/zavod — birliklar,
  yaxshilashlar va navbat; shtab — quruvchi va general kuchlari; hech narsa tanlanmasa — bo'sh yoki maslahat.
  Minimap — chap-pastda. HUD: pul, energiya chizig'i (`ishlab chiqarilgan / iste'mol`, kamomadda qizil),
  unvon yulduzlari va bo'sh ochko soni, strategik qurol taymerlari o'ng-yuqorida.
- **Pastki buyruq paneli hamma davlatga (Sardor #74, Salohiddin #79; o'qituvchi qarori 2026-12-19):** chapda taktik
  xarita, tepada resurslar qatori (pul, energiya, birlik soni/limit, quduq, ochko, qobiliyat, vaqt), o'rtada bo'limlar
  va **rasmli kartalar** (binolar, birliklar, tadqiqot; "Havo" va "PVO · Suv" bo'limlari), o'ngda tanlangan obyekt
  **portreti**, joni (yashil → sariq → qizil), zirhi, zarari, masofasi, buyrug'i; bir nechta tanlansa — tur bo'yicha
  sonlari; ostida **1…0 guruh tugmalari** (chap — tanlash, o'ng — saqlash; klaviaturada Shift+raqam) va "Ta'mir",
  "Sotish". Portret o'yindagi 3D modeldan chiziladi (dizayn kutubxonasi + `zona.skin`), haqiqiy texnika fotosi
  va nomi yo'q. Hech narsa tanlanmasa — davlat emblemi (`config.emblem`, Britaniyada toj).
- **Holat:** ✅ panel hamma davlatda; energiya ✅; unvon, taymerlar ✅ Q4.

### 2-band. Sichqoncha
- **Generals'da:** standart sxema — chap tugma tanlaydi va buyruq beradi, o'ng tugma bekor qiladi, o'ng tugmani
  bosib sudrash xaritani suradi. Sozlamada "muqobil sxema": buyruq **o'ng** tugmada (boshqa RTS'lardagidek). Chap
  sudrash — ramka; ikki marta bosish — ekrandagi shu turdagi hamma (Alt bilan — butun xaritadagi); Shift —
  qo'shish/olib tashlash. [T]
- **Bizda:** **muqobil sxema** (o'ng tugma — buyruq) ✅ (kontrakt §10). O'ng tugmani bosib sudrash — kamera ✅
  (buyruq tugma qo'yib yuborilganda, sudralmagan bo'lsa beriladi). Qo'shiladi: Alt + ikki marta bosish — butun xaritadagi shu tur.
- **Holat:** ✅ asosiy; ⏳ Q2 qo'shimchalar.

### 3-band. Klaviatura
- **Generals'da:** Ctrl+raqam — guruh yaratish; raqam — guruhni tanlash (tez ikki marta — kamera guruhga);
  Shift+raqam — guruhni tanlovga qo'shish; **Q** — hamma jangovar birliklar (quruvchi va yig'uvchisiz); **E** —
  tanlangan turdagi hamma; **H** — kamera shtabga; **Space** — so'nggi xabar joyiga; **S** — to'xtash;
  **X** — tarqalish; **A** — hujum bilan yurish; **G** — qo'riqlash; Ctrl bosib turish — majburiy otish; Alt bosib
  turish — yo'l nuqtalari; Ctrl+F1..F8 — kamera xatcho'pi. Panel tugmalari harfini o'z yozuvida ko'rsatadi. [T]
- **Bizda:** brauzer va kamera (WASD) sababli ba'zi tugmalar boshqacha. Yagona jadval:

  | Vazifa | Generals | Bizda | Holat |
  | --- | --- | --- | --- |
  | Guruh saqlash / tanlash | Ctrl+raqam / raqam | **Shift+raqam** / raqam (tez ikki marta — kamera) | ✅ |
  | Hujum bilan yurish | A | **F** + chap | ✅ |
  | To'xtash | S | **X** | ✅ |
  | Qobiliyat / general kuchi | panel | **Q** | ✅ |
  | General kuchlari menyusi (sotib olish, nishonlash) | yon panel | **Z**, ESC — bekor | ✅ Q4 |
  | Kamera | strelkalar, chet | **WASD**, chet, g'ildirak | ✅ |
  | Pauza, tezlik | — | Space, `,` `.` | ✅ |
  | Kamera shtabga | H | **H** | ⏳ Q2 |
  | Tanlangan turdagi hamma | E | **E** | ⏳ Q2 |
  | Hamma jangovar birliklar | Q | **T** | ⏳ Q2 |
  | So'nggi xabar joyiga | Space | **V** | ⏳ Q2 |
  | Qo'riqlash | G | **G + chap** | ✅ |
  | Majburiy otish | Ctrl bosib | **Alt** bosib + o'ng | ✅ |
  | Egallash | — | **Y** tadqiqot, piyoda bilan quduqqa o'ng tugma; dushman binosiga **C** + o'ng tugma | ✅ |
  | Yo'l nuqtalari | Alt bosib | **Shift** + o'ng (navbatga qo'shish) | ✅ |
  | Binoni sotish / ta'mir | panel | panel tugmasi | ⏳ Q2 |

  Panel tugmasidagi harf — uning tugmasi (yozuvda ajratib ko'rsatiladi). Yangi tugma faqat kontrakt §10 jadvali orqali.
- **Farq:** Ctrl+raqam brauzer tabini almashtiradi; A/S — kamera.

### 4-band. Kamera
- **Generals'da:** chetga surish, o'ng-sudrash, g'ildirak bilan zoom, burish (o'rta tugma), bir bosishda standart
  holatga qaytarish; qiyalik o'zgarmaydi. [T]
- **Bizda:** 3D (Three.js) qiya kamera: chet, WASD, o'ng tugma bilan sudrash, g'ildirak (0,5–4) ✅; **V** — tanlangan bino/texnikani katta oynada aylantirib ko'rish ✅; **burish** — o'rta tugma bilan sudrash yoki Z / C,
  **R** (Home) — standart holat (shimol yuqorida) ✅; qiyalik o'zgarmaydi. Minimapni bosish — kamera o'sha joyga ✅.
  `?view=2d` yoki WebGL yo'q bo'lsa — eski 2D ko'rinish (burishsiz).
- **Holat:** ✅.

### 5-band. Binoni joylash
- **Generals'da:** quruvchi panelidan bino tanlanadi; binoning **"arvoh" nusxasi** kursorga ergashadi; joy
  noqonuniy bo'lsa arvoh **qizil**. Bosib qo'yib yuborilganda quriladi; noqonuniy joyda — **aniq sabab** yoziladi
  ("avval razvedka qiling", "joy band" va h.k.). Joylash rejimidan chiqish — bekor qilish. [T]
- **Bizda:** xuddi shunday: arvoh to'rtburchak, qonuniy — davlat rangida yarim shaffof, noqonuniy — qizil;
  rad sababi (`REJECT` dan) o'zbekcha matn bilan. Esc — bekor ✅.
- **Holat:** 🟡 ⏳ Q2 (quruvchi bilan).

### 6-band. Ishlab chiqarish ko'rinishi
- **Generals'da:** jarayon tugma ustida **"soat" ko'rinishida** (aylanma qorong'i to'ldirish, foiz yozilmaydi). Shu
  "soat" general kuchining qayta tiklanishini ham ko'rsatadi. Navbat — 9 ta alohida ikonka; ikonkani bosish **o'sha**
  birlikni bekor qiladi. Tugma 5 holatda: yashirin, cheklangan (talab bajarilmagan), tayyor emas, pul yetmaydi,
  faol. Qurilayotgan bino ustida foiz yozuvi va **ko'k–moviy** chiziq. Rad etilgan buyruq — matn (pul yetmasa —
  ovoz ham). Tanlangan binoning yig'ilish nuqtasi bayroqcha bilan ko'rinadi. [T]
- **Bizda:** xuddi shunday (o'z rasmimiz bilan). `commandRejected` → HUD xabar lentasida matn.
- **Holat:** 🟡 navbat ✅; yig'ilish nuqtasi bayroqchasi ✅ (2026-12-20: bino tanlanganda o'ng tugma); "soat", 5 holat,
  bekor qilish ikonkasi ⏳ Q2.

### 7-band. Birlik belgilari
- **Generals'da:** [T]
  - **Jon chizig'i** faqat tanlanganda yoki kursor ostida. Rangi uzluksiz: 100% yashil → 50% sariq → 0% qizil;
    og'ir shikastda qizilga, butun holatda yashilga suriladi. Qurilayotgan yoki o'chirilgan obyekt — ko'k–moviy chiziq.
  - **Daraja belgisi** (tajribali, saralangan, qahramon) — hammaga ko'rinadi; oddiyda belgi yo'q.
  - Garnizon/yo'lovchi va o'q belgilari — faqat egasiga.
  - Tanlanganda qisqa oq "chaqnash"; yurish buyrug'i joyida qisqa belgi; bino ortidagi birlik xira ko'rinadi.
  - **Kursor** — asosiy ko'rsatkich: yurish, hujum, hujum bilan yurish, masofadan tashqari, majburiy otish, kirish,
    egallash, ta'mir, mumkin emas va h.k. (~36 ta). Doiraviy kuchlar yerda **radius doirasi** bilan.
- **Bizda:** xuddi shunday. Kursor — kamida: oddiy, tanlash, yurish, hujum, mumkin emas, joylash, kuch radiusi.
- **Holat:** 🟡 tanlash halqasi, buyruq belgisi ✅; jon chizig'i qoidasi, rang gradienti ⏳ Q2; daraja ✅; kursorlar ✅ Q3. V ni bosib turing — doiraviy kuch radiusi ko'rinadi. Q kuchni ishga tushiradi.

### 8-band. Xabarlar (e'lonchi)
- **Generals'da:** e'lonchi — **ustuvorlikli navbat**: har hodisa turining ustuvorligi, takrorlanish orasidagi eng kam
  vaqt va eskirish muddati bor (eskirgan xabar tashlab yuboriladi). Ustuvorlik: bino yo'qotildi 8; baza hujumda 7;
  strategik qurol otildi 5; strategik qurol aniqlandi/tayyor, unvon oshdi 4; pul yetmaydi, yaxshilash tayyor 3;
  energiya kam 2. **"Qurilish tugadi" yoki "birlik tayyor" e'loni yo'q** — yangi birlik o'z ovozi bilan bildiradi.
  "Baza hujumda" faqat g'alaba uchun hisobga olinadigan bino urilganda. Hujum xabari — to'plam: radar pingi + panel
  porlashi + matn + ovoz. [T]
- **Bizda:** HUD'da **xabar lentasi** (matn) shu ustuvorlik, takrorlanish oralig'i va eskirish bilan. Ovoz —
  kutubxonadagi qisqa signal (diktor nutqi yo'q), shu ustuvorlik navbati bilan: `src/view/media/Sound.js`
  (skill `oyin-dizayni`, 10-bo'lim). Yangi birlik "o'z ovozi" — qisqa tasdiq signali. **M** — ovozni o'chirish.
- **Boshlang'ich qiymat:** takrorlanish oralig'i 10 s, eskirish 5 s (bizning tanlov).
- **Holat:** 🟡 ovozli e'lonchi ✅ (2026-12-17); HUD matn lentasi ⏳ Q2.

### 9-band. Radar pinglari
- **Generals'da:** hodisa joyida radarda rangli **ping**: 4 s yashaydi, oxirgi 0,5 s so'nadi; 250 birlik (≈ 25 katak)
  va 10 s ichidagi takror ping yangidan chiqmaydi. Turlari: qurilish, yaxshilash, hujum ostida (qizil), ma'lumot
  (sariq), ko'rinmas birlik topildi va h.k. "So'nggi hodisa" tugmasi kamerani o'sha joyga olib boradi. [T]
- **Bizda:** Minimap pinglari shu qoidalar bilan (`PING_SECONDS` 4, takror radiusi 8 plitka, 10 s); **V** — kamera
  so'nggi pingga.
- **Holat:** ⏳ Q2.

### 10-band. Natija sahnasi
- **Generals'da:** har o'yinchiga qator, 7 raqam: chiqarilgan, yo'qotilgan, yo'q qilingan birliklar; qurilgan,
  yo'qotilgan, yo'q qilingan binolar; yig'ilgan pul. [T]
- **Bizda:** ResultScene — g'olib, sabab va shu 7 raqam (`country.stats`, 03, 11-band).
- **Holat:** 🟡 g'olib va ochko ✅; 7 raqam ⏳ Q2.

### 11-band. Strategik qurol taymeri
- **Generals'da:** o'ng-yuqorida matnli taymer: egasining rangida, tayyor bo'lganda yarim soniyada miltillaydi va
  qalin bo'ladi. Hamma o'yinchiga ko'rinadi. [T]
- **Bizda:** xuddi shunday (HUD, `view.superweapons`).
- **Holat:** ✅ Q4.

### 12-band. Tuman ko'rinishi
- **Generals'da:** ko'rilmagan — qora; tuman — taxminan **yarim yorug'lik**; ochiq — to'liq. Radarda ham xuddi shu
  3 qatlam, ko'rinmayotgan obyekt radarda chizilmaydi. Xarita chegarasidan tashqari — qora. [T]
- **Bizda:** FogRenderer (`FOG_EXPLORED_ALPHA` 0,55) ✅; Minimap tumani ⏳ (Issue #33).
- **Holat:** 🟡.

### 13-band. Davlat rangi
- **Generals'da:** 8 qat'iy rang. Rang butun birlikka emas, faqat belgilangan qismlariga beriladi; shu rang
  interfeysda ham ishlatiladi (yig'ilish bayrog'i, taymer, joylash arvohi). [T]
- **Bizda:** `config.colors.primary/secondary`; birlikda rang belgilangan qismlarga (korpus emas, belgi/minora);
  interfeysda bir xil rang.
- **Holat:** ✅.


### 14-band. Pul manbalari va davlatlar ro'yxati (Salohiddin #78, Sardor #25; o'qituvchi qarori 2026-12-20)
- **Generals'da:** ombordagi qutilar ko'zga ko'rinadi va kamayib boradi — o'yinchi qancha pul qolganini xaritadan
  biladi; egasiz neft quduqlari radarda ajralib turadi; har fraksiya rangi radarda va birlik belgisida. [T]
- **Bizda (Fozil zonasi — HUD, Minimap, MapRenderer; faqat ko'rinish, qoida o'zgarmaydi):**
  (a) ombor ustida qolgan pul (`boxes × SUPPLY.BOX_VALUE`), bo'sh ombor kulrang; (b) egasiz quduq — ajralib turadigan
  belgi va daromad yozuvi; (c) yig'uvchisi yo'q ta'minot markazi ustida ogohlantirish; (d) resurslar qatorida
  "Daromad: +N / daqiqa" (yig'uvchilar + quduqlar, `getView` dan hisoblanadi); (e) burchakda davlatlar ro'yxati:
  rangli belgi, `config.emblem`, `config.name`; o'lgan davlat xira. Haqiqiy bayroq yo'q (hurmat qoidasi).
- **Holat:** ⏳ Fozil (Issue #78, #25).
### 14-band. Menyu va o'yin sozlamalari
- **Generals'da:** o'yin oldidan jadval: har o'rin uchun kim o'ynaydi (bo'sh, AI — 3 daraja, odam), rang, fraksiya,
  jamoa, boshlanish joyi; Zero Hour'da boshlang'ich pul tanlovi va "strategik qurolni cheklash". Skirmishda tezlik. [T]
- **Bizda:** MenuScene: rejim (kuzatish/o'ynash), davlat, AI darajasi (oson/o'rta/qiyin), urug'; tezlik x1–x10 ✅.
  Boshlang'ich pul tanlovi — ⏳ Q4 (ixtiyoriy).
- **Holat:** ✅.

### 15-band. Vaqt
- **Generals'da:** simulyatsiya qat'iy **30 kadr/s**; "tezlik" — kadr chegarasi, qoidalar o'zgarmaydi. [T]
- **Bizda:** 10 tik/s, x1–x10 — simulyatsiya bir xil, faqat tezroq yuradi ✅ (TZ).

### 16-band. Sensorli ekran (telefon, planshet) — o'qituvchi qarori 2026-12-21
- **Generals'da:** faqat sichqoncha va klaviatura (kompyuter o'yini). Mobil RTS'larda odatiy tartib: bosish — tanlash
  yoki buyruq, bir barmoq — xaritani surish, ikki barmoq — zoom, buyruqlar ekrandagi tugmalarda. [T]
- **Bizda (faqat kiritish usuli, o'yin qoidasi o'zgarmaydi — buyruqlar sichqonchadagi bilan bir xil yo'ldan):**
  - **Bosish:** o'z birligi — tanlash (ikki marta — ekrandagi shu turdagi hammasi); o'z binosi — panelda ko'rsatish
    (quruvchi tanlangan va bino chala/shikastlangan bo'lsa — ta'mir); tanlov bor bo'lsa yer/dushman — o'ng tugma bilan
    bir xil (MOVE, ATTACK, kirish, egallash); tanlov yo'q, bo'sh joy — tozalash.
  - **Bir barmoq sudrash** — kamerani surish (qo'yib yuborilsa sekinlashib to'xtaydi). **Bosib turish** (0,45 s) +
    sudrash — ramka bilan tanlash; birlik ustida bosib turish — ekrandagi shu turdagi hammasi.
  - **Ikki barmoq** — zoom (cho'zish), surish, burish (faqat 3D; qiyalik o'zgarmaydi — 4-band).
  - **Bino qo'yish:** bino tugmasi → soya ekran o'rtasida → barmoq bilan joyi tanlanadi → **"Qurish"** (tasodifan qo'yib
    yubormaslik uchun alohida tugma). "Yana" — Shift o'rnida (devor qatori).
  - **Ekrandagi tugmalar** (faqat sensorli qurilmada; kompyuterda yashirin): chap tepada — Hammasi (ekrandagi
    jangchilar), Ramka, Navbat (Shift: qo'shib tanlash, yo'l nuqtasi, guruhni saqlash), Kuch (Q), General (Z), Zarba (R,
    strategik qurol tayyor bo'lsa), Ekran (to'liq ekran); pastda tanlovga qarab — To'xta (X), Hujum (F), Qo'riq (G),
    Ov (H), Otish (Alt), Egalla (C), Ko'rish (V), Bayroq (yig'ilish nuqtasi), Tozalash, Bekor (Esc). Nishonli amal:
    avval tugma, keyin xaritadagi nuqta.
  - **Ekran:** 640×360 dan kichik ekranda butun interfeys mutanosib kichrayadi; menyu ekranga sig'adi; telefonda
    birinchi bosishda to'liq ekran (iloji bo'lsa yotiq qulf); tik holatda "telefonni yotqizing" (baribir davom etish
    mumkin); "Bosh ekranga qo'shish" (PWA) — to'liq ekranli ilova. 3D aniqligi telefonda 1,5× (FPS va batareya).
  - Raqamlar: `TOUCH`, `SCREEN` (`constants.js`). Kod: `src/view/TouchControls.js`, `src/view/screen.js`.
- **Holat:** ✅ (2026-12-21).
