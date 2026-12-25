"use server";

import { redirect } from "next/navigation";
import { requerirSesionConPerfil } from "@/lib/auth/requerir-perfil";
import { esquemaVerificacion, type DatosVerificacion } from "@/lib/schemas/acceso";
import { createClient } from "@/lib/supabase/server";

type Activacion = { factorId: string; qr: string; clave: string } | { error: string };

export async function activarSegundoFactor(): Promise<Activacion> {
  await requerirSesionConPerfil();
  const supabase = await createClient();

  // Si quedó una activación a medias, se descarta para generar un código QR nuevo
  const { data: factores } = await supabase.auth.mfa.listFactors();
  for (const factor of factores?.all ?? []) {
    if (factor.status === "unverified") {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", issuer: "Alveo" });
  if (error) return { error: "No pudimos generar el código. Vuelve a ingresar e inténtalo." };

  return { factorId: data.id, qr: data.totp.qr_code.trim(), clave: data.totp.secret };
}

export async function verificarCodigo(datos: DatosVerificacion): Promise<{ error: string }> {
  await requerirSesionConPerfil();
  const validado = esquemaVerificacion.safeParse(datos);
  if (!validado.success) return { error: "Escribe los 6 números del código." };

  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: validado.data.factorId,
    code: validado.data.codigo,
  });
  if (error) return { error: "Código incorrecto o vencido. Escribe el código actual de tu app." };

  redirect("/panel");
}
