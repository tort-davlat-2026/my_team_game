// Jamoa boti (egasi: o'qituvchi). GitHub Actions'da ishlaydi va Telegram guruhiga yozadi.
// Claude kerak emas: repo holatini GitHub API orqali tahlil qiladi va har bir a'zoga
// "nima qilish kerak" + Claude'ga yuboriladigan tayyor prompt'ni yozadi.
//
// Rejimlar (BOT_MODE):
//   poll   - har 10 daqiqada (24/7): guruhdagi buyruqlarga javob (/holat, /savron, /yordam ...)
//            va faqat YANGI paydo bo'lgan vazifalarni yozish (holat .bot-state/ da, Actions cache)
//   digest - to'liq hisobot: har a'zoga vazifalar (kuniga 2 marta va qo'lda)
//   event  - PR main'ga qo'shilganda darhol xabar
// Muhit: GITHUB_TOKEN, GITHUB_REPOSITORY, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
//        GITHUB_EVENT_NAME, GITHUB_EVENT_PATH, DRY_RUN=1 (yubormasdan konsolga chiqarish).
// MUHIM: token hech qachon kodga yoki log'ga yozilmaydi - faqat GitHub Secrets'da.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const REPO = process.env.GITHUB_REPOSITORY || 'tort-davlat-2026/my_team_game';
const REPO_URL = `https://github.com/${REPO}`;
const DRY = process.env.DRY_RUN === '1';
const MODE = process.env.BOT_MODE || 'digest';
const NOW = Date.now();
const HOUR = 3600 * 1000;

// Jamoa (skill, 1-bo'lim bilan bir xil). pair - asosiy ko'rib chiquvchi (skill, 5.9)
const TEAM = [
  { ism: 'savron', name: 'Savron', login: 'Savronbek12', role: 'AQSh, yadro asosi', pair: 'fozil' },
  { ism: 'sardor', name: 'Sardor', login: 'saxobesanov2-hash', role: 'Rossiya, birliklar', pair: 'salohiddin' },
  { ism: 'salohiddin', name: 'Salohiddin', login: 'alizoyka-cloud', role: 'Britaniya, iqtisod', pair: 'sardor' },
  { ism: 'fozil', name: 'Fozil', login: 'Jumanovv', role: "O'zbekiston, interfeys, AI", pair: 'savron' },
];
const TEACHER = { ism: 'oqituvchi', name: "O'qituvchi", login: 'mamarizayev-mashrab', pair: 'savron' };
const ALL = [...TEAM, TEACHER];
const byLogin = (l) => ALL.find((m) => m.login.toLowerCase() === String(l || '').toLowerCase());
const byIsm = (i) => ALL.find((m) => m.ism === i);

