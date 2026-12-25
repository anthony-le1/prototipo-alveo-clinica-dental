import type { Metadata } from "next";
import { requerirGerencia } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";
import { FilaTratamiento } from "./fila-tratamiento";

export const metadata: Metadata = { title: "Tarifario" };

export default async function TarifarioPage() {
  await requerirGerencia();
  const supabase = await createClient();
  const { data: tratamientos, error } = await supabase
    .from("tratamientos")
    .select("id, nombre, descripcion, precio, duracion_min, visible_en_web, activo")
    .order("orden");

  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-6">
      <h1 className="font-titulos text-4xl">Tarifario</h1>
      <p className="mt-2 max-w-prose text-sm text-muted-foreground">
        Lo que cambies aquí se ve en el sitio al guardar. Cada cambio de precio queda en la
        auditoría.
      </p>

      <section aria-labelledby="t-nuevo" className="mt-6">
        <h2 id="t-nuevo" className="mb-3 font-medium">
          Agregar tratamiento
        </h2>
        <FilaTratamiento />
      </section>

      <section aria-labelledby="t-lista" className="mt-8">
        <h2 id="t-lista" className="mb-3 font-medium">
          Tratamientos
        </h2>
        {error || !tratamientos ? (
          <p role="alert" className="text-sm text-destructive">
            No pudimos cargar el tarifario.
          </p>
        ) : (
          <div className="grid gap-3">
            {tratamientos.map((t) => (
              <FilaTratamiento key={t.id} trat={t} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
