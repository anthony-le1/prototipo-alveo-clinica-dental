"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import {
  esquemaEvolucion,
  esquemaFicha,
  esquemaOdontograma,
  type PiezaMarcada,
} from "@/lib/schemas/ficha";
import { createClient } from "@/lib/supabase/server";

type Resultado = { ok: true } | { error: string };

// Solo el rol clínico llega aquí; la base lo vuelve a exigir (2FA incluido)
async function soloClinico() {
  const { rol } = await requerirPerfil();
  if (rol !== "clinico") redirect("/panel");
}

export async function guardarFicha(datos: {
  pacienteId: string;
  alergias: string;
  antecedentes: string;
}): Promise<Resultado> {
  await soloClinico();
  const v = esquemaFicha.safeParse(datos);
  if (!v.success) return { error: v.error.issues[0]?.message ?? "Revisa los datos." };
  const { error } = await (
    await createClient()
  ).rpc("guardar_ficha", {
    p_paciente: v.data.pacienteId,
    p_alergias: v.data.alergias,
    p_antecedentes: v.data.antecedentes,
  });
  if (error) return { error: "No pudimos guardar la ficha." };
  revalidatePath(`/panel/pacientes/${v.data.pacienteId}`);
  return { ok: true };
}

export async function agregarEvolucion(datos: {
  pacienteId: string;
  nota: string;
}): Promise<Resultado> {
  await soloClinico();
  const v = esquemaEvolucion.safeParse(datos);
  if (!v.success) return { error: v.error.issues[0]?.message ?? "Revisa los datos." };
  const { error } = await (
    await createClient()
  ).rpc("agregar_evolucion", {
    p_paciente: v.data.pacienteId,
    p_nota: v.data.nota,
  });
  if (error) return { error: "No pudimos guardar la nota." };
  revalidatePath(`/panel/pacientes/${v.data.pacienteId}`);
  return { ok: true };
}

export async function guardarOdontograma(datos: {
  pacienteId: string;
  piezas: PiezaMarcada[];
}): Promise<Resultado> {
  await soloClinico();
  const v = esquemaOdontograma.safeParse(datos);
  if (!v.success) return { error: "Piezas no válidas." };
  const { error } = await (
    await createClient()
  ).rpc("guardar_odontograma", {
    p_paciente: v.data.pacienteId,
    p_piezas: v.data.piezas,
  });
  if (error) return { error: "No pudimos guardar el odontograma." };
  revalidatePath(`/panel/pacientes/${v.data.pacienteId}`);
  return { ok: true };
}
