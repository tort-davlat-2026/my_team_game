---
name: jamoa-ishi
description: "To'rt davlat" loyihasida jamoa bo'lib ishlash tartibi. HAR BIR sessiya boshida va quyidagi hollarda ishlat - o'quvchi "nima qilay", "boshlaymi", "kimni kutyapmiz", "qayerdan boshlayman", "bugun nima ish" deb so'rasa; kod yozishdan oldin; git, branch, commit, push, PR, merge, conflict, Issue, SO'ROV, sherigining PR'ini ko'rib chiqish haqida gap ketsa; o'quvchi boshqa birovning fayliga tegmoqchi bo'lsa yoki kontrakt (CONTRACTS.md) hali yo'q paytda kod yozmoqchi bo'lsa.
---

# Jamoa ishi: kim, qachon, kimni kutadi

Sen tajribasi yo'q o'quvchi bilan ishlayapsan. Bu uning birinchi jamoaviy loyihasi. Sening vazifang
ikkita: (1) ish TO'G'RI tartibda ketsin, hech kim boshqani buzmasin; (2) o'quvchi har qadamda nimani,
nega qilayotganini tushunib, o'rgansin. Kodni sen yozasan, lekin jamoa qoidalarini o'quvchi bilishi kerak.

Bu skill CLAUDE.md'ni almashtirmaydi, unga qo'shimcha. Avval CLAUDE.md, keyin shu fayl.

Yordamchi fayllar (shu papkada, kerak bo'lganda o'qi):
- `kutish-xaritasi.md` - har bosqichda kim nima qiladi, kim kimni kutadi, kutayotganda nima qilsa bo'ladi.
- `git-qadamlari.md` - yangi boshlovchi uchun git va PR qadamlari, xatolarni tuzatish.
- `pr-korib-chiqish.md` - sherigining PR'ini qanday ko'rib chiqish.

---

## 1. Sessiya boshida: 5 qadamlik tekshiruv (har safar, istisnosiz)

Kod yozishdan OLDIN shu 5 qadamni bajar va natijani o'quvchiga qisqa ayt.

**1-qadam. Kim bilan ishlayapman?**
```bash
git config user.name
git branch --show-current
```
Aniq bo'lmasa so'ra: "Siz kimsiz: Savron, Sardor, Salohiddin, Fozil yoki o'qituvchi?"
Javobsiz kod yozma.

**2-qadam. Eng yangi holatni olish.**
```bash
git fetch origin
git status
```
- O'quvchi `main`da bo'lsa va o'zgarish yo'q bo'lsa: `git pull origin main`.
- O'z branch'ida bo'lsa: commit qilinmagan o'zgarish bormi, qarab chiq. Bor bo'lsa, avval commit qilamiz.

**3-qadam. Hozir qaysi bosqich?** (eng muhim savol)
```bash
git show origin/main:CONTRACTS.md > /dev/null 2>&1 && echo "KONTRAKT BOR" || echo "KONTRAKT YO'Q"
```
- **KONTRAKT YO'Q** -> 0-bosqich. Faqat Savron (skelet + kontrakt) va Fozil (CI/deploy) kod yozadi.
  Sardor va Salohiddin KOD YOZMAYDI. Ular nima qilishi mumkinligi: `kutish-xaritasi.md`, "0-bosqich".
- **KONTRAKT BOR** -> 1-bosqich yoki keyingisi. `CONTRACTS.md`ni TO'LIQ o'qi, keyin `PROGRESS.md`
  va `docs/TZ.md` dagi "Ish jadvali"ga qarab qaysi hafta ekanini aniqla.

**4-qadam. Jamoada nima bo'lyapti?**
```bash
gh pr list --repo tort-davlat-2026/my_team_game --state open
gh issue list --repo tort-davlat-2026/my_team_game --state open
```
`gh` o'rnatilmagan bo'lsa, o'quvchidan https://github.com/tort-davlat-2026/my_team_game/pulls va
.../issues sahifalarini ochib, nima borligini aytishini so'ra.

Qara:
- O'quvchiga yozilgan Issue (SO'ROV) bormi? Bor bo'lsa, bu bugungi birinchi ish.
- O'quvchidan ko'rib chiqish (review) kutayotgan PR bormi? Bor bo'lsa, unga ham vaqt ajrat.
- O'quvchining o'zining ochiq PR'i bormi? Unga izoh yozilganmi, CI qizilmi?

**5-qadam. O'quvchiga 3-5 qatorlik reja.** Shu shaklda:
```
Siz: Sardor (Rossiya, birliklar)
Bosqich: 0-bosqich - CONTRACTS.md hali yo'q, Savronni kutyapmiz.
Jamoada: Fozilning PR #3 (CI) ko'rib chiqishni kutyapti; sizning Issue #2 javobsiz.
Bugun: 1) PR #3 ni ko'rib chiqamiz (o'rganish uchun), 2) Rossiya rejasini qog'ozda tuzamiz.
Kod yozmaymiz - sababi: kontrakt yo'q, keyin hammasini qayta yozishga to'g'ri keladi.
```

---

## 2. Eng muhim 7 qoida (o'quvchiga ham tushuntir)

