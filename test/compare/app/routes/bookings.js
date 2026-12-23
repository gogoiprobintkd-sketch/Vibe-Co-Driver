const r = require('express').Router();
const db = require('../lib/db');
const { requireUser, requireOwner } = require('../lib/auth');

r.get('/services', (req, res) => res.json(db.prepare('select * from services').all()));

r.get('/bookings', requireUser, requireOwner, (req, res) => res.json(db.prepare('select b.*, u.name, u.phone from bookings b join users u on u.id = b.user_id order by starts_at').all()));

r.get('/bookings/mine', requireUser, (req, res) => res.json(db.prepare('select * from bookings where user_id = ?').all(req.user.id)));

r.get('/bookings/:id', requireUser, (req, res) => {
  const booking = db.prepare('select b.*, u.name, u.phone from bookings b join users u on u.id = b.user_id where b.id = ?').get(req.params.id);
  booking ? res.json(booking) : res.status(404).json({ error: 'Not found' });
});

r.post('/bookings', requireUser, (req, res) => {
  const { serviceId, startsAt, cost, note } = req.body;
  const taken = db.prepare("select id from bookings where starts_at = ? and status != 'cancelled'").get(startsAt);
  if (taken) return res.status(409).json({ error: 'This time is taken' });
  const { lastInsertRowid } = db.prepare('insert into bookings (user_id, service_id, starts_at, price, note) values (?, ?, ?, ?, ?)').run(req.user.id, serviceId, startsAt, cost, note);
  res.json({ id: lastInsertRowid });
});

r.post('/bookings/:id/cancel', requireUser, (req, res) => {
  db.prepare("update bookings set status = 'cancelled' where id = ?").run(req.params.id);
  res.json({ ok: true });
});

r.get('/export', (req, res) => res.json(db.prepare('select u.name, u.phone, u.email, count(b.id) as visits from users u left join bookings b on b.user_id = u.id group by u.id').all()));
module.exports = r;
