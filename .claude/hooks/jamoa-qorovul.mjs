// Jamoa qo'riqchisi: Claude Code'ning PreToolUse hook'i (egasi: o'qituvchi).
// Har git commit / git push / gh pr|issue yozish buyrug'idan OLDIN ishlaydi va tekshiradi:
//   1) kim: git config jamoa.ism, gh akkaunti va commit emaili bir xil odammi;
//   2) qayerga: faqat tort-davlat-2026/my_team_game, main'ga emas, o'z branch'iga;
//   3) nima: push qilinayotgan fayllar shu o'quvchiniki ekanini;
//   4) xavfli buyruqlar: force push, reset --hard, clean -f, branch -D, rebase, --no-verify, --admin.
// Muammo bo'lsa exit 2 qaytaradi: Claude Code buyruqni to'xtatadi va stderr matnini Claude'ga ko'rsatadi.

import { execFileSync } from 'node:child_process';

const REPO = 'tort-davlat-2026/my_team_game';

// Jamoa ro'yxati (SKILL.md, 1-bo'lim bilan bir xil bo'lishi shart)
const TEAM = {
  savron: { login: 'Savronbek12', id: 338201794 },
  sardor: { login: 'saxobesanov2-hash', id: 349329376 },
  salohiddin: { login: 'alizoyka-cloud', id: 347252426 },
  fozil: { login: 'Jumanovv', id: 356252056 },
  oqituvchi: { login: 'mamarizayev-mashrab', id: 138220052 },
};

// Fayl egalari ('/' bilan tugasa - papka). SKILL.md, 6-bo'lim bilan bir xil.
const OWNERS = {
  savron: [
    'src/sim/core/', 'src/view/GameScene.js', 'src/view/MapRenderer.js', 'src/view/CameraControl.js',
    'src/main.js', 'src/countries/index.js', 'src/countries/createAI.js', 'src/countries/_template/', 'src/countries/usa/',
    'package.json', 'package-lock.json', 'vite.config.js', 'eslint.config.js', '.eslintrc', '.eslintrc.js',
    '.eslintrc.json', '.eslintrc.cjs', '.eslintignore', '.nvmrc', '.gitignore', '.gitattributes', 'index.html', 'README.md',
    'CONTRACTS.md', '.github/CODEOWNERS',
  ],
  sardor: ['src/sim/units/', 'src/view/UnitRenderer.js', 'src/view/Selection.js', 'src/countries/russia/'],
  salohiddin: [
    'src/sim/economy/', 'src/sim/balance/', 'tools/validate.js', 'src/view/BuildingRenderer.js',
    'src/view/BuildMenu.js', 'src/countries/britain/',
  ],
  fozil: [
    'src/sim/ai/', 'src/view/HUD.js', 'src/view/Minimap.js', 'src/view/StatsPanel.js', 'src/view/MenuScene.js',
    'src/view/ResultScene.js', 'tools/tournament.js', 'public/tournament-results.json', '.github/workflows/',
    'src/countries/uzbekistan/',
  ],
};
const SHARED = ['PROGRESS.md', 'tests/'];
// src/xarita/ va tools/xarita.js — xarita rejasi: faqat o'qituvchi boshqaradi
const TEACHER_ONLY = [
  'CLAUDE.md', 'docs/', '.claude/', 'jurnal/README.md', '.github/jamoa-bot/', '.github/workflows/jamoa-bot.yml',
  'src/xarita/', 'tools/xarita.js', 'src/view/FogRenderer.js', 'src/view/CloudRenderer.js', 'src/view/RelyefRenderer.js',
];

const NAMES = { savron: 'Savron', sardor: 'Sardor', salohiddin: 'Salohiddin', fozil: 'Fozil', oqituvchi: "O'qituvchi" };

const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();

function run(cmd, args) {
  try {
    const output = execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 15000 });
    return args.includes('-z') ? output : output.trim();
  } catch {
    return null;
  }
}

