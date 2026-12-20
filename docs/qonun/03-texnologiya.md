# 03 — Texnologiya: bino daraxti, yaxshilashlar, general unvoni va kuchlari, strategik qurol, g'alaba

Yadroda: Claude (o'qituvchi sessiyasi). Zonada (har kim o'zi): `config.js` (qobiliyat, kuch tartibi, strategik qurol),
baza tartibi. Band shakli — [README](README.md), 3-bo'lim.

**Bobning g'oyasi (Generals'da):** texnologiya — qisqa zinapoya: har pog'ona oldingi pog'onadagi **binoga egalik**
bilan ochiladi (alohida "tadqiqot" sotib olinmaydi). Kuchli tanlovlar oz va qimmat. Davlatning o'ziga xosligi
general kuchlarini **tanlash**da: hammasini olishga ochko yetmaydi.

---

### 1-band. Bino zinapoyasi
- **Generals'da:** hamma fraksiyada bir xil zinapoya (asl ma'lumot fayllaridan) [T]:

  | Bino (rol) | Talab qiladi | Energiya |
  | --- | --- | --- |
  | Shtab | — (boshlang'ich; quruvchi bilan qayta qurish mumkin) | 0 |
  | Energiya stansiyasi | — | + |
  | Kazarma | — | 0 |
  | Ta'minot markazi | energiya stansiyasi | −1 |
  | Mudofaa minorasi | energiya stansiyasi | −3 |
  | Zavod | ta'minot markazi | −1 |
  | Aerodrom | ta'minot markazi | −1 |
  | Texnologiya markazi (1 ta) | zavod (yoki aerodrom) | −2 |
  | Ikkilamchi daromad binosi | texnologiya markazi | −4 |
  | Strategik qurol | texnologiya markazi | −10 |

  Talab — faqat **egalik**: talab qilingan bino yo'q qilinsa, unga bog'liq tugmalar yana yopiladi (bino qayta
  qurilguncha). Ba'zi birliklar binodan tashqari general kuchi sotib olishni ham talab qiladi (6-band).
- **Bizda:** aynan shu zinapoya (aerodromsiz, Q5 gacha). `BUILDING_STATS[type].requires = [...]`; `placeBuilding`
  talab bajarilmasa `notUnlocked` bilan rad etadi; BuildMenu yopiq tugmani kulrang ko'rsatadi va nima kerakligini yozadi.
  Shtab hammaga bitta; qayta qurish — faqat eskisi yo'q bo'lsa.
- **Holat:** ✅ Q2: energiya stansiyasi, ta'minot markazi, kazarma, zavod, minora va talablar (`requires`);
  ✅ Q4 texnologiya markazi (600, 1 200 jon, 3×3) va strategik qurol. Daromad binosi ⏳ Q4.

### 2-band. Birliklar qayerda chiqadi va nimani talab qiladi
- **Generals'da:** shtab — quruvchi; kazarma — piyodalar; zavod — texnika; ba'zi kuchli birliklar texnologiya
  markazini yoki general kuchini talab qiladi. [T]
- **Bizda:**

  | Birlik | Bino | Qo'shimcha talab |
  | --- | --- | --- |
  | quruvchi | shtab | — |
  | piyoda | kazarma | — |
  | raketachi | kazarma | — |
  | yig'uvchi | ta'minot markazi | — |
  | tank | zavod | — |
  | artilleriya | zavod | texnologiya markazi (Q4 dan) |
  | maxsus birlik | `config.special.producedAt` | general kuchi "maxsus birlik" (Q4 dan) |
- **Holat:** 🟡 piyoda, tank, artilleriya, maxsus ✅; qolgani 07-bosqichlar bo'yicha.

### 3-band. Yaxshilashlar
- **Generals'da:** yaxshilash pul bilan, ta'sir qiladigan birliklarni chiqaradigan binoda sotib olinadi. Ikki xil:
  **o'yinchi yaxshilashi** (hamma hozirgi va keyingi birliklarga) va **obyekt yaxshilashi** (bitta bino yoki
  birlikka). Narxi asosan 500–2 500, vaqti 30–60 s. Navbatga qo'yilganda pul olinadi, bekor qilinsa 100%. Misollar:
  zirh (2 000, 60 s, o'yinchi), tankka qarshi raketa (800, 30 s), stansiya kuchaytirish (500, 30 s, obyekt),
  tajriba ikki baravar tez (1 500, 60 s), binoni egallash (1 000, 30 s). [T]
- **Bizda:** RESEARCH `{buildingId, upgrade}` buyrug'i, `country.upgrades` to'plami (o'yinchi) yoki
  `building.upgrades` (obyekt). Ro'yxat — hamma davlatga bir xil:

  | Yaxshilash | Qayerda | Turi | Narx, vaqt | Ta'siri |
  | --- | --- | --- | --- | --- |
  | Egallash | kazarma | o'yinchi | 250, 30 s | piyoda quduq/bino egallay oladi (02, 9-band) |
  | Kuchaytirish | energiya stansiyasi | obyekt | 125, 30 s | stansiya +5 energiya |
  | Tajriba o'qitish | texnologiya markazi | o'yinchi | 375, 60 s | birliklar tajribani 2 baravar tez oladi |
  | Kompozit zirh | texnologiya markazi | o'yinchi | 500, 60 s | texnika olgan zarar ×0,8 (bizning qiymat) |
  | Kuchli o'q | zavod | o'yinchi | 400, 45 s | piyoda va minora zarari ×1,25 (bizning qiymat) |

  Sotib olingan o'yinchi yaxshilashi bino yo'qolsa ham qoladi (bizning qoida).
- **Holat:** ⏳ Q4 (Egallash va Kuchaytirish — Q3/Q2 da o'z bandi bilan).

### 4-band. General unvoni (davlat darajasi)
- **Generals'da:** o'yinchining o'z tajribasi bor (birliklarnikidan alohida). U **faqat dushman birlik va binolarini
  yo'q qilishdan** keladi: har o'ldirilgan obyekt o'z tajriba qiymatini (qurbon darajasi bo'yicha) o'yinchiga ham
  beradi. O'z, ittifoqchi, neytral va qurilayotgan obyektdan — hech narsa. 5 unvon, ochko chegaralari
  **0 / 800 / 1 500 / 2 500 / 5 000**. Har unvon "sotib olish ochkosi" beradi: **1, 1, 1, 1, 3** — jami 7
  (o'yin boshida 1-unvon bilan 1 ochko bor). Strategik qurol binosi o'ldiruvchiga 400 beradi. [T]
- **Bizda:** `country.rankXp`, `country.rank` (1..5), `country.powerPoints`. O'ldirish tajribasi 02, 5-banddagi
  `xpValue` bilan bir xil (`Veterancy.xpValueOf`). Hodisa `countryPromoted {countryId, rank, powerPoints}`.
- **Boshlang'ich qiymat:** chegaralar Generals ÷ 4: **0 / 200 / 375 / 625 / 1 250** (`RANK.XP`); ochkolar 1, 1, 1, 1, 3
  (`RANK.POINTS`). Strategik qurol binosi `xpValue` 100 (`RANK.SUPERWEAPON_XP`).
- **Holat:** ✅ Q4 (2026-12-20): `GeneralPowers.creditRankXp` — `removeDead` ichida har qurbon uchun; `UNLOCK_ALL`
  davlatida unvon oddiy yuradi, lekin kuchlar baribir ochiq (12-band).

### 5-band. General kuchlari: umumiy qoidalar
- **Generals'da:** har kuch **1 ochko** turadi. Uch pog'ona: 1-unvon, 3-unvon, 5-unvon kuchlari. Ba'zilari 3
  darajali (2- va 3-daraja oldingisini talab qiladi): darajalar kuchning **hajmini** oshiradi (5→10→20 askar,
  1→2→3 samolyot), taymer esa bir xil. Qaytish vaqti 1:30 (razvedka) … 4:00 (ko'pchilik) … 6:00 (5-unvon zarbalari).
  Sotib olinganda kuch **darhol tayyor**, taymer har ishlatilgandan keyin yuradi. Taymer **o'yinchiga bitta**
  (ikkinchi shtab ikkinchi zaryad bermaydi). Kuch shtabdan yoki yon paneldan ishlatiladi: xaritada nuqta
  bosiladi, radius kursori ta'sir doirasini ko'rsatadi; ishlatilgach nishon atrofi 30–40 s ko'rinib turadi. Kuch
  taymeri boshqalarga ko'rinmaydi. Samolyot bilan keladigan kuchni yo'lda urib tushirish mumkin. Tanlov o'yin
  oxirigacha o'zgarmaydi. [T]
- **Bizda:** aynan shunday: `BUY_POWER {power}` va `USE_POWER {power, x, y}`; qaytish vaqti har kuch uchun
  `GENERAL_POWERS[power].cooldownSeconds` (davlat kuchi — `abilityCooldownSeconds` formulasi); taymer davlatga bitta,
  **kam energiyada to'xtaydi** (strategik qurol kabi); shtab yo'q bo'lsa kuch ishlatilmaydi (`noHq`); sotib olinmagan
  kuch — `powerLocked`. Nishon atrofi 30 s ko'rinadi (`POWER_REVEAL`: radius 3, `world.reveals`). Yetkazib beruvchi
  samolyot yo'q (Q5 gacha) — ta'sir kechikish bilan nuqtada (`delaySeconds` 3). Menyu: **Z** (04, 3-band).
- **Holat:** ✅ Q4 (2026-12-20). Davlat kuchi (Q) endi 1-unvon kuchi sifatida **sotib olinadi** (1 ochko bor —
  boshidanoq mumkin). Sotib olingan daraja o'yin oxirigacha qoladi.

### 6-band. General kuchlari menyusi
- **Generals'da:** kuch turlari: (1) birlik ochish, (2) "tayyorgarlik" — tanlangan tur tajribali bo'lib chiqadi,
  (3) desant (askarlar nuqtaga tushadi), (4) havo zarbasi, (5) artilleriya o'qi, (6) iqtisod (pul o'g'irlash yoki
  o'ldirish uchun mukofot), (7) ta'mir doirasi, (8) razvedka, (9) o'chirish (texnika va binolarni vaqtincha ishdan
  chiqarish), (10) minalar, (11) zarar bonusi, (12) ko'rinmaslik. 1-unvonda — ochish va tayyorgarlik; 3-unvonda —
  3 darajali desant/zarba/iqtisod/ta'mir; 5-unvonda — bitta og'ir zarba. [T]
- **Bizda (hamma davlatga bir xil menyu, faqat 1-unvondagi davlat kuchi har xil):**

  | Unvon | Kuch | Darajalar | Qaytish | Ta'siri |
  | --- | --- | --- | --- | --- |
  | 1 | Maxsus birlik | 1 | — | `config.special` ni chiqarishga ruxsat |
  | 1 | Davlat kuchi | 1 | formula (≥ 60 s) | `config.ability` (5 shablondan biri: `airStrike`, `freeze`, `camouflage`, `mobilize`, `fortify`). `freeze` — EMP naqshi: piyodaga ta'sir qilmaydi, havodagi reaktivni yiqitadi, qolganini sekinlashtiradi (`ABILITY_TEMPLATES.freeze.affects`, 2026-12-20) |
  | 1 | Tayyorgarlik | 1 | — | piyoda **tajribali** bo'lib chiqadi |
  | 3 | Desant | 3 | 4:00 | nuqtaga 4 / 8 / 16 piyoda |
  | 3 | Zarba | 3 | 4:00 | 1 / 2 / 3 portlash: har biri 150 zarar, radius 1,5 plitka |
  | 3 | Shoshilinch ta'mir | 3 | 4:00 | radius 3 plitkadagi o'z texnikasi va binolari: 10 s davomida 3 / 5 / 8 %/s |
  | 3 | Razvedka | 1 | 1:30 | radius 6 plitka 30 s ochiq |
  | 5 | Og'ir zarba | 1 | 6:00 | 1 000 zarar, radius 3 plitka |

  Raqamlar — Generals naqshi (desant 5/10/20 ga yaqin, zarba darajasi soni bilan), lekin miqdori — bizning tanlov
  (turnir bilan sozlanadi). AI uchun `config.aiPersonality.powerOrder` — sotib olish tartibi (06, 7-band).
  Kalitlar: `special`, `ability`, `drill`, `paradrop`, `strike`, `repair`, `scout`, `heavyStrike` (`GENERAL_POWERS`).
- **Holat:** ✅ Q4 (2026-12-20). Tafsilot: Zarba — 1-portlash nuqtada, qolganlari 1 plitka ichida tasodifiy
  (`world.rng`); Desant — birlik chegarasi (UNIT_CAP) ichida, nuqta atrofidagi o'tiladigan plitkalarga; Shoshilinch
  ta'mir — piyodaga emas (texnika va bitgan binolar); Tayyorgarlik — piyoda arxetipi 1-darajada chiqadi. Maxsus birlik
  kuchsiz navbatga olinmaydi (`notUnlocked`). Testlar: `tests/economy/GeneralPowers.test.js`.

### 7-band. Strategik qurol
- **Generals'da:** har fraksiyada bitta: narx 5 000, qurilish 60 s, 10 energiya, texnologiya markazini talab qiladi,
  jon 4 000 (eng kuchli general zarbasi ham bir o'zi yiqita olmaydi). Uch shakl [T]:

  | Shakl | Taymer | Zarar |
  | --- | --- | --- |
  | Nur | 4:00 | 10 s davomida yonadigan nur (400/s), egasi uni yerda yurgizadi — eng kichik hudud |
  | Zalp | 5:00 | 200 radiusga sochilgan 9 ta raketa, har biri 500 (r 50) + 150 (r 200) va zaharli joy |
  | Bomba | 6:00 | bitta katta portlash: markazda 3 500, chetga qarab 300 gacha (r 210) — eng katta hudud |

  Taymer qurilish **tugaganda** boshlanadi va har otishdan keyin qaytadan. Har binoning o'z taymeri. Zero Hour lobbisida
  "strategik qurolni cheklash" — o'yinchiga bittadan. Bino egallanishi mumkin.
- **Bizda:** `config.superweapon: 'nur' | 'zalp' | 'bomba'` — davlat tanlaydi (balans byudjetidan tashqari: uchalasi
  Generals'dagidek "kuchliroq = sekinroq" bilan tenglashtirilgan). Davlatga **1 ta**. Narx 1 250, energiya 10, jon 2 000.
- **Boshlang'ich qiymat (bizning miqyos):** nur — 4:00, 10 s, 200/s, radius 1,5 plitka (Q5 gacha yurgizilmaydi);
  zalp — 5:00, 9 raketa radius 6 plitkaga, har biri 250 (r 1) + 75 (r 5); bomba — 6:00, markazda 1 750, r 6 plitkada 150.
  Ishlatish — kursorni nishonga olib borib R bosing (USE_POWER). Har zarbadan keyin taymer qayta boshlanadi.
- **Strategik qurolga qarshi (Sardor taklifi #96, o'qituvchi qarori 2026-12-19):** strategik qurol zarbasi
  raqibning strategik qurol binosiga tegsa, uni **bitta zarbada** yo'q qiladi (`SUPERWEAPON_KILLS_SUPERWEAPON`).
  Hamma davlatga va uchala shaklga bir xil. Boshqa binolarga zarar avvalgidek.
- **Yonib turgan zona (Fozil taklifi #84, 2026-12-19):** bomba tushgan joyda **12 s** davomida radius **3 plitka**
  yonib turgan zona qoladi: ichidagi dushman birliklari va binolari soniyasiga **20** zarar oladi (havodagi samolyotga
  tegmaydi, o'zinikiga tegmaydi). Ko'rinishi — kutubxonadagi olov va tutun (`SUPERWEAPONS.bomba.fire`, `world.fires`).
- **Holat:** ✅ Q4.

### 8-band. Strategik qurol hamma uchun ochiq
- **Generals'da:** qurol **atayin ochiq**: bino atrofi hamma o'yinchiga tumandan ochiladi; **har o'yinchi uning
  taymerini ko'radi** (ekranning o'ng-yuqorisida, egasining rangida); uch lahzada ovozli ogohlantirish — qurildi,
  tayyor, otildi (o'ziniki / ittifoqchi / dushman uchun alohida). Qurilayotgan bino taymer yurgizmaydi. Ma'nosi:
  raqib qayerdaligini va qancha vaqt qolganini biladi — "hozir hujum qil" qarori paydo bo'ladi. Energiya yetmasa
  strategik qurol o'chadi. [T]
- **Bizda:** aynan shunday: `world.superweapons` ro'yxati (`ownerId, buildingId, readyTick`) getView'da **hammaga**
  beriladi; bino atrofi `SUPERWEAPON_REVEAL` plitka hamma uchun `VISIBLE`; xabarlar `superweaponBuilt`,
  `superweaponReady`, `superweaponFired` hodisalari orqali (04, 8-band). Energiya kamomadida taymer **to'xtaydi**.
- **Boshlang'ich qiymat:** `SUPERWEAPON_REVEAL` 3 plitka.
- **Holat:** ✅ Q4.

### 9-band. Turga chegara
- **Generals'da:** texnologiya markazi 1 ta; (Zero Hour opsiyasi bilan) strategik qurol 1 ta; qahramon 1 ta. [T]
- **Bizda:** shtab 1 ta, texnologiya markazi 1 ta, strategik qurol 1 ta (`BUILDING_STATS[type].limit`), rad sababi `limitReached`.
- **Holat:** ✅ Q2 (shtab), ✅ Q4 (texnologiya markazi va strategik qurol).

### 10-band. G'alaba va mag'lubiyat
- **Generals'da:** o'yinchi **"g'alaba uchun hisobga olinadigan" binolari qolmaganda** yengiladi (birliklari bo'lsa
  ham). Shu zahoti: uning qolgan hamma obyekti yo'q qilinadi, hammaga "<o'yinchi> yengildi" xabari chiqadi, unga
  butun xarita ochiladi va u kuzatuvchi bo'ladi. O'yin bitta ittifoq qolganda tugaydi. Vaqt chegarasi yo'q. [T]
- **Bizda:** hisobga olinadigan binolar — **devor va bezakdan boshqa hamma bino** (qurilayotgani ham). Ulardan
  bittasi ham qolmasa — `countryEliminated`, qolgan birliklar yo'qoladi, unga xarita ochiladi (02, 12-band).
  Shtab yo'q bo'lsa davlat o'ynayveradi, lekin quruvchi chiqara olmaydi va general kuchlarini ishlata olmaydi
  (shtabni boshqa quruvchi qayta qurishi mumkin).
- **Farq:** (1) ittifoqlar yo'q — 4 davlat har biri o'zi uchun; (2) **25 daqiqa** chegarasi va ochko bo'yicha g'olib
  saqlanadi (turnir o'yinlari tugashi kerak, TZ).
- **Holat:** ✅ Q2: devordan boshqa bino qolmasa yengiladi; shtab qayta quriladi (narxi 500 — Generals 2000 ÷ 4);
  shtabsiz quruvchi chiqmaydi, general kuchi yo'q (`noHq`); yengilganga xarita ochiq; 25 daqiqa chegarasi saqlandi.

### 11-band. Ochko (bizning qo'shimcha)
- **Generals'da:** o'yin oxiridagi jadval 7 raqam: chiqarilgan, yo'qotilgan va yo'q qilingan birliklar; qurilgan,
  yo'qotilgan va yo'q qilingan binolar; yig'ilgan pul. Qatorlar yashirin umumiy ochko bo'yicha tartiblanadi. [T]
- **Bizda:** g'olib aniqlash ochkosi (25 daqiqa uchun) — kontrakt §3.1 ✅. Natija sahnasida Generals'dagi 7 raqam
  ko'rsatiladi (04, 10-band); buning uchun Yadro `country.stats` ni yuritadi.
- **Holat:** ✅ ochko va statistika (`country.stats`, natija sahnasida 7 raqam).

### 12-band. Germaniya uchun hammasi ochiq (o'qituvchi qarori 2026-12-18)
- **Generals'da:** yo'q. Bu **o'qituvchi qarori** bilan qo'shilgan istisno ("qoida hamma uchun bir xil"dan ataylab
  chetga chiqiladi; 01-iqtisod 20-band — cheksiz pul bilan birga).
- **Bizda:** `UNLOCK_ALL.countries` dagi davlat (`germany`) uchun binolarning `requires` zinapoyasi (1-band) va
  texnikaning `requires` talabi (masalan, tex. markaz) **yo'q**: hammasi o'yin boshidan quriladi va chiqariladi.
- **O'zgarmaydi:** turga chegara (9-band: shtab, tex. markaz, strategik qurol bittadan), texnikani faqat o'z binosi
  chiqaradi (tank — zavod, samolyot — tex. markaz, kema — port), energiya, qurilish vaqti, birlik chegarasi,
  tadqiqotlar (UPGRADES) va strategik qurol taymeri.
- **Holat:** ✅
