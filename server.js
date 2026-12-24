import { createServer } from 'node:http';
import { createReadStream, stat } from 'node:fs';
import { resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, randomInt } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { Simulation } from './src/sim/core/Simulation.js';
import { COUNTRY_IDS, ONLINE, TICK_MS, UNIT_CAP, GENERAL_POWERS, UNIT_TYPES } from './src/sim/core/constants.js';
import { createAI } from './src/countries/createAI.js';
import { COMMANDS } from './src/sim/core/Commands.js';
import { EVENTS } from './src/sim/core/Events.js';

/** Serverda saqlanadigan oxirgi nazorat yig'indilari soni (R-2). */
const CHECKSUM_KEEP = 40;

const root = fileURLToPath(new URL('./dist/', import.meta.url));
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.json': 'application/json', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
function serve(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
  if (req.url === '/healthz') return res.end('ok');
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { return res.writeHead(400).end(); }
  const file = resolve(root, path === '/' ? 'index.html' : '.' + path);
  if (!file.startsWith(root) || path.includes('\\') || path.includes('\0') || path.includes('..' + sep)) return res.writeHead(404).end();
  stat(file, (err, info) => {
    if (err || !info.isFile()) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream',
      'Content-Length': info.size, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).on('error', () => res.destroy()).pipe(res);
  });
}

const actions = new Set(Object.values(COMMANDS));
function cleanCommand(c) {
  if (!actions.has(c?.type)) return null;
  const cmd = { type: c.type };
  for (const key of ['x', 'y', 'tx', 'ty', 'targetId', 'wellId', 'ruinId', 'buildingId', 'builderId', 'index']) {
    if (Number.isFinite(c[key])) cmd[key] = c[key];
  }
  if (c.type === COMMANDS.MOVE && c.append === true) cmd.append = true;
  if (c.type === COMMANDS.BUY_POWER || (c.type === COMMANDS.USE_POWER && c.power !== undefined)) {
    if (typeof c.power !== 'string' || !Object.hasOwn(GENERAL_POWERS, c.power)) return null;
    cmd.power = c.power;
  }
  if (c.type === COMMANDS.PRODUCE) {
    if (!UNIT_TYPES.includes(c.unitType)) return null;
    cmd.unitType = c.unitType;
  }
  for (const key of ['buildingType', 'upgrade']) {
    if (typeof c[key] === 'string' && /^[a-zA-Z]{1,25}$/.test(c[key])) cmd[key] = c[key];
  }
  if (Array.isArray(c.unitIds)) cmd.unitIds = [...new Set(c.unitIds.filter(Number.isSafeInteger))].slice(0, UNIT_CAP);
  return cmd;
}

