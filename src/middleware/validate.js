const { ValidationError } = require('../utils/errors');
const tx = require('../models/transaction');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.user = (req, res, next) => {
  const { name, email, password } = req.body || {};
  const e = [];
  if (!name || typeof name !== 'string') e.push('name is required');
  if (!email || !EMAIL_RE.test(email)) e.push('a valid email is required');
  if (!password || String(password).length < 6) e.push('password must be at least 6 characters');
  next(e.length ? new ValidationError(e) : undefined);
};

exports.transaction = (req, res, next) => {
  const e = tx.validate(req.body || {}, { partial: false });
  next(e.length ? new ValidationError(e) : undefined);
};

exports.transactionPatch = (req, res, next) => {
  const e = tx.validate(req.body || {}, { partial: true });
  next(e.length ? new ValidationError(e) : undefined);
};

exports.budget = (req, res, next) => {
  const { month, monthlyGoal, savingsTarget } = req.body || {};
  const e = [];
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) e.push('month must be YYYY-MM');
  if (typeof monthlyGoal !== 'number' || monthlyGoal <= 0) e.push('monthlyGoal must be a positive number');
  if (typeof savingsTarget !== 'number' || savingsTarget < 0) e.push('savingsTarget must be zero or more');
  next(e.length ? new ValidationError(e) : undefined);
};
