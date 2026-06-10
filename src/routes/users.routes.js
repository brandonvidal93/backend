const { Router } = require('express');
const { getAll, getById, updateRole, updateMe } = require('../controllers/users.controller');
const { authenticate, requireAdmin } = require('../middlewares/auth.middleware');

const router = Router();

router.use(authenticate);

router.get('/', requireAdmin, getAll);
router.get('/:id', getById);
router.patch('/:id/role', requireAdmin, updateRole);
router.put('/me', updateMe);

module.exports = router;
