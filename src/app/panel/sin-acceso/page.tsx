import type { Metadata } from "next";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Sin acceso",
  robots: { index: false, follow: false },
};

export default function SinAccesoPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="font-titulos text-3xl">Tu cuenta no tiene acceso al panel</h1>
      <p>Pide a gerencia que active tu usuario.</p>
      <form action="/panel/salir" method="post">
        <Button type="submit" variant="outline">
          Cerrar sesión
        </Button>
      </form>
    </main>
  );
}
