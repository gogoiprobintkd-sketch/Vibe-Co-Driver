// Hisaab: the rules for sharing the cost of a trip.
// A trip is private. You get in by starting it, or with an invite code from a friend.
import {
  createHandler, newInviteCode, newSecretId, readText, Refusal,
} from '../../shared/app-tools.js';
import { splitEvenly, whoPaysWhom } from './money.js';

const MOST_PEOPLE = 20;
const MOST_SPENDS = 500;
const LARGEST_SPEND_IN_PAISE = 100_000_000; // 10 lakh rupees. More is probably a typing mistake.

export function createApp() {
  const trips = new Map(); // Found by invite code.
  const sessions = new Map(); // Which trip and which person each phone belongs to.

  function startTrip({ body }) {
    const trip = {
      name: readText(body.tripName, { name: 'Trip name', longest: 40 }),
      inviteCode: newInviteCode(),
      people: [],
      spends: [],
    };
    const person = addPerson(trip, body.yourName);
    trips.set(trip.inviteCode, trip);
    return { session: startSession(trip, person), body: { ok: true } };
  }

  function joinTrip({ body }) {
    const code = readText(body.inviteCode, { name: 'Invite code', longest: 20 }).toUpperCase();
    const trip = trips.get(code);
    if (!trip) throw new Refusal(404, 'No trip has this code. Check it with your friend.');
    const person = addPerson(trip, body.yourName);
    return { session: startSession(trip, person), body: { ok: true } };
  }

  // The session decides which trip you see. There is no place to ask for another one.
  function showTrip({ session }) {
    const { trip, person } = mustBeOnTrip(session);
    const totalInPaise = trip.spends.reduce((total, spend) => total + spend.amountInPaise, 0);
    return {
      body: {
        name: trip.name, inviteCode: trip.inviteCode, people: trip.people, spends: trip.spends,
        yourId: person.id, totalInPaise, payments: whoPaysWhom(trip.people, trip.spends),
      },
    };
  }

  function addSpend({ body, session }) {
    const { trip, person } = mustBeOnTrip(session);
    if (trip.spends.length >= MOST_SPENDS) throw new Refusal(400, 'This trip is full. Start a new one.');
    const sharedBy = readPeople(trip, body.sharedBy);
    const amountInPaise = readAmount(body.amountInPaise);
    trip.spends.push({
      id: newSecretId(),
      what: readText(body.what, { name: 'What was it for', longest: 60 }),
      amountInPaise,
      paidBy: findPerson(trip, body.paidBy).id,
      addedBy: person.id,
      shares: splitEvenly(amountInPaise, sharedBy),
    });
    return { body: { ok: true } };
  }

  function removeSpend({ id, session }) {
    const { trip, person } = mustBeOnTrip(session);
    const place = trip.spends.findIndex(spend => spend.id === id);
    if (place < 0) throw new Refusal(404, 'We cannot find this spend.');
    if (trip.spends[place].addedBy !== person.id) {
      throw new Refusal(403, 'Only the person who added this can remove it.');
    }
    trip.spends.splice(place, 1);
    return { body: { ok: true } };
  }

  function startSession(trip, person) {
    const session = newSecretId();
    sessions.set(session, { trip, person });
    return session;
  }

  function mustBeOnTrip(session) {
    const place = sessions.get(session);
    if (!place) throw new Refusal(401, 'Start a trip or join one first.');
    return place;
  }

  const handle = createHandler({
    'POST /trips': startTrip,
    'POST /join': joinTrip,
    'GET /trip': showTrip,
    'POST /spends': addSpend,
    'POST /spends/:id/remove': removeSpend,
  });
  return { handle };
}

function addPerson(trip, value) {
  const name = readText(value, { name: 'Your name', longest: 30 });
  if (trip.people.length >= MOST_PEOPLE) throw new Refusal(400, 'This trip is full.');
  const isTaken = trip.people.some(person => person.name.toLowerCase() === name.toLowerCase());
  if (isTaken) throw new Refusal(400, 'Someone on this trip has this name. Add your last name.');
  const person = { id: newSecretId(), name };
  trip.people.push(person);
  return person;
}

function findPerson(trip, id) {
  const person = trip.people.find(person => person.id === id);
  if (!person) throw new Refusal(400, 'This person is not on the trip.');
  return person;
}

function readPeople(trip, ids) {
  if (!Array.isArray(ids) || ids.length === 0) throw new Refusal(400, 'Choose who shares this.');
  const withoutRepeats = [...new Set(ids)];
  return withoutRepeats.map(id => findPerson(trip, id).id);
}

function readAmount(value) {
  const isGood = Number.isInteger(value) && value > 0 && value <= LARGEST_SPEND_IN_PAISE;
  if (!isGood) throw new Refusal(400, 'Enter an amount above zero.');
  return value;
}
