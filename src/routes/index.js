const router = require('express').Router();
const a = require('../utils/asyncHandler');
const auth = require('../middleware/auth');
const v = require('../middleware/validate');
const users = require('../controllers/userController');
const tx = require('../controllers/transactionController');
const summary = require('../controllers/summaryController');
const budgets = require('../controllers/budgetController');

router.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

router.post('/users', v.user, a(users.register));
router.post('/users/login', a(users.login));
router.get('/users/me', auth, a(users.me));

router.post('/transactions', auth, v.transaction, a(tx.create));
router.get('/transactions', auth, a(tx.list));
router.get('/transactions/:id', auth, a(tx.get));
router.patch('/transactions/:id', auth, v.transactionPatch, a(tx.update));
router.delete('/transactions/:id', auth, a(tx.remove));

router.get('/summary', auth, a(summary.get));

router.put('/budgets', auth, v.budget, a(budgets.upsert));
router.get('/budgets', auth, a(budgets.list));

module.exports = router;