export function gameServer() {
  const server = createServer(serve);
  const rooms = new Map();
  const sockets = new WebSocketServer({ server, path: '/match', maxPayload: 8192,
    verifyClient: ({ origin, req }) => {
      try { if (!origin) return true; const u = new URL(origin); return u.host === (req.headers['x-forwarded-host'] || req.headers.host) && (u.protocol === 'https:' ? 'https' : 'http') === (req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim(); } catch { return false; }
    } });
  function send(ws, data) {
    if (ws?.readyState !== WebSocket.OPEN) return;
    if (ws.bufferedAmount > 4_000_000) return ws.terminate();
    ws.send(JSON.stringify(data));
  }
  function broadcast(room, msg) {
    for (const seat of room.players.values()) send(seat.ws, msg);
  }
  function presence(room) {
    const online = [...room.players].filter(([, seat]) => seat.ws).map(([id]) => id);
    if (!online.length) room.emptySince = Date.now();
    broadcast(room, { type: 'players', online, code: room.code, min: ONLINE.MIN_PLAYERS });
    if (!room.sim && online.length === COUNTRY_IDS.length) begin(room);
  }
  /** O'yinni boshlash: xonadagilar — odam, bo'sh davlatlar — AI (mijozlar `start.humans` bo'yicha xuddi shunday quradi). */
  function begin(room) {
    room.humans = COUNTRY_IDS.filter(id => room.players.get(id)?.ws);
    const controllers = {};
    for (const id of COUNTRY_IDS) controllers[id] = room.humans.includes(id) ? null : createAI(id, ONLINE.AI_DIFFICULTY);
    room.sim = new Simulation({ seed: room.seed, controllers });
    // Nazorat yig'indisi (R-2): server o'zinikini saqlaydi, o'yinchiniki bilan solishtiradi — mos kelmasa 'desync'
    room.checksums = new Map();
    room.sim.events.on(EVENTS.CHECKSUM, ({ tick, checksum }) => {
      room.checksums.set(tick, checksum);
      if (room.checksums.size > CHECKSUM_KEEP) room.checksums.delete(room.checksums.keys().next().value);
      for (const seat of room.players.values()) {
        const mine = seat.checksums?.get(tick);
        if (mine !== undefined && mine !== checksum) send(seat.ws, { type: 'desync', tick });
        seat.checksums?.delete(tick);
      }
    });
    broadcast(room, { type: 'start', seed: room.seed, humans: room.humans });
  }
  sockets.on('connection', ws => {
    let room, seat, id;
    let count = 0;
    let since = Date.now();
    const joinTimeout = setTimeout(() => { if (!seat) ws.close(4002); }, 60000);
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => ws.terminate());
    const reject = message => send(ws, { type: 'error', message });
    ws.on('message', raw => {
      if (Date.now() - since > 1000) { count = 0; since = Date.now(); }
      if (++count > 32) return ws.close(1008);
      let m;
      try { m = JSON.parse(raw.toString()); } catch { return reject('JSON xato'); }
      if (!seat) {
        if (m?.type !== 'join' || !COUNTRY_IDS.includes(m.country)) return reject('Davlatni tanlang');
        id = m.country;
        if (!m.code) {
          if (rooms.size >= 32) return reject('Server band');
          let code;
          do { code = randomBytes(4).toString('hex').toUpperCase(); } while (rooms.has(code));
          rooms.set(code, { code, players: new Map(), seed: randomInt(1, 1000000), frames: [], pending: [], created: Date.now() });
          m.code = code;
        }
        room = rooms.get(m.code);
        if (!room || room.sim?.isOver) return reject('Xona topilmadi yoki yakunlandi');
        const existing = room.players.get(id);
        if (existing && existing.token !== m.token) return reject('Bu davlat band. Boshqasini tanlang');
        if (room.sim && !existing) return reject('O\'yin boshlangan: bu davlatni AI boshqaradi');
        seat = existing ?? { token: randomBytes(24).toString('hex') };
        const previous = seat.ws;
        seat.ws = ws;
        previous?.close(4001);
        room.players.set(id, seat);
        send(ws, { type: 'seat', token: seat.token, code: room.code, country: id });
        if (room.sim) {
          send(ws, { type: 'start', seed: room.seed, humans: room.humans });
          const from = Number.isSafeInteger(m.from) ? Math.max(0, m.from) : 0;
          const history = room.frames.filter(f => f.tick >= from);
          for (let i = 0; i < history.length; i += 64) send(ws, { type: 'history', frames: history.slice(i, i + 64) });
          send(ws, { type: 'sync', tick: room.sim.tick });
        }
        presence(room);
        return;
      }
      if (seat.ws !== ws) return;
      if (m?.type === 'begin') {
        if (!room.sim && [...room.players.values()].filter(p => p.ws).length >= ONLINE.MIN_PLAYERS) begin(room);
        return;
      }
      if (!room.sim || room.sim.isOver) return;
      if (m?.type === 'checksum') {
        if (!Number.isInteger(m.tick) || typeof m.value !== 'number') return;
        const own = room.checksums.get(m.tick);
        if (own !== undefined) { if (own !== m.value) send(ws, { type: 'desync', tick: m.tick }); return; }
        seat.checksums ??= new Map(); // server hali bu tikka yetmagan — keyin solishtiriladi
        seat.checksums.set(m.tick, m.value);
        if (seat.checksums.size > CHECKSUM_KEEP) seat.checksums.delete(seat.checksums.keys().next().value);
        return;
      }
      if (m?.type !== 'order') return;
      const command = cleanCommand(m.command);
      if (command && room.pending.length < 50) room.pending.push({ id, command });
    });
    ws.on('close', () => {
      clearTimeout(joinTimeout);
      if (seat?.ws !== ws) return;
      seat.ws = null;
      if (!room.sim) room.players.delete(id);
      if (room.players.size === 0) rooms.delete(room.code);
      else presence(room);
    });
  });
  const heartbeat = setInterval(() => {
    for (const ws of sockets.clients) {
      if (!ws.alive) ws.terminate();
      else { ws.alive = false; ws.ping(); }
    }
  }, 20000);
  const timer = setInterval(() => {
    for (const room of rooms.values()) {
      const sim = room.sim;
      if (!sim && !room.players.size) continue;
      const empty = ![...room.players.values()].some(p => p.ws);
      if ((!sim && Date.now() - room.created > 900000) || (empty && Date.now() - room.emptySince > 120000)
          || (room.finished && Date.now() - room.finished > 30000)) {
        rooms.delete(room.code);
        for (const p of room.players.values()) p.ws?.close(4002);
        continue;
      }
      if (!sim || sim.isOver || empty) continue;
      const frame = { type: 'frame', tick: sim.tick, orders: room.pending };
      room.pending = [];
      for (const { id, command } of frame.orders) sim.issueCommand(id, command);
      sim.step();
      if (frame.orders.length) {
        room.frames.push(frame);
        while (room.frames.length > 3000) room.frames.shift();
      }
      broadcast(room, frame);
      if (sim.isOver) room.finished = Date.now();
    }
  }, TICK_MS);
  server.on('close', () => { clearInterval(timer); clearInterval(heartbeat); sockets.close(); });
  return server;
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  gameServer().listen(Number(process.env.PORT || 3000), '0.0.0.0');
}
