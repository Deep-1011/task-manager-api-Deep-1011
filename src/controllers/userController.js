const jwt = require('jsonwebtoken');
const users = require('../services/userService');
const { jwtSecret } = require('../config');
const { UnauthorizedError } = require('../utils/errors');

const sign = (user) => jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: '2h' });

exports.register = async (req, res) => {
  const user = await users.register(req.body);
  res.status(201).json({ user, token: sign(user) });
};
exports.login = async (req, res) => {
  const user = await users.verify(req.body.email, req.body.password);
  if (!user) throw new UnauthorizedError('Invalid email or password');
  res.json({ user, token: sign(user) });
};
exports.me = async (req, res) => res.json({ user: await users.getById(req.userId) });
