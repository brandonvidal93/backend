const { supabase, supabaseAdmin } = require('../config/supabase');

/**
 * GET /api/activities
 * Soporta filtros: ?status=planned&committee_id=xxx&approval_status=pending
 */
const getAll = async (req, res, next) => {
  try {
    const { status, committee_id, approval_status } = req.query;

    let query = supabase
      .from('activities')
      .select(`
        *,
        activity_committees(committee_id, committees(id, name, color)),
        profiles!activities_created_by_fkey(id, full_name)
      `)
      .order('start_date', { ascending: true });

    if (status) query = query.eq('status', status);
    if (approval_status) query = query.eq('approval_status', approval_status);
    if (committee_id) {
      query = query.eq('activity_committees.committee_id', committee_id);
    }

    const { data, error } = await query;
    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/activities/:id
 */
const getById = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('activities')
      .select(`
        *,
        activity_committees(committee_id, committees(id, name, color)),
        profiles!activities_created_by_fkey(id, full_name),
        activity_attendees(id, full_name, phone, user_id, attended, registered_at)
      `)
      .eq('id', req.params.id)
      .single();

    if (error || !data) return res.status(404).json({ error: 'Actividad no encontrada.' });
    res.json(data);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/activities
 */
const create = async (req, res, next) => {
  try {
    const { name, description, location, start_date, end_date, committee_ids } = req.body;

    // Crear actividad
    const { data: activity, error } = await supabase
      .from('activities')
      .insert({ name, description, location, start_date, end_date, created_by: req.user.id })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    // Asociar comités
    if (committee_ids?.length) {
      const relations = committee_ids.map((committee_id) => ({
        activity_id: activity.id,
        committee_id,
      }));
      const { error: relError } = await supabase.from('activity_committees').insert(relations);
      if (relError) return res.status(400).json({ error: relError.message });
    }

    res.status(201).json(activity);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/activities/:id
 */
const update = async (req, res, next) => {
  try {
    const { name, description, location, start_date, end_date, status, committee_ids } = req.body;

    const { data, error } = await supabase
      .from('activities')
      .update({ name, description, location, start_date, end_date, status })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    // Actualizar comités si se envían
    if (committee_ids) {
      await supabase.from('activity_committees').delete().eq('activity_id', req.params.id);
      if (committee_ids.length) {
        const relations = committee_ids.map((committee_id) => ({
          activity_id: req.params.id,
          committee_id,
        }));
        await supabase.from('activity_committees').insert(relations);
      }
    }

    res.json(data);
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/activities/:id
 */
const remove = async (req, res, next) => {
  try {
    const { error } = await supabase
      .from('activities')
      .delete()
      .eq('id', req.params.id);

    if (error) return res.status(400).json({ error: error.message });
    res.json({ message: 'Actividad eliminada correctamente.' });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/activities/:id/approve
 * Solo admin o editor global
 */
const approve = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('activities')
      .update({
        approval_status: 'approved',
        approved_by: req.user.id,
        approved_at: new Date().toISOString(),
        rejection_reason: null,
      })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/activities/:id/reject
 * Solo admin o editor global
 */
const reject = async (req, res, next) => {
  try {
    const { reason } = req.body;

    const { data, error } = await supabase
      .from('activities')
      .update({
        approval_status: 'rejected',
        approved_by: req.user.id,
        approved_at: new Date().toISOString(),
        rejection_reason: reason || null,
      })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, getById, create, update, remove, approve, reject };
