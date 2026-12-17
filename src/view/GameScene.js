// GameScene.js — asosiy o'yin sahnasi (egasi: Savron).
// Simulyatsiyani accumulator bilan yurgizadi (x1/x2/x5/x10, pauza), ko'rinish modullarini yaratadi va yangilaydi.
import Phaser from 'phaser';
import { Simulation } from '../sim/core/Simulation.js';
import { EVENTS } from '../sim/core/Events.js';
import { spawnStressArmy } from '../sim/core/debug.js';
import { COUNTRY_IDS, TICK_MS, VIEW, MAP_PX, TILE_SIZE, COLORS, BASE_SIZE } from '../sim/core/constants.js';
import { createAI } from '../countries/createAI.js';
import { MapRenderer } from './MapRenderer.js';
import { CameraControl } from './CameraControl.js';
import { ArtCache } from './art/ArtCache.js';
import { BuildingRenderer } from './BuildingRenderer.js';
import { UnitRenderer } from './UnitRenderer.js';
import { CloudRenderer } from './CloudRenderer.js';
import { RelyefRenderer } from './RelyefRenderer.js';
import { FogRenderer } from './FogRenderer.js';
import { Selection } from './Selection.js';
import { BuildMenu } from './BuildMenu.js';
import { HUD } from './HUD.js';
import { Minimap } from './Minimap.js';
import { StatsPanel } from './StatsPanel.js';
import { Media, preloadMedia } from './media/Media.js';
import { Effects } from './media/Effects.js';
import { SoundDirector } from './media/Sound.js';

const SEED_MAX = 999999;

/** URL dagi ?test= qiymati (masalan 'stress') yoki null. */
export function resolveTestMode() {
  return new URLSearchParams(window.location.search).get('test');
}

