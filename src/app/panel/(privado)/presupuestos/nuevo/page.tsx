import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";
import { FormPresupuesto } from "./form-presupuesto";

export const metadata: Metadata = { title: "Nuevo presupuesto" };

export default async function NuevoPresupuestoPage() {
  const { rol } = await requerirPerfil();
  if (rol === "recepcion") redirect("/panel/presupuestos");

  const supabase = await createClient();
  const [{ data: pacientes }, { data: tratamientos }] = await Promise.all([
    supabase
      .from("pacientes")
      .select("id, nombre")
      .eq("anonimizado", false)
      .order("nombre")
      .limit(500),
    supabase.from("tratamientos").select("id, nombre, precio").eq("activo", true).order("orden"),
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-6">
      <h1 className="font-titulos text-4xl">Nuevo presupuesto</h1>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">
        Los precios salen del tarifario de hoy y quedan fijos en el presupuesto.
      </p>
      <FormPresupuesto
        pacientes={pacientes ?? []}
        tratamientos={(tratamientos ?? []).map((t) => ({ ...t, precio: Number(t.precio) }))}
      />
    </main>
  );
}
