exports.sms = (to, text) => fetch(process.env.SMS_URL, { method: 'POST', headers: { authorization: 'Bearer ' + process.env.SMS_KEY }, body: JSON.stringify({ to, text }) });
