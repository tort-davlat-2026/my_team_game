# Kutish xaritasi: kim nima qiladi va kimni kutadi

Asosiy g'oya: **har kim faqat kontraktni kutadi, sherigining haqiqiy kodini emas.** Kontrakt
(`CONTRACTS.md`) va stub'lar (bo'sh, lekin to'g'ri nomli funksiyalar) paydo bo'lgandan keyin hamma
parallel ishlaydi. Stub o'rniga haqiqiy kod kelguncha, sen stub bilan ishlayverasan.

## Bog'liqlik zanjiri

```
                Savron: skelet + CONTRACTS.md + stub'lar  (0-bosqich)
                 |                 |                 |
                 v                 v                 v
           Sardor: units     Salohiddin: economy   Fozil: HUD, AI
                 \_________________|_________________/
                                   v
                     Savron: birlashtirish, g'alaba
                                   v
                     3-hafta: har kim o'z davlati

Fozil: CI va deploy - hech kimni kutmaydi, 0-bosqichda Savron bilan PARALLEL.
```

## Bosqichlar

### 0-bosqich (1-2-kun): `CONTRACTS.md` hali `main`da yo'q

| Kim | Nima qiladi | Kimni kutadi |
| --- | --- | --- |
| Savron | 1-qadam: `package.json`, Vite, ESLint, `.nvmrc`, `.gitignore`, CODEOWNERS. 2-qadam: `CONTRACTS.md` + barcha stub'lar. Ochiq SO'ROV Issue'larga javob. | Hech kimni. **Hamma uni kutadi** - shuning uchun u birinchi navbatda shu ishni qiladi. |
| Fozil | 1-qadam: CI (`ci.yml`) va deploy (`deploy.yml`). | Hech kimni. `package.json` hali yo'q bo'lsa, CI buni o'tkazib yuboradigan qilib yoziladi. |
| Sardor | KOD YOZMAYDI. Pastdagi "kutayotganda" ro'yxati. | Savronning `CONTRACTS.md`ini. |
| Salohiddin | KOD YOZMAYDI. Pastdagi "kutayotganda" ro'yxati. | Savronning `CONTRACTS.md`ini. |

**Kutayotganda nima qilsa bo'ladi (Sardor, Salohiddin):**
1. O'z TZ'sini (`docs/tz/<ism>.md`) va `docs/TZ.md`ni to'liq o'qish, tushunmagan joylarni yozish.
2. Savollarni **bitta** Issue qilib Savronga yozish (`SO'ROV: Savron - ...`). Allaqachon yozilgan bo'lsa,
   qayta yozma; javobni kuzat.
3. Sheriklarning ochiq PR'larini ko'rib chiqish va izoh yozish (`pr-korib-chiqish.md`). Bu eng yaxshi
   o'rganish usuli: boshqaning kodini o'qish.
4. O'z davlatini **qog'ozda** rejalash (kod emas): 8 ballni qanday sarflash, qaysi qobiliyat shabloni,
   24x24 bazaning chizmasi (matn ko'rinishida). Bu fikrlarni o'zida saqlaydi yoki Issue'ga yozadi, `src/`
   ga hech narsa yozmaydi.
5. Savron kontrakt PR'ini ochganda - uni BIRINCHI bo'lib o'qib, o'z moduli uchun yetishmayotgan narsani
   izoh qilib yozish. Kontrakt merge bo'lgandan keyin o'zgartirish qiyin, hozir oson.

**0-bosqich qachon tugaydi:** Savronning skelet + kontrakt PR'i `main`ga merge bo'ldi, saytda bo'sh
xarita ochiladi, CI yashil. Shundan keyin hamma `git pull origin main` qilib, 1-bosqichni boshlaydi.

### 1-hafta: kontrakt bor, hamma parallel

| Kim | Ish | Stub bilan ishlaydi (kutmaydi) |
| --- | --- | --- |
| Savron | Simulation, World, Rng, Grid, MapGen, GameScene, kamera | - |
| Sardor | Unit, harakat, A*, tanlash va buyruq | Savronning Grid/Simulation stub'i |
| Salohiddin | Economy, binolar, qurilish, ishlab chiqarish | Grid stub'i, Sardorning `createUnit` stub'i |
| Fozil | HUD, minimap, menyu, oddiy AI | Hodisalar va `getView` stub'i |

Hafta oxiri sharti: askar chiqarib, yurgizish mumkin.
Agar stub yetmasa (masalan, kontraktda kerakli maydon yo'q): SO'ROV yoz va boshqa qadamga o't.

### 2-hafta
Savron: hodisalar, g'alaba, aks ettirish. Sardor: jang, o'qlar. Salohiddin: qobiliyatlar, validator,
quduqlar. Fozil: AI hujumi, kuzatuvchi rejimi. Shart: 4 AI jang qilib, o'yin tugaydi.

### 3-hafta: davlatlar
Har kim faqat `src/countries/<o'z davlati>/` papkasida. Davlatlar alohida PR bilan, tartib: AQSh, Rossiya,
Britaniya, O'zbekiston. Har biridan keyin 10 o'yinlik turnir.

### 4-hafta
Savron: birlashtirish va xatolar. Sardor: unumdorlik. Salohiddin: balans. Fozil: natija sahnasi.

## Kechikish bo'lsa

- Sherik 1 kundan ortiq javob bermasa: Issue'ga eslatma yoz (`@username`), keyin o'qituvchiga ayt.
- O'zing kechikayotgan bo'lsang: `PROGRESS.md`ga "To'siq" ustuniga rostini yoz. Bu uyat emas -
  jamoa rejani o'zgartira oladi (TZ, 9-xavf: qism qayta taqsimlanadi).
- Sherigining ishini uning o'rniga yozma, hatto tezroq bo'lsa ham.
