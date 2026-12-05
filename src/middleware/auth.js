const jwt = require('jsonwebtoken');
const db = require('../store/db');
const { jwtSecret } = require('../config');
const { HttpError } = require('./errors');

function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(new HttpError(401, 'Authentication required'));
  try {
    const { id } = jwt.verify(token, jwtSecret);
    const user = db.users.get(id);
    if (!user) return next(new HttpError(401, 'User not found'));
    req.user = user;
    next();
  } catch {
    next(new HttpError(401, 'Invalid or expired token'));
  }
}

const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(new HttpError(403, `Only ${roles.join('/')} users can do this`));

module.exports = { authenticate, requireRole };
