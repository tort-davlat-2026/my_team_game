// materials.js — 3D materiallar va tuman (fog of war) shaderi (egasi: o'qituvchi, yadro ko'rinishi).
// Hamma dunyo materiallari tuman teksturasini o'qiydi: hali ko'rilmagan joy qora, ilgari ko'rilgan joy qorong'i.
// Teksturani Scene3D har tikda yangilaydi (world.vision). Kuzatuvchi rejimida tuman o'chiq.
import * as THREE from 'three';

/** Tuman uniform'lari — hamma materiallar uchun bitta (bir joyda yangilanadi). */
export const FOW = {
  tex: { value: null },
  on: { value: 0 },
  size: { value: new THREE.Vector2(1, 1) },
  color: { value: new THREE.Color(0x070a10) },
};

/**
 * Materialga tuman qo'shadi: fragment rangi tuman rangiga aralashadi (alfa — teksturadan, plitka bo'yicha silliq).
 * InstancedMesh ham qo'llab-quvvatlanadi.
 */
export function withFog(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uFowTex = FOW.tex;
    sh.uniforms.uFowOn = FOW.on;
    sh.uniforms.uFowSize = FOW.size;
    sh.uniforms.uFowColor = FOW.color;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFowXZ;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 fowW = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          fowW = instanceMatrix * fowW;
        #endif
        fowW = modelMatrix * fowW;
        vFowXZ = fowW.xz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vFowXZ;
        uniform sampler2D uFowTex;
        uniform float uFowOn;
        uniform vec2 uFowSize;
        uniform vec3 uFowColor;`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        if (uFowOn > 0.5) {
          vec2 fuv = vFowXZ / uFowSize;
          // Xarita tashqarisi chetdagi holatni oladi (o'rmon qop-qora bo'lib qolmasin)
          float fa = texture2D(uFowTex, clamp(fuv, vec2(0.0), vec2(1.0))).a;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uFowColor, fa);
        }`);
  };
  mat.customProgramCacheKey = () => 'fow';
  return mat;
}

const cache = new Map();

/** Umumiy material (kesh): vertex ranglari bilan — model rangi geometriyada (bitta material, kam chizish chaqiruvi). */
export function vertexMat(key = 'v', opts = {}) {
  if (cache.has(key)) return cache.get(key);
  const m = withFog(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.82, metalness: 0.12, flatShading: true, ...opts,
  }));
  if (key === 'de-site' || key === 'de-unit') {
    // One packed repeating surface per material: red and green encode the normal,
    // blue carries roughness, alpha carries the metal wear mask.
    const n = 128;
    const packed = new Uint8Array(n*n*4);
    for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
      const i=4*(y*n+x);
      const noise=((x*3877 ^ y*7393 ^ (x*y)*139) & 255)/255;
      const seam=x%64===0||y%32===0;
      packed[i]=128+(noise-0.5)*14+(x%64===0?19:0);
      packed[i+1]=128+(noise-0.5)*11+(y%32===0?21:0);
      packed[i+2]=seam?198:128+noise*73;
      packed[i+3]=seam?179:44+noise*47;
    }
    const surface = new THREE.DataTexture(packed,n,n);
    surface.wrapS=surface.wrapT=THREE.RepeatWrapping;
    surface.generateMipmaps=true;
    surface.minFilter=THREE.LinearMipmapLinearFilter;
    surface.magFilter=THREE.LinearFilter;
    surface.needsUpdate=true;
    m.addEventListener('dispose',()=>surface.dispose());
    const fog = m.onBeforeCompile;
    m.customProgramCacheKey = () => 'german-surface';
    m.onBeforeCompile = shader => {
      fog(shader);
      shader.uniforms.deSurface={value:surface};
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;\nuniform sampler2D deSurface;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec4 finishMap = texture2D(deSurface, vLocal.xz + vec2(0.37,1.0)*vLocal.y);
          vec3 grain = floor(vLocal * 96.0);
          float patina = fract(52.982 * fract(dot(grain, vec3(0.0671, 0.0058, 0.083))));
          diffuseColor.rgb *= (0.94 + 0.12 * patina) * (0.77 + 0.23 * smoothstep(0.0, 0.27, vLocal.y));
        `)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor,finishMap.b,0.47);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor,finishMap.a,0.52);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + vec3(finishMap.rg - 0.502, 0.0));');
    };
  }
  cache.set(key, m);
  return m;
}

/** Oddiy rangli material (kesh). */
export function colorMat(color, opts = {}) {
  const key = `c-${color}-${JSON.stringify(opts)}`;
  if (cache.has(key)) return cache.get(key);
  const m = withFog(new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, ...opts }));
  cache.set(key, m);
  return m;
}

/** Yorug'lik ta'sir qilmaydigan material (halqa, belgi). Tuman ostida ham. */
export function flatMat(color, opts = {}) {
  const key = `f-${color}-${JSON.stringify(opts)}`;
  if (cache.has(key)) return cache.get(key);
  const m = withFog(new THREE.MeshBasicMaterial({ color, ...opts }));
  cache.set(key, m);
  return m;
}

/** Keshdagi hamma materiallarni o'chirish (o'yin tugaganda). */
export function disposeMaterials() {
  for (const m of cache.values()) m.dispose();
  cache.clear();
}
