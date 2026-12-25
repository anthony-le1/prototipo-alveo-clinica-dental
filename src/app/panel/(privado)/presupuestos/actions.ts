"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import {
  esquemaAbono,
  esquemaPresupuesto,
  type DatosAbono,
  type DatosPresupuesto,
} from "@/lib/schemas/presupuestos";
import { createClient } from "@/lib/supabase/server";

type Resultado = { ok: true } | { error: string };

// Mensajes de la base pensados para la persona; el resto se oculta
const VISIBLES = [
  "Este presupuesto",
  "Solo se abona",
  "El abono supera",
  "El monto debe",
  "El presupuesto necesita",
];
const mensaje = (m: string, defecto: string) =>
  VISIBLES.some((t) => m.startsWith(t)) ? m : defecto;

export async function crearPresupuesto(datos: DatosPresupuesto): Promise<Resultado> {
  const { rol } = await requerirPerfil();
  if (rol === "recepcion") redirect("/panel/presupuestos");
  const v = esquemaPresupuesto.safeParse(datos);
  if (!v.success) return { error: v.error.issues[0]?.message ?? "Revisa los datos." };
  const { error } = await (
    await createClient()
  ).rpc("crear_presupuesto", {
    p_paciente: v.data.pacienteId,
    p_items: v.data.items.map((i) => ({ tratamiento_id: i.tratamientoId, cantidad: i.cantidad })),
    p_dias: v.data.dias,
  });
  if (error) return { error: mensaje(error.message, "No pudimos crear el presupuesto.") };
  revalidatePath("/panel/presupuestos");
  return { ok: true };
}

export async function responderPresupuesto(id: string, acepta: boolean): Promise<Resultado> {
  await requerirPerfil();
  if (!z.uuid().safeParse(id).success) return { error: "Datos no válidos." };
  const { error } = await (
    await createClient()
  ).rpc("responder_presupuesto", { p_id: id, p_acepta: acepta });
  if (error) return { error: mensaje(error.message, "No pudimos actualizar el presupuesto.") };
  revalidatePath("/panel/presupuestos");
  return { ok: true };
}

export async function registrarAbono(datos: DatosAbono): Promise<Resultado> {
  const { rol } = await requerirPerfil();
  if (rol === "clinico") redirect("/panel/presupuestos");
  const v = esquemaAbono.safeParse(datos);
  if (!v.success) return { error: v.error.issues[0]?.message ?? "Revisa los datos." };
  const { error } = await (
    await createClient()
  ).rpc("registrar_abono", {
    p_id: v.data.id,
    p_monto: v.data.monto,
    p_metodo: v.data.metodo,
  });
  if (error) return { error: mensaje(error.message, "No pudimos registrar el abono.") };
  revalidatePath("/panel/presupuestos");
  return { ok: true };
}
