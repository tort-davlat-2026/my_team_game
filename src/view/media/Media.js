import { facade } from '../architecture.js';
// Media.js — dizayn kutubxonasini Phaser'ga ulash (egasi: o'qituvchi, yadro ko'rinishi).
// 1) preloadMedia(scene): atlaslar, effekt lentalari va ovozlarni yuklaydi (GameScene.preload).
// 2) Media: davlat terisi, texnika/bino ko'rinishi va TAYYOR rasmlar (bo'yoq, davlat belgisi, soya — bir marta
//    chiziladi, keyin faqat ishlatiladi). Qoidalar: .claude/skills/oyin-dizayni, ma'lumot: library.js.
import { COUNTRIES, colorToNumber } from '../../countries/index.js';
import { ATLASES, FRAMES, SHEETS, SOUND_FILES } from './catalog.js';
import {
  DESIGN, FX, MEDIA_PATH, BUILDING_LOOKS, resolveSkin, resolveUnitLook,
} from './library.js';

/** Phaser kalitlari. */
export const fxKey = (sheet) => `fx-${sheet}`;
export const soundKey = (name) => `snd-${name}`;

/** Kutubxonani yuklash (GameScene.preload). Oldin yuklangani qayta yuklanmaydi. */
export function preloadMedia(scene) {
  const load = scene.load;
  for (const key of ATLASES) {
    if (!scene.textures.exists(key)) load.atlas(key, `${MEDIA_PATH.atlas}${key}.png`, `${MEDIA_PATH.atlas}${key}.json`);
  }
  for (const [name, [frameWidth, frameHeight]] of Object.entries(SHEETS)) {
    if (!scene.textures.exists(fxKey(name))) load.spritesheet(fxKey(name), `${MEDIA_PATH.fx}${name}.png`, { frameWidth, frameHeight });
  }
  if (!scene.sound.noAudio) {
    for (const name of SOUND_FILES) {
      if (!scene.cache.audio.exists(soundKey(name))) {
        load.audio(soundKey(name), [`${MEDIA_PATH.sound}${name}.ogg`, `${MEDIA_PATH.sound}${name}.mp3`]);
      }
    }
  }
}

