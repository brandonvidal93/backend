const { supabase } = require('../config/supabase');

/**
 * Verifica que el request tenga un JWT válido de Supabase.
 * Adjunta el usuario y su perfil a req.user
 */
const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de autenticación requerido.' });
  }

  const token = authHeader.split(' ')[1];

  const { data: { user }, error } = await supabase.auth.getUser(token);

  if (error || !user) {
    return res.status(401).json({ error: 'Token inválido o expirado.' });
  }

  // Obtener el perfil con el rol
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name, role, avatar_url')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) {
    return res.status(401).json({ error: 'Perfil de usuario no encontrado.' });
  }

  req.user = { ...user, profile };
  req.token = token;
  next();
};

/**
 * Permite acceso solo a admins
 */
const requireAdmin = (req, res, next) => {
  if (req.user?.profile?.role !== 'admin') {
    return res.status(403).json({ error: 'Acceso restringido a administradores.' });
  }
  next();
};

/**
 * Permite acceso a admins y editores globales
 */
const requireEditor = (req, res, next) => {
  const role = req.user?.profile?.role;
  if (role !== 'admin' && role !== 'editor') {
    return res.status(403).json({ error: 'Acceso restringido a editores.' });
  }
  next();
};

module.exports = { authenticate, requireAdmin, requireEditor };
