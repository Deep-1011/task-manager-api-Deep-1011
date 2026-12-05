const crypto = require('crypto');
const store = require('./fileStore');
const { ConflictError, NotFoundError } = require('../utils/errors');

const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const publicUser = ({ passwordHash, salt, ...u }) => u;

async function register({ name, email, password, preferences = {} }) {
  const users = await store.read('users');
  const normalized = email.toLowerCase();
  if (users.some((u) => u.email === normalized)) throw new ConflictError('Email already registered');
  const salt = crypto.randomBytes(16).toString('hex');
  const user = {
    id: crypto.randomUUID(), name, email: normalized, salt, passwordHash: hash(password, salt),
    preferences: { currency: 'INR', ...preferences }, createdAt: new Date().toISOString(),
  };
  users.push(user);
  await store.write('users', users);
  return publicUser(user);
}

async function verify(email, password) {
  const user = (await store.read('users')).find((u) => u.email === String(email).toLowerCase());
  if (!user) return null;
  const ok = crypto.timingSafeEqual(Buffer.from(hash(password, user.salt), 'hex'), Buffer.from(user.passwordHash, 'hex'));
  return ok ? publicUser(user) : null;
}

async function getById(id) {
  const user = (await store.read('users')).find((u) => u.id === id);
  if (!user) throw new NotFoundError('User');
  return publicUser(user);
}

module.exports = { register, verify, getById };
