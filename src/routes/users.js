const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const users = require('../store/users');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/auth');
const { jwtSecret, jwtExpiresIn } = require('../config');

const router = express.Router();

router.post('/signup', validate.signup, async (req, res, next) => {
  try {
    const { name, email, password, preferences = [] } = req.body;
    if (users.findByEmail(email)) return res.status(409).json({ error: 'Email already registered' });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = users.create({ name, email, passwordHash, preferences });
    res.status(200).json({ message: 'User registered', user: { id: user.id, name, email, preferences } });
  } catch (e) { next(e); }
});

router.post('/login', validate.login, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = users.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const token = jwt.sign({ id: user.id, email }, jwtSecret, { expiresIn: jwtExpiresIn });
    res.json({ token });
  } catch (e) { next(e); }
});

router.get('/preferences', authenticate, (req, res) => {
  res.json({ preferences: req.user.preferences });
});

router.put('/preferences', authenticate, validate.preferences, (req, res) => {
  req.user.preferences = req.body.preferences.map((p) => p.trim());
  res.json({ message: 'Preferences updated', preferences: req.user.preferences });
});

module.exports = router;
