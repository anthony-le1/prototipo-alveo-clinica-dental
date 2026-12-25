import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";
import { BotonAtendido } from "./boton-atendido";

export const metadata: Metadata = { title: "Solicitudes" };

export default async function SolicitudesPage() {
  const perfil = await requerirPerfil();
  // El rol clínico no ve datos de contacto; RLS también se lo niega
  if (perfil.rol === "clinico") redirect("/panel");

  const supabase = await createClient();
  const [{ data: solicitudes, error }, { data: tratamientos }] = await Promise.all([
    supabase
      .from("contactos")
      .select("id, nombre, celular, tratamiento_id, preferencia, mensaje, estado, creado_en")
      .order("estado")
      .order("creado_en", { ascending: false })
      .limit(100),
    supabase.from("tratamientos").select("id, nombre"),
  ]);
  const nombres = new Map((tratamientos ?? []).map((t) => [t.id, t.nombre]));

  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-6">
      <h1 className="font-titulos text-4xl">Solicitudes de cita</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Llegan desde el sitio. Escribe por WhatsApp para confirmar el horario.
      </p>

      {error || !solicitudes ? (
        <p role="alert" className="mt-6 text-sm text-destructive">
          No pudimos cargar las solicitudes.
        </p>
      ) : solicitudes.length === 0 ? (
        <p className="mt-6 text-sm">Todavía no hay solicitudes.</p>
      ) : (
        <ul className="mt-6 grid gap-3">
          {solicitudes.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 border p-3">
              <div className="min-w-0">
                <p className="font-medium">
                  {s.nombre} ·{" "}
                  <a
                    className="underline underline-offset-4"
                    href={`https://wa.me/${s.celular}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    +{s.celular}
                  </a>
                </p>
                <p className="text-sm">
                  {(s.tratamiento_id && nombres.get(s.tratamiento_id)) ?? "Sin tratamiento"}
                  {s.preferencia && ` · ${s.preferencia}`}
                </p>
                {s.mensaje && <p className="text-sm text-muted-foreground">“{s.mensaje}”</p>}
                <p className="text-xs text-muted-foreground">
                  {s.estado === "nuevo" ? "● Nueva" : "○ Atendida"} ·{" "}
                  {new Date(s.creado_en).toLocaleString("es-EC", {
                    timeZone: "America/Guayaquil",
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </p>
              </div>
              {s.estado === "nuevo" && <BotonAtendido id={s.id} nombre={s.nombre} />}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
