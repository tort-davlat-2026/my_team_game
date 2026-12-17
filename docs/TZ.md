# "To'rt davlat": harbiy strategiya o'yini uchun texnik topshiriq (umumiy)

Muallif: o'qituvchi Mashrab · 2026-yil 10-dekabr

Shaxsiy TZ'lar: [Savron](tz/savron.md) · [Sardor](tz/sardor.md) · [Salohiddin](tz/salohiddin.md) · [Fozil](tz/fozil.md)

## Loyiha haqida

"To'rt davlat" brauzerda ishlaydigan 2D real vaqt strategiya (RTS) o'yini. Xaritada 4 ta davlat bor, har birining o'z harbiy bazasi bor va ular resurs uchun hamda bir-biriga qarshi jang qiladi. Kodni to'liq Claude yozadi. Har bir o'quvchi o'z Claude'iga ko'rsatma beradi, natijani o'ynab tekshiradi va GitHub'ga yuklaydi.

**Jamoa va mas'uliyat:** har bir o'quvchi bitta davlat va Yadroning bitta qismi uchun javob beradi. Shunday qilinsa, Yadro 4 kishi orasida teng bo'linadi va hech kim boshqalarni kutib qolmaydi.

| O'quvchi | GitHub | Davlat | Yadrodagi qismi |
| --- | --- | --- | --- |
| Savron | @Savronbek12 | AQSh | Simulyatsiya asosi, xarita, kontraktlar, birlashtirish (jamoa sardori) |
| Sardor | @saxobesanov2-hash | Rossiya | Birliklar: harakat, yo'l topish, jang |
| Salohiddin | @alizoyka-cloud | Britaniya | Iqtisod, binolar, qobiliyatlar, balans tekshiruvi |
| Fozil | @Jumanovv | O'zbekiston | Interfeys, AI raqib, kuzatuvchi rejimi, turnir, saytga joylash |

