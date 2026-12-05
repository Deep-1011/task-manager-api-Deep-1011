const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');
const users = require('../store/users');

module.exports = function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Missing or invalid token' });
  try {
    const payload = jwt.verify(token, jwtSecret);
    const user = users.findById(payload.id);
    if (!user) return res.status(401).json({ error: 'User no longer exists' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Missing or invalid token' });
  }
};
