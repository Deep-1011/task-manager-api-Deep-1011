const { HttpError } = require('./errors');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const ROLES = ['organizer', 'attendee'];

function check(errors) { if (errors.length) throw new HttpError(400, 'Validation failed', errors); }

exports.register = (req, res, next) => {
  const { name, email, password, role = 'attendee' } = req.body || {};
  const e = [];
  if (!name || typeof name !== 'string') e.push('name is required');
  if (!email || !EMAIL_RE.test(email)) e.push('a valid email is required');
  if (!password || String(password).length < 6) e.push('password must be at least 6 characters');
  if (!ROLES.includes(role)) e.push(`role must be one of ${ROLES.join(', ')}`);
  check(e); next();
};

exports.login = (req, res, next) => {
  const { email, password } = req.body || {};
  check(!email || !password ? ['email and password are required'] : []); next();
};

// partial=true for PUT, where every field is optional but must be valid if present
exports.event = (partial) => (req, res, next) => {
  const { title, description, date, time } = req.body || {};
  const e = [];
  const need = (v, name) => { if (!partial && (v === undefined || v === '')) e.push(`${name} is required`); };
  need(title, 'title'); need(description, 'description'); need(date, 'date'); need(time, 'time');
  if (title !== undefined && (typeof title !== 'string' || !title.trim())) e.push('title must be a non-empty string');
  if (description !== undefined && typeof description !== 'string') e.push('description must be a string');
  if (date !== undefined && (!DATE_RE.test(date) || Number.isNaN(Date.parse(date)))) e.push('date must be YYYY-MM-DD');
  if (time !== undefined && !TIME_RE.test(time)) e.push('time must be HH:mm (24h)');
  if (partial && [title, description, date, time].every((v) => v === undefined)) e.push('nothing to update');
  check(e); next();
};
