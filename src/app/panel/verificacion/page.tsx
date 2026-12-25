import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requerirSesionConPerfil } from "@/lib/auth/requerir-perfil";
import { createClient } from "@/lib/supabase/server";
import { Activacion } from "./activacion";
import { FormularioCodigo } from "./formulario-codigo";

export const metadata: Metadata = {
  title: "Verificación en dos pasos",
  robots: { index: false, follow: false },
};

export default async function VerificacionPage() {
  const { faltaSegundoFactor, esRecuperacion } = await requerirSesionConPerfil();
  if (esRecuperacion) redirect("/panel/nueva-contrasena");
  if (!faltaSegundoFactor) redirect("/panel");

  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.listFactors();
  const factor = data?.totp[0];

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1 className="font-titulos text-3xl">Verificación en dos pasos</h1>
          </CardTitle>
          <CardDescription>
            {factor
              ? "Escribe el código de tu app de autenticación."
              : "Actívala para proteger tu cuenta."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {factor ? <FormularioCodigo factorId={factor.id} /> : <Activacion />}
          <form action="/panel/salir" method="post">
            <Button type="submit" variant="ghost" className="w-full">
              Cerrar sesión
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
