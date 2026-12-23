// The UI and Security parts of a full project. A full project needs its own server,
// so the page shows real pictures of it and the command that starts it on your computer.
import { make } from './shared/screen-tools.js';

const PICTURE_SIZES = { wide: { width: 1280, height: 800 }, phone: { width: 390, height: 780 } };

function makePicture({ file, words }) {
  const kind = file.includes('-phone-') ? 'phone' : 'wide';
  const address = `projects/pictures/${file}.webp`;
  return make('img', { class: `shot shot-${kind}`, src: address, alt: words, loading: 'lazy', ...PICTURE_SIZES[kind] });
}

function makeList(lines) {
  return make('ul', { class: 'points' }, lines.map(line => make('li', {}, line)));
}

export function makeProjectScreens(project) {
  return make('div', {},
    make('div', { class: `shots shots-${project.pictures.length}` }, project.pictures.map(makePicture)),
    make('div', { class: 'two-sides' },
      make('div', {},
        make('h3', {}, 'What we asked for'),
        make('p', { class: 'request' }, project.request),
        make('h3', {}, 'Use it on your computer'),
        make('pre', {}, `node gallery/start.mjs ${project.id}`),
        make('p', {}, 'Run this in the folder of this repo. It prints the address to open.')),
      make('div', {},
        make('h3', {}, 'Why it is easy to use'),
        makeList(project.easyBecause))));
}

export function makeProjectSecurity(project, showCode) {
  const attacks = project.attacks.map(attack => make('li', { class: 'attack' },
    make('h3', {}, attack.name),
    make('div', {},
      make('p', { class: 'protection' }, attack.protection),
      make('button', { class: 'quiet', onclick: () => showCode(attack.look) }, 'See the code that does this'))));
  return make('div', { class: 'security' },
    make('p', { class: 'lead' }, 'The tests of this project try all of these on a running copy. Run them yourself:'),
    make('pre', {}, project.testCommand),
    make('ul', { class: 'attacks' }, attacks),
    make('h3', {}, 'What it still needs before real customers'),
    makeList(project.beforeReal));
}
