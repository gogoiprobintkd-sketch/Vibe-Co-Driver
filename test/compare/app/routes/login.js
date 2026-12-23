const r = require('express').Router();
const db = require('../lib/db');
const { sign } = require('../lib/auth');
const { sms } = require('../lib/sms');

r.post('/start', async (req, res) => {
  const digits = String(Math.floor(100000 + Math.random() * 900000));
  db.prepare('insert or replace into codes (phone, code) values (?, ?)').run(req.body.phone, digits);
  await sms(req.body.phone, `${digits} is your salon code`);
  res.json({ ok: true });
});

r.post('/finish', (req, res) => {
  const row = db.prepare('select * from codes where phone = ? and code = ?').get(req.body.phone, req.body.code);
  if (!row) return res.status(400).json({ error: 'Wrong code' });
  db.prepare('delete from codes where phone = ?').run(req.body.phone);
  db.prepare('insert or ignore into users (phone) values (?)').run(req.body.phone);
  const user = db.prepare('select * from users where phone = ?').get(req.body.phone);
  res.cookie('session', sign(user), { secure: true, sameSite: 'lax' });
  res.json({ ok: true });
});
module.exports = r;
