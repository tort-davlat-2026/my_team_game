// Minimap.js — o'ng-past minikarta: relyef, quduqlar, binolar, birliklar, kamera ramkasi; bosilsa kamera sakraydi
// (yadro ko'rinishi; qonun 04-interfeys). Tuman: o'yinchi dushmanni faqat ko'rib turgan bo'lsa ko'radi.
import { TILE_SIZE, MAP_TILES, MAP_PX, TERRAIN, COLORS } from '../sim/core/constants.js';
import { isVisibleTo, ghostsOf } from '../sim/core/Vision.js';
import { hasRadar } from '../sim/economy/Building.js';
import { COUNTRIES, colorToNumber } from '../countries/index.js';

const STYLE = Object.freeze({
  SIZE: 192, // minikarta tomoni, ekran pikseli
  MARGIN: 10,
  BORDER: 0x9ca3af,
  BG: 0x000000,
  TERRAIN: Object.freeze({
    [TERRAIN.GRASS]: COLORS.GRASS,
    [TERRAIN.WATER]: COLORS.WATER,
    [TERRAIN.FOREST]: COLORS.FOREST,
    [TERRAIN.CLIFF]: 0x6b7280,
    [TERRAIN.RUIN]: 0x78716c,
    [TERRAIN.BRIDGE]: 0xa8a29e,
  }),
  UNIT_PX: 2,
  WELL_PX: 4,
  VIEW_RECT: 0xffffff,
  REDRAW_MS: 100, // dinamik qatlam shuncha ms da bir qayta chiziladi
  GHOST_ALPHA: 0.45, // tumandagi bino arvohi
  NO_RADAR_BG: 0x0b1220, // radar yo'q (qonun 02, 13-band)
  NO_RADAR_TEXT: { fontFamily: 'sans-serif', fontSize: '13px', color: '#94a3b8', align: 'center' },
  SUPPLY: 0xd97706, // qutisi bor ombor
  SUPPLY_EMPTY: 0x57534e,
});

