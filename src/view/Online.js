import { COUNTRY_IDS, ONLINE, TICK_MS } from '../sim/core/constants.js';
import { EVENTS } from '../sim/core/Events.js';
import { COUNTRIES } from '../countries/index.js';

function clearRoomLink() {
  const link = new URL(location.href);
  link.searchParams.delete('room');
  history.replaceState(null, '', link);
}

export class Match {
  constructor(code, country, notify) {
    this.code = code;
    this.country = country;
    this.notify = notify;
    this.frames = new Map();
    this.commands = [];
    this.until = 0;
    this.status = 'Ulanmoqda…';
    this.connect();
  }

  connect() {
    const url = new URL('/match', location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = this.ws = new WebSocket(url);
    ws.onopen = () => ws.send(JSON.stringify({ type: 'join', code: this.code, country: this.country,
      token: this.token, from: this.sim?.tick ?? 0 }));
    ws.onmessage = event => {
      if (this.closed) return;
      const m = JSON.parse(event.data);
      if (m.type === 'seat') {
        this.code = m.code;
        const link = new URL(location.href);
        link.searchParams.set('room', m.code);
        history.replaceState(null, '', link);
        this.token = m.token;
      }
      if (m.type === 'players') {
        this.status = this.code + ' · ' + m.online.length + '/' + COUNTRY_IDS.length;
        this.notify(m);
      }
      if (m.type === 'start' && !this.started) {
        this.started = true;
        this.humans = m.humans ?? COUNTRY_IDS; // qolgan davlatlarni AI boshqaradi
        this.notify(m);
      }
      if (m.type === 'frame') {
        if (m.orders.length) { this.frames.set(m.tick, m.orders); this.commands.push(m.tick); }
        this.until = m.tick + 1;
      }
      if (m.type === 'history') for (const f of m.frames) { this.frames.set(f.tick, f.orders); if (f.orders.length) this.commands.push(f.tick); }
      if (m.type === 'sync') this.until = m.tick;
      if (m.type === 'desync') { // server bilan holat mos emas (R-2) — o'yinchiga ko'rsatiladi, o'yin davom etadi
        this.desyncTick = m.tick;
        this.status = 'Sinxron buzildi (tik ' + m.tick + ')';
        this.notify(m);
      }
      if (m.type === 'error') { this.notify({ type: 'error', message: m.message }); this.fail(m.message); }
    };
    ws.onclose = e => {
      if (this.closed) return;
      if (e.code === 4001 || e.code === 4002 || !this.code || !this.started) {
        this.fail(e.code === 4001 ? 'Boshqa oynada davom etmoqda' : 'Xona yopildi yoki server mavjud emas');
      } else {
        this.status = 'Qayta ulanmoqda…';
        this.retry = setTimeout(() => this.connect(), 1500);
      }
    };
  }

  /** Xonada ONLINE.MIN_PLAYERS va undan ko'p o'yinchi bo'lsa — o'yinni hozir boshlash (bo'sh davlatlar AI). */
  begin() {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ type: 'begin' }));
  }

  fail(message) {
    this.close();
    this.status = message;
    this.notify({ type: 'error', message });
  }

  attach(sim) {
    this.sim = sim;
    // Har ONLINE.CHECKSUM_SECONDS da holat yig'indisi serverga (R-2); server solishtirib, mos kelmasa 'desync' yuboradi
    sim.events.on(EVENTS.CHECKSUM, ({ tick, checksum }) => {
      if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ type: 'checksum', tick, value: checksum }));
    });
    this.enqueue = sim.issueCommand.bind(sim);
    sim.issueCommand = (id, command) => {
      if (id !== this.country || this.ws.readyState !== WebSocket.OPEN || this.until - sim.tick > 5) return false;
      this.ws.send(JSON.stringify({ type: 'order', command }));
      return true;
    };
  }

  update(elapsed, delta) {
    const sim = this.sim;
    const start = performance.now();
    while (sim.tick < this.until && !sim.isOver && performance.now() - start < 12) {
      for (const { id, command } of this.frames.get(sim.tick) ?? []) this.enqueue(id, command);
      this.frames.delete(sim.tick);
      this.commands = this.commands.filter(tick => tick >= sim.tick);
      sim.step();
      elapsed = 0;
    }
    if (this.commands.length > 0 && this.commands[0] > sim.tick) return 0;
    return Math.min(TICK_MS, elapsed + delta);
  }

  close() {
    if (this.started) clearRoomLink();
    this.closed = true;
    clearTimeout(this.retry);
    this.ws.close();
  }
}

