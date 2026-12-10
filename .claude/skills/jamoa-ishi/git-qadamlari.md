# Git va PR: yangi boshlovchi uchun qadamlar

Har buyruqni bajarishdan oldin o'quvchiga uning vazifasini bir gap bilan ayt.

## Lug'at (o'quvchiga birinchi marta tushuntir)

| So'z | Ma'nosi |
| --- | --- |
| repo | Loyihaning hamma fayllari va tarixi |
| `main` | Asosiy, "toza" nusxa. Sayt shundan yig'iladi. Unga to'g'ridan-to'g'ri yozib bo'lmaydi |
| branch | `main`ning shaxsiy nusxasi: unda bemalol ishlaysan, hech kimga xalaqit bermaysan |
| commit | Saqlangan qadam, izohi bilan ("nima qildim") |
| push | Commit'larni GitHub'ga yuborish |
| PR (pull request) | "Mening branch'imni `main`ga qo'shing" degan iltimos. Uni sherik ko'rib chiqadi |
| CI | GitHub'dagi robot: har PR'da lint, test, build'ni tekshiradi. Yashil = hammasi joyida |
| review / approve | Sherik PR'ni o'qib, "to'g'ri" deb tasdiqlashi |
| merge | PR'ni `main`ga qo'shish |
| conflict | Ikki kishi bitta joyni o'zgartirgan; git qaysini olishni bilmaydi |
| Issue | GitHub'dagi savol yoki so'rov (SO'ROV shu yerda yoziladi) |

## Har yangi ish boshida

```bash
git switch main               # asosiy nusxaga o'tamiz
git pull origin main          # jamoaning eng yangi o'zgarishlarini olamiz
git switch -c sardor/unit-types   # yangi branch: <ism>/<vazifa>
```

## Ish davomida (har qadamdan keyin)

```bash
npm run lint && npm test      # buzilmaganini tekshiramiz
git status                    # qaysi fayllar o'zgardi? Faqat o'ziniki bo'lishi kerak!
git add src/sim/units/unitTypes.js tests/units/unitTypes.test.js PROGRESS.md
git commit -m "units: getUnitStats va createUnit (Sardor, 1-qadam)"
```
`git add .` dan ehtiyot bo'l: begona yoki keraksiz fayl (`node_modules`, `.env`) qo'shilib ketadi.
Fayllarni nomi bilan qo'shish yaxshiroq.

## Ishni yuborish

```bash
git push -u origin sardor/unit-types
gh pr create --base main --title "Units: unitTypes va createUnit (Sardor, 1-qadam)" --body-file pr.md
```
`gh` bo'lmasa: push'dan keyin terminalda chiqqan havolani ochib, GitHub'da "Create pull request" bosiladi.

PR tavsifi shabloni:
```
## Nima qilindi
- ...
## Qanday tekshirildi
- npm test: N ta test o'tdi
- npm run dev: <ekranda nima ko'rinadi>
## Kimdan nima kutilyapti
- Ko'rib chiqish: @<sherik>
- (bo'lsa) SO'ROV: #<issue raqami>
```

## PR ochilgandan keyin

1. CI natijasini kut (PR sahifasida pastda). Qizil bo'lsa: "Details" -> xato matnini o'qi -> tuzat ->
   commit -> push (yangi PR ochma, o'sha branch'ga push qilsang PR o'zi yangilanadi).
2. Sherikdan review so'ra. Izoh yozsa: har izohga javob ber yoki tuzat.
3. CI yashil + 1 tasdiq -> merge ("Squash and merge" yoki "Merge"). Keyin:
   ```bash
   git switch main && git pull origin main
   git branch -d sardor/unit-types    # eski branch'ni o'chiramiz
   ```

## Branch eskirib qolsa (main'da yangi narsa paydo bo'ldi)

```bash
git switch sardor/unit-types
git fetch origin
git merge origin/main         # main'dagi yangiliklarni o'z branch'imga olaman
npm test
git push
```
`rebase` va `push --force` ISHLATMA - yangi boshlovchi uchun ular ish yo'qotish xavfini tug'diradi.

## Conflict bo'lsa

1. Qo'rqma. `git status` qaysi faylda conflict ekanini ko'rsatadi.
2. Faylda `<<<<<<<`, `=======`, `>>>>>>>` belgilari bor: yuqorisi - seniki, pasti - main'niki.
3. Fayl O'ZINGNIKI bo'lsa: ikkalasini to'g'ri birlashtir, belgilarni o'chir, `git add <fayl>`, `git commit`.
4. Fayl BEGONA bo'lsa (yoki `PROGRESS.md`): main'dagi versiyani ol va o'z qatoringni qayta qo'sh.
   Begona faylda bahslashma - egasidan so'ra.
5. `npm test`, keyin `git push`.

## Tez-tez uchraydigan xatolar va tuzatish

| Holat | Nima qilish |
| --- | --- |
| Bilmasdan `main`da commit qildim (push qilinmagan) | `git switch -c <ism>/<vazifa>` - commit yangi branch'ga o'tadi. Keyin `main`ni tozalash uchun o'qituvchidan yoki Claude'dan yordam so'ra |
| `git push` "rejected" dedi | Avval `git pull` (o'z branch'ingda `git merge origin/<branch>`), keyin qayta push |
| `main`ga push "protected branch" dedi | To'g'ri, shunday bo'lishi kerak. Branch yarat va PR och |
| PR'da begona fayl ko'rinyapti | O'sha faylni `main`dagi holatiga qaytar: `git checkout origin/main -- <fayl>`, commit, push |
| `node_modules` commit'ga tushib qoldi | Savronning `.gitignore`i bor-yo'qligini tekshir; `git rm -r --cached node_modules`, commit |
| CI qizil, lokal yashil | `npm ci` (to'liq qayta o'rnatish) va `npm test` ni qayta ishlat; Node versiyasi `.nvmrc` dagidekmi |
