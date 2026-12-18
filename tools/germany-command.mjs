import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { buildingModel, unitModel } from '../src/view/three/models.js';
import { BUILDING_STATS, BUILDING_TYPES, UNIT_TYPES } from '../src/sim/core/constants.js';
import { DEFAULT_SKINS } from '../src/view/media/library.js';
import { COUNTRIES } from '../src/countries/index.js';
import { facade } from '../src/view/architecture.js';

// Orthographic thumbnail rasterizer. Bake once, no extra WebGL context during play.
const types = [...BUILDING_TYPES, ...UNIT_TYPES];
const W = 160, H = 104, width = W * 6, height = H * Math.ceil(types.length / 6);
const stride = width * 4 + 1;
const pixels = Buffer.alloc(stride * height);
const { zona } = COUNTRIES.germany;
const skin = DEFAULT_SKINS.germany;
const colors = { camo: 0x657264, team: 0xc72421 };
function render(type, index) {
  const s = BUILDING_STATS[type];
  const m = s ? buildingModel(type, skin.buildings[type], s.w, s.h, {
    ...colors, architecture: facade('germany', zona, type), detail: zona.detail3D?.[type],
  }) : unitModel(type, skin.units[type] ?? 'standart', { ...colors, detail: zona.vehicleDetail3D });
  const triangles = [];
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const [geo, offset = [0,0,0]] of [[m.body ?? m.hull], [m.turret,m.pivot], [m.spin,m.spinPos]]) {
    if (!geo) continue;
    const { position: p, color: c } = geo.attributes;
    function vertex(i) {
      const j = geo.index ? geo.index.getX(i) : i;
      const x = p.getX(j) + offset[0], y = p.getY(j) + offset[1], z = p.getZ(j) + offset[2];
      const u = 0.8*x - 0.6*z, v = 0.36*x + 0.48*z - 0.8*y;
      left = Math.min(left,u); top = Math.min(top,v);
      right = Math.max(right,u); bottom = Math.max(bottom,v);
      return { x:u, y:v, z:0.48*x + 0.64*z + 0.6*y, rgb:[c.getX(j),c.getY(j),c.getZ(j)] };
    }
    for (let i=0; i<(geo.index?.count ?? p.count); i+=3) triangles.push([vertex(i),vertex(i+1),vertex(i+2)]);
  }
  const scale = Math.min((W-10)/(right-left),(H-8)/(bottom-top));
  const depth = new Float32Array(W*H).fill(-Infinity);
  for (const tri of triangles) {
    for (const p of tri) {
      p.x = (p.x-(left+right)/2)*scale + W/2;
      p.y = (p.y-(top+bottom)/2)*scale + H/2;
      p.z *= scale;
    }
    const [a,b,c] = tri;
    const dx=b.x-a.x, dy=b.y-a.y, dz=b.z-a.z, ex=c.x-a.x, ey=c.y-a.y, ez=c.z-a.z;
    const det=dx*ey-dy*ex;
    if (Math.abs(det)<0.001) continue;
    const nx=dy*ez-dz*ey, ny=dz*ex-dx*ez;
    const light=0.44+Math.max(0,Math.sign(det)*(-0.45*nx-0.75*ny+0.52*det)/Math.hypot(nx,ny,det));
    const rgb=a.rgb.map(v=>Math.min(255,Math.round(275*Math.sqrt(v*light))));
    for (let y=Math.ceil(Math.min(a.y,b.y,c.y));y<=Math.max(a.y,b.y,c.y);y++) {
      for (let x=Math.ceil(Math.min(a.x,b.x,c.x));x<=Math.max(a.x,b.x,c.x);x++) {
        const u=((x-a.x)*ey-(y-a.y)*ex)/det, v=(dx*(y-a.y)-dy*(x-a.x))/det;
        if (u<0 || v<0 || u+v>1) continue;
        const z=a.z+u*dz+v*ez;
        if (z<=depth[y*W+x]) continue;
        depth[y*W+x]=z;
        const i=(Math.floor(index/6)*H+y)*stride+1+(index%6*W+x)*4;
        pixels.set([...rgb,255],i);
      }
    }
  }
}
types.forEach(render);
function uint(n) {
  const b=Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(name,data) {
  const body=Buffer.concat([Buffer.from(name),data]);
  return Buffer.concat([uint(data.length),body,uint(crc32(body))]);
}
writeFileSync('public/media/germany-command.png',Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([uint(width),uint(height),Buffer.from([8,6,0,0,0])])),
  chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0)),
]));
