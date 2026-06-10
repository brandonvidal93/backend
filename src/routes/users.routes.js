const { Router } = require('express');
const { getAll, getById, create, update, remove, updateRole, updateMe } = require('../controllers/users.controller');
const { authenticate, requireAdmin } = require('../middlewares/auth.middleware');

const router = Router();

router.use(authenticate);

router.get('/', requireAdmin, getAll);
router.post('/', requireAdmin, create);
router.get('/:id', getById);
router.put('/me', updateMe);
router.put('/:id', requireAdmin, update);
router.patch('/:id/role', requireAdmin, updateRole);
router.delete('/:id', requireAdmin, remove);

module.exports = router;
