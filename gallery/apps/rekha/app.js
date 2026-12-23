// Rekha: the rules for a drawing course with free and paid lessons.
// People join with email and password. A lesson opens only after the payment company says "paid".
import {
  createHandler, createLimit, isSameSecret, newSecretId, readText, Refusal,
} from '../../shared/app-tools.js';
import { hashPassword, isRightPassword } from './passwords.js';
import { signatureOf } from './payments.js';
import { LESSONS } from './lessons.js';

const PRICE_IN_PAISE = 49900;
const SHORTEST_PASSWORD = 10;
const WRONG_SIGN_IN = 'Email or password is not right.';

export function createApp({ paymentSecret, now = Date.now }) {
  const members = new Map();
  const sessions = new Map();
  const payments = new Map();
  const notes = [];
  const countSignIn = createLimit({
    tries: 5, minutes: 15, now, message: 'Too many tries. Wait 15 minutes and try again.',
  });

  // Everyone may see the list, but not the lines inside paid lessons.
  function showLessons({ session }) {
    const member = findMember(session);
    const lessons = LESSONS.map(lesson => ({
      id: lesson.id, title: lesson.title, isFree: lesson.isFree,
      stepCount: lesson.steps.length, isOpen: mayOpen(member, lesson),
    }));
    const you = member ? { name: member.name, hasPaid: member.hasPaid } : null;
    return { body: { lessons, you, priceInPaise: PRICE_IN_PAISE } };
  }

  function showLesson({ id, session }) {
    const lesson = mustOpen(id, session);
    const itsNotes = notes.filter(note => note.lessonId === id).map(({ name, text }) => ({ name, text }));
    return { body: { title: lesson.title, steps: lesson.steps, notes: itsNotes } };
  }

  async function join({ body }) {
    const name = readText(body.name, { name: 'Your name', longest: 40 });
    const email = readEmail(body.email);
    const password = readText(body.password, { name: 'Password', longest: 200 });
    if (password.length < SHORTEST_PASSWORD) {
      throw new Refusal(400, `Use at least ${SHORTEST_PASSWORD} letters. Three random words work well.`);
    }
    const passwordHash = await hashPassword(password); // We never keep the password itself.
    if (members.has(email)) throw new Refusal(400, 'We could not make this account. Try signing in.');
    members.set(email, { name, email, passwordHash, hasPaid: false });
    return { session: startSession(email), body: { ok: true } };
  }

  async function signIn({ body }) {
    const email = readEmail(body.email);
    countSignIn(email);
    const member = members.get(email);
    const isRight = await isRightPassword(body.password, member?.passwordHash);
    // One message for both mistakes, so that nobody can find out who has an account.
    if (!isRight) throw new Refusal(401, WRONG_SIGN_IN);
    return { session: startSession(email), body: { ok: true } };
  }

  function signOut({ session }) {
    sessions.delete(session);
    return { session: null, body: { ok: true } };
  }

  function startPayment({ session }) {
    const member = mustBeMember(session);
    if (member.hasPaid) throw new Refusal(400, 'You already have the full course.');
    const id = newSecretId();
    payments.set(id, { email: member.email, amountInPaise: PRICE_IN_PAISE });
    return { body: { paymentId: id, amountInPaise: PRICE_IN_PAISE } };
  }

  // The payment company calls this, not the customer. Its signature proves who is speaking.
  async function hearFromPaymentCompany({ body }) {
    const message = readText(body.message, { name: 'Message', longest: 500 });
    const expected = await signatureOf(message, paymentSecret);
    if (!isSameSecret(body.signature, expected)) throw new Refusal(401, 'This message is not signed.');

    const { paymentId, amountInPaise } = JSON.parse(message);
    const payment = payments.get(paymentId);
    if (!payment || payment.amountInPaise !== amountInPaise) throw new Refusal(400, 'This payment does not match.');
    members.get(payment.email).hasPaid = true;
    return { body: { ok: true } };
  }

  function addNote({ id, body, session }) {
    const member = mustBeMember(session);
    mustOpen(id, session);
    const text = readText(body.text, { name: 'Note', longest: 300 });
    notes.push({ lessonId: id, name: member.name, text });
    return { body: { ok: true } };
  }

  function startSession(email) {
    const session = newSecretId();
    sessions.set(session, email);
    return session;
  }

  function findMember(session) {
    return members.get(sessions.get(session)) ?? null;
  }

  function mustBeMember(session) {
    const member = findMember(session);
    if (!member) throw new Refusal(401, 'Please sign in first.');
    return member;
  }

  function mustOpen(id, session) {
    const lesson = LESSONS.find(lesson => lesson.id === id);
    if (!lesson) throw new Refusal(404, 'We cannot find this lesson.');
    if (!mayOpen(findMember(session), lesson)) throw new Refusal(402, 'This lesson is part of the full course.');
    return lesson;
  }

  const handle = createHandler({
    'GET /lessons': showLessons,
    'GET /lessons/:id': showLesson,
    'POST /lessons/:id/notes': addNote,
    'POST /join': join,
    'POST /sign-in': signIn,
    'POST /sign-out': signOut,
    'POST /payments': startPayment,
    'POST /payment-company/paid': hearFromPaymentCompany,
  });
  return { handle };
}

function mayOpen(member, lesson) {
  return lesson.isFree || member?.hasPaid === true;
}

function readEmail(value) {
  const email = readText(value, { name: 'Email', longest: 120 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Refusal(400, 'Check your email address.');
  return email;
}