// ---------- GitHub API ----------
async function gh(path, { allow404 = false } = {}) {
  const res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'jamoa-bot',
    },
  });
  if (allow404 && res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub API ${path}: ${res.status}`);
  return res.json();
}

// ---------- Telegram ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function tg(method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!body.ok) throw new Error(`Telegram ${method}: ${body.description || res.status}`); // token chiqarilmaydi
  return body.result;
}

async function send(html, extra = {}) {
  if (DRY) {
    console.log('----- TELEGRAM -----\n' + html.replace(/<\/?(b|i|pre|code|a[^>]*)>/g, '') + '\n');
    return;
  }
  await tg('sendMessage', {
    chat_id: process.env.TELEGRAM_CHAT_ID,
    text: html,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...extra,
  });
}

// Uzun xabarni 4000 belgidan bo'laklarga bo'lib yuborish
async function sendLong(parts, extra = {}) {
  let buf = '';
  for (const p of parts) {
    if (buf && (buf + '\n\n' + p).length > 3900) {
      await send(buf, extra);
      buf = '';
    }
    buf = buf ? buf + '\n\n' + p : p;
  }
  if (buf) await send(buf, extra);
}

// ---------- Holat fayli (GitHub Actions cache'da saqlanadi) ----------
const STATE_FILE = process.env.BOT_STATE_FILE || '.bot-state/state.json';
function loadState() {
  try {
    return JSON.parse(readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return null; // birinchi ishga tushish
  }
}
function saveState(state) {
  if (DRY && !process.env.BOT_STATE_FILE) return; // sinovda faqat aniq fayl berilsa yoziladi
  mkdirSync(dirname(STATE_FILE), { recursive: true });
  writeFileSync(STATE_FILE, JSON.stringify(state));
}

// Nusxa olinadigan prompt (Telegram'da <pre> ni bosib nusxalanadi)
const prompt = (text) => `<pre>${esc(text)}</pre>`;
const ago = (t) => {
  const h = Math.floor((NOW - new Date(t).getTime()) / HOUR);
  return h < 1 ? 'hozirgina' : h < 24 ? `${h} soat oldin` : `${Math.floor(h / 24)} kun oldin`;
};

// ---------- Holatni yig'ish ----------
async function collect() {
  const contract = (await gh('/contents/CONTRACTS.md', { allow404: true })) !== null;
  const pullsRaw = await gh('/pulls?state=open&per_page=50');
  const pulls = [];
  for (const p of pullsRaw) {
    const [full, reviews, files] = await Promise.all([
      gh(`/pulls/${p.number}`),
      gh(`/pulls/${p.number}/reviews?per_page=100`),
      gh(`/pulls/${p.number}/files?per_page=100`),
    ]);
    const [checks, comments, lineComments] = await Promise.all([
      gh(`/commits/${p.head.sha}/check-runs?per_page=50`, { allow404: true }),
      gh(`/issues/${p.number}/comments?per_page=100`),
      gh(`/pulls/${p.number}/comments?per_page=100`),
    ]);
    const runs = checks?.check_runs || [];
    // Har reviewer'ning oxirgi hal qiluvchi holati
    const last = {};
    for (const r of reviews) {
      const who = r.user?.login;
      if (!who || who === p.user.login) continue;
      if (r.state === 'COMMENTED' && last[who]) continue; // izoh tasdiqni bekor qilmaydi
      last[who] = r.state;
    }
    // Muallif oxirgi marta qachon IZOH bilan javob bergan (commit javob hisoblanmaydi: skill 5.5 -
    // har izohga javob yoziladi) va undan keyin sheriklar yozganmi
    const authorTimes = [
      p.created_at,
      ...comments.filter((c) => c.user.login === p.user.login).map((c) => c.created_at),
      ...lineComments.filter((c) => c.user.login === p.user.login).map((c) => c.created_at),
      ...reviews.filter((r) => r.user?.login === p.user.login).map((r) => r.submitted_at),
    ];
    const authorLast = authorTimes.sort().at(-1);
    const feedback = [
      ...reviews.filter((r) => r.user?.login !== p.user.login && r.body?.trim()).map((r) => ({ who: r.user.login, at: r.submitted_at })),
      ...comments.filter((c) => c.user.login !== p.user.login).map((c) => ({ who: c.user.login, at: c.created_at })),
    ].filter((f) => f.at > authorLast);
    pulls.push({
      number: p.number,
      title: p.title,
      author: p.user.login,
      draft: p.draft,
      created: p.created_at,
      updated: p.updated_at,
      requested: (p.requested_reviewers || []).map((u) => u.login),
      reviewers: Object.keys(last),
      approvedBy: Object.keys(last).filter((k) => last[k] === 'APPROVED'),
      newFeedback: [...new Set(feedback.map((f) => f.who))],
      approved: Object.values(last).includes('APPROVED'),
      changes: Object.values(last).includes('CHANGES_REQUESTED'),
      mergeState: full.mergeable_state, // clean | dirty | blocked | behind | unstable | unknown
      ciFail: runs.some((r) => ['failure', 'timed_out', 'cancelled'].includes(r.conclusion)),
      ciPending: runs.some((r) => r.status !== 'completed'),
      ciNone: runs.length === 0,
      contract: files.some((f) => f.filename === 'CONTRACTS.md'),
    });
  }

  const issuesRaw = (await gh('/issues?state=open&per_page=50')).filter((i) => !i.pull_request);
  const issues = [];
  for (const i of issuesRaw) {
    const comments = i.comments ? await gh(`/issues/${i.number}/comments?per_page=100`) : [];
    issues.push({
      number: i.number,
      title: i.title,
      author: i.user.login,
      created: i.created_at,
      labels: i.labels.map((l) => l.name),
      assignees: i.assignees.map((a) => a.login),
      commenters: comments.map((c) => c.user.login),
    });
  }

  // Oxirgi faollik (repo hodisalari)
  const events = await gh('/events?per_page=100');
  const lastActive = {};
  for (const e of events) {
    const l = e.actor?.login;
    if (l && !lastActive[l]) lastActive[l] = e.created_at;
  }
  return { contract, pulls, issues, lastActive };
}

// SO'ROV kimga: "SO'ROV: Savron - ..." yoki assignee
function issueTarget(i) {
  const m = i.title.match(/SO'?ROV:\s*([A-Za-z']+)/i);
  const byName = m && ALL.find((x) => x.name.toLowerCase() === m[1].toLowerCase());
  return [...new Set([...(byName ? [byName.login] : []), ...i.assignees])];
}

// PR'ni kim ko'rib chiqishi kerak (skill, 5.9)
function reviewersFor(pr) {
  const author = byLogin(pr.author);
  if (pr.contract) return TEAM.filter((m) => m.login !== pr.author).map((m) => m.login); // kontraktni hamma o'qiydi
  const out = new Set(pr.requested);
  if (author) out.add(byIsm(author.pair).login);
  if (author?.ism === 'oqituvchi') out.add(byIsm('savron').login);
  out.delete(pr.author);
  return [...out];
}

// ---------- Vazifalar ----------
function tasksFor(member, s) {
  const t = [];
  const add = (text, p) => t.push({ text, p });
  const L = member.login;

  // 1) O'z PR'larim
  for (const pr of s.pulls.filter((p) => p.author === L)) {
    const ref = `PR #${pr.number}`;
    if (pr.mergeState === 'dirty') {
      add(`${ref} da <b>conflict</b> bor`, `Holatni tekshir. ${ref} da conflict bor: o'z branch'imga "git merge origin/main" qil, conflict'ni jamoa-ishi skillining 5.7-bo'limi bo'yicha menga tushuntirib tuzat (PROGRESS.md da ikkala qatorni qoldir), testlarni o'tkaz va push qil.`);
    }
    if (pr.ciFail) {
      add(`${ref}: <b>CI qizil</b>`, `${ref} da CI yiqildi. "gh run view --log-failed" bilan sababini top, menga tushuntir, tuzat va push qil (skill 5.5).`);
    }
    if (pr.changes) {
      add(`${ref}: sherik <b>o'zgartirish so'radi</b>`, `${ref} ga yozilgan review izohlarini o'qi (gh pr view ${pr.number} --comments), har biriga javob tayyorla va tuzatishlarni men bilan birga qil. Keyin izohlarga "Tuzatildi" deb javob yoz (skill 5.5).`);
    }
    if (!pr.changes && pr.newFeedback.length) {
      const from = pr.newFeedback.map((l) => byLogin(l)?.name || l).join(', ');
      add(`${ref}: <b>yangi izohlar</b> (${esc(from)}) - javob bering`, `${ref} ga ${from} yozgan izohlarni o'qi (gh pr view ${pr.number} --comments). Har birini menga tushuntir: qaysi biri to'g'ri, nimani o'zgartirish kerak. Kerakli tuzatishlarni men bilan birga qil, keyin har izohga javob yoz.`);
    }
    if (pr.draft) {
      add(`${ref} hali <b>draft</b>`, `${ref} draft holatda. Ish tugagan bo'lsa, tekshir (lint, test, jurnal yozuvi) va "gh pr ready ${pr.number}" qil.`);
    }
    if (!pr.draft && pr.approved && !pr.changes && !pr.ciFail && !pr.ciPending && pr.mergeState !== 'dirty') {
      if (pr.contract || member.ism === 'oqituvchi') {
        add(`${ref} tasdiqlangan - <b>merge qilish mumkin</b>`, `${ref} ni merge qilishga tayyormi, tekshir (gh pr view ${pr.number} --json reviewDecision,mergeable,statusCheckRollup).`);
      } else {
        add(`${ref} tasdiqlangan - <b>merge qiling</b>`, `${ref} tasdiqlandi. Merge shartlarini tekshir (skill 5.5): CI yashil, conflict yo'q. Menga ko'rsat, men rozi bo'lsam "gh pr merge ${pr.number} --merge --delete-branch" qil, keyin main'ni yangila.`);
      }
    }
    if (!pr.draft && !pr.approved && !pr.changes && pr.mergeState !== 'dirty' && !pr.ciFail) {
      const who = reviewersFor(pr).filter((l) => !pr.reviewers.includes(l)).map((l) => byLogin(l)?.name || l);
      if (who.length) t.push({ text: `${ref}: review kutilyapti (${esc(who.join(', '))}) - ${ago(pr.created)} ochilgan`, p: null });
    }
  }

  // 2) Men ko'rib chiqishim kerak bo'lgan PR'lar
  for (const pr of s.pulls.filter((p) => p.author !== L && !p.draft)) {
    if (!reviewersFor(pr).includes(L) || pr.reviewers.includes(L)) continue;
    const author = byLogin(pr.author)?.name || pr.author;
    const ref = `PR #${pr.number}`;
    if (pr.contract) {
      add(`${ref} (${esc(author)}): <b>kontraktni o'qib, izoh yozing</b>`, `Holatni tekshir. ${author}ning ${ref} ida CONTRACTS.md o'zgargan. Men bilan birga mening modulimga tegishli bo'limlarni o'qi, yetishmagan yoki noaniq narsalarni topib, PR'ga izoh tayyorla. Izohni yuborishdan oldin menga ko'rsat (skill 5.9).`);
    } else {
      add(`${ref} (${esc(author)}): <b>ko'rib chiqing</b>`, `${author}ning ${ref} ini jamoa-ishi skillining 5.9-bo'limi bo'yicha men bilan birga ko'rib chiq: diff'ni oddiy tilda tushuntir, tekshirish ro'yxatidan o'tkaz va natijani (Approve / Comment / Request changes) menga tanlat.`);
    }
  }

  // 3) Menga yozilgan SO'ROV'lar
  for (const i of s.issues) {
    if (i.labels.includes('skill-taklif')) continue;
    if (!issueTarget(i).includes(L) || i.author === L || i.commenters.includes(L)) continue;
    add(`Issue #${i.number}: <b>javob kutilyapti</b> - ${esc(i.title)}`, `Issue #${i.number} ni o'qi (gh issue view ${i.number}). Unga javob tayyorlashimga yordam ber: kerakli joylarni CONTRACTS.md va kodda tekshir, javob matnini menga ko'rsat, men rozi bo'lsam Issue'ga yoz (skill 5.8).`);
  }

  // 4) O'qituvchi: kontrakt tasdig'i va skill takliflari
  if (member.ism === 'oqituvchi') {
    for (const pr of s.pulls.filter((p) => p.contract && !p.draft && !p.approvedBy.includes(L))) {
      const open = pr.newFeedback.length ? ` (avval muallif ${pr.newFeedback.length} ta sherik izohiga javob bersin)` : '';
      t.push({ text: `PR #${pr.number}: <b>kontraktni siz tasdiqlaysiz</b>${esc(open)}`, p: `PR #${pr.number} (CONTRACTS.md) holatini tekshir: sheriklarning izohlariga javob berilganmi, CI yashilmi, lokal testlar o'tadimi. Tasdiqlash mumkinligi haqida xulosa ber.` });
    }
    const st = s.issues.filter((i) => i.labels.includes('skill-taklif'));
    if (st.length) {
      add(`${st.length} ta <b>SKILL-TAKLIF</b>: ${st.map((i) => '#' + i.number).join(', ')}`, `jamoa-ishi skillining 9.3-bo'limi bo'yicha ochiq skill-taklif Issue'larini ko'rib chiq va skillni yangilashni taklif qil.`);
    }
  }

  // 5) 0-bosqich: kontrakt kutayotganlar
  if (!s.contract && ['sardor', 'salohiddin'].includes(member.ism) && !t.some((x) => x.p)) {
    add(`Kontrakt hali main'da yo'q - <b>kod yozilmaydi</b>`, `Holatni tekshir. CONTRACTS.md hali main'da yo'q. jamoa-ishi skillining 6-bo'limidagi "kutayotganlar nima qiladi" ro'yxatidan bugun bittasini men bilan birga bajar.`);
  }
  return t;
}