function block(lines) {
  process.stderr.write(
    "⛔ JAMOA QO'RIQCHISI buyruqni to'xtatdi.\n" +
      lines.map((l) => '- ' + l).join('\n') +
      "\nO'quvchiga sababini sodda tushuntir va jamoa-ishi skillidagi ko'rsatma bo'yicha to'g'rila. " +
      "Qo'riqchini aylanib o'tishga urinma. Agar bu to'xtatish noto'g'ri bo'lsa yoki skillda yechim " +
      "yo'q bo'lsa, sessiya oxirida SKILL-TAKLIF Issue yoz (skill, 9-bo'lim).\n",
  );
  process.exit(2);
}

function matches(file, patterns) {
  return patterns.some((p) => (p.endsWith('/') ? file.startsWith(p) : file === p));
}

// Faqat origin/main dagi ro'yxat. Muddat Toshkent vaqti bilan oxirgi kunni ham qamraydi.
function permission(login, branch) {
  const raw = run('git', ['show', 'origin/main:.claude/ruxsat.json']);
  if (!raw) return { error: "origin/main da ruxsat.json yo'q. git fetch origin main qiling." };
  let entries;
  try { entries = JSON.parse(raw)?.ruxsatlar; } catch { /* noto'g'ri JSON */ }
  if (!Array.isArray(entries)) return { error: "ruxsat.json shakli noto'g'ri." };
  const mine = entries.filter(r => typeof r?.login === 'string' && r.login.toLowerCase() === login.toLowerCase());
  if (!mine.length) return { error: login + " uchun ruxsat yo'q." };
  const exact = mine.filter(r => r.branch === branch);
  if (!exact.length) return { error: branch + " branchiga ruxsat berilmagan." };
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tashkent' }).format(new Date());
  const paths = [];
  for (const { muddat, fayllar } of exact) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(muddat) || !Number.isFinite(Date.parse(muddat)) ||
        new Date(muddat).toISOString().slice(0, 10) !== muddat || muddat < today) continue;
    if (Array.isArray(fayllar) && fayllar.every(p => typeof p === 'string' && p)) paths.push(...fayllar);
  }
  return paths.length ? { paths } : { error: "Ruxsat muddati o'tgan yoki yozuv yaroqsiz." };
}

// --- Kirish: Claude Code stdin orqali JSON beradi ---
let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  try {
    main(JSON.parse(raw || '{}'));
  } catch (e) {
    block([`Qo'riqchining o'zida xato: ${e.message}. O'qituvchiga ayting.`]);
  }
});

