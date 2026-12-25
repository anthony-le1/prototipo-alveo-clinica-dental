import { z } from "zod";

export const ESTADOS_PIEZA = [
  "caries",
  "obturado",
  "ausente",
  "corona",
  "endodoncia",
  "implante",
] as const;

export const esquemaFicha = z.object({
  pacienteId: z.uuid(),
  alergias: z.string().trim().max(500, "Alergias: máximo 500 caracteres"),
  antecedentes: z.string().trim().max(1000, "Antecedentes: máximo 1000 caracteres"),
});

export const esquemaEvolucion = z.object({
  pacienteId: z.uuid(),
  nota: z.string().trim().min(1, "Escribe la nota").max(1000, "Máximo 1000 caracteres"),
});

export const esquemaOdontograma = z.object({
  pacienteId: z.uuid(),
  piezas: z
    .array(
      z.object({
        // FDI: cuadrante 1-4, diente 1-8
        pieza: z
          .number()
          .int()
          .min(11)
          .max(48)
          .refine((n) => n % 10 >= 1 && n % 10 <= 8),
        estado: z.enum(ESTADOS_PIEZA),
      }),
    )
    .max(32),
});
export type PiezaMarcada = z.infer<typeof esquemaOdontograma>["piezas"][number];
