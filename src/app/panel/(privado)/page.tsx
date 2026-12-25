import type { Metadata } from "next";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";

export const metadata: Metadata = { title: "Panel" };

// Resumen provisional de S1. Las cifras y los módulos llegan con S3 en adelante.
export default async function PanelPage() {
  const perfil = await requerirPerfil();

  return (
    <main className="mx-auto w-full max-w-5xl p-4 sm:p-6">
      <h1 className="font-titulos text-4xl">Hola, {perfil.nombre}</h1>
      <p className="mt-3 max-w-prose text-muted-foreground">
        El acceso ya funciona. La agenda, los pacientes y los presupuestos se agregan en las
        siguientes fases.
      </p>
    </main>
  );
}
