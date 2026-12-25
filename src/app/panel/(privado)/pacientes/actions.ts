"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { esquemaPaciente, type DatosPaciente } from "@/lib/schemas/agenda";
import { createClient } from "@/lib/supabase/server";

// Versión del aviso que se muestra en el panel al registrar (BORRADOR, docs/CUMPLIMIENTO.md)
const VERSION_POLITICA = "v0.1-borrador";

export async function crearPaciente(
  datos: DatosPaciente,
): Promise<{ ok: true } | { error: string }> {
  const perfil = await requerirPerfil();
  if (perfil.rol === "clinico") redirect("/panel");
  const v = esquemaPaciente.safeParse(datos);
  if (!v.success) return { error: v.error.issues[0]?.message ?? "Revisa los datos." };

  const d = v.data;
  const digitos = d.celular.replace(/\D/g, "");
  const celular = /^0\d{9}$/.test(digitos) ? `593${digitos.slice(1)}` : digitos;

  const { error } = await (
    await createClient()
  ).rpc("crear_paciente", {
    p_nombre: d.nombre,
    p_celular: celular,
    p_correo: d.correo,
    p_documento: d.documento,
    p_fecha_nacimiento: (d.nacimiento || null) as string,
    p_representante: d.representante,
    p_consentimiento: d.consentimiento,
    p_version_politica: VERSION_POLITICA,
  });
  if (error) {
    const visible = ["Un menor de edad", "Falta el consentimiento"].some((t) =>
      error.message.startsWith(t),
    );
    return { error: visible ? error.message : "No pudimos guardar al paciente." };
  }
  revalidatePath("/panel/pacientes");
  return { ok: true };
}
