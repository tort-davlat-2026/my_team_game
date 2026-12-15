// RelyefRenderer.js — tepalik qoyasi va egasiz xaroba binolarni chizadi (egasi: o'qituvchi, xarita qismi).
// Relyef o'zgarmaydi: bir marta chiziladi. Xarita (MapRenderer) ustida, binolar va birliklar ostida.
// Qoya: yuqori-chap cheti yorug', past-o'ng cheti soyali (tepalik ko'tarilib turgandek).
// Xaroba: beton devor, ichi vayron, atrofida g'isht bo'laklari.
import { MAP_TILES, TILE_SIZE, TERRAIN, RELYEF } from '../sim/core/constants.js';

const T = TILE_SIZE;
const DOTS = [[0.25, 0.3], [0.65, 0.55], [0.4, 0.8]]; // qoya dog'lari (plitka ichida, nisbiy)

export class RelyefRenderer {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.g = scene.add.graphics();
    ctx.worldLayer.add(this.g);
    this.draw();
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

  update() {}

  destroy() {
    this.g.destroy();
  }
}
