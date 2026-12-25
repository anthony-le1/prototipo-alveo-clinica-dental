"use server";

import { esquemaRecuperacion, type DatosRecuperacion } from "@/lib/schemas/acceso";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Resultado = { enviado: true } | { error: string };

export async function solicitarRecuperacion(datos: DatosRecuperacion): Promise<Resultado> {
  const validado = esquemaRecuperacion.safeParse(datos);
  if (!validado.success) return { error: "Revisa el correo." };

  const correo = validado.data.correo.toLowerCase();

  // Máximo 3 enlaces por correo y por hora; se cuenta igual si el correo no existe
  const { data: permitido, error: sinCuota } = await createAdminClient().rpc(
    "permitir_recuperacion",
    { p_correo: correo },
  );
  if (sinCuota) {
    console.error("Límite de recuperación no disponible:", sinCuota.code);
    return { error: "No pudimos enviar el enlace. Intenta de nuevo en unos minutos." };
  }
  if (!permitido) {
    return { error: "Ya se pidieron varios enlaces para este correo. Espera una hora." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(correo);
  // La respuesta es la misma exista o no la cuenta; los fallos quedan en el registro del servidor
  if (error) console.error("Recuperación de contraseña:", error.code ?? error.name);

  return { enviado: true };
}
