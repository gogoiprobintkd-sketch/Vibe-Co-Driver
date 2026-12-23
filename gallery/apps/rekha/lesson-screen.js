// One lesson of Rekha: the drawing grows step by step, and you can draw over it with your finger.
import { draw, make, makeField, runOnce, showScreen } from '../../shared/screen-tools.js';

const SHEET_SIZE = 400;

export async function showLesson({ ask, lessonId, isMember, goBack }) {
  const lesson = await ask('GET', '/lessons/' + lessonId);
  let step = 0;
  const ownLines = draw('g', { class: 'own-lines' });
  const sheet = draw('svg', { viewBox: `0 0 ${SHEET_SIZE} ${SHEET_SIZE}`, class: 'sheet', role: 'img' });
  const say = make('p', { class: 'say', 'aria-live': 'polite' });
  const back = make('button', { onclick: () => goTo(step - 1) }, 'Back');
  const next = make('button', { class: 'main-button', onclick: () => goTo(step + 1) }, 'Next line');
  const clear = make('button', { class: 'quiet', onclick: () => ownLines.replaceChildren() }, 'Rub out my lines');
  letPeopleDraw(sheet, ownLines);
  goTo(0);

  showScreen(
    make('button', { class: 'quiet', onclick: goBack }, 'Back to lessons'),
    make('h1', { class: 'small-title' }, lesson.title),
    sheet,
    say,
    make('div', { class: 'step-buttons' }, back, next),
    clear,
    drawNotes(lesson.notes, isMember, addNote));

  function goTo(newStep) {
    step = newStep;
    const isLast = step === lesson.steps.length - 1;
    const earlier = lesson.steps.slice(0, step).flatMap(part => part.lines);
    const current = lesson.steps[step].lines;
    sheet.setAttribute('aria-label', `${lesson.title}, drawing after step ${step + 1}`);
    sheet.replaceChildren(
      ...earlier.map(line => draw('path', { d: line, class: 'earlier' })),
      ...current.map(line => draw('path', { d: line, class: 'current', pathLength: 1 })),
      ownLines);
    say.textContent = `${step + 1} of ${lesson.steps.length}. ${lesson.steps[step].say}`;
    back.disabled = step === 0;
    next.disabled = isLast;
    next.textContent = isLast ? 'That is the whole drawing' : 'Next line';
  }

  async function addNote(text) {
    await ask('POST', `/lessons/${lessonId}/notes`, { text });
    await showLesson({ ask, lessonId, isMember, goBack });
  }
}

// Follows a finger, pen or mouse, and leaves a yellow line behind it.
function letPeopleDraw(sheet, ownLines) {
  let line = null;
  sheet.addEventListener('pointerdown', event => {
    sheet.setPointerCapture(event.pointerId);
    line = draw('polyline', { points: placeOnSheet(sheet, event) });
    ownLines.append(line);
  });
  sheet.addEventListener('pointermove', event => {
    line?.setAttribute('points', `${line.getAttribute('points')} ${placeOnSheet(sheet, event)}`);
  });
  const lift = () => {
    line = null;
  };
  sheet.addEventListener('pointerup', lift);
  sheet.addEventListener('pointercancel', lift);
}

function placeOnSheet(sheet, event) {
  const box = sheet.getBoundingClientRect();
  const x = (event.clientX - box.left) * SHEET_SIZE / box.width;
  const y = (event.clientY - box.top) * SHEET_SIZE / box.height;
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}

function drawNotes(notes, isMember, addNote) {
  const button = make('button', { class: 'main-button' }, 'Add my note');
  const field = makeField({ label: 'Your note', name: 'text', maxlength: 300, required: true });
  const form = make('form', {}, field, button);
  form.addEventListener('submit', event => {
    event.preventDefault();
    runOnce(button, () => addNote(new FormData(form).get('text')));
  });
  return make('section', { class: 'notes' },
    make('h2', {}, 'Notes from people who drew this'),
    notes.length === 0 && make('p', {}, 'No notes yet.'),
    notes.map(note => make('p', { class: 'note' }, make('strong', {}, note.name), ' ' + note.text)),
    isMember ? form : make('p', {}, 'Sign in to add a note.'));
}
