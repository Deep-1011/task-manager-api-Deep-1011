const router = require('express').Router();
const c = require('../controllers/authController');
const v = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errors');

router.post('/register', v.register, asyncHandler(c.register));
router.post('/login', v.login, asyncHandler(c.login));
router.get('/me', authenticate, c.me); // profile + my registrations
module.exports = router;
