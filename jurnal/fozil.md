# Jurnal: Fozil (@Jumanovv) - O'zbekiston, interfeys, AI, CI

Eng yangi yozuv tepada. Shakl: [README](README.md).

## 2026-12-18 (4) · fozil/hud-tuzatish · PR (yangi)
**Holat:** tugadi (review kutyapti; #88 va #90 ga bog'liq emas)
**Qildim:** (1) Taktik xarita kichik ekranda qurilish panelining o'ng chetini ("Ta'mir", "Sotish") yopardi — endi panel ustiga ko'tariladi, keng ekranda burchakda qoladi (`minimapOrigin`). (2) Status barda asbob chizig'i "TAYYOR" yozuviga tegardi — panel 48 → 53 px, chiziq yozuvdan pastda. (3) 1024 px ekranda x5/x10 tugmalari ekrandan chiqib ketardi — endi davlat belgisi va kataklar ixchamlashadi (`fitPanel`), yozuv kesilmay kichrayadi. (4) `AIController.test.js` dagi "bir xil urug'" testiga 20 s vaqt berildi: kompyuter band bo'lsa 5 s ga sig'masdi, yolg'iz ~1 s. 14 ta yangi test. Brauzerda 1280, 1024 va 1920 px da ko'rildi.
**Fayllar:** src/view/Minimap.js, src/view/HUD.js, tests/view/HudLayout.test.js, tests/ai/AIController.test.js, PROGRESS.md, jurnal/fozil.md
**Boshqalarga ta'siri:** @Salohiddin — `BuildMenu.rect` endi xarita joyi uchun ham o'qiladi (nomi o'zgarmasin). Germaniya paneliga tegilmadi.
**Keyingi qadam:** AI strategik qurolni "eng qimmat nuqta"ga otsin (qonun 06, 7-band) — o'qituvchi ruxsatidan keyin.
**Davom ettirish uchun:** eni hisobi `HUD.js` dagi `fitPanel` da; 1024 px dan tor ekran hisobga olinmagan.
**To'siq / savol:** `three/Scene3D.js` (o'qituvchi fayli): oyna kattalashganda 3D maydon eski o'lchamda qoladi, `scene.scale` hodisasi faqat Germaniya uchun ulangan.
**O'rgandim:** (Fozil o'zi yozadi)

## 2026-12-18 (3) · fozil/uzbekistan-shakl · PR (yangi)
**Holat:** tugadi (review kutyapti; avval PR #88 merge bo'lishi kerak)
**Qildim:** O'zbekistonga o'z shakli (qonun 07 "Zona erkinligi"): qal'a uslubi — dumaloq g'isht burjlar, kungurali devor, peshtoq, feruza gumbazlar. 11 bino turining hammasi (`detail3D`) va 5 texnika (`vehicleDetail3D`: yonilg'i bochkalari, minorada dumaloq qalqon, yuk savati). 2D uchun `architecture`. Faqat ko'rinish, kuch o'zgarmadi. 29 ta yangi test, jami 628 o'tdi. Brauzerda ko'rildi: 3D va 2D da shtab; qolgan binolar va texnika — alohida model suratida.
**Fayllar:** src/countries/uzbekistan/rasm3d.js, src/countries/uzbekistan/zona.js, tests/zona/uzbekistan3d.test.js, PROGRESS.md, jurnal/fozil.md
**Boshqalarga ta'siri:** yo'q (faqat O'zbekiston zonasi).
**Keyingi qadam:** 1280 px ekranda taktik xarita qurilish panelining o'ng chetini yopadi; HUD'da qobiliyat chizig'i "TAYYOR" yozuviga tegib turibdi — tuzatish.
**Davom ettirish uchun:** shakllar `rasm3d.js` da: `bastion`, `dome`, `portal`, `rampart` yordamchilari va har bino uchun bitta funksiya.
**To'siq / savol:** ko'p bino bilan FPS o'lchanmadi.
**O'rgandim:** (Fozil o'zi yozadi)

## 2026-12-18 (2) · fozil/uzbekistan-bomba · PR (yangi)
**Holat:** tugadi (review kutyapti)
**Qildim:** O'zbekiston strategik quroli `nur` → `bomba` (Fozil so'rovi): markazda 1750 zarar, 6 plitkada 150 gacha, har 6 daqiqada (qonun 03, 7-band). Raqamlar yadroda, o'zgarmadi. `Superweapon.test.js` dagi O'zbekiston qatori moslandi. Shu kuni PR #82 va #83 o'qituvchining PR #87 orqali main'ga qo'shildi.
**Fayllar:** src/countries/uzbekistan/config.js, tests/core/Superweapon.test.js, PROGRESS.md, jurnal/fozil.md
**Boshqalarga ta'siri:** @Savron — `tests/core/Superweapon.test.js` da faqat O'zbekiston qatori o'zgardi. @Hamma — `npm ci` qiling: main'ga `ws` paketi qo'shilgan, usiz `tests/Online.test.js` ishlamaydi.
**Keyingi qadam:** yangi qoida bo'yicha O'zbekiston bino va texnikasiga o'z shakli (`zona.architecture`, skill oyin-dizayni 8); AI strategik qurolni "eng qimmat nuqta"ga otsin (qonun 06, 7-band).
**Davom ettirish uchun:** `AIController.js` dagi `USE_POWER` qismi hozir superweapon → hq → birinchi dushmanga otadi; `useAbility` dagi nuqta hisobini umumiy qilish kerak.
**To'siq / savol:** Issue #84 (yonib turgan zona) — o'qituvchi javobi.
**O'rgandim:** (Fozil o'zi yozadi)

