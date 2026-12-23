// Brings the home page to life: stirs the chai, opens the flower, changes the chai and sends the form.
import { CHAI_COLOURS } from './chai-colours.js';
import { makeFlower } from './flower.js';
import { makeLiquid } from './liquid.js';
import { startTastingForm } from './tasting-form.js';

const BRIGHT_ENOUGH_FOR_THE_OPENING = 1;
const DARK_ENOUGH_TO_READ = 0.52;

const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const liquid = makeLiquid(document.querySelector('#liquid'), CHAI_COLOURS.gold, isCalm);
const openFlower = makeFlower(document.querySelector('#flower'));
const flowerPlace = document.querySelector('.flower-place');
const story = document.querySelector('.story');
const chaiButtons = [...document.querySelectorAll('.chai-name')];

for (const button of chaiButtons) button.addEventListener('click', () => chooseChai(button));
window.addEventListener('scroll', followScroll, { passive: true });
window.addEventListener('resize', followScroll);
if (!isCalm) window.addEventListener('pointermove', stirChai, { passive: true });
startTastingForm();
followScroll();

function chooseChai(chosen) {
  for (const button of chaiButtons) {
    const isChosen = button === chosen;
    button.setAttribute('aria-expanded', String(isChosen));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !isChosen;
  }
  const colours = CHAI_COLOURS[chosen.dataset.chai];
  liquid?.setColours(colours);
  for (const [name, colour] of Object.entries(colours)) {
    document.documentElement.style.setProperty(`--chai-${name}`, `rgb(${colour.join(' ')})`);
  }
}

function stirChai(event) {
  const distance = Math.hypot(event.movementX, event.movementY);
  liquid?.stir(event.clientX, event.clientY, distance * 0.012);
}

function followScroll() {
  // The opening is bright. Further down there is more to read, so the chai gets darker.
  const awayFromTop = Math.min(window.scrollY / (window.innerHeight * 0.7), 1);
  const difference = BRIGHT_ENOUGH_FOR_THE_OPENING - DARK_ENOUGH_TO_READ;
  liquid?.setBrightness(BRIGHT_ENOUGH_FOR_THE_OPENING - awayFromTop * difference);
  document.body.classList.toggle('has-left-opening', awayFromTop > 0.8);
  openFlower(isCalm ? 1 : howFarOpen());
}

// 0 when the flower comes into view, 1 when you reach the middle of the story.
function howFarOpen() {
  const isSticky = getComputedStyle(flowerPlace).position === 'sticky';
  const box = (isSticky ? story : flowerPlace).getBoundingClientRect();
  const travelled = window.innerHeight - box.top;
  const wholeWay = isSticky ? window.innerHeight * 1.3 : window.innerHeight * 0.85;
  return Math.min(Math.max(travelled / wholeWay - 0.15, 0) / 0.85, 1);
}
