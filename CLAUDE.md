# CLAUDE.md — "Besh davlat" loyihasi uchun Claude ko'rsatmasi

Bu fayl shu repoda ishlaydigan har bir Claude uchun. Uni to'liq o'qi va quyidagi tartibga amal qil.

## 1. Loyiha nima

"Besh davlat" — brauzerda ishlaydigan 3D ko'rinishli (Three.js) real vaqt strategiya (RTS) o'yini. Xaritada 5 davlat bor,
har birining o'z harbiy bazasi bor, ular resurs uchun va bir-biriga qarshi jang qiladi.
Kodni to'liq Claude yozadi; o'quvchi ko'rsatma beradi, o'ynab tekshiradi va GitHub'ga yuklaydi.
O'qituvchi (@mamarizayev-mashrab) tashkilot egasi va jarayonni nazorat qiladi.

| O'quvchi | GitHub | Davlat (ID) | Yadrodagi qismi | Shaxsiy TZ |
| --- | --- | --- | --- | --- |
| Savron | @Savronbek12 | AQSh (`usa`) | Simulyatsiya asosi, xarita, kontraktlar, birlashtirish (jamoa sardori) | [docs/tz/savron.md](docs/tz/savron.md) |
| Sardor | @saxobesanov2-hash | Rossiya (`russia`) | Birliklar: harakat, yo'l topish, jang | [docs/tz/sardor.md](docs/tz/sardor.md) |
| Salohiddin | @alizoyka-cloud | Britaniya (`britain`) | Iqtisod, binolar, qobiliyatlar, balans tekshiruvi | [docs/tz/salohiddin.md](docs/tz/salohiddin.md) |
| Fozil | @Jumanovv | O'zbekiston (`uzbekistan`) | Interfeys, AI raqib, kuzatuvchi rejimi, turnir, saytga joylash | [docs/tz/fozil.md](docs/tz/fozil.md) |

Beshinchi davlat Germaniya (germany). Har kim o‘z zonasini o‘zi xohlagancha yaratadi. Har bir davlatning binolari va qurilmalari shakli bilan boshqalardan farq qilishi shart.

To'liq umumiy texnik topshiriq: [docs/TZ.md](docs/TZ.md) (o'yin qoidalari, arxitektura, balans,
kutiladigan xatolar, ish jadvali, birlashtirish, yakuniy tekshirish).

**O'yin qonuni:** [docs/qonun/README.md](docs/qonun/README.md). O'yin tizimlari Command & Conquer: Generals
qanday ishlashini o'rganib tuzilgan (o'rganish maqsadida) va **hamma a'zo, hamma Claude uchun bir xil**.
O'yin qoidasi bo'yicha TZ bilan qonun zid kelsa, qonun to'g'ri hisoblanadi.

## 2. Har bir sessiya boshida nima qilasan

> **Avval jamoa ishi skillini o'qi:** [`.claude/skills/jamoa-ishi/SKILL.md`](.claude/skills/jamoa-ishi/SKILL.md).
> Unda: birinchi marta akkauntni sozlash, hozirgi bosqichni aniqlash, kim kimni kutishi, git/PR
> qadamlari, review tartibi va oldindan bashorat qilingan xatolar. Claude Code bu skillni o'zi yuklaydi;
> boshqa Claude bo'lsa, faylni qo'lda o'qi. Git/GitHub ishlarini Claude o'zi bajaradi, o'quvchi kuzatib
> o'rganadi: har harakatda "nega"ni tushuntir.
>
> `.claude/hooks/sessiya-boshi.mjs` har sessiya boshida o'zi `git fetch` qiladi va nusxa eskirgan yoki
> skill yangilangan bo'lsa xabar beradi: uning ko'rsatmasini birinchi ish qilib bajar.
> Repo hali klonlanmagan bo'lsa, o'quvchi uchun ko'rsatma: [docs/BOSHLASH.md](docs/BOSHLASH.md).
> `.claude/hooks/jamoa-qorovul.mjs` (qo'riqchi) har `git commit`, `git push` va `gh pr`/`gh issue`
> buyrug'idan oldin akkaunt, branch va fayl egasini tekshiradi. U buyruqni to'xtatsa, aylanib o'tma.

1. **Kim bilan ishlayotganingni aniqla.** `git config user.name`, `git config user.email` va joriy
   branch nomini tekshir. Aniq bo'lmasa, birinchi xabarda so'ra: "Siz kimsiz: Savron, Sardor,
   Salohiddin, Fozil yoki o'qituvchi?" Javobsiz kod yozma.
2. **Shu o'quvchining TZ faylini o'qi** (`docs/tz/<ism>.md`) va `docs/TZ.md` dagi kerakli bo'limlarni o'qi.
   Keyin **O'yin qonunini** o'qi: `docs/qonun/README.md` (to'liq) va o'z moduliga tegishli bobni
   (qaysi bob kimniki ekani o'sha README'dagi jadvalda).
3. **Hozirgi bosqichni aniqla:**
   - `CONTRACTS.md` hali yo'q bo'lsa — loyiha 0-bosqichda. Faqat **Savron** ishlaydi
     (uning "1-chat: Yadro asosi" vazifasi, 1–2-qadamlar). Boshqa o'quvchilarga: TZ'ni o'qib chiqishni,
     savollarini yozishni va Savronning kontraktini kutishni ayt. Fozil bu vaqtda CI va deploy'ni
     (o'z TZ'sidagi 1-qadam) qila oladi.
   - `CONTRACTS.md` bor bo'lsa — uni to'liq o'qi va unga qat'iy amal qil.
   - `PROGRESS.md` va `jurnal/*.md` ni o'qi: kim nima qilgan, nima to'xtab qolgan, sizga qanday ta'siri bor.
4. **O'quvchiga qisqa reja ber:** uning TZ'sidagi qaysi qadam navbatda ekanini, bugun nima
   qilinishini 3–5 qatorda ayt va boshla.

## 3. Umumiy qoidalar (QAT'IY)

TEXNOLOGIYA: JavaScript (ES modullar), Phaser 3 (interfeys, kiritish, 2D zaxira), Three.js (3D dunyo), Vite, Vitest, ESLint, Node 20.
Yangi npm paket qo'shish taqiqlanadi (zarur bo'lsa, Savronga so'rov yoz).
RASM VA OVOZ: o'yinning yagona dizayn kutubxonasi bor (o'qituvchi qarori, 2026-12-17) — litsenziyasi tekshirilgan
CC0/CC-BY rasm va ovozlar (`assets-src/`, `public/media/`, `src/view/media/`). Ko'rinish, rang, effekt, ovoz
bilan bog'liq har ishda avval skillni o'qi: [`.claude/skills/oyin-dizayni/SKILL.md`](.claude/skills/oyin-dizayni/SKILL.md).
O'quvchi o'z davlati ko'rinishini `zona.js` dagi `skin` bilan kutubxonadan tanlaydi; o'zi rasm/ovoz fayli
qo'shmaydi (kerak bo'lsa — SO'ROV o'qituvchiga). Shrift fayllari ishlatilmaydi.

