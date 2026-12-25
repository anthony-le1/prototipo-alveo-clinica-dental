import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import type { Database } from "@/types/database";

export const NEGOCIO_SLUG = process.env.NEGOCIO_SLUG ?? "alveo-demo";

export const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

// El sitio público lee SOLO las vistas web_* con la clave anónima y sin sesión:
// sin costos internos ni datos personales (docs/BASE-DE-DATOS.md).
export const cargarSitio = cache(async () => {
  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const [negocio, tratamientos, profesionales, horario] = await Promise.all([
    supabase.from("web_negocio").select("*").eq("slug", NEGOCIO_SLUG).maybeSingle(),
    supabase.from("web_tratamientos").select("*").eq("negocio_slug", NEGOCIO_SLUG).order("orden"),
    supabase.from("web_profesionales").select("*").eq("negocio_slug", NEGOCIO_SLUG).order("nombre"),
    supabase.from("web_horario").select("*").eq("negocio_slug", NEGOCIO_SLUG).order("dia_semana"),
  ]);

  return {
    negocio: negocio.data,
    tratamientos: tratamientos.data ?? [],
    profesionales: profesionales.data ?? [],
    horario: horario.data ?? [],
    hayError: !!(negocio.error || tratamientos.error || profesionales.error || horario.error),
  };
});

export function dinero(valor: number) {
  return `$${Number.isInteger(valor) ? valor : valor.toFixed(2).replace(".", ",")}`;
}

// «09:00:00» -> «09:00»
export const hora = (t: string) => t.slice(0, 5);
