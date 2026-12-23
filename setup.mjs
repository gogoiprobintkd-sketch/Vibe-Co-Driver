#!/usr/bin/env node
// Puts Vibe Co-Driver into your project. Keeps everything that is already there. Safe to run again.
//
//   node setup.mjs ../my-app               add it to my-app
//   node setup.mjs ../my-app --no-brake    the same, without the brake
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson, writeJson } from './co-driver/tools/files.mjs';
import { installFiles } from './co-driver/tools/install-files.mjs';

const OUR_RULES_START = '<!-- vibe-co-driver -->';
const OUR_RULES_END = '<!-- /vibe-co-driver -->';
const SECONDS_TO_WAIT = 10;
const OLDEST_NODE = 22;
const NEVER_IN_GIT = ['.env', '.env.*', '!.env.example', 'co-driver/pictures/', 'progress.html'];

const words = process.argv.slice(2);
const wantsBrake = !words.includes('--no-brake');
const ourFolder = path.dirname(fileURLToPath(import.meta.url));
const projectFolder = path.resolve(words.find(word => !word.startsWith('--')) ?? '.');
const inProject = name => path.join(projectFolder, name);

main();

function main() {
  stopIfNodeIsOld();
  stopIfFolderIsWrong();
  // Read all settings first. If one is broken, we stop before anything has changed.
  const settings = wantsBrake ? readBrakeSettings() : {};

  const done = ['co-driver/', 'CLAUDE.md', 'GEMINI.md'];
  const { version } = readJson(path.join(ourFolder, 'version.json'));
  const putAside = installFiles(path.join(ourFolder, 'co-driver'), inProject('co-driver'), version);
  done.push(addRules());
  pointToRules('CLAUDE.md');
  pointToRules('GEMINI.md');
  if (wantsBrake) done.push(...addBrake(settings));
  if (protectSecrets()) done.push('.gitignore');

  console.log(`Vibe Co-Driver ${version} is ready. Added or updated:`);
  for (const name of done) console.log('  ' + name);
  if (putAside.length > 0) {
    console.log('\nYou had changed these files. Your versions are kept in co-driver/my-changed-files:');
    for (const name of putAside) console.log('  ' + name);
  }
  console.log('\nNow open this folder in your AI tool again and say "Start", or "Check my app".');
  if (wantsBrake) {
    console.log('If the tool asks whether to trust the brake (a "hook"), read co-driver/brake.mjs and say yes.');
  }
}

function stopIfNodeIsOld() {
  const version = Number(process.versions.node.split('.')[0]);
  if (version >= OLDEST_NODE) return;
  stop(`This needs Node.js ${OLDEST_NODE} or newer. You have ${version}. Get it from https://nodejs.org`);
}

function stopIfFolderIsWrong() {
  if (!fs.existsSync(projectFolder)) stop('This folder does not exist: ' + projectFolder);
  if (fs.realpathSync(ourFolder) === fs.realpathSync(projectFolder)) {
    stop('Give the folder of your own project, for example: node setup.mjs ../my-app');
  }
}

function stop(message) {
  console.error(message);
  process.exit(1);
}

// Our rules sit between two marks, so that a second run replaces only our part.
function addRules() {
  const file = inProject('AGENTS.md');
  const rules = fs.readFileSync(path.join(ourFolder, 'AGENTS.md'), 'utf8').trim();
  const ourPart = `${OUR_RULES_START}\n${rules}\n${OUR_RULES_END}\n`;
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, ourPart);
    return 'AGENTS.md';
  }
  const current = fs.readFileSync(file, 'utf8');
  const start = current.indexOf(OUR_RULES_START);
  const end = current.indexOf(OUR_RULES_END);
  if (start >= 0 && end >= 0) {
    const after = current.slice(end + OUR_RULES_END.length).replace(/^\r?\n/, '');
    fs.writeFileSync(file, current.slice(0, start) + ourPart + after);
  } else {
    fs.writeFileSync(file, current.trimEnd() + '\n\n' + ourPart);
  }
  return 'AGENTS.md (your own rules are kept)';
}

