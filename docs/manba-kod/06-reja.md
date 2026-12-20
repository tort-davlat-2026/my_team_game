# 06 — Ko'chirish rejasi: Generals mexanikasini "Besh davlat"ga

O'qituvchi topshirig'i (2026-12-20): EA manba kodidagi hodisalar, tartib-qoidalar, qonunlar va dizayn tizimlarini
bizning loyihaga ko'chirish. Bu hujjat — **nima allaqachon bor, nima qo'shiladi, nima ataylab olinmaydi** va qaysi
tartibda. Kod ko'chirilmaydi: har band o'zimiz noldan yozadigan mexanika.

## 1. Tamoyillar

1. **Qonun — yagona manba.** Har vazifa avval `docs/qonun/` bandiga yoziladi (Generals'da / Bizda / Farq / Holat), keyin kod.
   Manba-kod bobida (01–05) "Bizda" ustuni qonun holatini takrorlaydi; zid kelsa qonun to'g'ri.
2. **Yadro va zona** (qonun 07): umumiy qoida — yadro, o'qituvchi sessiyasida Claude yozadi, kontrakt + test bilan.
   O'quvchi o'z zonasida yadro bergan ilgaklardan foydalanadi, kutmaydi.
3. **Soddalik ustun.** Generals ~205 modul sinfi, 38 zarar turi, 109+344 skript buyrug'i bilan. Bizda 4 o'quvchi, brauzer,
   96×96 xarita, 60 birlik chegarasi. Olinadigan — **o'yin his-tuyg'usini beradigan qoida**; olinmaydigan — fraksiya
   ko'chirmasi yoki dvigatel optimizatsiyasi.
4. **Raqamlar** `constants.js` da, bitta joyda; nomlar o'zimizniki; rasm/ovoz kutubxonadan (skill `oyin-dizayni`).
5. Har yadro vazifasi: qonun bandi → `constants.js` → `CONTRACTS.md` (yangi buyruq/hodisa bo'lsa) → kod → Vitest →
   `PROGRESS.md` + `jurnal/oqituvchi.md` → PR.

## 2. Umumiy manzara

| Soha | Generals tizimlari o'rganildi | Bizda ✅ | 🟡 qisman | ⏳ rejada | ✖ olinmaydi |
| --- | --- | --- | --- | --- | --- |
| Arxitektura (01) | 8 | 5 | 1 (R-1) | 1 (R-2) | 1 (ittifoq) |
| Jang (02) | 8 bo'lim, ~40 qoida | 24 | 8 | 3 | 6 |
| Iqtisod/texnologiya (03) | 7 bo'lim, ~35 qoida | 22 | 6 | 4 | 3 |
| AI/yo'l (04) | 7 bo'lim, ~35 qoida | 17 | 12 | 3 | 3 |
| Interfeys (05) | 9 bo'lim, ~45 qoida | 20 | 16 | 4 | 3 |

Xulosa: **asos (Q1–Q3) Generals mexanikasiga mos**. Eng katta bo'shliq — Q4'dagi **general unvoni va kuchlar menyusi** (T-1),
keyin interfeys "his-tuyg'u" qatlamlari (tugma holatlari, radar pinglari, jon chizig'i) va AI chuqurligi (mudofaa aylanasi,
superqurol nishoni, sur'at).

## 3. Vazifalar

Ustunlar: kod — qaysi bobdan; bosqich — qonun 07 (Q4 hozir, Q5 ixtiyoriy, **Q6 "Generals chuqurligi"** — shu reja bilan
yangi bosqich); kim — **Yadro** (o'qituvchi sessiyasi) yoki **Zona** (o'quvchi ismi); hajm — S (1 sessiya), M (2–3), L (4+).

### 3.1 Texnologiya (T) — Q4, yadro

| Kod | Nima | Qonun | Konstanta / kontrakt | Test | Kim | Hajm |
| --- | --- | --- | --- | --- | --- | --- |
| **T-1** ✅ 2026-12-20 | **General unvoni va kuchlar menyusi.** Ochko: o'ldirish (`UNIT_STATS[*].skillPoints` — narxga bog'liq), qobiliyat ishlatish; darajalar `RANK.levels` (nom, kerakli ochko, beriladigan ochko); kuchlar `GENERAL_POWERS` (narx 1 ochko, daraja 1/3/8 kabi 3 pog'ona, shartlar); `BUY_POWER`, `USE_POWER` buyruqlari; har kuchning **umumiy taymeri** (bir davlat bir kuch — bitta cooldown, Generals SharedSyncedTimer); kam energiyada taymer pauza (I-6). Hozirgi `config.ability` = 1-pog'ona kuchi bo'lib qoladi. Hodisalar: `rankUp`, `powerBought`, `powerUsed`. | 03-4, 03-5, 03-6 | `RANK`, `GENERAL_POWERS`, `country.rank`, `country.skillPoints`, `country.powers` | ochko hisobi; daraja oshishi; sotib olish sharti (daraja, ochko, takror yo'q); taymer; kam energiya pauza; AI `powerOrder` | Yadro; Zona: `config.aiPersonality.powerOrder`, Fozil: HUD paneli (yulduz yonib-o'chadi, XP chizig'i) | **L** |
| T-2 ✅ 2026-12-20 (`REJECT.alreadyResearched`; `conflictsWith` hozircha kerak emas — ziddiyatli yaxshilash yo'q) | Yaxshilash ziddiyati va bir martalik: `UPGRADES[*].conflictsWith` (kerak bo'lsa), ko'rinish `REJECT.alreadyResearched` | 03-3 | `UPGRADES` | ikkinchi marta rad | Yadro | S |

### 3.2 Jang (J)

| Kod | Nima | Qonun | Konstanta / kontrakt | Test | Kim | Hajm |
| --- | --- | --- | --- | --- | --- | --- |
| J-3 ✅ 2026-12-20 | **Magazin va qayta yuklash** (`unit.clip/ammo/reloadUntilTick`; raketachi, zenit, reaktivlar) umumiy mexanika: `UNIT_STATS[*].clip` (o'q soni, 0 = cheksiz) va `reloadSeconds`; samolyot `JET.AMMO` shu tizimga o'tadi; "qayta yuklash" holati `unit.reloadUntil`; ko'rinish: o'q pips | 02-3 | `UNIT_STATS.clip/reloadSeconds`, `getView` da `ammo` | otish → bo'sh → kutish → yana | Yadro; Fozil: pips | M |
| J-4 ✅ 2026-12-20 (qonun 02-2 "Yakuniy formula") | Bonus formulasi qonunda qotiriladi: zarar = asos × yaxshilash × veteran × holat (ko'paytma; Generals qo'shiluvchi — farq yoziladi) | 02-2, 02-5 | — | mavjud testlar | Yadro (hujjat) | S |
| J-5 ✅ 2026-12-20 | Davolash manbalari stack bo'lmaydi (`HEALING.STACK`, `World.healEntity`, `unit.healedTick`): bir vaqtda bitta (quruvchi ta'miri / veteran o'z-o'zini davolash / kuch); `unit.healSource` | 01-16 | `HEAL_STACK: false` | ikki manba → bitta tezlik | Yadro | S |
| J-6 ✅ 2026-12-20 | Kamuflyaj: otgandan/zarar olgandan keyin `CAMOUFLAGE_BREAK.recloakSeconds` (3 s) yashirina olmaydi; harakat ochmaydi (bizda qoladi) | 02-10 | `CAMOUFLAGE_BREAK.recloakSeconds` | otish → N s → yana yashirin | Yadro | S |
| **J-7** ✅ 2026-12-20 | **Garnizon**: xarobaga (05-5) piyoda kiradi (`ENTER`/`EXIT`), joy 5, ichidan masofa +1, xaroba zirhi 30 %, jon 35 % dan tushsa hamma chiqadi, ichidagi nishon bo'lmaydi; `GARRISON`, `world.ruins`, `Garrison.js`. *Qaror:* alohida fuqaro binosi emas — mavjud xarobalar; AI garnizoni — zona | 02-8, 05-5 | `GARRISON` (slots, armorBonus), `ENTER`, `EXIT`, `building.garrison[]` | kirish/chiqish; otish; majburiy chiqish | Yadro; o'qituvchi xaritada fuqaro binolari; Zona: AI garnizon | **L** (Q5) |
| J-8 ✅ 2026-12-20 | `freeze` (EMP analogi): piyodaga ta'sir qilmaydi, uchayotgan samolyotni yiqitadi — qonun 03-5 da aniqlashtirib, `ABILITY_TEMPLATES.freeze.affects` | 03-5 | `ABILITY_TEMPLATES.freeze` | piyoda muzlamaydi; samolyot o'ladi | Yadro | S |
| J-9 ✅ 2026-12-20 | Quruvchi dushman minasini zararsizlantiradi — allaqachon bor (`Mines.js`: quruvchi yaqinlashsa mina darhol yo'qoladi). *Qaror:* vaqt (`DISARM_SECONDS`) qo'shilmadi | 02-11 | `MINES.DISARM_SECONDS` | quruvchi yaqin → mina yo'q | Yadro | S |
| J-10 ✅ 2026-12-20 | Reaktivlar chegarasi: qo'nish joylari × `JET.PAD_SLOTS` (`Building.jetCapOf`), PRODUCE `limitReached`; AI `jetBudget`. *Qaror:* aerodromsiz samolyot jon yo'qotmaydi — qonun 02-15 «aylanib kutadi» | 02-15 | `BUILDING_STATS.airfield.slots`, `JET.NO_FIELD_DAMAGE_PER_SEC` | 5-samolyot rad; aerodrom yiqilsa samolyot o'ladi | Yadro | M |
| J-11 ✅ 2026-12-20 | **Dushman binosini egallash** (`CAPTURE` binoga): `capture` yaxshilashi bor piyoda, `CAPTURE_RESEARCH.buildingSeconds` yonida turadi; shartlar: qurilib bitgan, sotilmayotgan, ko'rinadigan, ichida garnizon yo'q; egallangan bino egasi almashadi, navbat bekor | 02-9 | `CAPTURE_RESEARCH.buildingSeconds`, hodisa `buildingCaptured` | egallash; garnizon to'sadi; qurilayotgan rad | Yadro | M (Q5) |

### 3.3 Iqtisod (I)

| Kod | Nima | Qonun | Konstanta / kontrakt | Test | Kim | Hajm |
| --- | --- | --- | --- | --- | --- | --- |
| I-1 ✅ 2026-12-20 (`SUPPLY.AVOID_ENEMY_TILES`; `SCAN_TILES` yo'q — qaror) | Yig'uvchi manba tanlashi tekshiruvi: narx = masofa²; bo'sh ombor darhol tashlanadi; xavfli ombor (dushman `AI.SAFE_RADIUS`) chetga | 01-8 | `SUPPLY.SCAN_TILES` | bo'sh ombor → keyingisi | Yadro | S |
| I-2 ✅ 2026-12-20 | Daromad binosi (`incomeBuilding`) yakunlash: `INCOME_BUILDING_INTERVAL/PAYOUT` ishlaydi, 03-1 zinapoyasida. *Qaror:* kam energiyada **to'xtamaydi** — qonun 01-12 va Generals (tomchi daromad energiyaga bog'liq emas) | 01-12 | mavjud | kam energiya → pul yo'q | Yadro | S |
| I-3 ✅ 2026-12-20 (`exitTile`, `doorProblem`, `placementProblem.exits`) | Zavod oldidagi chiqish joyi bo'sh bo'lishi (`BUILDING_STATS[*].exit`), joylashda `blocked` sababi | 01-3 | `BUILDING_STATS.factory.exit` | chiqish joyiga bino rad | Yadro | S |
| I-4 ✅ 2026-12-20 (`BUILDER_BORED_SECONDS/TILES`, `Workers.boredRepair`) | Bekor quruvchi yaqindagi (`BUILDER_REACH × 3`) shikastlangan binoni o'zi tuzatadi (AI va odam uchun) | 01-16 | `BUILDER_BORED_SECONDS`, `BUILDER_BORED_TILES` | bekor quruvchi → ta'mir | Yadro | S |
| I-5 ✅ 2026-12-20 | **Yig'ilish nuqtasi** `SET_RALLY` (bino uchun), yangi birlik shu nuqtaga yuradi; ko'rinish bayroqchasi | 01-14, 04-6 | `SET_RALLY`, `building.rally` | chiqqan birlik nuqtaga | Yadro; Fozil: bayroqcha | S |
| I-6 ✅ 2026-12-20 | Kam energiya (brownout) to'liq ta'siri: strategik qurol va kuch taymeri pauza, minimap o'chadi, minora otmaydi (bor) | 01-13, 04-9 | `POWER.BROWNOUT` ro'yxati | taymer to'xtaydi | Yadro; Fozil: minimap | S |

### 3.4 AI va yo'l topish (A)

| Kod | Nima | Qonun | Konstanta / kontrakt | Test | Kim | Hajm |
| --- | --- | --- | --- | --- | --- | --- |
| A-1 ✅ 2026-12-20 | **Yo'l zonalari** (`Grid.regionOf`, kesh `occupy/release` da): `Grid` da bog'langan hudud id (flood-fill, bino qo'yilganda qayta); boshlanish ≠ manzil hududi → `noPath` darhol, A* ishlamaydi; dengiz birligi uchun alohida | 02-14 | `Grid.regionOf(x,y)` | ko'l orqasi → noPath, A* chaqirilmaydi | Yadro | M |
| A-2 ✅ 2026-12-20 (`TURN_COST`, `ALLY_COST`, `SMOOTH_PATH`; `smoothPath`, `lineClear`) | A* sifat: burilish jarimasi, ittifoqchi turgan katak jarimasi, string-pulling tekislash | 02-14 | `UNIT_TUNING.TURN_COST`, `ALLY_COST` | yo'l qisqa va silliq | Yadro | M |
| A-3 ✅ 2026-12-20 | Guruh tezligi = eng sekini (bir buyruqdagi birliklar birga yetib boradi), `MOVE.together` | 02-14 | `UNIT_TUNING.GROUP_SPEED: true` | tank va piyoda birga | Yadro | S |
| A-4 ✅ 2026-12-20 | Shikastlanganda sekinlashish: REALLYDAMAGED → tezlik × `HEALTH_STATES.slowFactor` (0.75) | 02-6 | `HEALTH_STATES.slowFactor` | jon 30% → sekin | Yadro | S |
| A-5 ✅ 2026-12-20 (`COMMANDS.HUNT`, `order.hunt`, H) | `HUNT` buyrug'i: xarita bo'ylab eng yaqin dushmanga, o'lsa keyingisi (AI to'lqini uchun) | 02-4, 06-4 | `HUNT` | dushman almashadi | Yadro | S |
| A-6 ✅ 2026-12-20 (`RETALIATE_TILES/SECONDS`, `order.retaliate`) | Javob hujumi: bekor turgan o'z birliklari `RETALIATE_TILES` (6) ichida hujumchiga qarshi (odam o'yinchisi uchun) | 02-4 | `RETALIATE_TILES` | yaqin birlik javob beradi | Yadro | S |
| A-7 ✅ 2026-12-20 (`AI.ACQUIRE_FACTOR`, Combat.js) | Kayfiyat orqali qiyinlik: `AI_DIFFICULTIES` ga `acquireFactor` (easy 1.0, normal 1.2, hard 1.5) — avto-nishon radiusi | 06-6 | `AI.DIFFICULTY[*].acquireFactor` | hard uzoqroqdan ko'radi | Yadro | S |
| A-8 ✅ 2026-12-20 (`AI.PACE`, `paceFactor`) | AI sur'ati puldan: `AI.PACE` (poor 300 → ×0.5 tezlik, wealthy 2000 → ×2) | 06-2 | `AI.PACE` | pul ko'p → tez navbat | Yadro | S |
| A-9 ✅ 2026-12-20 (allaqachon bor edi — test qo'shildi, yangi konstanta yo'q) | Yig'uvchi soni va xavfsiz ombor tanlash tekshiruvi (qiyinlik + har markazga 1) | 06-3 | `AI.GATHERERS` | soni to'g'ri | Yadro | S |
| A-10 ✅ 2026-12-20 (`teams[].units` o'qiladi; priority/onSuccess/onFail — yo'q) | Jamoa shablonlari zonada: `config.aiPersonality.teams = [{units:{tank:2,rocket:3}, priority, onSuccess, onFail}]` — yadro o'qiydi, bo'lmasa hozirgi aralash tur | 06-4 | `aiPersonality.teams` | shablon bo'yicha navbat | Yadro ilgak; Zona hamma | M |
| A-11 ✅ 2026-12-20 | **Mudofaa aylanasi** (`AI.DEFENSE_TOWERS` 3, `DEFENSE_RING_TILES` 8, `AIController.defenseSpot`): minoralar baza radiusi + `AI.DEFENSE_EXTRA_TILES` aylanada, kirish yo'liga (xarita 05-8 belgilari) qaratilgan; zona `base.js` bermasa avtomatik | 06-8 | `AI.DEFENSE_EXTRA_TILES` | minoralar yo'l tomonida | Yadro; Zona base.js | M |
| A-12 ✅ 2026-12-20 | **Superqurol nishoni "eng qimmat nuqta"**: dushman hududi bo'ylab to'r (qadam = radius), ball = radiusdagi bino/birlik narxi, havodagi chetga; Fozil kutyapti | 06-7 | `AI.SUPERWEAPON_GRID` | eng qimmat katak tanlanadi | Yadro | S |
| A-13 ✅ 2026-12-20 | AI quruvchi bilan ta'mirlaydi (`AI.REPAIR_BELOW` 0,6, xavf bo'lmasa). *Qaror:* sotish qo'shilmadi (Generals skirmish AI ham sotmaydi) | 01-15, 06-2 | `AI.REPAIR_BELOW` (0.6) | ta'mir buyrug'i | Yadro | S |
| A-14 ✅ 2026-12-20 (allaqachon bor edi: `world.ghosts`, `ghostsOf`, BuildingRenderer/Minimap chizadi) | Arvoh binolar: EXPLORED katakdagi oxirgi ko'rilgan bino `getView` da `ghost: true` bilan; yo'q qilingan bo'lsa qayta ko'rilguncha turadi | 02-12, 04-12 | `getView().ghosts` | bino yo'q → arvoh qoladi | Yadro; Fozil: xira chizish | M |

### 3.5 Interfeys (U) — ko'rinish, Fozil zonasi va umumiy `src/view/`

| Kod | Nima | Qonun | Qayerda | Kim | Hajm |
| --- | --- | --- | --- | --- | --- |
| U-1 | Tugma holatlari 6 ta: kulrang (shart yo'q — sababi tooltipda), tayyor, faol, soat (cooldown), pul yo'q, yashirin; pul yo'q bo'lsa binolar kulrang, yaxshilash "pul yo'q" (Generals farqi); navbatda faqat birinchisida soat; chegara rangi: qurish / yaxshilash / harakat / tizim | 04-6 | `BuildMenu.js`, `HUD.js` | Fozil | M |
| U-2 | Ko'p tanlovda faqat umumiy tugmalar; tur bo'yicha guruhlab ko'rsatish | 04-6 | `BuildMenu.js` | Fozil | S |
| U-3 | Kiritish: sudrab tanlashda bino olinmaydi; guruh raqamini ikki marta bosish → kamera; bekor ishchi tugmasi; Space → oxirgi radar hodisasi; OUTRANGE kursori | 04-2, 04-3 | `Input.js`, `Camera.js` | Fozil | M |
| U-4 | E'lonchi jadvali: ustuvorlik, bir vaqtda bitta, cooldown (`EVA` obyekti); HUD matn lentasi 6 qator | 04-8 | `media/Announcer.js`, `HUD.js` | Fozil | M |
| U-5 | Radar pinglari: hujum qizil, qurilish ko'k, superqurol, yashirin topildi yashil; 4 s umr; bir tur 10 s/N plitka ichida takrorlanmaydi; hujum → yog'du + ovoz | 04-9 | `Minimap.js` | Fozil | M |
| U-6 | Kamera: birlikni kuzatish (F), 8 xatcho'p (Ctrl+F1…); kuzatuvchi rejimi uchun | 04-4 | `Camera.js` | Fozil | S |
| U-7 | Jon chizig'i qoidasi (faqat tanlangan/hover; qizil→sariq→yashil; qurilish ko'k); bino yerdan ko'tarilib qurilishi (`buildingModel3D(progress)`) | 04-7, 04-5 | `Units3D.js`, `Buildings3D.js`, zona | Fozil + har zona | M |
| U-8 | Zarracha byudjeti va ustuvorlik (`VIEW.MAX_PARTICLES`, eng eski past ustuvorlikdagisi o'chadi); kamera silkinishi 4 daraja | 04-7 | `Effects.js` | Fozil | S |
| U-9 | Ovoz: bir tur bir vaqtda N ta (`Limit`), masofa bo'yicha pasayish, dushman ovozi faqat ko'rinsa; zona `skin.voices` | 04-8 | `media/Sound.js` | Fozil; zona ovoz tanlovi | S |

### 3.6 Arxitektura (R)

| Kod | Nima | Qayerda | Kim | Hajm |
| --- | --- | --- | --- | --- |
| R-1 ✅ 2026-12-20 | `UNIT_TAGS[type]` / `getUnitStats().tags`, `hasTag` (`UNIT_STATS` ga yozilmadi — teglar ko'rsatkichlardan chiqariladi) (KindOf analogi: `infantry`, `vehicle`, `air`, `naval`, `builder`, `harvester`, `hero`, `countsForVictory`…) — yadro funksiyalari `type === 'tank'` o'rniga teglarga qaraydi; zona yangi birlik bersa yadro kodi o'zgarmaydi | `constants.js`, `Combat.js`, `AIController.js`, `validateCountry.js` | Yadro | M |
| R-2 ✅ 2026-12-20 (`World.checksum`, `checksum` hodisasi, server `desync`) | Onlayn: davriy holat nazorat yig'indisi (`world.checksum()` har 5 s) va mos kelmasa ogohlantirish (Generals CRC) | `Simulation.js`, `Online.js` | Yadro | M (Q6) |

## 4. Bosqichlar va tartib

| Bosqich | Nima kiradi | Sabab |
| --- | --- | --- |
| **Q4 yakuni** (2026-12 oxiri – 2027-01) | **T-1** (eng muhim), I-2, I-5, I-6, J-6, J-8, A-12 (Fozil kutyapti), A-4, A-3, U-1, U-5 | Qonun Q4 ro'yxatidagi ⏳ bandlar + kichik "his-tuyg'u" qoidalar. Turnirgacha o'yin to'liq bo'ladi |
| **Q5** (ixtiyoriy, o'qituvchi qarori) | J-7 garnizon, J-11 bino egallash, J-10 aerodrom joyi, J-9 mina zararsizlantirish, A-11 mudofaa aylanasi, A-13, U-3, U-4, U-7 | Qonun 07 Q5 ro'yxati + shu o'rganuv ochgan bandlar |
| **Q6 — Generals chuqurligi** (yangi, shu hujjat bilan) | R-1, A-1, A-2, A-5, A-6, A-7, A-8, A-10, A-14, J-3, J-5, I-1, I-3, I-4, U-2, U-6, U-8, U-9, T-2, R-2 | Manba kodidan olingan, qonunda hali bandi yo'q yoki yarim mexanikalar. Har biri avval qonunga band bo'lib kiradi |

Tartib ichida bog'liqlik: T-1 → I-6 (taymer pauza) → U-1 (soat holati). R-1 → A-10, J-7 (teglar kerak). A-1 → A-2.
J-3 → J-10 (magazin → aerodrom). Qolganlari mustaqil — "hech kim hech kimni kutmaydi".

**Sessiya hajmi:** Q4 yakuni ≈ 6–8 o'qituvchi sessiyasi (T-1 ning o'zi 3–4), Q5 ≈ 8, Q6 ≈ 12. Har sessiya bitta PR.

## 5. Ataylab olinmaydiganlar

| Generals tizimi | Nega yo'q |
| --- | --- |
| Ittifoqlar, jamoa munosabati | 4 davlat raqobati — o'yin g'oyasi; kuzatuvchi bor |
| Fraksiyaga xos: horde, uzluksiz otish, battle plan, frenzy, propaganda, niqob, tunnel, qora bozor, hacker, bounty, crate | Nusxa bo'lib qoladi; davlatlar `config.js` + zona bilan farq qiladi (qonun README 5) |
| Skript dvigateli (109 shart, 344 harakat), xarita muharriri, `.map` formati | AI va xarita — JS kodi, o'quvchiga tushunarli; skript keraksiz |
| Ierarxik A* bloklari, uyquli update modullari, 30 000 katak zaxirasi | Xarita 96×96, birlik 60 — unumdorlik yetarli |
| Lockstep tarmoq, run-ahead, GameSpy, NAT | Onlayn rejim oddiy ws bilan ishlaydi; R-2 faqat nazorat yig'indisi |
| Tajriba XP qiymati (narxga bog'liq) — bizda o'ldirish soni | Soddaroq, o'quvchiga tushunarli; farq qonun 02-5 da yozilgan |
| Qo'shiluvchi bonus stacki | Ko'paytma soddaroq, J-4 bilan qonunda qotiriladi |
| Global birlik chegarasi yo'q (Generals) — bizda `UNIT_CAP 60` | Brauzer unumdorligi; Germaniya cheksiz (01-21) |
| Ezish darajalari (CrusherLevel 1–3) | Faqat tank/piyoda yetarli |
| Asl nomlar, rasm, ovoz, musiqa, xaritalar | Huquq va o'z uslubimiz (README 5) |

## 6. Keyingi qadam

1. Shu hujjat to'plami PR bilan `main`ga (o'qituvchi, 2026-12-20).
2. Birinchi yadro sessiyasi: **T-1** — qonun 03-4…6 bandlarini "Bizda" raqamlari bilan to'ldirish, `RANK`/`GENERAL_POWERS`
   konstantalari, `BUY_POWER`/`USE_POWER`, testlar. Keyin Fozilga HUD paneli (SO'ROV emas — qonun 04-6 da bor).
3. Har o'quvchi uchun bu hujjatdan o'z zonasiga tegishli bandlar: Savron (R-1 teglar — yadro, lekin kontrakt egasi),
   Sardor (A-1…A-3 yo'l topish — yadro, u Sardor moduli; `aiPersonality.teams`), Salohiddin (J-3 magazin balans ta'siri,
   A-11 base.js), Fozil (U-1…U-9, A-12 nishoni ko'rinishi).
