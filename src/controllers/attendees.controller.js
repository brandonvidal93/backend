const { supabase } = require('../config/supabase');

/**
 * GET /api/activities/:activityId/attendees
 */
const getAll = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('activity_attendees')
      .select('*')
      .eq('activity_id', req.params.activityId)
      .order('registered_at', { ascending: true });

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/activities/:activityId/attendees
 */
const register = async (req, res, next) => {
  try {
    const { full_name, phone, user_id } = req.body;

    const { data, error } = await supabase
      .from('activity_attendees')
      .insert({
        activity_id: req.params.activityId,
        full_name,
        phone: phone || null,
        user_id: user_id || null,
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/activities/:activityId/attendees/:id/attendance
 * Marcar asistencia (attended: true/false)
 */
const markAttendance = async (req, res, next) => {
  try {
    const { attended } = req.body;

    const { data, error } = await supabase
      .from('activity_attendees')
      .update({ attended })
      .eq('id', req.params.id)
      .eq('activity_id', req.params.activityId)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/activities/:activityId/attendees/:id
 */
const remove = async (req, res, next) => {
  try {
    const { error } = await supabase
      .from('activity_attendees')
      .delete()
      .eq('id', req.params.id)
      .eq('activity_id', req.params.activityId);

    if (error) return res.status(400).json({ error: error.message });
    res.json({ message: 'Asistente eliminado.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, register, markAttendance, remove };
