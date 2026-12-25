import type { Metadata } from "next";
import Link from "next/link";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { dinero } from "@/lib/sitio/datos";
import { createClient } from "@/lib/supabase/server";
import { AccionesPresupuesto } from "./acciones-presupuesto";

export const metadata: Metadata = { title: "Presupuestos" };

const ESTADOS: Record<string, string> = {
  abierto: "Abierto",
  aceptado: "Aceptado",
  rechazado: "Rechazado",
};
const hoy = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" });

export default async function PresupuestosPage() {
  const { rol } = await requerirPerfil();
  const { data: presupuestos, error } = await (
    await createClient()
  )
    .from("presupuestos")
    .select(
      "id, estado, total, abonado, vigente_hasta, creado_en, pacientes(nombre), presupuesto_items(id, descripcion, cantidad, precio)",
    )
    .order("creado_en", { ascending: false })
    .limit(100);
  const fechaHoy = hoy();

  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-titulos text-4xl">Presupuestos</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            El precio se congela al crear el presupuesto. Se abona solo cuando está aceptado.
          </p>
        </div>
        {rol !== "recepcion" && (
          <Link
            href="/panel/presupuestos/nuevo"
            className="border px-3 py-2 text-sm hover:bg-muted"
          >
            Nuevo presupuesto
          </Link>
        )}
      </div>

      {error || !presupuestos ? (
        <p role="alert" className="mt-6 text-sm text-destructive">
          No pudimos cargar los presupuestos.
        </p>
      ) : presupuestos.length === 0 ? (
        <p className="mt-6 text-sm">Todavía no hay presupuestos.</p>
      ) : (
        <ul className="mt-6 grid gap-3">
          {presupuestos.map((p) => {
            const saldo = Number(p.total) - Number(p.abonado);
            const vencido = p.estado === "abierto" && p.vigente_hasta < fechaHoy;
            return (
              <li
                key={p.id}
                className="flex flex-wrap items-start justify-between gap-3 border p-3"
              >
                <div className="min-w-0">
                  <p className="font-medium">
                    {p.pacientes?.nombre} · {dinero(Number(p.total))}
                  </p>
                  <ul className="text-sm">
                    {p.presupuesto_items.map((i) => (
                      <li key={i.id}>
                        {i.cantidad} × {i.descripcion} ({dinero(Number(i.precio))})
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-muted-foreground">
                    {ESTADOS[p.estado]}
                    {vencido && " · vencido"} · vigente hasta {p.vigente_hasta}
                    {p.estado === "aceptado" &&
                      ` · abonado ${dinero(Number(p.abonado))} · saldo ${dinero(saldo)}`}
                  </p>
                </div>
                {!vencido && (
                  <AccionesPresupuesto id={p.id} estado={p.estado} rol={rol} saldo={saldo} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
