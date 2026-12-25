// Cierre por inactividad: si la última actividad en el panel fue hace más de 30 minutos,
// el proxy cierra la sesión. La cookie guarda solo una marca de tiempo.
export const COOKIE_ACTIVIDAD = "alveo-actividad";
export const INACTIVIDAD_MS = 30 * 60 * 1000;

export const opcionesCookieActividad = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/panel",
};
