// Kesh: the rules for booking a salon chair.
// People sign in with a code on their phone, pick a free time, and can cancel only their own booking.
import {
  createHandler, createLimit, isSameSecret, newSecretId, readPhone, readText, Refusal,
} from '../../shared/app-tools.js';

const SERVICES = [
  { id: 'cut', name: 'Haircut', minutes: 30, priceInPaise: 35000 },
  { id: 'colour', name: 'Colour', minutes: 90, priceInPaise: 180000 },
  { id: 'spa', name: 'Hair spa', minutes: 60, priceInPaise: 90000 },
  { id: 'beard', name: 'Beard trim', minutes: 30, priceInPaise: 20000 },
];

// Times are counted in minutes from midnight. 10 in the morning is 600.
const OPENS_AT = 10 * 60;
const CLOSES_AT = 19 * 60;
const MINUTES_BETWEEN_TIMES = 30;
const DAYS_AHEAD = 6;
const MOST_BOOKINGS_PER_PERSON = 3; // So that nobody can block the whole day.
const MINUTES_A_CODE_WORKS = 10;
const TRIES_PER_CODE = 5;

export function createApp({ sendMessage, now = Date.now, busyTimes = [] }) {
  const codes = new Map();
  const sessions = new Map();
  const bookings = [...busyTimes];
  const countMessage = createLimit({
    tries: 3, minutes: 60, now, message: 'We sent 3 codes already. Try again in an hour.',
  });

  function showServices() {
    return { body: { services: SERVICES, days: nextDays(now()) } };
  }

  async function sendCode({ body }) {
    const phone = readPhone(body.phone);
    countMessage(phone); // Every message costs money.
    const code = newSixDigitCode();
    codes.set(phone, { code, worksUntil: now() + MINUTES_A_CODE_WORKS * 60_000, triesLeft: TRIES_PER_CODE });
    await sendMessage(phone, `${code} is your Kesh code. It works for ${MINUTES_A_CODE_WORKS} minutes.`);
    return { body: { ok: true } }; // Never send the code back in this answer.
  }

  function signIn({ body }) {
    const phone = readPhone(body.phone);
    const sent = codes.get(phone);
    const isUsable = sent && now() < sent.worksUntil && sent.triesLeft > 0;
    if (!isUsable) throw new Refusal(401, 'This code no longer works. Ask for a new one.');
    sent.triesLeft -= 1;
    if (!isSameSecret(body.code, sent.code)) throw new Refusal(401, 'This is not the code we sent.');

    codes.delete(phone); // A code works once.
    const session = newSecretId();
    sessions.set(session, phone);
    return { session, body: { ok: true } };
  }

  // Shows which times are free. It never says who has the others.
  function showTimes({ day, serviceId }) {
    const service = findService(serviceId);
    mustBeOpenDay(day);
    const times = [];
    for (let start = OPENS_AT; start + service.minutes <= CLOSES_AT; start += MINUTES_BETWEEN_TIMES) {
      times.push({ start, isFree: isTimeFree(day, start, service.minutes) });
    }
    return { body: { times } };
  }

  // Checking and saving happen in one go, so two people cannot get the same chair.
  // With a database, add a rule there too that refuses overlapping times.
  function book({ body, session }) {
    const phone = mustBeSignedIn(session);
    const service = findService(body.serviceId);
    mustBeOpenDay(body.day);
    mustBeRealTime(body.start, service.minutes);
    if (upcomingBookingsOf(phone).length >= MOST_BOOKINGS_PER_PERSON) {
      throw new Refusal(400, `You can have ${MOST_BOOKINGS_PER_PERSON} bookings at a time.`);
    }
    if (!isTimeFree(body.day, body.start, service.minutes)) {
      throw new Refusal(409, 'Someone just took this time. Please choose another.');
    }
    const booking = {
      id: newSecretId(), phone, day: body.day, start: body.start, minutes: service.minutes,
      service: service.name, priceInPaise: service.priceInPaise,
    };
    bookings.push(booking);
    return { body: { id: booking.id } };
  }

  function showMyBookings({ session }) {
    const phone = mustBeSignedIn(session);
    return { body: { bookings: upcomingBookingsOf(phone).map(({ phone, ...booking }) => booking) } };
  }

  function cancel({ id, session }) {
    const phone = mustBeSignedIn(session);
    const place = bookings.findIndex(booking => booking.id === id && booking.phone === phone);
    // The same answer for "not yours" and "does not exist", so that nobody learns which bookings exist.
    if (place < 0) throw new Refusal(404, 'We cannot find this booking.');
    bookings.splice(place, 1);
    return { body: { ok: true } };
  }

  function mustBeSignedIn(session) {
    const phone = sessions.get(session);
    if (!phone) throw new Refusal(401, 'Please sign in first.');
    return phone;
  }

  function mustBeOpenDay(day) {
    if (!nextDays(now()).includes(day)) throw new Refusal(400, 'Choose one of the days shown.');
  }

  function upcomingBookingsOf(phone) {
    return bookings.filter(booking => booking.phone === phone && booking.day >= dayOf(now()));
  }

  // Two bookings clash when each one starts before the other ends.
  function isTimeFree(day, start, minutes) {
    const isPast = day === dayOf(now()) && start <= minutesSinceMidnight(now());
    const clashes = bookings.some(booking => {
      return booking.day === day && start < booking.start + booking.minutes && booking.start < start + minutes;
    });
    return !isPast && !clashes;
  }

  const handle = createHandler({
    'GET /services': showServices,
    'GET /times/:day/:serviceId': showTimes,
    'POST /code': sendCode,
    'POST /sign-in': signIn,
    'GET /bookings': showMyBookings,
    'POST /bookings': book,
    'POST /bookings/:id/cancel': cancel,
  });
  return { handle };
}

function findService(id) {
  const service = SERVICES.find(service => service.id === id);
  if (!service) throw new Refusal(400, 'Choose one of the services shown.');
  return service;
}

function mustBeRealTime(start, minutes) {
  const isOnTheClock = Number.isInteger(start) && start % MINUTES_BETWEEN_TIMES === 0;
  if (!isOnTheClock || start < OPENS_AT || start + minutes > CLOSES_AT) {
    throw new Refusal(400, 'We are not open at this time.');
  }
}

function newSixDigitCode() {
  const [number] = crypto.getRandomValues(new Uint32Array(1));
  return String(number % 1_000_000).padStart(6, '0');
}

// Today and the days after it, written like 2026-12-23.
export function nextDays(time) {
  const days = [];
  for (let ahead = 0; ahead <= DAYS_AHEAD; ahead++) {
    const date = new Date(time);
    date.setDate(date.getDate() + ahead);
    days.push(dayOf(date.getTime()));
  }
  return days;
}

function dayOf(time) {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function minutesSinceMidnight(time) {
  const date = new Date(time);
  return date.getHours() * 60 + date.getMinutes();
}
