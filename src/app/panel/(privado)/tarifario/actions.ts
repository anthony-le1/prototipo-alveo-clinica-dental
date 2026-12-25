"use server";

import { revalidatePath } from "next/cache";
import { requerirGerencia } from "@/lib/auth/requerir-perfil";
import { esquemaTratamiento, type DatosTratamiento } from "@/lib/schemas/tarifario";
import { createClient } from "@/lib/supabase/server";

export async function guardarTratamiento(
  datos: DatosTratamiento,
): Promise<{ ok: true } | { error: string }> {
  await requerirGerencia();
  const v = esquemaTratamiento.safeParse(datos);
  if (!v.success) return { error: v.error.issues[0]?.message ?? "Revisa los datos." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("guardar_tratamiento", {
    p_id: v.data.id as string,
    p_nombre: v.data.nombre,
    p_descripcion: v.data.descripcion,
    p_precio: v.data.precio,
    p_duracion_min: v.data.duracion,
    p_visible: v.data.visible,
    p_activo: v.data.activo,
  });
  if (error) {
    console.error("Guardar tratamiento:", error.code);
    return { error: "No pudimos guardar el tratamiento." };
  }

  revalidatePath("/panel/tarifario");
  revalidatePath("/");
  return { ok: true };
}
