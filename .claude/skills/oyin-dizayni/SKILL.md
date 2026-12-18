---
name: oyin-dizayni
description: "Besh davlat" o'yinining RASMIY DIZAYN TIZIMI - rasm, rang, yorug'lik, animatsiya, effekt va OVOZ qoidalari hamda yagona kutubxona (src/view/media, public/media, assets-src). Rasm, ko'rinish, chiroy, sprite, tank/bino/daraxt/xarita qanday ko'rinishi, rang, kamuflyaj, davlat rangi, soya, portlash, effekt, animatsiya, tutun, xaroba, ovoz, musiqa, e'lon (announcer), zona.skin, drawUnit/drawBuilding/drawSpecial/drawDecor, yangi rasm yoki ovoz qo'shish, litsenziya, "chiroyli qil", "Generals'dek qil", "dizayn", "UI ko'rinishi" haqida gap ketsa - kod yozishdan OLDIN o'qi. O'quvchining zonasi (src/countries/<id>/) ko'rinishiga tegsa ham ishlat.
---

# O'yin dizayni: "Besh davlat" rasmiy dizayn tizimi

> **Qaror egasi — o'qituvchi (2026-12-17).** O'qituvchi o'yin uchun aniq bir uslubni tanladi va u **butun o'yinda,
> hamma davlatda, hamma o'quvchida** bir xil bo'ladi. Bu skill o'sha qarorning to'liq yozuvi. O'quvchi ham, uning
> Claude'i ham dizaynni shu skill bo'yicha qiladi. Skilldan tashqari uslub (multfilm, neon, piksel-art, izometriya,
> boshqa o'yindan olingan rasm) — **rad etiladi**, o'rniga kutubxonadagi variant taklif qilinadi.

Bu skill `CLAUDE.md` va `docs/qonun/` ga qo'shimcha. O'yin **qoidasi** (nima qachon bo'ladi) — qonunda;
**ko'rinishi va ovozi** (qanday ko'rinadi, qanday eshitiladi) — shu yerda. Zid kelsa: qoida — qonun, ko'rinish — skill.

---

## 0. Bir qarashda

| Nima | Qaror |
| --- | --- |
| Uslub | **Jiddiy harbiy, tepadan ko'rinish (top-down)**, haqiqatga yaqin metall va tuproq teksturasi, eskirgan bo'yoq |
| Asosiy to'plam | Csaba Felvegi ("chabull") — CC-BY 3.0 (texnika, bunker-binolar, effektlar, yer, daraxt, quti, samolyot) |
| Kayfiyat namunasi | Warzone 2100 bazasi, 0 A.D. qurilishi — yorug'lik va boylik darajasi uchun (rasmi olinmaydi) |
| Yorug'lik | Bitta quyosh, **chap-yuqoridan**. Soya hamma narsada **o'ngga-pastga** |
| Davlat rangi | Faqat **belgi** (tanib olish chizig'i, bino tagidagi chiziq, tanlov). Texnika o'zi — kamuflyaj |
| Ovoz | CC0 to'plamlar, o'zbekcha nomlar; 3 shina (interfeys, jang, ogohlantirish); e'lonchi — qonun 04, 8-band |
| Kutubxona | `assets-src/rasm/` → `npm run media` → `public/media/` + `src/view/media/catalog.js` → `library.js` |
| Davlat farqi | `zona.js` → `skin` (kutubxonadagi nomlardan tanlaydi). O'zi rasm chizmaydi |
| Litsenziya | Faqat **CC0** yoki **CC-BY**. Har fayl `public/media/MUALLIFLAR.md` da |

Namunalar: `docs/dizayn/namunalar/` (1–5 — tanlangan uslub, 6–7 — bizda qanday chiqdi).

---

## 1. Nega bu uslub (o'yin yaratuvchisi nigohi bilan)

RTS'da o'yinchi ekranga **bir soniyada** qarab 4 narsani bilishi kerak: *kim qayerda, kim kimniki, nima o'tsa
bo'ladi, nima xavfli*. Chiroy shu 4 savolga xizmat qiladi, ularga xalaqit bermaydi.

1. **Tepadan ko'rinish** — xaritadagi masofa ekrandagi masofaga teng: o'q uzoqligi, bino o'lchami, yo'l aniq.
   Izometriya chiroyli, lekin masofani aldaydi va har burchakka alohida rasm talab qiladi.
2. **Real tekstura, jiddiy rang** — urush mavzusi, lekin qon yo'q (CLAUDE.md, 9). Jiddiylik — metall, beton,
   tuproq, tutun orqali; zo'ravonlik orqali emas.
3. **Bitta yorug'lik** — hamma narsa bir dunyoda turgandek ko'rinadi. Ikki xil soya — "yopishtirilgan rasm" hissi.
4. **Rang — ma'lumot** — davlat rangi faqat "kimniki?" savoliga javob. Butun tank ko'k bo'lsa, o'yin o'yinchoqqa
   aylanadi va yer/suv/o'rmon bilan aralashadi.
5. **Bitta muallif to'plami** — hamma rasm bir rassomdan: chiziq qalinligi, yorug'lik, rang to'yinganligi bir xil.
   Har o'quvchi har xil saytdan olsa, o'yin "kollaj" bo'lib qoladi. Shuning uchun yangi rasm qo'shish qat'iy (11-bo'lim).

---

## 2. Proyeksiya, o'lcham, yo'nalish

| Qoida | Qiymat | Qayerda |
| --- | --- | --- |
| Plitka | 32 px (`TILE_SIZE`) | `constants.js` |
| Kamera zoom | 0.5 – 2 | `VIEW` |
| Texnika rasmi | **oldi YUQORIGA (−y)** qaragan. Phaser burilishi = `burchak + π/2` | `library.js` UNIT_LOOKS |
| Qurol rasmi | odatda stvoli yuqoriga (`gunUp: true`); og'ir qurol va minora quroli — **pastga** (`gunUp: false`, burilish `burchak − π/2`) | UNIT_LOOKS, BUILDING_LOOKS |
| Qurol burilish nuqtasi | `gunOriginY` (rasm bo'yi ulushi), korpusdagi joyi `pivotY` (asl px) | UNIT_LOOKS |
| Stvol uchi | `muzzle` (asl px) — chaqnash va o'q shu yerdan | UNIT_LOOKS |
| Texnika o'lchami | ekranda ~22–32 px (tank 0.62×, og'ir 0.42×, mashina 0.6×). Bino maydonidan **kichik** | `scale` |
| Bino | maydoniga (w×h plitka) aniq sig'adi; soya maydondan tashqariga chiqadi | `BUILDING_LOOKS` |
| Piyoda | kutubxonada yo'q — kodda chiziladi (`art/models.js`), shu skill ranglarida | UnitRenderer |

**Korpus va qurol alohida:** korpus — harakat yo'nalishiga, qurol — nishonga buriladi. Bu RTS'ning asosiy "jonli"
belgisi: tank yurib ketayotib minorasini dushmanga burib turadi. Bitta yaxlit rasm qilish — taqiqlanadi.

**Chuqurlik (depth):** narsa oyog'ining `y` si bo'yicha (`objectLayer` har kadr tartiblanadi): pastdagi oldinda.
Qatlamlar tartibi (pastdan): yer → daraxt/qoya → yerdagi izlar (`decalLayer`: qoldiq, xaroba) → birlik soyalari
(`shadowLayer`) → binolar va texnika (`objectLayer`) → effektlar → bulut → tuman → interfeys.

---

## 3. Yorug'lik va soya

- Quyosh **chap-yuqorida**. Soya: texnika `(+3, +4)` px, bino `(+6, +8)` px, shaffofligi 0.38
  (`DESIGN.SHADOW_*`, `DESIGN.BUILDING_SHADOW_*`).
- Soya rasmning **o'z shaklidan** olinadi (`Media.withShadow`, `Media.shadowTexture`) — to'rtburchak soya yo'q.
  To'plamdagi tayyor `*_shadow.png` ishlatilmaydi: ularning yo'nalishi bizning quyoshga mos emas.
- Bulut soyasi yumshoq va xira, harakatlanadi (CloudRenderer). Bulutning o'zi — shaffof bug', oq doira emas.
- Yangi rasm chizilsa/qo'shilsa: yorug' tomoni chap-yuqori, to'q tomoni o'ng-past bo'lishi shart.

---

## 4. Rang

| Guruh | Qoida |
| --- | --- |
| Yer | O't — to'q-yashil tekstura (`yer/grass`), variant dog'lari yumshoq; qirg'oq — qum; suv — chuqurlashgan sari to'q ko'k, silliq o'tish |
| Qoya | Tosh rasmlari zich uyum + to'q tuproq — "o'tib bo'lmaydi" darhol bilinadi |
| Texnika | Kamuflyaj: `''` zaytun, `'b'` qum, `'c'` kulrang-ko'k, `'d'` jigarrang (`CAMO_VARIANTS`) + ixtiyoriy yengil `tint` |
| Bino | Beton/metall kulrang, zang va dog'lar — to'plamdagidek. Bo'yalmaydi |
| Davlat rangi | `config.colors.primary` — **faqat**: texnika orqa qismidagi chiziq (`mark`), bino tagidagi ingichka chiziq, tanlov halqasi, minimap, HUD |
| Effekt | Olov — iliq sariq-to'q sariq (ADD aralashma), tutun — kulrang (oddiy aralashma) |
| Taqiq | Neon, to'liq davlat rangiga bo'yalgan texnika, toza qora/oq katta maydon, qizil "qon" dog'i |

`tint` — rangni **yengil** siljitish (0xc4d0cc kabi och rang). 0x808080 dan to'q tint rasmni "loy" qiladi — ishlatma.

---

## 5. Kutubxona tuzilishi

```
assets-src/rasm/<guruh>/*.png   ← asl rasmlar (qo'shish shu yerga)
        │  npm run media  (tools/media.js — atlas yig'adi, paket kerak emas)
        ▼
public/media/atlas/<guruh>-N.png/.json   ← Phaser atlaslari (o'yin yuklaydi)
public/media/effekt/*.png                ← animatsiya lentalari
public/media/ovoz/*.ogg + *.mp3          ← ovozlar
src/view/media/catalog.js                ← AVTOMATIK: nima bor, o'lchami (qo'lda tegma)
src/view/media/library.js                ← QO'LDA: uslub raqamlari, ko'rinishlar, teri, effekt, ovoz ta'riflari
src/view/media/Media.js                  ← yuklash + tayyor rasmlar (bo'yoq, belgi, soya bir marta chiziladi)
src/view/media/Effects.js                ← portlash, chaqnash, qoldiq, xaroba, tutun, samolyot
src/view/media/Sound.js                  ← ovoz rejissyori, e'lonchi
```

Guruhlar: `texnika/` (korpus, qurol, `_hit`, `_destroyed`), `bino/` (bunkerlar, uylar, platformalar, minora
qurollari, xarobalar), `effekt/` (lentalar), `yer/` (o't, qum, tuproq, tosh, yo'l), `daraxt/`, `quti/`, `samolyot/`.
Rasm nomi kodda: `'guruh/nom'` (masalan `'texnika/tank2_gun'`).

Hamma narsa **yadro** (o'qituvchi sessiyasi). O'quvchi kutubxonani o'zgartirmaydi — undan **tanlaydi** (8-bo'lim).
Kutubxona yuklanmasa (fayl yo'q, eski brauzer) o'yin to'xtamaydi: eski kodda chizilgan rasmlar ishlaydi.

---

## 6. Ko'rinishlar katalogi

**Texnika** (`UNIT_LOOKS`):

| Tur | Ko'rinishlar | Izoh |
| --- | --- | --- |
| `tank` | `orta`, `orta-qosh`, `yengil`, `yengil-qosh` | o'rta/yengil korpus, bitta yoki qo'sh stvol |
| `artillery` | `raketa`, `kichik` | yengil korpusda raketa qurilmasi; kichik zambarak |
| `special` | `ogir`, `ogir-raketa` | og'ir korpus + katta qurol / raketa bloki |
| `builder` | `sisterna`, `kuzov` | yuk mashinasi |
| `collector` | `kuzov`, `sisterna` | yuk ortilganda boshqa rasm (`loaded`) |

**Binolar** (`BUILDING_LOOKS`): `hq: bunker` · `barracks: bunker | uy` · `factory: bunker` · `powerPlant: reaktor` ·
`supplyCenter: ombor` · `tower: bunker | platforma` · `wall: beton`. Har biri — qatlamlar (`layers`), bitta
asosiy qatlam (`base: true`, davlat chizig'i shunga), minorada aylanadigan `gun`, vayron bo'lganda `ruin`.

**Standart teri** (`DEFAULT_SKINS`): AQSh — zaytun; Rossiya — zaytun + sovuq kulrang tint, qo'sh stvolli tank;
Britaniya — qum, yengil tank; O'zbekiston — qum + iliq tint, kichik zambarak, kazarma — uy. Bular o'qituvchi
tanlovi; o'quvchi `zona.skin` bilan o'zgartiradi.

---

## 7. Holatlar: har narsa qanday "yashaydi"

| Holat | Ko'rinishi | Ovozi |
| --- | --- | --- |
| Tinch turibdi | korpus oxirgi yo'nalishda, qurol nishonga yoki oldinga | — |
| Yurish | korpus harakat tomonga buriladi | — |
| Otish | stvol uchida chaqnash (`muzzle`, ADD), o'q uchadi | qurol turiga qarab (`SHOT_SOUND`) |
| Zarba oldi | 90 ms iliq yorug'lanish (oq emas) | metall zarbasi (o'q tekkan joyda) |
| Jon < 50% (texnika) | vaqti-vaqti bilan tutun ko'tariladi | — |
| Jon < 35% (bino) | tutun (yonmoqda) | o'z binosi: "baza hujumda" e'loni |
| Halok (texnika) | portlash → kuygan qoldiq 12 s turadi, 3 s so'nadi | kichik portlash |
| Halok (piyoda) | chang-tutun buluti. **Qon yo'q** | — |
| Bino qurilmoqda | pastdan yuqoriga "o'sadi", iskala chiziqlari, ko'k chiziq | joylashda "tak" |
| Bino tayyor | to'liq rasm | yengil signal (e'lon emas — qonun 04-8) |
| Energiya yo'q | minora xira | "energiya kam" e'loni (ustuvorlik 2) |
| Sotilmoqda | to'q sariq hoshiya | "chiq" |
| Vayron (bino) | katta portlash + burchaklarda 4 ta kichik → xaroba 90 s | bino portlashi; o'ziniki — e'lon (8) |
| Tumanda (dushman binosi) | oxirgi ko'ringan holati, kulranglangan | — |

Effektlar va ovozlar tumanga bo'ysunadi: o'yinchi ko'rmagan joydagi portlash ko'rinmaydi va eshitilmaydi.

---

## 8. Davlat zonasi: o'quvchi nima qila oladi

**Har bir o'quvchi o'z zonasini o'zi xohlagancha yaratadi.** Baza rejasi, yo'llar,
devorlar, bezaklar va me'moriy uslubni o'zi tanlaydi. Umumiy masshtab va yorug'lik saqlanadi.
Har bir davlatning binolari va qurilmalari boshqa davlatlardagi shu turdagi inshootlardan
shakli bilan farq qilishi shart. Faqat rang yoki bayroqni almashtirish yetarli emas.

`base.js` joylashuvni, `zona.js` ichidagi `architecture` esa 2D va 3D shaklni belgilaydi.
Har bir bino kalitiga qismlar ro'yxatini yozing. Har qism `[x, z, kenglik, chuqurlik, balandlik]`.
Dastlabki to'rtta son bino o'lchamiga nisbatan, markaz (0, 0), balandlik plitkada.
Misol uchun Germaniyaning `src/countries/germany/zona.js` faylini ko'ring.
Yangi shaklni boshqa davlatlarning shu turdagi binolari bilan solishtiring.

O'quvchi o'z davlatining ko'rinishini **`src/countries/<id>/zona.js` dagi `skin`** bilan tanlaydi:

```js
export default {
  createAI: null,
  skin: {
    camo: 'c',                    // '', 'b', 'c', 'd' — kamuflyaj
    tint: 0xdcd6c8,               // ixtiyoriy, yengil rang siljishi (0xRRGGBB)
    units: { tank: 'orta-qosh', artillery: 'raketa', special: 'ogir-raketa' },
    buildings: { tower: 'platforma', barracks: 'uy' },
  },
};
```

- Faqat 6-bo'limdagi nomlar. Noto'g'ri nom — e'tiborsiz qoldiriladi (standart ishlaydi) va test
  (`tests/view/MediaLibrary.test.js`, `checkSkin`) **yiqiladi** — shuning uchun Claude oldin tekshiradi.
- Ko'rinish faqat **ko'rinish**: tank `ogir` ko'rinsa ham kuchi `config.js` dan. Rasm o'yin qoidasini o'zgartirmaydi.
- `drawUnit`, `drawBuilding`, `drawDecor` (Graphics ilgaklari) — eski yo'l, hali ishlaydi, lekin kutubxonadan
  **ustun turadi** (zona chizsa — uning rasmi). Yangi kod uchun **tavsiya qilinmaydi**: kodda chizilgan shakl bu
  uslubga mos kelmaydi. Ishlatilsa ham: shu skill ranglari, chap-yuqori yorug'lik, davlat rangi faqat belgi.
- `special.js` → `drawSpecial` — endi **zaxira**: kutubxona yuklangan bo'lsa maxsus birlik `skin.units.special`
  bilan chiziladi (o'qituvchi qarori). Faylni o'chirmang — validator va eski brauzer uchun kerak.
- Kutubxonada o'quvchiga kerakli ko'rinish yo'q bo'lsa — o'zi rasm qo'shmaydi:
  **"SO'ROV: o'qituvchi - kutubxonaga <nima> ko'rinishi - <nega>"** Issue ochadi.

---

## 9. Effektlar va animatsiya

| Effekt (`FX`) | Lenta | Qachon |
| --- | --- | --- |
| `muzzle` | `muzzle2` (8 kadr) | har otishda, stvol uchida |
| `hit` / `shellHit` | `hit` / `expl_05` | o'q tekkanda (piyoda/tank-minora) |
| `splash` | `expl_01` | artilleriya va raketa yerga tushganda, devor qulaganda |
| `vehicleDeath` | `expl_06` | texnika halok |
| `infantryDeath` | `expl_07` (oddiy aralashma) | piyoda halok — chang |
| `buildingDeath` (+`Extra`) | `expl_09`, `expl_11` | bino vayron |
| `smoke` | `puff_smoke_01` | shikastlangan texnika, yonayotgan bino |
| `airstrike` | `expl_10` | havo zarbasi (samolyot o'tgandan keyin) |

Qoidalar:
- Ekranda bir vaqtda eng ko'pi **90 effekt** (`DESIGN.FX_MAX`), ekrandan tashqaridagisi chizilmaydi — 240 birlikda
  ham FPS tushmasin (`?test=stress` bilan tekshir).
- Olov/chaqnash — `ADD` aralashma; tutun — oddiy. Effekt rasmi kattalashtiriladi, lekin **bo'yalmaydi**.
- Vaqt: chaqnash ~0.13 s, kichik portlash ~0.7 s, bino ~1 s, qoldiq 12 s, xaroba 90 s. Uzun effekt jangni yashiradi.
- Hamma vaqt view'da (`scene.time`, `deltaMs`). `src/sim` ga effekt uchun hech narsa yozilmaydi.

---

## 10. Ovoz dizayni

**Shinalar (bus):** `ui` 0.55, `combat` 0.5, `alert` 0.8 (`SOUND_BUS`). Ogohlantirish har doim eng aniq eshitiladi,
jang — fon. Kuzatuvchi rejimida jang ovozi yana 0.55 baravar past (butun xarita ko'rinadi — shovqin ko'p).

**Har ovoz ta'rifi** (`SOUNDS`): `files` (variantlar, tasodifiy biri), `volume`, `maxVoices` (bir vaqtda eng ko'p),
`gapMs` (ketma-ket oraliq), `detune` (±tsent — 10 ta tank bir xil "robot" bo'lib otmasin), `positional`.

**Joyga bog'liq:** ekran ichida — to'liq; chetdan 0.6 ekrangacha — pasayadi; undan uzoq — eshitilmaydi
(`spatialize`). Chap/o'ng — ekrandagi joyiga qarab (±0.75).

**Hodisa → ovoz:**

| Hodisa | Ovoz | Kimga |
| --- | --- | --- |
| otish (piyoda/tank/artilleriya/minora/maxsus) | `otish-*` | hammaga, joyga bog'liq |
| o'q tegdi / portlash | `zarba`, `portlash-*` | hammaga, joyga bog'liq |
| havo zarbasi | `samolyot` + `portlash-katta` | hammaga; dushmaniki — e'lon (5) |
| tanlash, yurish, hujum buyrug'i | `ui-tanlash`, `ui-buyruq`, `ui-hujum` | faqat o'yinchi |
| ishlab chiqarish/bekor/to'xta/ta'mir | `ui-tugma` | faqat o'yinchi |
| bino joylandi / tayyor | `ui-joylash` / `bino-tayyor` | faqat o'yinchi |
| yangi birlik | `ui-tayyor` (birlikning "o'z ovozi" o'rnida) | faqat o'yinchi |
| buyruq rad etildi | `ui-xato`; pul yetmasa — e'lon (3) | faqat o'yinchi |
| sotish, quduq egallandi | `ui-pul` | faqat o'yinchi |
| o'yin tugadi | `galaba` / `maglubiyat` | o'yinchi |

**E'lonchi (qonun 04, 8-band):** ustuvorlik navbati — bino yo'qotildi **8**, baza hujumda **7**, strategik
(dushman kuchi) **5**, pul yetmaydi **3**, energiya kam **2**; bir xil e'lon 10 s dan oldin takrorlanmaydi, 5 s
kutgan e'lon eskiradi. "Qurilish tugadi"/"birlik tayyor" **e'loni yo'q**. Bir vaqtda bitta e'lon.

**Boshqaruv:** **M** — ovozni o'chirish/yoqish (brauzerda eslab qolinadi). Ovozni brauzer birinchi bosishdan keyin
ruxsat beradi — menyu bosilgani yetarli. HUD/BuildMenu tugmalari uchun tayyor ovoz: `ctx.sound.play('ui-tugma')`.

**Ovoz qoidalari:** qisqa (UI ≤ 0.3 s, otish ≤ 1 s); balandligi tenglashtirilgan (`loudnorm`: UI −20, jang −18,
portlash −16 LUFS); mono; `.ogg` + `.mp3` ikkalasi. Musiqa — hozircha yo'q (bo'lsa — alohida shina, jim, CC0).
Nutq (diktor ovozi) yo'q: e'lon — signal + HUD matni.

---

## 11. Yangi rasm yoki ovoz qo'shish (faqat o'qituvchi sessiyasi)

1. **Litsenziya:** CC0 yoki CC-BY (3.0/4.0). Sahifada litsenziya yozuvini o'z ko'zing bilan tekshir.
   **Rad:** NC, ND, CC-BY-SA (butun o'yinni SA qiladi), "faqat shaxsiy", "credit optional"siz noma'lum, AI bilan
   boshqa o'yindan nusxa, Generals va boshqa tijorat o'yin fayllari, haqiqiy harbiy belgi/bayroq bor rasm.
2. **Uslub:** tepadan ko'rinish, chap-yuqori yorug'lik, real tekstura, chabull to'plami bilan yonma-yon qo'yganda
   "begona" ko'rinmaydi. Ko'rinsa — olinmaydi, qanchalik chiroyli bo'lmasin.
3. **Yuklash:** alohida bo'sh papkaga (scratchpad), arxivni hech qachon ishga tushirma — faqat rasm/ovoz fayllari.
4. **Joylash:** `assets-src/rasm/<guruh>/` (nom: kichik harf, `_`), ovoz — ffmpeg bilan `loudnorm`, mono,
   `public/media/ovoz/<nom>.ogg` va `.mp3`.
5. `npm run media` → `catalog.js` yangilanadi. `library.js` ga ko'rinish/ovoz ta'rifi.
6. `public/media/MUALLIFLAR.md` ga muallif, to'plam, havola, litsenziya, nima o'zgartirilgani.
7. `npx vitest run tests/view` — butunlik testi (fayl bor, mualliflar yozilgan, nomlar to'g'ri).
8. Brauzerda ko'r: zoom 0.5 va 2 da, tumanda, 240 birlikda.

---

## 12. Taqiqlar (istisnosiz)

- Generals (va har qanday tijorat o'yin) rasmi, ovozi, musiqasi, ikonkasi, shrifti, ekran dizayni — **yo'q**.
  "Aynan Generals'dek qil" — mexanikani olamiz (qonun), ko'rinishni o'zimizniki qilamiz: "Generals'da bu shunday
  ko'rinadi, bizda kutubxonadagi <variant> — o'xshash his beradi, lekin o'zimizniki".
- Haqiqiy bayroq, gerb, harbiy belgi (yulduz, doira, xoch), siyosatchi, haqiqiy texnika nomi — **yo'q**.
- Qon, jasad, azob tasviri — **yo'q**. Piyoda halok bo'lsa — chang.
- O'quvchining zona papkasida rasm/ovoz fayli — **yo'q** (hammasi umumiy kutubxonada, litsenziya nazoratida).
- `src/sim` da rasm, ovoz, `window`, `Math.random` — **yo'q** (CLAUDE.md). Ko'rinish faqat `src/view`.
- `catalog.js` ni qo'lda tahrirlash — **yo'q** (`npm run media`).

---

## 13. Claude qanday ishlaydi

**O'quvchi bilan (zona):**
1. "Chiroyli qil", "tankim boshqacha bo'lsin" desa — 6-bo'limdagi variantlarni ko'rsat, `zona.skin` ni yoz,
   `npx vitest run tests/view` bilan tekshir, brauzerda ko'rsat (`npm run dev`).
2. Kutubxonada yo'q narsa so'ralsa — o'zing rasm chizma/yuklama: SO'ROV matnini yoz (8-bo'lim).
3. `drawUnit`/`drawBuilding` yozmoqchi bo'lsa — avval `skin` ni taklif qil; baribir kerak bo'lsa, 3–4-bo'lim
   qoidalari bilan.
4. Har o'zgarishdan keyin: "Generals'da ... shunday, bizda ... — kutubxonadagi ... bilan" deb 2 qatorda tushuntir.

**O'qituvchi sessiyasida (yadro):**
1. Ko'rinish yoki ovoz o'zgarsa — shu skill, `library.js`, testlar va CONTRACTS §9.4/§10 birga yangilanadi.
2. Brauzerda tekshirish majburiy: ekran surati (zoom 1 va 2), stress (`?test=stress`), konsol toza.
3. Yangi material — 11-bo'lim to'liq, `MUALLIFLAR.md` siz commit yo'q.

---

## 14. Tez-tez xatolar

| Xato | Belgisi | To'g'risi |
| --- | --- | --- |
| Tank yon tomonga yuradi | burilishga +π/2 qo'shilmagan | rasm yuqoriga qaragan: `angle + Math.PI / 2` |
| Qurol tankdan "uchib" ketadi | `gunOriginY`/`pivotY` noto'g'ri | qurol rasmida burilish nuqtasini o'lchab yoz |
| Hamma tank bir xil "robot" ovoz | `detune` 0, `gapMs` yo'q | variantlar + detune + maxVoices |
| 200 tank otganda quloq yoriladi | maxVoices katta | 3–4 ovoz yetadi, qolgani tashlanadi |
| Rasm yangi qo'shildi, o'yinda yo'q | `npm run media` unutilgan | test "catalog.js eskirmagan" yiqiladi |
| Kvadrat soya | soya rasm o'lchamidan | `withShadow` / `shadowTexture` — shakldan |
| Bino bo'yalib "plastmassa" bo'ldi | butun binoga davlat rangi | faqat tagidagi chiziq |
| O'tsa bo'ladigan joyda tosh | o'yinchi adashadi | tosh/bochka faqat o'tib bo'lmaydigan plitkada |
| Ovoz menyuda yo'q | brauzer avto-ovozni to'sadi | birinchi bosishdan keyin ishlaydi — normal |

---

## 15. 3D ko'rinish (Three.js) — standart

O'qituvchi qarori (2026-12-17): dunyo **haqiqiy 3D** da chiziladi (`src/view/three/`), interfeys (HUD, panel, minimap,
jon chiziqlari) Phaser'da, ustida. Simulyatsiya o'zgarmaydi. `?view=2d` — eski 2D ko'rinish (zaxira, kuchsiz kompyuter).

- **O'lcham:** 1 birlik = 1 plitka; x — xarita x, z — xarita y, y — yuqoriga. Raqamlar — `three/style3d.js` (`STYLE3D`).
- **Yorug'lik:** quyosh chap-yuqorida (3-bo'lim bilan bir xil), soya o'ngga-pastga; yengil havo pardasi (uzoq — xira).
- **Modellar:** `three/models.js` — protsedur low-poly, kutubxonadagi HAR ko'rinish nomi (`UNIT_LOOKS`, `BUILDING_LOOKS`)
  va kamuflyaj variantiga 3D model bor (test `tests/view/Models3D.test.js`). Davlat rangi — chiziq, bayroqcha, tom qirrasi.
- **Effektlar:** kutubxona lentalari (portlash, chaqnash, tutun) kameraga qaragan sprite; o'qlar 3D (snaryad yoyi, raketa izi),
  portlash yorug'ligi, havo zarbasida 3D samolyot. Qon yo'q (12-bo'lim).
- **Tuman:** yer va narsalar shaderda qoraytiriladi (1 texel = 1 plitka); kuzatuvchida tuman yo'q.
- **Kamera:** WASD/chet — surish, g'ildirak — zoom, Z/C yoki o'rta tugma — burish, R — standart holat (qonun 04-4).
- **O'quvchi:** ko'rinishni faqat `zona.skin` bilan tanlaydi (8-bo'lim) — 3D da ham ishlaydi. `drawUnit/drawBuilding/drawSpecial`
  faqat 2D da. Yangi 3D model — o'qituvchi sessiyasida, `models.js` ga, test bilan.

## 17. Interfeys (harbiy UI)

O'qituvchi qarori (2026-12-17): **butun interfeys** — menyu, HUD, qurilish paneli, taktik xarita, razvedka paneli,
natija ekrani, yuklanish — bitta harbiy uslubda. Hammasi bitta modulda: **`src/view/ui/military.js`**. Yangi panel yoki
tugma shu moduldan chiziladi; o'z rangini, shriftini yoki ko'k "sayt" tugmasini o'ylab topish — **taqiqlanadi**.

| Narsa | Qoida | Qayerda |
| --- | --- | --- |
| Material | Bo'yalgan **metall plita**: xira zaytun-po'lat, ustida yorug' qirra (chap-yuqori), pastda soya, burchaklarda parchin | `plate()` |
| Sarlavha | Plita tepasida to'q tasma, chapda sariq kvadrat, yozuv **katta harf, trafaret** shrift | `headerStrip()`, `stencil()` |
| Ogohlantirish | Sariq-qora qiya chiziq — faqat chet va muhim panel tepasi (ko'p ishlatilsa — shovqin) | `hazard()` |
| Tugma | Holatlar: oddiy (zaytun), ustida (och), **tanlangan — sariq** (+ burchak qavslar), o'chiq (po'lat, xira yozuv), asbob (pastda sariq chiziq) | `buttonPlate()`, `MilButton` |
| Ko'rsatkich | Segmentli chiziq (10 bo'lak): yashil — yaxshi, sariq — kutish, qizil — xavf | `gauge()` |
| Matn | Sarlavha — `FONT_HEAD` (Impact…), matn — `FONT_TEXT` (Bahnschrift…), raqam — `FONT_MONO` (Consolas…). **Faqat tizim shriftlari**, fayl yo'q | `MIL_TEXT` |
| Rang | `MIL`: zaytun, po'lat, qum-oq matn, **sariq** — urg'u/tanlov, yashil/qizil — holat. Neon va toza oq maydon yo'q. Davlat rangi — faqat chiziq (qator chetida, panel tagida) | `MIL` |
| Fon (menyu, natija) | Taktik xarita: kamuflyaj dog'lari, relyef chiziqlari, A1 to'ri, chetlar qorong'i; menyuda radar supurgichi | `tacticalBackdrop()`, `radarSweep()` |

Ekran joylashuvi (qonun 04): chap-yuqori — **shtab paneli** (HUD: pul, energiya, birlik, general kuchi, tezlik);
tepa-o'rta — xabarlar (har biri o'z plitasida, chapda holat rangi); o'ng-yuqori — **razvedka hisoboti** (kuzatuvchi);
pastki o'rta — **qurilish paneli** (BINO / ASKAR qatorlari); o'ng-past — **taktik xarita** (sektor to'ri A–H × 1–8,
radar supurgichi, radar o'chsa "RADAR O'CHIQ"); chap-past — urug' va FPS.

Qoidalar: matn o'zbekcha, qisqa, sarlavhalar katta harfda; haqiqiy harbiy belgi, gerb, yulduz yo'q (12-bo'lim);
"MAXFIY" muhri, trafaret yozuv, plita, parchin — bizning uslub, Generals ekraniga o'xshatilmaydi. Yangi UI elementi
qo'shilsa — `military.js` ga yordamchi, `tests/view/MilitaryUI.test.js` ga test, brauzerda ekran surati.

## 16. Yangilanishlar tarixi

| Sana | Nima |
| --- | --- |
| 2026-12-17 | 17-bo'lim: harbiy interfeys — menyu, HUD, qurilish paneli, taktik xarita, razvedka, natija (`ui/military.js`) |
| 2026-12-17 | 15-bo'lim: 3D ko'rinish (Three.js) standart, 2D — zaxira |
| 2026-12-17 | Birinchi versiya: o'qituvchi tanlagan uslub (chabull to'plami, Warzone 2100 / 0 A.D. kayfiyati), kutubxona, effektlar, ovoz rejissyori, `zona.skin` |
