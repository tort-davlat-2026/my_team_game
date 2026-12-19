# O'yin qonuni — "Besh davlat" (Generals uslubi)

**Har kim o'z zonasini o'zi yaratadi.** Turli davlatlarning binolari va qurilmalari
bir-biridan tuzilishi bilan farq qilishi shart. [Zona erkinligi](07-bosqichlar.md#zona-erkinligi).

Muallif: o'qituvchi Mashrab · versiya 1.1 · 2026-12-16

Bu papka o'yinning **yagona qoidalar kitobi**. U Command & Conquer: Generals (2003) va Zero Hour (2003) o'yin
tizimlari **qanday ishlashini** o'rganib tuzilgan. Maqsad — o'rganish: jamoa shu mexanikalarni o'zi noldan quradi.
Qonun 4 o'quvchi va o'qituvchining Claude'i uchun **bir xil**. O'yin qoidasi bo'yicha `docs/TZ.md` bilan zid
kelsa, qonun to'g'ri hisoblanadi (CLAUDE.md). **Hech kim hech kimni kutmaydi:** umumiy qoidalar — **yadro**, ularni Claude markazda (o'qituvchi sessiyasida, xaritani
yozgandek) kontrakt va testlar bilan birga yozadi; har o'quvchi faqat **o'z zonasini** (`src/countries/<id>/`)
rivojlantiradi va har sessiyada Claude'i zonani qonunga solishtiradi. Zona bermasa — standart ishlaydi
([07-bosqichlar.md](07-bosqichlar.md)).

Hamma raqam va faktlar tekshirilgan manbalardan olingan: EA'ning ochiq manba kodi (GPL, 2025), o'yinning asl
ma'lumot fayllari (INI), rasmiy qo'llanma va rasmiy strategiya kitobi. Manbalar va ishonch darajasi — [08-manbalar.md](08-manbalar.md).

---

## 1. Boblar va kim o'qiydi

`README.md` (shu fayl) — **hamma, har sessiyada**. Boblar — o'z ishini boshlashdan oldin.

| Bob | Mavzu | O'z zonangizda nima uchun kerak |
| --- | --- | --- |
| [01-iqtisod.md](01-iqtisod.md) | Quruvchi, qurilish, ta'minot, quduqlar, energiya, ishlab chiqarish, sotish va ta'mir | Hamma: `base.js` qurish tartibi, AI iqtisodi (quduq, yig'uvchi, pul sarflash) |
| [02-jang.md](02-jang.md) | Birlik turlari, zarar va zirh, tajriba, holat, ezish, panalash, ko'rinmaslik, tuman | Hamma: maxsus birlik (`special.js`), AI jangi |
| [03-texnologiya.md](03-texnologiya.md) | Bino daraxti, yaxshilashlar, general unvoni va kuchlari, strategik qurol, g'alaba | Hamma: `config.js` (qobiliyat, Q4 dan kuch tartibi va strategik qurol), baza tartibi |
| [04-interfeys.md](04-interfeys.md) | Boshqaruv, ekran, belgilar, xabarlar, ko'rinish qoidalari | Zona rasmlari (`drawBuilding`, `drawUnit`) va interfeys bilan ishlaganda |
| [05-xarita.md](05-xarita.md) | Xarita qurish qoidalari | O'qituvchi yozadi; hamma: bazangiz xaritaga qanday tayanadi |
| [06-ai-taktika.md](06-ai-taktika.md) | AI tuzilishi va taktika qoidalari | Hamma: o'z `zona.createAI` si |
| [07-bosqichlar.md](07-bosqichlar.md) | Qaysi qoida qachon; yadro va zona; hech kim kutmaydi | Hamma |
| [08-manbalar.md](08-manbalar.md) | Manbalar, tekshirilgan raqamlar, ishonch darajasi | Raqam yoki qoidaga shubha bo'lganda |

Qonundan chuqurroq, **kod darajasidagi** tafsilot (EA manba kodi o'rganuvi, 2026-12-20): [`../manba-kod/`](../manba-kod/README.md) —
mexanika qanday ishlagani, bizda holati va ko'chirish rejasi (06-reja). Qonun bilan zid kelsa qonun to'g'ri.

---

## 2. Asosiy 12 qoida (qisqa)

Bular butun o'yinning "skeleti". Tafsiloti boblarda.

1. **Bitta qoida — hamma uchun.** 4 davlat bir xil qoidalar bilan o'ynaydi. Farq faqat `config.js` (8 ball,
   maxsus birlik, qobiliyat) va o'z zonasi (`zona.js`: AI, rasm) orqali. (Generals'da 3 xil fraksiya bor edi;
   bizda adolat va jamoa ishi uchun qoida bitta.)
2. **Boshlanish:** har davlatda faqat **shtab** va bitta **quruvchi** bor; qolgan bazani o'yinchi o'zi quradi (01, 1-band).
3. **Bino quruvchi bilan quriladi.** Narx joylashda **to'liq** olinadi; quruvchi yonida turgandagina bino o'sadi;
   bekor qilinsa pul **100%** qaytadi (01, 3–6-band).
4. **Pul xaritadan yig'iladi.** Asosiy daromad — **ta'minot omborlari** (tugaydigan zaxira), ularni **yig'uvchi**
   mashinalar **ta'minot markazi**ga tashiydi; qo'shimcha — egallangan **neft quduqlari** (01, 7–10-band).
5. **Energiya.** Binolar energiya iste'mol qiladi, stansiyalar beradi. Yetmasa: radar o'chadi, mudofaa va strategik
   qurol to'xtaydi, qurilish va ishlab chiqarish 1.25–2 baravar sekinlashadi (01, 11-band).
6. **Ishlab chiqarish:** har bino bittadan chiqaradi, navbat 9 tagacha, narx navbatga qo'yganda olinadi, bekor
   qilinsa 100% qaytadi; ko'proq zavod — ko'proq parallel navbat, lekin bitta birlik tezlashmaydi (01, 12-band).
7. **Zarar = qurol zarari × zirh foizi.** Har qurolning zarar turi, har obyektning zirh turi bor; "kim kimni
   yengadi" shu jadvaldan kelib chiqadi (02, 2-band).
8. **Tajriba:** birlik faqat dushmanni o'ldirib tajriba oladi; 4 daraja (oddiy → tajribali → saralangan →
   qahramon), har biri zarar, otish tezligi va jonni oshiradi (02, 5-band).
