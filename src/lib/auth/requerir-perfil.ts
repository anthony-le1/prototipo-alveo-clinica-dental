import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// Roles que deben completar el segundo factor (README, Seguridad). Recepción no.
const ROLES_CON_SEGUNDO_FACTOR = ["gerencia", "clinico"];

// Sesión válida con perfil activo, sin exigir todavía el segundo factor.
// Solo para verificación y cambio de contraseña; el resto del panel usa requerirPerfil().
export const requerirSesionConPerfil = cache(async () => {
  const supabase = await createClient();

  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/panel/acceso");

  // perfiles_lectura deja leer el propio perfil aunque la sesión sea aal1
  const { data: perfil } = await supabase
    .from("perfiles")
    .select("id, nombre, correo, rol, negocio_id, activo")
    .eq("id", userId)
    .maybeSingle();

  if (!perfil?.activo) redirect("/panel/sin-acceso");

  const segundoNivel = data.claims.aal === "aal2";
  const faltaSegundoFactor = ROLES_CON_SEGUNDO_FACTOR.includes(perfil.rol) && !segundoNivel;

  // Sesión abierta con el enlace del correo (no con contraseña)
  const metodos = (data.claims.amr ?? []).map((m) => (typeof m === "string" ? m : m.method));
  const esRecuperacion =
    !metodos.includes("password") &&
    metodos.some((m) => m === "otp" || m === "recovery" || m === "invite");

  return { perfil, segundoNivel, faltaSegundoFactor, esRecuperacion };
});

// Capa 2 de sesión. Llamar al inicio del layout Y de cada página de panel/(privado):
// Next renderiza layout y página en paralelo, así que el layout solo no basta.
// La capa 3 es RLS: aunque esto fallara, mi_negocio() devuelve null sin aal2.
export async function requerirPerfil() {
  const { perfil, faltaSegundoFactor, esRecuperacion } = await requerirSesionConPerfil();
  // El enlace del correo solo sirve para cambiar la contraseña, no para entrar al panel
  if (esRecuperacion) redirect("/panel/nueva-contrasena");
  if (faltaSegundoFactor) redirect("/panel/verificacion");
  return perfil;
}

// Para pantallas y acciones exclusivas de gerencia
export async function requerirGerencia() {
  const perfil = await requerirPerfil();
  if (perfil.rol !== "gerencia") redirect("/panel");
  return perfil;
}
