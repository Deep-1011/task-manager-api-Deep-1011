const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../store/db');
const email = require('../services/email');
const { jwtSecret, jwtExpiresIn } = require('../config');
const { HttpError } = require('../middleware/errors');

const publicUser = ({ passwordHash, ...u }) => u;

exports.register = async (req, res) => {
  const { name, email: address, password, role = 'attendee' } = req.body;
  const exists = [...db.users.values()].some((u) => u.email === address.toLowerCase());
  if (exists) throw new HttpError(409, 'Email already registered');
  const user = { id: db.seq.user++, name, email: address.toLowerCase(), role, passwordHash: await bcrypt.hash(password, 10) };
  db.users.set(user.id, user);
  // Fire-and-forget welcome mail; a mail failure should not fail signup.
  email.send({ to: user.email, subject: 'Welcome to Virtual Events', text: `Hi ${name}, your ${role} account is ready.` })
    .catch((e) => console.error('welcome email failed', e.message));
  res.status(201).json({ message: 'User registered', user: publicUser(user) });
};

exports.login = async (req, res) => {
  const { email: address, password } = req.body;
  const user = [...db.users.values()].find((u) => u.email === address.toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(401, 'Invalid email or password');
  const token = jwt.sign({ id: user.id, role: user.role }, jwtSecret, { expiresIn: jwtExpiresIn });
  res.json({ token, user: publicUser(user) });
};

exports.me = (req, res) => {
  const registrations = [...db.events.values()].filter((e) => e.participants.has(req.user.id)).map((e) => ({ id: e.id, title: e.title, date: e.date, time: e.time }));
  res.json({ user: publicUser(req.user), registrations });
};
