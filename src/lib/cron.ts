import "server-only";
import { timingSafeEqual } from "node:crypto";

// Las tareas programadas llaman con `Authorization: Bearer <CRON_SECRET>` (mínimo 24 caracteres)
export function cronAutorizado(cabecera: string | null) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || secreto.length < 24 || !cabecera?.startsWith("Bearer ")) return false;
  const a = Buffer.from(cabecera.slice(7));
  const b = Buffer.from(secreto);
  return a.length === b.length && timingSafeEqual(a, b);
}
