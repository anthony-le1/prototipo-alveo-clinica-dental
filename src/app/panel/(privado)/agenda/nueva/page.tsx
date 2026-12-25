import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";
import { FormCita } from "./form-cita";

export const metadata: Metadata = { title: "Nueva cita" };

export default async function NuevaCitaPage() {
  const { rol } = await requerirPerfil();
  if (rol === "clinico") redirect("/panel/agenda");

  const supabase = await createClient();
  const [{ data: pacientes }, { data: tratamientos }] = await Promise.all([
    supabase
      .from("pacientes")
      .select("id, nombre")
      .eq("anonimizado", false)
      .order("nombre")
      .limit(500),
    supabase.from("tratamientos").select("id, nombre").eq("activo", true).order("orden"),
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-6">
      <h1 className="font-titulos text-4xl">Nueva cita</h1>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">
        El sistema asigna el sillón y el profesional que estén libres.{" "}
        <Link href="/panel/pacientes" className="underline underline-offset-4">
          ¿Paciente nuevo? Regístralo primero
        </Link>
        .
      </p>
      <FormCita pacientes={pacientes ?? []} tratamientos={tratamientos ?? []} />
    </main>
  );
}
