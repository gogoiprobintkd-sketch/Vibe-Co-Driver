// Writes the two files for AI websites, which cannot open project files:
// CHAT.md to plan and build, and CHAT-CHECK.md to check, repair and launch. Two, so that a chat reads only what it needs.
//
//   node test/build-chat.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHAT_FILES = {
  'CHAT.md': {
    introduction: 'test/chat-introduction.md',
    parts: [
      'lessons/1-destination', 'lessons/2-what-you-need', 'lessons/3-map', 'lessons/4-start-the-car',
      'lessons/5-drive', 'guides/look', 'checks/login', 'checks/payments', 'checks/data', 'PROGRESS-template',
    ],
  },
  'CHAT-CHECK.md': {
    introduction: 'test/chat-check-introduction.md',
    parts: [
      'guides/rescue', 'guides/explain', 'checks/security', 'checks/login', 'checks/payments', 'checks/data',
      'checks/mobile', 'checks/ui-ux', 'checks/speed-and-cost', 'checks/launch',
      'lessons/6-seat-belt', 'lessons/7-highway', 'guides/connect-and-host',
    ],
  },
};
// These parts of the rules only make sense when the AI can open and run files.
const ONLY_WITH_FILES = ['Save tokens', 'Lessons'];

// Smaller AI models remember the end of a long file best.
const REMINDER = `---

End of the rules. You are the co-driver now. Reply to the user's message in 60 words or fewer:
one friendly sentence, then the first question you need, with 2 or 3 choices. Do not build or explain anything yet.`;

const thisFile = fileURLToPath(import.meta.url);
if (process.argv[1] === thisFile) {
  for (const [name, text] of Object.entries(makeChatFiles())) fs.writeFileSync(path.join(root, name), text);
}

// Gives { 'CHAT.md': text, 'CHAT-CHECK.md': text }.
export function makeChatFiles() {
  const files = {};
  for (const [name, { introduction, parts }] of Object.entries(CHAT_FILES)) {
    const isForChecking = name === 'CHAT-CHECK.md';
    const rules = makeRules(isForChecking ? ONLY_WITH_FILES : [...ONLY_WITH_FILES, 'Check my app']);
    const texts = parts.map(part => `---\n\nFile: co-driver/${part}.md\n\n${readFile(`co-driver/${part}.md`)}`);
    files[name] = [readFile(introduction), rules, ...texts, REMINDER].join('\n\n') + '\n';
  }
  return files;
}

function makeRules(sectionsToLeaveOut) {
  const sections = readFile('AGENTS.md').replace(/^# .*\n/, '').split(/^(?=## )/m);
  const isWanted = section => !sectionsToLeaveOut.some(title => section.startsWith(`## ${title}\n`));
  return sections.filter(isWanted).join('').trim();
}

function readFile(name) {
  return fs.readFileSync(path.join(root, name), 'utf8').replaceAll('\r\n', '\n').trim();
}
