# 01 — Dvigatel arxitekturasi, kutubxonalar, asboblar

Manba: `GeneralsMD/Code`. Yo'llar shunga nisbatan. Bizdagi mos joy — oxirgi ustunda yoki "Bizda" qatorida.

## 1. Papka tuzilishi

| Papka | Nima | Bizda |
| --- | --- | --- |
| `Main/WinMain.cpp` | Win32 kirish nuqtasi: `GameEngine` yaratadi, `execute()` | `src/main.js` + Phaser |
| `GameEngine/Source/Common/` | Asosiy sikl (`GameEngine.cpp`), `GlobalData` (GameData.ini), `INI/` (parserlar), `RandomValue`, `MessageStream`, `Recorder` (replay), `Thing/` (shablon va modul fabrikasi), `RTS/` (Player, Team, Money, Energy, Science, SpecialPower, ScoreKeeper, Handicap, ResourceGatheringManager) | `src/sim/core/` (Simulation, World, Rng, Commands, Events, constants) |
| `GameEngine/Source/GameLogic/` | Determinik simulyatsiya: `AI/` (yo'l topish, holatlar, skirmish AI), `Object/` (Object, Weapon, Armor, Locomotor, ExperienceTracker, PartitionManager + modul papkalari), `ScriptEngine/` (xarita skriptlari, g'alaba), `System/` (GameLogic, Damage, CrateSystem, RankInfo), `Map/` | `src/sim/` |
| `GameEngine/Source/GameClient/` | Ko'rinish: Drawable, InGameUI, GUI/ControlBar, Input, View (kamera), FXList, Eva, Radar, MessageStream (kiritish tarjimonlari) | `src/view/` |
| `GameEngine/Source/GameNetwork/` | Lockstep tarmoq: Network, ConnectionManager, FrameData, NetCommandMsg, Transport/udp, LAN, GameSpy, NAT, fayl uzatish | `src/view/Online.js` (ws) |
| `GameEngineDevice/` | Platforma qatlamlari: `W3DDevice` (Westwood 3D, DirectX 8), `MilesAudioDevice`, `VideoDevice/Bink`, `Win32Device` | Three.js, Web Audio |
| `Libraries/Source/` | `WWVegas/` (WW3D2 render, WWMath, WWLib, WWAudio, WWSaveLoad), `Compression/` (EAC, LZH, zlib), `WPAudio`, `STLport`, `GameSpy`, `max4sdk`, `Benchmark` | brauzer API, Vite |
| `Tools/` | WorldBuilder (xarita muharriri), GUIEdit (.wnd), ParticleEditor, ImagePacker (atlas), MapCacheBuilder, max2w3d (3ds Max eksport), Babylon (lokalizatsiya .csf), CRCDiff (desync tahlili), Launcher, PATCHGET, matchbot, versionUpdate | `tools/` (validate, germany-command) |

## 2. Uchinchi tomon kutubxonalari (README "Dependencies")

DirectX SDK 9 (render DX8 davri), STLport 4.5.3 (`stlport.diff` patch), 3ds Max 4 SDK (eksport), NVASM (shader),
BYTEmark, RAD Miles Sound System 6 + Asimp3 (MP3), RAD Bink (video), SafeDisk (nusxa himoyasi; 1024-kadrda tekshiradi),
GameSpy (onlayn lobbi), zlib 1.1.4, LZH-Light 1.0, Granny (RAD animatsiya). Hammasi mulkiy va repoda yo'q, shuning
uchun loyihani qayta yig'ib bo'lmaydi. **Bizda:** hammasining o'rnini brauzer beradi — Three.js (render), Web Audio,
WebSocket, Vite. Yangi kutubxona kerak emas (CLAUDE.md: yangi npm paket taqiq).

## 3. Asosiy sikl va kadr tezligi

- `LOGICFRAMES_PER_SECOND = 30`, `MSEC_PER_LOGICFRAME_REAL = 1000/30` (`Include/Common/GameCommon.h`). Render chegarasi
  `DEFAULT_MAX_FPS 45`. Hamma INI vaqtlar millisekundda yoziladi, kadrlarga aylantiriladi.
