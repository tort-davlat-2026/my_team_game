// Terrain3D.js — 3D xarita: relyef (balandlik), yer teksturasi, suv, o'rmon, qoya, xaroba, quduqlar, baza bezaklari,
// ta'minot uyumlari (egasi: o'qituvchi, xarita qismi). Xarita o'zgarmaydi — bir marta quriladi; quduq va uyumlar yangilanadi.
// Yer teksturasi dizayn kutubxonasidan (yer/grass, sand, dirt), daraxt va toshlar — 3D modellar (models.js).
import * as THREE from 'three';
import {
  MAP_TILES, TILE_SIZE, TERRAIN, WELL_CAPTURE_SECONDS, TICKS_PER_SECOND, SUPPLY, COLORS, GARRISON,
} from '../../sim/core/constants.js';
import { isVisibleTo } from '../../sim/core/Vision.js';
import { colorToNumber } from '../../countries/index.js';
import { FRAMES } from '../media/catalog.js';
import { STYLE3D } from './style3d.js';
import { withFog, vertexMat, flatMat } from './materials.js';
import * as M from './models.js';
import { paintRoads } from '../roads.js';

const DECOR_CHECK_MS = 500;
const CHUNK_TILES = 16; // daraxt/tosh bo'lagi (plitka) — ko'rinmagan bo'lak chizilmaydi // bezak ustidagi binoni tekshirish oralig'i

const N = MAP_TILES;
const SUPPLY_LEVELS = 4;

function hash(tx, ty, salt = 0) {
  let h = (tx * 73856093) ^ (ty * 19349663) ^ (salt * 83492791);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
}

export class Terrain3D {
  constructor(scene, ctx, s3) {
    this.scene = scene;
    this.ctx = ctx;
    this.s3 = s3;
    this.german = ctx.countryId === 'germany';
    this.world = ctx.world;
    this.grid = ctx.world.grid;
    this.group = new THREE.Group();
    s3.add(this.group);

    this.depth = this.waterDepth();
    this.buildGround();
    this.buildWater();
    this.buildOutside();
    this.buildTrees();
    this.buildRocks();
    this.buildRuins();
    this.buildDecor();
    this.buildWells();
    this.buildBridges();
    this.supplies = new Map(); // id → {mesh, level}
    this.updateSupplies();
  }

  /** Chizish uchun relyef: ko'prik osti — suv (ko'prikning o'zi alohida model). */
  at(tx, ty) {
    // Xarita tashqarisi — eng yaqin chekka plitka kabi (daryo chetda uzilmaydi)
    const t = this.grid.terrainAt(Math.min(N - 1, Math.max(0, tx)), Math.min(N - 1, Math.max(0, ty)));
    return t === TERRAIN.BRIDGE ? TERRAIN.WATER : t;
  }

