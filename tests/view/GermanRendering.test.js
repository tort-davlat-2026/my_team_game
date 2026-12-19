import { describe, it, expect } from 'vitest';
import { BUILDING_STATS, BUILDING_TYPES, UNIT_TYPES } from '../../src/sim/core/constants.js';
import { portraits, siteTypes, exhibitTypes } from '../../src/view/ui/germanCatalogue.js';
import germanyZona from '../../src/countries/germany/zona.js';
import { KIT3D } from '../../src/view/three/zonaKit.js';
import { commandLayout, placeOrders } from '../../src/view/ui/germanCommand.js';

describe('Germaniya • render',()=>{
  it('covers the roster without changing the command registry',()=>{
    expect(new Set(portraits).size).toBe(portraits.length);
    expect(portraits).toEqual(expect.arrayContaining([...UNIT_TYPES,...BUILDING_TYPES]));
    for(const id of exhibitTypes)expect([...UNIT_TYPES,...BUILDING_TYPES]).not.toContain(id);
  });
  it.each(portraits)('%s · both meshes fit the camera',type=>{
    for(const lod of ['hi','lo']){
      const s=BUILDING_STATS[type]??{w:4,h:4};
      const model=siteTypes.includes(type)?germanyZona.buildingModel3D(type,{w:s.w,h:s.h,lod},KIT3D):germanyZona.unitModel3D(type,{lod},KIT3D);
      expect(model.height).toBeGreaterThan(0);
      for(const part of [model.body??model.hull,model.turret,model.spin,...(model.legs??[]).map(l=>l.geo)].filter(Boolean)){
        const a=part.attributes;
        expect(a.position.count).toBeGreaterThan(30);
        expect(a.color.count).toBe(a.position.count);
        for(const attr of [a.position,a.normal,a.color])expect(attr.array.every(n=>Number.isFinite(n)&&Math.abs(n)<5)).toBe(true);
        expect(part.boundingSphere.radius).toBeLessThan(4);
        part.dispose();
      }
    }
  });
  it.each([[1280,720],[1366,768],[1920,1080],[2560,1440],[3840,2160]])('%i × %i · control bounds', (width,height)=>{
    const rect=commandLayout(width,height);
    expect(rect.h/height).toBeGreaterThanOrEqual(0.18);
    expect(rect.h/height).toBeLessThanOrEqual(0.22);
    for(const cols of [10,11])for(const n of [4,5]){
      const buttons=[
        ...Array.from({length:cols},(_,col)=>({row:0,col})),
        ...Array.from({length:10},(_,col)=>({row:1,col})),
        ...Array.from({length:4},(_,col)=>({row:3,col})),
        ...Array.from({length:n},(_,i)=>({row:3,col:4+7*i/n,span:7/n})),
        ...[0,1].map(row=>({kind:'tool',row})),
      ];
      placeOrders({buttons},width,height,cols);
      for(const [i,b] of buttons.entries()){
        expect(b.x>=rect.x&&b.y>=rect.y&&b.x+b.w<=width&&b.y+b.h<=height).toBe(true);
        expect(buttons.slice(i+1).some(a=>a.x<b.x+b.w&&a.y<b.y+b.h&&b.x<a.x+a.w&&b.y<a.y+a.h)).toBe(false);
      }
    }
  });
});
