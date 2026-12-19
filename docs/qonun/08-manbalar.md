# 08 — Manbalar va tekshirilgan raqamlar

Raqam yoki qoidaga shubha bo'lganda shu yerga qarang. Qonundagi har fakt quyidagi manbalardan olingan va
ishonch belgisi bilan yozilgan: **[T]** tasdiqlangan, **[Y]** yakka manba, **[Z]** manbalar zid (README, 3-bo'lim).

## 1. Asosiy manbalar

| Qisqa nomi | Nima | Havola |
| --- | --- | --- |
| EA kodi | EA'ning Generals va Zero Hour C++ manba kodi, GPL v3 (2025-yil 27-fevral). Faqat kod: ma'lumot fayllari, xarita, rasm, ovoz yo'q. Arxivlangan (o'zgarmaydi) | https://github.com/electronicarts/CnC_Generals_Zero_Hour (`Generals/` — asl o'yin, `GeneralsMD/` — Zero Hour) |
| INI (ZH) | Zero Hour 1.04 ning asl ma'lumot fayllari (Armor.ini, Weapon.ini, GameData.ini, Rank.ini, Science.ini, SpecialPower.ini, Upgrade.ini, AIData.ini, obyektlar), jamoat patch loyihasidagi "asl, o'zgartirilmagan" papka | https://github.com/TheSuperHackers/GeneralsGamePatch — `Patch104pZH/GameFilesOriginalZH/Data/INI/` |
| INI (G) | Generals 1.08 ma'lumot fayllari, o'sha repo | `Patch108pCCG/GameFilesCore/Data/INI/` |
| Qo'llanma | Generals'ning rasmiy bosma qo'llanmasi (skan) | https://archive.org/details/Command_Conquer_Generals |
| Xarita qo'llanmasi | EA'ning rasmiy World Builder qo'llanmasi (Generals) | `CCGWBpcMAN.pdf` |
| Strategiya kitobi | Zero Hour rasmiy Prima eGuide | https://archive.org/details/Command_Conquer_Generals_Zero_Hour_Prima_Official_eGuide |
| GameReplays | O'yinchilar strategiya qo'llanmalari (fikr, [Y]) | https://www.gamereplays.org/cnczerohour/ |
| C&C Labs | Xarita va AI bo'yicha jamoat qo'llanmalari | https://www.cnclabs.com |

