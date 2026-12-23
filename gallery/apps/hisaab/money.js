// The money rules of Hisaab. Money is counted in paise, as whole numbers, so nothing gets lost.

// 100 rupees for 3 people is 33.34 + 33.33 + 33.33. The first people pay the leftover paise.
export function splitEvenly(amountInPaise, personIds) {
  const smallShare = Math.floor(amountInPaise / personIds.length);
  const leftover = amountInPaise - smallShare * personIds.length;
  return personIds.map((personId, index) => {
    const extra = index < leftover ? 1 : 0;
    return { personId, amountInPaise: smallShare + extra };
  });
}

// Finds a short list of payments that makes everybody even.
// The person who owes the most pays the person who should get the most, again and again.
export function whoPaysWhom(people, spends) {
  const balances = findBalances(people, spends);
  const payments = [];
  while (true) {
    balances.sort((first, second) => first.amount - second.amount);
    const owesMost = balances[0];
    const getsMost = balances[balances.length - 1];
    if (owesMost.amount === 0) return payments;

    const amount = Math.min(-owesMost.amount, getsMost.amount);
    owesMost.amount += amount;
    getsMost.amount -= amount;
    payments.push({ from: owesMost.personId, to: getsMost.personId, amountInPaise: amount });
  }
}

// Above zero: this person should get money back. Below zero: this person owes money.
function findBalances(people, spends) {
  const amounts = new Map(people.map(person => [person.id, 0]));
  for (const spend of spends) {
    amounts.set(spend.paidBy, amounts.get(spend.paidBy) + spend.amountInPaise);
    for (const share of spend.shares) {
      amounts.set(share.personId, amounts.get(share.personId) - share.amountInPaise);
    }
  }
  return [...amounts].map(([personId, amount]) => ({ personId, amount }));
}
