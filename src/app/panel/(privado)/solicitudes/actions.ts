"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";

export async function marcarAtendido(id: string): Promise<{ ok: true } | { error: string }> {
  const perfil = await requerirPerfil();
  if (perfil.rol === "clinico") redirect("/panel");
  if (!z.guid().safeParse(id).success) return { error: "Datos no válidos." };

  const { error } = await (await createClient()).rpc("marcar_contacto_atendido", { p_id: id });
  if (error) return { error: "No pudimos actualizar la solicitud." };
  revalidatePath("/panel/solicitudes");
  return { ok: true };
}
