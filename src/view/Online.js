import { COUNTRY_IDS, TICK_MS } from '../sim/core/constants.js';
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
    this.until = 0;
    this.status = 'Ulanmoqda…';
    this.connect();
  }

  connect() {
    const url = new URL('/match', location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = this.ws = new WebSocket(url);
    ws.onopen = () => ws.send(JSON.stringify({ type: 'join', code: this.code, country: this.country,
      token: sessionStorage.getItem('seat:' + this.code + this.country), from: this.sim?.tick ?? 0 }));
    ws.onmessage = event => {
      const m = JSON.parse(event.data);
      if (m.type === 'seat') {
        this.code = m.code;
        const link = new URL(location.href);
        link.searchParams.set('room', m.code);
        history.replaceState(null, '', link);
        sessionStorage.setItem('seat:' + this.code + this.country, m.token);
      }
      if (m.type === 'players') {
        this.status = this.code + ' · ' + m.online.length + '/' + COUNTRY_IDS.length;
        this.notify(m);
      }
      if (m.type === 'start' && !this.started) {
        this.started = true;
        this.notify(m);
      }
      if (m.type === 'frame') {
        if (m.orders.length) this.frames.set(m.tick, m.orders);
        this.until = m.tick + 1;
      }
      if (m.type === 'history') for (const f of m.frames) this.frames.set(f.tick, f.orders);
      if (m.type === 'sync') this.until = m.tick;
      if (m.type === 'error') this.fail(m.message);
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

  fail(message) {
    this.close();
    this.status = message;
    this.notify({ type: 'error', message });
  }

  attach(sim) {
    this.sim = sim;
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
      sim.step();
      elapsed = 0;
    }
    return Math.min(TICK_MS, elapsed + delta);
  }

  close() {
    if (this.started) clearRoomLink();
    this.closed = true;
    clearTimeout(this.retry);
    this.ws.close();
  }
}

export function lobby(scene) {
  const box = document.createElement('dialog');
  box.className = 'lobby';
  box.innerHTML = `<small>ONLAYN · 5 JAMOA</small><h2>Jamoaga qo‘shiling</h2>
    <form><label>Davlatingiz<select></select></label><label>Xona kodi<input autocomplete="off" maxlength="8" placeholder="Yangi xona uchun bo‘sh qoldiring"></label>
    <button type="submit">Xona yaratish</button></form>
    <p role="status"></p><button class="copy" hidden>Taklif havolasini nusxalash</button>
    <ul></ul><button class="back">Orqaga</button>`;
  document.body.append(box);
  const pick = q => box.querySelector(q);
  const form = pick('form');
  const info = pick('p');
  const code = pick('input');
  const select = pick('select');
  const copy = pick('.copy');
  for (const id of COUNTRY_IDS) select.add(new Option(COUNTRIES[id].config.name, id));
  code.value = new URLSearchParams(location.search).get('room') ?? '';
  const previous = COUNTRY_IDS.find(id => sessionStorage.getItem('seat:' + code.value + id));
  if (previous) select.value = previous;
  code.oninput = () => { pick('button').textContent = code.value.trim() ? 'Xonaga kirish' : 'Xona yaratish'; };
  code.oninput();
  let match;
  form.onsubmit = e => {
    e.preventDefault();
    if (form.hidden) return;
    const key = code.value.trim().toUpperCase();
    if (key && !/^[0-9A-F]{8}$/.test(key)) { info.textContent = '8 belgili xona kodini kiriting'; return; }
    form.hidden = true;
    info.textContent = 'Ulanmoqda…';
    match = new Match(key, select.value, m => {
      if (m.type === 'error') {
        if (match.started) return;
        info.textContent = m.message;
        form.hidden = false;
        copy.hidden = true;
        pick('ul').replaceChildren();
      }
      if (m.type === 'players' && box.isConnected) {
        info.textContent = 'Xona ' + m.code + ' · ' + m.online.length + '/5. Beshinchi jamoa kirganda boshlanadi.';
        copy.hidden = false;
        copy.onclick = async () => {
          const link = new URL(location.href);
          link.search = '?room=' + m.code;
          try { await navigator.clipboard.writeText(link.href); copy.textContent = 'Nusxalandi'; }
          catch { info.textContent = link.href; }
        };
        pick('ul').replaceChildren(...COUNTRY_IDS.map(id => {
          const item = document.createElement('li');
          item.textContent = COUNTRIES[id].config.name + (id === match.country ? ' · Siz' : m.online.includes(id) ? ' · Tayyor' : ' · Kutilmoqda');
          item.style.color = m.online.includes(id) ? '#9adeab' : '#bac5cd';
          return item;
        }));
      }
      if (m.type === 'start') {
        box.remove();
        scene.start({ mode: 'play', seed: m.seed, countryId: match.country, match });
      }
    });
  };
  const dismiss = () => {
    if (!match?.started) {
      match?.close();
      clearRoomLink();
    }
    box.remove();
  };
  pick('.back').onclick = dismiss;
  box.oncancel = dismiss;
  scene.events.once('shutdown', dismiss);
  box.showModal();
}
