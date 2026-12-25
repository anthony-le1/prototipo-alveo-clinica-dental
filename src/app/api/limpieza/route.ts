import { NextResponse } from "next/server";
import { cronAutorizado } from "@/lib/cron";
import { createAdminClient } from "@/lib/supabase/admin";

// Tarea diaria: aplica los plazos de conservación (docs/CUMPLIMIENTO.md §6). Devuelve solo conteos.
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!cronAutorizado(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const { data, error } = await createAdminClient().rpc("limpieza_programada");
  if (error) {
    console.error("Limpieza programada:", error.code);
    return NextResponse.json({ error: "Error en la limpieza" }, { status: 500 });
  }
  return NextResponse.json(data);
}
