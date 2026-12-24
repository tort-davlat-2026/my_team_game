// Minimap.js — o'ng-past "taktik xarita": relyef (harbiy xarita ranglarida), sektor to'ri, quduqlar, binolar,
// birliklar, kamera ramkasi, radar supurgichi; bosilsa kamera sakraydi (yadro ko'rinishi; qonun 04-interfeys;
// uslub — ui/military.js). Tuman: o'yinchi dushmanni faqat ko'rib turgan bo'lsa ko'radi.
import { TICKS_PER_SECOND, TILE_SIZE, MAP_TILES, MAP_PX, TERRAIN, COLORS } from '../sim/core/constants.js';
import { ghostsOf } from '../sim/core/Vision.js';
import { visibleOnMap } from './visibility.js';
import { hasRadar } from '../sim/economy/Building.js';
import { drawRoadLines } from './roads.js';
import { COUNTRIES, colorToNumber } from '../countries/index.js';
import { commandLayout, steelFrame } from './ui/germanCommand.js';
import { MIL, MIL_TEXT, plate, headerStrip, stencil } from './ui/military.js';

const STYLE = Object.freeze({
  SIZE: 192, // minikarta tomoni, ekran pikseli
  MARGIN: 10,
  FRAME: 8, // xarita atrofidagi metall ramka
  HEAD_H: 20,
  LABEL_PAD: 6, // chapda sektor raqamlari uchun joy
  PANEL_GAP: 6, // qurilish paneli bilan orasi
  SECTORS: 8, // sektor to'ri: A..H × 1..8
  BORDER: MIL.EDGE_DARK,
  BG: 0x000000,
  // Harbiy (topografik) xarita ranglari: xira zaytun yer, ko'kish-kulrang suv
  TERRAIN: Object.freeze({
    [TERRAIN.GRASS]: 0x98764a,
    [TERRAIN.WATER]: 0x2d4f5c,
    [TERRAIN.FOREST]: 0x34421f,
    [TERRAIN.CLIFF]: 0x6d6a58,
    [TERRAIN.RUIN]: 0x7a6f56,
    [TERRAIN.BRIDGE]: 0xb5a77a,
  }),
  GRID: MIL.GRID,
  GRID_ALPHA: 0.22,
  SWEEP_MS: 4000, // radar supurgichi bir aylanishi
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

/**
 * Xarita joyi (o'ng-past burchak). Qurilish paneli bilan ustma-ust tushsa — panel ustiga ko'tariladi,
 * aks holda o'ng chetdagi bino tugmalari xarita ostida qolib ketadi.
 * @param {number} width @param {number} height — ekran @param {number} size — xarita tomoni
 * @param {{x:number,y:number,w:number,h:number}|null} panel — qurilish paneli (BuildMenu.rect)
 * @returns {{x:number,y:number}} xaritaning chap-yuqori nuqtasi (ramkasiz)
 */
export function minimapOrigin(width, height, size, panel = null) {
  const x = width - size - STYLE.MARGIN - STYLE.FRAME;
  const y = height - size - STYLE.MARGIN - STYLE.FRAME;
  const left = x - STYLE.FRAME - STYLE.LABEL_PAD;
  if (!panel || panel.x + panel.w <= left || panel.y >= y + size + STYLE.FRAME) return { x, y };
  return { x, y: Math.max(STYLE.FRAME + STYLE.HEAD_H, panel.y - STYLE.PANEL_GAP - STYLE.FRAME - size) };
}

export class Minimap {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.german = ctx.countryId === 'germany';
    this.docked = Boolean(ctx.countryId); // buyruq paneli chap chetida (#74) — hamma davlatda
    this.size = this.docked ? commandLayout(scene.scale.width, scene.scale.height).radar : STYLE.SIZE;
    this.scale = this.size / MAP_PX; // dunyo px → minikarta px
    this.frame = scene.add.graphics();
    this.terrain = scene.add.graphics();
    this.dynamic = scene.add.graphics();
    this.sweep = scene.add.graphics();
    ctx.uiLayer.add(this.frame);
    ctx.uiLayer.add(this.terrain);
    ctx.uiLayer.add(this.dynamic);
    ctx.uiLayer.add(this.sweep);
    this.title = scene.add.text(0, 0, stencil('Taktik xarita'), { ...MIL_TEXT.HEAD, fontSize: '13px' }).setOrigin(0, 0.5);
    ctx.uiLayer.add(this.title);
    this.radarLabel = scene.add.text(0, 0, '', { fontFamily: MIL.FONT_MONO, fontSize: '10px', color: MIL.TEXT_GREEN }).setOrigin(1, 0.5);
    ctx.uiLayer.add(this.radarLabel);
    // Sektor belgilari (A..H tepada, 1..8 chapda)
    this.sectorLabels = [];
    for (let i = 0; i < STYLE.SECTORS; i++) {
      for (const axis of ['x', 'y']) {
        const t = scene.add.text(0, 0, axis === 'x' ? String.fromCharCode(65 + i) : String(i + 1), {
          fontFamily: MIL.FONT_MONO, fontSize: '8px', color: MIL.TEXT_DIM,
        }).setOrigin(0.5);
        t.axis = axis;
        t.index = i;
        ctx.uiLayer.add(t);
        this.sectorLabels.push(t);
      }
    }
    this.drawTerrain();
    this.noRadar = scene.add.text(0, 0, "RADAR O'CHIQ\nshtab va energiya kerak", STYLE.NO_RADAR_TEXT).setOrigin(0.5);
    if (this.docked) this.noRadar.setScale(0.78);
    ctx.uiLayer.add(this.noRadar);
    this.sinceRedraw = Infinity;
    this.onDown = (p) => this.pointerDown(p);
    scene.input.on('pointerdown', this.onDown);
  }

  /** Relyef bir marta chiziladi (bir xil plitkalar qatori bitta to'rtburchak bo'lib). */
  drawTerrain() {
    const g = this.terrain;
    const grid = this.ctx.world.grid;
    const t = this.size / MAP_TILES;
    g.fillStyle(STYLE.BG, 1);
    g.fillRect(-1, -1, this.size + 2, this.size + 2);
    for (let ty = 0; ty < MAP_TILES; ty++) {
      let start = 0;
      for (let tx = 1; tx <= MAP_TILES; tx++) {
        const cur = grid.terrainAt(start, ty);
        if (tx < MAP_TILES && grid.terrainAt(tx, ty) === cur) continue;
        g.fillStyle(this.german && cur === TERRAIN.GRASS ? 0x535b3f : STYLE.TERRAIN[cur] ?? COLORS.GRASS, 1);
        g.fillRect(start * t, ty * t, (tx - start) * t + 0.5, t + 0.5);
        start = tx;
      }
    }
    drawRoadLines(g, this.ctx.world.roads, t, true);
    // Sektor to'ri
    g.lineStyle(1, STYLE.GRID, STYLE.GRID_ALPHA);
    for (let i = 1; i < STYLE.SECTORS; i++) {
      const p = (i * this.size) / STYLE.SECTORS;
      g.lineBetween(p, 0, p, this.size);
      g.lineBetween(0, p, this.size, p);
    }
    g.lineStyle(1, STYLE.BORDER, 1);
    g.strokeRect(-1, -1, this.size + 2, this.size + 2);
  }

  /** Metall ramka, sarlavha va sektor belgilari (har kadr joyi). */
  drawFrame(o, radar) {
    const g = this.frame;
    const F = STYLE.FRAME;
    g.clear();
    const x = o.x - F - 6;
    const y = o.y - F - STYLE.HEAD_H;
    const w = this.size + 2 * F + 6;
    const h = this.size + 2 * F + STYLE.HEAD_H;
    if (this.docked) {
      steelFrame(g, x, y, w, h, STYLE.HEAD_H);
      this.title.setText('XARITA').setColor('#e5e7e2');
    } else {
      plate(g, x, y, w, h, { texture: true });
      headerStrip(g, x + 1, y + 1, w - 2, STYLE.HEAD_H - 2);
    }
    this.title.setPosition(x + 15, y + STYLE.HEAD_H / 2);
    this.radarLabel.setPosition(x + w - 10, y + STYLE.HEAD_H / 2).setText(radar ? '● RADAR' : '○ RADAR').setColor(radar ? MIL.TEXT_GREEN : MIL.TEXT_RED);
    for (const t of this.sectorLabels) {
      const p = ((t.index + 0.5) * this.size) / STYLE.SECTORS;
      if (t.axis === 'x') t.setPosition(o.x + p, o.y - 4);
      else t.setPosition(o.x - F + 1, o.y + p);
      t.setVisible(radar);
    }
  }

  /** Radar supurgichi: markazdan aylanadigan xira nur (faqat radar ishlaganda). */
  drawSweep(o, radar) {
    const g = this.sweep;
    g.clear();
    if (!radar) return;
    const r = this.size / 2;
    const cx = o.x + r;
    const cy = o.y + r;
    const a = ((this.scene.time.now % STYLE.SWEEP_MS) / STYLE.SWEEP_MS) * Math.PI * 2;
    for (let i = 0; i < 10; i++) {
      g.fillStyle(MIL.GRID, 0.07 * (1 - i / 10));
      g.slice(cx, cy, r - 1, a - (i + 1) * 0.06, a - i * 0.06, false);
      g.fillPath();
    }
    g.lineStyle(1, MIL.GRID, 0.35);
    g.lineBetween(cx, cy, cx + Math.cos(a) * r - 1, cy + Math.sin(a) * r - 1);
  }

  /** Ekran o'ng-past burchagidagi joy. */
  origin() {
    if (this.docked) return { x: STYLE.FRAME + 6, y: this.scene.scale.height - this.size - STYLE.FRAME };
    return minimapOrigin(this.scene.scale.width, this.scene.scale.height, this.size, this.scene.buildMenu?.rect);
  }

  update(_alpha, delta) {
    if (this.docked) {
      const size = commandLayout(this.scene.scale.width, this.scene.scale.height).radar;
      if (this.size !== size) {
        this.size = size;
        this.scale = size / MAP_PX;
        this.terrain.clear();
        this.drawTerrain();
        this.sinceRedraw = Infinity;
      }
    }
    const o = this.origin();
    this.terrain.setPosition(o.x, o.y);
    this.dynamic.setPosition(o.x, o.y);
    this.noRadar.setPosition(o.x + this.size / 2, o.y + this.size / 2);
    // Radar faqat qurilgan shtab va yetarli energiya bilan ishlaydi; kuzatuvchida doim bor (qonun 02, 13-band)
    const radar = this.radarOn();
    this.drawFrame(o, radar);
    this.sweep.setPosition(0, 0);
    this.drawSweep(o, radar);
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
      g.fillRect(-1, -1, this.size + 2, this.size + 2);
      g.lineStyle(1, STYLE.BORDER, 1);
      g.strokeRect(-1, -1, this.size + 2, this.size + 2);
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
      if (!visibleOnMap(world, countryId, e)) continue;
      g.fillStyle(this.german ? (e.owner === 'germany' ? 0xe4cb82 : 0xef534a) : color(e.owner), 1);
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
    const hit = this.scene.hud?.lastHit;
    if (hit && world.tick - hit.tick < TICKS_PER_SECOND * 5) {
      g.lineStyle(2, MIL.RED, 1);
      g.strokeCircle(hit.x * k, hit.y * k, 4 + 5 * ((world.tick - hit.tick) % TICKS_PER_SECOND) / TICKS_PER_SECOND);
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
    if (!this.inMap(p.x, p.y) || !this.radarOn()) return;
    const o = this.origin();
    this.ctx.camera?.jumpTo((p.x - o.x) / this.scale, (p.y - o.y) / this.scale);
  }

  /** Ekran nuqtasi xarita maydonidami (bosish — kamera sakraydi). */
  inMap(x, y) {
    const o = this.origin();
    return x >= o.x && x < o.x + this.size && y >= o.y && y < o.y + this.size;
  }

  /** Ramka bilan birga (sichqoncha interfeys ustidami). */
  containsPoint(x, y) {
    const o = this.origin();
    const F = STYLE.FRAME;
    return x >= o.x - F - 6 && x < o.x + this.size + F && y >= o.y - F - STYLE.HEAD_H && y < o.y + this.size + F;
  }

  destroy() {
    this.scene.input.off('pointerdown', this.onDown);
    this.terrain.destroy();
    this.dynamic.destroy();
    this.frame.destroy();
    this.sweep.destroy();
    this.title.destroy();
    this.radarLabel.destroy();
    for (const t of this.sectorLabels) t.destroy();
    this.noRadar.destroy();
  }
}
