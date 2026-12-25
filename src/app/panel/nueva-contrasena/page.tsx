import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requerirSesionConPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";
import { FormularioContrasena } from "./formulario-contrasena";

export const metadata: Metadata = {
  title: "Nueva contraseña",
  robots: { index: false, follow: false },
};

export default async function NuevaContrasenaPage() {
  const { esRecuperacion, segundoNivel } = await requerirSesionConPerfil();
  // Solo se llega con el enlace del correo
  if (!esRecuperacion) redirect("/panel");

  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.listFactors();
  const pideCodigo = !!data?.totp[0] && !segundoNivel;

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1 className="font-titulos text-3xl">Nueva contraseña</h1>
          </CardTitle>
          <CardDescription>Al guardar se cerrarán todas tus sesiones.</CardDescription>
        </CardHeader>
        <CardContent>
          <FormularioContrasena pideCodigo={pideCodigo} />
        </CardContent>
      </Card>
    </main>
  );
}
