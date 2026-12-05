const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isStringArray(v) { return Array.isArray(v) && v.every((x) => typeof x === 'string' && x.trim()); }

exports.signup = (req, res, next) => {
  const { name, email, password, preferences = [] } = req.body || {};
  const errors = [];
  if (!name || typeof name !== 'string') errors.push('name is required');
  if (!email || !EMAIL_RE.test(email)) errors.push('a valid email is required');
  if (!password || typeof password !== 'string' || password.length < 6) errors.push('password must be at least 6 characters');
  if (!isStringArray(preferences) && preferences.length !== 0) errors.push('preferences must be an array of strings');
  if (errors.length) return res.status(400).json({ errors });
  next();
};

exports.login = (req, res, next) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ errors: ['email and password are required'] });
  next();
};

exports.preferences = (req, res, next) => {
  const { preferences } = req.body || {};
  if (!isStringArray(preferences)) return res.status(400).json({ errors: ['preferences must be an array of non-empty strings'] });
  next();
};
