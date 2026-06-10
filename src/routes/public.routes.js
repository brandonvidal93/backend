const { Router } = require('express');
const { supabaseAdmin } = require('../config/supabase');

const router = Router();

/**
 * GET /api/public/activities
 * Retorna actividades aprobadas y planificadas o en curso (sin autenticación)
 */
router.get('/activities', async (req, res, next) => {
  try {
    // Sincronizar estados antes de devolver
    await supabaseAdmin.rpc('sync_activity_statuses');

    const { data, error } = await supabaseAdmin
      .from('activities')
      .select(`
        id, name, description, location, start_date, end_date, status,
        activity_committees(committee_id, committees(id, name, color))
      `)
      .eq('approval_status', 'approved')
      .in('status', ['planned', 'in_progress'])
      .order('start_date', { ascending: true });

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
