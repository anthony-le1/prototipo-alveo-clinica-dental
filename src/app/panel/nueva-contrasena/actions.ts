"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_ACTIVIDAD } from "@/lib/auth/inactividad";
import { requerirSesionConPerfil } from "@/lib/auth/requerir-perfil";
import { esquemaNuevaContrasena, type DatosNuevaContrasena } from "@/lib/schemas/acceso";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function cambiarContrasena(datos: DatosNuevaContrasena): Promise<{ error: string }> {
  const { perfil, esRecuperacion, segundoNivel } = await requerirSesionConPerfil();
  if (!esRecuperacion) redirect("/panel");

  const validado = esquemaNuevaContrasena.safeParse(datos);
  if (!validado.success) return { error: "Revisa los datos del formulario." };

  const supabase = await createClient();

  // Con verificación en dos pasos activa, tener el correo no basta
  const { data: factores } = await supabase.auth.mfa.listFactors();
  const factor = factores?.totp[0];
  if (factor && !segundoNivel) {
    if (!validado.data.codigo) return { error: "Escribe el código de tu app de autenticación." };
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: factor.id,
      code: validado.data.codigo,
    });
    if (error) return { error: "Código incorrecto o vencido. Escribe el código actual." };
  }

  const { error } = await supabase.auth.updateUser({ password: validado.data.contrasena });
  if (error) {
    if (error.code === "same_password") {
      return { error: "La contraseña nueva debe ser distinta de la anterior." };
    }
    if (error.code === "weak_password") return { error: "Esa contraseña es demasiado débil." };
    return { error: "No pudimos cambiar la contraseña. Inténtalo de nuevo." };
  }

  await createAdminClient().rpc("limpiar_intentos_login", { p_correo: perfil.correo });
  // Cierra todas las sesiones de la cuenta, incluida esta
  await supabase.auth.signOut();
  (await cookies()).delete({ name: COOKIE_ACTIVIDAD, path: "/panel" });
  redirect("/panel/acceso?motivo=contrasena");
}