  /** Har suv plitkasi qirg'oqdan qancha ichkarida (0 — chetda, 3 — chuqur). */
  waterDepth() {
    const d = new Int8Array(N * N).fill(-1);
    const q = [];
    for (let ty = 0; ty < N; ty++) {
      for (let tx = 0; tx < N; tx++) {
        if (this.at(tx, ty) !== TERRAIN.WATER) continue;
        const shore = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => this.at(tx + dx, ty + dy) !== TERRAIN.WATER);
        if (shore) {
          d[ty * N + tx] = 0;
          q.push([tx, ty]);
        }
      }
    }
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i];
      const v = d[y * N + x];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        if (this.at(nx, ny) !== TERRAIN.WATER || d[ny * N + nx] !== -1) continue;
        d[ny * N + nx] = Math.min(3, v + 1);
        q.push([nx, ny]);
      }
    }
    return d;
  }

  /** Plitka markazi balandligi. */
  tileHeight(tx, ty) {
    const t = this.at(tx, ty);
    if (t === TERRAIN.WATER) {
      // Xarita tashqarisi — eng yaqin chekka plitkaning chuqurligi
      const cx = Math.min(N - 1, Math.max(0, tx));
      const cy = Math.min(N - 1, Math.max(0, ty));
      return STYLE3D.WATER_DEPTH[Math.max(0, this.depth[cy * N + cx])];
    }
    if (t === TERRAIN.CLIFF) return STYLE3D.CLIFF_HEIGHT * (0.8 + (hash(tx, ty, 5) % 40) / 100);
    return 0;
  }

  /**
   * Yer: plitkaga 2 tadan to'r nuqtasi (markaz va chetlar), balandlik qo'shni plitkalar o'rtachasi.
   * O'tiladigan plitka markazi har doim 0 (birliklar yerda yuradi).
   */
  buildGround() {
    const S = 2;
    const V = N * S + 1;
    const geo = new THREE.PlaneGeometry(N, N, N * S, N * S);
    geo.rotateX(-Math.PI / 2);
    geo.translate(N / 2, 0, N / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = i % V;
      const vz = Math.floor(i / V);
      // To'r nuqtasi qaysi plitkalarga tegadi
      const fx = vx / S;
      const fz = vz / S;
      const xs = vx % S === 0 ? [fx - 1, fx] : [Math.floor(fx)];
      const zs = vz % S === 0 ? [fz - 1, fz] : [Math.floor(fz)];
      let sum = 0;
      let n = 0;
      let passable = false;
      for (const tx of xs) {
        for (const tz of zs) {
          const t = this.at(tx, tz);
          if (t === TERRAIN.GRASS || t === TERRAIN.RUIN) passable = true;
          sum += this.tileHeight(tx, tz);
          n += 1;
        }
      }
      let hgt = sum / n;
      if (passable && hgt > 0) hgt *= 0.35; // yo'l chetida qoya yumshoq ko'tariladi
      pos.setY(i, hgt);
    }
    geo.computeVertexNormals();
    const tex = new THREE.CanvasTexture(this.paintGround());
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const mat = withFog(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 }));
    if (this.german) {
      // Share the original vertex buffers and normals. Only visible index ranges reach the GPU.
      this.ground = new THREE.Group();
      const step = CHUNK_TILES * S;
      const limit = N * S;
      for (let z = 0; z < limit; z += step) {
        for (let x = 0; x < limit; x += step) {
          const tile = new THREE.BufferGeometry();
          for (const [name, attr] of Object.entries(geo.attributes)) tile.setAttribute(name, attr);
          const indices = new Uint32Array(Math.min(step, limit - z) * Math.min(step, limit - x) * 6);
          for (let row = z; row < Math.min(z + step, limit); row++) {
            const start = (row * limit + x) * 6;
            const span = Math.min(step, limit - x) * 6;
            indices.set(geo.index.array.subarray(start, start + span), (row - z) * span);
          }
          tile.setIndex(new THREE.BufferAttribute(indices, 1));
          tile.boundingSphere = new THREE.Sphere(new THREE.Vector3((x + step/2)/S, 0, (z + step/2)/S), CHUNK_TILES * 0.8);
          const patch = new THREE.Mesh(tile, mat);
          patch.receiveShadow = true;
          this.ground.add(patch);
        }
      }
      this.groundMaterial = mat;
    } else {
      this.ground = new THREE.Mesh(geo, mat);
      this.ground.receiveShadow = true;
    }
    this.group.add(this.ground);
    this.groundTex = tex;
  }

  /** Atlas rasmini canvas'ga. */
  frameCanvas(id, scale = 1) {
    const f = FRAMES[id];
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(f[1] * scale));
    c.height = Math.max(1, Math.round(f[2] * scale));
    if (!this.ctx.media?.ready) return c;
    const fr = this.scene.textures.getFrame(f[0], id);
    c.getContext('2d').drawImage(fr.source.image, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, c.width, c.height);
    return c;
  }

  /** Yer teksturasi: o't, variant dog'lari, tuproq, qirg'oq qumi, suv tubi, qoya tuprog'i, o'rmon tagi. */
  paintGround() {
    const P = STYLE3D.TEX_PX_PER_TILE;
    const size = N * P;
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const c = cv.getContext('2d');
    const k = P / TILE_SIZE;
    const lib = this.ctx.media?.ready;
    c.fillStyle = lib ? c.createPattern(this.frameCanvas(this.german ? 'yer/grass' : 'yer/sand', k), 'repeat') : this.german ? '#717958' : '#bc9252';
    c.fillRect(0, 0, size, size);
    // Dog'lar guruhlab chiziladi: bir rangdagi hamma doira — bitta yo'l, bitta chizish (xiralash filtri bir marta)
    const blobs = (list, r, fill, alpha = 1) => {
      if (list.length === 0) return;
      c.save();
      c.globalAlpha = alpha;
      c.fillStyle = fill;
      c.beginPath();
      for (const [tx, ty] of list) {
        const cx = (tx + 0.5) * P;
        const cy = (ty + 0.5) * P;
        c.moveTo(cx + r * P, cy);
        c.arc(cx, cy, r * P, 0, Math.PI * 2);
      }
      c.fill();
      c.restore();
    };
    const variants = lib ? ['yer/dirt_002', 'yer/grass_02'].map((id) => c.createPattern(this.frameCanvas(id, k), 'repeat')) : ['#58753b'];
    const dirt = lib ? c.createPattern(this.frameCanvas('yer/dirt_001', k), 'repeat') : '#6b5a3e';
    const sand = lib ? c.createPattern(this.frameCanvas('yer/sand', k), 'repeat') : '#b9a477';
    const byVariant = variants.map(() => []);
    const dirtSpots = [];
    const forest = [];
    const cliff = [];
    const ruin = [];
    const water = [];
    const deep = [];
    for (let ty = 0; ty < N; ty++) {
      for (let tx = 0; tx < N; tx++) {
        const t = this.at(tx, ty);
        const h = hash(tx, ty);
        if ((t === TERRAIN.GRASS || t === TERRAIN.FOREST) && h % 13 === 0) byVariant[(h >>> 8) % variants.length].push([tx, ty]);
        if (t === TERRAIN.GRASS && h % 97 === 1) dirtSpots.push([tx, ty]);
        if (t === TERRAIN.FOREST) forest.push([tx, ty]);
        else if (t === TERRAIN.CLIFF) cliff.push([tx, ty]);
        else if (t === TERRAIN.RUIN) ruin.push([tx, ty]);
        else if (t === TERRAIN.WATER) {
          water.push([tx, ty]);
          if (this.depth[ty * N + tx] >= 1) deep.push([tx, ty]);
        }
      }
    }
    c.save();
    if (this.german) {
      c.globalCompositeOperation = 'saturation';
      c.fillStyle = '#808080';
      c.globalAlpha = 0.57;
      c.fillRect(0,0,size,size);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    }
    c.fillStyle = this.german ? 'rgba(134,126,100,0.33)' : 'rgba(182,117,42,0.24)';
    c.fillRect(0, 0, size, size);
    // Daryo vodiysi: qirg'oqdan uzoqlashgan sari o'tlar siyraklashadi.
    if (this.world.roads?.length) {
      for (const horizontal of [true, false]) {
        const band = c.createLinearGradient(0, 0, horizontal ? size : 0, horizontal ? 0 : size);
        for (const [t, col] of [[0.33, '#55613200'], [0.425, '#63733e83'], [0.5, '#435739a8'],
          [0.575, '#63733e83'], [0.67, '#55613200']]) band.addColorStop(t, col);
        c.fillStyle = band;
        c.fillRect(0, 0, size, size);
      }
    }
    c.filter = 'blur(3px)';
    variants.forEach((v, i) => blobs(byVariant[i], 1.8, v, this.german ? (i ? 0.115 : 0.36) : (i ? 0.19 : 0.28)));
    blobs(dirtSpots, 1.3, dirt, 0.55);
    // O'rmon tagi soyali, qoya va xaroba atrofi tuproq
    blobs(forest, 0.9, 'rgba(24,36,18,1)', 0.45);
    blobs(cliff, 1.0, dirt, 0.95);
    blobs(ruin, 1.0, dirt, 0.6);
    blobs(cliff, 0.7, 'rgba(88,76,62,1)', 0.8);
    // Suv: qirg'oq qumi, keyin tub (chuqurlashgan sari to'q)
    if (this.german) {
      c.filter = 'none';
      const { tx, ty } = this.grid.baseOrigin('germany');
      c.save();
      c.translate(tx*P, ty*P);
      c.strokeStyle = 'rgba(82,75,58,0.43)';
      c.lineWidth = P*0.12;
      for (const side of [-1,1]) {
        c.beginPath();
        c.moveTo(4*P, (13+side*0.33)*P);
        c.bezierCurveTo(12*P,(15+side*0.33)*P,15*P,(11+side*0.33)*P,20*P,(11+side*0.33)*P);
        c.stroke();
      }
      c.restore();
      c.filter = 'blur(3px)';
    }
    blobs(water, 1.55, sand);
    blobs(water, 0.95, 'rgba(112,104,78,1)');
    blobs(deep, 0.9, 'rgba(70,72,58,1)');
    c.restore();
    paintRoads(c, this.world, P);
    return cv;
  }

  /** Suv sathi: shaffof, yaltiroq, sekin to'lqin (normal xarita siljiydi). */
  buildWater() {
    const geo = new THREE.PlaneGeometry(N, N); // faqat xarita ichida (tashqarisi — o'rmonli yer)
    geo.rotateX(-Math.PI / 2);
    geo.translate(N / 2, STYLE3D.WATER_LEVEL, N / 2);
    this.waterNormal = this.waveTexture();
    const mat = withFog(new THREE.MeshStandardMaterial({
      color: this.german ? 0x355965 : 0x2f6f8f, roughness: this.german ? 0.25 : 0.38, metalness: 0.05, transparent: true, opacity: 0.84,
      normalMap: this.waterNormal, normalScale: new THREE.Vector2(0.12, 0.12),
    }));
    this.water = new THREE.Mesh(geo, mat);
    this.water.receiveShadow = true;
    this.group.add(this.water);
  }

  /** To'lqin normal teksturasi (koddan: bir necha sinus). */
  waveTexture() {
    const S = 128;
    const data = new Uint8Array(S * S * 4);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const a = (x / S) * Math.PI * 2;
        const b = (y / S) * Math.PI * 2;
        const nx = Math.sin(a * 3 + Math.cos(b * 2)) * 0.5 + Math.sin(a * 7 + b * 5) * 0.25;
        const ny = Math.cos(b * 4 + Math.sin(a * 3)) * 0.5 + Math.cos(b * 9 - a * 2) * 0.25;
        const i = (y * S + x) * 4;
        data[i] = 128 + nx * 90;
        data[i + 1] = 128 + ny * 90;
        data[i + 2] = 255;
        data[i + 3] = 255;
      }
    }
    const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(N / 14, N / 14);
    t.needsUpdate = true;
    return t;
  }

  /** Xarita tashqarisi: to'q yer (dunyo havoda osilib turmasin). */
  buildOutside() {
    // Ichki kvadrat yarmi = r·cos45° ≈ 0.495·N — xarita chetidan biroz ichkarida (yer ostida), tirqish qolmaydi
    const geo = new THREE.RingGeometry(N * 0.7, N * 2.6, 4, 1);
    geo.rotateX(-Math.PI / 2);
    geo.rotateY(Math.PI / 4);
    geo.translate(N / 2, -0.02, N / 2);
    // Xarita ichidagi o't teksturasi (bir xil zichlikda) — chegara bilinmasin
    const mat = new THREE.MeshStandardMaterial({ color: STYLE3D.OUTSIDE_GROUND, roughness: 1 });
    if (this.ctx.media?.ready) {
      const grass = this.frameCanvas(this.german ? 'yer/grass' : 'yer/sand', STYLE3D.TEX_PX_PER_TILE / TILE_SIZE);
      const tex = new THREE.CanvasTexture(grass);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = 8;
      const tilesPerRepeat = grass.width / STYLE3D.TEX_PX_PER_TILE;
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / tilesPerRepeat, -pos.getZ(i) / tilesPerRepeat);
      mat.map = tex;
      mat.color.set(this.german ? 0xceccb3 : 0xf4dfbf);
    }
    const m = new THREE.Mesh(geo, withFog(mat));
    m.receiveShadow = true;
    this.group.add(m);
    this.buildOutsideRivers();
  }

  /**
   * Daryo xarita chetiga yetgan joyda tashqariga davom etadi: suv tasmasi (to'lqinli) va ikki yonida qum qirg'oq.
   * Tashqi yer (halqa) ustida yupqa qatlam — faqat ko'rinish, o'yinga ta'siri yo'q.
   */
  buildOutsideRivers() {
    const L = STYLE3D.OUTSIDE_RIVER_TILES;
    const runs = [];
    // Har chetda ketma-ket suv plitkalari (ko'prik ham suv sifatida)
    const scan = (side) => {
      let start = -1;
      for (let i = 0; i <= N; i++) {
        let wet = false;
        if (i < N) {
          const [tx, ty] = side === 'n' ? [i, 0] : side === 's' ? [i, N - 1] : side === 'w' ? [0, i] : [N - 1, i];
          wet = this.at(tx, ty) === TERRAIN.WATER;
        }
        if (wet && start < 0) start = i;
        if (!wet && start >= 0) {
          runs.push({ side, a: start, b: i });
          start = -1;
        }
      }
    };
    for (const side of ['n', 's', 'w', 'e']) scan(side);
    if (!runs.length) return;
    const waterGeos = [];
    const bankGeos = [];
    const quad = (list, x0, z0, x1, z1, y) => {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
      g.rotateX(-Math.PI / 2);
      g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
      list.push(g);
    };
    for (const r of runs) {
      const bank = 1.2;
      const lap = 2; // tashqi yer halqasi xarita chetidan biroz ichkariga kiradi — tasma uni ham yopadi
      if (r.side === 'n' || r.side === 's') {
        const z0 = r.side === 'n' ? -L : N - lap;
        const z1 = r.side === 'n' ? lap : N + L;
        quad(waterGeos, r.a, z0, r.b, z1, -0.008);
        quad(bankGeos, r.a - bank, z0, r.a, z1, -0.012);
        quad(bankGeos, r.b, z0, r.b + bank, z1, -0.012);
      } else {
        const x0 = r.side === 'w' ? -L : N - lap;
        const x1 = r.side === 'w' ? lap : N + L;
        quad(waterGeos, x0, r.a, x1, r.b, -0.008);
        quad(bankGeos, x0, r.a - bank, x1, r.a, -0.012);
        quad(bankGeos, x0, r.b, x1, r.b + bank, -0.012);
      }
    }
    const merge = (geos) => {
      // Oddiy birlashtirish: hamma to'rtburchaklar bitta geometriyada (kam draw-call)
      const pos = [];
      const uv = [];
      const idx = [];
      for (const g of geos) {
        const base = pos.length / 3;
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          pos.push(p.getX(i), p.getY(i), p.getZ(i));
          uv.push(p.getX(i) / 8, -p.getZ(i) / 8);
        }
        for (const i of g.index.array) idx.push(base + i);
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      out.setIndex(idx);
      out.computeVertexNormals();
      return out;
    };
    const waterMat = withFog(new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0.05, normalMap: this.waterNormal, normalScale: new THREE.Vector2(0.12, 0.12) }));
    waterMat.color.set(0x2a6584);
    this.group.add(new THREE.Mesh(merge(waterGeos), waterMat));
    const bankMesh = new THREE.Mesh(merge(bankGeos), withFog(new THREE.MeshStandardMaterial({ color: STYLE3D.OUTSIDE_RIVER_BANK, roughness: 1 })));
    bankMesh.receiveShadow = true;
    this.group.add(bankMesh);
  }

  /** Ko'priklar: har bog'langan BRIDGE bo'lagi — bitta ko'prik (uzun tomoni — daryo kesimi). */
  buildBridges() {
    const seen = new Uint8Array(N * N);
    const mat = vertexMat('building');
    for (let ty = 0; ty < N; ty++) {
      for (let tx = 0; tx < N; tx++) {
        if (seen[ty * N + tx] || this.grid.terrainAt(tx, ty) !== TERRAIN.BRIDGE) continue;
        let x0 = tx;
        let x1 = tx;
        let y0 = ty;
        let y1 = ty;
        const q = [[tx, ty]];
        seen[ty * N + tx] = 1;
        while (q.length) {
          const [cx, cy] = q.pop();
          x0 = Math.min(x0, cx);
          x1 = Math.max(x1, cx);
          y0 = Math.min(y0, cy);
          y1 = Math.max(y1, cy);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= N || ny >= N || seen[ny * N + nx] || this.grid.terrainAt(nx, ny) !== TERRAIN.BRIDGE) continue;
            seen[ny * N + nx] = 1;
            q.push([nx, ny]);
          }
        }
        const w = x1 - x0 + 1;
        const h = y1 - y0 + 1;
        const alongX = w >= h; // ko'prik qaysi yo'nalishda daryoni kesadi
        const span = (alongX ? w : h) + 1.2; // qirg'oqqa biroz chiqadi
        const width = alongX ? h : w;
        const mesh = new THREE.Mesh(M.bridgeModel(span, width), mat);
        mesh.position.set(x0 + w / 2, 0, y0 + h / 2);
        if (!alongX) mesh.rotation.y = Math.PI / 2;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.group.add(mesh);
      }
    }
  }

  /** O'rmon: har plitkaga 1–2 daraxt (qarag'ay va bargli), joyi va kattaligi plitka xeshidan. */
  buildTrees() {
    const spots = [];
    for (let ty = 0; ty < N; ty++) {
      for (let tx = 0; tx < N; tx++) {
        if (this.at(tx, ty) !== TERRAIN.FOREST) continue;
        const h = hash(tx, ty, 1);
        const n = 1 + (h % 3 === 0 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const hh = hash(tx, ty, 2 + i);
          spots.push({
            x: tx + 0.5 + (((hh >>> 4) % 100) / 100 - 0.5) * 0.7,
            z: ty + 0.5 + (((hh >>> 11) % 100) / 100 - 0.5) * 0.7,
            s: (0.85 + ((hh >>> 18) % 50) / 100) * STYLE3D.TREE_SCALE,
            r: ((hh >>> 3) % 628) / 100,
            pine: (hh >>> 22) % 3 !== 0,
            tint: 0.8 + ((hh >>> 25) % 40) / 100,
          });
        }
      }
    }
    // Xarita tashqarisi: qalin o'rmon (chekka ko'rinmaydi — dunyo davom etayotgandek). Chetga yaqin — zichroq
    const B = STYLE3D.OUTSIDE_FOREST_TILES;
    for (let ty = -B; ty < N + B; ty++) {
      for (let tx = -B; tx < N + B; tx++) {
        if (tx >= 0 && ty >= 0 && tx < N && ty < N) continue;
        // Daryo xarita chetidan chiqadigan joyda daraxt yo'q (daryo davom etayotgandek ochiq)
        const ex = Math.min(N - 1, Math.max(0, tx));
        const ey = Math.min(N - 1, Math.max(0, ty));
        if (this.at(ex, ey) === TERRAIN.WATER) continue;
        const d = Math.max(-tx, -ty, tx - N + 1, ty - N + 1); // chetdan masofa (1..B)
        const hh = hash(tx, ty, 7);
        const density = STYLE3D.OUTSIDE_FOREST_DENSITY * (1 - (d - 1) / (B * 1.6));
        if ((hh % 1000) / 1000 > density) continue;
        spots.push({
          x: tx + 0.5 + (((hh >>> 4) % 100) / 100 - 0.5) * 0.8,
          z: ty + 0.5 + (((hh >>> 11) % 100) / 100 - 0.5) * 0.8,
          s: (0.9 + ((hh >>> 18) % 60) / 100) * STYLE3D.TREE_SCALE,
          r: ((hh >>> 3) % 628) / 100,
          pine: (hh >>> 22) % 4 !== 0,
          tint: 0.72 + ((hh >>> 25) % 40) / 100,
        });
      }
    }
    // Baza bezaklaridagi yakka daraxtlar ham
    for (const c of Object.values(this.world.countries)) {
      for (const d of c.decor ?? []) {
        if (d.kind === 'tree') spots.push({ x: d.tx + d.w / 2, z: d.ty + d.h / 2, s: 0.9, r: d.tx, pine: false, tint: 1 });
      }
    }
    const mat = vertexMat('tree', { roughness: 0.9, metalness: 0 });
    const make = (geo, list) => this.instanced(geo, mat, list, (p, m, col) => {
      m.compose(new THREE.Vector3(p.x, 0, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.r),
        new THREE.Vector3(p.s, p.s * (0.9 + p.tint * 0.15), p.s));
      col.setScalar(p.tint);
    });
    make(M.pineModel(), spots.filter((p) => p.pine));
    make(M.broadleafModel(), spots.filter((p) => !p.pine));
  }

  /**
   * Instanced bo'laklar: xarita CHUNK_TILES × CHUNK_TILES bo'laklarga bo'linadi — kamera ko'rmagan bo'lak chizilmaydi
   * (bitta katta InstancedMesh butun xaritani har kadr chizardi). fill(p, matrix, color) — har nusxa uchun.
   */
  instanced(geo, mat, list, fill) {
    const chunks = new Map();
    for (const p of list) {
      const k = Math.floor(p.x / CHUNK_TILES) * 1000 + Math.floor(p.z / CHUNK_TILES);
      if (!chunks.has(k)) chunks.set(k, []);
      chunks.get(k).push(p);
    }
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    for (const part of chunks.values()) {
      const im = new THREE.InstancedMesh(geo, mat, part.length);
      part.forEach((p, i) => {
        fill(p, m, col);
        im.setMatrixAt(i, m);
        im.setColorAt(i, col);
      });
      im.computeBoundingSphere();
      im.castShadow = true;
      im.receiveShadow = true;
      this.group.add(im);
    }
  }

  /** Qoya: toshlar uyumi (o'tib bo'lmasligi darhol bilinsin). */
  buildRocks() {
    const list = [];
    for (let ty = 0; ty < N; ty++) {
      for (let tx = 0; tx < N; tx++) {
        if (this.at(tx, ty) !== TERRAIN.CLIFF) continue;
        const base = this.tileHeight(tx, ty);
        for (let i = 0; i < 3; i++) {
          const h = hash(tx, ty, 10 + i);
          list.push({
            x: tx + 0.5 + (((h >>> 3) % 100) / 100 - 0.5) * 0.8,
            z: ty + 0.5 + (((h >>> 10) % 100) / 100 - 0.5) * 0.8,
            y: base * (0.35 + i * 0.2),
            s: 0.55 + ((h >>> 17) % 60) / 100,
            r: ((h >>> 5) % 628) / 100,
            v: h % 3,
            tint: 0.75 + ((h >>> 24) % 45) / 100,
          });
        }
      }
    }
    const mat = vertexMat('rock', { roughness: 0.95, metalness: 0 });
    for (let v = 0; v < 3; v++) {
      this.instanced(M.rockModel(40 + v), mat, list.filter((p) => p.v === v), (p, m, col) => {
        m.compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.r * 0.2, p.r, 0)),
          new THREE.Vector3(p.s, p.s * 0.85, p.s));
        col.setRGB(p.tint, p.tint * 0.97, p.tint * 0.92);
      });
    }
  }

  /** Garnizon modeli va bosiladigan maydon bitta to'rtburchakdan olinadi. */
  buildRuins() {
    const models = new Map();
    this.outposts = [];
    for (const ruin of this.world.ruins) {
      const { tx, ty, w, h, style } = ruin;
      const seed = hash(tx, ty) % 1000;
      const key = style === 'ruin' ? seed + ':' + w + ':' + h : style;
      if (!models.has(key)) models.set(key, M.outpostModel(style, w, h, seed));
      const mesh = new THREE.Mesh(models.get(key), vertexMat('ruin'));
      mesh.position.set(tx + w / 2, 0, ty + h / 2);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      if (style !== 'ruin') this.outposts.push({ ruin, mesh, seed });
    }
    this.postGeometries = new Set(models.values());
  }

  updateOutposts() {
    for (const post of this.outposts) {
      const { ruin, mesh, seed } = post;
      if (post.collapsed || ruin.hp > ruin.maxHp * GARRISON.EVICT_HP_RATIO ||
          !isVisibleTo(this.world, this.ctx.countryId, ruin)) continue;
      mesh.geometry = M.ruinModel(ruin.w, ruin.h, seed);
      this.postGeometries.add(mesh.geometry);
      post.collapsed = true;
    }
  }

  /** Bezak ustiga bino qurilsa — bezak ko'rinmaydi (bino tagidan chiqib turmasin). */
  hideCoveredDecor() {
    const blds = [];
    for (const e of this.world.entities.values()) if (e.kind === 'building' && e.hp > 0) blds.push(e);
    for (const { mesh, d } of this.decorMeshes) {
      mesh.visible = !blds.some((b) => b.tx < d.tx + d.w && d.tx < b.tx + b.w && b.ty < d.ty + d.h && d.ty < b.ty + b.h);
    }
  }

  countryColor(id, which = 'primary') {
    const cfg = this.world.countries[id]?.config;
    return cfg ? colorToNumber(cfg.colors[which]) : COLORS.WELL_NEUTRAL;
  }

  /** Baza bezaklari (base.js decor): bayroq ustuni, vertolyot maydonchasi, qum qoplari, qutilar, tosh. */
  buildDecor() {
    this.decorMeshes = [];
    for (const [id, c] of Object.entries(this.world.countries)) {
      for (const d of c.decor ?? []) {
        const cx = d.tx + d.w / 2;
        const cz = d.ty + d.h / 2;
        let geo = null;
        switch (d.kind) {
          case 'emblemPole': geo = M.polModel(this.countryColor(id), this.countryColor(id, 'secondary')); break;
          case 'helipad': geo = M.helipadModel(Math.min(d.w, d.h)); break;
          case 'sandbags': {
            const b = new M.Builder(d.tx);
            for (let i = 0; i < Math.max(2, d.w * 5); i++) {
              const g = new THREE.SphereGeometry(0.1, 6, 4);
              g.scale(1, 0.5, 0.7);
              b.add(g, 0xb39a69, { x: -d.w / 2 + 0.1 + i * 0.19, y: 0.05 + (i % 2) * 0.07 });
            }
            geo = b.build();
            break;
          }
          case 'crates': {
            const b = new M.Builder(d.ty);
            b.box(0.3, 0.26, 0.3, 0x8a5f34, -0.15, 0, -0.1);
            b.box(0.32, 0.28, 0.32, 0x7a522c, 0.2, 0, 0.15);
            b.box(0.28, 0.24, 0.28, 0x8a5f34, -0.1, 0.26, -0.05, { ry: 0.3 });
            geo = b.build();
            break;
          }
          case 'rock': geo = M.rockModel(d.tx + d.ty); break;
          default: break;
        }
        if (!geo) continue;
        const mesh = new THREE.Mesh(geo, vertexMat('decor'));
        mesh.position.set(cx, 0, cz);
        if (d.kind === 'rock') mesh.scale.setScalar(0.6);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.group.add(mesh);
        if (d.kind !== 'emblemPole') this.decorMeshes.push({ mesh, d });
      }
    }
  }

  /** Neft quduqlari: tebranuvchi kachalka, yerda egasi rangida halqa va egallash yoyi. */
  buildWells() {
    const model = M.wellModel();
    this.wells = this.world.wells.map((w, i) => {
      const g = new THREE.Group();
      g.position.set(w.tx + 0.5, 0, w.ty + 0.5);
      g.rotation.y = (hash(w.tx, w.ty) % 4) * (Math.PI / 2);
      const base = new THREE.Mesh(model.base, vertexMat('well'));
      base.castShadow = true;
      base.receiveShadow = true;
      const beam = new THREE.Mesh(model.beam, vertexMat('well'));
      beam.position.set(...model.beamPos);
      beam.castShadow = true;
      g.add(base, beam);
      const ringGeo = new THREE.RingGeometry(0.82, 0.98, 32);
      ringGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(ringGeo, flatMat(COLORS.WELL_NEUTRAL, { transparent: true, opacity: 0.9 }));
      ring.position.set(w.tx + 0.5, 0.03, w.ty + 0.5);
      const arc = new THREE.Mesh(new THREE.BufferGeometry(), flatMat(0xffffff, { transparent: true, opacity: 0.95 }));
      arc.position.set(w.tx + 0.5, 0.04, w.ty + 0.5);
      this.group.add(g, ring, arc);
      return { g, beam, ring, arc, phase: i * 0.7, sig: '' };
    });
  }

  updateWells(timeMs) {
    const full = WELL_CAPTURE_SECONDS * TICKS_PER_SECOND;
    this.world.wells.forEach((w, i) => {
      const v = this.wells[i];
      // Egasi bor quduq ishlaydi (shayin tebranadi)
      v.beam.rotation.z = w.owner ? Math.sin(timeMs / 600 + v.phase) * 0.28 : 0.05;
      const sig = `${w.owner}|${w.captureOwner}|${w.captureProgress}`;
      if (sig === v.sig) return;
      v.sig = sig;
      v.ring.material = flatMat(w.owner ? this.countryColor(w.owner) : COLORS.WELL_NEUTRAL, { transparent: true, opacity: 0.9 });
      v.arc.geometry.dispose();
      if (w.captureOwner && w.captureProgress > 0) {
        const p = Math.min(1, w.captureProgress / full);
        const g = new THREE.RingGeometry(1.02, 1.22, 32, 1, Math.PI / 2, -p * Math.PI * 2);
        g.rotateX(-Math.PI / 2);
        v.arc.geometry = g;
        v.arc.material = flatMat(this.countryColor(w.captureOwner), { transparent: true, opacity: 0.95 });
        v.arc.visible = true;
      } else {
        v.arc.geometry = new THREE.BufferGeometry();
        v.arc.visible = false;
      }
    });
  }

  /** Ta'minot uyumlari: quti kamaygan sari uyum kichrayadi. */
  updateSupplies() {
    for (const s of this.world.supplies ?? []) {
      const level = s.boxes <= 0 ? 0 : Math.ceil((SUPPLY_LEVELS * s.boxes) / SUPPLY.BOXES[s.kind]);
      const cur = this.supplies.get(s.id);
      if (cur && cur.level === level) continue;
      if (cur) {
        this.group.remove(cur.mesh);
        cur.mesh.geometry.dispose();
      }
      const mesh = new THREE.Mesh(M.supplyModel(s.w, s.h, level / SUPPLY_LEVELS, s.id * 17 + 3), vertexMat('supply'));
      mesh.position.set(s.tx + s.w / 2, 0, s.ty + s.h / 2);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.supplies.set(s.id, { mesh, level });
    }
  }

  update(_alpha, _delta) {
    const t = this.scene.time.now;
    this.updateWells(t);
    this.updateSupplies();
    if (t - (this.decorCheckAt ?? -1e9) > DECOR_CHECK_MS) {
      this.decorCheckAt = t;
      this.updateOutposts();
      this.hideCoveredDecor();
    }
    // Suv sekin oqadi
    this.waterNormal.offset.set((t / 60000) % 1, (t / 90000) % 1);
  }

  destroy() {
    this.s3.remove(this.group);
    for (const geo of this.postGeometries) geo.dispose();
    if (this.german) {
      for (const patch of this.ground.children) patch.geometry.dispose();
      this.groundMaterial.dispose();
    }
    this.groundTex.dispose();
    this.waterNormal.dispose();
  }
}
