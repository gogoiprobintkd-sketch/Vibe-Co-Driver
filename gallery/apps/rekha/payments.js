// Works out the signature of a payment message.
// Only we and the payment company know the secret, so only they can sign.
export async function signatureOf(message, secret) {
  const letters = new TextEncoder();
  const method = { name: 'HMAC', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('raw', letters.encode(secret), method, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, letters.encode(message));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('');
}
