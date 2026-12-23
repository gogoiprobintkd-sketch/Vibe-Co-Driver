// Tests setup, the brake, the advice and the progress page on a throwaway project.
//
//   node test/tools.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { judge } from '../co-driver/brake.mjs';
import { MUST_LET_THROUGH, MUST_PAUSE } from './brake-commands.mjs';

const FAKE_KEY = 'sk_' + 'live_' + 'EXAMPLEexample1234';
const LIMIT_FOR_LOVABLE = 10_000;

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const project = fs.mkdtempSync(path.join(os.tmpdir(), 'co-driver-'));
let checks = 0;
let failures = 0;

try {
  execFileSync('git', ['-C', project, 'init', '-q']);
  testSetup();
  testBrakeOnCommands();
  testBrakeOnSecrets();
  testBrakeInEachTool();
  testAdvice();
  testConnections();
  testProgressPage();
  testTextForAppBuilders();
} finally {
  fs.rmSync(project, { recursive: true, force: true });
}
console.log(failures === 0 ? `All ${checks} passed` : `${failures} of ${checks} failed`);
process.exitCode = failures === 0 ? 0 : 1;

function testSetup() {
  const ownHook = { matcher: 'X', hooks: [] };
  const ownSettings = { permissions: { allow: ['Read'] }, hooks: { PreToolUse: [ownHook] } };
  write('AGENTS.md', '# Mine\nUse tabs.\n');
  write('CLAUDE.md', 'My notes\n');
  write('.claude/settings.json', JSON.stringify(ownSettings));

  const changedFiles = ['AGENTS.md', 'CLAUDE.md', '.claude/settings.json', '.cursor/hooks.json'];
  expect(run('setup.mjs', [project]).status === 0, 'setup runs');
  const afterFirst = changedFiles.map(read).join();
  run('setup.mjs', [project]);
  expect(changedFiles.map(read).join() === afterFirst, 'a second setup changes nothing');
  expect(read('AGENTS.md').startsWith('# Mine\nUse tabs.'), 'setup keeps own rules');
  expect(read('CLAUDE.md').startsWith('My notes'), 'setup keeps own notes');
  const settings = JSON.parse(read('.claude/settings.json'));
  expect(settings.permissions.allow[0] === 'Read', 'setup keeps own permissions');
  expect(settings.hooks.PreToolUse.length === 2, 'setup keeps own hooks');

  testUpdate();

  write('.gemini/settings.json', '{broken');
  const rulesBefore = read('AGENTS.md');
  expect(run('setup.mjs', [project]).status === 1, 'setup stops on a broken settings file');
  expect(read('AGENTS.md') === rulesBefore, 'and changes nothing');
  write('.gemini/settings.json', '{}');
}

// People change our files. An update must not throw their work away.
function testUpdate() {
  const ignored = read('.gitignore');
  expect(ignored.includes('.env') && ignored.includes('!.env.example'), 'setup keeps secrets out of Git');

  const changedFile = 'co-driver/checks/data.md';
  write(changedFile, 'My own data rules');
  write('co-driver/my-notes.md', 'Mine');
  const answer = run('setup.mjs', [project]).stdout;
  expect(answer.includes('checks/data.md'), 'an update names the file you had changed');
  expect(read('co-driver/my-changed-files/checks/data.md') === 'My own data rules', 'and keeps your version');
  expect(read(changedFile) !== 'My own data rules', 'and installs the new one');
  expect(read('co-driver/my-notes.md') === 'Mine', 'an update leaves your own files alone');

  const listFile = 'co-driver/installed.json';
  const installed = JSON.parse(read(listFile));
  write('co-driver/old-rule.md', 'old');
  installed.files['old-rule.md'] = 'made by an older version';
  write(listFile, JSON.stringify(installed));
  run('setup.mjs', [project]);
  expect(!fs.existsSync(path.join(project, 'co-driver/old-rule.md')), 'an update removes what is no longer used');
  fs.rmSync(path.join(project, 'co-driver/my-changed-files'), { recursive: true });
}

function testBrakeOnCommands() {
  for (const command of MUST_PAUSE) expect(judgeCommand(command) !== null, 'pauses: ' + command);
  for (const command of MUST_LET_THROUGH) expect(judgeCommand(command) === null, 'lets through: ' + command);
  const throughConnection = judge('mcp__supabase__execute_sql', { query: 'truncate orders' }, project);
  expect(throughConnection !== null, 'pauses database text sent through a connection');
  expect(judge('mcp__supabase__delete_branch', { id: 'x' }, project) !== null, 'pauses a deleting connection');
  expect(judge('mcp__supabase__list_tables', {}, project) === null, 'lets a reading connection through');
}

function testBrakeOnSecrets() {
  write('.env', 'A=1');
  write('.gitignore', '');
  expect(judgeCommand('git add .') !== null, 'pauses git add when .env is not ignored');
  write('.gitignore', '.env\n');
  expect(judgeCommand('git add .') === null, 'git add is fine when .env is ignored');

  const writing = (file, content) => judge('Write', { file_path: file, content }, project);
  expect(writing('a.js', FAKE_KEY) !== null, 'pauses a key written in code');
  expect(writing('.env', FAKE_KEY) === null, 'a key in .env is fine');
  expect(writing('menu.sql', 'drop table x') === null, 'writing a file with database text is fine');
}

