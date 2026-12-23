#!/usr/bin/env node
// Finds common mistakes in a project without using AI. It only reads. It changes nothing and sends nothing.
//
//   node co-driver/check.mjs              check this project
//   node co-driver/check.mjs my-app       check another folder
//   node co-driver/check.mjs --changed    check only files changed since the last saved version
//   node co-driver/check.mjs --json       answer for a program instead of a person
import fs from 'node:fs';
import path from 'node:path';
import { findProjectFolder, git, listFiles, readText, shortPath } from './tools/files.mjs';
import { DANGER_RULES, lineBreaksRule } from './tools/danger-rules.mjs';
import { findHardToRead, isCodeFile } from './tools/readable-rules.mjs';
import { checkSecretFile, checkWebhook, findOpenTables, findUnlimitedCodes } from './tools/project-rules.mjs';

const CODE_AND_PAGES = /\.(m?[jt]sx?|cjs|vue|svelte|astro|html|py|php|rb|go|dart|kt|java|swift)$/i;
const DATA_AND_SETTINGS = /\.(sql|json|ya?ml|toml|xml|plist)$/i;
const FILES_MADE_BY_TOOLS = /(package-lock\.json|\.min\.js)$/;
const BIGGEST_FILE = 1_000_000;
const LONGEST_LINE_WE_READ = 2000;

const words = process.argv.slice(2);
const folder = words.find(word => !word.startsWith('--')) ?? findProjectFolder();
const root = fs.realpathSync.native(folder);

main();

function main() {
  const allFiles = listFiles(root).filter(shouldRead);
  if (allFiles.length === 0) stopBecauseEmpty();
  const files = words.includes('--changed') ? onlyChanged(allFiles) : allFiles;

  const found = files.flatMap(checkFile);
  // These two look at every file, because one file can fix a problem in another.
  found.push(...findOpenTables(root, allFiles), ...findUnlimitedCodes(root, allFiles));
  found.sort(worstFirst);

  if (words.includes('--json')) console.log(JSON.stringify({ files: files.length, found }, null, 1));
  else showToPerson(files, found);
  process.exitCode = found.some(problem => problem.level === 'red') ? 1 : 0;
}

// Zero files must never look like zero problems.
function stopBecauseEmpty() {
  console.error(`Nothing was checked. There are no code files in ${root}.`);
  process.exit(1);
}

function shouldRead(file) {
  const name = path.basename(file);
  if (FILES_MADE_BY_TOOLS.test(name) || fs.statSync(file).size > BIGGEST_FILE) return false;
  return CODE_AND_PAGES.test(name) || DATA_AND_SETTINGS.test(name) || isSecretFile(name);
}

function isSecretFile(name) {
  return name.startsWith('.env');
}

function onlyChanged(files) {
  const answer = git(root, 'status', '--porcelain', '-uall', '--no-renames', '-z');
  if (answer === null) {
    console.error('No saved versions (Git) here, so checking everything.');
    return files;
  }
  const gitFolder = git(root, 'rev-parse', '--show-toplevel').trim();
  const lettersBeforeName = 3; // Git writes " M lib/pay.js"
  const changed = answer.split('\0').filter(Boolean);
  const paths = new Set(changed.map(line => path.resolve(gitFolder, line.slice(lettersBeforeName))));
  return files.filter(file => paths.has(file));
}

function checkFile(file) {
  const name = shortPath(root, file);
  const text = readText(file);
  const inThisFile = problem => ({ level: 'yellow', line: 0, ...problem, file: name });

  if (isSecretFile(path.basename(file))) {
    const publicSecrets = findDanger(text).filter(problem => problem.id === 'public-secret');
    return [checkSecretFile(root, file), ...publicSecrets].filter(Boolean).map(inThisFile);
  }
  const isTest = /\.(test|spec)\.\w+$/.test(name);
  const problems = isTest ? [] : [...findDanger(text), checkWebhook(name, text)];
  if (isCodeFile(name)) problems.push(...findHardToRead(text));
  return problems.filter(Boolean).map(inThisFile);
}

function findDanger(text) {
  const problems = [];
  text.split('\n').forEach((line, index) => {
    const isComment = /^\s*(\/\/|#|--|\*)/.test(line);
    if (isComment || line.length > LONGEST_LINE_WE_READ) return;
    const alreadyFound = new Set();
    for (const rule of DANGER_RULES) {
      if (alreadyFound.has(rule.id) || !lineBreaksRule(line, rule)) continue;
      alreadyFound.add(rule.id);
      problems.push({ id: rule.id, level: rule.level, line: index + 1, why: rule.why });
    }
  });
  return problems;
}

function worstFirst(first, second) {
  if (first.level !== second.level) return first.level === 'red' ? -1 : 1;
  return first.file.localeCompare(second.file) || first.line - second.line;
}

function showToPerson(files, found) {
  for (const problem of found) {
    const sign = problem.level === 'red' ? '🔴' : '🟡';
    const place = problem.line ? `${problem.file}:${problem.line}` : problem.file;
    console.log(`${sign} ${place}  [${problem.id}]\n   ${problem.why}`);
  }
  const serious = found.filter(problem => problem.level === 'red').length;
  console.log(`\nLooked at ${files.length} files: ${serious} serious, ${found.length - serious} smaller.`);
  console.log('These are places to look, not proof. This tool cannot see whether users can open');
  console.log('each other\'s data. Do that check by hand.');
}
