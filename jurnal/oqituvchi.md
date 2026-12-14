# Jurnal: O'qituvchi (@mamarizayev-mashrab)

Eng yangi yozuv tepada. Shakl: [README](README.md).

## 2026-12-14 · oqituvchi/tz-rossiya-piyoda · PR (yangi)
**Holat:** tugadi (review kutyapti)
**Qildim:** PR #3 (Fozil, CI va deploy) va PR #12 (qo'riqchi testlari, SKILL-TAKLIF #10 yopildi) merge qilindi. PR #6 (Savron, kontrakt v1.2) yangi main bilan alohida papkada tekshirildi: lint toza, 101/101 test, build OK, `src/sim/` da taqiqlangan API yo'q. Shundan keyin tasdiqlandi (Approve). Issue #16 ga javob berildi: `buildTime` modifier bo'lmaydi, Sardorning "piyoda narxi −20%" yechimi qabul qilindi. `docs/tz/sardor.md` matni shunga moslandi.
**Fayllar:** docs/tz/sardor.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** @Savron - PR #6 da `PROGRESS.md` conflict'i bor (PR #3 tufayli): `git merge origin/main`, ikkala qatorni qoldiring, push qiling; yangi CI shu PR'da birinchi marta ishlaydi. @Sardor - Rossiya rejangiz (8 ball) tasdiqlandi, SO'ROV kerak emas. @Hamma - endi har PR'da `Tekshiruv` (CI) ishlaydi.
`main` himoyasida `Tekshiruv` (CI) majburiy status check qilindi (`strict: false` - branch main bilan har doim teng bo'lishi shart emas; 1 tasdiq, force push va o'chirish taqiqi saqlandi).
**Keyingi qadam:** PR #6 merge bo'lgach 1-bosqich boshlanadi. CI'dan oldin ochilgan PR'lar (#6, #11) bir marta `git merge origin/main` + push qilishi kerak, aks holda `Tekshiruv` ishlamaydi va merge bloklanadi.
**Davom ettirish uchun:** PR #6 conflict'i Savronda; PR #11 Salohiddinning review'ini kutyapti.
**To'siq / savol:** Telegram bot tokenini @BotFather'da `/revoke` qilib yangilash hali qilinmagan.

## 2026-12-10 (kech) · oqituvchi/skill-taklif-10 · PR (yangi)
**Holat:** ko'rib chiqishda
**Qildim:** SKILL-TAKLIF #10 (Savron) hal qilindi: qo'riqchi testlari endi kompyuterdagi haqiqiy gh login'ni aniqlab ({self}), begona akkaunt holatlarini boshqa a'zo nomidan ({other}) tekshiradi. 25 ta test. Skill 9.3 ga qoida. PR #8, #9 merge; repo: faqat merge commit, branch'lar avtomatik o'chadi; eski branch'lar o'chirildi.
**Fayllar:** .claude/hooks/jamoa-qorovul.test.mjs, .claude/skills/jamoa-ishi/SKILL.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** @Hamma - `node .claude/hooks/jamoa-qorovul.test.mjs` endi har kimning kompyuterida o'tishi kerak; o'tmasa sozlamangizda (gh login yoki noreply email) muammo bor. @Savron - taklifingiz uchun rahmat, aynan shunday ishlashi kerak edi.
**Keyingi qadam:** PR #3 -> #6 -> #11 merge; "Tekshiruv" status check.
**Davom ettirish uchun:** -
**To'siq / savol:** PR #6 da Sardorning 8 ta izohi javob kutyapti.
**O'rgandim:** Testni yozgan odamning kompyuterida o'tishi yetarli emas - jamoaning hamma kompyuterida o'tishi kerak.

## 2026-12-10 (kech) · oqituvchi/jamoa-skill-v2 · PR #5
**Holat:** ko'rib chiqishda
**Qildim:** PR #6 (Savron) lokal tekshirildi: lint toza, 89 test o'tdi, build va validate ishlaydi, `src/sim` toza. PR #7 (Sardor) ko'rildi. `.gitattributes` ikkala PR'da bor edi: PR #5 dan olib tashlandi, egasi endi Savron.
**Fayllar:** .claude/hooks/jamoa-qorovul.mjs, .claude/skills/jamoa-ishi/SKILL.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** @Savron - `.gitattributes` sizniki. @Hamma - PR'lar 4 tasi `PROGRESS.md` ni o'zgartiradi: merge tartibi #3 -> #6 -> #7 -> #5, har biridan keyin keyingisi `git merge origin/main` qiladi.
**Keyingi qadam:** PR #3, #6 ni merge; status check "Tekshiruv".
**Davom ettirish uchun:** -
**To'siq / savol:** Issue #2 (Sardorning 13 savoli) javobsiz; kontraktda `attackMove` yo'q.
**O'rgandim:** Bir faylni ikki kishi bir vaqtda qo'shsa (`.gitattributes`), egalar jadvalida ham ziddiyat chiqadi. Egasini oldindan bitta qilish kerak.

