# Jurnal: Fozil (@Jumanovv) - O'zbekiston, interfeys, AI, CI

Eng yangi yozuv tepada. Shakl: [README](README.md).

## 2026-12-18 · fozil/uzbekistan-kuch · PR (yangi)
**Holat:** tugadi (review kutyapti)
**Qildim:** O'zbekiston kuchaytirildi (TZ 2-vazifa, uslub "mustahkam mudofaa va qarshi hujum"), faqat `config.js`: 8 ballning hammasi ishlatildi (avval 0) — piyoda hp +20, piyoda masofa +10, tank narxi −15, artilleriya zarari −5. Maxsus birlik "Tog' otryadi" (piyoda, kazarmada; 750 jon, 35 zarar, piyodaga qarshi ×1.6; kuch ≈ 1.45 × tank, narx ≈ 290). Qobiliyat `fortify` (ta'mir 40%, zirh +30%, tiklanish ≈ 95 s). AI xarakteri: aggression 0.4, expandPriority 0.7, hujum 1800 dan. `npm run validate` o'tdi, 346 test. Shu kuni: PR #20 conflict hal qilindi, PR #26 Approve, PR #70/#71 kontraktiga izoh, Issue #45 "o'qidim".
**Fayllar:** src/countries/uzbekistan/config.js, PROGRESS.md, jurnal/fozil.md
**Boshqalarga ta'siri:** @Salohiddin — validator O'zbekistonni 8/8 ball va `fortify` bilan tekshiradi. Yadroga o'zgarish yo'q.
**Keyingi qadam:** `special.js` rasmini piyoda otryadiga moslash (avval `oyin-dizayni` skilli); turnirda g'alaba ulushini tekshirish.
**Davom ettirish uchun:** branch `fozil/uzbekistan-kuch`. TZ'dagi `counterAttack: true` kontraktda yo'q — qo'shilmadi (kerak bo'lsa SO'ROV Savronga yoki o'z `zona.createAI`).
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

