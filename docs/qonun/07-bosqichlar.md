# 07 — Bosqichlar: qaysi qoida qachon, qayerda (yadro va zona)

Hamma o'qiydi. Qonun — maqsad; bu bob — unga **qaysi tartibda** boramiz. Hammasi birdan yozilmaydi: har bosqich
o'yinni ishlaydigan holatda qoldiradi.

## Zona erkinligi

Har bir ishtirokchi o'z davlatining zonasini xohlagancha loyihalaydi. Baza rejasi, yo'llar,
mudofaa chiziqlari, bezaklar, binolar arxitekturasi, texnika ko'rinishi va AI taktikasi
zona egasining tanlovidir.

- Har bir davlatning binolari va qurilmalari boshqa davlatlarnikidan farq qilishi shart.
  Ikki davlatning shtabi, zavodi yoki minorasini bir xil qilib, faqat rangini, nomini
  yoki bayrog'ini almashtirish yetarli emas. Kontur, tom, tayanchlar yoki hajmlarni o'zgartiring.
- Bir xil vazifani turli me'moriy usulda bajaring. Masalan, bir davlat kuzatuv minorasini
  ochiq metall karkasda, boshqasi beton bunker ustida qurishi mumkin.
- Zona egasi `base.js` da reja, `zona.js` da `architecture` yoki o'z chizish funksiyalarini
  belgilaydi. Yangi ko'rinishni 2D va 3D rejimlarida tekshiring. Tayyor bo'lmagan qismlarda
  vaqtincha standart model ishlaydi.
- Umumiy narx, kuch, qurilish maydoni, resurs, tuman va g'alaba qoidalari saqlanadi.
  Bezaklar qo'shimcha zirh yoki resurs bermaydi. Boshqa ishtirokchi zonasini o'zgartirmang.

## Asosiy tamoyil: hech kim hech kimni kutmaydi

O'yin ikki qismdan iborat — xuddi xarita va zona kabi:

| | **Yadro** (umumiy qoidalar) | **Zona** (har davlatniki) |
| --- | --- | --- |
| Nima | Qonundagi hamma umumiy mexanika: pul va iqtisod, qurilish, energiya, jang formulalari, tajriba, g'alaba, tuman, AI qoidalari (raqamlar) | `src/countries/<id>/`: baza (`base.js` — qurish tartibi), o'z AI'si (`zona.createAI`), `config.js` (8 ball, maxsus birlik, qobiliyat, AI xarakteri), rasmlar, papkadagi yangi fayllar |
| Kim yozadi | **Claude markazda** — o'qituvchi sessiyasi (xaritani yozgandek), kontrakt va testlar bilan birga | **Har o'quvchi o'zi**, o'z Claude'i bilan |
| Kutishmi? | O'quvchini kutmaydi | Yadroni ham, sherikni ham kutmaydi |

Qoidalar:
1. **Yadro qonunni o'zi bajaradi.** Mexanika yadroga kirgan zahoti hamma davlatga birdan ishlaydi (masalan, Q2 da shtab
   pul bermaydi — barcha davlatlarda bir vaqtda). O'quvchi uni o'z zonasida qayta yozmaydi va o'zgartirmaydi.
2. **Bermasa — standart.** Zona hali qilinmagan bo'lsa, standart ishlaydi va o'yin to'xtamaydi: AI bermasa — umumiy AI,
   rasm bermasa — umumiy rasm, baza tartibini o'zgartirmasa — eskisi. (Xarita ham shunday: o'qituvchi o'zgartirmasa,
   eskisi qoladi.)
