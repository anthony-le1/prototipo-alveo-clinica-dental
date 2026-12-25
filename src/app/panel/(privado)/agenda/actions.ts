"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { ESTADOS_NUEVOS, esquemaCita, type DatosCita } from "@/lib/schemas/agenda";
import { createClient } from "@/lib/supabase/server";

type Resultado = { ok: true } | { error: string };

// Mensajes que la base devuelve a propósito para la persona; el resto se oculta
const MENSAJES_VISIBLES = ["Ese horario ya no está disponible", "No se puede pasar"];
function mensaje(m: string, porDefecto: string) {
  return MENSAJES_VISIBLES.some((t) => m.startsWith(t)) ? m : porDefecto;
}

export async function cambiarEstado(
  id: string,
  estado: (typeof ESTADOS_NUEVOS)[number],
  motivo?: string,
): Promise<Resultado> {
  await requerirPerfil();
  if (!z.uuid().safeParse(id).success || !ESTADOS_NUEVOS.includes(estado)) {
    return { error: "Datos no válidos." };
  }
  const { error } = await (
    await createClient()
  ).rpc("cambiar_estado_cita", { p_id: id, p_estado: estado, p_motivo: motivo ?? "" });
  if (error) return { error: mensaje(error.message, "No pudimos cambiar el estado.") };
  revalidatePath("/panel/agenda");
  return { ok: true };
}

export async function horasPanel(
  tratamientoId: string,
  fecha: string,
): Promise<{ horas: string[] } | { error: string }> {
  const perfil = await requerirPerfil();
  if (perfil.rol === "clinico") redirect("/panel/agenda");
  const t = z.uuid().safeParse(tratamientoId);
  const f = z.iso.date().safeParse(fecha);
  if (!t.success || !f.success) return { error: "Datos no válidos." };
  const { data, error } = await (
    await createClient()
  ).rpc("horarios_disponibles", { p_tratamiento: t.data, p_fecha: f.data });
  if (error) return { error: "No pudimos cargar los horarios." };
  return { horas: [...new Set(data.map((h) => h.inicio))] };
}

export async function crearCita(datos: DatosCita): Promise<Resultado> {
  const perfil = await requerirPerfil();
  if (perfil.rol === "clinico") redirect("/panel/agenda");
  const v = esquemaCita.safeParse(datos);
  if (!v.success) return { error: v.error.issues[0]?.message ?? "Revisa los datos." };
  const { error } = await (
    await createClient()
  ).rpc("crear_cita_panel", {
    p_paciente: v.data.pacienteId,
    p_tratamiento: v.data.tratamientoId,
    p_inicio: v.data.inicio,
  });
  if (error) return { error: mensaje(error.message, "No pudimos crear la cita.") };
  revalidatePath("/panel/agenda");
  return { ok: true };
}
