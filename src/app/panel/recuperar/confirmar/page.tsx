import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { confirmarEnlace } from "./actions";

export const metadata: Metadata = {
  title: "Confirmar cambio de contraseña",
  robots: { index: false, follow: false },
};

// El token se usa al pulsar el botón (POST), no al abrir el enlace: los escáneres de correo
// abren los enlaces solos y gastarían un token de un solo uso.
export default async function ConfirmarPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string }>;
}) {
  const { token_hash: tokenHash, type } = await searchParams;
  if (!tokenHash) redirect("/panel/recuperar?motivo=enlace");

  const esInvitacion = type === "invite";

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1 className="font-titulos text-3xl">
              {esInvitacion ? "Activar cuenta" : "Cambiar contraseña"}
            </h1>
          </CardTitle>
          <CardDescription>
            {esInvitacion
              ? "Continúa para crear tu contraseña."
              : "Confirma que quieres crear una contraseña nueva."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={confirmarEnlace} className="grid">
            <input type="hidden" name="token_hash" value={tokenHash} />
            <input type="hidden" name="type" value={esInvitacion ? "invite" : "recovery"} />
            <Button type="submit">Continuar</Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