3. **Yadroda hali yo'q narsa — kutilmaydi.** Hozirgi qoida bilan ishlanadi; yangi mexanika kelganda o'z zonangizni
   unga moslaysiz (masalan, Q2 kelgach `base.js` boshiga energiya stansiyasini qo'yasiz).
4. **Claude o'zi nazorat qiladi.** Har o'quvchining Claude'i zona kodini qonun va kontraktga solishtiradi: qiyinlik
   bonus bermaydi, raqam `constants.js` dan, boshqa davlat papkasidan import yo'q, `npm run validate` va testlar o'tadi.
   Zid narsa yozilmaydi; g'oya bo'lsa — QONUN-TAKLIF.

**Bosqich qanday kiradi:** Claude (o'qituvchi sessiyasi) bosqichning yadro qismini qonun bo'yicha yozadi — kod,
`constants.js` raqamlari, `CONTRACTS.md` va testlar **bitta PR**da. Merge bo'lgach — har kim o'z zonasini "Zonada"
ustuni bo'yicha moslaydi, o'z vaqtida. Qonun bandida "⏳ Q<n>" — shu bosqich; yadroga kirgach ✅.

O'quvchilarning TZ'dagi yadro modullari (iqtisod, birliklar, AI, interfeys) bo'yicha boshlangan ishlar davom etsa —
yaxshi, lekin **hech kim ularni kutmaydi**: yadroni oxiriga Claude yetkazadi.

---

## Q1 — Asos (hozir)

| Nima | Qonun | Yadro | Zonada (har kim o'zi) |
| --- | --- | --- | --- |
| Faqat shtab bilan boshlanish, tepalik, 3 kirish, uy qudug'i, tuman | 01-1, 05-2/4, 02-12 | ✅ | `base.js`: binolar tartibi = qurish tartibi |
| Xarita boshidan tumanda (`startExplored`), kirish 5 plitka | 05-4, 05-9 | ✅ | — |
| Qurish va ishlab chiqarish: oldindan to'lov, 100% qaytarish, rally | 01-4, 01-6, 01-14 | ✅ (yadro-iqtisod) | — |
| Quduq egallash (8 s) | 01-10 | ✅ (yadro-iqtisod) | AI'da qaysi quduqqa borish |
| AI qoidalari raqamlari (`AI.*`): 2 s sikl, 30 s qayta qurish, xavfsiz joy, kengayish formulasi, dushman 5 s, nishon usuli, pul ≤ 400 | 06-1…3, 5, 6, 10 | ✅ raqamlar (PR #44); umumiy AI ✅ (yadro-iqtisod) | o'z `createAI` si shu qoidalar bilan; `aiPersonality` — urg'u |
| Mudofaa yoyi, qobiliyat "eng qimmat nuqta"ga | 06-7, 06-8 | 🟡 qobiliyat ✅; minora joyi — base.js da | o'z AI'sida minora joyi va qobiliyat vaqti |

## Q2 — Generals iqtisodi (quruvchi, ta'minot, energiya)

O'yinning eng katta o'zgarishi. Shundan keyin o'yin "Generals'dagidek" o'ynaladi.

| Nima | Qonun | Yadroga (kontrakt) | Zonada (har kim o'zi) |
| --- | --- | --- | --- |
| Quruvchi: boshida 1 ta, shtabda chiqadi; bino quruvchi bilan, 1 jondan o'sadi | 01-1, 01-2, 01-5 | `UNIT_STATS.builder`, BUILD da `builderId`, `BUILDER_REACH` | AI: 2-quruvchi, qurish navbati; quruvchi rasmi (ixtiyoriy) |
| Qurilish radiusi yo'q: ochilgan, bo'sh, yetib boriladigan joy | 01-3 | `REJECT.notExplored`, `noPath`; `BUILD_RADIUS` yo'q | baza tartibi va joylari |
| Bekor qilish 100%, SELL 50% / 6 s, REPAIR 2%/s | 01-6, 01-15, 01-16 | `SELL`, `REPAIR`, `buildingSold`, `SELL_*`, `REPAIR_*` | AI: halok bo'ladigan binoni sotish, ta'mir |
| Ta'minot omborlari, yig'uvchi, ta'minot markazi | 05-3, 01-7…9 | `world.supplies`, `UNIT_STATS.collector`, `BUILDING_STATS.supplyCenter`, `BOX_*`, `COLLECTOR_*` | AI: yig'uvchi soni, kengayish ombori |
| Shtab daromadi 0; quduq: bir martalik + 12 s | 01-10, 01-11 | `HQ_INCOME_PER_SEC = 0`, `WELL_*` | — |
| Energiya va kamomad oqibatlari | 01-13 | `country.power`, `POWER.*`, `BUILDING_STATS[*].power`, `powerChanged` | `base.js`: stansiya birinchilardan |
| Bino zinapoyasi, turga chegara | 03-1, 03-9 | `requires`, `limit`, `REJECT.notUnlocked`, `limitReached` | baza tartibi zinapoyaga mos |
| Navbat 9, CANCEL istalgan o'rindan | 01-14 | `PRODUCTION_QUEUE_MAX = 9`, `CANCEL.index` | — |
| G'alaba: hisobga olinadigan binolar; statistika 7 raqam | 03-10, 03-11 | `checkVictory`, `country.stats` | — |
| Tuman: 5 s kechikish, bino arvohi, yengilganga ochiq; radar | 02-12, 02-13 | `FOG.LINGER_SECONDS`, `world.ghosts`, `view.hasRadar` | — |
| AI yo'llari (markaz / qanot / orqa eshik) | 05-8 | `world.approaches`, `view.approaches` | AI: hujum yo'lini tanlash |
| Interfeys: kontekstli panel, arvoh joylash, "soat", jon chizig'i, xabarlar, pinglar, tugmalar | 04-1…9 | §10 | — |
| AI to'lqinlari, ochilish | 06-4, 06-9 | `AI.*` (to'lqin, kutish) | o'z ochilishi va to'lqin tarkibi |

**Holat (2026-12-16, `oqituvchi/q2-iqtisod`):** ✅ birinchi 8 qator (quruvchi, radiussiz qurish, bekor/sotish/ta'mir,
ta'minot, daromad, energiya, zinapoya, navbat 9) — yadro, standart AI va ko'rinish bilan. ✅ `oqituvchi/q2-golib`: g'alaba va
statistika, tuman (kechikish, arvoh, yengilganga ochiq) va radar. ✅ `oqituvchi/q2-ai`: AI yo'llari, AI to'lqinlari va
ochilish. ⏳ qolgani: interfeys (04). AI'ning binoni sotishi qonun 06 da yo'q — kerak bo'lsa QONUN-TAKLIF.

## Q3 — Jang chuqurligi (zirh, tajriba, ezish)

| Nima | Qonun | Yadroga (kontrakt) | Zonada (har kim o'zi) |
| --- | --- | --- | --- |
| Zarar turi × zirh jadvali | 02-2 | `ARMOR_TABLE`, `damageType`, `armorType` | `config.special.damageType` |
| Raketachi piyoda | 02-1, 03-2 | `UNIT_STATS.rocket` | ball taqsimoti, AI tarkibi |
| Ezish, holat chegaralari | 02-6, 02-7 | `crusher`, `crushable`, `HEALTH_STATES` | rasm: shikast holati (ixtiyoriy) |
| Tajriba (4 daraja, bonuslar, o'zi tuzalish) | 02-5 | `unit.veterancy`, `unit.xp`, `VETERANCY.*`, `unitPromoted` | AI: tajribalini asrash |
| Quvish chegarasi, GUARD, yo'l nuqtalari, majburiy otish | 02-4, 04-3 | `GUARD`, `order.waypoints`, `CHASE_*` | AI: qo'riqlash |
| Egallash yaxshilashi va CAPTURE | 02-9, 01-10 | `CAPTURE`, `RESEARCH` | AI: qachon egallash |
| Zavod/kazarma yonida ta'mir; tumanni ochish radiusi | 01-16, 02-12 | `REPAIR_REACH`, `FOG.CLEAR_FACTOR` | — |
| Daraja belgilari, kursorlar | 04-7 | — | — |

## Q4 — Texnologiya va general

| Nima | Qonun | Yadroga (kontrakt) | Zonada (har kim o'zi) |
| --- | --- | --- | --- |
| Texnologiya markazi, daromad binosi | 03-1, 01-12 | `BUILDING_STATS.techCenter`, `incomeBuilding` | baza tartibi |
| Yaxshilashlar | 03-3 | `RESEARCH`, `UPGRADES`, `country.upgrades` | AI: yaxshilash tartibi |
| ✅ General unvoni va kuchlari (davlat kuchi = `config.ability`; 2026-12-20, manba-kod T-1) | 03-4…6 | `country.rank*`, `RANK.*`, `BUY_POWER`, `USE_POWER {power}`, `GENERAL_POWERS`, `GeneralPanel` (Z) | `config.aiPersonality.powerOrder` |
| Strategik qurol, ochiq taymer, ogohlantirishlar | 03-7, 03-8, 04-11 | `world.superweapons`, `superweapon*` hodisalari | `config.superweapon`: nur / zalp / bomba |
| Artilleriya va maxsus birlik talablari | 03-2 | `UNIT_STATS[*].requires` | — |
| Minalar (Salohiddin #80, o'qituvchi qarori 2026-12-19: Q5 dan Q4 ga) | 02-11 | `UPGRADES.mines`, `MINES`, `world.mines` | AI: yaxshilash tartibi |
| Havo kuchlari va aerodrom hamma davlatga (Sardor #73, Fozil; 2026-12-19) | 02-1, 02-15 | `BUILDING_STATS.airfield`, `fighter`, `attackJet`, `helicopter`, `drone`, `zenit`, `ANTI_AIR` | `zona.skin`, AI: havo |
| Strategik qurol raqib strategik qurolini bir zarbada yo'q qiladi (#96); bomba yonib turgan zonasi (#84) | 03-7 | `SUPERWEAPON_KILLS_SUPERWEAPON`, `SUPERWEAPONS.bomba.fire`, `world.fires` | AI: zonadan qochish |
| Pastki buyruq paneli hamma davlatga (Sardor #74, Salohiddin #79) | 04-1 | — (ko'rinish) | `zona.skin` portretlari, `config.emblem` |
| Kamuflyajni buzish: otish va minora-aniqlovchi (Salohiddin #81, o'qituvchi qarori 2026-12-20: Q5 dan Q4 ga) | 02-10 | `CAMOUFLAGE_BREAK`, `detectHidden` | AI: kamuflyajga qarshi minora |
| Pul manbalari belgisi va davlatlar ro'yxati interfeysda (Salohiddin #78, Sardor #25; 2026-12-20) | 04-14 | — (ko'rinish, `getView` ma'lumoti yetarli) | Fozil: HUD, Minimap, MapRenderer |

## Q5 — Ixtiyoriy (vaqt qolsa, o'qituvchi qarori bilan)

Garnizon binolari (02-8, 05-5), neytral shifoxona va ta'mirxona (05-6), nur strategik qurolini yurgizish (03-7),
transport vertolyoti (02-15). ✅ 2026-12-20: dushman binosini egallash (02-9), reaktivlar chegarasi (02-15), AI ta'miri (06-2), garnizon (02-8, 05-5), mudofaa aylanasi (06-8).

## Q6 — Generals chuqurligi (manba kodi o'rganuvidan, 2026-12-20)

EA manba kodini o'rganish ochgan mexanikalar — yo'l zonalari, magazin va qayta yuklash, javob hujumi, AI sur'ati va
jamoa shablonlari, arvoh binolar, birlik teglari va boshqalar. To'liq ro'yxat, tartib va kim qilishi:
[docs/manba-kod/06-reja.md](../manba-kod/06-reja.md). Har band avval shu qonunga yoziladi, keyin kod. Q4 yakuni va Q5
bandlari ham o'sha rejada aniqlashtirilgan (T-1 general kuchlari — eng muhim).

**Holat (2026-12-20):** yadro bandlari hammasi ✅ — R-1 teglar, J-3 magazin, A-1 yo'l hududlari, J-5 davolash stack emas,
A-14 arvoh binolar (bor edi), A-6 javob hujumi, A-7 AI sezgirligi, T-2, A-5 HUNT, I-3 eshik, I-4 bekor quruvchi, A-8 AI
sur'ati, A-9, A-10 jamoa shablonlari, A-2 A* sifati, R-2 onlayn checksum, I-1, J-4 (PR #110–#119, CONTRACTS 1.15 → 1.24).
Qolgani — interfeys U-1…U-9 (04-bob, Fozil zonasi); zonalar `aiPersonality.teams` berishi mumkin.

---

## TZ bilan munosabat

`docs/TZ.md` dagi o'yin qoidalari — **Q1 holati**. Har bosqich yadroga kirganda TZ'dagi tegishli qator eskiradi,
qonun va kontrakt to'g'ri hisoblanadi. Doim o'zgarmaydigan farqlar (Generals'dan ataylab): barcha davlatlar bir xil qoida bilan,
`UNIT_CAP` 60, 25 daqiqa va ochko, 3D ko'rinish (burish bor, qiyalik o'zgarmas; 2D — zaxira), tugmalar (04-3), rasm va ovoz — faqat o'yinning dizayn kutubxonasidan (skill `oyin-dizayni`).

## Ish jadvaliga ta'siri

Yadro bosqichlari o'qituvchi sessiyasida, o'z tezligida. O'quvchilar har kuni o'z zonasi ustida ishlaydi; har bosqich
merge bo'lgach turnir (`npm run tournament`) hamma davlatni yangi qoidalar bilan tekshiradi.
