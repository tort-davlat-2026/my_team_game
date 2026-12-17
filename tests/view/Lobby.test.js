import { afterEach, expect, it, vi } from 'vitest';
import { lobby } from '../../src/view/Online.js';

afterEach(() => vi.unstubAllGlobals());

function open(country) {
  const fields = {};
  const get = key => fields[key] ??= { add: vi.fn(), hidden: false };
  const box = { querySelector: get, showModal: vi.fn(), remove: vi.fn() };
  vi.stubGlobal('document', { querySelector: () => null, createElement: () => box, body: { append: vi.fn() } });
  vi.stubGlobal('Option', class {});
  vi.stubGlobal('location', new URL('https://example.org/'));
  vi.stubGlobal('history', { replaceState: vi.fn() });
  vi.stubGlobal('sessionStorage', { getItem: () => null });
  const send = vi.fn();
  const socket = { send };
  vi.stubGlobal('WebSocket', class { constructor() { return socket; } });
  const scene = { events: { once: vi.fn(), off: vi.fn() }, start: vi.fn() };
  lobby(scene, country);
  expect(get('select').value).toBe(country);
  expect(scene.start).not.toHaveBeenCalled();
  expect(socket.onopen).toBeUndefined();
  return { get, scene, socket };
}

it('country selection waits for an explicit solo choice', () => {
  const { get, scene } = open('germany');
  get('.solo').onclick();
  expect(scene.start).toHaveBeenCalledWith({ mode: 'play', countryId: 'germany' });
});

it.each(['', 'acbd0123'])('opening or joining a room waits for the server: %s', code => {
  const { get, scene, socket } = open('usa');
  get('input').value = code;
  get('input').oninput();
  expect(get('.join').disabled).toBe(!code);
  if (code) get('form').onsubmit({ preventDefault: vi.fn() });
  else get('.create').onclick();
  socket.onopen();
  expect(JSON.parse(socket.send.mock.calls[0][0])).toMatchObject({ country: 'usa', code: code.toUpperCase() });
  expect(scene.start).not.toHaveBeenCalled();
  socket.onmessage({ data: JSON.stringify({ type: 'start', seed: 123 }) });
  expect(scene.start).toHaveBeenCalledTimes(1);
});
