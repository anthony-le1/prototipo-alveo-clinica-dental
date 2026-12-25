"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";

export async function marcarEnviado(id: string): Promise<{ ok: true } | { error: string }> {
  await requerirPerfil();
  if (!z.uuid().safeParse(id).success) return { error: "Datos no válidos." };
  const { error } = await (await createClient()).rpc("marcar_recordatorio_enviado", { p_id: id });
  if (error) return { error: "No pudimos marcarlo como enviado." };
  revalidatePath("/panel/recordatorios");
  return { ok: true };
}
