const r = require('express').Router();
const db = require('../lib/db');
const { requireUser } = require('../lib/auth');
const { avatar } = require('../lib/avatar');

r.get('/', requireUser, (req, res) => res.json({ ...req.user, picture: req.user.email && avatar(req.user.email) }));

r.post('/', requireUser, (req, res) => {
  const next = { ...req.user, ...req.body, id: req.user.id };
  db.prepare('update users set phone = @phone, name = @name, email = @email, role = @role where id = @id').run(next);
  res.json({ ok: true });
});
module.exports = r;