9. **Tuman:** har plitka har davlat uchun 3 holatda — ko'rilmagan, ilgari ko'rilgan (qorong'i), ko'rinadi.
   Dushman birligi tumanda yo'qoladi, ko'rilgan dushman binosi esa "oxirgi ko'ringan holatda" qoladi (02, 12-band).
10. **Texnologiya zinapoyasi:** shtab → energiya → kazarma → ta'minot → zavod → texnologiya markazi → strategik
    qurol; har pog'ona oldingi binoga **egalik** bilan ochiladi (03, 1-band).
11. **General unvoni:** davlat dushmanni yo'q qilib ochko yig'adi, 5 unvon, har unvon general kuchi sotib olish
    uchun ochko beradi; hammasini olib bo'lmaydi — tanlash kerak (03, 4–6-band).
12. **G'alaba:** davlat **hisobga olinadigan binolari** (devor va bezakdan boshqa) qolmaganda yengiladi, uning
    qolgan birliklari yo'q bo'ladi; oxirgi qolgan g'olib. Bizda qo'shimcha: 25 daqiqada ochko bo'yicha (03, 10-band).

---

## 3. Band shakli va havola

Har bob raqamlangan **band**lardan iborat. Havola shakli: **"01-iqtisod, 3-band"**. Har band ichida:

| Qator | Ma'nosi |
| --- | --- |
| **Generals'da** | Asl o'yinda qanday ishlaydi (tekshirilgan fakt, manba belgisi bilan) |
| **Bizda** | Bizning o'yindagi qoida. Kod shu qatorga qarab yoziladi |
| **Farq** (bo'lsa) | Nega Generals'dan farq qiladi (brauzer, 2D, 4 davlat, jamoa ishi) |
| **Boshlang'ich qiymat** | Balans boshlanadigan raqam. Haqiqiy raqam `constants.js` da, turnir bilan sozlanadi |
| **Holat** | ✅ o'yinda bor · 🟡 qisman · ⏳ Q<n> bosqichida (07-bosqichlar) |

Ishonch belgilari: **[T]** — tasdiqlangan (manba kodi, asl ma'lumot fayli yoki 2 mustaqil manba);
**[Y]** — yakka manba; **[Z]** — manbalar zid. [Y] va [Z] belgili narsani o'quvchiga fakt sifatida aytma.

**Raqamlar haqida.** Generals'da pul katta (boshlanish 10 000, tank ~800). Bizda pul taxminan **4 baravar kichik**
(tank 200). Yangi narsaga boshlang'ich qiymat shu nisbat bilan beriladi ("Generals ÷ 4"), vaqt (soniya)
o'zgarmaydi. Foiz va nisbatlar (sotish 50%, energiya, tajriba bonuslari) **aynan** olinadi.

---

## 4. Lug'at: bizning nomlarimiz

Asl o'yindagi birlik, bino, fraksiya va general nomlari **ishlatilmaydi** (rasm, ovoz, ekran dizayni ham). Mexanika uchun o'z nomlarimiz:

| Bizda | Vazifasi (mexanika) |
| --- | --- |
| shtab (`hq`) | Boshlang'ich bino: quruvchi chiqaradi, general kuchlari shu yerdan |
| quruvchi | Bino quradigan va ta'mirlaydigan birlik |
| energiya stansiyasi | Energiya beradi |
| kazarma (`barracks`) | Piyoda chiqaradi |
| ta'minot ombori | Xaritadagi tugaydigan pul zaxirasi (bino emas, xarita obyekti) |
| ta'minot markazi | Yig'uvchilar pul tushiradigan bino |
| yig'uvchi | Ombordan markazga pul tashiydigan mashina |
| neft qudug'i (`well`) | Egallanadigan bino: egallaganda bir marta + doimiy daromad |
| zavod (`factory`) | Texnika chiqaradi, texnikani ta'mirlaydi |
| minora (`tower`) | Mudofaa binosi (energiya talab qiladi) |
| texnologiya markazi | Yuqori pog'onani ochadi |
| strategik qurol | Har davlatda bittadan katta qurol, ochiq taymer bilan |
| general unvoni / general kuchi | Davlat darajasi va unvon bilan ochiladigan kuchlar |
| tajriba darajasi | oddiy · tajribali · saralangan · qahramon |
| zarar turi / zirh turi | Zarar ko'paytuvchisi jadvali (02, 2-band) |

---

## 5. Mexanika olinadi, ko'chirma qilinmaydi

| Olamiz | Olmaymiz |
| --- | --- |
| Tizimlar: quruvchi, ta'minot, energiya, bino daraxti, tajriba, general kuchlari, strategik qurol | O'yin nomi, fraksiyalari, generallari (personajlar) |
| Taktika tamoyillari va AI qaror qoidalari | Birlik va bino **nomlari** hamda **ko'rinishi** |
| Interfeys qulayligi qoidalari (nima qachon ko'rsatiladi) | Rasm, ovoz, musiqa, ekran dizaynining o'zi |
| Xarita qurish tamoyillari | Tayyor xaritalar va missiyalar |

Hurmat qoidasi o'z kuchida: haqiqiy bayroq, siyosatchi, haqorat va qon yo'q; jang multfilmdek.

O'yinning o'z ko'rinishi va ovozi — **dizayn kutubxonasi** (o'qituvchi qarori, 2026-12-17): ochiq litsenziyali
(CC0/CC-BY) rasm va ovozlar, yagona uslub, mualliflari `public/media/MUALLIFLAR.md` da. Qoidalari — skill
`.claude/skills/oyin-dizayni`. Asl o'yindan rasm/ovoz hech qachon olinmaydi.

---

## 6. Qonunni o'zgartirish

Qonunni faqat o'qituvchi o'zgartiradi (PR orqali). G'oya, xato yoki qonunda yo'q qoida kerak bo'lsa — kod yozilmaydi,
**QONUN-TAKLIF** Issue ochiladi (skill 11.5): qaysi bob va band, nima o'zgarsin, nega, kimning moduliga ta'sir qiladi.
Javob kelguncha amaldagi qonun bo'yicha ishlanadi.

## 7. O'zgarishlar tarixi

| Versiya | Sana | Nima |
| --- | --- | --- |
| 1.3 | 2026-12-17 | 3D ko'rinish (Three.js): kamera burish (04-4), 2D — zaxira (`?view=2d`) |
| 1.2 | 2026-12-17 | Dizayn kutubxonasi: rasm va ovoz — ochiq litsenziyali yagona kutubxonadan (skill `oyin-dizayni`); 04-8 ovozli e'lonchi |
| 1.1 | 2026-12-16 | Mustaqillik: umumiy qoidalar yadroda (Claude markazda yozadi), o'quvchilar faqat o'z zonasida, hech kim kutmaydi (07) |
| 1.0 | 2026-12-16 | Birinchi to'liq versiya: 8 bob, 5 bosqich (Q1–Q5), manbalar |
