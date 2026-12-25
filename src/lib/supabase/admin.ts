import "server-only";
import { createClient as crearClienteSupabase } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// Cliente con la clave service_role: se salta RLS. Solo para lo que el cliente con sesión no
// puede hacer: contadores de acceso (intentos, recuperación) y crear o borrar cuentas de Auth.
// `server-only` hace fallar la compilación si algo del navegador lo importa (regla 2).
// Nunca recibe un negocio_id del navegador: el negocio sale de la sesión con mi_negocio().
export function createAdminClient() {
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!clave) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY en el servidor");

  return crearClienteSupabase<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, clave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
