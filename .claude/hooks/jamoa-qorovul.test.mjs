// Qo'riqchi testlari (egasi: o'qituvchi). Ishga tushirish: node .claude/hooks/jamoa-qorovul.test.mjs
// Qo'riqchiga yangi qoida qo'shilganda shu ro'yxatga yangi holat ham qo'shiladi (skill, 9.3).
//
// Testlar HAR jamoa a'zosining kompyuterida bir xil natija beradi (Issue #10):
//   {self}  - shu kompyuterda gh'ga kirgan odam (haqiqiy login bo'yicha aniqlanadi);
//   {other} - boshqa jamoa a'zosi (begona akkaunt holatlari uchun).
// Qo'riqchining o'zida login'ni soxtalashtirish yo'li ATAYLAB yo'q: aks holda uni aylanib o'tish mumkin bo'lardi.
// Testlar git config jamoa.ism ni vaqtincha o'zgartiradi va oxirida asl qiymatini qaytaradi.

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(here, '..', '..');
const hook = path.join(here, 'jamoa-qorovul.mjs');

// jamoa-qorovul.mjs dagi TEAM bilan bir xil
const LOGINS = {
  savron: 'Savronbek12',
  sardor: 'saxobesanov2-hash',
  salohiddin: 'alizoyka-cloud',
  fozil: 'Jumanovv',
  oqituvchi: 'mamarizayev-mashrab',
};

const git = (...a) => spawnSync('git', a, { cwd: dir, encoding: 'utf8' });
const original = git('config', '--local', 'jamoa.ism').stdout.trim();
const setIsm = (v) => (v ? git('config', '--local', 'jamoa.ism', v) : git('config', '--local', '--unset', 'jamoa.ism'));

const ghLogin = (spawnSync('gh', ['api', 'user', '--jq', '.login'], { encoding: 'utf8' }).stdout || '').trim();
const self = Object.keys(LOGINS).find((k) => LOGINS[k].toLowerCase() === ghLogin.toLowerCase()) || null;
const other = self === 'sardor' ? 'salohiddin' : 'sardor';

// [jamoa.ism, buyruq, kutilgan exit kodi]. {self} va {other} ism bilan almashtiriladi.
const cases = [
  [null, 'ls -la', 0],
  [null, 'git status', 0],
  [null, 'git commit -m x', 2],
  // Xavfli buyruqlar - akkauntdan qat'i nazar hamma uchun taqiqlangan
  ['{self}', 'git push --force origin {self}/x', 2],
  ['{self}', 'git push origin +{self}/x', 2],
  ['{self}', 'git push origin main', 2],
  ['{self}', 'git push origin HEAD:main', 2],
  ['{self}', 'git reset --hard HEAD~1', 2],
  ['{self}', 'git clean -fd', 2],
  ['{self}', 'git branch -D foo', 2],
  ['{self}', 'git branch -d foo', 0],
  ['{self}', 'git rebase origin/main', 2],
  ['{self}', 'gh pr merge 3 --admin', 2],
  ['{self}', 'git commit --no-verify -m x', 2],
  ['{self}', 'gh pr view 3', 0],
  // Matn ichidagi so'zlar buyruq emas
  ['{self}', "cat > f.md <<'EOF'\nmatn: gh pr merge --admin, git commit --no-verify, git push --force\nEOF\ngh pr view 3", 0],
  ['{self}', "cat > f.md <<'EOF'\nok\nEOF\ngit push --force origin x", 2],
  ['{self}', 'git switch {self}/test && git commit -m "Qo\'riqchi: git switch -c ni va push --force ni\n\nCo-Authored-By: x"', 0],
  // Bitta buyruq ichida branch almashtirish: hook yangi branch'ni tekshiradi
  ['{self}', 'git switch main && git commit -m x', 2],
  ['{self}', 'git switch -c {self}/yangi && git commit -m x', 0],
  ['{self}', 'git switch -c {other}/yangi && git commit -m x', 2],
  // Begona akkaunt: kompyuter {other} uchun sozlangan, gh'da esa {self} kirgan
  ['{other}', 'git commit -m x', 2],
  ['{other}', 'git push -u origin {other}/x', 2],
  ['{other}', 'gh pr review 3 --approve --body ok', 2],
  ['{other}', 'gh issue create --label skill-taklif --title t --body-file f.md', 2],
];

if (!self) {
  console.log(`gh'da jamoa a'zosi kirmagan (login: "${ghLogin || "yo'q"}"). Avval: gh auth login (skill, 2.3).`);
  process.exit(1);
}
const fill = (s) => s.replaceAll('{self}', self).replaceAll('{other}', other);

let fail = 0;
try {
  for (const [ismT, cmdT, want] of cases) {
    const ism = ismT && fill(ismT);
    const cmd = fill(cmdT);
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
console.log(`\nKompyuter: ${self} (${ghLogin})`);
console.log(fail ? `${fail} ta test YIQILDI` : `Hammasi to'g'ri (${cases.length} ta)`);
process.exit(fail ? 1 : 0);
