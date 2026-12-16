// tuning.js — birliklar tizimining VAQTINCHA raqamlari (egasi: Sardor).
// Bu raqamlar TZ'da bor (docs/tz/sardor.md, 1-vazifa 3-qadam), lekin hali constants.js da yo'q.
// SO'ROV (Savronga): ularni constants.js dagi UNIT_TUNING ga ko'chirish. Ko'chirilgach bu fayl
// UNIT_TUNING dan qayta eksport qiladi va boshqa fayllar o'zgarmaydi.

/** 3 s (REPATH_SECONDS) ichida shundan kam yurgan birlik "tiqilgan" hisoblanadi (plitka). */
export const STUCK_MIN_MOVE_TILES = 0.3;
/** Tiqilgan birlik yo'lni shuncha marta qayta hisoblaydi; keyin ham yurmasa — to'xtaydi (idle). */
export const STUCK_MAX_REPATHS = 2;
/** Spatial hash katagining o'lchami (plitka). */
export const SPATIAL_CELL_TILES = 4;
