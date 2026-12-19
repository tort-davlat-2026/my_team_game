import { sheetFrame, FRAME_H, FRAME_W } from './ui/germanCatalogue.js';
import { COMMAND_SHEET } from './ui/germanCommand.js';
import { drawStatusBar } from './statusBar.js';
import { drawDamage } from './damageFx.js';
// BuildingRenderer.js — binolar va ta'minot omborlari: har tur shakli, qurilish jarayoni, jon chizig'i, sotish,
// energiya kamomadi, tuman (yadro ko'rinishi).
// Faqat CHIZADI: sim.world ni o'qiydi (CONTRACTS §10). Davlat zona.drawBuilding bersa — uning rasmi (§9.4).
// Rasm tartibi: zona.drawBuilding → dizayn kutubxonasi (ctx.media, zona.skin) → eski soxta 3D (kutubxona yuklanmasa).
import { HEALTH_STATES, TILE_SIZE, SUPPLY } from '../sim/core/constants.js';
import { hasPower } from '../sim/economy/Building.js';
import { isVisibleTo, ghostsOf } from '../sim/core/Vision.js';
import { COUNTRIES, colorToNumber, drawWithZona } from '../countries/index.js';
import { ART_RES, dirIndex } from './art/ArtCache.js';
import { ISO } from './art/Iso.js';
import * as M from './art/models.js';

/** Bino turi → soxta 3D modeli (art/models.js). */
const BUILDING_ART = Object.freeze({
  superweapon: M.superweapon,
  hq: M.hq, powerPlant: M.powerPlant, barracks: M.barracks, factory: M.factory,
  techCenter: M.techCenter, incomeBuilding: M.incomeBuilding,
  supplyCenter: M.supplyCenter, tower: M.towerBase, wall: M.wall,
});
/** Rasm chegaralari (dunyo px): soya o'ngga-pastga tushadi, balandlik yuqoriga chiqadi. */
const FRAME = Object.freeze({ MARGIN: 4, SHADOW_X: 0.65, SHADOW_Y: 0.8 });
const TOWER_FRAME = Object.freeze({ w: 64, h: 64, ox: 32, oy: 44 });
const SUPPLY_LEVELS = 4; // ombor rasmi necha bosqichda kamayadi
const GHOST_TINT_ART = 0x5b6170;

/** Chizish uslubi (faqat ko'rinish). Piksellar — dunyo koordinatasida. */
const STYLE = Object.freeze({
  PAD: 3, // bino plitkalar chetidan ichkariga
  WALL_PAD: 1,
  ROOF_INSET: 8, // ichki "tom" to'rtburchagi
  OUTLINE: 0x111827,
  OUTLINE_PX: 2,
  UNFINISHED_ALPHA: 0.45, // qurilayotgan bino shaffof
  SCAFFOLD: 0xfbbf24, // qurilish iskala chiziqlari
  HP_BAR_H: 4,
  HP_BAR_GAP: 6,
  HP_BACK: 0x111827,
  HP_GOOD: 0x22c55e,
  HP_MID: 0xfacc15,
  HP_LOW: 0xef4444,
  PROGRESS: 0x60a5fa,
  ARMOR_GLOW: 0x93c5fd, // mustahkam mudofaa (fortify) yoqilganda hoshiya
  TOWER_BARREL: 0.45, // minora stvoli uzunligi (bino o'lchamiga nisbatan)
  TOWER_BARREL_W: 4,
  CULL_MARGIN: TILE_SIZE * 4,
  GHOST_ALPHA: 0.45, // tumandagi dushman binosi arvohi (qonun 02, 12-band)
  GHOST_TINT: 0x0b1220,
  SELLING: 0xf97316, // sotilayotgan bino hoshiyasi
  UNPOWERED_ALPHA: 0.55, // energiyasiz minora xira
  BOLT: 0xfde047, // stansiya chaqmoq belgisi
  CRATE: 0xb45309, // ombor qutisi
  CRATE_DARK: 0x78350f,
  CRATE_EMPTY: 0x57534e, // bo'sh katta ombor
  CRATE_PX: 9, // bitta quti tomoni
});