// Adds the names that must never be saved in Git, and keeps every line that is already there.
function protectSecrets() {
  const file = inProject('.gitignore');
  const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const lines = current.split(/\r?\n/).map(line => line.trim());
  const missing = NEVER_IN_GIT.filter(name => !lines.includes(name));
  if (missing.length === 0) return false;
  const before = current === '' ? '' : current.trimEnd() + '\n\n';
  fs.writeFileSync(file, `${before}# Secrets and files made by Vibe Co-Driver\n${missing.join('\n')}\n`);
  return true;
}

// Claude Code and Gemini read their own file first. One line there sends them to AGENTS.md.
function pointToRules(name) {
  const file = inProject(name);
  const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (/^@AGENTS\.md\s*$/m.test(current)) return;
  const before = current === '' ? '' : current.trimEnd() + '\n\n';
  fs.writeFileSync(file, before + '@AGENTS.md\n');
}

// Each AI tool has its own settings file, and its own way to say "run this before a command".
function brakeForEachTool() {
  const claudeHook = {
    type: 'command',
    command: 'node',
    args: ['${CLAUDE_PROJECT_DIR}/co-driver/brake.mjs', 'claude'],
    timeout: SECONDS_TO_WAIT,
  };
  const codexHook = { type: 'command', command: brakeCommand('codex'), timeout: SECONDS_TO_WAIT };
  const geminiHook = { type: 'command', command: brakeCommand('gemini'), timeout: SECONDS_TO_WAIT * 1000 };
  return [
    {
      file: '.claude/settings.json', moment: 'PreToolUse',
      entry: { matcher: 'Bash|PowerShell|Write|Edit|mcp__.*', hooks: [claudeHook] },
    },
    {
      file: '.codex/hooks.json', moment: 'PreToolUse',
      entry: { matcher: 'Bash|mcp__.*', hooks: [codexHook] },
    },
    {
      file: '.cursor/hooks.json', moment: 'beforeShellExecution',
      entry: { command: brakeCommand('cursor'), timeout: SECONDS_TO_WAIT },
    },
    {
      file: '.gemini/settings.json', moment: 'BeforeTool',
      entry: { matcher: 'run_shell_command|write_file|replace|mcp_.*', hooks: [geminiHook] },
    },
  ];
}

// Some tools start the brake from the folder they are working in, which may be deep inside the project.
// So this command walks up until it finds the brake. It has no $ or \, to work in every terminal.
function brakeCommand(tool) {
  const steps = [
    "let path=require('path'),up=path.dirname,folder=process.cwd(),brake='co-driver/brake.mjs'",
    "while(!require('fs').existsSync(path.join(folder,brake))&&folder!==up(folder))folder=up(folder)",
    `let words=[path.join(folder,brake),'${tool}']`,
    "process.exitCode=require('child_process').spawnSync(process.execPath,words,{stdio:'inherit'}).status",
  ];
  return `node -e "${steps.join(';')}"`;
}

function readBrakeSettings() {
  const settings = {};
  for (const { file } of brakeForEachTool()) {
    try {
      settings[file] = readJson(inProject(file));
    } catch {
      stop(`${file} is not valid JSON, so nothing was changed. Fix it, or run again with --no-brake.`);
    }
  }
  return settings;
}

function addBrake(settings) {
  const files = [];
  for (const { file, moment, entry } of brakeForEachTool()) {
    const current = settings[file];
    if (file.startsWith('.cursor')) current.version ??= 1;
    current.hooks ??= {};
    const others = (current.hooks[moment] ?? []).filter(hook => !isOurs(hook));
    current.hooks[moment] = [...others, entry];
    writeJson(inProject(file), current);
    files.push(file);
  }
  return files;
}

function isOurs(hook) {
  return JSON.stringify(hook).includes('co-driver/brake.mjs');
}