## 2026-12-18 · fozil/uzbekistan-kuch · PR (yangi)
**Holat:** tugadi (review kutyapti)
**Qildim:** O'zbekiston kuchaytirildi (TZ 2-vazifa, uslub "mustahkam mudofaa va qarshi hujum"), faqat `config.js`: 8 ballning hammasi ishlatildi (avval 0) — piyoda hp +20, piyoda masofa +10, tank narxi −15, artilleriya zarari −5. Maxsus birlik "Tog' otryadi" (piyoda, kazarmada; 750 jon, 35 zarar, piyodaga qarshi ×1.6; kuch ≈ 1.45 × tank, narx ≈ 290). Qobiliyat `fortify` (ta'mir 40%, zirh +30%, tiklanish ≈ 95 s). AI xarakteri: aggression 0.4, expandPriority 0.7, hujum 1800 dan. `npm run validate` o'tdi, 346 test. Shu kuni: PR #20 conflict hal qilindi, PR #26 Approve, PR #70/#71 kontraktiga izoh, Issue #45 "o'qidim".
**Fayllar:** src/countries/uzbekistan/config.js, PROGRESS.md, jurnal/fozil.md
**Boshqalarga ta'siri:** @Salohiddin — validator O'zbekistonni 8/8 ball va `fortify` bilan tekshiradi. Yadroga o'zgarish yo'q.
**Keyingi qadam:** `special.js` rasmini piyoda otryadiga moslash (avval `oyin-dizayni` skilli); turnirda g'alaba ulushini tekshirish.
**Davom ettirish uchun:** branch `fozil/uzbekistan-kuch`. TZ'dagi `counterAttack: true` kontraktda yo'q — qo'shilmadi (kerak bo'lsa SO'ROV Savronga yoki o'z `zona.createAI`).
**To'siq / savol:** —
**O'rgandim:** (Fozil o'zi yozadi)
## 2026-12-18 · fozil/hud-panel · PR (yangi)
**Holat:** tugadi (review kutyapti)
**Qildim:** HUD (status bar) o'qituvchi yuborgan namunalar (Telegram, 5 ta rasm) uslubida qayta chizildi: ekran tepasida bitta keng metall panel — chapda davlat belgisi (rangli qalqoncha + nom), keyin chuqurcha kataklar belgisi bilan (birlik, pul, energiya, quduq, ochko, Q-kuch), vaqt + FPS, o'ngda pauza/tezlik tugmalari; tagida davlat rangi chizig'i. Tor ekranda kataklar kichrayadi. Xabarlar lentasi panel ostiga tushdi. Hamma rang va shrift `ui/military.js` dan; haqiqiy bayroq, gerb, texnika nomi olinmadi (skill oyin-dizayni 12). Lint toza, 374 test.
**Fayllar:** src/view/HUD.js, PROGRESS.md, jurnal/fozil.md
**Boshqalarga ta'siri:** O'qituvchi — PR #70 dagi strategik qurol taymerlari (HUD o'ng-yuqori) yangi panel bilan ustma-ust tushishi mumkin: merge'da taymerlarni panel ostiga ko'chirish kerak. Namunadagi pastki panel (bo'limlar, kartochkalar) — `BuildMenu.js` (yadro), qilinmadi.
**Keyingi qadam:** brauzerda turli ekran enida tekshirish; tanlangan birlik paneli (namunadagi o'ng qism) — joylashuv o'qituvchi qarori.
**Davom ettirish uchun:** branch `fozil/hud-panel`, `HUD.update()` — kataklar ro'yxati (`cells`) va `drawCell`.
**To'siq / savol:** —
**O'rgandim:** (Fozil o'zi yozadi)

## 2026-12-14 · fozil/ci-qatiy · PR (yangi)
**Holat:** tugadi (review kutyapti)
**Qildim:** PR #3 (merge bo'lgan) dagi o'qituvchi va Savron izohlari bo'yicha tuzatish. `ci.yml`: "skript yo'q -> o'tkazib yuborish" olib tashlandi - endi `package.json`, `package-lock.json`, `.nvmrc` yoki `lint/test/validate/tournament/build` skriptlaridan biri yo'q bo'lsa CI yiqiladi (TZ, 7-xavf). `deploy.yml`: vaqtinchalik sahifa olib tashlandi, har doim Vite build (`dist/`) joylanadi; build yiqilsa sayt eski versiyada qoladi. Ikkalasida: `actions/checkout@v7`, `setup-node@v7` (+ `cache: npm`), `upload-pages-artifact@v5`, `deploy-pages@v5` (GitHub'da versiyalar va `path`/`cache` sozlamalari tekshirildi). Job nomi "Tekshiruv" saqlandi (main himoyasida majburiy). Lokal: lint toza, 101 test, validate, turnir (4, quick), build OK.
**Fayllar:** .github/workflows/ci.yml, .github/workflows/deploy.yml, PROGRESS.md, jurnal/fozil.md
**Boshqalarga ta'siri:** @Savron - `package.json` dan `lint/test/validate/tournament/build` skriptlarini o'chirsangiz yoki nomini o'zgartirsangiz, CI qizil bo'ladi. @Hamma - CI endi hech narsani o'tkazib yubormaydi. @O'qituvchi - `base` uchun SO'ROV kerak emas: `vite.config.js` da `base: './'`. `jamoa-bot.yml` hali `checkout@v4` da (sizning faylingiz).
**Keyingi qadam:** TZ 2-qadam (HUD / oddiy AI) - CONTRACTS.md §8.5 asosida.
**Davom ettirish uchun:** branch `fozil/ci-qatiy`; faqat review va merge kerak. Merge'dan keyin Actions'da Deploy yashil ekanini va saytda o'yin ochilishini tekshirish.
**To'siq / savol:** -
**O'rgandim:** (Fozil o'zi aytadi)

