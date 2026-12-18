// Three.js WebGL 2 talab qiladi. 2D rejimida 3D modullarni yuklamaymiz.
export async function loadRenderers(view2d, load = () => import('./three/renderers.js')) {
  if (view2d) return null;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return null;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return await load();
  } catch (error) {
    console.warn('3D yuklanmadi', error);
    return null;
  }
}