## 2026-12-10 · oqituvchi/jamoa-skill-v2 · PR #5
**Holat:** ko'rib chiqishda
**Qildim:** Jamoa ishi skilli v2 tayyorlandi. Unda: akkaunt nazorati, qo'riqchi hook, sessiya boshidagi avtomatik `git fetch`, skill o'zini rivojlantirish tartibi (`skill-taklif` Issue'lari) va jamoa jurnali (`jurnal/`).
**Fayllar:** .claude/skills/jamoa-ishi/SKILL.md, .claude/hooks/*, .claude/settings.json, .gitattributes, docs/BOSHLASH.md, jurnal/*, CLAUDE.md
**Boshqalarga ta'siri:** Hamma - merge'dan keyin `docs/BOSHLASH.md` bo'yicha Claude'ni sozlang. Bundan keyin har ish qadamida o'z jurnalingizga yozuv qo'shiladi.
**Keyingi qadam:** PR #3 (Fozil, CI) merge; status check qoidasi "Tekshiruv".
**Davom ettirish uchun:** -
**To'siq / savol:** Savron hali boshlamagan, 0-bosqich unga bog'liq.
**O'rgandim:** Hook ko'rsatmadan kuchliroq: u buyruqni haqiqatan to'xtatadi. Lekin uni ham sinash kerak - birinchi versiya PR matnidagi so'zni buyruq deb o'ylagan edi.

## 2026-12-10 · oqituvchi/telegram-bot, oqituvchi/bot-merge-poll · PR #13 (merge), yangi PR
**Holat:** #13 merge bo'ldi; tuzatish ko'rib chiqishda
**Qildim:** Telegram jamoa boti (`.github/jamoa-bot/bot.mjs`, `.github/workflows/jamoa-bot.yml`). U har 10 daqiqada repo'ni tekshiradi, 09:00 va 17:00 da to'liq hisobot yuboradi va har a'zoga ismi bilan (o'qituvchi - Mashrab) yozadi. Har ishda: oddiy tildagi izoh ("📖 Nega"), Claude'ga tayyor prompt, oxirgi harakatning aniq sanasi va havolasi. Guruh buyruqlari: `/holat`, `/<ism>`, `/lugat`, `/yordam`. Token faqat GitHub Secrets'da. Bot fayllari faqat o'qituvchiniki (qo'riqchi). Tuzatish: merge hodisasi (`pull_request_target`) GitHub'da startup_failure berdi, shuning uchun trigger olib tashlandi va merge'ni har 10 daqiqadagi tekshiruv aniqlaydigan qilindi.
**Fayllar:** .github/jamoa-bot/bot.mjs, .github/workflows/jamoa-bot.yml, .claude/hooks/jamoa-qorovul.mjs, .claude/skills/jamoa-ishi/SKILL.md, CLAUDE.md
**Boshqalarga ta'siri:** Hamma - guruhdagi botdan o'z ismingiz ostidagi matnni nusxalab, Claude Code'ga yuboring. Fozil - `.github/workflows/jamoa-bot.yml` sizning papkangizda bo'lsa ham o'qituvchiniki.
**Keyingi qadam:** tuzatish PR'ini merge qilish, birinchi jadval ishga tushishini Actions'da kuzatish.
**Davom ettirish uchun:** sinov: `GITHUB_TOKEN=$(gh auth token) DRY_RUN=1 BOT_MODE=poll BOT_STATE_FILE=<fayl> node .github/jamoa-bot/bot.mjs`.
**To'siq / savol:** Token chatda ochiq yozilgan - keyinroq @BotFather'da `/revoke` qilib, yangisini Secrets'ga qo'yish tavsiya etiladi.
**O'rgandim:** GitHub jadvali va qo'lda ishga tushirish ishonchli; PR hodisasi esa sababsiz startup_failure berishi mumkin. Holatni o'zimiz tekshirish (poll) soddaroq va xavfsizroq.