GitHub: tashkilot [tort-davlat-2026](https://github.com/tort-davlat-2026), repo [my_team_game](https://github.com/tort-davlat-2026/my_team_game). O'qituvchi @mamarizayev-mashrab tashkilot egasi bo'lib, jarayonni nazorat qiladi.

**O'yin rejimlari:**

1. **Kuzatuvchi (real vaqtda ko'rish):** 4 davlatni AI boshqaradi, o'yinchi esa jangni jonli kuzatadi. Ekranda har bir davlatning kuchi, puli va hududi grafikda ko'rinib turadi. Tezlikni x1 dan x10 gacha oshirish mumkin.
2. **Bitta o'yinchi:** o'yinchi bitta davlatni tanlab, qolgan 3 ta AI davlatga qarshi o'ynaydi.
3. **Onlayn (2-bosqich, ixtiyoriy):** 4 o'quvchi 4 ta kompyuterdan bir-biriga qarshi o'ynaydi. Arxitektura buni boshidan hisobga oladi, lekin 1-bosqich tugamaguncha boshlanmaydi.

O'yin har doim internetdagi saytda turadi va `main`ga har bir o'zgarish qo'shilganda avtomatik yangilanadi.

**Hurmat qoidasi:** davlatlar faqat rang, nom va o'yin uslubi bilan farq qiladi. Haqiqiy bayroqlar, siyosatchilar, haqoratli matn va qon ishlatilmaydi. Jang multfilmdek, o'yin esa xayoliy turnir sifatida taqdim etiladi.

## O'yin qoidalari

> **O'yin qonuni:** [docs/qonun/](qonun/README.md) — Generals uslubidagi to'liq qoidalar va ular qaysi bosqichda
> (Q1–Q5) kirishi. Quyidagi qiymatlar — hozirgi (Q1) holat; bosqich kontraktga kirganda tegishli qator eskiradi
> va qonun + `CONTRACTS.md` to'g'ri hisoblanadi.

Quyidagi raqamlar hamma davlat uchun **asosiy qiymatlar**. Davlatlar ularni faqat Balans tizimi ruxsat bergan doirada o'zgartiradi. Raqamlar `src/sim/core/constants.js` faylida bir marta yoziladi va boshqa hech qayerda takrorlanmaydi.

**Xarita:** hozir 256×256 plitka (1 plitka 32 px), ya'ni 8192×8192 px, bazalar devorsiz va qoya halqasisiz, xarita o'rtasidan xoch shaklida ikki keng daryo o'tadi (ko'priklar bilan; qirg'oqda port qurib kema chiqarish mumkin), har davlat zonasi 24×24, burchakdan 6 plitka ichkarida. Ko'llar, o'rmon, yakka daraxtlar, bulutlar, markazda xarobalar. **Zona Generals'dagidek:** tepalikda, atrofi qoya, ichiga 3 ta kirish yo'li; yonida o'z "uy qudug'i"; o'yin **faqat shtab** bilan boshlanadi (pul 1090), bazani o'yinchi o'yin davomida o'zi quradi. **Tuman** (Generals'dagidek): har davlat faqat o'z askari va binosi ko'rgan joyni ko'radi — dushman zonasini topish uchun razvedka kerak. Qoida hamma uchun bir xil. Xarita 4 tomonga **simmetrik**.
Xaritani (kattalik, zona o'lchami va joyi, ko'l, o'rmon, daraxtlar, quduqlar, bulutlar, tuman) **o'qituvchi** `src/xarita/xarita.js` faylida istalgan payt o'zgartiradi; tekshirish: `npm run xarita`. Kodda 96 yoki 24 qotirib yozilmaydi.

```
+---------------+---------------+
| AQSh (Savron) |   Rossiya     |
|  baza 24x24   |  (Sardor)     |
|         [N]   [N]             |
|       [N]  KO'L  [N]          |
|       [N]  [N]                |
| Britaniya     |  O'zbekiston  |
| (Salohiddin)  |  (Fozil)      |
+---------------+---------------+
[N] = neft qudug'i (jami 8 ta), markazda ko'l va o'rmonlar
```

- Har bir bazaning hududi burchakda, 24×24 plitka. O'quvchi o'z bazasini doim **chap-yuqori burchak** uchun loyihalaydi, Yadro esa uni o'z burchagiga avtomatik aks ettiradi.
- Markazda: ko'l (o'tib bo'lmaydi), o'rmon bo'laklari (o'tib bo'lmaydi), 8 ta neft qudug'i.

**Resurs: pul.**

- Boshlang'ich pul: 300. Shtab har soniyada +4 beradi.
- Neft qudug'i har soniyada +2 beradi. Uni egallash uchun o'z piyoda askaring quduqdan 2 plitka ichida 8 soniya tursa bo'ladi. Shu vaqtda yaqinida dushman bo'lmasligi kerak.

**Binolar:**

| Bino | Narx | Jon (hp) | O'lcham | Vazifa |
| --- | --- | --- | --- | --- |
| Shtab | boshida bor | 2000 | 4×4 | Daromad. Yo'q qilinsa, davlat o'yindan chiqadi |
| Kazarma | 150 | 600 | 3×3 | Piyoda askar chiqaradi |
| Zavod | 300 | 900 | 4×3 | Tank va artilleriya chiqaradi |
| Mudofaa minorasi | 120 | 500 | 2×2 | 6 plitka masofaga soniyasiga 12 zarar |
| Devor (1 plitka) | 10 | 200 | 1×1 | To'siq |

Qurilish vaqti narx ÷ 20 soniya. Bino faqat o'z hududida quriladi: shtab yoki o'z binolaringdan 10 plitka radiusda.

**Birliklar (asosiy qiymatlar):**

| Birlik | Narx | Jon | Zarar (soniyasiga) | Masofa (plitka) | Tezlik (plitka/s) | Tayyorlanish |
| --- | --- | --- | --- | --- | --- | --- |
| Piyoda | 50 | 100 | 10 | 4 | 1.6 | 5 s |
| Tank | 200 | 450 | 35 | 5 | 1.2 | 12 s |
| Artilleriya | 250 | 200 | 60 (1 plitka radiusga) | 9 (yaqini 3) | 0.9 | 15 s |
| Maxsus birlik | davlatga qarab | | | | | |

- Tank piyodaga +50% zarar beradi, piyoda tankka −50%. Artilleriya binolarga +50% zarar beradi.
- Bir davlatda bir vaqtda ko'pi bilan 60 ta birlik bo'ladi.
- Har bir davlatda bitta **maxsus qobiliyat** bor (Q tugmasi, qayta tiklanish vaqti bilan).

**G'alaba:** shtabi yo'q qilingan davlat o'yindan chiqadi va uning barcha birlik hamda binolari yo'qoladi. Oxirgi qolgan davlat g'olib bo'ladi. O'yin 25 daqiqada tugamasa, eng ko'p ochko to'plagan davlat g'olib. Ochko = tirik qo'shin qiymati + yo'q qilingan dushman qiymati + har bir quduq uchun 50.

**Boshqaruv (o'yinchi uchun):** sichqoncha bilan bosish yoki ramka chizib tanlash, o'ng tugma bilan yurish yoki hujum, pastki panelda qurilish menyusi, Q tugmasi maxsus qobiliyat. Kamera WASD yoki ekran chetlari bilan suriladi, g'ildirak bilan yaqinlashtiriladi.

1-bosqichda "tuman" (fog of war) bo'lmaydi: hamma narsa ko'rinadi.

## Arxitektura

O'yin ikki qatlamga bo'linadi: **simulyatsiya** (o'yin mantig'i, Phaser'siz sof JavaScript) va **ko'rinish** (Phaser, faqat chizadi va tugmalarni o'qiydi). Bu bo'linish uchta narsani beradi: kuzatuvchi rejimida o'yinni x10 tezlikda yurgizish, AI turnirini brauzersiz Node'da ishga tushirish va keyinchalik onlayn rejimda shu simulyatsiyani serverga ko'chirish.

**Texnologiya:** JavaScript (ES modullar), Phaser 3, Vite, Vitest (testlar), ESLint, Node 20. Hamma versiyalar `package-lock.json` va `.nvmrc` da qotiriladi.

**Papkalar va egalari:**

```
src/
  sim/                         <- PHASER IMPORT QILINMAYDI
    core/      Simulation.js World.js Rng.js Commands.js Events.js Grid.js MapGen.js constants.js   [Savron]
    units/     Unit.js Pathfinding.js Combat.js Projectile.js unitTypes.js                      [Sardor]
    economy/   Economy.js Building.js buildingTypes.js Abilities.js                              [Salohiddin]
    balance/   validateCountry.js costFormula.js                                                 [Salohiddin]
    ai/        AIController.js                                                                    [Fozil]
  view/
    GameScene.js MapRenderer.js CameraControl.js                                                 [Savron]
    UnitRenderer.js Selection.js                                                                  [Sardor]
    BuildingRenderer.js BuildMenu.js                                                              [Salohiddin]
    HUD.js Minimap.js StatsPanel.js MenuScene.js ResultScene.js                                  [Fozil]
  countries/
    index.js   (4 davlat ro'yxati, faqat Savron)
    _template/ (namuna davlat)                                                                    [Savron]
    createAI.js (zona.js dagi AI yoki umumiy AI)                                                 [Savron]
    usa/ [Savron]  russia/ [Sardor]  britain/ [Salohiddin]  uzbekistan/ [Fozil]
               har birida: config.js  base.js  special.js  zona.js  + xohlagan yangi fayl (ERKIN ZONA)
  xarita/xarita.js  (xarita rejasi: kattalik, zona, ko'l, o'rmon, quduqlar)                      [O'qituvchi]
  main.js                                                                                         [Savron]
tools/tournament.js                                                                               [Fozil]
tools/validate.js                                                                                 [Salohiddin]
tools/xarita.js   (npm run xarita — xaritani ko'rish va tekshirish)                              [O'qituvchi]
tests/                         (har kim o'z moduli uchun)
.github/workflows/  ci.yml deploy.yml                                                             [Fozil]
.github/CODEOWNERS                                                                                [Savron]
CONTRACTS.md  PROGRESS.md                                                                         [Savron]
```

**Simulyatsiyaning asosiy qoidalari:**

- Simulyatsiya qat'iy qadam bilan yuradi: soniyasiga 10 ta "tik" (har biri 100 ms). Ko'rinish qatlami ikki tik orasidagi harakatni silliq qilib chizadi.
- Tasodifiy sonlar faqat `world.rng` dan olinadi (urug'li, seeded). `Math.random()` va `Date.now()` simulyatsiya ichida taqiqlanadi. Shunda bir xil urug' bilan o'yin har safar aynan bir xil o'tadi.
- Simulyatsiyaga hech kim to'g'ridan-to'g'ri tegmaydi. Har bir harakat **buyruq** orqali yuboriladi: `sim.issueCommand(countryId, cmd)`.
- Natijalar **hodisa** (event) sifatida chiqadi: `sim.events.on('unitKilled', fn)`.

**Boshqaruvchi (Controller):** har bir davlatni bitta boshqaruvchi yuritadi. Uning yagona metodi: `onTick(view) -> buyruqlar[]`.

| Boshqaruvchi | Kim yozadi | Qachon |
| --- | --- | --- |
| HumanController (sichqoncha va klaviatura) | Sardor (Selection.js) | 1-bosqich |
| AIController | Fozil | 1-bosqich |
| NetworkController (server orqali) | keyin kelishiladi | 2-bosqich |

**Kontrakt birinchi, kod keyin:** 1-kuni Savron `CONTRACTS.md` faylini va barcha modullarning "bo'sh" versiyalarini (stub) yozadi. 2-kundan boshlab har kim o'z stub'ini haqiqiy kod bilan almashtiradi, o'yin esa har kuni ishga tushadigan holatda qoladi. Kontraktni o'zgartirish faqat jamoa kelishuvi va Savronning PR'i orqali.

**Davlat zonasi — erkin va mustaqil:** har o'quvchining `src/countries/<id>/` papkasi uning erkin zonasi. Baza joylashuvi erkin (binolar soni, devor, bezak), faqat adolat qoidalari qoladi: shtab 1 ta, boshlang'ich binolar narxi ≤ 790, markazga 2 ta chiqish, 8 ballik balans. `zona.js` orqali o'z AI'si va o'z binolari, birliklari, bezaklari rasmini berishi mumkin — bermasa umumiy versiya ishlaydi. Papka boshqa davlat papkasiga bog'lanmaydi, shuning uchun hech kim boshqasini kutmaydi (CONTRACTS.md §9.4).

**Davlatlar ro'yxati qotirilgan:** `src/countries/index.js` boshidanoq 4 davlatni import qiladi, har bir papka esa `_template` nusxasi sifatida boshlanadi. Bir davlat kechiksa ham o'yin namuna davlat bilan ishlayveradi.

## Balans tizimi

**1. Ball byudjeti (`config.js` da):** har davlatda 8 ball bor.

- Piyoda, tank va artilleriyaning jon, zarar, tezlik, masofa va narx ko'rsatkichlarini −20% dan +20% gacha, 5% qadam bilan o'zgartirish mumkin.
- Har bir foydali +5% (yoki narxning −5%) 1 ball turadi. Har bir zararli o'zgarish 1 ball qaytaradi.
- **Maxsus birlik:** ko'rsatkichlari erkin tanlanadi, narxini `costFormula.js` avtomatik hisoblaydi. Umumiy kuchi tankning 1.6 baravaridan oshmaydi.
- **Maxsus qobiliyat:** Yadrodagi 5 ta shablondan biri, parametrlari ruxsat etilgan oraliqda. Qayta tiklanish vaqti kuchidan avtomatik hisoblanadi, kamida 60 soniya.

| Qobiliyat shabloni | ID | Nima qiladi | Sozlanadigan parametrlar |
| --- | --- | --- | --- |
| Havo zarbasi | `airStrike` | Tanlangan joyga 3 soniya ichida zarar | radius 2–4, zarar 100–250 |
| Muzlatish | `freeze` | Hududdagi dushmanlarni sekinlashtiradi | radius 3–5, sekinlash 30–60%, 5–10 s |
| Kamuflyaj | `camouflage` | O'z birliklarini ko'rinmas qiladi | birlik soni 5–15, 8–15 s |
| Safarbarlik | `mobilize` | Shtab yonida bepul piyoda askarlar | 4–10 askar |
| Mustahkam mudofaa | `fortify` | Binolarni ta'mirlaydi va kuchaytiradi | ta'mir 20–50%, zirh +20–40%, 10 s |

- **Boshlang'ich baza (`base.js` da):** shtab, 1 kazarma, 2 minora va 40 tagacha devor plitkasi. Markazga kamida 2 ta, har biri 3 plitka kenglikdagi chiqish yo'li shart.

`validateCountry.js` bu qoidalarning hammasini tekshiradi; qoidaga mos kelmaydigan davlat bilan o'yin ishga tushmaydi va aniq sabab yoziladi.

**2. AI turniri:** `npm run tournament -- --games 40` brauzersiz, Node'da 40 o'yinni o'tkazadi (4 davlatni bir xil AI boshqaradi). Natija `public/tournament-results.json` ga yoziladi.

| Ko'rsatkich | Me'yor | Me'yordan chiqsa |
| --- | --- | --- |
| Har bir davlatning g'alaba ulushi | 15–35% | O'sha davlat egasi o'z config.js ini sozlaydi |
| O'rtacha o'yin davomiyligi | 8–20 daqiqa (o'yin vaqti) | Salohiddin daromad yoki narxlarni ko'rib chiqadi |
| 25 daqiqaga yetgan o'yinlar | 20% dan kam | Fozil AI hujum mantig'ini kuchaytiradi |

Balansga ta'sir qiladigan har bir PR tavsifida turnir natijasi o'zgarishdan oldin va keyin ko'rsatiladi.

## Kutiladigan xatolar va ularning oldini olish

| # | Xavf | Qanday bilinadi | Oldini olish | Mas'ul |
| --- | --- | --- | --- | --- |
| 1 | Har kim o'z askar yoki jang tizimini yozadi | Davlatlar bir-biri bilan jang qila olmaydi | Kontrakt birinchi, davlatlar faqat config bilan farq qiladi | Savron |
| 2 | Claude boshqa birovning faylini o'zgartiradi | PR'da begona fayllar | CLAUDE.md qoidalari, CODEOWNERS, egasi tasdiqlamaguncha merge yo'q | Hamma |
| 3 | Bir davlat juda kuchli | Turnirda g'alaba ulushi > 35% | Ball byudjeti, validator, turnir | Salohiddin |
| 4 | Birliklar tiqilib qoladi | Qo'shin bir joyda titraydi | A* yo'l topish, itarilish, 3 s dan keyin yo'lni qayta hisoblash | Sardor |
| 5 | Ko'p birlikda o'yin qotadi | FPS < 30 | 60 birlik chegarasi, yo'l topish navbati, pooling | Sardor, Fozil |
| 6 | Natija har safar har xil | Xatoni qaytarib bo'lmaydi | Urug'li tasodif, ESLint taqiqlari | Savron |
| 7 | `main` buziladi, sayt ochilmaydi | Oq ekran | CI: lint, test, validate, qisqa turnir, build | Fozil |
| 8 | Claude kontraktni "unutadi" | Import xatosi, undefined | CLAUDE.md, CONTRACTS.md, PROGRESS.md har sessiyada o'qiladi | Hamma |
| 9 | O'quvchi orqada qoladi | Qism stub holatida | Stub'lar bilan o'yin ishlaydi, qism qayta taqsimlanadi | Savron |
| 10 | Bitta faylni ikki kishi o'zgartiradi | Git CONFLICT | Har faylning bitta egasi, kichik PR'lar | Hamma |
| 11 | Node/paket versiyalari har xil | Birida ishlaydi, boshqasida yo'q | `.nvmrc`, `package-lock.json`, `npm ci` | Savron |
| 12 | AI juda sust yoki juda kuchli | O'yin 25 daqiqaga yetadi yoki 3 daqiqada tugaydi | Turnir me'yorlari, 3 qiyinlik darajasi | Fozil |
| 13 | Baza birliklarni qamab qo'yadi | Birlik kazarmadan chiqmaydi | Validator chiqish yo'llarini tekshiradi | Salohiddin |
| 14 | Aks ettirilgan baza xaritadan chiqadi | Bino yarmi ko'rinmaydi | Koordinatalar 0–23, validator | Savron |
| 15 | Qobiliyat tizimni buzadi | NaN zarar | Faqat Yadro shablonlari | Salohiddin |
| 16 | O'yin tugamaydi | G'olib yo'q | `countryEliminated`, `gameOver` testlari | Savron |
| 17 | Siyosiy/haqoratli kontent | PR'da shunday narsa bor | Hurmat qoidasi, PR ko'rib chiqish | Hamma |
| 18 | Onlayn rejim erta boshlanadi | 3-haftada asosiy o'yin ishlamaydi | Onlayn faqat yakuniy tekshiruvdan keyin | Savron |

## Ish jadvali

| Davr | Savron (AQSh) | Sardor (Rossiya) | Salohiddin (Britaniya) | Fozil (O'zbekiston) | O'tish sharti |
| --- | --- | --- | --- | --- | --- |
| 1–2-kun | Repo skeleti, CONTRACTS.md, barcha stub'lar, constants.js | Kontraktni o'qib, savollar | Kontraktni o'qib, savollar | CI va deploy | Stub'lar bilan bo'sh xarita saytda ochiladi |
| 1-hafta | Simulation, World, Rng, Grid, MapGen, GameScene, kamera | Unit, harakat, A*, tanlash va buyruq | Economy, binolar, qurilish, ishlab chiqarish | HUD, minimap, menyu, oddiy AI | Askar chiqarib yurgizish mumkin |
| 2-hafta | Hodisalar, g'alaba, aks ettirish, base.js yuklash | Jang, o'qlar, artilleriya, chizish | Qobiliyatlar, validator, costFormula, quduqlar | AI hujumi, kuzatuvchi rejimi, grafiklar | 4 AI jang qilib, o'yin tugaydi |
| 3-hafta | AQSh | Rossiya | Britaniya | O'zbekiston, turnir | 4 davlat validatordan o'tadi |
| 4-hafta | Birlashtirish, xatolar | Unumdorlik | Balans | Natija sahnasi, sayqal | Yakuniy ro'yxat bajarilgan |
| 5+ (ixtiyoriy) | Onlayn: server | Sinxronlash | Lobby | Onlayn interfeys | Alohida TZ |

Har kuni boshida `git pull origin main` (Claude Code'da buni sessiya boshi hook'i o'zi tekshiradi), har qadam oxirida `PROGRESS.md` ga 1 qator va `jurnal/<ism>.md` ga yozuv.

## Birlashtirish, GitHub va natijani real vaqtda ko'rish

**GitHub sozlamalari (o'qituvchi bajargan):**

1. Tashkilot va ochiq repo yaratilgan. O'quvchilar Member (yozish huquqi bilan).
2. `main` himoyalangan: PR majburiy, 1 ta tasdiq. CI paydo bo'lgach, "CI o'tishi shart" qoidasi qo'shiladi.
3. `.github/CODEOWNERS` (Savron yaratadi): har papkaning egasi + o'qituvchi.

**Ish sikli:** `git checkout main` → `git pull` → `git checkout -b <ism>/<vazifa>` → Claude bilan bitta qadam → `npm run dev` va `npm test` → commit → `git push -u origin <branch>` → PR → CI yashil → bitta sherik tasdiqlaydi → merge.

**CI (har bir PR'da):** `npm ci` → `npm run lint` → `npm test` → `npm run validate` → `npm run tournament -- --games 4 --quick` → `npm run build`.

**Real vaqtda ko'rish:**

- **Sayt:** `main`ga har merge'dan keyin https://tort-davlat-2026.github.io/my_team_game/ yangilanadi.
- **Kuzatuvchi rejimi:** 4 AI jangi jonli, yon panelda grafiklar, pastda hodisalar lentasi.
- **Statistika sahifasi:** so'nggi turnir natijasi.
- **Takrorlash:** `?seed=12345` bilan aynan bir xil o'yin.

**Birlashtirish tartibi:**

1. Yadro qismlari 2-hafta oxirigacha `main`da. Shu vaqtgacha davlatlar `_template` bilan o'ynaydi.
2. 3-haftada davlatlar alohida PR bilan: AQSh, Rossiya, Britaniya, O'zbekiston. Har biridan keyin 10 o'yinlik turnir.
3. 4-hafta boshida 40 o'yinlik turnir va balans PR'lari.
4. Yakuniy versiyaga `v1.0` tegi.

## Yakuniy tekshirish ro'yxati

- [ ] Sayt ochiladi, "Kuzatish" va "O'ynash" rejimlari ishlaydi
- [ ] 4 davlat validatordan xatosiz o'tadi
- [ ] Kuzatuvchi rejimida 4 AI o'yinni oxirigacha o'ynaydi va g'olib e'lon qilinadi
- [ ] Bitta o'yinchi rejimida bino qurish, askar chiqarish, quduq egallash va qobiliyat ishlaydi
- [ ] Shtabi yo'q qilingan davlat o'yindan chiqadi
- [ ] 25 daqiqa chegarasida ochko bo'yicha g'olib aniqlanadi
- [ ] 40 o'yinlik turnirda har davlatning g'alaba ulushi 15–35%
- [ ] 240 birlikda 30 FPS dan tushmaydi
- [ ] Bir xil `?seed=` bilan o'yin aynan bir xil o'tadi
- [ ] Birliklar hech qayerda tiqilib qolmaydi
- [ ] x1, x2, x5, x10 tezlikda o'yin buzilmaydi
- [ ] Konsolda qizil xato yo'q, CI yashil
- [ ] Haqiqiy bayroq, siyosatchi yoki haqoratli matn yo'q
- [ ] README'da ishga tushirish, boshqaruv va har o'quvchining hissasi yozilgan
