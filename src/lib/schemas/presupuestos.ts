import { z } from "zod";

export const esquemaPresupuesto = z.object({
  pacienteId: z.uuid("Elige un paciente"),
  dias: z.coerce
    .number({ error: "Vigencia no válida" })
    .int()
    .min(1, "Mínimo 1 día")
    .max(90, "Máximo 90 días"),
  items: z
    .array(z.object({ tratamientoId: z.uuid(), cantidad: z.number().int().min(1).max(32) }))
    .min(1, "Agrega al menos un tratamiento")
    .max(20),
});
export type DatosPresupuesto = z.input<typeof esquemaPresupuesto>;

export const esquemaAbono = z.object({
  id: z.uuid(),
  monto: z.coerce
    .number({ error: "Monto no válido" })
    .positive("El monto debe ser mayor que cero")
    .max(99999),
  metodo: z.enum(["efectivo", "transferencia", "tarjeta"]),
});
export type DatosAbono = z.input<typeof esquemaAbono>;
