// The Code part of the gallery: shows the real files of an app and walks through one action.
import { make } from './shared/screen-tools.js';

export function makeCodeReader(app) {
  const files = [
    ...app.files.map(name => ({ name, address: `${app.folder}/${name}` })),
    ...app.sharedFiles.map(name => ({ name: 'shared/' + name, address: 'shared/' + name })),
  ];
  const fileButtons = files.map(file => make('button', { onclick: () => showFile(file) }, file.name));
  const page = make('div', { class: 'code', tabindex: '0', role: 'region', 'aria-label': `Code of ${app.name}` });
  const steps = app.story.map(step => {
    return make('li', {}, make('button', { onclick: () => showFunction(step.look, step.file) }, step.say));
  });
  const element = make('div', { class: 'reader' },
    make('div', {},
      make('h3', {}, 'Follow one press through the code'),
      make('ol', { class: 'story' }, steps)),
    make('div', { class: 'paper' }, make('div', { class: 'files' }, fileButtons), page));

  showFile(files[0]);
  return { element, showFunction };

  async function showFile(file, functionName = null) {
    const lines = await readLines(file);
    const marked = functionName ? findFunction(lines, functionName) : { start: -1, end: -1 };
    page.replaceChildren(...lines.map((line, index) => {
      const isMarked = index >= marked.start && index <= marked.end;
      return drawLine(line, index + 1, isMarked);
    }));
    files.forEach((other, index) => fileButtons[index].setAttribute('aria-pressed', String(other === file)));
    const firstMarked = page.querySelector('.marked');
    page.scrollTop = firstMarked ? firstMarked.offsetTop - 24 : 0;
  }

  // Two files can use the same name, so a step may say which file it means.
  async function showFunction(functionName, fileName = null) {
    const places = fileName ? files.filter(file => file.name === fileName) : files;
    for (const file of places) {
      const lines = await readLines(file);
      if (findFunction(lines, functionName).start >= 0) return showFile(file, functionName);
    }
  }
}

const alreadyRead = new Map();

async function readLines({ address }) {
  if (!alreadyRead.has(address)) {
    const response = await fetch(address);
    alreadyRead.set(address, (await response.text()).trimEnd().split(/\r?\n/));
  }
  return alreadyRead.get(address);
}

// Finds where a function starts and ends. The comment above it belongs to it.
function findFunction(lines, name) {
  const opening = lines.findIndex(line => line.includes(`function ${name}(`));
  if (opening < 0) return { start: -1, end: -1 };
  const space = lines[opening].match(/^\s*/)[0];
  const end = lines.findIndex((line, index) => index > opening && line.startsWith(space + '}'));
  let start = opening;
  while (start > 0 && lines[start - 1].startsWith(space + '//')) start -= 1;
  return { start, end };
}

function drawLine(line, number, isMarked) {
  const isComment = /^\s*(\/\/|\/\*|\*)/.test(line);
  return make('div', { class: isMarked ? 'line marked' : 'line' },
    make('span', { class: 'number', 'aria-hidden': 'true' }, String(number)),
    make('code', { class: isComment && 'comment' }, line || ' '));
}
