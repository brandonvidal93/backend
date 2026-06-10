const { supabase, supabaseAdmin } = require('../config/supabase');

/**
 * GET /api/users
 * Solo admin
 */
const getAll = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, role, avatar_url, created_at, committee_members(committee_id, committees(id, name, color))')
      .order('full_name');

    if (error) return res.status(400).json({ error: error.message });

    // Obtener emails de auth.users para mostrarlos en la tabla
    const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers();
    const emailMap = {};
    authUsers?.users?.forEach((u) => { emailMap[u.id] = u.email; });

    const result = data.map((p) => ({ ...p, email: emailMap[p.id] || null }));
    res.json(result);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/users/:id
 */
const getById = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, role, avatar_url, created_at, committee_members(committee_id, committees(id, name, color))')
      .eq('id', req.params.id)
      .single();

    if (error || !data) return res.status(404).json({ error: 'Usuario no encontrado.' });

    const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(req.params.id);
    res.json({ ...data, email: authUser?.user?.email || null });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/users
 * Solo admin — crea usuario en Auth + perfil
 */
const create = async (req, res, next) => {
  try {
    const { first_name, last_name, email, password, role = 'viewer' } = req.body;

    if (!first_name || !last_name || !email || !password) {
      return res.status(400).json({ error: 'Nombre, apellido, correo y contraseña son requeridos.' });
    }

    const full_name = `${first_name.trim()} ${last_name.trim()}`;

    // Crear usuario en Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name },
    });

    if (authError) return res.status(400).json({ error: authError.message });

    // El trigger crea el perfil automáticamente, solo actualizamos el rol
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({ role, full_name })
      .eq('id', authData.user.id)
      .select()
      .single();

    if (profileError) return res.status(400).json({ error: profileError.message });

    res.status(201).json({ ...profile, email });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/users/:id
 * Solo admin — edita nombre, correo y rol
 */
const update = async (req, res, next) => {
  try {
    const { first_name, last_name, email, role } = req.body;
    const { id } = req.params;

    const full_name = first_name && last_name
      ? `${first_name.trim()} ${last_name.trim()}`
      : undefined;

    // Actualizar en Auth si cambia el email
    if (email) {
      const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(id, { email });
      if (authError) return res.status(400).json({ error: authError.message });
    }

    // Actualizar perfil
    const updates = {};
    if (full_name) updates.full_name = full_name;
    if (role) updates.role = role;

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (profileError) return res.status(400).json({ error: profileError.message });

    res.json({ ...profile, email });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/users/:id
 * Solo admin
 */
const remove = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (id === req.user.id) {
      return res.status(400).json({ error: 'No puedes eliminar tu propio usuario.' });
    }

    const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
    if (error) return res.status(400).json({ error: error.message });

    res.json({ message: 'Usuario eliminado correctamente.' });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/users/:id/role
 * Solo admin
 */
const updateRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const validRoles = ['admin', 'editor', 'viewer'];

    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: `Rol inválido. Debe ser uno de: ${validRoles.join(', ')}` });
    }

    const { data, error } = await supabaseAdmin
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

module.exports = { getAll, getById, create, update, remove, updateRole, updateMe };
