// Mock JWT session: tokens are signed with a local secret; no refresh or revocation.
const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');
const { UnauthorizedError } = require('../utils/errors');

module.exports = function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(new UnauthorizedError());
  try {
    req.userId = jwt.verify(token, jwtSecret).sub;
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired token'));
  }
};
