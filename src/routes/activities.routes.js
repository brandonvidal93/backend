const { Router } = require('express');
const {
  getAll, getById, create, update, remove, approve, reject
} = require('../controllers/activities.controller');
const { getAll: getAttendees, register, markAttendance, remove: removeAttendee } = require('../controllers/attendees.controller');
const { authenticate, requireAdmin, requireEditor } = require('../middlewares/auth.middleware');

const router = Router();

router.use(authenticate);

// Actividades
router.get('/', getAll);
router.get('/:id', getById);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);

// Aprobación (solo admin o editor global)
router.patch('/:id/approve', requireEditor, approve);
router.patch('/:id/reject', requireEditor, reject);

// Asistentes
router.get('/:activityId/attendees', getAttendees);
router.post('/:activityId/attendees', register);
router.patch('/:activityId/attendees/:id/attendance', markAttendance);
router.delete('/:activityId/attendees/:id', removeAttendee);

module.exports = router;
