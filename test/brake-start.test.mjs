// Starts the brake exactly as each AI tool would, from a folder deep inside the project, in every terminal we have.
//
//   node test/brake-start.test.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const project = fs.mkdtempSync(path.join(os.tmpdir(), 'brake start ')); // The space is on purpose.
const deepFolder = path.join(project, 'src', 'pages');
const TERMINALS = process.platform === 'win32'
  ? [['cmd', '/d', '/s', '/c'], ['powershell', '-NoProfile', '-Command'], ['bash', '-c']]
  : [['sh', '-c'], ['bash', '-c']];
let failures = 0;

fs.mkdirSync(deepFolder, { recursive: true });
spawnSync(process.execPath, [path.join(root, 'setup.mjs'), project]);
for (const terminal of TERMINALS) testTerminal(terminal);
fs.rmSync(project, { recursive: true, force: true });
console.log(failures === 0 ? 'All passed' : `${failures} failed`);
process.exitCode = failures === 0 ? 0 : 1;

function testTerminal(terminal) {
  const codex = readSettings('.codex/hooks.json').hooks.PreToolUse[0].hooks[0].command;
  const gemini = readSettings('.gemini/settings.json').hooks.BeforeTool[0].hooks[0].command;
  const cursor = readSettings('.cursor/hooks.json').hooks.beforeShellExecution[0].command;
  const command = 'rm -rf src';
  check(terminal, codex, { tool_name: 'Bash', tool_input: { command } }, '"permissionDecision":"deny"');
  check(terminal, gemini, { tool_name: 'run_shell_command', tool_input: { command } }, '"decision":"deny"');
  check(terminal, cursor, { command }, '"permission":"ask"');
}

function readSettings(name) {
  return JSON.parse(fs.readFileSync(path.join(project, name), 'utf8'));
}

function check([program, ...options], brake, request, expected) {
  const isCmd = program === 'cmd';
  const words = [...options, isCmd ? `"${brake}"` : brake];
  const answer = spawnSync(program, words, {
    cwd: deepFolder,
    input: JSON.stringify(request),
    encoding: 'utf8',
    windowsVerbatimArguments: isCmd,
  });
  if (answer.stdout?.includes(expected)) return;
  failures += 1;
  console.log(`FAIL  ${program}: wanted ${expected}, got ${answer.stdout} ${answer.stderr}`);
}
