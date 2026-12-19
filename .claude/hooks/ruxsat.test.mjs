import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';

const hook = fileURLToPath(new URL('./jamoa-qorovul.mjs', import.meta.url));
const branch = 'oqituvchi/vertolyot';
const members = [
  ['savron', 'Savronbek12', 338201794],
  ['sardor', 'saxobesanov2-hash', 349329376],
  ['salohiddin', 'alizoyka-cloud', 347252426],
  ['fozil', 'Jumanovv', 356252056],
];

// Only gh is mocked. The hook reads actual Git refs, index and commits.
function fixture(t, [name, login, id] = members[0], overrides = {}, localOnly = false) {
  const cwd = mkdtempSync(join(tmpdir(), 'ruxsat-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, stdio: 'pipe' });
  function stage(file, text = 'test') {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    writeFileSync(join(cwd, file), text);
    git('add', file);
  }
  git('init', '-b', branch);
  git('config', 'jamoa.ism', name);
  git('config', 'user.name', name);
  git('config', 'user.email', id + '+' + login + '@users.noreply.github.com');
  git('config', 'commit.gpgsign', 'false');
  git('remote', 'add', 'origin', 'https://github.com/tort-davlat-2026/my_team_game.git');
  const entry = { login, branch, fayllar: ['src/sim/', 'docs/qonun/02-jang.md', 'jurnal/oqituvchi.md'], muddat: '2099-12-20', sabab: 'test', ...overrides };
  const put = () => stage('.claude/ruxsat.json', JSON.stringify({ ruxsatlar: [entry] }));
  stage('CONTRACTS.md');
  if (!localOnly) put();
  git('commit', '-m', 'base');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  if (localOnly) {
    put();
    git('restore', '--staged', '.claude/ruxsat.json');
  }
  function check(command, status, reason, account = login) {
    const mock = "import cp from 'node:child_process'; import {syncBuiltinESMExports} from 'node:module'; const run=cp.execFileSync; cp.execFileSync=(cmd,...a)=>cmd==='gh'?" + JSON.stringify(account) + ":run(cmd,...a); syncBuiltinESMExports();";
    const result = spawnSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(mock), hook], {
      cwd, env: { ...process.env, CLAUDE_PROJECT_DIR: cwd }, encoding: 'utf8',
      input: JSON.stringify({ tool_input: { command } }),
    });
    assert.equal(result.status, status, result.stderr);
    if (reason) assert.match(result.stderr, reason);
  }
  return { check, stage, git };
}

for (const member of members) test(member[0] + ' delegated commit, push and PR', t => {
  const { check, stage, git } = fixture(t, member);
  stage('src/sim/units/air.js');
  stage('docs/qonun/02-jang.md');
  stage('jurnal/oqituvchi.md');
  check('git commit -m air', 0);
  git('commit', '-m', 'air');
  check('git push -u origin ' + branch, 0);
  check('gh pr create', 0);
});
for (const [label, overrides, reason] of [
  ['expired', { muddat: '2001-01-01' }, /muddati/],
  ['wrong login', { login: 'Jumanovv' }, /Savronbek12 uchun/],
  ['wrong branch', { branch: branch + '2' }, /branchiga/],
  ['invalid date', { muddat: '2099-02-30' }, /yaroqsiz/],
  ['local only', {}, /origin\/main da/],
]) test(label, t => fixture(t, members[0], overrides, label === 'local only').check('git commit -m air', 2, reason));

test('scope, account and main protection', t => {
  const { check, stage, git } = fixture(t);
  check('git commit -am air', 2, /git add/);
  check('git push origin HEAD:main', 2, /main.ga push/);
  check('git push --force origin HEAD', 2, /force push/);
  check('git commit -m air', 2, /Jumanovv/, 'Jumanovv');
  stage('docs/qonun/02-jang.md.bak');
  stage('src/simulation/other.js');
  stage('src/countries/usa/config.js');
  check('git commit -m bad', 2, /02-jang.md.bak.*usa.*simulation/);
  git('commit', '-m', 'bad');
  check('git push origin HEAD', 2, /simulation/);
  check('gh pr create', 2, /simulation/);
});
test('permission file remains teacher only', t => {
  const { check, stage } = fixture(t, members[0], { fayllar: ['.claude/'] });
  stage('.claude/ruxsat.json', '{}');
  check('git commit -m bad', 2, /ruxsat.json/);
});