/** '#rrggbb' yoki son → [r, g, b]. */
function rgbOf(color) {
  const n = typeof color === 'number' ? color : colorToNumber(color);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const css = (n, a = 1) => {
  const [r, g, b] = rgbOf(n);
  return `rgba(${r},${g},${b},${a})`;
};

export class Media {
  /** @param {Phaser.Scene} scene  @param {object} world — sim.world (faqat o'qish) */
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    /** Shu sahnada yaratilgan tayyor rasmlar (destroy'da o'chiriladi). */
    this.made = new Set();
    this.skins = new Map();
    this.ready = ATLASES.every((k) => scene.textures.exists(k));
    this.createAnims();
  }

  /** Effekt animatsiyalari (bir marta, o'yin bo'yi saqlanadi). */
  createAnims() {
    const anims = this.scene.anims;
    for (const [name, fx] of Object.entries(FX)) {
      const key = `fx-anim-${name}`;
      if (anims.exists(key) || !this.scene.textures.exists(fxKey(fx.sheet))) continue;
      const total = SHEETS[fx.sheet][2];
      const [start, end] = fx.frames ?? [0, total - 1];
      anims.create({ key, frames: anims.generateFrameNumbers(fxKey(fx.sheet), { start, end }), frameRate: fx.fps, repeat: 0 });
    }
  }

  /** Atlasdagi rasm: { key, frame } yoki null. */
  frame(id) {
    const f = FRAMES[id];
    return f && this.ready ? { key: f[0], frame: id } : null;
  }

  /** Davlat terisi (standart + zona.skin). */
  skinOf(owner) {
    let s = this.skins.get(owner);
    if (!s) {
      s = resolveSkin(owner, COUNTRIES[owner]?.zona?.skin ?? null);
      this.skins.set(owner, s);
    }
    return s;
  }

  /** Davlat asosiy rangi (son). */
  teamColor(owner) {
    const cfg = this.world.countries[owner]?.config ?? COUNTRIES[owner]?.config;
    return cfg ? colorToNumber(cfg.colors.primary) : 0x9ca3af;
  }

  /** Birlikning kutubxona ko'rinishi yoki null (piyoda — kodda chiziladi). */
  unitLook(e) {
    if (!this.ready) return null;
    const skin = this.skinOf(e.owner);
    const name = skin.units[e.type];
    if (!name) return null;
    return resolveUnitLook(e.type, name, skin.camo, e.type === 'collector' && (e.carry ?? 0) > 0);
  }

  /** Bino ko'rinishi ta'rifi (BUILDING_LOOKS) yoki null. */
  buildingLook(owner, type) {
    if (!this.ready) return null;
    const name = this.skinOf(owner).buildings[type];
    return BUILDING_LOOKS[type]?.[name] ?? null;
  }

  // ---------- Tayyor rasmlar (canvas) ----------

  /** Atlas rasmini canvas'ga chizish. */
  drawFrame(c2d, id, dx, dy, dw, dh) {
    const f = FRAMES[id];
    const fr = this.scene.textures.getFrame(f[0], id);
    c2d.drawImage(fr.source.image, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, dx, dy, dw, dh);
  }

  /** Yangi canvas-teksturani yaratish va chizish. Kalit bor bo'lsa — o'sha. */
  bake(key, w, h, paint) {
    const tex = this.scene.textures;
    if (tex.exists(key)) return key;
    const ct = tex.createCanvas(key, Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
    const c2d = ct.getContext();
    c2d.imageSmoothingEnabled = true;
    paint(c2d, ct.width, ct.height);
    ct.refresh();
    this.made.add(key);
    return key;
  }

  /** Rasm rangini biroz siljitish (ko'paytirish). Keyin asl shaklni qaytarish kerak ('destination-in'). */
  static tint(c2d, w, h, tint) {
    if (tint === 0xffffff) return;
    c2d.save();
    c2d.globalCompositeOperation = 'multiply';
    c2d.fillStyle = css(tint);
    c2d.fillRect(0, 0, w, h);
    c2d.restore();
  }

  /**
   * Soyali chizish: `paint` alohida qatlamga chiziladi, uning shaklidan qora soya (dx, dy) ga surib qo'yiladi,
   * keyin qatlamning o'zi. Yorug'lik hamma joyda chap-yuqoridan (skill: "Yorug'lik va soya").
   */
  static withShadow(c2d, dx, dy, paint) {
    const W = c2d.canvas.width;
    const H = c2d.canvas.height;
    const layer = document.createElement('canvas');
    layer.width = W;
    layer.height = H;
    paint(layer.getContext('2d'));
    const sh = document.createElement('canvas');
    sh.width = W;
    sh.height = H;
    const s2d = sh.getContext('2d');
    s2d.drawImage(layer, 0, 0);
    s2d.globalCompositeOperation = 'source-in';
    s2d.fillStyle = '#000';
    s2d.fillRect(0, 0, W, H);
    c2d.save();
    c2d.globalAlpha = DESIGN.SHADOW_ALPHA;
    c2d.drawImage(sh, dx, dy);
    c2d.restore();
    c2d.drawImage(layer, 0, 0);
  }

  /** Davlat belgisi chizig'i: [x0, y0, x1, y1] ulushlarda, faqat rasmning shaffof bo'lmagan joyiga. */
  static mark(c2d, w, h, rect, color) {
    if (!rect) return;
    c2d.save();
    c2d.globalCompositeOperation = 'source-atop';
    c2d.fillStyle = css(color, DESIGN.TEAM_MARK_ALPHA);
    c2d.fillRect(rect[0] * w, rect[1] * h, (rect[2] - rect[0]) * w, (rect[3] - rect[1]) * h);
    c2d.restore();
  }

  /**
   * Texnika qismi uchun tayyor rasm: bo'yoq siljishi (tint), davlat belgisi (mark) — ixtiyoriy.
   * @returns {string|null} tekstura kaliti
   */
  partTexture(id, owner, { tint = true, mark = null, dark = false } = {}) {
    const f = FRAMES[id];
    if (!f || !this.ready) return null;
    const skin = this.skinOf(owner);
    // dark — kuygan qoldiq uchun (asl "destroyed" rasmi bo'lmasa): rang qattiq qoraytiriladi
    const t = dark ? 0x4a4640 : tint ? skin.tint : 0xffffff;
    const key = `m-${id}-${owner}-${t.toString(16)}-${mark ? mark.join('_') : 'x'}`;
    return this.bake(key, f[1], f[2], (c2d, w, h) => {
      this.drawFrame(c2d, id, 0, 0, w, h);
      Media.tint(c2d, w, h, t);
      // tint 'multiply' shaffof joyni ham bo'yaydi — asl shaklni qaytaramiz
      c2d.save();
      c2d.globalCompositeOperation = 'destination-in';
      this.drawFrame(c2d, id, 0, 0, w, h);
      c2d.restore();
      Media.mark(c2d, w, h, mark, this.teamColor(owner));
    });
  }

  /** Soya: rasm shakli, qora (shaffofligini sprite beradi). */
  shadowTexture(id) {
    const f = FRAMES[id];
    if (!f || !this.ready) return null;
    return this.bake(`m-soya-${id}`, f[1], f[2], (c2d, w, h) => {
      this.drawFrame(c2d, id, 0, 0, w, h);
      c2d.globalCompositeOperation = 'source-in';
      c2d.fillStyle = '#000';
      c2d.fillRect(0, 0, w, h);
    });
  }

  /**
   * Bino: qatlamlar bitta rasmga yig'iladi (soya + qatlamlar + davlat belgisi). Rasm maydondan soya uzunligiga kattaroq.
   * @returns {{key:string, pad:number}|null} pad — rasm chap-yuqori chetidan bino burchagigacha (px)
   */
  buildingTexture(type, owner, wPx, hPx, { ghost = false } = {}) {
    const look = this.buildingLook(owner, type);
    if (!look) return null;
    const skin = this.skinOf(owner);
    const name = skin.buildings[type];
    const pad = Math.max(DESIGN.BUILDING_SHADOW_DX, DESIGN.BUILDING_SHADOW_DY) + 2;
    const key = `mb-${type}-${name}-${wPx}x${hPx}-${owner}${ghost ? '-g' : ''}`;
    this.bake(key, wPx + 2 * pad, hPx + 2 * pad, (c2d) => {
      const rects = look.layers.map((L) => {
        const f = FRAMES[L.img];
        const w = L.w * wPx;
        const h = L.h !== undefined ? L.h * hPx : (w * f[2]) / f[1];
        return { L, x: pad + L.at[0] * wPx - w / 2, y: pad + L.at[1] * hPx - h / 2, w, h };
      });
      Media.withShadow(c2d, DESIGN.BUILDING_SHADOW_DX, DESIGN.BUILDING_SHADOW_DY, (b2d) => {
        for (const r of rects) {
          // Har qatlam alohida: kulranglash va davlat belgisi faqat o'ziga
          const lc = document.createElement('canvas');
          lc.width = Math.max(1, Math.ceil(r.w));
          lc.height = Math.max(1, Math.ceil(r.h));
          const l2d = lc.getContext('2d');
          this.drawFrame(l2d, r.L.img, 0, 0, lc.width, lc.height);
          if (ghost) {
            l2d.globalCompositeOperation = 'source-atop';
            l2d.fillStyle = 'rgba(70,78,92,0.55)';
            l2d.fillRect(0, 0, lc.width, lc.height);
          } else if (r.L.base) {
            // Davlat belgisi: asosiy qatlamning pastki chetida ingichka chiziq (rang — faqat belgi)
            Media.mark(l2d, lc.width, lc.height, [0.08, 0.9, 0.92, 0.955], this.teamColor(owner));
          }
          if (r.L.rot) {
            b2d.save();
            b2d.translate(r.x + r.w / 2, r.y + r.h / 2);
            b2d.rotate((r.L.rot * Math.PI) / 180);
            b2d.drawImage(lc, -r.w / 2, -r.h / 2, r.w, r.h);
            b2d.restore();
          } else b2d.drawImage(lc, r.x, r.y, r.w, r.h);
        }
        for (const [x, z, width, depth] of facade(owner, COUNTRIES[owner]?.zona, type)) {
          const left = pad + (0.5 + x - width / 2) * wPx;
          const top = pad + (0.5 + z - depth / 2) * hPx;
          const w = width * wPx;
          const h = depth * hPx;
          b2d.fillStyle = '#354151';
          b2d.fillRect(left, top, w, h);
          b2d.fillStyle = '#8999a5';
          b2d.fillRect(left + 1, top + 1, w - 2, h * 0.55);
          b2d.fillStyle = ghost ? '#606977' : '#' + this.teamColor(owner).toString(16).padStart(6, '0');
          b2d.fillRect(left, top + h * 0.7, w, Math.max(1, h * 0.18));
        }
      });
    });
    return { key, pad };
  }

  /**
   * Ta'minot ombori: qutilar va bochkalar uyumi, `fill` (0..1) ulushida — kamaygan sari kichrayadi.
   * Joylash tartibi plitka o'lchamidan (har doim bir xil), bo'sh omborda faqat taglik dog'i qoladi.
   */
  supplyTexture(wPx, hPx, fill) {
    if (!this.ready) return null;
    const pad = Math.max(DESIGN.SHADOW_DX, DESIGN.SHADOW_DY) + 2;
    const level = Math.round(fill * 8);
    const key = `ms-${wPx}x${hPx}-${level}`;
    this.bake(key, wPx + 2 * pad, hPx + 2 * pad, (c2d) => {
      // Taglik: bosilgan tuproq
      c2d.fillStyle = 'rgba(70,55,35,0.35)';
      c2d.beginPath();
      c2d.ellipse(pad + wPx / 2, pad + hPx / 2, wPx * 0.46, hPx * 0.42, 0, 0, Math.PI * 2);
      c2d.fill();
      const cell = 15;
      const cols = Math.max(1, Math.floor(wPx / cell));
      const rows = Math.max(1, Math.floor(hPx / cell));
      const ox = pad + (wPx - cols * cell) / 2;
      const oy = pad + (hPx - rows * cell) / 2;
      const total = cols * rows;
      const shown = Math.round((total * level) / 8);
      const kinds = ['quti/box', 'quti/box_small', 'quti/barrel_top', 'quti/box'];
      // Markazdan chetga: avval markazdagi kataklar to'ladi
      const order = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) order.push([c, r, Math.hypot(c - (cols - 1) / 2, r - (rows - 1) / 2)]);
      order.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
      const items = order.slice(0, shown).map(([c, r]) => ({ id: kinds[(c * 7 + r * 3) % kinds.length], x: ox + c * cell + 1, y: oy + r * cell + 1, s: cell - 2 }));
      Media.withShadow(c2d, DESIGN.SHADOW_DX, DESIGN.SHADOW_DY, (l2d) => {
        for (const it of items) this.drawFrame(l2d, it.id, it.x, it.y, it.s, it.s);
      });
    });
    return { key, pad };
  }

  destroy() {
    for (const key of this.made) if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    this.made.clear();
  }
}
