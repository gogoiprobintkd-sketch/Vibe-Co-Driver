// The screens of Rekha: the list of lessons, joining, signing in and paying.
import { createApp } from './app.js';
import * as practice from './practice.js';
import { showLesson } from './lesson-screen.js';
import { createAsk } from '../../shared/ask-app.js';
import { make, makeField, rupees, runOnce, showScreen } from '../../shared/screen-tools.js';

const ask = await createAsk(createApp, practice);
await showList();

async function showList() {
  let course;
  try {
    course = await ask('GET', '/lessons');
  } catch (problem) {
    const tryAgain = make('button', { class: 'main-button', onclick: showList }, 'Try again');
    return showScreen(make('h1', {}, 'Rekha did not open'), make('p', {}, problem.message), tryAgain);
  }
  const { lessons, you, priceInPaise } = course;
  showScreen(
    make('header', { class: 'top' }, make('h1', {}, 'Rekha'), drawAccountButton(you)),
    make('p', { class: 'intro' }, 'Learn to draw, one line at a time. Pick up a pencil and follow along.'),
    make('ul', { class: 'lessons' }, lessons.map(lesson => drawLessonLine(lesson, you))),
    !you?.hasPaid && drawOffer(you, priceInPaise));
}

function drawAccountButton(you) {
  if (!you) return make('button', { class: 'quiet', onclick: showSignIn }, 'Sign in');
  const signOut = async () => {
    await ask('POST', '/sign-out');
    await showList();
  };
  return make('button', { class: 'quiet', onclick: event => runOnce(event.target, signOut) }, `Sign out, ${you.name}`);
}

function drawLessonLine(lesson, you) {
  const open = () => showLesson({ ask, lessonId: lesson.id, isMember: Boolean(you), goBack: showList });
  const words = [
    make('strong', {}, lesson.title),
    make('span', {}, lesson.isOpen ? `${lesson.stepCount} steps` : `${lesson.stepCount} steps, in the full course`),
  ];
  if (!lesson.isOpen) return make('li', { class: 'lesson closed' }, words);
  const button = make('button', { class: 'lesson', onclick: () => runOnce(button, open) }, words);
  return make('li', {}, button);
}

function drawOffer(you, priceInPaise) {
  const start = you ? showPayment : showJoin;
  return make('section', { class: 'offer' },
    make('h2', {}, `The full course, ${rupees(priceInPaise)}`),
    make('p', {}, 'Pay once. Every lesson stays open, also the ones we add later.'),
    make('button', { class: 'main-button', onclick: event => runOnce(event.target, start) }, 'Get the full course'));
}

function showJoin() {
  const button = make('button', { class: 'main-button' }, 'Make my account');
  const form = make('form', {},
    makeField({ label: 'Your name', name: 'name', autocomplete: 'name', required: true }),
    makeField({ label: 'Email', name: 'email', type: 'email', autocomplete: 'email', required: true }),
    makeField({
      label: 'Password, 10 letters or more', name: 'password', type: 'password',
      autocomplete: 'new-password', required: true,
    }),
    button);
  onSubmit(form, button, async details => {
    await ask('POST', '/join', details);
    await showPayment();
  });
  const signIn = make('button', { class: 'quiet', onclick: showSignIn }, 'I already have an account');
  showScreen(backButton(), make('h1', { class: 'small-title' }, 'First, an account'), form, signIn);
}

function showSignIn() {
  const button = make('button', { class: 'main-button' }, 'Sign in');
  const form = make('form', {},
    makeField({ label: 'Email', name: 'email', type: 'email', autocomplete: 'email', required: true }),
    makeField({
      label: 'Password', name: 'password', type: 'password', autocomplete: 'current-password', required: true,
    }),
    button);
  onSubmit(form, button, async details => {
    await ask('POST', '/sign-in', details);
    await showList();
  });
  const join = make('button', { class: 'quiet', onclick: showJoin }, 'Make a new account');
  showScreen(backButton(), make('h1', { class: 'small-title' }, 'Welcome back'), form, join);
}

// A live app opens the payment company's own page here. We never see a card number.
async function showPayment() {
  const payment = await ask('POST', '/payments');
  const pay = async () => {
    await practice.payInPractice(ask, payment);
    await showList();
  };
  showScreen(
    backButton(),
    make('h1', { class: 'small-title' }, `Pay ${rupees(payment.amountInPaise)}`),
    make('p', { class: 'intro' }, 'This is a practice payment. No real money moves, and we do not ask for a card.'),
    make('button', { class: 'main-button', onclick: event => runOnce(event.target, pay) }, 'Pay in practice'));
}

function backButton() {
  return make('button', { class: 'quiet', onclick: showList }, 'Back to lessons');
}

function onSubmit(form, button, action) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    runOnce(button, () => action(Object.fromEntries(new FormData(form))));
  });
}
