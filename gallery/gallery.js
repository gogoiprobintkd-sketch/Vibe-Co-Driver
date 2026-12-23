// Builds the gallery page: for each project and each small app a UI, a Code and a Security part.
import { APPS } from './apps-info.js';
import { makeCodeReader } from './code-reader.js';
import { makeAttackList } from './attack-list.js';
import { makeProjectScreens, makeProjectSecurity } from './project-parts.js';
import { PROJECTS } from './projects-info.js';
import { make } from './shared/screen-tools.js';

const SHARED_FILES = ['app-tools.js', 'screen-tools.js'];

for (const project of PROJECTS) {
  addDirection('#project-directions', project);
  document.querySelector('#projects').append(makeProject(project));
}
for (const app of APPS) {
  addDirection('#app-directions', app);
  document.querySelector('#apps').append(await makeApp(app));
}

// The page is built after it opens, so we go to the app in the address by hand.
document.getElementById(location.hash.slice(1))?.scrollIntoView();

function addDirection(place, { id, name, about }) {
  const link = make('a', { href: '#' + id }, make('strong', {}, name), make('span', {}, about));
  document.querySelector(place).append(link);
}

function makeProject(project) {
  const code = makeCodeReader({ ...project, folder: `projects/${project.id}`, sharedFiles: [] });
  const security = makeProjectSecurity(project, functionName => {
    section.show('Code');
    code.showFunction(functionName);
  });
  const section = makeSection(project, { UI: makeProjectScreens(project), Code: code.element, Security: security });
  return section.element;
}

async function makeApp(app) {
  const code = makeCodeReader({ ...app, folder: `apps/${app.id}`, sharedFiles: SHARED_FILES });
  const { attacks } = await import(`./apps/${app.id}/attacks.js`);
  const security = makeAttackList(app, attacks, functionName => {
    section.show('Code');
    code.showFunction(functionName);
  });
  const section = makeSection(app, { UI: makeScreens(app), Code: code.element, Security: security });
  return section.element;
}

// One colourful stretch of the page, with a tab for each part.
function makeSection(app, parts) {
  const buttons = Object.keys(parts).map(name => {
    return make('button', { role: 'tab', id: `${app.id}-${name}-tab`, onclick: () => show(name) }, name);
  });
  const tabs = make('div', { class: 'tabs', role: 'tablist', 'aria-label': `Parts of ${app.name}` }, buttons);
  tabs.addEventListener('keydown', moveWithArrows);
  for (const [name, part] of Object.entries(parts)) {
    part.setAttribute('role', 'tabpanel');
    part.setAttribute('aria-labelledby', `${app.id}-${name}-tab`);
  }
  show('UI');
  const element = make('section', { class: 'app', id: app.id },
    make('div', { class: 'inside' },
      make('h2', {}, app.name),
      make('p', { class: 'about' }, app.about),
      tabs,
      Object.values(parts)));
  return { element, show };

  function show(chosen) {
    for (const button of buttons) {
      const isChosen = button.textContent === chosen;
      button.setAttribute('aria-selected', String(isChosen));
      button.tabIndex = isChosen ? 0 : -1;
    }
    for (const [name, part] of Object.entries(parts)) part.hidden = name !== chosen;
  }

  function moveWithArrows(event) {
    const steps = { ArrowRight: 1, ArrowLeft: -1 };
    if (!(event.key in steps)) return;
    const current = buttons.indexOf(document.activeElement);
    const next = buttons[(current + steps[event.key] + buttons.length) % buttons.length];
    next.click();
    next.focus();
  }
}

function makeScreens(app) {
  const address = `apps/${app.id}/index.html?demo`;
  return make('div', { class: 'screens' },
    make('iframe', { class: 'phone', src: address, title: `${app.name}, the working app`, loading: 'lazy' }),
    make('div', {},
      make('h3', {}, 'Try this'),
      make('ul', { class: 'points' }, app.tryThis.map(line => make('li', {}, line))),
      make('h3', {}, 'Why it is easy to use'),
      make('ul', { class: 'points' }, app.easyBecause.map(line => make('li', {}, line))),
      make('p', {}, make('a', { href: address, target: '_blank' }, `Open ${app.name} on its own`))));
}
