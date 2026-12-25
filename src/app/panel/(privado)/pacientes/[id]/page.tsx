import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import type { PiezaMarcada } from "@/lib/schemas/ficha";
import { createClient } from "@/lib/supabase/server";
import { Ficha } from "./ficha";
import { Odontograma } from "./odontograma";

export const metadata: Metadata = { title: "Paciente" };

type FichaDatos = {
  alergias: string | null;
  antecedentes: string | null;
  evoluciones: { id: string; nota: string; creado_en: string }[];
};
type OdontogramaDatos = { version: number; piezas: PiezaMarcada[]; versiones: number[] | null };

export default async function PacientePage({ params }: { params: Promise<{ id: string }> }) {
  const { rol } = await requerirPerfil();
  // Solo el rol clínico abre la ficha y el odontograma (README, permisos)
  if (rol !== "clinico") redirect("/panel/pacientes");

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const { data: paciente } = await supabase
    .from("pacientes")
    .select("id, nombre, fecha_nacimiento, representante")
    .eq("id", id)
    .maybeSingle();
  if (!paciente) notFound();

  // Cada lectura queda en la auditoría (funciones ver_ficha y ver_odontograma)
  const [f, o] = await Promise.all([
    supabase.rpc("ver_ficha", { p_paciente: id }),
    supabase.rpc("ver_odontograma", { p_paciente: id }),
  ]);
  const ficha = f.data as FichaDatos | null;
  const odonto = o.data as OdontogramaDatos | null;

  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-6">
      <Link href="/panel/pacientes" className="text-sm underline underline-offset-4">
        ← Pacientes
      </Link>
      <h1 className="mt-2 font-titulos text-4xl">{paciente.nombre}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Demostración: usa solo datos ficticios. Cada vez que abres esta página queda registrado.
        {paciente.representante && ` Representante: ${paciente.representante}.`}
      </p>

      {f.error || o.error || !ficha || !odonto ? (
        <p role="alert" className="mt-6 text-sm text-destructive">
          No pudimos abrir la ficha.
        </p>
      ) : (
        <>
          <section aria-labelledby="s-odo" className="mt-8">
            <h2 id="s-odo" className="mb-3 font-medium">
              Odontograma
            </h2>
            <Odontograma
              key={odonto.version}
              pacienteId={id}
              version={odonto.version}
              inicial={odonto.piezas}
            />
          </section>

          <section aria-labelledby="s-fic" className="mt-10">
            <h2 id="s-fic" className="mb-3 font-medium">
              Ficha
            </h2>
            <Ficha
              pacienteId={id}
              alergias={ficha.alergias ?? ""}
              antecedentes={ficha.antecedentes ?? ""}
            />
          </section>

          <section aria-labelledby="s-evo" className="mt-10">
            <h2 id="s-evo" className="mb-3 font-medium">
              Evoluciones
            </h2>
            {ficha.evoluciones.length === 0 ? (
              <p className="text-sm">Todavía no hay notas.</p>
            ) : (
              <ul className="grid gap-2">
                {ficha.evoluciones.map((e) => (
                  <li key={e.id} className="border p-3 text-sm">
                    <p className="text-xs text-muted-foreground">
                      {new Date(e.creado_en).toLocaleString("es-EC", {
                        timeZone: "America/Guayaquil",
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </p>
                    {e.nota}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