// ---------- Hisobot qismlari ----------
function headPart(s, title = 'Jamoa hisoboti') {
  const stage = s.contract ? '1-bosqich va undan keyin (kontrakt bor)' : "0-bosqich (CONTRACTS.md hali main'da yo'q)";
  return [
    `📋 <b>${esc(title)}</b> · ${new Date(NOW).toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent', dateStyle: 'short', timeStyle: 'short' })}`,
    `📍 ${esc(stage)}`,
    `🔀 Ochiq PR: ${s.pulls.length} · ❓ Ochiq Issue: ${s.issues.length}`,
    `\nHar kim o'z bo'limidagi kulrang matnni bosib nusxalaydi va loyiha papkasida <b>Claude Code</b>'ga yuboradi.`,
  ].join('\n');
}

function memberPart(m, s) {
  const tasks = tasksFor(m, s);
  const active = s.lastActive[m.login];
  const lines = [`👤 <b>${esc(m.name)}</b>${m.role ? ' · ' + esc(m.role) : ''}`];
  lines.push(active ? `<i>Oxirgi faollik: ${ago(active)}</i>` : '<i>Repoda yaqinda faollik yo\'q</i>');
  if (active && NOW - new Date(active).getTime() > 24 * HOUR && m.ism !== 'oqituvchi') lines.push('⚠️ 1 kundan ortiq faollik yo\'q');
  if (!tasks.length) lines.push('✅ Shoshilinch vazifa yo\'q. Kunni shu bilan boshlang:');
  tasks.forEach((x, k) => {
    lines.push(`${k + 1}) ${x.text}`);
    if (x.p) lines.push(prompt(x.p));
  });
  lines.push(prompt('Holatni tekshir va bugungi rejani ber.'));
  return lines.join('\n');
}