export class Minimap {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.scale = STYLE.SIZE / MAP_PX; // dunyo px → minikarta px
    this.terrain = scene.add.graphics();
    this.dynamic = scene.add.graphics();
    ctx.uiLayer.add(this.terrain);
    ctx.uiLayer.add(this.dynamic);
    this.drawTerrain();
    this.noRadar = scene.add.text(0, 0, "Radar yo'q\nshtab va energiya kerak", STYLE.NO_RADAR_TEXT).setOrigin(0.5);
    ctx.uiLayer.add(this.noRadar);
    this.sinceRedraw = Infinity;
    this.onDown = (p) => this.pointerDown(p);
    scene.input.on('pointerdown', this.onDown);
  }

  /** Relyef bir marta chiziladi (bir xil plitkalar qatori bitta to'rtburchak bo'lib). */
  drawTerrain() {
    const g = this.terrain;
    const grid = this.ctx.world.grid;
    const t = STYLE.SIZE / MAP_TILES;
    g.fillStyle(STYLE.BG, 1);
    g.fillRect(-1, -1, STYLE.SIZE + 2, STYLE.SIZE + 2);
    for (let ty = 0; ty < MAP_TILES; ty++) {
      let start = 0;
      for (let tx = 1; tx <= MAP_TILES; tx++) {
        const cur = grid.terrainAt(start, ty);
        if (tx < MAP_TILES && grid.terrainAt(tx, ty) === cur) continue;
        g.fillStyle(STYLE.TERRAIN[cur] ?? COLORS.GRASS, 1);
        g.fillRect(start * t, ty * t, (tx - start) * t + 0.5, t + 0.5);
        start = tx;
      }
    }
    g.lineStyle(1, STYLE.BORDER, 1);
    g.strokeRect(-1, -1, STYLE.SIZE + 2, STYLE.SIZE + 2);
  }

  /** Ekran o'ng-past burchagidagi joy. */
  origin() {
    return { x: this.scene.scale.width - STYLE.SIZE - STYLE.MARGIN, y: this.scene.scale.height - STYLE.SIZE - STYLE.MARGIN };
  }

  update(_alpha, delta) {
    const o = this.origin();
    this.terrain.setPosition(o.x, o.y);
    this.dynamic.setPosition(o.x, o.y);
    this.noRadar.setPosition(o.x + STYLE.SIZE / 2, o.y + STYLE.SIZE / 2);
    // Radar faqat qurilgan shtab va yetarli energiya bilan ishlaydi; kuzatuvchida doim bor (qonun 02, 13-band)
    const radar = this.radarOn();
    this.terrain.setVisible(radar);
    this.noRadar.setVisible(!radar);
    this.sinceRedraw += delta ?? 0;
    if (this.sinceRedraw < STYLE.REDRAW_MS) return;
    this.sinceRedraw = 0;

    const { world, countryId } = this.ctx;
    const g = this.dynamic;
    const k = this.scale;
    g.clear();
    if (!radar) {
      g.fillStyle(STYLE.NO_RADAR_BG, 1);
      g.fillRect(-1, -1, STYLE.SIZE + 2, STYLE.SIZE + 2);
      g.lineStyle(1, STYLE.BORDER, 1);
      g.strokeRect(-1, -1, STYLE.SIZE + 2, STYLE.SIZE + 2);
      return;
    }
    const color = (id) => colorToNumber(COUNTRIES[id]?.config.colors.primary ?? '#ffffff');
    // Ta'minot omborlari (xarita obyekti — tumanda ham ko'rinadi)
    for (const s of world.supplies ?? []) {
      g.fillStyle(s.boxes > 0 ? STYLE.SUPPLY : STYLE.SUPPLY_EMPTY, 1);
      g.fillRect(s.tx * TILE_SIZE * k, s.ty * TILE_SIZE * k, Math.max(2, s.w * TILE_SIZE * k), Math.max(2, s.h * TILE_SIZE * k));
    }
    for (const w of world.wells) {
      g.fillStyle(w.owner ? color(w.owner) : COLORS.WELL_NEUTRAL, 1);
      const x = (w.tx + 0.5) * TILE_SIZE * k;
      const y = (w.ty + 0.5) * TILE_SIZE * k;
      g.fillRect(x - STYLE.WELL_PX / 2, y - STYLE.WELL_PX / 2, STYLE.WELL_PX, STYLE.WELL_PX);
    }
    for (const e of world.entities.values()) {
      if (e.hp <= 0) continue;
      if (countryId && e.owner !== countryId && !isVisibleTo(world, countryId, e)) continue;
      g.fillStyle(color(e.owner), 1);
      if (e.kind === 'building') {
        g.fillRect(e.tx * TILE_SIZE * k, e.ty * TILE_SIZE * k, Math.max(1, e.w * TILE_SIZE * k), Math.max(1, e.h * TILE_SIZE * k));
      } else {
        g.fillRect(e.x * k - 1, e.y * k - 1, STYLE.UNIT_PX, STYLE.UNIT_PX);
      }
    }
    // Tumandagi dushman binolari arvohi
    if (countryId) {
      for (const b of ghostsOf(world, countryId)) {
        g.fillStyle(color(b.owner), STYLE.GHOST_ALPHA);
        g.fillRect(b.tx * TILE_SIZE * k, b.ty * TILE_SIZE * k, Math.max(1, b.w * TILE_SIZE * k), Math.max(1, b.h * TILE_SIZE * k));
      }
    }
    const v = this.ctx.camera?.getViewRect?.();
    if (v) {
      g.lineStyle(1, STYLE.VIEW_RECT, 1);
      g.strokeRect(v.x * k, v.y * k, v.width * k, v.height * k);
    }
  }

  /** Radar bormi: kuzatuvchida doim; o'yinchida — shtab + energiya. Yengilgan o'yinchi kuzatuvchi bo'ladi. */
  radarOn() {
    const { world, countryId } = this.ctx;
    if (!countryId || !world.countries[countryId]?.alive) return true;
    return hasRadar(world, countryId);
  }

  pointerDown(p) {
    if (!this.containsPoint(p.x, p.y) || !this.radarOn()) return;
    const o = this.origin();
    this.ctx.camera?.jumpTo((p.x - o.x) / this.scale, (p.y - o.y) / this.scale);
  }

  containsPoint(x, y) {
    const o = this.origin();
    return x >= o.x && x < o.x + STYLE.SIZE && y >= o.y && y < o.y + STYLE.SIZE;
  }

  destroy() {
    this.scene.input.off('pointerdown', this.onDown);
    this.terrain.destroy();
    this.dynamic.destroy();
    this.noRadar.destroy();
  }
}
