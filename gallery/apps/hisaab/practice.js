// Practice settings: a trip with four friends, so there is something to look at.
export const options = {};

// Uses the app the way real people would. Gives back the session of "You".
export async function prepare(app) {
  const start = { tripName: 'Goa, 4 days', yourName: 'You' };
  const { session } = await app.handle({ method: 'POST', path: '/trips', body: start });
  const { body: trip } = await app.handle({ method: 'GET', path: '/trip', session });
  for (const yourName of ['Asha', 'Kabir', 'Zoya']) {
    await app.handle({ method: 'POST', path: '/join', body: { inviteCode: trip.inviteCode, yourName } });
  }
  const { body: fullTrip } = await app.handle({ method: 'GET', path: '/trip', session });
  const [you, asha, kabir, zoya] = fullTrip.people.map(person => person.id);
  const everyone = [you, asha, kabir, zoya];
  const spends = [
    { what: 'Train tickets', amountInPaise: 480000, paidBy: asha, sharedBy: everyone },
    { what: 'Scooters', amountInPaise: 160000, paidBy: kabir, sharedBy: [kabir, zoya] },
    { what: 'Fish thali', amountInPaise: 124500, paidBy: you, sharedBy: everyone },
  ];
  for (const spend of spends) await app.handle({ method: 'POST', path: '/spends', body: spend, session });
  return session;
}
