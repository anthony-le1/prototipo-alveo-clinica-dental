import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormularioRecuperar } from "./formulario-recuperar";

export const metadata: Metadata = {
  title: "Recuperar contraseña",
  robots: { index: false, follow: false },
};

export default async function RecuperarPage({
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
            <h1 className="font-titulos text-3xl">Recuperar contraseña</h1>
          </CardTitle>
          <CardDescription>Te enviaremos un enlace a tu correo.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {motivo === "enlace" && (
            <p role="alert" className="text-sm text-destructive">
              Ese enlace ya se usó o venció. Pide uno nuevo.
            </p>
          )}
          <FormularioRecuperar />
          <Link href="/panel/acceso" className="inline-block py-1 text-center text-sm underline">
            Volver al acceso
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
