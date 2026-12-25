import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { diaEc, horaEc, leerPeriodo } from "@/lib/agenda";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";
import { BotonEnviado } from "./boton-enviado";

export const metadata: Metadata = { title: "Recordatorios" };

export default async function RecordatoriosPage() {
  const { rol } = await requerirPerfil();
  if (rol === "clinico") redirect("/panel/agenda");

  const supabase = await createClient();
  const [{ data: pendientes, error }, { data: negocio }] = await Promise.all([
    supabase
      .from("recordatorios")
      .select("id, citas!inner(periodo, estado, pacientes(nombre, celular))")
      .eq("estado", "pendiente")
      .eq("citas.estado", "confirmada")
      .order("creado_en")
      .limit(100),
    supabase.from("negocios").select("nombre").maybeSingle(),
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-6">
      <h1 className="font-titulos text-4xl">Recordatorios</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Citas confirmadas de las próximas 24 horas. Si el envío automático no está conectado, abre
        el mensaje en WhatsApp y márcalo como enviado.
      </p>

      {error || !pendientes ? (
        <p role="alert" className="mt-6 text-sm text-destructive">
          No pudimos cargar los recordatorios.
        </p>
      ) : pendientes.length === 0 ? (
        <p className="mt-6 text-sm">No hay recordatorios pendientes.</p>
      ) : (
        <ul className="mt-6 grid gap-3">
          {pendientes.map((r) => {
            const { inicio } = leerPeriodo(String(r.citas.periodo));
            const nombre = r.citas.pacientes?.nombre ?? "paciente";
            const texto = `Hola ${nombre.split(" ")[0]}, le recordamos su cita en ${negocio?.nombre ?? "la clínica"} el ${diaEc(inicio)} a las ${horaEc(inicio)}. Responda este mensaje para confirmar o reprogramar.`;
            const enlace = `https://wa.me/${r.citas.pacientes?.celular}?text=${encodeURIComponent(texto)}`;
            return (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 border p-3"
              >
                <div className="min-w-0">
                  <p className="font-medium">{nombre}</p>
                  <p className="text-sm capitalize">
                    {diaEc(inicio)} · {horaEc(inicio)}
                  </p>
                </div>
                <BotonEnviado id={r.id} enlace={enlace} paciente={nombre} />
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
