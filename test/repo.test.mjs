// Checks that the parts of this repo still fit together: links, counts, the chat file and the looks.
//
//   node test/repo.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { listFiles } from '../co-driver/tools/files.mjs';
import { DANGER_RULES } from '../co-driver/tools/danger-rules.mjs';
import { makeChatFiles } from './build-chat.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const LONGEST_RULES = 1600; // Words. The AI reads AGENTS.md every time, so it must stay short.
const LONGEST_CHAT_FILE = 6200; // Words.
const RULES_OUTSIDE_THE_LIST = 12; // Webhook, tables, codes, two for .env, a short intro and six for readable code.
let failures = 0;

testPaths();
testCounts();
testLooks();
for (const [name, text] of Object.entries(makeChatFiles())) {
  expect(read(name) === text, `${name} is up to date. If not: node test/build-chat.mjs`);
  expect(countWords(text) < LONGEST_CHAT_FILE, `${name} is not too long, it has ${countWords(text)} words`);
}
expect(countWords(read('AGENTS.md')) < LONGEST_RULES, 'AGENTS.md is still short');
console.log(failures === 0 ? 'All passed' : `${failures} failed`);
process.exitCode = failures === 0 ? 0 : 1;

function countWords(text) {
  return text.split(/\s+/).length;
}

// A file name that no longer exists sends the AI to nowhere.
function testPaths() {
  const pages = ['AGENTS.md', 'README.md', ...findPages('co-driver')];
  for (const page of pages) {
    const names = read(page).match(/\bco-driver\/[\w./-]+\.(md|mjs|html)\b/g) ?? [];
    for (const name of new Set(names)) {
      expect(fs.existsSync(path.join(root, name)), `${page} names ${name}, and it exists`);
    }
  }
}

function findPages(folder) {
  const names = fs.readdirSync(path.join(root, folder), { recursive: true });
  return names.filter(name => name.endsWith('.md')).map(name => `${folder}/${name.replaceAll('\\', '/')}`);
}

function testCounts() {
  const readme = read('README.md');
  const kinds = new Set(DANGER_RULES.map(rule => rule.id)).size + RULES_OUTSIDE_THE_LIST - 1;
  expect(readme.includes(`finds ${kinds} kinds`), `README says ${kinds} kinds of mistakes`);
  for (const [folder, word] of [['checks', 'supervisors'], ['lessons', 'lessons'], ['maps', 'ready maps']]) {
    const count = listFiles(path.join(root, 'co-driver', folder)).length;
    expect(readme.includes(`${count} ${word}`), `README says ${count} ${word}`);
  }
}

// The page to choose from and the rules for the AI must know the same looks.
function testLooks() {
  const names = [...read('co-driver/looks/looks-info.js').matchAll(/ name: '([^']+)'/g)].map(match => match[1]);
  const guide = read('co-driver/guides/look.md');
  expect(names.length === 8, 'there are 8 looks');
  for (const name of names) expect(guide.includes(`**${name}**`), `the look guide explains ${name}`);
}

function expect(isTrue, message) {
  if (isTrue) return;
  failures += 1;
  console.log('FAIL  ' + message);
}
