// Sessiya boshi tekshiruvi: Claude Code'ning SessionStart hook'i (egasi: o'qituvchi).
// Har sessiya boshida AVTOMATIK ishlaydi: GitHub'dan yangiliklarni oladi (git fetch), lokal nusxa
// qanchalik eskirganini, skill yoki qo'riqchi yangilanganini aniqlaydi va natijani Claude'ga yozadi.
// main'da va saqlanmagan ish yo'q bo'lsa, main'ni o'zi yangilaydi (faqat fast-forward, xavfsiz).
// Hech qachon buyruqni to'xtatmaydi: har doim exit 0.

import { execFileSync } from 'node:child_process';

const REPO = 'tort-davlat-2026/my_team_game';
const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const out = [];

function run(args, timeout = 15000) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout }).trim();
  } catch {
    return null;
  }
}

try {
  main();
} catch (e) {
  out.push(`Sessiya tekshiruvida kutilmagan xato: ${e.message}. Skill 3-bo'limini qo'lda bajar.`);
}
process.stdout.write("[JAMOA: sessiya boshi tekshiruvi]\n" + out.map((l) => '- ' + l).join('\n') + '\n');
process.exit(0);

function main() {
  if (run(['rev-parse', '--is-inside-work-tree']) !== 'true') {
    out.push(`Bu papka git repo emas. Bo'sh papkada: git clone https://github.com/${REPO}.git . , keyin Claude Code'ni shu papkada qayta och.`);
    return;
  }

  const origin = run(['remote', 'get-url', 'origin']) || '';
  if (!origin.toLowerCase().replace(/\.git$/, '').endsWith(REPO.toLowerCase())) {
    out.push(`DIQQAT: origin = "${origin}". Bu jamoa reposi emas (kerak: https://github.com/${REPO}). Skill 2.2.`);
    return;
  }

  // 1) GitHub'dan yangiliklarni olish
  if (run(['fetch', 'origin', '--prune'], 25000) === null) {
    out.push("git fetch bo'lmadi (internet yoki login muammosi). Ma'lumotlar eskirgan bo'lishi mumkin - o'quvchiga ayt, keyin qayta urinib ko'r.");
  }

  const branch = run(['branch', '--show-current']) || '(branch yo\'q)';
  const dirty = (run(['status', '--porcelain']) || '').split('\n').filter(Boolean).length;
  const behind = Number(run(['rev-list', '--count', 'HEAD..origin/main']) || 0);
  // Uch nuqta (HEAD...origin/main): faqat main'ga YANGI kelgan o'zgarishlar, o'z branch'imizdagilar emas
  const changedTeamFiles = (run(['diff', '--name-only', 'HEAD...origin/main', '--', '.claude', 'CLAUDE.md', 'docs']) || '')
    .split('\n')
    .filter(Boolean);
  const hookChanged = changedTeamFiles.some((f) => f.startsWith('.claude/hooks/') || f === '.claude/settings.json');

  out.push(`Branch: ${branch}; saqlanmagan fayllar: ${dirty}; main'dan orqada: ${behind} ta commit.`);

  // 2) Yangilash
  if (behind > 0) {
    if (branch === 'main' && dirty === 0) {
      const ok = run(['merge', '--ff-only', 'origin/main']) !== null;
      out.push(ok
        ? `main avtomatik yangilandi (${behind} ta yangi commit). O'quvchiga nima kelganini qisqa ayt: git log --oneline -${Math.min(behind, 10)}.`
        : "main'ni avtomatik yangilab bo'lmadi (lokal main GitHub'dagidan farq qiladi). Skill 7-bo'lim X2 ni ko'r, o'quvchiga tushuntir.");
    } else if (branch === 'main') {
      out.push("main'da saqlanmagan o'zgarishlar bor - avtomatik yangilanmadi. Avval ularni o'z branch'iga o'tkaz (skill X2), keyin git pull origin main.");
    } else {
      out.push(`O'z branch'ida: main'dagi yangiliklarni olish kerak -> git merge origin/main (skill 5.6). Buni o'quvchiga tushuntirib, birinchi ish qilib bajar.`);
    }
  } else {
    out.push("Lokal nusxa GitHub bilan bir xil - yangilash shart emas.");
  }

  // 3) Skill yoki qo'riqchi yangilanganmi
  if (changedTeamFiles.length) {
    out.push(`Jamoa qoidalari yangilangan: ${changedTeamFiles.join(', ')}. Yangilangandan keyin .claude/skills/jamoa-ishi/SKILL.md ni QAYTADAN to'liq o'qi va o'quvchiga nima o'zgarganini 2-3 qatorda ayt.`);
    if (hookChanged) out.push("Qo'riqchi (hook) o'zgargan: yangilangandan keyin o'quvchiga Claude Code'ni qayta ochishni ayt (/exit, keyin claude).");
    if (changedTeamFiles.some((f) => f.startsWith('docs/qonun/'))) {
      out.push("O'YIN QONUNI yangilangan (docs/qonun/): yangilangandan keyin docs/qonun/README.md va o'z bobingni QAYTADAN o'qi, o'quvchiga nima o'zgarganini ayt.");
    }
  }

  // 4) Bosqich va kim
  const contract = run(['cat-file', '-e', 'origin/main:CONTRACTS.md']) !== null;
  out.push(contract ? "CONTRACTS.md main'da BOR - 1-bosqich yoki keyingisi." : "CONTRACTS.md main'da YO'Q - 0-bosqich (faqat Savron va Fozil kod yozadi).");
  const ism = run(['config', 'jamoa.ism']);
  out.push(ism ? `Sozlangan o'quvchi: ${ism}.` : "jamoa.ism sozlanmagan - avval skill 2-bo'lim (birinchi marta sozlash).");

  // 4a) O'yin qonuni (Generals uslubi): hamma Claude bir xil qoida bilan ishlaydi
  if (run(['cat-file', '-e', 'HEAD:docs/qonun/README.md']) !== null) {
    out.push("O'yin qonuni: docs/qonun/README.md ni o'qi (hamma uchun bir xil qoidalar); kod yozishdan oldin o'z modulingning bobini ham o'qi. Qonunda yo'q qoidani o'ylab topma (skill 11-bo'lim).");
  }

  // 5) Jamoa jurnali: sheriklar nima qildi (main'da yangi + hali merge bo'lmagan branch'larda)
  readJournals(ism);

  out.push("Endi jamoa-ishi skillining 3-bo'limini davom ettir (PR, Issue, review so'rovlari) va o'quvchiga 5 qatorlik reja ber.");
}