// Har a'zoning prompt'li vazifalari (o'zgarishni aniqlash uchun kalit - vazifa matni)
function taskKeys(s) {
  const out = {};
  for (const m of ALL) out[m.ism] = tasksFor(m, s).filter((x) => x.p).map((x) => x.text);
  return out;
}

// ---------- Digest: to'liq hisobot ----------
async function digest(s = null, extra = {}) {
  s = s || (await collect());
  await sendLong([headPart(s), ...ALL.map((m) => memberPart(m, s))], extra);
  return s;
}

// ---------- Poll: har 10 daqiqada (24/7) ----------
// 1) Guruhdagi buyruqlarga javob beradi. 2) Faqat YANGI paydo bo'lgan vazifalarni yozadi.
const HELP = [
  '🤖 <b>Jamoa boti buyruqlari</b>',
  '/holat - hamma uchun to\'liq hisobot',
  '/savron, /sardor, /salohiddin, /fozil, /oqituvchi - bitta odamning vazifalari',
  '/yordam - shu ro\'yxat',
  '',
  'Bot har 10 daqiqada repo\'ni tekshiradi va yangi vazifa paydo bo\'lsa o\'zi yozadi. Har kuni 09:00 va 17:00 da to\'liq hisobot keladi.',
  '<i>Buyruqlarga javob 10-15 daqiqagacha kechikishi mumkin.</i>',
].join('\n');