/** Urug': sahna ma'lumoti → URL dagi ?seed= → tasodifiy (view'da Math.random ruxsat). */
export function resolveSeed(dataSeed) {
  if (Number.isInteger(dataSeed)) return dataSeed;
  const fromUrl = parseInt(new URLSearchParams(window.location.search).get('seed'), 10);
  if (Number.isInteger(fromUrl)) return fromUrl;
  return 1 + Math.floor(Math.random() * SEED_MAX);
}

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  /**
   * @param {{mode?:'observe'|'play', countryId?:string, difficulty?:'easy'|'normal'|'hard', seed?:number}} data
   */
  init(data = {}) {
    this.mode = data.mode === 'play' ? 'play' : 'observe';
    this.countryId = this.mode === 'play' ? (COUNTRY_IDS.includes(data.countryId) ? data.countryId : COUNTRY_IDS[0]) : null;
    this.difficulty = data.difficulty ?? 'normal';
    this.seed = resolveSeed(data.seed);
    this.accumulator = 0;
    this.paused = false;
    this.speed = VIEW.SPEED_OPTIONS[0];
    this.resultTimer = null;
  }

  /** Dizayn kutubxonasi (rasm atlaslari, effektlar, ovozlar) — bir marta yuklanadi, keyingi o'yinlarda keshdan. */
  preload() {
    const { width, height } = this.scale;
    const label = this.add.text(width / 2, height / 2, 'Yuklanmoqda… 0%', {
      fontFamily: 'monospace', fontSize: '18px', color: '#e5e7eb',
    }).setOrigin(0.5);
    this.load.on('progress', (p) => label.setText(`Yuklanmoqda… ${Math.round(p * 100)}%`));
    this.load.once('complete', () => label.destroy());
    // Fayl yuklanmasa o'yin to'xtamaydi: kutubxonasiz eski rasmlar ishlaydi
    this.load.on('loaderror', (file) => console.warn(`Media yuklanmadi: ${file.key}`));
    preloadMedia(this);
  }

  create() {
    // 1) Simulyatsiya: o'yinchi davlatini odam boshqaradi (null), qolganlarini AI
    const controllers = {};
    for (const id of COUNTRY_IDS) {
      controllers[id] = id === this.countryId
        ? null
        : createAI(id, this.difficulty); // zona.js da o'z AI'si bo'lsa — o'shani, bo'lmasa umumiy AI
    }
    this.sim = new Simulation({ seed: this.seed, controllers });
    this.sim.speed = this.speed;
    // ?test=stress — 240 birlik bilan unumdorlik sinovi (Sardor, Fozil uchun)
    this.testMode = resolveTestMode();
    if (this.testMode === 'stress') spawnStressArmy(this.sim.world);

    // 2) Qatlamlar: dunyo (asosiy kamera, zoom bilan) va interfeys (alohida kamera, zoomsiz)
    this.worldLayer = this.add.layer();
    this.uiLayer = this.add.layer();
    this.uiCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    this.cameras.main.ignore(this.uiLayer);
    this.uiCamera.ignore(this.worldLayer);

    // 3) Modullar uchun umumiy kontekst (CONTRACTS.md, "Ko'rinish modullari")
    this.ctx = {
      scene: this,
      sim: this.sim,
      world: this.sim.world,
      mode: this.mode,
      countryId: this.countryId,
      worldLayer: this.worldLayer,
      uiLayer: this.uiLayer,
      camera: null,
      isPointerOverUI: (pointer) => this.isPointerOverUI(pointer),
    };

    // Dizayn kutubxonasi (skill: oyin-dizayni): davlat terisi, tayyor rasmlar. Ovoz va effektlar — hodisalardan
    this.ctx.media = new Media(this, this.sim.world);
    this.ctx.sound = new SoundDirector(this, this.ctx);
    this.ctx.fx = new Effects(this, this.ctx);

    // 4) Modullar (tartib = chizish tartibi)
    this.mapRenderer = new MapRenderer(this, this.ctx);
    // Xarita qismi (o'qituvchi): tepalik qoyasi va xarobalar, binolar ostida
    this.relyefRenderer = new RelyefRenderer(this, this.ctx);
    // Soxta 3D rasmlar (texnika va binolar): bitta umumiy qatlam, har kadr y bo'yicha tartiblanadi —
    // pastroqdagi narsa oldinda. Rasmlar bir marta chiziladi (ArtCache).
    this.ctx.art = new ArtCache(this);
    // Yerdagi izlar (kuygan texnika, xaroba) va birliklar soyasi — narsalar ostida
    this.ctx.decalLayer = this.add.container(0, 0);
    this.ctx.shadowLayer = this.add.container(0, 0);
    this.ctx.objectLayer = this.add.container(0, 0);
    this.worldLayer.add([this.ctx.decalLayer, this.ctx.shadowLayer, this.ctx.objectLayer]);
    this.buildingRenderer = new BuildingRenderer(this, this.ctx);
    this.unitRenderer = new UnitRenderer(this, this.ctx);
    // Xarita qismi (o'qituvchi): bulutlar birliklar ustida, tuman eng ustida
    this.cloudRenderer = new CloudRenderer(this, this.ctx);
    this.fogRenderer = new FogRenderer(this, this.ctx);
    this.cameraControl = new CameraControl(this, this.ctx);
    this.ctx.camera = this.cameraControl;

    this.worldModules = [this.mapRenderer, this.relyefRenderer, this.buildingRenderer, this.unitRenderer, this.ctx.fx, this.cloudRenderer, this.fogRenderer, this.ctx.sound];
    this.uiModules = [];
    if (this.countryId) {
      this.selection = new Selection(this, this.ctx);
      this.buildMenu = new BuildMenu(this, this.ctx);
      this.uiModules.push(this.selection, this.buildMenu);
    }
    this.hud = new HUD(this, this.ctx);
    this.minimap = new Minimap(this, this.ctx);
    this.uiModules.push(this.hud, this.minimap);
    if (this.mode === 'observe') {
      this.statsPanel = new StatsPanel(this, this.ctx);
      this.uiModules.push(this.statsPanel);
    }

    // 5) Urug' ekranning chap-past burchagida
    this.seedText = this.add.text(8, 0, `seed: ${this.seed}`, {
      fontFamily: 'monospace', fontSize: '13px', color: '#e5e7eb', backgroundColor: '#00000088', padding: { x: 4, y: 2 },
    }).setOrigin(0, 1);
    this.uiLayer.add(this.seedText);
    // FPS va birliklar soni (faqat ?test= rejimida)
    this.fpsText = null;
    if (this.testMode) {
      this.fpsText = this.add.text(0, 8, '', {
        fontFamily: 'monospace', fontSize: '13px', color: '#fde68a', backgroundColor: '#00000088', padding: { x: 4, y: 2 },
      }).setOrigin(1, 0);
      this.uiLayer.add(this.fpsText);
    }
    this.layoutUI(this.scale.width, this.scale.height);

    // 6) Kamera boshlang'ich joyi
    if (this.countryId) {
      const o = this.sim.world.grid.baseOrigin(this.countryId);
      this.cameraControl.jumpTo((o.tx + BASE_SIZE / 2) * TILE_SIZE, (o.ty + BASE_SIZE / 2) * TILE_SIZE);
    } else {
      this.cameras.main.setZoom(VIEW.ZOOM_MIN);
      this.cameraControl.jumpTo(MAP_PX / 2, MAP_PX / 2);
    }

    // 7) Klaviatura: Space — pauza, vergul/nuqta — tezlikni pasaytirish/oshirish
    this.input.keyboard.on('keydown-SPACE', () => this.togglePause());
    this.input.keyboard.on('keydown-COMMA', () => this.changeSpeed(-1));
    this.input.keyboard.on('keydown-PERIOD', () => this.changeSpeed(1));

    // 8) O'yin tugashi → natija sahnasi
    this.sim.events.on(EVENTS.GAME_OVER, (e) => {
      this.resultTimer = this.time.delayedCall(VIEW.RESULT_DELAY_MS, () => {
        this.scene.start('ResultScene', { ...e, seed: this.seed, mode: this.mode, countryId: this.countryId, difficulty: this.difficulty });
      });
    });

    this.onResize = (size) => this.layoutUI(size.width, size.height);
    this.scale.on('resize', this.onResize);
    this.events.once('shutdown', () => this.cleanup());
    this.cameras.main.setBackgroundColor(COLORS.BACKGROUND);
  }

  /** Oyna o'lchami o'zgarganda. */
  layoutUI(width, height) {
    this.uiCamera.setSize(width, height);
    this.seedText.setPosition(8, height - 8);
    if (this.fpsText) this.fpsText.setPosition(width - 8, 8);
  }

  /** Sichqoncha interfeys ustidami (Selection va kamera dunyo bosishlarini e'tiborsiz qoldirishi uchun). */
  isPointerOverUI(pointer) {
    return this.uiModules.some((m) => m !== this.selection && typeof m.containsPoint === 'function' && m.containsPoint(pointer.x, pointer.y));
  }

  /** Tezlikni o'rnatish: faqat VIEW.SPEED_OPTIONS dagi qiymatlar (1, 2, 5, 10). */
  setSpeed(speed) {
    if (!VIEW.SPEED_OPTIONS.includes(speed)) return;
    this.speed = speed;
    this.sim.speed = speed;
  }

  /** Tezlikni bir pog'ona o'zgartirish (+1 yoki −1). */
  changeSpeed(dir) {
    const opts = VIEW.SPEED_OPTIONS;
    const i = Math.min(opts.length - 1, Math.max(0, opts.indexOf(this.speed) + dir));
    this.setSpeed(opts[i]);
  }

  /** Pauza yoqish/o'chirish. */
  togglePause() {
    this.setPaused(!this.paused);
  }

  setPaused(paused) {
    this.paused = paused;
  }

  update(_time, delta) {
    this.cameraControl.update(delta);

    // Accumulator: HAQIQIY vaqt × tezlik → qat'iy 100 ms li tiklar.
    // Phaser'ning delta'si sekin kadrlarda kesiladi, shuning uchun rawDelta (kesilmagan) olinadi.
    if (!this.paused && !this.sim.isOver) {
      const realDelta = this.game.loop.rawDelta || delta;
      this.accumulator += realDelta * this.speed;
      let steps = 0;
      while (this.accumulator >= TICK_MS && steps < VIEW.MAX_STEPS_PER_FRAME) {
        this.sim.step();
        this.accumulator -= TICK_MS;
        steps += 1;
      }
      // Kompyuter ulgurmasa — orqada qolgan vaqtni tashlaymiz (qotib qolmaslik uchun)
      if (steps >= VIEW.MAX_STEPS_PER_FRAME) this.accumulator = 0;
    }
    // Interpolyatsiya koeffitsienti: 0 — oldingi tik, 1 — joriy tik
    const alpha = this.sim.isOver ? 1 : Math.min(1, this.accumulator / TICK_MS);

    if (this.fpsText) {
      let units = 0;
      for (const e of this.sim.world.entities.values()) if (e.kind === 'unit') units += 1;
      this.fpsText.setText(`FPS ${Math.round(this.game.loop.actualFps)} · birlik ${units}`);
    }
    for (const m of this.worldModules) m.update(alpha, delta);
    this.ctx.objectLayer.sort('depth');
    for (const m of this.uiModules) m.update(alpha, delta);
  }

  cleanup() {
    this.scale.off('resize', this.onResize);
    for (const m of [...this.worldModules, ...this.uiModules, this.cameraControl]) {
      if (m && typeof m.destroy === 'function') m.destroy();
    }
    this.ctx.art.destroy();
    this.ctx.media.destroy();
    this.sim.destroy();
  }
}
