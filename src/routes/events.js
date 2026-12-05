const router = require('express').Router();
const c = require('../controllers/eventController');
const v = require('../middleware/validate');
const { authenticate, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errors');

router.use(authenticate);
router.get('/', c.list);
router.get('/:id', c.get);
router.post('/', requireRole('organizer'), v.event(false), c.create);
router.put('/:id', requireRole('organizer'), v.event(true), c.update);
router.delete('/:id', requireRole('organizer'), c.remove);
router.get('/:id/participants', requireRole('organizer'), c.participants);
router.post('/:id/register', asyncHandler(c.register));
router.delete('/:id/register', c.unregister);
module.exports = router;
