// Jamoa boti (egasi: o'qituvchi). GitHub Actions'da ishlaydi va Telegram guruhiga yozadi.
// Claude kerak emas: repo holatini GitHub API orqali tahlil qiladi va har bir a'zoga ismi bilan
// murojaat qilib, oddiy tilda "nima qilish kerak, nega" va Claude'ga yuboriladigan tayyor prompt'ni yozadi.
//
// Rejimlar (BOT_MODE):
//   poll   - har 10 daqiqada (24/7): guruhdagi buyruqlarga javob (/holat, /savron, /lugat ...)
//            va main'ga qo'shilgan PR'lar, YANGI paydo bo'lgan va YOPILGAN ishlarni yozish
//            (holat .bot-state/ da, Actions cache)
//   digest - to'liq hisobot: har a'zoga alohida xabar (kuniga 2 marta va qo'lda)
// PR hodisalariga (pull_request_target) bog'lanmagan: xavfsizroq va ishonchliroq, merge'ni poll aniqlaydi.
// Muhit: GITHUB_TOKEN, GITHUB_REPOSITORY, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
//        DRY_RUN=1 (yubormasdan konsolga chiqarish),
//        BOT_STATE_FILE (holat fayli; sinovda boshqa joy berish mumkin).
// MUHIM: token hech qachon kodga yoki log'ga yozilmaydi - faqat GitHub Secrets'da.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const REPO = process.env.GITHUB_REPOSITORY || 'tort-davlat-2026/my_team_game';
const REPO_URL = `https://github.com/${REPO}`;
const DRY = process.env.DRY_RUN === '1';
const MODE = process.env.BOT_MODE || 'digest';
const NOW = Date.now();
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const TASHKENT_OFFSET = 5 * HOUR; // Toshkent = UTC+5, yozgi vaqt yo'q
const INACTIVE_AFTER = 24 * HOUR; // shundan ko'p harakat bo'lmasa ogohlantirish
const DAILY_PROMPT = 'Holatni tekshir va bugungi rejani ber.';

// Jamoa (skill, 1-bo'lim bilan bir xil). pair - asosiy ko'rib chiquvchi (skill, 5.9)
const TEAM = [
  { ism: 'savron', name: 'Savron', login: 'Savronbek12', role: 'AQSh · yadro asosi, jamoa sardori', pair: 'fozil' },
  { ism: 'sardor', name: 'Sardor', login: 'saxobesanov2-hash', role: 'Rossiya · birliklar va jang', pair: 'salohiddin' },
  { ism: 'salohiddin', name: 'Salohiddin', login: 'alizoyka-cloud', role: 'Britaniya · iqtisod va binolar', pair: 'sardor' },
  { ism: 'fozil', name: 'Fozil', login: 'Jumanovv', role: "O'zbekiston · interfeys, AI, sayt", pair: 'savron' },
];
const TEACHER = { ism: 'oqituvchi', name: 'Mashrab', login: 'mamarizayev-mashrab', role: "o'qituvchi", pair: 'savron' };
const ALL = [...TEAM, TEACHER];

// BOT_ONLY="savron,sardor" — hisobot faqat shu a'zolar uchun (qo'lda ishga tushirishda "kimga" maydoni).
// Bo'sh bo'lsa — hammaga. Noma'lum ism bo'lsa — xato (noto'g'ri odamga yoki hech kimga yubormaslik uchun).
const ONLY = String(process.env.BOT_ONLY || '')
  .split(/[\s,]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
for (const ism of ONLY) {
  if (!ALL.some((m) => m.ism === ism)) {
    console.error(`BOT_ONLY: noma'lum ism '${ism}'. Bor ismlar: ${ALL.map((m) => m.ism).join(', ')}`);
    process.exit(1);
  }
}
/** Hisobot kimlar uchun: BOT_ONLY berilsa — faqat ular, aks holda hamma. */
const RECIPIENTS = ONLY.length ? ALL.filter((m) => ONLY.includes(m.ism)) : ALL;
const ALIASES = { mashrab: 'oqituvchi', ustoz: 'oqituvchi', teacher: 'oqituvchi', "o'qituvchi": 'oqituvchi' };
const byLogin = (l) => ALL.find((m) => m.login.toLowerCase() === String(l || '').toLowerCase());
const byIsm = (i) => ALL.find((m) => m.ism === (ALIASES[i] || i));
const nameOf = (l) => byLogin(l)?.name || l;
const namesOf = (ls) => { const n = ls.map(nameOf); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' va ' + n.at(-1); };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Vaqt (har doim Toshkent vaqti, aniq sana bilan) ----------
const pad = (n) => String(n).padStart(2, '0');
function fmt(t) {
  const d = new Date(new Date(t).getTime() + TASHKENT_OFFSET);
  return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
function ago(t) {
  const min = Math.max(0, Math.floor((NOW - new Date(t).getTime()) / MIN));
  if (min < 1) return 'hozirgina';
  if (min < 60) return `${min} daqiqa oldin`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} soat${min % 60 ? ` ${min % 60} daqiqa` : ''} oldin`;
  const d = Math.floor(h / 24);
  return `${d} kun${h % 24 ? ` ${h % 24} soat` : ''} oldin`;
}

// ---------- Matn yordamchilari ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const prLink = (n) => `<a href="${REPO_URL}/pull/${n}">PR #${n}</a>`;
const issueLink = (n) => `<a href="${REPO_URL}/issues/${n}">Issue #${n}</a>`;
const NUM = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
const num = (k) => NUM[k] || `${k + 1}.`;

// ---------- GitHub API (3 marta qayta urinish bilan) ----------
async function gh(path, { allow404 = false } = {}) {
  for (let attempt = 1; ; attempt++) {
    let res;
    try {
      res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
        headers: {
          Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'User-Agent': 'jamoa-bot',
        },
      });
    } catch {
      if (attempt < 3) { await sleep(2000 * attempt); continue; }
      throw new Error(`GitHub API ${path}: tarmoq xatosi`);
    }
    if (allow404 && res.status === 404) return null;
    if (res.ok) return res.json();
    if (attempt < 3 && (res.status >= 500 || res.status === 429)) { await sleep(2000 * attempt); continue; }
    throw new Error(`GitHub API ${path}: ${res.status}`);
  }
}