async function handleCommands(getState) {
  if (DRY) return;
  const chatId = String(process.env.TELEGRAM_CHAT_ID);
  const updates = await tg('getUpdates', { timeout: 0, allowed_updates: ['message'] });
  if (!updates.length) return;
  for (const u of updates) {
    const msg = u.message;
    const text = msg?.text?.trim();
    if (!text?.startsWith('/') || String(msg.chat.id) !== chatId) continue; // faqat jamoa guruhidagi buyruqlar
    const cmd = text.split(/\s+/)[0].slice(1).split('@')[0].toLowerCase();
    const reply = { reply_to_message_id: msg.message_id, allow_sending_without_reply: true };
    try {
      if (cmd === 'holat' || cmd === 'status') {
        await digest(await getState(), reply);
      } else if (byIsm(cmd)) {
        const s = await getState();
        await send(`${headPart(s, byIsm(cmd).name + ' uchun')}\n\n${memberPart(byIsm(cmd), s)}`, reply);
      } else if (cmd === 'yordam' || cmd === 'help' || cmd === 'start') {
        await send(HELP, reply);
      }
    } catch (e) {
      console.error(`Buyruq /${cmd}: ${e.message}`);
    }
  }
  // Qayta ishlangan xabarlarni Telegram'da tasdiqlaymiz (keyingi safar qaytib kelmaydi)
  await tg('getUpdates', { offset: updates.at(-1).update_id + 1, timeout: 0 });
}

async function poll() {
  let cached = null;
  const getState = async () => (cached = cached || (await collect()));
  await handleCommands(getState);

  const s = await getState();
  const now = taskKeys(s);
  const prev = loadState();
  if (prev?.tasks) {
    const fresh = [];
    for (const m of ALL) {
      const before = new Set(prev.tasks[m.ism] || []);
      const added = tasksFor(m, s).filter((x) => x.p && !before.has(x.text));
      if (added.length) fresh.push({ m, added });
    }
    for (const { m, added } of fresh) {
      const lines = [`🔔 <b>${esc(m.name)}</b>, yangi vazifa:`];
      for (const x of added) lines.push(`• ${x.text}`, prompt(x.p));
      await send(lines.join('\n'));
    }
    if (!fresh.length) console.log("Yangi vazifa yo'q");
  } else {
    console.log("Birinchi ishga tushish: holat saqlandi, xabar yuborilmadi");
  }
  saveState({ tasks: now, at: new Date(NOW).toISOString() });
}

