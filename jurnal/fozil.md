# Jurnal: Fozil (@Jumanovv) - O'zbekiston, interfeys, AI, CI

Eng yangi yozuv tepada. Shakl: [README](README.md).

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

