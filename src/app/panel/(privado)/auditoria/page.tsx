import type { Metadata } from "next";
import { requerirGerencia } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Auditoría" };

const ETIQUETA_ACCION: Record<string, string> = {
  invitar_usuario: "Invitó a un usuario",
  cambiar_rol: "Cambió el rol de un usuario",
  activar_usuario: "Activó a un usuario",
  desactivar_usuario: "Desactivó a un usuario",
  cambiar_precio: "Cambió un precio",
  editar_tratamiento: "Editó un tratamiento",
  crear_tratamiento: "Creó un tratamiento",
};

// Solo lectura: la auditoría no se edita ni se borra (regla 4). Guarda identificadores,
// no datos personales, así que se muestra el nombre buscándolo en perfiles.
export default async function AuditoriaPage() {
  await requerirGerencia();
  const supabase = await createClient();

  const [{ data: registros, error }, { data: perfiles }] = await Promise.all([
    supabase
      .from("auditoria")
      .select("id, accion, tabla, registro_id, usuario_id, creado_en")
      .order("creado_en", { ascending: false })
      .limit(100),
    supabase.from("perfiles").select("id, nombre"),
  ]);
  const nombres = new Map((perfiles ?? []).map((p) => [p.id, p.nombre]));

  return (
    <main className="mx-auto w-full max-w-5xl p-4 sm:p-6">
      <h1 className="font-titulos text-4xl">Auditoría</h1>
      <p className="mt-2 text-sm text-muted-foreground">Los últimos 100 movimientos sensibles.</p>

      {error || !registros ? (
        <p role="alert" className="mt-6 text-sm text-destructive">
          No pudimos cargar la auditoría.
        </p>
      ) : registros.length === 0 ? (
        <p className="mt-6 text-sm">Todavía no hay movimientos.</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-[0.9375rem]">
            <thead>
              <tr className="border-b text-[0.625rem] tracking-[0.16em] text-muted-foreground uppercase">
                <th scope="col" className="py-2 pr-4 font-medium">
                  Cuándo
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Quién
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Qué
                </th>
                <th scope="col" className="py-2 font-medium">
                  Sobre
                </th>
              </tr>
            </thead>
            <tbody>
              {registros.map((r) => (
                <tr key={r.id} className="border-b">
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {new Date(r.creado_en).toLocaleString("es-EC", {
                      timeZone: "America/Guayaquil",
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </td>
                  <td className="py-2 pr-4">
                    {(r.usuario_id && nombres.get(r.usuario_id)) ?? "—"}
                  </td>
                  <td className="py-2 pr-4">{ETIQUETA_ACCION[r.accion] ?? r.accion}</td>
                  <td className="py-2">{(r.registro_id && nombres.get(r.registro_id)) ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
