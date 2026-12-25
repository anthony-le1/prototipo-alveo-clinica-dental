import type { Metadata } from "next";
import Link from "next/link";
import { ETIQUETA_ESTADO, claveDia, diaEc, horaEc, leerPeriodo } from "@/lib/agenda";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";
import { BotonesCita } from "./botones-cita";

export const metadata: Metadata = { title: "Agenda" };

const desdeHace = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString();

export default async function AgendaPage() {
  const { rol } = await requerirPerfil();
  const supabase = await createClient();

  const { data: citas, error } = await supabase
    .from("citas")
    .select(
      "id, periodo, estado, origen, pacientes(nombre, celular), tratamientos(nombre), profesionales(nombre), sillones(nombre)",
    )
    .overlaps("periodo", `[${desdeHace(2)},)`)
    .order("periodo")
    .limit(300);

  const porDia = new Map<string, { titulo: string; filas: NonNullable<typeof citas> }>();
  for (const c of citas ?? []) {
    const { inicio } = leerPeriodo(String(c.periodo));
    const clave = claveDia(inicio);
    if (!porDia.has(clave)) porDia.set(clave, { titulo: diaEc(inicio), filas: [] });
    porDia.get(clave)?.filas.push(c);
  }

  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-titulos text-4xl">Agenda</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {rol === "clinico" ? "Tus citas." : "Todas las citas de la clínica."} Las reservas del
            sitio llegan como pendientes.
          </p>
        </div>
        {rol !== "clinico" && (
          <Link href="/panel/agenda/nueva" className="border px-3 py-2 text-sm hover:bg-muted">
            Nueva cita
          </Link>
        )}
      </div>

      {error ? (
        <p role="alert" className="mt-6 text-sm text-destructive">
          No pudimos cargar la agenda.
        </p>
      ) : porDia.size === 0 ? (
        <p className="mt-6 text-sm">No hay citas próximas.</p>
      ) : (
        [...porDia.entries()].map(([clave, dia]) => (
          <section key={clave} className="mt-8" aria-labelledby={`d-${clave}`}>
            <h2 id={`d-${clave}`} className="mb-3 font-medium capitalize">
              {dia.titulo}
            </h2>
            <ul className="grid gap-3">
              {dia.filas.map((c) => {
                const { inicio, fin } = leerPeriodo(String(c.periodo));
                return (
                  <li
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 border p-3"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">
                        {horaEc(inicio)}–{horaEc(fin)} · {c.pacientes?.nombre}
                      </p>
                      <p className="text-sm">
                        {c.tratamientos?.nombre} · {c.profesionales?.nombre} · {c.sillones?.nombre}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {ETIQUETA_ESTADO[c.estado]} · origen {c.origen}
                        {rol !== "clinico" && c.pacientes && ` · +${c.pacientes.celular}`}
                      </p>
                    </div>
                    <BotonesCita
                      id={c.id}
                      estado={c.estado}
                      rol={rol}
                      paciente={c.pacientes?.nombre ?? "paciente"}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </main>
  );
}