- `GameEngine::update()` tartibi: CRC tekshiruvi → Radar → Audio → GameClient → MessageStream → Network → **GameLogic**
  (faqat tarmoq kadri tayyor bo'lsa).
- `GameLogic::update()` tartibi: ScriptEngine → TerrainLogic → CRC → Recorder → `processCommandList` → **uyquli update
  modullar** (navbat, har modul keyingi chaqirish kadrini qaytaradi; `UPDATE_SLEEP_NONE` = har kadr) → AI → BuildAssistant
  → PartitionManager → yo'q qilish ro'yxati → WeaponStore/LocomotorStore/VictoryConditions → `frame++`.
- **Bizda:** 10 tik/s (`TICKS_PER_SECOND`), `Simulation.step()` tartibi CONTRACTS §2.1 da qotirilgan (economy →
  production → abilities → superweapons → mines → movement → combat → projectiles → vision → scores). Mos keladi,
  faqat "uyquli modul" optimizatsiyasi bizda yo'q (kerak emas: obyekt soni kichik).

## 4. Logika ↔ ko'rinish ajratilishi

- Logika `Object`, ko'rinish `Drawable`; `GameLogic::sendObjectCreated` → `ThingFactory->newDrawable` → `bindObjectAndDrawable`.
  Draw va ClientUpdate modullari Drawable'da. `KINDOF_DRAWABLE_ONLY` shablonlar logikasiz.
- Kiritish → `GameMessage` → `TheCommandList` → tarmoq → logika. Ko'rinish logikaga to'g'ridan-to'g'ri tegmaydi.
- **Bizda:** aynan shu: `src/sim/` (Phaser, window, Math.random taqiq) ↔ `src/view/`; `sim.issueCommand` va
  `sim.events.on` (CONTRACTS §1). ✅

## 5. Determinizm va tasodif

- Uchta mustaqil generator: `theGameLogicSeed`, `theGameClientSeed`, `theGameAudioSeed` (`Common/RandomValue.cpp`,
  add-with-carry). Izoh: "GameClient tasodifi GameLogic determinizmini buzmasligi uchun ajratilgan". Urug' replay'da saqlanadi.
- Tarmoq: lockstep, buyruqlar kelajak kadrga belgilanadi (`NetCommandMsg` bajarish kadri); `MAX_FRAMES_AHEAD 128`,
  `MIN_RUNAHEAD 10`, boshlang'ich run-ahead 30 kadr, `RUNAHEADMETRICS` bilan sozlanadi; logika hamma o'yinchidan kadr
  ma'lumoti kelgandagina yuradi; CRC har N kadrda `Xfer` orqali (obyektlar, partition, PlayerList, AI). Vaqtlar:
  metrics 500 ms, disconnect 5 s, timeout 60 s. Buyruq turlari: ACK, FRAMEINFO, GAMECOMMAND, PLAYERLEAVE, RUNAHEAD,
  DESTROYPLAYER, KEEPALIVE, CHAT, DISCONNECT*, FILE*, FRAMERESENDREQUEST.
- **Bizda:** `world.rng` (yagona, `Rng.js`), ko'rinishda `Math.random` ruxsat. Onlayn rejim `Online.js` ✅ oddiy;
  CRC-tekshiruv va run-ahead ⏳ (06-reja, R-2).

## 6. Ma'lumotga asoslangan dizayn (INI)

INI bloklari (`Common/INI/INI.cpp`): AIData, Armor, AudioEvent, AudioSettings, Bridge, Campaign, CommandButton,
CommandMap (tugmalar), CommandSet, ControlBarScheme, CrateData, DamageFX, EvaEvent, FXList, **GameData**, Locomotor,
MapCache, MappedImage, Mouse, MouseCursor, MultiplayerSettings, MultiplayerStartingMoneyChoice, MusicTrack, **Object**,
ObjectCreationList, ObjectReskin, ParticleSystem, PlayerTemplate, Road, **Science**, **Rank**, **SpecialPower**,
Terrain, **Upgrade**, Video, WaterSet, Weather, **Weapon**, LOD sozlamalari.

GameData maydonlari (koddagi standart): `ValuePerSupplyBox 100`, `SellPercentage 1.0`, `UnitDamagedThreshold 0.5`,
`UnitReallyDamagedThreshold 0.1`, `HealthBonus_Veteran/Elite/Heroic 1.0`, `WeaponBonus` to'plami, `MinCameraHeight 100`,
`MaxCameraHeight 300`, `PowerBarBase 7`, `PowerBarIntervals 3`, `PowerBarYellowRange 5`, `groupSelectMinSelectSize 5`,
`maxUnitSelectSounds 8`, `ShroudOn`, `FogOfWarOn false`, mina zichligi 0.01 / masofa 40, `SpecialPowerUsesDelay`,
`MaxShakeIntensity 10`, `MaxShakeRange 150`, `DefaultStructureRubbleHeight 1.0`. Ko'p qiymat kodda 0 — haqiqiysi INI da.

PlayerTemplate (fraksiya): Side, StartMoney, StartingBuilding, StartingUnit0–9, ProductionCostChange,
ProductionTimeChange, ProductionVeterancyLevel, IntrinsicSciences, PurchaseScienceCommandSetRank1/3/8,
IntrinsicSciencePurchasePoints, SpecialPowerShortcut*, IsObserver.

- **Bizda:** hamma raqam `src/sim/core/constants.js` da (bitta fayl), davlat farqi `config.js` (8 ball, maxsus birlik,
  qobiliyat, strategik qurol) — PlayerTemplate'ning soddalashgan ko'rinishi ✅. INI o'rniga JS obyektlari — to'g'ri tanlov.

## 7. Modul (behavior) tizimi — eng muhim arxitektura g'oyasi

- Har `Object` INI bloki — `ThingTemplate` + **modullar ro'yxati**: `Behavior = X`, `Body = Y`, `Draw = Z`,
  `ClientUpdate = W`. `ModuleFactory::init()` ~205 sinfni ro'yxatga oladi. Interfeys bitlari: UPDATE, DIE, DAMAGE,
  CREATE, COLLIDE, BODY, CONTAIN, UPGRADE, SPECIAL_POWER, DESTROY, DRAW, CLIENT_UPDATE.
- Modul papkalari (`Source/GameLogic/Object/`):
  - **Behavior (30+):** AutoHeal, Bridge*, BunkerBuster, Countermeasures, DumbProjectile, FireWeaponWhenDamaged/Dead,
    FlightDeck, GenerateMinefield, GrantStealth, InstantDeath, JetSlowDeath, Minefield, NeutronBlast, Overcharge,
    ParkingPlace, Poisoned, POWTruck, Prison, PropagandaCenter/Tower, RebuildHole, SlowDeath, Spawn,
    SupplyWarehouseCrippling, TechBuilding, Physics, HelicopterSlowDeath.
  - **Body (8):** ActiveBody, StructureBody, HighlanderBody, ImmortalBody, UndeadBody, InactiveBody, HiveStructureBody.
  - **Collide:** CrateCollide (17 tur: Money, Salvage, Unit, Veterancy, Heal, Shroud, Sabotage×8, ConvertToCarBomb,
    Hijack), FireWeaponCollide, SquishCollide.
  - **Contain (13):** Garrison, Open, Transport, Tunnel, Overlord, Parachute, Helix, RiderChange, Heal, Cave,
    InternetHack, MobNexus, RailedTransport.
  - **Create (8), Damage (3), Destroy (1), Die (12):** CreateCrateDie, CreateObjectDie, CrushDie, EjectPilotDie,
    FXListDie, RebuildHoleExposeDie, SpecialPowerCompletionDie, UpgradeDie…
  - **Helper (8):** Defection, Repulsor, WeaponStatus, StatusDamage, SubdualDamage, TempWeaponBonus.
  - **SpecialPower (11):** OCLSpecialPower, CashHack, SpyVision, Defector, CashBounty, CleanupArea, FireWeaponPower,
    BaikonurLaunch, Demoralize, SpecialAbility.
  - **Update (~75):** AIUpdate (+ Dozer, Worker, SupplyTruck, Jet, Chinook, Missile, Transport, HackInternet, Wander…),
    DockUpdate (Supply, Repair, Prison), ProductionExit (4), ProductionUpdate, PowerPlant, Stealth, StealthDetector,
    EMP, Flammable, FireSpread, Horde, Laser, PointDefenseLaser, RadiusDecal, SpecialAbility, StructureCollapse/Topple,
    ParticleUplinkCannon, SpectreGunship, NeutronMissile, BattlePlan, DemoTrap, DynamicShroudClearingRange…
  - **Upgrade (21):** Armor, CommandSet, CostModifier, ExperienceScalar, GrantScience, LocomotorSet, MaxHealth,
    ModelCondition, ObjectCreation, PassengersFire, PowerPlant, Radar, ReplaceObject, StatusBits, Stealth, SubObjects,
    UnpauseSpecialPower, WeaponBonus, WeaponSet.
  - **Draw (device):** W3DModelDraw, W3DTankDraw, W3DTruckDraw, W3DOverlord*Draw, W3DLaserDraw, W3DTreeDraw…
- **Bizda:** modul tizimi yo'q — tizimlar funksiya sifatida (`updateCombat`, `updateEconomy`…) va birlik turi
  `UNIT_STATS` dagi bayroqlar bilan (`jet`, `submarine`, `naval`, `airborne`). Bu bizning o'lchamimiz uchun yetarli va
  o'quvchilarga tushunarli. Lekin ikki g'oya olinadi (06-reja, R-1): **(a)** `KindOf` bayroqlar to'plami → bizda
  `UNIT_STATS[*].kind`/`tags` sifatida; **(b)** "obyekt = xususiyatlar ro'yxati" — zona yangi birlik berganda yadro
  kodini o'zgartirmasdan bayroqlar bilan ishlashi uchun.

## 8. O'yinchi va jamoa modeli

- `Player`: Money, Energy, Sciences, unvon, yaxshilashlar, ScoreKeeper, Handicap, TunnelTracker. `PlayerTemplate` — fraksiya.
  `Team`/`TeamTemplate` — skript va AI guruhlari. `MAX_PLAYER_COUNT 16`. Munosabat: `ENEMIES / NEUTRAL / ALLIES`,
  jamoa darajasida ustunlik, keyin o'yinchi darajasi.
- **KindOf bayroqlari** (~130, `Include/Common/KindOf.h`), eng muhimlari: STRUCTURE, INFANTRY, VEHICLE, AIRCRAFT, HUGE_VEHICLE,
  DOZER, HARVESTER, COMMANDCENTER, TRANSPORT, PROJECTILE, SELECTABLE, IMMOBILE, CAN_ATTACK, NO_GARRISON, REPAIR_PAD,
  HEAL_PAD, CASH_GENERATOR, **MP_COUNT_FOR_VICTORY**, SCORE, CAPTURABLE, MINE, DEFENSIVE_WALL, FS_POWER/FACTORY/
  BASE_DEFENSE/TECHNOLOGY/SUPPLY_CENTER/SUPERWEAPON/BARRACKS/WARFACTORY/AIRFIELD (AI baza skeleti rollari),
  TECH_BUILDING, POWERED, SUPPLY_SOURCE, HERO, DRONE, BOAT, CANNOT_RETALIATE, EMP_HARDENED, ATTACK_NEEDS_LINE_OF_SIGHT,
  DISGUISER, IMMUNE_TO_CAPTURE, IGNORES_SELECT_ALL, DONT_AUTO_CRUSH_INFANTRY.
- **Bizda:** `world.countries[id]` (CONTRACTS §3.1) = Player; ittifoq yo'q (har kim har kimga dushman) — turnir formati
  uchun ataylab. Ittifoq ✖ olinmaydi (4 davlat raqobati — o'yin g'oyasi). Kuzatuvchi (`countryId = null`) ✅.
