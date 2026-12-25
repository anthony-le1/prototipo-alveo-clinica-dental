"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_ACTIVIDAD, opcionesCookieActividad } from "@/lib/auth/inactividad";
import { esquemaAcceso, type DatosAcceso } from "@/lib/schemas/acceso";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function mensajeBloqueo(hasta: string) {
  const minutos = Math.max(1, Math.ceil((new Date(hasta).getTime() - Date.now()) / 60000));
  return `Demasiados intentos fallidos. Intenta de nuevo en ${minutos} ${minutos === 1 ? "minuto" : "minutos"}.`;
}

export async function iniciarSesion(datos: DatosAcceso): Promise<{ error: string }> {
  const validado = esquemaAcceso.safeParse(datos);
  if (!validado.success) return { error: "Revisa el correo y la contraseña." };

  const correo = validado.data.correo.toLowerCase();
  // Los contadores solo los mueve el servidor (service_role); el cliente no los toca
  const admin = createAdminClient();

  const { data: bloqueadoHasta } = await admin.rpc("login_bloqueado", { p_correo: correo });
  if (bloqueadoHasta) return { error: mensajeBloqueo(bloqueadoHasta) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: correo,
    password: validado.data.contrasena,
  });

  if (error) {
    // Solo las credenciales incorrectas cuentan como intento; un fallo de red o un límite no
    if (error.code !== "invalid_credentials") {
      return { error: "No pudimos iniciar sesión. Intenta de nuevo en unos minutos." };
    }
    const { data: bloqueo, error: sinContar } = await admin.rpc("registrar_intento_login_fallido", {
      p_correo: correo,
    });
    if (sinContar) console.error("No se pudo contar el intento de acceso:", sinContar.code);
    // Mensaje único: no revela si el correo existe
    return { error: bloqueo ? mensajeBloqueo(bloqueo) : "Correo o contraseña incorrectos." };
  }

  await admin.rpc("limpiar_intentos_login", { p_correo: correo });
  // Reinicia el reloj de inactividad: evita que una cookie vieja cierre la sesión recién abierta
  (await cookies()).set(COOKIE_ACTIVIDAD, String(Date.now()), opcionesCookieActividad);
  redirect("/panel");
}
