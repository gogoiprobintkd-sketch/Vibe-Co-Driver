#!/usr/bin/env node
// The real brake. Claude Code, Codex, Cursor and Gemini CLI run this before a command.
// It pauses a few dangerous commands and asks for a person.
// It only reads the command. It sends nothing anywhere.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMAND_DANGERS, DATABASE_DANGERS, EASY_TO_REBUILD, PRECIOUS_FILE } from './tools/brake-rules.mjs';
import { findCommands } from './tools/read-command.mjs';
import { SECRET_KEY } from './tools/secret-patterns.mjs';

const SECRET_FILES = ['.env', '.env.local', '.env.production'];
const CONNECTION_THAT_DELETES = /^mcp_.*_(delete|drop|reset|purge|truncate)_/i;
const DOWNLOADS_AND_RUNS = /\b(curl|wget|iwr|irm)\b[^;&]*\|\s*(sudo\s+)?(bash|sh|zsh|iex|node|python3?)\b/i;
const DELETES_FILES = /(?:^|\s-exec\s+)(?:rm|remove-item|rd|rmdir|del|ri|rimraf)\s+(.*)$/i;
const TOOLS_THAT_WRITE_FILES = /^(Write|Edit|MultiEdit|write_file|replace)$/;

// Returns the reason to stop in plain words, or null when the command may run.
export function judge(tool, input, folder) {
  if (TOOLS_THAT_WRITE_FILES.test(tool)) return judgeNewText(input);

  const command = input.command ?? input.cmd ?? '';
  if (command === '') return judgeConnection(tool, input);
  if (DOWNLOADS_AND_RUNS.test(command)) return 'This runs a program from the internet that nobody has read.';

  for (const part of findCommands(command)) {
    const danger = firstMatch(DATABASE_DANGERS, part) ?? firstMatch(COMMAND_DANGERS, part) ?? judgeDelete(part);
    if (danger) return danger;
  }
  return judgeOverwrite(command) ?? judgeSecretFile(command, folder);
}

// Database text can also arrive without a command, through a connection (MCP).
function judgeConnection(tool, input) {
  if (CONNECTION_THAT_DELETES.test(tool)) return 'This deletes something in a connected service.';
  return firstMatch(DATABASE_DANGERS, JSON.stringify(input));
}

function judgeNewText(input) {
  const name = path.basename(input.file_path ?? '');
  const text = input.content ?? input.new_string ?? '';
  const isSecretFile = name.startsWith('.env');
  if (SECRET_KEY.test(text) && !isSecretFile) return 'This writes a secret key into the code.';
  return null;
}

function firstMatch(dangers, text) {
  const danger = dangers.find(({ pattern }) => pattern.test(text));
  return danger?.why ?? null;
}

// Stops the deleting of whole folders, except folders that a tool can make again, and of precious files.
function judgeDelete(command) {
  if (/^find\b.*\s-delete\b/i.test(command)) return 'This deletes every file it finds.';
  const match = command.match(DELETES_FILES);
  if (!match) return null;
  const options = match[1];
  const names = options.split(/\s+/).filter(isFileName);
  if (names.some(name => PRECIOUS_FILE.test(name))) return 'This deletes a file that may hold your data or keys.';

  const deletesFolders = /^rimraf|(^|\s)-\w*r\w*\b|--recursive|-Recurse|\/s\b/i.test(command);
  const isFullyKnown = names.length > 0 && names.every(name => EASY_TO_REBUILD.test(name));
  if (deletesFolders && !isFullyKnown) return 'This deletes a whole folder. It may not be possible to get it back.';
  return null;
}

// echo "" > orders.db empties the database file.
function judgeOverwrite(command) {
  const targets = [...command.matchAll(/(?<![0-9&>])>\s*([^\s>&|;]+)/g)].map(match => match[1]);
  const isData = targets.some(name => /\.(db|sqlite3?)["']?$/i.test(name));
  return isData ? 'This replaces a database file.' : null;
}

// In "rm -rf src 2>/dev/null" only "src" is a name.
function isFileName(word) {
  const isOption = word.startsWith('-') || /^\/[sq]$/i.test(word);
  const isOutput = /^\d?>/.test(word) || word === '/dev/null';
  return word !== '' && !isOption && !isOutput;
}

function judgeSecretFile(command, folder) {
  if (!/\bgit\s+(add|commit)\b/.test(command)) return null;
  for (const name of SECRET_FILES) {
    const exists = fs.existsSync(path.join(folder, name));
    if (exists && !isIgnoredByGit(name, folder)) {
      return `Your secret settings file ${name} would be saved in Git. Add it to .gitignore first.`;
    }
  }
  return null;
}

function isIgnoredByGit(name, folder) {
  try {
    execFileSync('git', ['check-ignore', '-q', name], { cwd: folder, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

// Each tool wants the answer in its own shape.
function answerFor(tool, reason) {
  const forPerson = `Vibe Co-Driver brake: ${reason} Say yes only if you are sure.`;
  const forAi = `Brake: ${reason} Do not look for another way to do the same thing. `
    + 'Explain in plain words what could go wrong and offer a safer way. '
    + 'If the user still wants it, they can run it themselves.';

  if (tool === 'cursor') {
    return reason ? { permission: 'ask', user_message: forPerson, agent_message: forAi } : { permission: 'allow' };
  }
  if (tool === 'gemini') return reason ? { decision: 'deny', reason: forAi } : {};
  if (!reason) return null; // Claude Code and Codex read silence as "go on".

  const isCodex = tool === 'codex'; // Codex cannot ask the person, so it has to say no.
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: isCodex ? 'deny' : 'ask',
      permissionDecisionReason: isCodex ? forAi : forPerson,
    },
  };
}

function runBrake() {
  const tool = process.argv[2] ?? 'claude';
  let reason;
  try {
    const message = fs.readFileSync(0, 'utf8').replace(/^\uFEFF/, ''); // Windows may add a hidden first letter.
    const request = JSON.parse(message);
    const input = request.tool_input ?? { command: request.command ?? '' };
    reason = judge(request.tool_name ?? '', input, request.cwd ?? process.cwd());
  } catch {
    reason = 'The brake could not read this command.'; // When in doubt, stop.
  }
  const answer = answerFor(tool, reason);
  if (answer) console.log(JSON.stringify(answer));
}

const thisFile = fs.realpathSync(fileURLToPath(import.meta.url));
const wasStartedDirectly = process.argv[1] && fs.realpathSync(process.argv[1]) === thisFile;
if (wasStartedDirectly) runBrake();
