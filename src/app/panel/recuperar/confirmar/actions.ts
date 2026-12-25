"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_ACTIVIDAD, opcionesCookieActividad } from "@/lib/auth/inactividad";
import { createClient } from "@/lib/supabase/server";

export async function confirmarEnlace(formData: FormData) {
  const tokenHash = formData.get("token_hash");
  if (typeof tokenHash !== "string" || !tokenHash) redirect("/panel/recuperar?motivo=enlace");

  const tipo = formData.get("type") === "invite" ? "invite" : "recovery";
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type: tipo, token_hash: tokenHash });
  if (error) redirect("/panel/recuperar?motivo=enlace");

  (await cookies()).set(COOKIE_ACTIVIDAD, String(Date.now()), opcionesCookieActividad);
  redirect("/panel/nueva-contrasena");
}
