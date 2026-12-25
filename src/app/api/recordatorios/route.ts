import { NextResponse } from "next/server";
import { cronAutorizado } from "@/lib/cron";
import { createAdminClient } from "@/lib/supabase/admin";
import { enviarRecordatorio, proveedorConfigurado } from "@/lib/whatsapp/enviar";

// Lo llama una tarea programada (cada hora) con `Authorization: Bearer <CRON_SECRET>`.
// Genera los recordatorios de las próximas 24 h y, si hay proveedor, los envía.
// No registra teléfonos ni nombres: solo identificadores y conteos.
export const dynamic = "force-dynamic";

const ZONA = "America/Guayaquil";

export async function POST(request: Request) {
  if (!cronAutorizado(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const admin = createAdminClient();
  const generados = await admin.rpc("generar_recordatorios");
  if (generados.error) {
    console.error("Recordatorios: no se pudieron generar", generados.error.code);
    return NextResponse.json({ error: "Error al generar" }, { status: 500 });
  }

  if (!proveedorConfigurado()) {
    return NextResponse.json({ generados: generados.data, enviados: 0, proveedor: false });
  }

  const { data: cola, error } = await admin.rpc("recordatorios_por_enviar", { p_limite: 50 });
  if (error) {
    console.error("Recordatorios: no se pudo leer la cola", error.code);
    return NextResponse.json({ error: "Error al leer la cola" }, { status: 500 });
  }

  let enviados = 0;
  for (const r of cola) {
    const inicio = new Date(r.inicio);
    let ok = false;
    try {
      ok = await enviarRecordatorio({
        celular: r.celular,
        paciente: r.paciente,
        clinica: r.clinica,
        fecha: inicio.toLocaleDateString("es-EC", {
          timeZone: ZONA,
          weekday: "long",
          day: "numeric",
          month: "long",
        }),
        hora: inicio.toLocaleTimeString("es-EC", {
          timeZone: ZONA,
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }),
      });
    } catch {
      ok = false;
    }
    await admin.rpc("resultado_recordatorio", { p_id: r.id, p_ok: ok });
    if (ok) enviados++;
    else console.error("Recordatorios: falló el envío", r.id);
  }
  return NextResponse.json({ generados: generados.data, enviados, proveedor: true });
}