// ---------- Hodisa ----------
async function event() {
  const name = process.env.GITHUB_EVENT_NAME;
  const ev = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const who = (l) => esc(byLogin(l)?.name || l);
  const msgs = [];

  if (name === 'pull_request_target') {
    const pr = ev.pull_request;
    const ref = `<a href="${pr.html_url}">PR #${pr.number}</a>`;
    if (ev.action === 'closed' && pr.merged) {
      msgs.push(`✅ ${ref} <b>main'ga qo'shildi</b>: ${esc(pr.title)} (${who(pr.user.login)})\nHamma: Claude Code'ni ochib yozing:\n${prompt('Holatni tekshir va bugungi rejani ber.')}`);
    } else if ((ev.action === 'opened' || ev.action === 'ready_for_review') && !pr.draft) {
      const files = await gh(`/pulls/${pr.number}/files?per_page=100`);
      const p = { author: pr.user.login, requested: (pr.requested_reviewers || []).map((u) => u.login), contract: files.some((f) => f.filename === 'CONTRACTS.md') };
      const rv = reviewersFor(p).map(who).join(', ');
      const text = p.contract
        ? `Holatni tekshir. ${byLogin(pr.user.login)?.name || pr.user.login}ning PR #${pr.number} ida CONTRACTS.md o'zgargan. Mening modulimga tegishli bo'limlarni men bilan birga o'qi va izoh tayyorla (skill 5.9).`
        : `PR #${pr.number} ni jamoa-ishi skillining 5.9-bo'limi bo'yicha men bilan birga ko'rib chiq va natijani menga tanlat.`;
      msgs.push(`🆕 ${ref} ochildi: <b>${esc(pr.title)}</b> (${who(pr.user.login)})\n👀 Ko'rib chiqadi: <b>${rv || "o'qituvchi"}</b>\n${prompt(text)}`);
    } else if (ev.action === 'review_requested' && ev.requested_reviewer) {
      msgs.push(`👀 <b>${who(ev.requested_reviewer.login)}</b>, sizdan ${ref} ni ko'rib chiqish so'raldi: ${esc(pr.title)}\n${prompt(`PR #${pr.number} ni jamoa-ishi skillining 5.9-bo'limi bo'yicha men bilan birga ko'rib chiq va natijani menga tanlat.`)}`);
    }
  } else if (name === 'issues' && ev.action === 'opened') {
    const i = ev.issue;
    const ref = `<a href="${i.html_url}">Issue #${i.number}</a>`;
    const labels = (i.labels || []).map((l) => l.name);
    if (labels.includes('skill-taklif') || /SKILL-TAKLIF/i.test(i.title)) {
      msgs.push(`🧠 Yangi ${ref} (skill taklifi, ${who(i.user.login)}): ${esc(i.title)}\n<b>O'qituvchi</b>:\n${prompt("jamoa-ishi skillining 9.3-bo'limi bo'yicha ochiq skill-taklif Issue'larini ko'rib chiq.")}`);
    } else {
      const targets = issueTarget({ title: i.title, assignees: (i.assignees || []).map((a) => a.login) });
      const to = targets.map(who).join(', ');
      msgs.push(`❓ Yangi ${ref} (${who(i.user.login)}): ${esc(i.title)}` + (to ? `\n<b>${to}</b>, javob kutilyapti:\n${prompt(`Issue #${i.number} ni o'qi va javob tayyorlashimga yordam ber (skill 5.8).`)}` : ''));
    }
  }
  for (const m of msgs) await send(m);
  if (!msgs.length) console.log(`Hodisa uchun xabar yo'q: ${name}/${ev.action}`);
}

async function digestAndSave() {
  const s = await digest();
  saveState({ tasks: taskKeys(s), at: new Date(NOW).toISOString() }); // hisobotdagi vazifalar qayta "yangi" bo'lmasin
}

(MODE === 'event' ? event() : MODE === 'poll' ? poll() : digestAndSave()).catch((e) => {
  console.error('Bot xatosi:', e.message);
  process.exit(1);
});