// Matn qismlarini (heredoc, qo'shtirnoq ichidagi commit/PR matni) olib tashlaymiz:
// "--admin" yoki "--force" so'zi PR tavsifida yozilgan bo'lsa, bu buyruq emas.
function stripText(cmd) {
  return cmd
    .replace(/<<-?\s*['"]?(\w+)['"]?[^\n]*\n[\s\S]*?\n\s*\1[ \t]*(?=\n|$)/g, ' ')
    .replace(/@'[\s\S]*?\n'@/g, ' ') // PowerShell here-string
    // Avval qo'shtirnoq (ko'p qatorli ham): o'zbekcha matndagi apostrof (Qo'riqchi) ichida qoladi
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/'[^']*'/g, "''");
}

function main(input) {
  const command = stripText(String(input?.tool_input?.command || ''));
  const git = String.raw`\bgit(?:\s+-C\s+\S+)?\s+`;

  const isCommit = new RegExp(git + 'commit\\b').test(command);
  const isPush = new RegExp(git + 'push\\b').test(command);
  const isPrCreate = /\bgh\s+pr\s+create\b/.test(command);
  const isGhWrite = /\bgh\s+(?:pr\s+(?:create|merge|review|comment|close|edit|ready)|issue\s+(?:create|comment|close|edit))\b/.test(command);

  // 1) Xavfli buyruqlar - hamma uchun taqiqlangan
  const dangers = [
    [new RegExp(git + 'push\\b[^\\n;&|]*(?:\\s--force\\b|\\s--force-with-lease\\b|\\s-f\\b|\\s\\+\\S)'), 'force push sheriklarning ishini o\'chirib yuborishi mumkin'],
    [new RegExp(git + 'reset\\s+[^\\n;&|]*--hard\\b'), '`git reset --hard` saqlanmagan ishni butunlay o\'chiradi'],
    [new RegExp(git + 'clean\\s+-\\w*f'), '`git clean -f` fayllarni qaytarib bo\'lmaydigan qilib o\'chiradi'],
    [new RegExp(git + 'branch\\s+[^\\n;&|]*-D\\b'), "`git branch -D` merge qilinmagan ishni o'chiradi (`-d` ishlating)"],
    [new RegExp(git + 'rebase\\b'), "jamoada `rebase` ishlatilmaydi, o'rniga `git merge origin/main`"],
    [new RegExp(git + '(?:commit|push|merge)\\b[^\\n;&|]*--no-verify\\b'), '`--no-verify` tekshiruvlarni chetlab o\'tadi'],
    [/\bgh\s+pr\s+merge\b[^\n;&|]*--admin\b/, "`--admin` main himoyasini chetlab o'tadi: buni faqat o'qituvchi o'zi qiladi"],
  ];
  const hit = dangers.filter(([re]) => re.test(command)).map(([, why]) => why);
  if (hit.length) block(hit);

  if (!isCommit && !isPush && !isGhWrite) process.exit(0); // tekshiradigan narsa yo'q

  const problems = [];

  // 2) Kim?
  const ism = run('git', ['config', 'jamoa.ism']);
  if (!ism || !TEAM[ism]) {
    block([
      "Bu kompyuterda kim ishlayotgani sozlanmagan (`git config --local jamoa.ism` bo'sh yoki noto'g'ri).",
      "jamoa-ishi skillidagi \"2. Birinchi marta sozlash\" bo'limini bajaring.",
    ]);
  }
  const me = TEAM[ism];
  const name = NAMES[ism];

  const ghLogin = run('gh', ['api', 'user', '--jq', '.login']);
  if (!ghLogin) {
    problems.push("GitHub CLI (`gh`) o'rnatilmagan yoki kirilmagan. 2.3-qadam: `gh auth login`, keyin `gh auth setup-git`.");
  } else if (ghLogin.toLowerCase() !== me.login.toLowerCase()) {
    problems.push(
      `GitHub'da hozir \`${ghLogin}\` akkaunti kirgan, lekin bu kompyuter ${name} (\`${me.login}\`) uchun sozlangan. ` +
        `Boshqa odam nomidan push qilib bo'lmaydi. \`gh auth switch --user ${me.login}\` yoki \`gh auth login\`.`,
    );
  }

  let grant;
  if (isCommit || isPush || (isPrCreate && ism !== 'oqituvchi')) {
    const email = run('git', ['config', 'user.email']) || '';
    const want = `${me.id}+${me.login}@users.noreply.github.com`;
    if (ism !== 'oqituvchi' && email.toLowerCase() !== want.toLowerCase()) {
      problems.push(`Commit emaili \`${email || "(bo'sh)"}\`, kerakli: \`${want}\` (git config --local user.email).`);
    }

    const origin = run('git', ['remote', 'get-url', 'origin']) || '';
    if (!origin.toLowerCase().replace(/\.git$/, '').endsWith(REPO.toLowerCase())) {
      problems.push(`\`origin\` = \`${origin}\`. Faqat https://github.com/${REPO} ga push qilinadi.`);
    }

    // Buyruqning o'zida avval branch almashtirilsa ("git switch -c x && ... && git push"),
    // hook hozirgi emas, o'sha (oxirgi) branch'ni tekshiradi
    const switches = [...command.matchAll(new RegExp(git + '(?:switch\\s+(?:-[cC]\\s+)?|checkout\\s+(?:-[bB]\\s+)?)([\\w./-]+)', 'g'))]
      .map((m) => m[1])
      .filter((b) => !b.startsWith('-'));
    const branch = switches.length ? switches[switches.length - 1] : run('git', ['branch', '--show-current']) || '';
    if (branch === 'main' || branch === 'master') {
      problems.push("Siz `main` branch'idasiz. main'ga to'g'ridan-to'g'ri commit/push yo'q: `git switch -c " + ism + "/<vazifa>`.");
    } else if (ism !== 'oqituvchi' && ghLogin && branch && !branch.startsWith(ism + '/')) {
      grant = permission(ghLogin, branch);
      if (grant.error) problems.push(grant.error);
      if (grant.paths && isCommit) {
        // PreToolUse faqat hozirgi indeksni ko'radi. -a va pathspec indeksdan tashqari fayllarni ham oladi.
        const args = command.match(new RegExp(git + 'commit\\b([^\\n;&|]*)'))[1];
        const flags = args.replace(/(?:^|\s)(?:-m|--message)(?:=|\s+)\S+/g, ' ').trim();
        if (flags || /\bgit\s+add\b/.test(command)) {
          problems.push("Ruxsat bilan avval git add ni alohida bajaring, keyin git commit -m \"izoh\" qiling.");
        }
      }
      if (grant.paths && isPush) {
        const args = command.match(new RegExp(git + 'push\\b([^\\n;&|]*)'))[1].trim().split(/\s+/);
        const refs = args.filter(t => !['-u', '--set-upstream'].includes(t));
        const [remote, ref] = refs;
        const [src, dst = branch] = (ref || '').split(':');
        if (refs.length !== 2 || remote !== 'origin' || !['HEAD', branch, 'refs/heads/' + branch].includes(src)
            || ![branch, 'refs/heads/' + branch].includes(dst)) {
          problems.push('Ruxsat bilan push: git push -u origin ' + branch);
        }
      }
    } else if (!branch.startsWith(ism + '/')) {
      problems.push(`Branch \`${branch}\` ${name}ga tegishli emas. Branch nomi \`${ism}/<vazifa>\` bo'lishi kerak.`);
    }

    // push'da main'ga yuborish urinishi: "git push origin main", "HEAD:main"
    const pushArgs = command.match(new RegExp(git + 'push\\b([^\\n;&|]*)'));
    if (pushArgs) {
      const tokens = pushArgs[1].trim().split(/\s+/);
      if (tokens.some((t) => /^(?:\S*:)?(?:refs\/heads\/)?(?:main|master)$/.test(t))) {
        problems.push("main'ga push qilib bo'lmaydi. O'z branch'ingizni push qiling va PR oching.");
      }
    }
  }

  // 3) Nima? Commit, push va PR ochishda branch'dagi fayllar egasini tekshiramiz
  if ((isPush || isPrCreate || isCommit) && ism !== 'oqituvchi') {
    const staged = isCommit ? ['--cached', '--merge-base', 'origin/main'] : ['origin/main...HEAD'];
    const diff = run('git', ['diff', '--no-renames', '--name-only', '-z', ...staged]);
    if (diff === null) problems.push("Fayllarni tekshirib bo'lmadi. git fetch origin main qiling.");
    if (diff) {
      const contractOnMain = run('git', ['cat-file', '-e', 'origin/main:CONTRACTS.md']) !== null;
      const allowed = [...OWNERS[ism], ...SHARED, `jurnal/${ism}.md`];
      const foreign = diff.split('\0').filter(Boolean).filter((f) => {
        if (f.toLowerCase() === '.claude/ruxsat.json') return true;
        if (grant?.paths) return !matches(f, grant.paths);
        if (matches(f, TEACHER_ONLY)) return true; // o'qituvchi fayllari (bot ham) - Fozilning .github/workflows/ ichida bo'lsa ham
        if (matches(f, allowed)) return false;
        if (f.startsWith('jurnal/')) return true; // begona jurnal - har doim begona
        // 0-bosqich istisnosi: kontrakt hali main'da yo'q - Savron hamma stub'larni yozadi
        if (ism === 'savron' && !contractOnMain) return false;
        return true;
      });
      if (foreign.length) {
        problems.push(
          `Bu branch'da ${name}ga tegishli bo'lmagan fayllar o'zgargan: ${foreign.map((f) => '`' + f + '`').join(', ')}. ` +
            "Ularni qaytaring (`git checkout origin/main -- <fayl>`, keyin commit) va egasiga SO'ROV yozing.",
        );
      }
    }
  }

  if (problems.length) block(problems);
  process.exit(0);
}