export function lobby(scene, countryId = null) {
  if (document.querySelector('.lobby')) return;
  const box = document.createElement('dialog');
  box.className = 'lobby';
  box.innerHTML = `<small>2–5 JAMOA · ONLAYN</small><h2>O‘yin rejimini tanlang</h2>
    <form><label>Davlatingiz<select></select></label>
    <button class="create" type="button">Yangi xona yaratish</button>
    <label>Xona kodi<input autocomplete="off" maxlength="8" placeholder="8 belgili kodni kiriting"></label>
    <button class="join" type="submit" disabled>Kod bilan kirish</button>
    <button class="solo" type="button">Yakka o‘ynash · AI bilan</button></form>
    <p role="status"></p><button class="begin" type="button" hidden>Hozir boshlash</button><button class="copy" hidden>Taklif havolasini nusxalash</button>
    <ul></ul><button class="back">Orqaga</button>`;
  document.body.append(box);
  const pick = q => box.querySelector(q);
  const form = pick('form');
  const info = pick('p');
  const code = pick('input');
  const select = pick('select');
  const copy = pick('.copy');
  const begin = pick('.begin');
  begin.onclick = () => match?.begin();
  for (const id of COUNTRY_IDS) select.add(new Option(COUNTRIES[id].config.name, id));
  code.value = new URLSearchParams(location.search).get('room') ?? '';
  let previous = null;
  try { previous = COUNTRY_IDS.find(id => sessionStorage.getItem('seat:' + code.value + id)); } catch { /* private storage */ }
  if (countryId || previous) select.value = countryId || previous;
  const solo = pick('.solo');
  solo.hidden = !countryId;
  code.oninput = () => {
    const filled = Boolean(code.value.trim());
    pick('.join').disabled = !filled;
    pick('.create').hidden = filled;
    solo.hidden = !countryId || filled;
  };
  code.oninput();
  let match;
  function connect(key) {
    if (form.hidden) return;
    if (key && !/^[0-9A-F]{8}$/.test(key)) { info.textContent = '8 belgili xona kodini kiriting'; return; }
    form.hidden = true;
    info.textContent = 'Ulanmoqda…';
    match = new Match(key, select.value, m => {
      if (m.type === 'error') {
        if (match.started) return;
        info.textContent = m.message.includes('band') ? 'Bu davlatni boshqa o‘yinchi olgan. Boshqa davlatni tanlang.' : m.message.includes('topilmadi') ? 'Xona kodi noto‘g‘ri yoki o‘yin tugagan.' : m.message.includes('server') ? 'Xona band. Keyinroq urinib ko‘ring.' : m.message;
        form.hidden = false;
        copy.hidden = true;
        begin.hidden = true;
        pick('ul').replaceChildren();
      }
      if (m.type === 'players' && box.isConnected) {
        pick('h2').textContent = 'Xona kodi · ' + m.code;
        const min = m.min ?? ONLINE.MIN_PLAYERS;
        info.textContent = m.online.length + '/' + COUNTRY_IDS.length + (m.online.length >= min
          ? '. «Hozir boshlash»ni bosing — bo‘sh davlatlarni AI boshqaradi. Hamma kirsa, o‘zi boshlanadi.'
          : '. Kamida ' + min + ' jamoa kirsa, boshlash mumkin.');
        begin.hidden = m.online.length < min;
        copy.hidden = false;
        copy.onclick = async () => {
          const link = new URL(location.href);
          link.search = '?room=' + m.code;
          try { await navigator.clipboard.writeText(link.href); copy.textContent = 'Nusxalandi'; }
          catch { info.textContent = link.href; }
        };
        pick('ul').replaceChildren(...COUNTRY_IDS.map(id => {
          const item = document.createElement('li');
          item.textContent = COUNTRIES[id].config.name + (id === match.country ? ' · Siz' : m.online.includes(id) ? ' · Tayyor' : ' · Kutilmoqda (yo‘q bo‘lsa AI)');
          item.style.color = m.online.includes(id) ? '#9adeab' : '#bac5cd';
          return item;
        }));
      }
      if (m.type === 'start') {
        box.remove();
        scene.start({ mode: 'play', seed: m.seed, countryId: match.country, match });
      }
    });
  }
  pick('.create').onclick = () => connect('');
  form.onsubmit = event => {
    event.preventDefault();
    const key = code.value.trim().toUpperCase();
    if (key) connect(key);
  };
  const dismiss = () => {
    scene.events.off('shutdown', dismiss);
    if (!match?.started) {
      match?.close();
      clearRoomLink();
    }
    box.remove();
  };
  solo.onclick = () => {
    if (form.hidden || solo.hidden) return;
    dismiss();
    scene.start({ mode: 'play', countryId: select.value });
  };
  pick('.back').onclick = dismiss;
  box.oncancel = dismiss;
  scene.events.once('shutdown', dismiss);
  box.showModal();
}
