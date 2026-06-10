const { Router } = require('express');
const {
  getAll, getById, create, update, remove, addMember, removeMember
} = require('../controllers/committees.controller');
const { authenticate, requireAdmin, requireEditor } = require('../middlewares/auth.middleware');

const router = Router();

router.use(authenticate);

router.get('/', getAll);
router.get('/:id', getById);
router.post('/', requireEditor, create);
router.put('/:id', requireEditor, update);
router.delete('/:id', requireAdmin, remove);

// Gestión de miembros (solo admin)
router.post('/:id/members', requireAdmin, addMember);
router.delete('/:id/members/:userId', requireAdmin, removeMember);

module.exports = router;
