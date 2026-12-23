// Runs the page: changes the look, moves the pot, and writes the answer for the AI.
const find = id => document.getElementById(id);
const stage = find('stage');
const drawing = find('drawing');
const context = drawing.getContext('2d');
const paintGlaze = window.startGlaze(find('glaze'));
const wantsStillness = matchMedia('(prefers-reduced-motion: reduce)');

const state = { look: window.LOOKS[0], colour: window.LOOKS[0].colour, isLively: true, isBooked: false };
const movement = { turn: 0, speed: 0.5, light: { x: -0.2, y: 0 }, lightGoal: { x: -0.2, y: 0 }, joy: 0, last: 0 };

makeNames();
showLook(findLook(location.hash.slice(1)) ?? window.LOOKS[0]);
listen();
requestAnimationFrame(drawFrame);

function findLook(id) {
  return window.LOOKS.find(look => look.id === id);
}

function makeNames() {
  for (const look of window.LOOKS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'choose-' + look.id;
    button.setAttribute('role', 'radio');
    button.textContent = look.name;
    button.addEventListener('click', event => changeLook(look, event));
    find('names').append(button);
  }
}

function listen() {
  find('names').addEventListener('keydown', moveWithArrows);
  find('colour').addEventListener('input', event => setColour(event.target.value));
  find('lively').addEventListener('change', event => setLively(event.target.checked));
  find('booking').addEventListener('change', moveMarker);
  find('booking').addEventListener('submit', book);
  find('use').addEventListener('click', openAnswer);
  find('ownWords').addEventListener('input', writeMessage);
  find('copy').addEventListener('click', copyMessage);
  addEventListener('resize', moveMarker);
  addEventListener('hashchange', () => showLook(findLook(location.hash.slice(1)) ?? state.look));
  stage.addEventListener('pointermove', followPointer);
  document.fonts.ready.then(moveMarker);
}

// The new look opens like a circle from the button that was pressed.
function changeLook(look, event) {
  if (look === state.look) return;
  const root = document.documentElement;
  root.style.setProperty('--press-x', `${event.clientX || innerWidth / 2}px`);
  root.style.setProperty('--press-y', `${event.clientY || innerHeight}px`);
  if (document.startViewTransition && !wantsStillness.matches) document.startViewTransition(() => showLook(look));
  else showLook(look);
}

function showLook(look) {
  state.look = look;
  stage.dataset.look = look.id;
  find('fits').textContent = 'Good for: ' + look.fits;
  history.replaceState(null, '', '#' + look.id);
  for (const button of find('names').children) {
    const isChosen = button.id === 'choose-' + look.id;
    button.setAttribute('aria-checked', isChosen);
    button.tabIndex = isChosen ? 0 : -1;
    if (isChosen) button.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  setColour(look.colour);
  showBooked(false);
  moveMarker();
  drawOnce();
}

function moveWithArrows(event) {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const buttons = [...find('names').children];
  const next = buttons[(buttons.indexOf(document.activeElement) + step + buttons.length) % buttons.length];
  next.focus();
  next.click();
}

function setColour(colour) {
  state.colour = colour;
  find('colour').value = colour;
  stage.style.setProperty('--main', colour);
  stage.style.setProperty('--on-main', isLight(colour) ? '#14110f' : '#ffffff');
  drawOnce();
}

// Black words on light colours, white words on dark ones, so that they can always be read.
function isLight(colour) {
  const [red, green, blue] = [1, 3, 5].map(start => (parseInt(colour.slice(start, start + 2), 16) / 255) ** 2.2);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.2;
}

function setLively(isLively) {
  state.isLively = isLively;
  stage.classList.toggle('calm', !isLively);
}

// The marker slides to the chosen time, so the eye can follow what changed.
function moveMarker() {
  const chosen = document.querySelector('input[name=time]:checked').parentElement;
  const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = chosen;
  const marker = find('marker');
  marker.style.transform = `translate(${offsetLeft}px, ${offsetTop}px)`;
  marker.style.width = offsetWidth + 'px';
  marker.style.height = offsetHeight + 'px';
  if (state.isBooked) showBooked(true);
}

function book(event) {
  event.preventDefault();
  showBooked(!state.isBooked);
  if (state.isBooked) movement.joy = 1;
}

function showBooked(isBooked) {
  state.isBooked = isBooked;
  const time = document.querySelector('input[name=time]:checked').value;
  find('bookWords').textContent = isBooked ? `Booked for ${time}` : 'Book a place';
  find('book').classList.toggle('isBooked', isBooked);
}

function followPointer(event) {
  movement.lightGoal = { x: event.clientX / innerWidth * 2 - 1, y: event.clientY / innerHeight * 2 - 1 };
}

function drawFrame(now) {
  const seconds = Math.min((now - movement.last) / 1000, 0.05);
  movement.last = now;
  if (!wantsStillness.matches) {
    const pace = state.isLively ? 1 : 0.25;
    movement.turn += seconds * (movement.speed + movement.joy * 5) * pace;
    movement.joy = Math.max(movement.joy - seconds * 0.7, 0);
    for (const side of ['x', 'y']) {
      movement.light[side] += (movement.lightGoal[side] - movement.light[side]) * seconds * 6 * pace;
    }
    drawOnce();
  }
  requestAnimationFrame(drawFrame);
}

function drawOnce() {
  const size = { width: stage.clientWidth, height: stage.clientHeight };
  const scene = { ...movement, size, colour: state.colour, pot: placePot(size) };
  find('heat').textContent = Math.round(980 + Math.sin(movement.turn) * 14 + movement.joy * 220);
  if (!state.look.drawing) {
    paintGlaze(scene);
    return;
  }
  const sharpness = Math.min(Math.ceil(devicePixelRatio), 2); // Whole numbers keep thin rows clean.
  drawing.width = size.width * sharpness;
  drawing.height = size.height * sharpness;
  context.scale(sharpness, sharpness);
  window.POT_DRAWINGS[state.look.drawing](context, scene);
}

function placePot({ width, height }) {
  const isWide = width > 760;
  const [left, middle, tall] = isWide ? state.look.wide : state.look.tall;
  const potHeight = Math.min(tall * height, width * 0.56);
  return { x: left * width, top: middle * height - potHeight / 2, height: potHeight, tilt: 0.2 };
}

function openAnswer() {
  writeMessage();
  find('copy').textContent = 'Copy for my AI';
  find('answer').showModal();
}

function writeMessage() {
  const words = find('ownWords').value.trim();
  const lines = [
    `My look: ${state.look.name}`,
    `Main colour: ${state.colour}`,
    `Movement: ${state.isLively ? 'lively' : 'calm'}`,
    words ? `In my words: ${words}` : null,
    'Follow co-driver/guides/look.md and make it fit my app.',
  ];
  find('message').textContent = lines.filter(Boolean).join('\n');
}

async function copyMessage() {
  const message = find('message');
  try {
    await navigator.clipboard.writeText(message.textContent);
    find('copy').textContent = 'Copied. Now paste it to your AI';
  } catch {
    getSelection().selectAllChildren(message); // Some browsers do not allow copying from a file.
    find('copy').textContent = 'Press Ctrl and C to copy';
  }
}