// ---------- Telegram (qayta urinish, HTML xato bo'lsa oddiy matn) ----------
async function tg(method, payload) {
  for (let attempt = 1; ; attempt++) {
    let body = {};
    try {
      const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      body = await res.json().catch(() => ({}));
    } catch {
      body = { description: 'tarmoq xatosi' };
    }
    if (body.ok) return body.result;
    const wait = body.parameters?.retry_after; // Telegram "sekinroq" desa - aytgan vaqtcha kutamiz
    if (attempt < 4 && (wait || !body.error_code || body.error_code >= 500)) {
      await sleep((wait || 2 * attempt) * 1000);
      continue;
    }
    const err = new Error(`Telegram ${method}: ${body.description || 'nomalum xato'}`); // token chiqarilmaydi
    err.desc = body.description || '';
    throw err;
  }
}

async function send(html, extra = {}) {
  if (DRY) {
    console.log('----- TELEGRAM -----\n' + plain(html) + '\n');
    return;
  }
  const base = { chat_id: process.env.TELEGRAM_CHAT_ID, disable_web_page_preview: true, allow_sending_without_reply: true, ...extra };
  try {
    await tg('sendMessage', { ...base, text: html, parse_mode: 'HTML' });
  } catch (e) {
    if (!/parse entities|can't parse/i.test(e.desc)) throw e;
    await tg('sendMessage', { ...base, text: plain(html) }); // formatlash buzilsa ham xabar yetib borsin
  }
  await sleep(400); // guruhga daqiqasiga 20 xabar chegarasi
}

// Bo'laklarni 3900 belgidan oshirmay xabarlarga yig'ish (Telegram chegarasi 4096)
async function sendLong(chunks, extra = {}) {
  let buf = '';
  for (const c of chunks) {
    if (buf && (buf + '\n\n' + c).length > 3900) {
      await send(buf, extra);
      buf = '';
    }
    buf = buf ? buf + '\n\n' + c : c;
  }
  if (buf) await send(buf, extra);
}

// ---------- Holat fayli (GitHub Actions cache'da saqlanadi) ----------
const STATE_FILE = process.env.BOT_STATE_FILE || '.bot-state/state.json';
const STATE_VERSION = 2;
function loadState() {
  try {
    const s = JSON.parse(readFileSync(STATE_FILE, 'utf8'));
    return s.v === STATE_VERSION ? s : null; // eski format - birinchi ishga tushish deb hisoblaymiz
  } catch {
    return null;
  }
}
function saveState(tasks, mergeAt) {
  if (DRY && !process.env.BOT_STATE_FILE) return; // sinovda faqat aniq fayl berilsa yoziladi
  mkdirSync(dirname(STATE_FILE), { recursive: true });
  writeFileSync(STATE_FILE, JSON.stringify({ v: STATE_VERSION, at: new Date(NOW).toISOString(), mergeAt: mergeAt || new Date(NOW).toISOString(), tasks }));
}

// ---------- Oxirgi harakatni oddiy tilda tasvirlash ----------
function describeEvent(e) {
  const p = e.payload || {};
  const pr = (n) => (n ? prLink(n) : 'PR');
  switch (e.type) {
    case 'PushEvent':
      return `<code>${esc(String(p.ref || '').replace('refs/heads/', ''))}</code> branch'iga kod yukladi (push)`;
    case 'PullRequestEvent': {
      const n = p.number ?? p.pull_request?.number;
      if (p.action === 'opened') return `${pr(n)} ochdi`;
      if (p.action === 'closed') return p.pull_request?.merged ? `${pr(n)} ni main'ga qo'shdi (merge)` : `${pr(n)} ni yopdi`;
      if (p.action === 'reopened') return `${pr(n)} ni qayta ochdi`;
      if (p.action === 'ready_for_review') return `${pr(n)} ni "tayyor" deb belgiladi`;
      return `${pr(n)} bilan ishladi`;
    }
    case 'PullRequestReviewEvent': {
      const st = String(p.review?.state || '').toLowerCase();
      const what = st === 'approved' ? 'tasdiqladi (Approve)' : st === 'changes_requested' ? "ko'rib chiqib, o'zgartirish so'radi" : "ko'rib chiqib, izoh yozdi";
      return `${pr(p.pull_request?.number)} ni ${what}`;
    }
    case 'PullRequestReviewCommentEvent':
      return `${pr(p.pull_request?.number)} kodiga izoh yozdi`;
    case 'IssueCommentEvent': {
      const n = p.issue?.number;
      return `${p.issue?.pull_request ? pr(n) : issueLink(n)} ga izoh yozdi`;
    }
    case 'IssuesEvent':
      return `${issueLink(p.issue?.number)} ni ${p.action === 'opened' ? 'ochdi' : p.action === 'closed' ? 'yopdi' : "o'zgartirdi"}`;
    case 'CreateEvent':
      return p.ref_type === 'branch' ? `<code>${esc(p.ref)}</code> branch'ini ochdi` : 'repoda yangi narsa yaratdi';
    case 'DeleteEvent':
      return `<code>${esc(p.ref)}</code> branch'ini o'chirdi`;
    default:
      return esc(String(e.type).replace(/Event$/, ''));
  }
}

// ---------- Holatni yig'ish ----------
async function collect() {
  const contract = (await gh('/contents/CONTRACTS.md', { allow404: true })) !== null;
  const pullsRaw = await gh('/pulls?state=open&per_page=50');
  const pulls = [];
  for (const p of pullsRaw) {
    let [full, reviews, files, checks, comments, lineComments] = await Promise.all([
      gh(`/pulls/${p.number}`),
      gh(`/pulls/${p.number}/reviews?per_page=100`),
      gh(`/pulls/${p.number}/files?per_page=100`),
      gh(`/commits/${p.head.sha}/check-runs?per_page=50`, { allow404: true }),
      gh(`/issues/${p.number}/comments?per_page=100`),
      gh(`/pulls/${p.number}/comments?per_page=100`),
    ]);
    if (full.mergeable_state === 'unknown') { // GitHub hali hisoblayapti - bir oz kutib qayta so'raymiz
      await sleep(3000);
      full = await gh(`/pulls/${p.number}`);
    }
    const runs = checks?.check_runs || [];
    const author = p.user.login;
    // Har ko'rib chiquvchining oxirgi hal qiluvchi holati
    const last = {};
    for (const r of reviews) {
      const who = r.user?.login;
      if (!who || who === author) continue;
      if (r.state === 'COMMENTED' && last[who]) continue; // oddiy izoh tasdiqni bekor qilmaydi
      last[who] = r.state;
    }
    // Muallif oxirgi marta qachon IZOH bilan javob bergan (commit javob hisoblanmaydi: skill 5.5)
    const authorLast = [
      p.created_at,
      ...comments.filter((c) => c.user.login === author).map((c) => c.created_at),
      ...lineComments.filter((c) => c.user.login === author).map((c) => c.created_at),
      ...reviews.filter((r) => r.user?.login === author).map((r) => r.submitted_at),
    ].sort().at(-1);
    // Undan keyin boshqalar yozgan izohlar - javob kutilyapti
    const feedback = [
      ...reviews.filter((r) => r.user?.login !== author && r.body?.trim()).map((r) => ({ who: r.user.login, at: r.submitted_at })),
      ...comments.filter((c) => c.user.login !== author && c.user.type !== 'Bot').map((c) => ({ who: c.user.login, at: c.created_at })),
      ...lineComments.filter((c) => c.user.login !== author).map((c) => ({ who: c.user.login, at: c.created_at })),
    ].filter((f) => f.at > authorLast);
    pulls.push({
      number: p.number,
      title: p.title,
      author,
      draft: p.draft,
      created: p.created_at,
      requested: (p.requested_reviewers || []).map((u) => u.login),
      reviewers: Object.keys(last),
      approvedBy: Object.keys(last).filter((k) => last[k] === 'APPROVED'),
      changesBy: Object.keys(last).filter((k) => last[k] === 'CHANGES_REQUESTED'),
      newFeedback: [...new Set(feedback.map((f) => f.who))],
      feedbackCount: feedback.length,
      mergeState: full.mergeable_state, // clean | dirty | blocked | behind | unstable | unknown
      ciFail: runs.some((r) => ['failure', 'timed_out', 'cancelled'].includes(r.conclusion)),
      ciPending: runs.some((r) => r.status !== 'completed'),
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

  // Oxirgi harakat: repo hodisalari (eng yangisi birinchi), 3 sahifagacha
  const lastActive = {};
  for (let page = 1; page <= 3; page++) {
    const events = await gh(`/events?per_page=100&page=${page}`, { allow404: true }).catch(() => null);
    if (!events?.length) break;
    for (const e of events) {
      const l = e.actor?.login;
      if (l && !lastActive[l]) lastActive[l] = { at: e.created_at, what: describeEvent(e) };
    }
    if (ALL.every((m) => lastActive[m.login]) || events.length < 100) break;
  }
  return { contract, pulls, issues, lastActive };
}

// SO'ROV kimga: "SO'ROV: Savron - ..." yoki assignee
function issueTarget(i) {
  const m = i.title.match(/SO'?ROV:\s*([A-Za-z'ʻ`]+)/i);
  const word = m ? m[1].toLowerCase().replace(/[ʻ`]/g, "'") : '';
  const byName = word && ALL.find((x) => x.name.toLowerCase() === word || x.ism === word || ALIASES[word] === x.ism);
  return [...new Set([...(byName ? [byName.login] : []), ...i.assignees])];
}

// PR'ni kim ko'rib chiqishi kerak (skill, 5.9)
function reviewersFor(pr) {
  if (pr.contract) return TEAM.filter((m) => m.login !== pr.author).map((m) => m.login); // kontraktni hamma o'qiydi
  const out = new Set(pr.requested);
  const author = byLogin(pr.author);
  if (author) out.add(byIsm(author.pair).login);
  out.delete(pr.author);
  return [...out];
}

// ---------- Vazifalar ----------
// Har vazifa: id (o'zgarmas kalit), title (nima), why (nega, oddiy tilda), prompt (Claude'ga) yoki info (faqat ma'lumot)
function tasksFor(member, s) {
  const t = [];
  const L = member.login;
  const me = member.ism === 'oqituvchi' ? `Men ${member.name}, o'qituvchiman.` : `Men ${member.name}.`;
  const add = (id, title, why, prompt) => t.push({ id, title, why, prompt: `${me} ${prompt} Har qadamda nima qilayotganingni menga oddiy tilda tushuntir.` });
  const info = (id, title) => t.push({ id, title, info: true });

  // 1) O'z PR'larim
  for (const pr of s.pulls.filter((p) => p.author === L)) {
    const n = pr.number;
    const ref = prLink(n);
    if (pr.mergeState === 'dirty') {
      add(`conflict:${n}`, `${ref} da <b>conflict</b> bor.`,
        "Siz va boshqa kimdir bitta faylning bir joyini o'zgartirgansiz, GitHub qaysi birini olishni bilmayapti. Tuzatilmaguncha PR main'ga qo'shilmaydi.",
        `PR #${n} da conflict bor. O'z branch'imga "git merge origin/main" qil, conflict'ni jamoa-ishi skillining 5.7-bo'limi bo'yicha tuzat (PROGRESS.md da ikkala qatorni qoldir), testlarni o'tkaz va push qil.`);
    }
    if (pr.ciFail) {
      add(`ci:${n}`, `${ref} da <b>avtomatik tekshiruv (CI) xato topdi</b>.`,
        "Testlar yoki kod tekshiruvi (lint) o'tmagan. Xato tuzatilmasa PR main'ga qo'shilmaydi.",
        `PR #${n} da CI yiqildi. "gh run view --log-failed" bilan sababini top, menga tushuntir, tuzat va push qil (skill 5.5).`);
    }
    if (pr.changesBy.length) {
      add(`changes:${n}`, `${ref} da <b>${esc(namesOf(pr.changesBy))}</b> o'zgartirish so'radi. <b>Tuzatish kerak.</b>`,
        "Ular kodingizda tuzatish kerak bo'lgan joy topgan. Tuzatib, har bir izohga javob yozasiz, keyin ular qayta tasdiqlaydi.",
        `PR #${n} ga yozilgan review izohlarini o'qi (gh pr view ${n} --comments), har birini menga tushuntir va tuzatishlarni men bilan birga qil. Keyin har izohga "Tuzatildi" deb javob yoz (skill 5.5).`);
    } else if (pr.newFeedback.length) {
      add(`feedback:${n}`, `${ref} ga <b>${esc(namesOf(pr.newFeedback))}</b> ${pr.feedbackCount} ta izoh/savol yozdi. <b>Javobingizni kutyapti.</b>`,
        "Siz javob bermaguncha PR tasdiqlanmaydi va boshqalar ham sizni kutib turadi.",
        `PR #${n} ga ${namesOf(pr.newFeedback)} yozgan izohlarni o'qi (gh pr view ${n} --comments). Har birini menga tushuntir: qaysi biri to'g'ri, nimani o'zgartirish kerak. Tuzatishlarni men bilan birga qil, keyin har izohga javob yoz.`);
    }
    if (pr.draft) {
      add(`draft:${n}`, `${ref} hali <b>qoralama (draft)</b> holatida.`,
        "Qoralama PR'ni hech kim ko'rib chiqmaydi. Ish tayyor bo'lsa, uni \"tayyor\" deb belgilash kerak.",
        `PR #${n} draft holatda. Ish tugaganmi, tekshir (lint, test, jurnal yozuvi). Tayyor bo'lsa, "gh pr ready ${n}" qil.`);
    }
    const contractOk = !pr.contract || pr.approvedBy.includes(TEACHER.login);
    const ready = !pr.draft && pr.approvedBy.length && !pr.changesBy.length && !pr.ciFail && !pr.ciPending
      && ['clean', 'unstable', 'has_hooks'].includes(pr.mergeState) && contractOk;
    if (ready) {
      add(`merge:${n}`, `${ref} <b>tasdiqlandi</b> (${esc(namesOf(pr.approvedBy))}). Endi uni main'ga qo'shing (merge).`,
        "Hamma tekshiruvdan o'tdi. Merge qilsangiz, ishingiz umumiy loyihaga qo'shiladi va boshqalar undan foydalana oladi.",
        `PR #${n} tasdiqlandi. Merge shartlarini tekshir (skill 5.5): CI yashil, conflict yo'q. Menga ko'rsat, men rozi bo'lsam "gh pr merge ${n} --merge --delete-branch" qil, keyin main'ni yangila.`);
    } else if (!pr.draft && !pr.changesBy.length && pr.mergeState !== 'dirty' && !pr.ciFail) {
      const waiting = reviewersFor(pr).filter((l) => !pr.approvedBy.includes(l));
      if (pr.contract && !pr.approvedBy.includes(TEACHER.login)) waiting.push(TEACHER.login);
      if (waiting.length && !pr.newFeedback.length) {
        info(`wait:${n}`, `⏳ ${ref}: <b>${esc(namesOf([...new Set(waiting)]))}</b> ko'rib chiqishini kutyapsiz (PR ${fmt(pr.created)} da ochilgan, ${ago(pr.created)}).`);
      }
    }
  }

  // 2) Men ko'rib chiqishim kerak bo'lgan PR'lar
  for (const pr of s.pulls.filter((p) => p.author !== L && !p.draft)) {
    if (!reviewersFor(pr).includes(L) || pr.reviewers.includes(L)) continue;
    const n = pr.number;
    const who = nameOf(pr.author);
    if (pr.contract) {
      add(`contract:${n}`, `${esc(who)} ${prLink(n)} da <b>kontraktni (CONTRACTS.md)</b> yozdi. Uni o'qib, fikringizni yozing.`,
        "Kontrakt - hamma qism bir-biri bilan qanday \"gaplashishi\" haqidagi kelishuv. Siz o'z qismingiz to'g'ri va tushunarli yozilganini tekshirasiz.",
        `${who}ning PR #${n} ida CONTRACTS.md o'zgargan. Men bilan birga mening modulimga tegishli bo'limlarni o'qi, yetishmagan yoki noaniq narsalarni top va PR'ga izoh tayyorla. Izohni yuborishdan oldin menga ko'rsat (skill 5.9).`);
    } else {
      add(`review:${n}`, `${esc(who)}ning ${prLink(n)} ini <b>ko'rib chiqing (review)</b>: «${esc(pr.title)}»`,
        `Review - sherigingiz yozgan kodni o'qib, xato bor-yo'qligini aytish. Siz ko'rib chiqmaguncha ${who} ishini main'ga qo'sha olmaydi.`,
        `${who}ning PR #${n} ini jamoa-ishi skillining 5.9-bo'limi bo'yicha men bilan birga ko'rib chiq: o'zgarishlarni oddiy tilda tushuntir, tekshirish ro'yxatidan o'tkaz va natijani (Approve / Comment / Request changes) menga tanlat.`);
    }
  }

  // 3) Menga yozilgan SO'ROV'lar (savollar)
  for (const i of s.issues) {
    if (i.labels.includes('skill-taklif')) continue;
    if (!issueTarget(i).includes(L) || i.author === L || i.commenters.includes(L)) continue;
    add(`issue:${i.number}`, `${esc(nameOf(i.author))} sizga ${issueLink(i.number)} da <b>savol (SO'ROV) yozdi</b>: «${esc(i.title)}»`,
      `Javob bermasangiz, ${nameOf(i.author)} ishini davom ettira olmaydi.`,
      `Issue #${i.number} ni o'qi (gh issue view ${i.number}). Javob tayyorlashimga yordam ber: kerakli joylarni CONTRACTS.md va kodda tekshir, javob matnini menga ko'rsat, men rozi bo'lsam Issue'ga yoz (skill 5.8).`);
  }

  // 4) O'qituvchi: kontrakt tasdig'i, skill takliflari, faol bo'lmaganlar
  if (member.ism === 'oqituvchi') {
    for (const pr of s.pulls.filter((p) => p.contract && !p.draft && !p.approvedBy.includes(L))) {
      const note = pr.newFeedback.length ? ` Hozircha ${nameOf(pr.author)} ${pr.feedbackCount} ta izohga javob bermagan.` : '';
      add(`teacher-contract:${pr.number}`, `${prLink(pr.number)} dagi kontraktni <b>siz tasdiqlashingiz kerak</b>.${esc(note)}`,
        "Kontrakt - butun loyihaning asosi. U sizning tasdig'ingizsiz main'ga qo'shilmaydi.",
        `PR #${pr.number} (CONTRACTS.md) holatini tekshir: sheriklarning izohlariga javob berilganmi, CI yashilmi, lokal testlar o'tadimi. Tasdiqlash mumkinmi - xulosa ber.`);
    }
    for (const i of s.issues.filter((x) => x.labels.includes('skill-taklif'))) {
      add(`skill:${i.number}`, `${esc(nameOf(i.author))} ${issueLink(i.number)} da <b>skillni yaxshilash taklifini</b> yozdi.`,
        "O'quvchi Claude'i xatoga uchragan va qoidani tuzatishni taklif qilgan. Siz ko'rib chiqmaguncha xato takrorlanishi mumkin.",
        `jamoa-ishi skillining 9.3-bo'limi bo'yicha Issue #${i.number} (skill-taklif) ni ko'rib chiq va skillni yangilashni taklif qil.`);
    }
    for (const m of TEAM) {
      const a = s.lastActive[m.login];
      if (!a) info(`idle:${m.ism}`, `⚠️ <b>${esc(m.name)}</b> GitHub'da hali hech narsa qilmagan.`);
      else if (NOW - new Date(a.at).getTime() > INACTIVE_AFTER) info(`idle:${m.ism}`, `⚠️ <b>${esc(m.name)}</b> ${ago(a.at)} faol bo'lgan (${fmt(a.at)}).`);
    }
  }

  // 5) 0-bosqich: kontrakt kutayotganlar (boshqa ishi bo'lmasa)
  if (!s.contract && ['sardor', 'salohiddin'].includes(member.ism) && !t.some((x) => !x.info)) {
    add('wait-contract', "Kontrakt (CONTRACTS.md) hali main'da yo'q, shuning uchun <b>o'yin kodi hali yozilmaydi</b>.",
      "Kontraktsiz yozilgan kod keyin qayta yozilib qoladi. Bu vaqtda tayyorgarlik ko'rasiz: TZ'ni o'qish, reja tuzish, savollar yozish.",
      `CONTRACTS.md hali main'da yo'q. jamoa-ishi skillining 6-bo'limidagi "kutayotganlar nima qiladi" ro'yxatidan bugun bittasini men bilan birga bajar.`);
  }
  return t;
}

// ---------- Xabar qismlari ----------
function taskChunk(x, k) {
  return [
    `${num(k)} ${x.title}`,
    `📖 <i>${esc(x.why)}</i>`,
    '👉 Shu matnni bosib nusxalang va Claude Code\'ga yuboring:',
    `<pre>${esc(x.prompt)}</pre>`,
  ].join('\n');
}

function activityLine(m, s) {
  const a = s.lastActive[m.login];
  if (!a) return "🕒 Oxirgi harakat: <b>GitHub'da hali hech narsa qilinmagan</b>";
  const lines = [`🕒 Oxirgi harakat: <b>${fmt(a.at)}</b> (${ago(a.at)})`, `     ${a.what}`];
  if (m.ism !== 'oqituvchi' && NOW - new Date(a.at).getTime() > INACTIVE_AFTER) {
    lines.push(`⚠️ ${esc(m.name)}, ${ago(a.at).replace(' oldin', '')}dan beri GitHub'da harakat yo'q. Bugun albatta kirib ko'ring.`);
  }
  return lines.join('\n');
}

// Bitta a'zo uchun to'liq bo'lim (bo'laklar ro'yxati)
function memberChunks(m, s, tasks = tasksFor(m, s)) {
  const work = tasks.filter((x) => !x.info);
  const infos = tasks.filter((x) => x.info);
  const head = [`👤 <b>${esc(m.name)}</b> · ${esc(m.role)}`, activityLine(m, s), ''];
  head.push(work.length ? `${esc(m.name)}, sizda <b>${work.length} ta ish</b> bor:` : `${esc(m.name)}, hozir shoshilinch ish yo'q ✅`);
  const chunks = [head.join('\n')];
  work.forEach((x, k) => chunks.push(taskChunk(x, k)));
  if (infos.length) chunks.push(infos.map((x) => x.title).join('\n'));
  if (!work.length) chunks.push(`Kunni shu matn bilan boshlang (nusxalab, Claude Code'ga yuboring):\n<pre>${esc(DAILY_PROMPT)}</pre>`);
  return chunks;
}

function headChunk(s, all, members = ALL) {
  const stage = s.contract
    ? '📍 Bosqich: <b>1 va undan keyin</b> - kontrakt tayyor, hamma o\'z qismini yozadi.'
    : "📍 Bosqich: <b>0</b> - kontrakt (CONTRACTS.md) hali tayyor emas. Faqat Savron va Fozil kod yozadi, qolganlar tayyorlanadi.";
  const counts = ALL.map((m) => `${m.name}: ${all[m.ism].filter((x) => !x.info).length}`).join(' · ');
  return [
    `📋 <b>Jamoa hisoboti</b> - ${fmt(NOW)} (Toshkent vaqti)`,
    stage,
    `🔀 Ochiq PR: <b>${s.pulls.length}</b> · ❓ Ochiq savollar (Issue): <b>${s.issues.length}</b>`,
    `🧮 Ishlar soni: ${counts}`,
    '',
    members.length === ALL.length
      ? "👇 Pastda har biringizga <b>alohida xabar</b>. O'z ismingizni toping."
      : `👇 Hozir faqat: <b>${members.map((m) => esc(m.name)).join(', ')}</b> — pastda alohida xabar.`,
    "📌 <b>Qanday ishlatish:</b> kulrang matnni bosing (nusxalanadi) → kompyuterda loyiha papkasida Claude Code'ni oching → matnni yuboring. Claude ishni qiladi va sizga tushuntiradi.",
    '❔ Tushunarsiz so\'z bo\'lsa: /lugat · Buyruqlar: /yordam',
  ].join('\n');
}

// ---------- Digest: to'liq hisobot ----------
async function digest(s = null, extra = {}, members = ALL) {
  s = s || (await collect());
  const all = Object.fromEntries(ALL.map((m) => [m.ism, tasksFor(m, s)]));
  await send(headChunk(s, all, members), extra);
  for (const m of members) await sendLong(memberChunks(m, s, all[m.ism]));
  return all;
}

// Holatda saqlanadigan ko'rinish: { ism: { id: "qisqa matn" } } (faqat ishlar, ma'lumot emas)
function taskMap(all) {
  const out = {};
  for (const m of ALL) out[m.ism] = Object.fromEntries(all[m.ism].filter((x) => !x.info).map((x) => [x.id, plain(x.title).slice(0, 160)]));
  return out;
}

// ---------- Buyruqlar ----------
const HELP = [
  '🤖 <b>Jamoa boti buyruqlari</b>',
  "/holat - hamma uchun to'liq hisobot",
  '/savron, /sardor, /salohiddin, /fozil, /mashrab - bitta odamning ishlari',
  "/lugat - GitHub so'zlarining oddiy tildagi ma'nosi",
  "/yordam - shu ro'yxat",
  '',
  "Bot har 10 daqiqada GitHub'ni tekshiradi: yangi ish paydo bo'lsa yoki ish yopilsa, o'zi yozadi. Har kuni 09:00 va 17:00 da to'liq hisobot keladi.",
  "<i>Buyruqqa javob 10-15 daqiqagacha kechikishi mumkin: bot doimiy serverda emas, GitHub'da navbat bilan ishlaydi.</i>",
].join('\n');

const GLOSSARY = [
  "📚 <b>Lug'at: GitHub so'zlari oddiy tilda</b>",
  '<b>Repo</b> - loyihaning barcha fayllari saqlanadigan umumiy papka (GitHub\'da).',
  '<b>main</b> - loyihaning asosiy, tekshirilgan nusxasi. Unga to\'g\'ridan-to\'g\'ri yozilmaydi.',
  "<b>Branch</b> - sizning shaxsiy ish nusxangiz. main'ni buzmasdan ishlaysiz.",
  '<b>Commit</b> - qilingan o\'zgarishni izoh bilan "saqlash nuqtasi".',
  "<b>Push</b> - kompyuteringizdagi commit'larni GitHub'ga yuklash.",
  "<b>PR (Pull Request)</b> - \"mening ishimni main'ga qo'shing\" degan so'rov.",
  "<b>Review</b> - sherigingiz PR'ini o'qib, fikr bildirish.",
  '<b>Approve</b> - "hammasi to\'g\'ri, qo\'shsa bo\'ladi" degan tasdiq.',
  "<b>Request changes</b> - \"avval shu joylarni tuzating\" degan javob.",
  "<b>Merge</b> - tasdiqlangan PR'ni main'ga qo'shish.",
  '<b>Conflict</b> - ikki kishi bir joyni turlicha o\'zgartirgan, qaysi birini olishni tanlash kerak.',
  "<b>CI</b> - GitHub'dagi avtomatik tekshiruv (testlar va lint). Qizil bo'lsa - xato bor.",
  "<b>Draft</b> - hali tugamagan, qoralama PR.",
  "<b>Issue / SO'ROV</b> - boshqa a'zoga savol yoki iltimos.",
  "<b>Kontrakt (CONTRACTS.md)</b> - qismlar bir-biri bilan qanday ishlashi haqidagi umumiy kelishuv.",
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
    const reply = { reply_to_message_id: msg.message_id };
    try {
      if (cmd === 'holat' || cmd === 'status') {
        await digest(await getState(), reply);
      } else if (byIsm(cmd)) {
        const m = byIsm(cmd);
        await sendLong([`🔎 Tekshirildi: ${fmt(NOW)} (Toshkent vaqti)`, ...memberChunks(m, await getState())], reply);
      } else if (cmd === 'lugat' || cmd === 'lug\'at') {
        await send(GLOSSARY, reply);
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

// ---------- Poll: har 10 daqiqada (24/7) ----------
async function poll() {
  let cached = null;
  const getState = async () => (cached = cached || (await collect()));
  await handleCommands(getState);

  // To'liq hisobot vaqtida (09:00/17:00) yangiliklarni hisobotning o'zi aytadi - takrorlamaymiz
  const d = new Date(NOW);
  if ([4, 12].includes(d.getUTCHours()) && d.getUTCMinutes() < 10 && !DRY) {
    console.log("Hisobot vaqti: yangiliklar hisobotda yuboriladi");
    return;
  }

  const s = await getState();
  const all = Object.fromEntries(ALL.map((m) => [m.ism, tasksFor(m, s)]));
  const now = taskMap(all);
  const prev = loadState();
  if (!prev) {
    console.log('Birinchi ishga tushish: holat saqlandi, xabar yuborilmadi');
    saveState(now, new Date(NOW).toISOString());
    return;
  }

  let sent = 0;
  // Oxirgi tekshiruvdan beri main'ga qo'shilgan PR'lar (eng eskisidan boshlab)
  const mergeAt = prev.mergeAt || prev.at;
  const closed = await gh('/pulls?state=closed&sort=updated&direction=desc&per_page=30');
  const merged = closed.filter((p) => p.merged_at && p.merged_at > mergeAt).sort((a, b) => a.merged_at.localeCompare(b.merged_at));
  for (const p of merged) {
    await send(mergeMessage(await gh(`/pulls/${p.number}`)));
    sent++;
  }
  const newMergeAt = [mergeAt, ...merged.map((p) => p.merged_at)].sort().at(-1);

  // Yangi ishlar - har odamga alohida, ismi bilan
  for (const m of ALL) {
    const before = prev.tasks[m.ism] || {};
    const added = all[m.ism].filter((x) => !x.info && !(x.id in before));
    if (!added.length) continue;
    await sendLong([`🔔 <b>${esc(m.name)}</b>, sizga yangi ish (${fmt(NOW)}):`, ...added.map(taskChunk)]);
    sent++;
  }
  // Yopilgan ishlar - bitta umumiy xabar
  const done = [];
  for (const m of ALL) {
    for (const [id, label] of Object.entries(prev.tasks[m.ism] || {})) {
      if (!(id in now[m.ism])) done.push(`• <b>${esc(m.name)}</b>: ${esc(label)}`);
    }
  }
  if (done.length) {
    await sendLong([`✅ <b>Bu ishlar endi yopildi</b> (bajarildi yoki PR yopildi) - ${fmt(NOW)}:`, ...done]);
    sent++;
  }
  if (!sent) console.log("O'zgarish yo'q");
  saveState(now, newMergeAt);
}

// ---------- PR main'ga qo'shilgani haqida xabar (poll aniqlaydi) ----------
function mergeMessage(pr) {
  const by = pr.merged_by?.login || pr.user.login;
  return [
      `🎉 <b>${esc(nameOf(by))}</b> ${prLink(pr.number)} ni main'ga qo'shdi (${fmt(pr.merged_at || NOW)})`,
      `«${esc(pr.title)}» - muallif: <b>${esc(nameOf(pr.user.login))}</b>`,
      '',
      "📖 <i>Loyihaning asosiy nusxasi (main) yangilandi. Kompyuteringizdagi nusxa endi eskirgan - uni yangilash kerak.</i>",
      "👉 <b>Hamma</b> (Savron, Sardor, Salohiddin, Fozil): Claude Code'ni oching va shu matnni yuboring:",
      `<pre>${esc(DAILY_PROMPT)}</pre>`,
  ].join('\n');
}

async function digestAndSave() {
  const prev = loadState();
  const all = await digest(null, {}, RECIPIENTS);
  // Faqat ba'zi a'zolarga yuborilgan bo'lsa, holat saqlanmaydi (hammaning ishlari ro'yxati o'zgarmaydi)
  if (ONLY.length) return;
  // hisobotdagi ishlar keyingi tekshiruvda qayta "yangi" bo'lmasin; merge tekshiruvi vaqti o'zgarmaydi
  saveState(taskMap(all), prev?.mergeAt);
}

(MODE === 'poll' ? poll() : digestAndSave()).catch((e) => {
  console.error('Bot xatosi:', e.message);
  process.exit(1);
});
