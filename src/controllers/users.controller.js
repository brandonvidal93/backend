const { supabase, supabaseAdmin } = require('../config/supabase');

/**
 * GET /api/users
 * Solo admin
 */
const getAll = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role, avatar_url, created_at')
      .order('full_name');

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/users/:id
 */
const getById = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role, avatar_url, created_at, committee_members(committee_id, committees(id, name, color))')
      .eq('id', req.params.id)
      .single();

    if (error || !data) return res.status(404).json({ error: 'Usuario no encontrado.' });
    res.json(data);
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/users/:id/role
 * Solo admin puede cambiar roles
 */
const updateRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const validRoles = ['admin', 'editor', 'viewer'];

    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: `Rol inválido. Debe ser uno de: ${validRoles.join(', ')}` });
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({ role })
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
 * PUT /api/users/me
 * El usuario actualiza su propio perfil
 */
const updateMe = async (req, res, next) => {
  try {
    const { full_name, avatar_url } = req.body;

    const { data, error } = await supabase
      .from('profiles')
      .update({ full_name, avatar_url })
      .eq('id', req.user.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, getById, updateRole, updateMe };
