// RelyefRenderer.js — tepalik qoyasi va egasiz xaroba binolarni chizadi (egasi: o'qituvchi, xarita qismi).
// Relyef o'zgarmaydi: bir marta chiziladi. Xarita (MapRenderer) ustida, binolar va birliklar ostida.
// Qoya: yuqori-chap cheti yorug', past-o'ng cheti soyali (tepalik ko'tarilib turgandek).
// Xaroba: beton devor, ichi vayron, atrofida g'isht bo'laklari.
import { MAP_TILES, TILE_SIZE, TERRAIN, RELYEF, GARRISON } from '../sim/core/constants.js';
import { isVisibleTo } from '../sim/core/Vision.js';
import { FRAMES } from './media/catalog.js';
import { DESIGN } from './media/library.js';

/**
 * Kutubxona relyefi (dizayn skill: "Yer va o'rmon"): qoya — tosh rasmlari zich uyumi (o'tib bo'lmasligi aniq
 * ko'rinsin), xaroba — butun maydonga bitta vayrona bino rasmi. Joyi va turi plitka xeshidan (har doim bir xil).
 */
const ROCKS = Object.freeze(['yer/rock_1', 'yer/rock_2', 'yer/rock_3', 'yer/rock_4', 'yer/rock_5', 'yer/rock_6', 'yer/rock_7', 'yer/rock_8', 'yer/rock_9']);
const RUINS = Object.freeze(['bino/ruin_1', 'bino/ruin_2', 'bino/ruin_3', 'bino/ruin_4', 'bino/ruin_5', 'bino/ruin_6']);
const POSTS = { relay: 'bino/bunkers_1x2', garage: 'bino/bunkers_2x1' };
const ROCK_TILE_SCALE = 1.35; // tosh plitkadan kattaroq — qoya yaxlit ko'rinsin