function testBrakeInEachTool() {
  const dangerous = { tool_name: 'Bash', tool_input: { command: 'rm -rf src' }, cwd: project };
  const harmless = { tool_name: 'Bash', tool_input: { command: 'ls' }, cwd: project };
  const forCursor = { command: 'rm -rf src', cwd: project };

  expect(decisionOf(askBrake('claude', dangerous)) === 'ask', 'Claude Code asks the person');
  expect(askBrake('claude', harmless) === null, 'Claude Code lets ls through');
  expect(decisionOf(askBrake('codex', dangerous)) === 'deny', 'Codex says no');
  expect(askBrake('cursor', forCursor).permission === 'ask', 'Cursor asks the person');
  expect(askBrake('gemini', dangerous).decision === 'deny', 'Gemini says no');
  const unreadable = run('co-driver/brake.mjs', ['claude'], '{oops').stdout;
  expect(decisionOf(JSON.parse(unreadable)) === 'ask', 'asks when it cannot read the command');
}

function testAdvice() {
  write('index.html', '<h1>Hi</h1>');
  expect(adviceSays('pages only: Netlify'), 'advice for pages only');

  write('server.js', 'createServer(app).listen(3000);\nfs.writeFileSync("orders.json", orders);\n');
  expect(adviceSays('server that stays on') && adviceSays('erase'), 'advice for a server that saves files');

  const dependencies = { next: '1', '@supabase/supabase-js': '1', stripe: '1' };
  fs.rmSync(path.join(project, 'server.js'));
  write('package.json', JSON.stringify({ dependencies }));
  write('vercel.json', '{}');
  write('public/video.mp4', Buffer.alloc(26_000_000));
  const mustSay = ['already set up for Vercel', 'video.mp4 (26.0 MB)', 'Files over 25 MB', 'supabase:', 'stripe:'];
  for (const words of mustSay) expect(adviceSays(words), 'advice says: ' + words);
  expect(!adviceSays('firebase:'), 'advice does not offer what is not used');
}

function testConnections() {
  write('.mcp.json', '{"mcpServers":{"mine":{"command":"x"}}}');
  run('co-driver/advise.mjs', ['add', 'supabase', '--ref', 'abcd1234']);
  const { mcpServers } = JSON.parse(read('.mcp.json'));
  const readOnlyAddress = 'https://mcp.supabase.com/mcp?read_only=true&project_ref=abcd1234';
  expect(mcpServers.supabase.url === readOnlyAddress, 'adds a read-only connection');
  expect(mcpServers.mine !== undefined, 'keeps other connections');
  expect(run('co-driver/advise.mjs', ['add', 'nope']).status === 1, 'refuses an unknown name');
  const trick = run('co-driver/advise.mjs', ['add', 'supabase', '--ref', 'a&read_only=false']);
  expect(trick.status === 1, 'refuses an odd project id');
}

function testProgressPage() {
  write('PROGRESS.md', `# Progress

**Building:** <script>alert(1)</script> tiffin
**For:** neighbours
**Now at:** lesson 5
**Next step:** owner list

## Map
Build order: [x] menu [x] order [ ] owner list

## Checks
- one open problem
`);
  run('co-driver/progress.mjs');
  const page = read('progress.html');
  expect(page.includes('2 of 3 done'), 'progress page counts steps');
  expect(page.includes('Drive (you are here)'), 'progress page shows the place on the road');
  expect(page.includes('one open problem'), 'progress page shows open problems');
  expect(!page.includes('<script>'), 'progress page shows code as text');
}

function testTextForAppBuilders() {
  const file = fs.readFileSync(path.join(repo, 'APP-BUILDERS.md'), 'utf8');
  const box = file.match(/```text\n([\s\S]*?)```/)[1];
  expect(box.length < LIMIT_FOR_LOVABLE, `app builder text fits, it has ${box.length} characters`);
}

function judgeCommand(command) {
  return judge('Bash', { command }, project);
}

function askBrake(tool, request) {
  const answer = run('co-driver/brake.mjs', [tool], JSON.stringify(request)).stdout;
  return answer === '' ? null : JSON.parse(answer);
}

function decisionOf(answer) {
  return answer.hookSpecificOutput.permissionDecision;
}

function adviceSays(words) {
  return run('co-driver/advise.mjs').stdout.includes(words);
}

function run(script, words = [], input = '') {
  const options = { cwd: project, encoding: 'utf8', input };
  return spawnSync(process.execPath, [path.join(repo, script), ...words], options);
}

function write(name, content) {
  const file = path.join(project, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function read(name) {
  return fs.readFileSync(path.join(project, name), 'utf8');
}

function expect(isTrue, message) {
  checks += 1;
  if (isTrue) return;
  failures += 1;
  console.log('FAIL  ' + message);
}
