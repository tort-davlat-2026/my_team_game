import { afterEach, expect, it, vi } from 'vitest';
import { loadRenderers } from '../../src/view/loadRenderers.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mockCanvas(gl) {
  const getContext = vi.fn(type => type === 'webgl2' ? gl : {});
  vi.stubGlobal('document', { createElement: () => ({ getContext }) });
  return getContext;
}

it('skips WebGL and the 3D download for explicit 2D', async () => {
  const probe = mockCanvas(null);
  const load = vi.fn();
  expect(await loadRenderers(true, load)).toBeNull();
  expect(probe).not.toHaveBeenCalled();
  expect(load).not.toHaveBeenCalled();
});

it('uses 2D on WebGL 1 devices', async () => {
  mockCanvas(null);
  const load = vi.fn();
  expect(await loadRenderers(false, load)).toBeNull();
  expect(load).not.toHaveBeenCalled();
});

it('releases the probe and loads the 3D module on WebGL 2', async () => {
  const loseContext = vi.fn();
  mockCanvas({ getExtension: () => ({ loseContext }) });
  const module = {};
  expect(await loadRenderers(false, async () => module)).toBe(module);
  expect(loseContext).toHaveBeenCalledOnce();
});

it('falls back to 2D if the 3D download fails', async () => {
  mockCanvas({ getExtension: () => null });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  expect(await loadRenderers(false, async () => { throw new Error('offline'); })).toBeNull();
});
