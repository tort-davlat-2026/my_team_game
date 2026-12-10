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
  }

  // 4) Bosqich va kim
  const contract = run(['cat-file', '-e', 'origin/main:CONTRACTS.md']) !== null;
  out.push(contract ? "CONTRACTS.md main'da BOR - 1-bosqich yoki keyingisi." : "CONTRACTS.md main'da YO'Q - 0-bosqich (faqat Savron va Fozil kod yozadi).");
  const ism = run(['config', 'jamoa.ism']);
  out.push(ism ? `Sozlangan o'quvchi: ${ism}.` : "jamoa.ism sozlanmagan - avval skill 2-bo'lim (birinchi marta sozlash).");

  out.push("Endi jamoa-ishi skillining 3-bo'limini davom ettir (PR, Issue, review so'rovlari) va o'quvchiga 5 qatorlik reja ber.");
}
