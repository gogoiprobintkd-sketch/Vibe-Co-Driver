#!/usr/bin/env node
// Turns PROGRESS.md into a page you can open in a browser. Uses no AI.
//
//   node co-driver/progress.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findProjectFolder } from './tools/files.mjs';

const ROAD = ['Destination', 'What you need', 'Map', 'Start the car', 'Drive', 'Seat belt', 'Highway'];
process.chdir(findProjectFolder());
const ourFolder = path.dirname(fileURLToPath(import.meta.url));

if (!fs.existsSync('PROGRESS.md')) {
  console.error('There is no PROGRESS.md yet. Say "Start" to your AI first.');
  process.exit(1);
}
const notes = fs.readFileSync('PROGRESS.md', 'utf8').replace(/\r/g, '');
fs.writeFileSync('progress.html', makePage());
console.log('Open progress.html in your browser.');

function makePage() {
  const style = fs.readFileSync(path.join(ourFolder, 'tools', 'progress.css'), 'utf8');
  const nextStep = readField('Next step');
  const steps = readSteps();
  const finished = steps.filter(step => step.isDone).length;
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>My app: progress</title>
<style>${style}</style>
</head>
<body><main>
<h1>${safeText(readField('Building') || 'My app')}</h1>
<p class="soft">${safeText(readField('For'))}</p>
<ol class="road">${makeRoad()}</ol>
${nextStep ? `<p class="next"><b>Next:</b> ${safeText(nextStep)}</p>` : ''}
${makeBox(`Build steps: ${finished} of ${steps.length} done`, makeSteps(steps))}
${makeBox('Checks and open problems', makeList(readPart('Checks')))}
${makeBox('First version, and later', makeList(readPart('First version')))}
${makeBox('Decisions', makeList(readPart('Decisions')))}
${makeBox('Accounts and costs', makeList(readPart('Accounts')))}
<p class="soft">Made from PROGRESS.md on ${new Date().toLocaleString()}. Run the command again to update it.</p>
</main></body>
</html>`;
}

// Reads one line such as "**Next step:** owner list".
function readField(name) {
  const line = notes.match(new RegExp(`^\\*\\*${name}:\\*\\*[ \\t]*(.*)$`, 'mi'));
  return line ? line[1].trim() : '';
}

// Reads everything under one "## Heading".
function readPart(name) {
  const parts = notes.split(/^## /m);
  const part = parts.find(text => text.toLowerCase().startsWith(name.toLowerCase())) ?? '';
  return part.split('\n').slice(1).join('\n').trim();
}

// Finds every "[x] menu" and "[ ] owner list".
function readSteps() {
  const boxes = [...notes.matchAll(/\[( |x)\]\s*([^\[\n]+)/gi)];
  return boxes.map(box => ({ isDone: box[1] !== ' ', name: box[2].trim() })).filter(step => step.name !== '');
}

function currentLesson() {
  const nowAt = readField('Now at');
  const lesson = nowAt.match(/lesson\s*(\d)/i);
  if (lesson) return Number(lesson[1]);
  if (/live/i.test(nowAt)) return ROAD.length + 1; // The whole road is done.
  if (/check/i.test(nowAt)) return 6;
  if (/build/i.test(nowAt)) return 5;
  return 1;
}

function makeRoad() {
  const current = currentLesson();
  const stops = ROAD.map((name, index) => {
    const lesson = index + 1;
    if (lesson < current) return `<li class="done">${name} ✓</li>`;
    if (lesson === current) return `<li class="now">${name} (you are here)</li>`;
    return `<li>${name}</li>`;
  });
  return stops.join('');
}

function makeSteps(steps) {
  if (steps.length === 0) return '';
  const lines = steps.map(step => `<li>${step.isDone ? '✅' : '⬜'} ${safeText(step.name)}</li>`);
  return `<ul class="steps">${lines.join('')}</ul>`;
}

function makeBox(title, content) {
  return content ? `<section><h2>${title}</h2>${content}</section>` : '';
}

function makeList(text) {
  const lines = text.split('\n').filter(line => line.trim() !== '');
  return lines.map(line => {
    const point = line.match(/^\s*[-*]\s+(.*)/);
    return point ? `<p class="point">${safeText(point[1])}</p>` : `<p>${safeText(line)}</p>`;
  }).join('');
}

// Shows text as text, so that nothing written in PROGRESS.md can run as code.
function safeText(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
}