Ustuvorlik: EA kodi va asl INI > rasmiy qo'llanmalar > jamoat saytlari. Zero Hour va Generals farq qilsa —
qonunda Zero Hour 1.04 olingan (to'liqroq va tekshirilgan), farq muhim bo'lsa band ichida aytilgan.

**Huquqiy eslatma:** EA kodi GPL v3 + qo'shimcha shartlar (savdo belgisi huquqi yo'q, EA bilan bog'liqlikni da'vo
qilish mumkin emas). Biz kod yoki ma'lumotni **ko'chirmaymiz** — faqat mexanikani o'qib, o'zimiz yozamiz. Nomlar,
rasmlar, ovozlar ishlatilmaydi (README, 5-bo'lim).

## 2. Asosiy tekshirilgan raqamlar (bir qarashda)

| Qoida | Qiymat | Manba | Qonun |
| --- | --- | --- | --- |
| Simulyatsiya tezligi | 30 kadr/s | EA kodi | 04-15 |
| 1 katak | 10 dunyo birligi | EA kodi | 05 |
| Boshlang'ich pul | 10 000 (ZH: 5/10/20/50 ming) | INI (ZH), INI (G) | 01-1 |
| Ta'minot qutisi | 75 | INI | 01-7 |
| Ombor / uyum / kichik uyum | 400 / 150 / 50 quti | INI | 01-7 |
| Yig'uvchi yuki | 8 / 4 / 1 quti | INI, strategiya kitobi | 01-8 |
| Neft qudug'i | +1 000 bir marta, +200 har 12 s | INI | 01-10 |
| Narx olinishi | oldindan, to'liq | EA kodi | 01-4 |
| Bekor qilish | 100% (INI dagi 50% ishlatilmaydi) | EA kodi | 01-6 |
| Sotish | 50%, ~6 s | INI, EA kodi | 01-15 |
| Navbat | 9; ko'p zavod ko'paytuvchisi 1,0 | EA kodi, INI | 01-14 |
| Energiya kamomadi tezligi | ishlab/iste'mol, 0,5–0,8 oralig'ida | EA kodi, INI | 01-13 |
| Energiya kamomadi | radar o'chadi, mudofaa va strategik qurol o'chadi | EA kodi | 01-13 |
| Birlik chegarasi | yo'q | INI | 01-17 |
| Quruvchi ta'miri | 2%/s | INI | 01-16 |
| Zirh jadvali | 02-2 dagi jadval | Armor.ini | 02-2 |
| Tajriba bonuslari | zarar 110/120/130%, otish 120/140/160%, jon 120/130/150% | GameData.ini | 02-5 |
| O'zi tuzalish | 10 jon/s, 5 s dan keyin, saralangan va qahramon | Default/Object.ini | 02-5 |
| Holat chegaralari | 0,7 va 0,35 | GameData.ini | 02-6 |
| Tuman qaytishi | 5 s | GameData.ini | 02-12 |
| Unvon chegaralari | 0 / 800 / 1 500 / 2 500 / 5 000 | Rank.ini | 03-4 |
| Unvon ochkolari | 1, 1, 1, 1, 3 | Rank.ini | 03-4 |
| General kuchi narxi | 1 ochko | Science.ini | 03-5 |
| Kuch qaytish vaqti | 1:30 … 6:00 | SpecialPower.ini | 03-5 |
| Strategik qurol | 5 000, 60 s, 10 energiya, taymer 4:00 / 5:00 / 6:00 | INI | 03-7 |
| Egallash | 3 + 20 + 2 s; yaxshilash 1 000 / 30 s | INI | 02-9 |
| AI | baza o'tishi 2 s; qayta qurish 30 s; jamoa kutishi 60 s; dushman 5 s da | EA kodi, AIData.ini | 06 |
| Xarita resursi | o'yinchiga 40–60 ming | Xarita qo'llanmasi | 05-3 |
| Kirishlar | ≥ 3; kenglik ≥ 5 tank | Xarita qo'llanmasi | 05-4 |

## 3. Tasdiqlanmagan yoki zid narsalar

Bular qonunda **qoida sifatida ishlatilmagan** yoki "bizning tanlov" deb belgilangan:

- Energiya kamomadida strategik qurol taymeri to'xtashi — kodda "o'chirilgan holat kuchni to'xtatadi" degan izoh bor,
  oxirigacha tekshirilmagan; bizda qoida sifatida qabul qilingan (03-8).
- AI to'lqinlari soni (oson 3, o'rta 4, qiyin 5) — modding qo'llanmasi, [Y] (06-4).
- Yig'uvchi yuklash/tushirish vaqtlari, quruvchi va yig'uvchi jon/tezligi, yaxshilashlar ta'siri, general kuchlari
  miqdorlari, strategik qurol zarari bizning miqyosda — **bizning tanlov**, turnir bilan sozlanadi.
- Generals 1.08 ma'lumot fayllari "asl" deb belgilanmagan papkadan — Zero Hour bilan farq qiladigan joyda ehtiyot bo'ling.

## 4. Batafsil tadqiqot

**Manba kodi o'rganuvi (2026-12-20):** EA repozitoriysi to'liq o'rganildi — tuzilish, kutubxonalar, asboblar, va har
tizimning kod darajasidagi qoidalari (maydon nomlari, formulalar, hodisalar, standart qiymatlar). Natija repoda:
[`docs/manba-kod/`](../manba-kod/README.md) — 01 arxitektura, 02 jang, 03 iqtisod/texnologiya, 04 AI/yo'l topish,
05 interfeys/xarita, **06 ko'chirish rejasi** (T/J/I/A/U/R vazifalar, Q4–Q6). Qonun bandi yozishda avval shu yerga qarang.
Repoda INI ma'lumotlari yo'q — raqamlar baribir yuqoridagi INI manbalaridan.

To'liq tadqiqot (7 fayl, har faktda havola va belgi) o'qituvchining kompyuterida, `research_notes/` papkasida
(repoga kiritilmagan: hajmi katta va asl nomlar ko'p). Savol bo'lsa — o'qituvchiga QONUN-TAKLIF yoki savol Issue.
Mavzular: iqtisod va energiya; birliklar, jang va tuman; texnologiya, kuchlar va strategik qurol; interfeys va
boshqaruv; AI va taktika; xarita dizayni; manba kodi konstantalari.
