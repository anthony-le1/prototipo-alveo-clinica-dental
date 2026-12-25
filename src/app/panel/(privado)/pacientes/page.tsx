import type { Metadata } from "next";
import Link from "next/link";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";
import { FormPaciente } from "./form-paciente";

export const metadata: Metadata = { title: "Pacientes" };

export default async function PacientesPage() {
  const { rol } = await requerirPerfil();

  const { data: pacientes, error } = await (
    await createClient()
  )
    .from("pacientes")
    .select("id, nombre, celular, representante")
    .eq("anonimizado", false)
    .order("nombre")
    .limit(200);

  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-6">
      <h1 className="font-titulos text-4xl">Pacientes</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Datos de contacto para agendar. La ficha clínica no está en esta fase.
      </p>

      {rol !== "clinico" && (
        <section aria-labelledby="p-nuevo" className="mt-6">
          <h2 id="p-nuevo" className="mb-3 font-medium">
            Registrar paciente
          </h2>
          <FormPaciente />
        </section>
      )}

      <section aria-labelledby="p-lista" className="mt-8">
        <h2 id="p-lista" className="mb-3 font-medium">
          Registrados
        </h2>
        {error || !pacientes ? (
          <p role="alert" className="text-sm text-destructive">
            No pudimos cargar los pacientes.
          </p>
        ) : pacientes.length === 0 ? (
          <p className="text-sm">Todavía no hay pacientes.</p>
        ) : (
          <ul className="grid gap-2">
            {pacientes.map((p) => (
              <li key={p.id} className="border p-3 text-sm">
                {rol === "clinico" ? (
                  <Link
                    className="font-medium underline underline-offset-4"
                    href={`/panel/pacientes/${p.id}`}
                  >
                    {p.nombre}
                  </Link>
                ) : (
                  <span className="font-medium">{p.nombre}</span>
                )}{" "}
                · +{p.celular}
                {p.representante && ` · representante: ${p.representante}`}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
