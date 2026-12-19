# 05 — Interfeys, kiritish, kamera, xarita fayli, ko'rinish, zarrachalar, ovoz

Manba: `Source/GameClient/` (GUI/ControlBar/*, InGameUI.cpp, MessageStream/SelectionXlat.cpp, CommandXlat.cpp, LookAtXlat.cpp,
View.cpp, Drawable.cpp, Eva.cpp, System/ParticleSys.cpp, FXList.cpp), `Common/System/Radar.cpp`, `Include/Common/MapObject.h`,
`Tools/WorldBuilder`. Qonun: [04-interfeys](../qonun/04-interfeys.md), [05-xarita](../qonun/05-xarita.md). Bizda: `src/view/`
(HUD, BuildMenu, Minimap, Input, Camera, MapRenderer, three/, media/), `src/xarita/xarita.js`. Rasm/ovoz qoidasi: skill `oyin-dizayni`.

## 1. Buyruq paneli (ControlBar)

- Tugma turlari (GUICommandType): DOZER_CONSTRUCT, UNIT_BUILD, CANCEL_UNIT_BUILD, PLAYER/OBJECT_UPGRADE, CANCEL_UPGRADE,
  ATTACK_MOVE, GUARD (+WITHOUT_PURSUIT, FLYING_ONLY), STOP, WAYPOINTS, EXIT_CONTAINER, EVACUATE, SET_RALLY_POINT, SELL,
  FIRE_WEAPON, SPECIAL_POWER, PURCHASE_SCIENCE, TOGGLE_OVERCHARGE, SWITCH_WEAPON, SELECT_ALL_UNITS_OF_TYPE…
- Tugma bayroqlari: NEED_TARGET_ENEMY/NEUTRAL/ALLY_OBJECT, NEED_TARGET_POS, NEED_UPGRADE, NEED_SPECIAL_POWER_SCIENCE,
  MUST_BE_STOPPED, OK_FOR_MULTI_SELECT, NOT_QUEUEABLE, SINGLE_USE_COMMAND, CAN_USE_WAYPOINTS.
- Tugma maydonlari: nom, tur, bayroqlar, shablon, yaxshilash, maxsus kuch, radius kursori, kursor / noto'g'ri kursor,
  matn, tavsif, "sotib olingan" matni, "zid" matni, qurol uyasi, fan ro'yxati, **chegara turi** (BUILD / UPGRADE / ACTION /
  SYSTEM — rang bilan), rasm, ovoz, yonib-o'chish soni.
- Chegaralar: to'plamda 18 tugma (UI 14 ta ko'rsatadi), navbat 9, bino ichi 10, kuch yorliqlari 11, fan paneli 4/15/4.
- **Holatlar** (CommandAvailability): RESTRICTED (kulrang), AVAILABLE, ACTIVE (bosilgan), HIDDEN, NOT_READY (soat),
  CANT_AFFORD. Qoidalar: skript o'chirgan/egasiz → HIDDEN; bir martalik ishlatilgan yoki MUST_BE_STOPPED yurayotganda →
  RESTRICTED; **o'chirilgan obyekt** (EMP, kam energiya) → hammasi RESTRICTED, faqat SELL, EVACUATE, EXIT, RALLY, STOP,
  SWITCH_WEAPON qoladi; NEED_UPGRADE yo'q → RESTRICTED; NOT_QUEUEABLE navbat bo'sh emas → RESTRICTED; UNIT_BUILD navbat to'la /
  shart yo'q / chegara / joy yo'q / **pul yo'q → RESTRICTED** (ataylab CANT_AFFORD emas); yaxshilashlar pul yo'q → CANT_AFFORD;
  SPECIAL_POWER qayta yuklanayotgan → NOT_READY. Tooltip kalitlari: pul yetmaydi, shart yo'q, maksimal son, joy to'la,
  navbat to'la, allaqachon olingan, zid, narx, fan narxi, talablar.
- **Kontekstlar**: NONE, COMMAND, STRUCTURE_INVENTORY (garnizon), BEACON, UNDER_CONSTRUCTION, MULTI_SELECT, OBSERVER_INFO/
  LIST, OCL_TIMER. Tanlov: >1 tanlangan → MULTI_SELECT (faqat hammada bor OK_FOR_MULTI_SELECT tugmalar); sotilayotgan →
  hech narsa; qurilayotgan → UNDER_CONSTRUCTION; garnizon → INVENTORY; buyruq to'plami → COMMAND.
- **Navbat**: 9 ikonka, bosish bekor qiladi, faqat birinchisida "teskari soat" (BuildUpClockColor), veteranlik qoplamasi.
- **General paneli**: 1/3/8 darajali tugmalar; faol = fan yo'q + shartlar bor + narx ≤ ochko; ochko, daraja, unvon;
  XP chizig'i = (skill − pastki) × 100 / (yuqori − pastki); sarflanmagan ochko bo'lsa yulduz yonib-o'chadi.
- **Kuch yorliqlari** fraksiya bo'yicha; tanlovdan qat'i nazar egasi binodan otadi. **ControlBarScheme** har tomon uchun:
  rasmlar, soat rangi, 4 chegara rangi, radarda "hujum yog'dusi".

| Bizda | Holat |
| --- | --- |
| `BuildMenu.js` pastki panel (hamma davlatga, 2026-12-19), `HUD.js`, portretlar `zona.skin`, `config.emblem` | ✅ 04-1, 04-6 qisman |
| Tugma holatlari 5 ta (kulrang / tayyor / faol / soat / pul yo'q) + sababli tooltip (`commandRejected.reason` matnlari) | 🟡 U-1 (qonun 04-6 "5 holat ⏳") |
| Navbat: faqat birinchisida soat, bosish bekor, 9 chegara | 🟡 U-1 |
| Ko'p tanlov: umumiy tugmalar | 🟡 U-2 |
| Chegara rangi (qurish / yaxshilash / harakat / tizim) | 🟡 U-1 (dizayn skilli ranglari bilan) |
| General paneli | ⏳ T-1 bilan (03-6) |

## 2. Kiritish va tanlash (SelectionXlat, CommandXlat)

- Sudrab tanlash dragTolerance px dan keyin; **sudrab tanlash binoni olmaydi**, faqat o'z birliklari; bosib tanlash dushmanni
  ham oladi (buyruq berib bo'lmaydi). Yashirin / tanlanmas / MASKED / UI ostidagi chetga.
- **Ikki marta bosish** — ekrandagi shu turdagilar; Alt bilan butun xarita; Shift oldingi tanlovni saqlaydi. MaxSelectionSize.
  **Guruhlar 0–9**: yaratish / tanlash / qo'shish / ko'rish; bir guruh 20 kadr ichida ikki marta → kamera unga.
- O'ng tugma: harakat < tolerance, vaqt < toleranceMS, kamera < tolerance3D bo'lsa bosish; faol buyruqni bekor qiladi, aks
  holda tanlovni bo'shatadi. Alternativ sichqon rejimi. `SELECT_ALL` quruvchi, yig'uvchi, bino, konteynerdagini chetga.
  Meta: keyingi/oldingi birlik, keyingi/oldingi ishchi, qahramon, shtabga, **oxirgi radar hodisasiga sakrash**, tarqalish,
  stop, follow, attack-move rejimi, kamera reset, 8 kamera xatcho'pi. Modifikator rejimlari: majburiy otish, majburiy
  yurish, yo'l nuqtalari, tanlovni afzal ko'rish.
- **Kontekst buyrug'i ustuvorligi** (birinchi mos keladigani): yo'l nuqtasi → faol UI buyrug'i → kuch manzili → qurilishni
  davom ettirish → dock → ta'mir → ta'mirlanish → davolanish → o'g'irlash → mashina-bomba → sabotaj → salvage → kirish →
  **hujum** (yoki yurib hujum) → egallash/hack → pul o'g'irlash → bino o'chirish → yig'ilish nuqtasi → imkonsiz hujum → **yurish**
  (tez yo'l tekshiruvi o'tmasa noto'g'ri kursor; tumanda tekshirilmaydi). Majburiy otishda 4–13 o'tkazib yuboriladi.
- Kursorlar ~37: MOVETO, ATTACKMOVETO, ATTACK_OBJECT, FORCE_ATTACK_OBJECT/GROUND, BUILD_PLACEMENT, INVALID_BUILD,
  GENERIC_INVALID, SELECTING, ENTER_FRIENDLY/AGGRESSIVELY, SET_RALLY_POINT, GET_REPAIRED/HEALED, DO_REPAIR,
  RESUME_CONSTRUCTION, CAPTUREBUILDING, DOCK, WAYPOINT, **OUTRANGE** (yetmaydi — yurib hujum), HACK… Radius kursorlari har
  kuch uchun.
- **Joylash arvohi**: sichqon ortidan; tugma bosib turilsa burchak = langar→sichqon; qonuniylik har ikkinchi kadrda;
  noto'g'ri → qizil rang + qizil "bib" belgilar; devor — qator.
- **Bekor ishchi tugmasi**: bekor quruvchilar ro'yxati bo'ylab aylanadi, kamera unga.

| Bizda | Holat |
| --- | --- |
| `Input.js`: sudrab tanlash, ikki marta bosish (tur), Ctrl+raqam guruhlar, o'ng tugma kontekst (yurish / hujum / egallash / ta'mir), Alt+o'ng majburiy otish, yo'l nuqtalari | ✅ 04-2, 04-3 |
| Sudrab tanlashda binolar olinmaydi; guruhni ikki marta bosish → kamera | 🟡 U-3 |
| Bekor ishchi tugmasi; oxirgi radar hodisasiga sakrash (Space) | 🟡 U-3 |
| OUTRANGE kursori (masofa yetmaydi → yurib hujum) | 🟡 U-3 |
| Joylash arvohi: qizil / yashil, burchak | ✅ 04-5 (burchak ✖ — plitka to'ri) |

## 3. E'lonchi (EVA), xabarlar, taymerlar

- EVA xabarlari: LowPower, InsufficientFunds, Superweapon Detected / Launched / Ready × Own/Ally/Enemy, BuildingLost,
  BaseUnderAttack, AllyUnderAttack, UnitLost, GeneralLevelUp, UpgradeComplete, VehicleStolen, BuildingStolen, CashStolen…
  Har biri Priority, TimeBetweenChecksMS, ExpirationTimeMS, SideSounds. **Bir vaqtda bitta** gapiradi, ustuvorlik yuqori
  g'olib, cooldown tugaguncha qayta tekshirilmaydi.
- Matn: 6 qator (MessageDelayMS), harbiy sarlavha, suzuvchi matn (pul +N), popup.
- **Superqurol taymeri**: har o'yinchi uchun, o'z rangida; faqat shared + public + bino; "Nom: M:SS" o'ngga tekis;
  tayyor → qalin + yonib-o'chish; qurilayotganda yashirin; birinchi tayyor → EVA.

| Bizda | Holat |
| --- | --- |
| Ovozli e'lonchi (`media/`), superqurol taymeri HUD'da hamma davlat uchun, suzuvchi "+pul" | ✅ 04-8, 04-11 |
| Bir vaqtda bitta e'lon, ustuvorlik va cooldown jadvali | 🟡 U-4: `EVA` jadvali `view/media` da (Fozil) |
| HUD matn lentasi (6 qator) | ⏳ 04-8 → U-4 |

## 4. Radar / minimap

128×128; chizish tartibi: qora chegara → relyef (balandlik rangi) → obyektlar (yashirin — miltillaydi) → tuman → qahramon
ikonkalari → hodisalar → kamera to'rtburchagi. Radar yo'q bo'lsa chizilmaydi (brownout o'chiradi). Hodisa ranglari:
CONSTRUCTION ko'k, UPGRADE binafsha, UNDER_ATTACK qizil, INFORMATION/BEACON sariq, INFILTRATION moviy, STEALTH yashil; umri
4 s, so'nish 0.5 s; 64 ta; bir tur 250 birlik / 10 s ichida takrorlanmaydi; hujum → yog'du + matn + ovoz.

| Bizda | Holat |
| --- | --- |
| `Minimap.js` relyef, birliklar, tuman, kamera to'rtburchagi, `minimapOrigin` | ✅ 04-9 qisman |
| Hodisa pinglari (hujum qizil, qurilish ko'k, superqurol), takror filtri, Space sakrash | 🟡 U-5 |
| Kam energiyada minimap o'chadi | 🟡 I-6 |

## 5. Kamera (View, LookAtXlat)

Balandlik 100–300 (kod), zoom 0.2–1.3; g'ildirak ±10; scroll 100/kadr × 0.5; chet 3 px (fullscreen); o'ng tugma sudrash
langardan proporsional; o'rta tugma aylantirish 0.01 rad/px; o'rta bosish (<5 kadr, <5 px) reset; xarita chegarasiga qisish;
FOLLOW/TETHER; 8 xatcho'p.

| Bizda | Holat |
| --- | --- |
| `Camera.js`: `VIEW` chegaralari, g'ildirak zoom, chet/klaviatura scroll, aylantirish, reset | ✅ 04-4 |
| Birlikni kuzatish (FOLLOW), xatcho'plar | 🟡 U-6 (kuzatuvchi rejimi uchun foydali) |

## 6. Xarita fayli va muharrir

- Katak 10 birlik; balandlik bayt × 10/16; bo'laklar: HeightMapData, BlendTileData, WorldInfo, MapPreview, SidesList (+
  skriptlar), ObjectsList, PolygonTriggers (suv/daryo), GlobalLighting, WaypointsList. Jar: katak burchaklari farqi > 9.8.
  25 relyef sinfi. Obyekt xususiyatlari: initialHealth, Indestructible, Unsellable, Targetable, Powered, Veterancy,
  GrantUpgrade, originalOwner; o'yinchi: faction, color, startMoney, isHuman, skirmishDifficulty. Yo'l nuqtalari ≤8 bog',
  3 yo'l yorlig'i. `Player_N_Start` (soni = o'yinchi), `InitialCameraPosition`. Ko'priklar: 4 minora, zarar proporsional
  tarqaladi, iskala bilan ta'mir. WorldBuilder asboblari: Brush, Mound, Ramp, Road, Water, Grove, Fence, Scorch, Waypoint,
  BuildList, Polygon…

| Bizda | Holat |
| --- | --- |
| `xarita.js` (o'qituvchi): `MAP_TILES`, zonalar, ko'l, daryo, ko'prik, o'rmon, quduqlar, `homeSupply/expansionSupply`, AI yo'l belgilari | ✅ 05-1…8 |
| Xarita xususiyatlari: boshlang'ich jon / buzilmas / egasi — bizda relyef+obyekt ro'yxati bilan | ✅ yetarli |
| Vizual xarita muharriri | ✖ (JS obyekt — o'qituvchi tahrirlaydi) |

## 7. Ko'rinish holatlari, jon chizig'i, soya, iz

- ModelCondition bayroqlari (~100): DAMAGED, REALLY_DAMAGED, RUBBLE, NIGHT, SNOW, GARRISONED, ENEMYNEAR, DOOR_1–4,
  ATTACKING, FIRING/RELOADING A/B/C, TURRET_ROTATE, MOVING, DYING, AWAITING/PARTIALLY/ACTIVELY_BEING_CONSTRUCTED, PRONE,
  AFLAME, SMOLDERING, RADAR_EXTENDING, DOCKING_*, JETEXHAUST, SOLD, CONTINUOUS_FIRE_*, CAPTURED, STUNNED, DISGUISED…
- Qurilish: bino 1 HP bilan yerdan **ko'tarilib chiqadi** (z = −h + h×foiz), ustida foiz yozuvi.
- Uy rangi: HOUSECOLOR mesh / ZHC tekstura, 16 pog'onali gradient.
- **Jon chizig'i**: faqat tanlangan yoki sichqon ostida; qurilayotgan/o'chirilgan → ko'k→moviy; aks holda qizil→sariq→yashil,
  REALLY_DAMAGED da qizilga, DAMAGED bo'lmasa yashilga og'adi; 1 px kontur. Ikonka tartibi: jon → kayfiyat → sarlavha →
  qurilish % → (tirik) davolanish, bomba, ruhlangan, o'chirilgan, o'q pips, yo'lovchi pips, **veteranlik oxirida ustida**.
  Guruh raqami faqat tanlangan o'z birliklarida.
- Soyalar: DECAL, VOLUME, PROJECTION, … Gusenitsa izi: 100 chekka, 25 dan so'nadi, oraliq 14, en 4.

| Bizda | Holat |
| --- | --- |
| Three.js modellar `zona.unitModel3D/buildingModel3D`, holat bayroqlari (shikast tutuni, qurilish iskalasi, o'lim), davlat rangi `COLORS` | ✅ 04-7, 04-13 (skill `oyin-dizayni`) |
| Jon chizig'i qoidasi (faqat tanlangan/hover; rang gradienti; qurilish ko'k) | ⏳ 04-7 → U-7 |
| Bino yerdan ko'tarilib qurilishi | 🟡 U-7 (zona `buildingModel3D` da `progress` parametri) |
| Gusenitsa izi, soya | 🟡 zona ixtiyoriy |

## 8. Zarrachalar va FX

Ustuvorlik: WEAPON_EXPLOSION < SCORCHMARK < DUST_TRAIL < BUILDUP < DEBRIS_TRAIL < UNIT_DAMAGE_FX < DEATH_EXPLOSION <
SEMI_CONSTANT < CONSTANT < WEAPON_TRAIL < AREA_EFFECT < CRITICAL < ALWAYS_RENDER. Chegara oshsa eng eski past ustuvorlikdagi
o'chiriladi. Shablon: Shader (ADDITIVE/ALPHA/MULTIPLY), Type, Lifetime, Size(+rate), 8 rang/alfa kadr, Burst, tezlik
turi (ORTHO/SPHERICAL/HEMI/CYLINDRICAL/OUTWARD), hajm (POINT/LINE/BOX/SPHERE/CYLINDER), Gravity, Wind. FXList: Sound,
Tracer, LightPulse, **ViewShake** (SUBTLE/NORMAL/STRONG/SEVERE), TerrainScorch, ParticleSystem. DamageFX zarar turi ×
**hujumchi** veteranligi: AmountForMajorFX dan katta → Major, aks holda Minor; ThrottleTime.

| Bizda | Holat |
| --- | --- |
| `Effects.js`: portlash, tutun, zarba to'lqini (`shockwave`), katta havo zarbasi (2026-12-20), `STYLE` raqamlari | ✅ |
| Zarracha byudjeti va ustuvorlik (ko'p jangda FPS) | 🟡 U-8: `VIEW.MAX_PARTICLES`, eng eski/past ustuvorlikni o'chirish |
| Kamera silkinishi darajalari (strategik qurol) | 🟡 U-8 |

## 9. Ovoz

Birlik ovozlari: VoiceSelect/GroupSelect/Move/Attack/Enter/Fear/Created/TaskUnable/TaskComplete/MeetEnemy/Guard…;
SoundMoveStart/Loop, Ambient (shikast darajasi bo'yicha), StealthOn/Off, OnDamaged, Promoted. Buyruq ovozi tur bo'yicha,
tanlov bo'ylab "kuchaytiriladi" (yurish → ezish). AudioEvent: Volume, PitchShift, Limit, Priority LOWEST..CRITICAL,
Type (UI, WORLD, SHROUDED, PLAYER/ALLIES/ENEMIES/EVERYONE), Control (LOOP, RANDOM, INTERRUPT), Min/MaxRange.
Qoidalar: kategoriya o'chiq → tashlanadi; kimga eshitilishi bayroqlar bilan; MinSampleVolume dan past → tashlanadi.
MiscAudio: hujum ogohlantirishlari, GUIClick, NoCanDo, MoneyDeposit/Withdraw, UnitPromoted, BuildingDisabled. Musiqa ro'yxat
bo'yicha aylanadi.

| Bizda | Holat |
| --- | --- |
| `media/` ovozlar CC0 kutubxonadan, e'lonchi, tanlov/buyruq ovozi | ✅ (skill `oyin-dizayni`) |
| Ovoz chegarasi (Limit — bir tur bir vaqtda N ta), masofa bo'yicha pasayish, kimga eshitilishi (o'z/dushman) | 🟡 U-9 |
| Birlik ovozlari to'plami (tanlash / yurish / hujum / qo'rquv / ko'tarilish) | 🟡 zona `skin.voices` ixtiyoriy |
