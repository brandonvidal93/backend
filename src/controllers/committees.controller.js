const { supabase, supabaseAdmin } = require('../config/supabase');

/**
 * GET /api/committees
 */
const getAll = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('committees')
      .select('*, committee_members(user_id, profiles(id, full_name, avatar_url))')
      .order('name');

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/committees/:id
 */
const getById = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('committees')
      .select('*, committee_members(user_id, profiles(id, full_name, avatar_url))')
      .eq('id', req.params.id)
      .single();

    if (error || !data) return res.status(404).json({ error: 'Comité no encontrado.' });
    res.json(data);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/committees
 */
const create = async (req, res, next) => {
  try {
    const { name, description, color } = req.body;

    const { data, error } = await supabase
      .from('committees')
      .insert({ name, description, color, created_by: req.user.id })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/committees/:id
 */
const update = async (req, res, next) => {
  try {
    const { name, description, color } = req.body;

    const { data, error } = await supabase
      .from('committees')
      .update({ name, description, color })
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
 * DELETE /api/committees/:id
 */
const remove = async (req, res, next) => {
  try {
    const { error } = await supabase
      .from('committees')
      .delete()
      .eq('id', req.params.id);

    if (error) return res.status(400).json({ error: error.message });
    res.json({ message: 'Comité eliminado correctamente.' });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/committees/:id/members
 * Agregar un miembro al comité
 */
const addMember = async (req, res, next) => {
  try {
    const { user_id } = req.body;

    const { data, error } = await supabase
      .from('committee_members')
      .insert({ committee_id: req.params.id, user_id })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/committees/:id/members/:userId
 * Remover un miembro del comité
 */
const removeMember = async (req, res, next) => {
  try {
    const { error } = await supabase
      .from('committee_members')
      .delete()
      .eq('committee_id', req.params.id)
      .eq('user_id', req.params.userId);

    if (error) return res.status(400).json({ error: error.message });
    res.json({ message: 'Miembro removido del comité.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, getById, create, update, remove, addMember, removeMember };
