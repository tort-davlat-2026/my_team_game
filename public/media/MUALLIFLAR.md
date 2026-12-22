# Mualliflar va litsenziyalar — o'yin kutubxonasi

"To'rt davlat" o'yinidagi rasm va ovozlar ochiq litsenziyali tayyor materiallardan olingan. Ularni o'yinda
ishlatish uchun shart: **muallif nomi ko'rsatiladi** (CC-BY) — shu fayl va o'yindagi "Mualliflar" yozuvi shuning uchun.
Qoida (skill `.claude/skills/oyin-dizayni`): faqat **CC0** yoki **CC-BY** (3.0/4.0) material qo'shiladi.
NC (tijoratsiz), ND (o'zgartirmaslik), "faqat shaxsiy" va litsenziyasi aniq bo'lmagan material — qo'shilmaydi.

## Rasmlar — Csaba Felvegi ("chabull"), CC-BY 3.0

Litsenziya: Creative Commons Attribution 3.0 — https://creativecommons.org/licenses/by/3.0/
O'zgartirishlar: rasmlar atlasga yig'ilgan (`npm run media`), ayrimlari o'yinda bo'yalgan, kichraytirilgan, davlat
belgisi chizig'i qo'shilgan, bino qismlaridan yangi binolar yig'ilgan. Ikki fayl nomidagi xato tuzatilgan
(`house_2b_sahdow` → `house_2b_shadow`, `house_2d_sahdow` → `house_2d_shadow`), `rock_010` → `rock_10`.

| Papka (`assets-src/rasm/`) | To'plam | Manba |
| --- | --- | --- |
| `texnika/` | Tanks and Trucks; Medium_tank(s) | https://opengameart.org/content/tanks-and-trucks, https://opengameart.org/content/mediumtanks |
| `bino/` | Buildings / Bunkers / Weapon platforms | https://opengameart.org/content/buildings-bunkers-weapon-platforms |
| `effekt/` | explosions (portlash, tutun, chaqnash lentalari) | https://opengameart.org/content/explosions-0 |
| `yer/` | Ground Tileset // Grass & Sand // | https://opengameart.org/content/ground-tileset-grass-sand |
| `daraxt/` | Trees and Bushes | https://opengameart.org/content/trees-and-bushes |
| `quti/` | Boxes and Barrels | https://opengameart.org/content/boxes-and-barrels |
| `samolyot/` | Aircrafts (davlat belgisiz samolyotlar) | https://opengameart.org/content/aircrafts, https://opengameart.org/content/aircrafts-0 |

Olinmagan: to'plamdagi haqiqiy harbiy belgili (qizil doira) samolyotlar va bezaklar — hurmat qoidasi (CLAUDE.md, "Kontent").

## O'yin uchun sintez qilingan tovushlar

Sirena, zarba, aks sado va mexanik tovushlar ossillyator va shovqindan yaratildi.

`sirena_baza`, `sirena_havo`, `sirena_yuqotish`, `avtomat`, `pulemyot`, `tank_zarbi`, `gaubitsa`, `ogir_zarba`, `bino_qulash`, `portlash_uzoq`, `raketa_start`, `quduq`.

## Ovozlar (`ovoz/`) — CC0 (jamoat mulki)

CC0 — muallif nomi shart emas, lekin hurmat uchun yozamiz. Manbalardan olingan fayllar qayta ishlangan: ovoz balandligi
tenglashtirilgan (loudnorm), mono, 44.1 kHz, `.ogg` + `.mp3`, o'zbekcha nom berilgan.

| To'plam | Muallif | Manba | Bizdagi fayllar |
| --- | --- | --- | --- |
| Sci-Fi Sounds | Kenney (kenney.nl) | https://opengameart.org/content/sci-fi-sounds | `zarba_metall_*`, `portlash_*` (bir qismi), `samolyot` |
| Interface Sounds | Kenney (kenney.nl) | https://opengameart.org/content/interface-sounds | `ui_*`, `ogoh_*`, `bino_tayyor`, `galaba`, `maglubiyat` |
| 150 Combat Sound Effects (Kenney, CoMiGo va boshq. CC0 to'plami) | to'plovchi: untamedpixels | https://opengameart.org/content/150-combat-sound-effects | `ogir_otish_*`, `portlash_*` (bir qismi) |
| 25 CC0 bang / firework SFX | rubberduck | https://opengameart.org/content/25-cc0-bang-firework-sfx | `miltiq_*`, `zambarak_*`, `artilleriya_*`, `minora_*` |

## 3D modellar (`model/`) — loyihaning o'z ishi

| Fayl | Muallif | Litsenziya | O'zgartirish |
| --- | --- | --- | --- |
| `eisenwolf_a3.glb` — tank va uchta dron (EISENWOLF A3) | o'qituvchi (Blender 5.3.1, 2026-12-20; manba `game-model/Revision_02`, o'yinga kiritilmagan) | loyihaning o'z modeli | LOD3 (14,6 ming uchburchak) dan: teksturalar 512 px WebP, Draco siqish, 19 animatsiya. Haqiqiy belgi, bayroq va texnika nomi yo'q |
| `draco/draco_wasm_wrapper.js`, `draco/draco_decoder.wasm` | Google Draco (three 0.187.0 paketidan nusxa) | Apache-2.0 | o'zgarmagan |

## Uslub namunalari (o'yinda YO'Q, faqat `docs/dizayn/namunalar/`)

Warzone 2100 (GPL, Wikimedia Commons) va 0 A.D. (CC BY-SA 3.0, Wildfire Games) ekran suratlari — faqat yorug'lik,
sifat va kayfiyat namunasi. Ulardan rasm ham, ovoz ham o'yinga olinmaydi.

## Ilova belgisi (`public/icon.svg`, `icon-192.png`, `icon-512.png`) — loyihaning o'z ishi

| Fayl | Muallif | Litsenziya | O'zgartirish |
| --- | --- | --- | --- |
| `icon.svg` — qalqon va besh yulduz (telefon bosh ekrani, PWA, brauzer belgisi) | o'qituvchi sessiyasidagi Claude (2026-12-21) | CC0 | PNG'lar shu SVG'dan Chrome'da chizilgan. Bayroq va haqiqiy belgi yo'q |
