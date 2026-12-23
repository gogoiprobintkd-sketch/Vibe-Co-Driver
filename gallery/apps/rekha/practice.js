// Practice settings, with a pretend payment company. No real money moves.
// A live app gets the secret from its payment company and keeps it in secret settings.
import { signatureOf } from './payments.js';

export const options = { paymentSecret: 'practice-payment-secret' };

// Does what a real payment company does after the customer has paid: it sends a signed message.
export async function payInPractice(ask, { paymentId, amountInPaise }) {
  const message = JSON.stringify({ paymentId, amountInPaise });
  const signature = await signatureOf(message, options.paymentSecret);
  await ask('POST', '/payment-company/paid', { message, signature });
}