export class BuildingRenderer {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.g = scene.add.graphics();
    ctx.worldLayer.add(this.g);
    /** Rasmlar: bino id → {img, turret, key}; arvohlar va omborlar alohida. */
    this.sprites = new Map();
    this.ghostSprites = new Map();
    this.supplySprites = new Map();
  }

  /** Bino rasmi (kesh): tur, o'lcham, egasi bo'yicha bitta rasm. */
  buildingTexture(type, owner, w, h) {
    const top = (M.BUILDING_TOP[type] ?? 20);
    const fw = w + top * FRAME.SHADOW_X + 2 * FRAME.MARGIN;
    const fh = h + top * ISO.HEIGHT + top * FRAME.SHADOW_Y + 2 * FRAME.MARGIN;
    const ox = FRAME.MARGIN;
    const oy = FRAME.MARGIN + top * ISO.HEIGHT;
    const { camo, team } = this.ctx.art.colorsOf(owner);
    const draw = BUILDING_ART[type] ?? M.supplyCenter;
    return this.ctx.art.single(`b-${type}-${w}x${h}-${owner}`, Math.ceil(fw), Math.ceil(fh), ox, oy, (p) => draw(p, w, h, camo, team));
  }

  /** Hovuzdan rasm olish yoki yaratish (kalit o'zgarsa — yangisi). */
  imageFor(pool, id, tex) {
    let s = pool.get(id);
    if (!s || s.key !== tex.key) {
      s?.img.destroy();
      s?.turret?.destroy();
      const img = this.scene.add.image(0, 0, tex.key).setOrigin(tex.originX, tex.originY).setScale(tex.scale ?? 1 / ART_RES);
      this.ctx.objectLayer.add(img);
      s = { img, turret: null, key: tex.key };
      pool.set(id, s);
    }
    return s;
  }

  /** Shu kadrda ishlatilmagan rasmlarni o'chirish. */
  sweep(pool, used) {
    for (const [id, s] of pool) {
      if (used.has(id)) continue;
      s.img.destroy();
      s.turret?.destroy();
      pool.delete(id);
    }
  }

  /** Davlat zona.drawBuilding bersa — uning rasmi (Graphics), aks holda soxta 3D rasm. */
  usesOwnArt(owner) {
    return typeof COUNTRIES[owner]?.zona?.drawBuilding === 'function';
  }

  /** Kutubxona rasmi (atlasdan yig'ilgan bino) yoki null. */
  libraryTexture(type, owner, w, h, ghost = false) {
    const t = this.ctx.media?.buildingTexture(type, owner, w, h, { ghost });
    if (!t) return null;
    const src = this.scene.textures.get(t.key).getSourceImage();
    return { key: t.key, originX: t.pad / src.width, originY: t.pad / src.height, scale: 1 };
  }

  /** Bino rasmini joylash: qurilayotgani pastdan yuqoriga "o'sadi", energiyasiz minora xira. */
  placeBuilding(e, x, y, w, h, alpha) {
    if (e.owner === 'germany' && this.ctx.countryId === 'germany' && sheetFrame(e.type) >= 0 && this.scene.textures.exists(COMMAND_SHEET)) {
      const scale = Math.min((w+18)/FRAME_W, (h+24)/FRAME_H);
      const { img } = this.imageFor(this.sprites, e.id, { key:COMMAND_SHEET, originX:0.5, originY:0.68, scale });
      img.setFrame(sheetFrame(e.type)).setVisible(true).setPosition(x+w/2,y+h/2)
        .setDepth(y+h).setAlpha(e.completed ? alpha : 0.4+0.6*e.buildProgress);
      return;
    }
    if (this.ctx.media?.buildingLook(e.owner, e.type)) {
      this.placeLibraryBuilding(e, x, y, w, h, alpha);
      return;
    }
    const tex = this.buildingTexture(e.type, e.owner, w, h);
    const s = this.imageFor(this.sprites, e.id, tex);
    s.img.setVisible(true).setPosition(x, y).setDepth(y + h).setAlpha(alpha);
    if (e.completed) {
      if (s.cropped) {
        s.img.setCrop();
        s.cropped = false;
      }
    } else {
      const fh = s.img.frame.height;
      const cut = Math.floor(fh * (1 - Math.max(0.05, e.buildProgress ?? 0)));
      s.img.setCrop(0, cut, s.img.frame.width, fh - cut);
      s.cropped = true;
    }
    if (e.type === 'tower' && e.completed) {
      if (!s.turret) {
        const { camo, team } = this.ctx.art.colorsOf(e.owner);
        const t = this.ctx.art.strip(`b-tower-t-${e.owner}`, TOWER_FRAME.w, TOWER_FRAME.h, TOWER_FRAME.ox, TOWER_FRAME.oy,
          (p, a) => M.towerTurret(p, a, camo, team));
        s.turret = this.scene.add.image(0, 0, t.key, '0').setOrigin(t.originX, t.originY).setScale(1 / ART_RES);
        this.ctx.objectLayer.add(s.turret);
      }
      const cx = x + w / 2;
      const cy = y + h / 2;
      const target = e.targetId ? this.ctx.world.entities.get(e.targetId) : null;
      const ang = target ? Math.atan2(target.y - cy, target.x - cx) : -Math.PI / 4;
      s.turret.setVisible(true).setPosition(cx, cy).setFrame(String(dirIndex(ang))).setDepth(y + h + 0.5).setAlpha(alpha);
    } else s.turret?.setVisible(false);
  }

  /**
   * Kutubxona binosi (dizayn skill: qatlamlar + soya + davlat belgisi bitta rasmda). Qurilayotgani pastdan
   * o'sadi; minora quroli alohida rasm — nishonga buriladi (rasmda stvol PASTGA qaragan: burchak − 90°).
   */
  placeLibraryBuilding(e, x, y, w, h, alpha) {
    const tex = this.libraryTexture(e.type, e.owner, w, h);
    const s = this.imageFor(this.sprites, e.id, tex);
    s.img.setVisible(true).setPosition(x, y).setDepth(y + h).setAlpha(alpha);
    if (e.completed) {
      if (s.cropped) {
        s.img.setCrop();
        s.cropped = false;
      }
    } else {
      const fh = s.img.frame.height;
      const cut = Math.floor(fh * (1 - Math.max(0.05, e.buildProgress ?? 0)));
      s.img.setCrop(0, cut, s.img.frame.width, fh - cut);
      s.cropped = true;
    }
    const look = this.ctx.media.buildingLook(e.owner, e.type);
    if (look.gun && e.completed) {
      if (!s.turret) {
        const key = this.ctx.media.partTexture(look.gun, e.owner, { tint: false });
        s.turret = this.scene.add.image(0, 0, key).setOrigin(0.5, look.gunPivotY ?? 0.5).setScale(look.gunScale ?? 1);
        this.ctx.objectLayer.add(s.turret);
      }
      const cx = x + w / 2;
      const cy = y + h / 2;
      const target = e.targetId ? this.ctx.world.entities.get(e.targetId) : null;
      if (target) s.aim = Math.atan2(target.y - cy, target.x - cx);
      const ang = s.aim ?? Math.PI / 2;
      s.turret.setVisible(true).setPosition(cx, cy).setRotation(ang - Math.PI / 2).setDepth(y + h + 0.5).setAlpha(alpha);
      // Otish: chaqnash va ovoz (effekt moduli)
      if ((e.lastShotTick ?? null) !== null && e.lastShotTick !== s.shotTick) {
        const fresh = s.shotTick !== undefined || this.ctx.world.tick - e.lastShotTick < 2;
        s.shotTick = e.lastShotTick;
        if (fresh) {
        const reach = (look.muzzle ?? 20) * (look.gunScale ?? 1);
        this.ctx.fx?.shot('tower', cx + Math.cos(ang) * reach, cy + Math.sin(ang) * reach, ang, e.owner);
        }
      }
    } else s.turret?.setVisible(false);
  }

  /** Har kadr. */
  update(alpha = 0) {
    const g = this.g;
    const world = this.ctx.world;
    const view = this.scene.cameras.main.worldView;
    g.clear();
    this.placeSupplies(world.supplies ?? []);
    const used = new Set();
    for (const e of world.entities.values()) {
      if (e.kind !== 'building' || e.hp <= 0) continue;
      const x = e.tx * TILE_SIZE;
      const y = e.ty * TILE_SIZE;
      const w = e.w * TILE_SIZE;
      const h = e.h * TILE_SIZE;
      // Kamera ko'rmaydigan joy — chizilmaydi
      used.add(e.id); // rasm saqlanadi (kamera qaytsa qayta yaratilmaydi), ko'rinmasa — yashiriladi
      const hidden = x + w < view.x - STYLE.CULL_MARGIN || y + h < view.y - STYLE.CULL_MARGIN
        || x > view.right + STYLE.CULL_MARGIN || y > view.bottom + STYLE.CULL_MARGIN
        // Tuman: o'yinchi dushman binosini faqat ko'rib turgan bo'lsa (kuzatuvchi hammasini ko'radi)
        || (this.ctx.countryId && e.owner !== this.ctx.countryId && !isVisibleTo(world, this.ctx.countryId, e));
      if (hidden) {
        const s = this.sprites.get(e.id);
        s?.img.setVisible(false);
        s?.turret?.setVisible(false);
        continue;
      }
      this.drawBuilding(g, e, x, y, w, h);
      drawDamage(g, e, x + w * 0.65, y + h * 0.45, Math.min(2, w / 48), world.tick + alpha);
    }
    this.sweep(this.sprites, used);
    const ghostsUsed = new Set();
    if (this.ctx.countryId) this.drawGhosts(g, ghostsOf(world, this.ctx.countryId), view, ghostsUsed);
    this.sweep(this.ghostSprites, ghostsUsed);
  }

  /**
   * Arvohlar: tumandagi dushman binosi oxirgi ko'ringan holatida, xira (qonun 02, 12-band). Jon chizig'i yo'q —
   * keyingi shikast bilinmaydi.
   */
  drawGhosts(g, ghosts, view, used) {
    for (const b of ghosts) {
      const x = b.tx * TILE_SIZE;
      const y = b.ty * TILE_SIZE;
      const w = b.w * TILE_SIZE;
      const h = b.h * TILE_SIZE;
      if (x + w < view.x || y + h < view.y || x > view.right || y > view.bottom) continue;
      if (!this.usesOwnArt(b.owner)) {
        // Arvoh: oxirgi ko'ringan rasm, kulrang va xira (kutubxona binosi — oldindan kulranglangan rasm)
        const lib = this.libraryTexture(b.type, b.owner, w, h, true);
        const s = this.imageFor(this.ghostSprites, b.id, lib ?? this.buildingTexture(b.type, b.owner, w, h));
        s.img.setVisible(true).setPosition(x, y).setDepth(y + h).setAlpha(lib ? 0.75 : STYLE.GHOST_ALPHA);
        if (!lib) s.img.setTint(GHOST_TINT_ART);
        used.add(b.id);
        continue;
      }
      const cfg = COUNTRIES[b.owner]?.config ?? this.ctx.world.countries[b.owner]?.config;
      const colors = { primary: colorToNumber(cfg.colors.primary), secondary: colorToNumber(cfg.colors.secondary) };
      this.drawDefault(g, b, x, y, w, h, colors, STYLE.GHOST_ALPHA);
      g.fillStyle(STYLE.GHOST_TINT, STYLE.GHOST_ALPHA);
      g.fillRect(x, y, w, h);
    }
  }

  /** Ta'minot omborlari (soxta 3D): quti kamaygan sari uyum kichrayadi (SUPPLY_LEVELS bosqich). */
  placeSupplies(supplies) {
    const used = new Set();
    for (const s of supplies) {
      const w = s.w * TILE_SIZE;
      const h = s.h * TILE_SIZE;
      const level = s.boxes <= 0 ? 0 : Math.ceil((SUPPLY_LEVELS * s.boxes) / SUPPLY.BOXES[s.kind]);
      const lib = this.ctx.media?.supplyTexture(w, h, level / SUPPLY_LEVELS);
      if (lib) {
        const src = this.scene.textures.get(lib.key).getSourceImage();
        const tex = { key: lib.key, originX: lib.pad / src.width, originY: lib.pad / src.height, scale: 1 };
        const sp = this.imageFor(this.supplySprites, s.id, tex);
        sp.img.setVisible(true).setPosition(s.tx * TILE_SIZE, s.ty * TILE_SIZE).setDepth(s.ty * TILE_SIZE + h);
        used.add(s.id);
        continue;
      }
      const top = 20;
      const fw = Math.ceil(w + top * 0.65 + 8);
      const fh = Math.ceil(h + top * ISO.HEIGHT + top * 0.8 + 8);
      const tex = this.ctx.art.single(`s-${w}x${h}-${level}`, fw, fh, 4, 4 + top * ISO.HEIGHT,
        (p) => M.supplyPile(p, w, h, level / SUPPLY_LEVELS));
      const sp = this.imageFor(this.supplySprites, s.id, tex);
      sp.img.setVisible(true).setPosition(s.tx * TILE_SIZE, s.ty * TILE_SIZE).setDepth(s.ty * TILE_SIZE + h);
      used.add(s.id);
    }
    this.sweep(this.supplySprites, used);
  }

  /** (Eski, Graphics) ta'minot omborlari — endi ishlatilmaydi, placeSupplies chizadi. */
  drawSupplies(g, supplies) {
    const q = STYLE.CRATE_PX;
    for (const s of supplies) {
      const x = s.tx * TILE_SIZE;
      const y = s.ty * TILE_SIZE;
      const w = s.w * TILE_SIZE;
      const h = s.h * TILE_SIZE;
      g.fillStyle(STYLE.CRATE_DARK, 0.5);
      g.fillRect(x + 2, y + 2, w - 4, h - 4);
      if (s.boxes <= 0) {
        g.fillStyle(STYLE.CRATE_EMPTY, 1);
        g.fillRect(x + w / 4, y + h / 4, w / 2, h / 2);
        continue;
      }
      const cols = Math.floor((w - 4) / (q + 1));
      const rows = Math.floor((h - 4) / (q + 1));
      const shown = Math.ceil((cols * rows * s.boxes) / SUPPLY.BOXES[s.kind]);
      for (let i = 0; i < shown; i++) {
        const cx = x + 3 + (i % cols) * (q + 1);
        const cy = y + 3 + Math.floor(i / cols) * (q + 1);
        g.fillStyle(STYLE.CRATE, 1);
        g.fillRect(cx, cy, q, q);
        g.lineStyle(1, STYLE.CRATE_DARK, 1);
        g.strokeRect(cx, cy, q, q);
      }
    }
  }

  drawBuilding(g, e, x, y, w, h) {
    const cfg = COUNTRIES[e.owner]?.config ?? this.ctx.world.countries[e.owner]?.config;
    const colors = { primary: colorToNumber(cfg.colors.primary), secondary: colorToNumber(cfg.colors.secondary) };
    let alpha = e.completed ? 1 : STYLE.UNFINISHED_ALPHA;
    if (e.type === 'tower' && !hasPower(this.ctx.world.countries[e.owner])) alpha = STYLE.UNPOWERED_ALPHA;

    // Davlatning o'z rasmi (zona.js): (0,0) — bino markazi. Bermasa — soxta 3D rasm
    let drawn = false;
    if (this.usesOwnArt(e.owner)) {
      g.save();
      g.translateCanvas(x + w / 2, y + h / 2);
      drawn = drawWithZona(e.owner, 'drawBuilding', g, e.type, colors, w, h); // false — standart (soxta 3D) rasm
      g.restore();
    }
    if (drawn) {
      const s = this.sprites.get(e.id);
      s?.img.setVisible(false);
      s?.turret?.setVisible(false);
    } else this.placeBuilding(e, x, y, w, h, e.completed ? alpha : 1);

    if (e.effects?.armor) {
      g.lineStyle(STYLE.OUTLINE_PX, STYLE.ARMOR_GLOW, 1);
      g.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
    if (e.selling) {
      g.lineStyle(STYLE.OUTLINE_PX, STYLE.SELLING, 1);
      g.strokeRect(x + 2, y + 2, w - 4, h - 4);
      g.lineBetween(x + 2, y + 2, x + w - 2, y + h - 2);
    }
    if (!e.completed) this.drawProgress(g, e, x, y, w, h);
    else if (e.hp < e.maxHp && e.type !== 'wall') this.drawHp(g, e, x, y, w);
  }

  /** Standart rasm: har tur o'z shakli bilan, davlat ranglarida. */
  drawDefault(g, e, x, y, w, h, colors, alpha) {
    const pad = e.type === 'wall' ? STYLE.WALL_PAD : STYLE.PAD;
    g.fillStyle(STYLE.OUTLINE, alpha);
    g.fillRect(x + pad - 1, y + pad - 1, w - 2 * pad + 2, h - 2 * pad + 2);
    g.fillStyle(colors.secondary, alpha);
    g.fillRect(x + pad, y + pad, w - 2 * pad, h - 2 * pad);
    if (e.type === 'wall') return;

    const cx = x + w / 2;
    const cy = y + h / 2;
    const inset = STYLE.ROOF_INSET;
    g.fillStyle(colors.primary, alpha);
    switch (e.type) {
      case 'hq': {
        // Shtab: katta tom va markazda yulduzsimon belgi (bayroq emas — oddiy shakl)
        g.fillRect(x + inset, y + inset, w - 2 * inset, h - 2 * inset);
        g.fillStyle(colors.secondary, alpha);
        g.fillCircle(cx, cy, Math.min(w, h) / 6);
        g.fillStyle(0xffffff, alpha);
        g.fillCircle(cx, cy, Math.min(w, h) / 12);
        break;
      }
      case 'barracks': {
        // Kazarma: uchburchak tom va eshik
        g.fillTriangle(x + inset / 2, cy, x + w - inset / 2, cy, cx, y + inset / 2);
        g.fillRect(x + inset, cy, w - 2 * inset, h / 2 - inset);
        g.fillStyle(STYLE.OUTLINE, alpha);
        g.fillRect(cx - w / 10, y + h - inset - h / 4, w / 5, h / 4);
        break;
      }
      case 'factory': {
        // Zavod: arra tishli tom va ikkita mo'ri
        const teeth = 3;
        const tw = (w - 2 * inset) / teeth;
        for (let i = 0; i < teeth; i++) {
          const tx = x + inset + i * tw;
          g.fillTriangle(tx, cy, tx + tw, cy, tx + tw, y + inset);
        }
        g.fillRect(x + inset, cy, w - 2 * inset, h / 2 - inset);
        g.fillStyle(STYLE.OUTLINE, alpha);
        g.fillRect(x + w - inset - 6, y + inset / 2, 5, h / 3);
        g.fillRect(x + w - inset - 14, y + inset / 2, 5, h / 3);
        break;
      }
      case 'tower': {
        // Minora: dumaloq minora va nishon tomon stvol
        const r = Math.min(w, h) / 2 - inset / 2;
        g.fillCircle(cx, cy, r);
        const target = e.targetId ? this.ctx.world.entities.get(e.targetId) : null;
        const ang = target ? Math.atan2(target.y - cy, target.x - cx) : -Math.PI / 4;
        const len = Math.max(w, h) * STYLE.TOWER_BARREL;
        g.lineStyle(STYLE.TOWER_BARREL_W, STYLE.OUTLINE, alpha);
        g.lineBetween(cx, cy, cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
        break;
      }
      case 'powerPlant': {
        // Energiya stansiyasi: ikki sovutish minorasi va chaqmoq
        const r = Math.min(w, h) / 5;
        g.fillCircle(cx, y + h / 4 + 2, r);
        g.fillCircle(cx, y + (3 * h) / 4 - 2, r);
        g.fillStyle(STYLE.BOLT, alpha);
        g.fillTriangle(cx - 3, cy - 6, cx + 4, cy - 1, cx - 1, cy);
        g.fillTriangle(cx + 3, cy + 6, cx - 4, cy + 1, cx + 1, cy);
        break;
      }
      case 'supplyCenter': {
        // Ta'minot markazi: ombor tomi va qutilar tushiriladigan maydoncha
        g.fillRect(x + inset, y + inset, w - 2 * inset, h / 2 - inset);
        g.fillStyle(STYLE.CRATE, alpha);
        g.fillRect(x + inset, cy + 2, STYLE.CRATE_PX, STYLE.CRATE_PX);
        g.fillRect(x + inset + STYLE.CRATE_PX + 2, cy + 2, STYLE.CRATE_PX, STYLE.CRATE_PX);
        break;
      }
      default:
        g.fillRect(x + inset, y + inset, w - 2 * inset, h - 2 * inset);
    }
  }

  /** Qurilayotgan bino: iskala chiziqlari va ko'k jarayon chizig'i. */
  drawProgress(g, e, x, y, w, h) {
    g.lineStyle(1, STYLE.SCAFFOLD, 0.9);
    for (let d = 0; d < w + h; d += TILE_SIZE / 2) {
      const x1 = x + Math.min(d, w);
      const y1 = y + Math.max(0, d - w);
      const x2 = x + Math.max(0, d - h);
      const y2 = y + Math.min(d, h);
      g.lineBetween(x1, y1, x2, y2);
    }
    this.bar(g, x, y - STYLE.HP_BAR_GAP, w, e.buildProgress, STYLE.PROGRESS);
  }

  /** Jon chizig'i (faqat zarar olgan bo'lsa). */
  drawHp(g, e, x, y, w) {
    const r = e.hp / e.maxHp;
    const color = r > HEALTH_STATES.damaged ? STYLE.HP_GOOD : r >= HEALTH_STATES.reallyDamaged ? STYLE.HP_MID : STYLE.HP_LOW;
    this.bar(g, x, y - STYLE.HP_BAR_GAP, w, r, color);
  }

  bar(g, x, y, w, ratio, color) {
    drawStatusBar(g, x + w / 2, y + STYLE.HP_BAR_H, w, STYLE.HP_BAR_H, ratio, color, STYLE.HP_BACK);
  }

  destroy() {
    for (const pool of [this.sprites, this.ghostSprites, this.supplySprites]) this.sweep(pool, new Set());
    this.g.destroy();
  }
}
