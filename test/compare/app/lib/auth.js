const jwt = require('jsonwebtoken');
const db = require('./db');
const KEY = process.env.SESSION_KEY || 'salon-dev';
exports.sign = user => jwt.sign({ id: user.id }, KEY, { expiresIn: '30d' });
exports.requireUser = (req, res, next) => {
  try { req.user = db.prepare('select * from users where id = ?').get(jwt.verify(req.cookies.session, KEY).id); } catch {}
  if (!req.user) return res.status(401).json({ error: 'Please sign in' });
  next();
};
exports.requireOwner = (req, res, next) => req.user.role === 'owner' ? next() : res.status(403).json({ error: 'Not allowed' });
