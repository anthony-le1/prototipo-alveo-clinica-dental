// Utilidades de agenda para el panel. Las horas se muestran siempre en hora de Ecuador.
const ZONA = "America/Guayaquil";

// PostgREST entrega el rango como: ["2026-12-28 14:00:00+00","2026-12-28 14:30:00+00")
export function leerPeriodo(periodo: string): { inicio: Date; fin: Date } {
  // El desfase llega como "+00"; Date lo exige como "+00:00"
  const fecha = (t: string) => new Date(t.replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00"));
  const [a, b] = [...periodo.matchAll(/"([^"]+)"/g)].map((m) => fecha(m[1] ?? ""));
  return { inicio: a ?? new Date(NaN), fin: b ?? new Date(NaN) };
}

export const horaEc = (d: Date) =>
  d.toLocaleTimeString("es-EC", {
    timeZone: ZONA,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

export const diaEc = (d: Date) =>
  d.toLocaleDateString("es-EC", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long" });

export const claveDia = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: ZONA });

export const ETIQUETA_ESTADO: Record<string, string> = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  atendida: "Atendida",
  no_asistio: "No asistió",
  cancelada: "Cancelada",
};