// Diff'dan faqat qo'shilgan qatorlarni olamiz (yangi jurnal yozuvlari)
function addedLines(args, limit) {
  const diff = run(['diff', '--unified=0', ...args, '--', 'jurnal/']) || '';
  const lines = [];
  let file = '';
  for (const l of diff.split('\n')) {
    if (l.startsWith('+++ ')) file = l.replace(/^\+\+\+ b\//, '');
    else if (l.startsWith('+') && l.slice(1).trim() && !file.endsWith('README.md')) lines.push(`  [${file.replace(/^jurnal\/|\.md$/g, '')}] ${l.slice(1)}`);
  }
  return lines.length > limit ? [...lines.slice(0, limit), `  ... yana ${lines.length - limit} qator (to'liq: jurnal/ papkasi)`] : lines;
}

function readJournals(ism) {
  const head = run(['rev-parse', 'origin/main']);
  if (!head || run(['cat-file', '-e', 'origin/main:jurnal/README.md']) === null) return;

  const seen = run(['config', 'jamoa.jurnal-oqilgan']);
  if (seen && seen !== head && run(['cat-file', '-e', seen]) !== null) {
    const lines = addedLines([`${seen}..origin/main`], 60);
    if (lines.length) {
      out.push("JAMOA JURNALIDA YANGI YOZUVLAR (main'ga qo'shilgan). Ularni o'qi, o'quvchiga qisqa ayt; " +
        "\"Boshqalarga ta'siri\" qatorida shu o'quvchi yoki uning moduli tilga olingan bo'lsa, buni alohida ta'kidla:\n" + lines.join('\n'));
    }
  } else if (!seen) {
    out.push("Jamoa jurnali birinchi marta o'qilyapti: jurnal/*.md fayllaridagi eng yangi yozuvlarni o'qib, o'quvchiga jamoa holatini ayt.");
  }
  run(['config', '--local', 'jamoa.jurnal-oqilgan', head]);

  // Hali merge bo'lmagan ishlar: boshqalarning branch'laridagi jurnal yozuvlari
  const branches = (run(['for-each-ref', '--sort=-committerdate', '--format=%(refname:short)', 'refs/remotes/origin/']) || '')
    .split('\n')
    .filter((b) => b && b !== 'origin/main' && b !== 'origin/HEAD' && b !== 'origin' && !(ism && b.startsWith(`origin/${ism}/`)));
  const wip = [];
  for (const b of branches.slice(0, 8)) {
    const lines = addedLines([`origin/main...${b}`], 12);
    if (lines.length) wip.push(`  >> ${b.replace(/^origin\//, '')} (hali main'da emas):\n${lines.join('\n')}`);
  }
  if (wip.length) {
    out.push("SHERIKLARNING HALI MERGE BO'LMAGAN ISHI (jurnal yozuvlari):\n" + wip.join('\n'));
  }
}
