const r = require('express').Router();
const db = require('../lib/db');

// The payment company calls this when a customer has paid.
r.post('/done', (req, res) => {
  if (req.body.event === 'payment.captured') db.prepare("update bookings set status = 'paid' where id = ?").run(req.body.bookingId);
  res.json({ ok: true });
});
module.exports = r;
