const { supabaseAdmin } = require('../config/supabase');

// ─── Helper: obtener comités del usuario actual ───────────────────────────────
async function getUserCommitteeIds(userId) {
  const { data } = await supabaseAdmin
    .from('committee_members')
    .select('committee_id')
    .eq('user_id', userId);
  return data?.map((m) => m.committee_id) ?? [];
}

// ─── Helper: verificar que el usuario puede modificar esta actividad ──────────
async function canEditActivity(activityId, userId, role) {
  if (role === 'admin' || role === 'editor') return true;

  // viewer = editor de comité: solo si la actividad pertenece a alguno de sus comités
  const userCommitteeIds = await getUserCommitteeIds(userId);
  if (!userCommitteeIds.length) return false;

  const { data } = await supabaseAdmin
    .from('activity_committees')
    .select('committee_id')
    .eq('activity_id', activityId)
    .in('committee_id', userCommitteeIds);

  return data && data.length > 0;
}

// ─── Sincronizar estados automáticamente ─────────────────────────────────────
async function syncStatuses() {
  await supabaseAdmin.rpc('sync_activity_statuses');
}

/**
 * GET /api/activities
 */
const getAll = async (req, res, next) => {
  try {
    await syncStatuses();

    const { status, committee_id, approval_status } = req.query;
    const { role, id: userId } = req.user.profile;

    let query = supabaseAdmin
      .from('activities')
      .select(`
        *,
        activity_committees(committee_id, committees(id, name, color)),
        profiles!activities_created_by_fkey(id, full_name)
      `)
      .order('start_date', { ascending: true });

    if (status) query = query.eq('status', status);
    if (approval_status) query = query.eq('approval_status', approval_status);

    // viewer = editor de comité: filtrar solo actividades de sus comités
    if (role === 'viewer') {
      const userCommitteeIds = await getUserCommitteeIds(userId);
      if (userCommitteeIds.length === 0) {
        return res.json([]);
      }
      // Obtener IDs de actividades de sus comités
      const { data: acData } = await supabaseAdmin
        .from('activity_committees')
        .select('activity_id')
        .in('committee_id', userCommitteeIds);
      const activityIds = [...new Set(acData?.map((a) => a.activity_id) ?? [])];
      if (!activityIds.length) return res.json([]);
      query = query.in('id', activityIds);
    } else if (committee_id) {
      const { data: acData } = await supabaseAdmin
        .from('activity_committees')
        .select('activity_id')
        .eq('committee_id', committee_id);
      const activityIds = acData?.map((a) => a.activity_id) ?? [];
      if (!activityIds.length) return res.json([]);
      query = query.in('id', activityIds);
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
    const { data, error } = await supabaseAdmin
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
    const { id: userId, role } = req.user.profile;

    // viewer sin comités no puede crear
    if (role === 'viewer') {
      const userCommitteeIds = await getUserCommitteeIds(userId);
      const validIds = committee_ids?.filter((id) => userCommitteeIds.includes(id)) ?? [];
      if (!validIds.length) {
        return res.status(403).json({ error: 'Solo puedes crear actividades en tus comités asignados.' });
      }
    }

    const { data: activity, error } = await supabaseAdmin
      .from('activities')
      .insert({ name, description, location, start_date, end_date, created_by: userId })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    if (committee_ids?.length) {
      const relations = committee_ids.map((committee_id) => ({
        activity_id: activity.id,
        committee_id,
      }));
      await supabaseAdmin.from('activity_committees').insert(relations);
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
    const { id: userId, role } = req.user.profile;

    const allowed = await canEditActivity(req.params.id, userId, role);
    if (!allowed) {
      return res.status(403).json({ error: 'No tienes permiso para editar esta actividad.' });
    }

    const { data, error } = await supabaseAdmin
      .from('activities')
      .update({ name, description, location, start_date, end_date, status })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    if (committee_ids !== undefined) {
      await supabaseAdmin.from('activity_committees').delete().eq('activity_id', req.params.id);
      if (committee_ids.length) {
        const relations = committee_ids.map((committee_id) => ({
          activity_id: req.params.id,
          committee_id,
        }));
        await supabaseAdmin.from('activity_committees').insert(relations);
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
    const { id: userId, role } = req.user.profile;

    const allowed = await canEditActivity(req.params.id, userId, role);
    if (!allowed) {
      return res.status(403).json({ error: 'No tienes permiso para eliminar esta actividad.' });
    }

    const { error } = await supabaseAdmin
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
 */
const approve = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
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
 */
const reject = async (req, res, next) => {
  try {
    const { reason } = req.body;

    const { data, error } = await supabaseAdmin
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
