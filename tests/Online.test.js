import { once } from 'node:events';
import { WebSocket } from 'ws';
import { expect, it } from 'vitest';
import { gameServer } from '../server.js';
import { COUNTRY_IDS, ONLINE, TICKS_PER_SECOND } from '../src/sim/core/constants.js';
import { Simulation } from '../src/sim/core/Simulation.js';

it('five seats, shared command order, isolation and token-based recovery', async () => {
  const server = gameServer();
  const clients = [];
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const host = '127.0.0.1:' + server.address().port;
  async function join(country, code, token) {
    const ws = new WebSocket('ws://' + host + '/match');
    clients.push(ws);
    const messages = [];
    ws.on('message', data => messages.push(JSON.parse(data.toString())));
    await once(ws, 'open');
    ws.send(JSON.stringify({ type: 'join', code, country, token }));
    ws.read = async type => {
      while (!messages.some(m => m.type === type)) await once(ws, 'message');
      return messages.splice(messages.findIndex(m => m.type === type), 1)[0];
    };
    return ws;
  }
  try {
    expect(await (await fetch('http://' + host + '/healthz')).text()).toBe('ok');
    expect((await fetch('http://' + host + '/server.js')).status).toBe(404);
    const hostPlayer = await join('usa');
    const { code, token } = await hostPlayer.read('seat');
    const duplicate = await join('usa', code);
    expect((await duplicate.read('error')).message).toContain('band');
    const others = await Promise.all(COUNTRY_IDS.slice(1).map(id => join(id, code)));
    const team = [hostPlayer, ...others];
    expect(team).toHaveLength(5);
    const starts = await Promise.all(team.map(ws => ws.read('start')));
    expect(new Set(starts.map(m => m.seed)).size).toBe(1);
    const sims = starts.map(m => new Simulation({ seed: m.seed }));
    const hq = sims[0].world.buildingsOf('usa').find(b => b.type === 'hq');
    hostPlayer.send(JSON.stringify({ type: 'order', id: 'russia', command: { type: 'PRODUCE', buildingId: hq.id, unitType: 'builder' } }));
    const frames = await Promise.all(team.map(async (ws, i) => {
      const sim = sims[i];
      for (;;) {
        const f = await ws.read('frame');
        expect(f.tick).toBe(sim.tick);
        for (const order of f.orders) sim.issueCommand(order.id, order.command);
        sim.step();
        if (f.orders.length) return f;
      }
    }));
    for (const f of frames) expect(f).toEqual(frames[0]);
    expect(frames[0].orders[0].id).toBe('usa');
    for (const sim of sims) expect(sim.world.entities.get(hq.id).queue).toEqual(['builder']);
    // Nazorat yig'indisi (R-2): to'g'ri qiymatga javob yo'q, noto'g'risiga 'desync'
    const period = ONLINE.CHECKSUM_SECONDS * TICKS_PER_SECOND;
    const mark = Math.ceil((sims[0].tick + 1) / period) * period;
    while (sims[0].tick < mark) {
      const f = await hostPlayer.read('frame');
      for (const order of f.orders) sims[0].issueCommand(order.id, order.command);
      sims[0].step();
    }
    hostPlayer.send(JSON.stringify({ type: 'checksum', tick: mark, value: sims[0].world.checksum() }));
    hostPlayer.send(JSON.stringify({ type: 'checksum', tick: mark, value: 12345 }));
    expect((await hostPlayer.read('desync')).tick).toBe(mark);
    hostPlayer.close();
    await once(hostPlayer, 'close');
    const resume = await join('usa', code, token);
    expect((await resume.read('start')).seed).toBe(starts[0].seed);
    expect((await resume.read('history')).frames).toContainEqual(frames[0]);
    expect((await resume.read('sync')).tick).toBeGreaterThan(frames[0].tick);
  } finally {
    for (const socket of clients) socket.terminate();
    server.close();
    await once(server, 'close');
  }
}, 20000);
