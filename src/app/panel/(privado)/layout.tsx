import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requerirPerfil } from "@/lib/auth/requerir-perfil";
import { ETIQUETA_ROL } from "@/lib/schemas/usuarios";

// Capa 2 de sesión: se llama aquí Y en cada página, porque Next renderiza layout y página
// en paralelo. Los módulos del panel (agenda, pacientes…) se agregan en S3 en adelante.
export default async function PanelPrivadoLayout({ children }: { children: React.ReactNode }) {
  const perfil = await requerirPerfil();
  const esGerencia = perfil.rol === "gerencia";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <nav aria-label="Panel" className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link href="/panel" className="font-titulos text-xl">
              Alveo
            </Link>
            <Link href="/panel/agenda" className="py-1 text-sm underline-offset-4 hover:underline">
              Agenda
            </Link>
            <Link
              href="/panel/pacientes"
              className="py-1 text-sm underline-offset-4 hover:underline"
            >
              Pacientes
            </Link>
            <Link
              href="/panel/presupuestos"
              className="py-1 text-sm underline-offset-4 hover:underline"
            >
              Presupuestos
            </Link>
            {perfil.rol !== "clinico" && (
              <Link
                href="/panel/recordatorios"
                className="py-1 text-sm underline-offset-4 hover:underline"
              >
                Recordatorios
              </Link>
            )}
            {perfil.rol !== "clinico" && (
              <Link
                href="/panel/solicitudes"
                className="py-1 text-sm underline-offset-4 hover:underline"
              >
                Solicitudes
              </Link>
            )}
            {esGerencia && (
              <>
                <Link
                  href="/panel/tarifario"
                  className="py-1 text-sm underline-offset-4 hover:underline"
                >
                  Tarifario
                </Link>
                <Link
                  href="/panel/usuarios"
                  className="py-1 text-sm underline-offset-4 hover:underline"
                >
                  Usuarios
                </Link>
                <Link
                  href="/panel/auditoria"
                  className="py-1 text-sm underline-offset-4 hover:underline"
                >
                  Auditoría
                </Link>
              </>
            )}
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <span>
              {perfil.nombre} ·{" "}
              <span className="text-muted-foreground">
                {ETIQUETA_ROL[perfil.rol as keyof typeof ETIQUETA_ROL]}
              </span>
            </span>
            <form action="/panel/salir" method="post">
              <Button type="submit" variant="outline" size="sm">
                Salir
              </Button>
            </form>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
