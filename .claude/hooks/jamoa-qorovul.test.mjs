// Qo'riqchi testlari (egasi: o'qituvchi). Ishga tushirish: node .claude/hooks/jamoa-qorovul.test.mjs
// Qo'riqchiga yangi qoida qo'shilganda shu ro'yxatga yangi holat ham qo'shiladi (skill, 9.3).
// Eslatma: testlar git config jamoa.ism ni vaqtincha o'zgartiradi va oxirida asl qiymatini qaytaradi.
// "sardor" holatlari o'qituvchi akkaunti kirgan kompyuterda to'xtatilishini (exit 2) kutadi.

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(here, '..', '..');
const hook = path.join(here, 'jamoa-qorovul.mjs');

const git = (...a) => spawnSync('git', a, { cwd: dir, encoding: 'utf8' });
const original = git('config', '--local', 'jamoa.ism').stdout.trim();
const setIsm = (v) => (v ? git('config', '--local', 'jamoa.ism', v) : git('config', '--local', '--unset', 'jamoa.ism'));

// [jamoa.ism, buyruq, kutilgan exit kodi]
const cases = [
  [null, 'ls -la', 0],
  [null, 'git status', 0],
  [null, 'git commit -m x', 2],
  ['oqituvchi', 'git push --force origin oqituvchi/x', 2],
  ['oqituvchi', 'git push origin +oqituvchi/x', 2],
  ['oqituvchi', 'git push origin main', 2],
  ['oqituvchi', 'git push origin HEAD:main', 2],
  ['oqituvchi', 'git reset --hard HEAD~1', 2],
  ['oqituvchi', 'git clean -fd', 2],
  ['oqituvchi', 'git branch -D foo', 2],
  ['oqituvchi', 'git branch -d foo', 0],
  ['oqituvchi', 'git rebase origin/main', 2],
  ['oqituvchi', 'gh pr merge 3 --admin', 2],
  ['oqituvchi', 'git commit --no-verify -m x', 2],
  ['oqituvchi', 'gh pr view 3', 0],
  // Matn ichidagi so'zlar buyruq emas
  ['oqituvchi', "cat > f.md <<'EOF'\nmatn: gh pr merge --admin, git commit --no-verify, git push --force\nEOF\ngh pr view 3", 0],
  ['oqituvchi', "cat > f.md <<'EOF'\nok\nEOF\ngit push --force origin x", 2],
  // Ko'p qatorli, apostrofli commit matni ichidagi so'zlar buyruq emas
  ['oqituvchi', 'git switch oqituvchi/test && git commit -m "Qo\'riqchi: git switch -c ni va push --force ni\n\nCo-Authored-By: x" && git push', 0],
  // Bitta buyruq ichida branch almashtirish: hook yangi branch'ni tekshiradi
  ['oqituvchi', 'git switch main && git commit -m x', 2],
  ['oqituvchi', 'git switch -c oqituvchi/yangi && git commit -m x', 0],
  ['oqituvchi', 'git checkout -b oqituvchi/yangi && git push -u origin oqituvchi/yangi', 0],
  // Boshqa akkaunt (o'qituvchi kirgan kompyuterda Sardor nomidan)
  ['sardor', 'git push -u origin sardor/x', 2],
  ['sardor', 'gh pr review 3 --approve --body ok', 2],
  ['sardor', 'gh issue create --label skill-taklif --title t --body-file f.md', 2],
];

// "sardor" holatlari faqat Sardor akkaunti KIRMAGAN kompyuterda ma'noli (o'qituvchi kompyuteri)
const ghLogin = spawnSync('gh', ['api', 'user', '--jq', '.login'], { encoding: 'utf8' }).stdout?.trim();
const runCases = ghLogin === 'saxobesanov2-hash' ? cases.filter(([ism]) => ism !== 'sardor') : cases;

let fail = 0;
try {
  for (const [ism, cmd, want] of runCases) {
    setIsm(ism);
    const r = spawnSync('node', [hook], {
      input: JSON.stringify({ tool_input: { command: cmd } }),
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
    });
    const ok = r.status === want;
    if (!ok) fail++;
    console.log(`${ok ? 'OK  ' : 'FAIL'} [${ism ?? '-'}] exit ${r.status} (kutilgan ${want}) :: ${cmd.split('\n').join(' \\n ')}`);
    if (!ok && r.stderr) console.log('     ' + r.stderr.trim().split('\n').join('\n     '));
  }
} finally {
  setIsm(original || null);
}
console.log(fail ? `\n${fail} ta test YIQILDI` : `\nHammasi to'g'ri (${runCases.length} ta)`);
process.exit(fail ? 1 : 0);
