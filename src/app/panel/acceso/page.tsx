import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormularioAcceso } from "./formulario-acceso";

export const metadata: Metadata = {
  title: "Acceso al panel",
  robots: { index: false, follow: false },
};

export default async function AccesoPage({
  searchParams,
}: {
  searchParams: Promise<{ motivo?: string }>;
}) {
  const { motivo } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1 className="font-titulos text-3xl">Acceso al panel</h1>
          </CardTitle>
          <CardDescription>Ingresa con tu correo y contraseña.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {motivo === "inactividad" && (
            <p role="status" className="text-sm text-muted-foreground">
              Tu sesión se cerró por inactividad (30 minutos). Vuelve a ingresar.
            </p>
          )}
          {motivo === "contrasena" && (
            <p role="status" className="text-sm text-muted-foreground">
              Contraseña guardada. Ya puedes ingresar con ella.
            </p>
          )}
          <FormularioAcceso />
          <Link href="/panel/recuperar" className="inline-block py-1 text-center text-sm underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