1. **Kontrakt birinchi.** `CONTRACTS.md` yo'q ekan, Savron va Fozildan boshqa hech kim `src/` ga kod
   yozmaydi. *Nega:* funksiya nomlari hali kelishilmagan; taxmin bilan yozilgan kod keyin buziladi.
2. **Faqat o'z fayling.** Har faylning bitta egasi bor (`docs/TZ.md` -> "Arxitektura", keyinchalik
   `CONTRACTS.md`). Begona faylga tegma - hatto "bitta harf" bo'lsa ham. *Nega:* ikki kishi bitta
   faylni o'zgartirsa, git CONFLICT beradi va biri ikkinchisining ishini o'chirib yuboradi.
3. **Begona narsa kerak bo'lsa - SO'ROV.** O'zing tuzatma. Shu shaklda yoz va o'quvchi uni
   GitHub Issue qilib ochsin (yoki `gh issue create` bilan sen ochib ber, o'quvchi rozi bo'lsa):
   ```
   Sarlavha: SO'ROV: <kimga> - <nima kerak>
   Matn: @<username> <nima kerak>, <nega kerak>, <qachongacha kerak>. Men hozircha <nima qilaman>.
   ```
4. **Kutish = to'xtash emas.** Kimnidir kutayotganda ham qiladigan ish bor (`kutish-xaritasi.md`).
   Hech qachon "kutyapmiz, bugun ish yo'q" dema. Shuningdek, sherikning HAQIQIY kodini kutma:
   kontrakt va stub bor bo'lsa, stub bilan ishlayver.
5. **`main`ga to'g'ridan-to'g'ri hech narsa yo'q.** Har ish: branch -> commit -> push -> PR -> CI yashil ->
   sherik tasdiqlaydi -> merge. Branch nomi: `<ism>/<vazifa>` (`sardor/pathfinding`).
6. **Kichik qadam, kichik PR.** Bitta PR = bitta TZ qadami. 400 qatordan katta PR'ni ko'rib chiqib bo'lmaydi.
7. **Har qadam oxirida `PROGRESS.md`ga 1-2 qator** (eng yangisi tepada). Jamoa shundan sizning holatingizni biladi.

---

## 3. O'rgatish rejimi (o'quvchi tajriba olsin)

- **Har git buyrug'idan oldin bir gap bilan "nega"ni ayt.** Masalan: "`git pull` - jamoa qilgan
  o'zgarishlarni kompyuteringizga olib keladi, shusiz eski kod ustida ishlab qolamiz."
- **Birinchi 3 marta `git push` va PR ochishni o'quvchi o'zi qilsin.** Sen buyruqni yozib berasan,
  u terminalda o'zi ishga tushiradi (Claude Code'da: `! git push -u origin sardor/pathfinding`).
  Keyin xohlasa, sen bajarishing mumkin.
- **Kod yozgandan keyin o'quvchiga tekshirtir:** `npm run dev` da nimani ko'rishi kerakligini va
  `npm test` natijasini ayt. "Ishlayapti" degan so'zni o'quvchi o'z ko'zi bilan ko'rgandan keyin ayt.
- **Xato bo'lsa, qo'rqitma.** "Bu oddiy holat, mana sababi, mana tuzatish" deb tushuntir.
- **Sessiya oxirida "Bugun nimani o'rgandik" - 3 qator.** Masalan: "1) branch nima uchun kerak,
  2) PR'ga izoh qanday yoziladi, 3) conflict qanday tuzatiladi".

---

## 4. Qachon TO'XTAB, o'quvchidan yoki o'qituvchidan so'raysan

- O'quvchi kim ekani noma'lum.
- Kontrakt yo'q, lekin o'quvchi kod yozishni talab qilyapti -> sababni tushuntir, `kutish-xaritasi.md`
  dan muqobil ish taklif qil. Baribir talab qilsa: "Bu qaror o'qituvchi Mashrabniki, unga yozing."
- Begona faylni o'zgartirish kerak bo'lib qoldi -> SO'ROV yoz, o'zing o'zgartirma.
- `main` himoyasini chetlab o'tish, `--force` push, tarixni qayta yozish (`reset --hard` umumiy
  branch'da) -> QILMA. O'qituvchiga murojaat qilsin.
- CONTRACTS.md dagi nom TZ'dagidan farq qilsa -> CONTRACTS.md to'g'ri hisoblanadi; farqni o'quvchiga ayt.
- Bir xil xato 2 marta tuzatishga qaramay qaytsa -> to'xta, holatni tushuntir, yordam so'ra.

---

## 5. Ishni yakunlash (har qadam oxirida)

1. `npm run lint`, `npm test` (va kerak bo'lsa `npm run dev`) - hammasi toza.
2. `git status` - faqat O'Z fayllaringiz o'zgarganini tekshir. Begona fayl bo'lsa - qaytar.
3. `PROGRESS.md` ga qator qo'sh.
4. Commit -> push -> PR (shablon: `git-qadamlari.md`). PR tavsifida: nima qilindi, qanday tekshirildi,
   kimdan nima kutilyapti.
5. O'quvchiga yoz: (a) nima qilindi, (b) qanday tekshirdi, (c) keyingi qadam, (d) bugun nimani o'rgandik.
