const { createClient } = require('@supabase/supabase-js');

// Cliente con clave anon (respeta RLS - para operaciones del usuario autenticado)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Cliente con service role (bypass RLS - solo para operaciones administrativas del servidor)
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

module.exports = { supabase, supabaseAdmin };