function hash(tx, ty) {
  let h = (tx * 374761393) ^ (ty * 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

const T = TILE_SIZE;
const DOTS = [[0.25, 0.3], [0.65, 0.55], [0.4, 0.8]]; // qoya dog'lari (plitka ichida, nisbiy)

export class RelyefRenderer {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.g = scene.add.graphics();
    ctx.worldLayer.add(this.g);
    this.objects = null;
    this.outposts = [];
    if (ctx.media?.ready) this.drawLibrary();
    else this.draw();
  }

  /** Kutubxona rasmlari bilan: soyalar, keyin toshlar va xarobalar (bitta konteynerda). */
  drawLibrary() {
    const grid = this.ctx.world.grid;
    const media = this.ctx.media;
    const at = (x, y) => grid.terrainAt(x, y);
    const shadows = this.scene.add.container(0, 0);
    const items = this.scene.add.container(0, 0);
    const put = (id, x, y, w, h, rot) => {
      const f = FRAMES[id];
      const shadow = this.scene.add.image(x + DESIGN.SHADOW_DX + 2, y + DESIGN.SHADOW_DY + 2, media.shadowTexture(id))
        .setDisplaySize(w, h).setRotation(rot).setAlpha(DESIGN.SHADOW_ALPHA);
      const image = this.scene.add.image(x, y, f[0], id).setDisplaySize(w, h).setRotation(rot);
      shadows.add(shadow);
      items.add(image);
      return { image, shadow };
    };
    // Qoya ostiga to'q tuproq (toshlar orasidan o't ko'rinmasin)
    const g = this.g;
    g.fillStyle(RELYEF.CLIFF_DARK, 0.85);
    for (let ty = 0; ty < MAP_TILES; ty++) {
      for (let tx = 0; tx < MAP_TILES; tx++) {
        const t = at(tx, ty);
        if (t === TERRAIN.CLIFF) {
          g.fillCircle((tx + 0.5) * T, (ty + 0.5) * T, T * 0.62);
          const h = hash(tx, ty);
          const size = T * ROCK_TILE_SCALE * (0.85 + (h % 25) / 100);
          put(ROCKS[h % ROCKS.length], (tx + 0.5) * T + ((h >>> 8) % 7) - 3, (ty + 0.5) * T + ((h >>> 12) % 7) - 3, size, size, ((h >>> 16) % 360) * (Math.PI / 180));
        }
      }
    }
    for (const ruin of this.ctx.world.ruins) {
      const { tx, ty, x, y, w, h, style } = ruin;
      const rubble = RUINS[hash(tx, ty) % RUINS.length];
      const sprites = put(POSTS[style] ?? rubble, x, y, w * T, h * T, 0);
      if (POSTS[style]) this.outposts.push({ ruin, rubble, ...sprites });
    }
    this.ctx.worldLayer.add([shadows, items]);
    this.objects = [shadows, items];
  }

  draw() {
    const grid = this.ctx.world.grid;
    const g = this.g;
    const at = (x, y) => grid.terrainAt(x, y);
    for (let ty = 0; ty < MAP_TILES; ty++) {
      for (let tx = 0; tx < MAP_TILES; tx++) {
        const t = at(tx, ty);
        const x = tx * T;
        const y = ty * T;
        if (t === TERRAIN.CLIFF) {
          g.fillStyle(RELYEF.CLIFF, 1);
          g.fillRect(x, y, T, T);
          g.fillStyle(RELYEF.CLIFF_DARK, 0.6);
          const k = (tx * 7 + ty * 13) % DOTS.length; // naqsh plitkadan plitkaga o'zgaradi
          const [dx, dy] = DOTS[k];
          g.fillCircle(x + dx * T, y + dy * T, T * 0.14);
          // Cheti: qoya tashqarisi bilan chegara
          const E = RELYEF.CLIFF_EDGE;
          if (at(tx, ty - 1) !== TERRAIN.CLIFF) { g.fillStyle(RELYEF.CLIFF_LIGHT, 1); g.fillRect(x, y, T, E); }
          if (at(tx - 1, ty) !== TERRAIN.CLIFF) { g.fillStyle(RELYEF.CLIFF_LIGHT, 1); g.fillRect(x, y, E, T); }
          if (at(tx, ty + 1) !== TERRAIN.CLIFF) { g.fillStyle(RELYEF.CLIFF_DARK, 1); g.fillRect(x, y + T - E, T, E); }
          if (at(tx + 1, ty) !== TERRAIN.CLIFF) { g.fillStyle(RELYEF.CLIFF_DARK, 1); g.fillRect(x + T - E, y, E, T); }
        } else if (t === TERRAIN.RUIN) {
          g.fillStyle(RELYEF.RUIN, 1);
          g.fillRect(x, y, T, T);
          const I = RELYEF.RUIN_INSET;
          g.fillStyle(RELYEF.RUIN_DARK, 1);
          g.fillRect(x + I, y + I, T - I * 2, T - I * 2);
          g.fillStyle(RELYEF.RUIN_RUBBLE, 1);
          const k = (tx * 5 + ty * 11) % DOTS.length;
          const [dx, dy] = DOTS[k];
          g.fillRect(x + dx * T, y + dy * T, T * 0.18, T * 0.12);
        }
      }
    }
  }

  update() {
    for (const post of this.outposts) {
      const { ruin, rubble, image, shadow } = post;
      if (post.collapsed || ruin.hp > ruin.maxHp * GARRISON.EVICT_HP_RATIO ||
          !isVisibleTo(this.ctx.world, this.ctx.countryId, ruin)) continue;
      image.setTexture(FRAMES[rubble][0], rubble).setDisplaySize(ruin.w * T, ruin.h * T);
      shadow.setTexture(this.ctx.media.shadowTexture(rubble)).setDisplaySize(ruin.w * T, ruin.h * T);
      post.collapsed = true;
    }
  }

  destroy() {
    for (const o of this.objects ?? []) o.destroy(true);
    this.g.destroy();
  }
}
