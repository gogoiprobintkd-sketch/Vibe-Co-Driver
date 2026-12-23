// Small tools that all four apps use to draw their screens.

// Makes one piece of the page: make('button', { class: 'big', onclick: save }, 'Save')
// Words are always added as words. If someone types <script> as their name, it shows up as text.
export function make(tag, details = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(details)) {
    if (value === false || value === null || value === undefined) continue;
    if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
    else element.setAttribute(name, value === true ? '' : value);
  }
  element.append(...children.flat().filter(child => child !== null && child !== false));
  return element;
}

const SHAPES = 'http://www.w3.org/2000/svg';

// The same as make, for drawings.
export function draw(tag, details = {}, ...children) {
  const shape = document.createElementNS(SHAPES, tag);
  for (const [name, value] of Object.entries(details)) shape.setAttribute(name, value);
  shape.append(...children.flat());
  return shape;
}

// A box to fill in, with its name always visible above it.
export function makeField({ label, name, ...details }) {
  return make('label', { class: 'field' }, make('span', {}, label), make('input', { name, ...details }));
}

// Puts a new screen in place of the old one and tells screen readers where they are.
export function showScreen(...content) {
  const main = document.querySelector('main');
  main.replaceChildren(...content.filter(Boolean));
  window.scrollTo(0, 0);
}

// Runs an action once, even when the button is pressed twice. Shows what went wrong next to the button.
export async function runOnce(button, action) {
  if (button.disabled) return;
  const place = button.closest('form') ?? button.parentElement;
  place.querySelector('.problem')?.remove();
  button.disabled = true;
  try {
    await action();
  } catch (problem) {
    button.before(make('p', { class: 'problem', role: 'alert' }, problem.message));
  } finally {
    button.disabled = false;
  }
}

export function rupees(paise) {
  const options = { style: 'currency', currency: 'INR', minimumFractionDigits: paise % 100 === 0 ? 0 : 2 };
  return new Intl.NumberFormat('en-IN', options).format(paise / 100);
}
