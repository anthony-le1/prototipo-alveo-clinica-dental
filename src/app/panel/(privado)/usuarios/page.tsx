import type { Metadata } from "next";
import { requerirGerencia } from "@/lib/auth/requerir-perfil";
import { ETIQUETA_ROL, type ROLES } from "@/lib/schemas/usuarios";
import { createClient } from "@/lib/supabase/server";
import { AccionesUsuario } from "./acciones-usuario";
import { FormularioInvitacion } from "./formulario-invitacion";

export const metadata: Metadata = { title: "Usuarios" };

export default async function UsuariosPage() {
  const perfil = await requerirGerencia();

  const supabase = await createClient();
  // RLS: gerencia ve solo los perfiles de su negocio
  const { data: usuarios, error } = await supabase
    .from("perfiles")
    .select("id, nombre, correo, rol, activo")
    .order("activo", { ascending: false })
    .order("nombre");

  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-6">
      <h1 className="font-titulos text-4xl">Usuarios</h1>

      <section aria-labelledby="titulo-invitar" className="mt-6 border p-4">
        <h2 id="titulo-invitar" className="mb-3 font-medium">
          Invitar a alguien
        </h2>
        <FormularioInvitacion />
      </section>

      <section aria-labelledby="titulo-lista" className="mt-8">
        <h2 id="titulo-lista" className="mb-3 font-medium">
          Usuarios del panel
        </h2>
        {error || !usuarios ? (
          <p role="alert" className="text-sm text-destructive">
            No pudimos cargar los usuarios.
          </p>
        ) : (
          <ul className="grid gap-3">
            {usuarios.map((u) => (
              <li
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 border p-3"
              >
                <div className="min-w-0">
                  <p className="font-medium">
                    {u.nombre}
                    {u.id === perfil.id && " (tú)"}
                  </p>
                  <p className="text-sm break-all text-muted-foreground">{u.correo}</p>
                  <p className="text-sm">
                    {ETIQUETA_ROL[u.rol as (typeof ROLES)[number]]} ·{" "}
                    {u.activo ? "● Activo" : "○ Desactivado"}
                  </p>
                </div>
                {u.id !== perfil.id && (
                  <AccionesUsuario
                    id={u.id}
                    nombre={u.nombre}
                    rol={u.rol as (typeof ROLES)[number]}
                    activo={u.activo}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
