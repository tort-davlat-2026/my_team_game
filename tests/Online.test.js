import { once } from 'node:events';
import { WebSocket } from 'ws';
import { expect, it } from 'vitest';
import { gameServer } from '../server.js';
import { COUNTRY_IDS, ONLINE, TICKS_PER_SECOND } from '../src/sim/core/constants.js';
import { Simulation } from '../src/sim/core/Simulation.js';
import { createAI } from '../src/countries/createAI.js';
import { EVENTS } from '../src/sim/core/Events.js';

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
    const orders = [
      { type: 'MOVE', unitIds: [2], x: 550, y: 550, append: true },
      { type: 'CAPTURE', unitIds: [2], wellId: 1 },
      { type: 'ENTER', unitIds: [2], ruinId: -1 },
      { type: 'BUY_POWER', power: 'special' },
      { type: 'USE_POWER', power: 'scout', x: 500, y: 600 },
      { type: 'PRODUCE', buildingId: hq.id, unitType: 'f22' },
      { type: 'LINE', unitIds: [2], x: 650, y: 650 },
      { type: 'SCATTER', unitIds: [2] },
      { type: 'ESCORT', unitIds: [2], targetId: 3 },
      { type: 'BOARD', unitIds: [2], targetId: 3 },
      { type: 'UNLOAD', targetId: 3 },
    ];
    for (const command of [{ type: 'USE_POWER', power: 'bad' }, ...orders]) {
      hostPlayer.send(JSON.stringify({ type: 'order', command }));
    }
    const received = [];
    while (received.length < orders.length) {
      const frame = await others[0].read('frame');
      if (frame.tick >= mark) received.push(...frame.orders.map(o => o.command));
    }
    expect(received).toEqual(orders);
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

it('two players can start early; empty seats are AI on server and clients alike', async () => {
  const server = gameServer();
  const clients = [];
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const host = '127.0.0.1:' + server.address().port;
  async function join(country, code) {
    const ws = new WebSocket('ws://' + host + '/match');
    clients.push(ws);
    const messages = ws.messages = [];
    ws.on('message', data => messages.push(JSON.parse(data.toString())));
    await once(ws, 'open');
    ws.send(JSON.stringify({ type: 'join', code, country }));
    ws.read = async type => {
      while (!messages.some(m => m.type === type)) await once(ws, 'message');
      return messages.splice(messages.findIndex(m => m.type === type), 1)[0];
    };
    return ws;
  }
  try {
    const first = await join('usa');
    const { code } = await first.read('seat');
    expect((await first.read('players')).min).toBe(ONLINE.MIN_PLAYERS);
    first.send(JSON.stringify({ type: 'begin' })); // yolg'iz — boshlanmaydi
    const second = await join('russia', code);
    await second.read('seat');
    expect(first.messages.some(m => m.type === 'start')).toBe(false);
    second.send(JSON.stringify({ type: 'begin' }));
    const starts = await Promise.all([first, second].map(ws => ws.read('start')));
    const humans = COUNTRY_IDS.filter(id => id === 'usa' || id === 'russia');
    for (const s of starts) expect(s.humans).toEqual(humans);
    const late = await join('germany', code);
    expect((await late.read('error')).message).toContain('AI');
    // Mijoz: issueCommand o'ralgan (onlayn Match kabi), AI esa baribir server bilan bir xil ishlashi kerak
    const build = withAI => new Simulation({ seed: starts[0].seed, controllers: Object.fromEntries(COUNTRY_IDS.map(id =>
      [id, withAI && !humans.includes(id) ? createAI(id, ONLINE.AI_DIFFICULTY) : null])) });
    const sim = build(true);
    const enqueue = sim.issueCommand.bind(sim);
    sim.issueCommand = () => false;
    sim.events.on(EVENTS.CHECKSUM, ({ tick, checksum }) => first.send(JSON.stringify({ type: 'checksum', tick, value: checksum })));
    const mark = 2 * ONLINE.CHECKSUM_SECONDS * TICKS_PER_SECOND;
    const period = ONLINE.CHECKSUM_SECONDS * TICKS_PER_SECOND;
    while (sim.tick < mark + period) {
      const f = await first.read('frame');
      expect(f.tick).toBe(sim.tick);
      for (const order of f.orders) enqueue(order.id, order.command);
      sim.step();
    }
    expect(first.messages.some(m => m.type === 'desync')).toBe(false);
    const idle = build(false);
    while (idle.tick < sim.tick) idle.step();
    expect(idle.world.checksum()).not.toBe(sim.world.checksum()); // AI haqiqatan o'ynadi
  } finally {
    for (const socket of clients) socket.terminate();
    server.close();
    await once(server, 'close');
  }
}, 30000);