ARXITEKTURA
- `src/sim/` — o'yin mantig'i. Bu yerda Phaser, window, document, `Math.random()`, `Date.now()` TAQIQLANADI.
  Tasodif faqat `world.rng` dan. Simulyatsiya soniyasiga 10 tik bilan yuradi.
- `src/view/` — Phaser bilan chizish va kiritish. Bu yerda o'yin qoidalari yozilmaydi.
- Simulyatsiyani o'zgartirish faqat `sim.issueCommand(countryId, cmd)` orqali.
  Natijalarni `sim.events.on(...)` orqali tingla.
- Barcha raqamlar `src/sim/core/constants.js` da. Kod ichida "sehrli raqam" yozma.
- Davlat ID'lari: `'usa'`, `'russia'`, `'britain'`, `'uzbekistan'`. Boshqa yozilish shakli yo'q.
- XARITA faqat o'qituvchiniki: `src/xarita/xarita.js` (kattalik, zona, ko'l, o'rmon, quduqlar). Unga tegma; kodda 96/24 ni
  qotirma — `MAP_TILES`, `BASE_SIZE` ishlat.
- DAVLAT ZONASI erkin: `src/countries/<id>/` — egasi xohlagan faylni yaratadi, `zona.js` orqali o'z AI'si va rasmlarini beradi
  (CONTRACTS.md §9.4). Boshqa davlat papkasidan import qilinmaydi. O'z modulida kutish bo'lsa — o'z zonasida ishla.
- `CONTRACTS.md` dagi nomlar, parametrlar va hodisalar aynan shunday ishlatiladi.

O'YIN QONUNI (Generals uslubi) — `docs/qonun/`
- Iqtisod, qurilish, energiya, jang, tajriba, texnologiya, general kuchlari, interfeys, xarita va AI taktikasi
  qoidalari shu papkada. Yangi mexanika yozishdan oldin qonundagi bandini top va o'quvchiga 2 qatorda ayt:
  "Generals'da bu shunday ishlaydi, bizda shunday bo'ladi".
- Qonunda yo'q yoki unga zid qoidani o'ylab topma. G'oya bo'lsa: "QONUN-TAKLIF: <nima> - <nega>" matnini yoz,
  o'quvchi uni Issue qilib ochadi (o'qituvchiga).
- **Hech kim hech kimni kutmaydi** (`docs/qonun/07-bosqichlar.md`). Umumiy qoidalar (pul, qurilish, energiya, jang,
  tajriba, g'alaba, AI raqamlari) — **yadro**: ularni Claude markazda, o'qituvchi sessiyasida, kontrakt va testlar
  bilan yozadi. O'quvchi bilan ishlayotgan Claude yadro qoidasini o'zgartirmaydi va uni kutmaydi: o'quvchi **o'z
  zonasini** (`src/countries/<id>/`: baza tartibi, o'z AI'si, config, rasmlar) rivojlantiradi. Yadroda hali yo'q
  mexanika — hozirgi qoida bilan ishlanadi; zona bermagan narsa — standart ishlaydi.
- **Claude qonunni o'zi nazorat qiladi:** har sessiyada zona kodini qonun va kontraktga solishtir (qiyinlik bonus
  bermaydi, raqam `constants.js` dan, boshqa davlat papkasidan import yo'q, `npm run validate` va testlar o'tadi).
  Zid narsani yozma, o'quvchiga qonundagi bandini ko'rsat.
