// The Security part of the gallery: every button runs a real attack on the real rules of the app.
import { make, runOnce } from './shared/screen-tools.js';

const LONGEST_ANSWER = 400;

export function makeAttackList(app, attacks, showCode) {
  return make('div', { class: 'security' },
    make('p', { class: 'lead' }, 'Each button attacks a fresh copy of the app, with the same code you just used.'),
    make('ul', { class: 'attacks' }, attacks.map(attack => makeAttack(attack, showCode))),
    make('h3', {}, 'What it still needs before real customers'),
    make('ul', { class: 'points' }, app.beforeReal.map(line => make('li', {}, line))));
}

function makeAttack(attack, showCode) {
  const result = make('div', { class: 'result', 'aria-live': 'polite' });
  const button = make('button', { class: 'attack-button' }, 'Try this attack');
  button.addEventListener('click', () => runOnce(button, async () => {
    result.replaceChildren(make('p', {}, 'Attacking…'));
    const outcome = await attack.run();
    result.replaceChildren(...drawOutcome(outcome, attack, showCode));
  }));
  return make('li', { class: 'attack' },
    make('div', {},
      make('h3', {}, attack.name),
      make('p', {}, attack.danger),
      make('p', { class: 'protection' }, attack.protection),
      button),
    result);
}

function drawOutcome({ request, answer, isStopped }, attack, showCode) {
  const words = isStopped ? 'Stopped' : 'It got through. Please tell us on GitHub.';
  const sent = request.body ? ' ' + JSON.stringify(request.body) : '';
  const received = `${answer.status} ${JSON.stringify(answer.body)}`;
  return [
    make('p', { class: isStopped ? 'stopped' : 'got-through' }, words),
    make('p', { class: 'message' }, make('b', {}, 'Sent: '), shorten(`${request.method} ${request.path}${sent}`)),
    make('p', { class: 'message' }, make('b', {}, 'Answer: '), shorten(received)),
    make('button', { class: 'quiet', onclick: () => showCode(attack.look) }, 'See the code that does this'),
  ];
}

function shorten(text) {
  return text.length > LONGEST_ANSWER ? text.slice(0, LONGEST_ANSWER) + '…' : text;
}
