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