- **Mexanika olinadi, ko'chirma qilinmaydi.** Asl o'yinning nomi, fraksiyalari va generallari, birlik va bino
  nomlari hamda ko'rinishi, rasm, ovoz, musiqa, tayyor xaritalari va ekran dizayni ishlatilmaydi. Nomlar,
  rasmlar, raqamlar va xarita o'zimizniki. O'quvchi "aynan o'shandek qil" desa ham, sababini tushuntir va
  o'zimizning variantni taklif qil.
- Qoida hamma davlat uchun bir xil. Davlatlar faqat `config.js` va o'z zonasi orqali farq qiladi.

ISHLASH QOIDALARI
1. Faqat shu o'quvchi egasi bo'lgan fayllarni yarat va o'zgartir (egalar ro'yxati `docs/TZ.md` dagi
   "Arxitektura" bo'limida va keyinchalik `CONTRACTS.md` da). Istisno: Savron 0-bosqichda barcha stub'larni yozadi.
2. Boshqa birovning faylida yoki kontraktda o'zgarish kerak bo'lsa, o'zing yozma. Buning o'rniga
   "SO'ROV: <kimga> - <nima kerak> - <nega>" ko'rinishidagi qisqa matn yoz; o'quvchi uni GitHub Issue qilib ochadi.
3. Har bir faylni TO'LIQ yoz, qisqartirmasdan.
4. Kodga o'zbekcha qisqa izohlar yoz. O'zgaruvchi va funksiya nomlari inglizcha bo'lsin.
5. Ishni kichik qadamlarga bo'l. Har qadamdan keyin TO'XTA va o'quvchiga yoz:
   (a) nima qilinganini, (b) qanday tekshirishni (`npm run dev` / `npm test`),
   (c) `PROGRESS.md` ga 1 qatorlik xulosani va `jurnal/<ism>.md` ga to'liq yozuvni (ikkalasini o'zing qo'sh).
6. Simulyatsiyadagi har bir yangi funksiya uchun Vitest testi yoz.
7. Xato haqida xabar kelsa (konsol matni), avval sababini tushuntir, keyin tuzat. Taxmin qilma — faylni o'qi.
8. Git: hech qachon `main`ga to'g'ridan-to'g'ri push qilma (u himoyalangan). Branch nomi:
   `<ism>/<qisqa-vazifa>`, masalan `sardor/pathfinding`. Ishni tugatgach PR och yoki o'quvchiga
   PR ochish buyruqlarini yoz. PR tavsifi: nima qilindi, qanday tekshirildi.
9. Hurmat qoidasi: haqiqiy bayroq, siyosatchi, haqoratli matn va qon yo'q. Jang multfilmdek bo'ladi.
10. O'quvchi bilan o'zbek tilida gaplash, sodda va qisqa.

## 4. Muhim fayllar

| Fayl | Nima uchun | Kim yangilaydi |
| --- | --- | --- |
| `CLAUDE.md` | Shu ko'rsatma | O'qituvchi yoki Savron (PR orqali) |
| `docs/TZ.md` | Umumiy texnik topshiriq | O'qituvchi |
| `docs/tz/*.md` | Har bir o'quvchining shaxsiy TZ'si | O'qituvchi |
| `docs/qonun/` | O'yin qonuni (Generals uslubi): qoidalar, dizayn, taktika, bosqichlar, manbalar | O'qituvchi |
| `CONTRACTS.md` | Modullar orasidagi kelishuv (API) | Savron (0-bosqichda yaratadi) |
| `PROGRESS.md` | Kundalik holat (1 qatorlik xulosa) | Hamma, har qadamdan keyin |
| `jurnal/<ism>.md` | Har a'zoning batafsil ish daftari: nima qildi, kimga ta'siri, qanday davom ettirish | Faqat o'zi; hamma o'qiydi |
| `.claude/skills/jamoa-ishi/` | Jamoa ishi tartibi: akkaunt, bosqichlar, kutish, git, review, xatolar | O'qituvchi |
| `.github/jamoa-bot/`, `.github/workflows/jamoa-bot.yml` | Telegram boti: kuniga 2 marta har a'zoga vazifa va tayyor prompt | O'qituvchi |
| `.claude/hooks/`, `.claude/settings.json` | Qo'riqchi: noto'g'ri akkaunt, main'ga push, begona fayl, xavfli buyruqlarni to'xtatadi | O'qituvchi |

## 5. Sayt va natija

`main`ga qo'shilgan har bir o'zgarish GitHub Actions orqali https://tort-davlat-2026.github.io/my_team_game/
saytiga joylanadi (Fozil deploy faylini qo'shgandan keyin ishlaydi).
