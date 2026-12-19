import { Buffer } from 'node:buffer';
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { germanBuilding } from '../src/countries/germany/binolar3d.js';
import { germanUnit as germanUnitWithKit } from '../src/countries/germany/texnika3d.js';
import { KIT3D } from '../src/view/three/zonaKit.js';
import { BUILDING_STATS, UNIT_TYPES } from '../src/sim/core/constants.js';
import { portraits as types, FRAME_W, FRAME_H, COLS } from '../src/view/ui/germanCatalogue.js';

// Rasterize the same meshes as the battlefield at 4 samples per output pixel.
function bake(file, frameW, frameH, cols, list, angles) {
const W=frameW*2,H=frameH*2,width=frameW*cols,height=frameH*Math.ceil(list.length*angles/cols);
const stride = width*4+1;
const pixels = Buffer.alloc(stride*height);
function render(type, index, m, angle) {
  const sn=Math.sin(angle),cs=Math.cos(angle);
  const samples = Buffer.alloc(W*H*4);
  const triangles = [];
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const [geo, offset = [0,0,0]] of [[m.body ?? m.hull], [m.turret,m.pivot], [m.spin,m.spinPos],...(m.legs??[]).map(l=>[l.geo,l.pivot])]) {
    if (!geo) continue;
    const { position: p, color: c } = geo.attributes;
    function vertex(i) {
      const j = geo.index ? geo.index.getX(i) : i;
      const x = p.getX(j) + offset[0], y = p.getY(j) + offset[1], z = p.getZ(j) + offset[2];
      const a=x*cs-z*sn,d=x*sn+z*cs;
      const u = 0.8*a - 0.6*d, v = 0.36*a + 0.48*d - 0.8*y;
      left = Math.min(left,u); top = Math.min(top,v);
      right = Math.max(right,u); bottom = Math.max(bottom,v);
      return { x:u, y:v, z:0.48*a + 0.64*d + 0.6*y, rgb:[c.getX(j),c.getY(j),c.getZ(j)] };
    }
    for (let i=0; i<(geo.index?.count ?? p.count); i+=3) triangles.push([vertex(i),vertex(i+1),vertex(i+2)]);
  }
  if (![left,top,right,bottom].every(n=>Number.isFinite(n)&&Math.abs(n)<8)) throw Error(type);
  const scale = angles===1 ? Math.min((W-30)/(right-left),(H-22)/(bottom-top))
    : Math.min(W,H)*0.458 / Math.max(0.34,m.hull.boundingSphere.radius);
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
    const light=0.53+Math.max(0,Math.sign(det)*(-0.45*nx-0.75*ny+0.52*det)/Math.hypot(nx,ny,det));
    const rgb=a.rgb.map(v=>Math.min(255,Math.round(288*Math.pow(v*light,0.48))));
    for (let y=Math.ceil(Math.min(a.y,b.y,c.y));y<=Math.max(a.y,b.y,c.y);y++) {
      for (let x=Math.ceil(Math.min(a.x,b.x,c.x));x<=Math.max(a.x,b.x,c.x);x++) {
        const u=((x-a.x)*ey-(y-a.y)*ex)/det, v=(dx*(y-a.y)-dy*(x-a.x))/det;
        if (x<0||x>=W||y<0||y>=H) continue;
        if (u<0 || v<0 || u+v>1) continue;
        const z=a.z+u*dz+v*ez;
        if (z<=depth[y*W+x]) continue;
        depth[y*W+x]=z;
        samples.set([...rgb,255],(y*W+x)*4);
      }
    }
  }
  for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){
    const i=(Math.floor(index/cols)*frameH+y/2)*stride+1+(index%cols*frameW+x/2)*4;
    const k=(y*W+x)*4;
    const offsets=[k,k+4,k+W*4,k+W*4+4];
    const n=offsets.reduce((a,j)=>a+Number(samples[j+3]>0),0);
    if(!n)continue;
    for(let c=0;c<3;c++)pixels[i+c]=Math.round(offsets.reduce((a,j)=>a+samples[j+c],0)/n);
    pixels[i+3]=Math.round(255*n/4);
  }
}
list.forEach((type,i)=>{
  const s = BUILDING_STATS[type] ?? (type==='superweapon'?{w:4,h:4}:null);
  const m = s ? germanBuilding(KIT3D,type,s.w,s.h) : germanUnitWithKit(KIT3D,type);
  for(let j=0;j<angles;j++)render(type,i*angles+j,m,angles===1?0:2*Math.PI*j/angles-Math.atan2(0.6,0.8));
});
function uint(n) {
  const b=Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(name,data) {
  const body=Buffer.concat([Buffer.from(name),data]);
  return Buffer.concat([uint(data.length),body,uint(crc32(body))]);
}
writeFileSync('public/media/'+file+'.png',Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([uint(width),uint(height),Buffer.from([8,6,0,0,0])])),
  chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0)),
]));
}
bake('germany-command',FRAME_W,FRAME_H,COLS,types,1);
bake('germany-directions',112,96,16,UNIT_TYPES,16);
