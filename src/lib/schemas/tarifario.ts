import { z } from "zod";

export const esquemaTratamiento = z.object({
  id: z.guid().nullable(),
  nombre: z.string().trim().min(1, "Escribe el nombre").max(80, "Máximo 80 caracteres"),
  descripcion: z.string().trim().max(300, "Máximo 300 caracteres"),
  // coerce: el campo de texto llega como string
  precio: z.coerce.number({ error: "Precio no válido" }).min(0, "No puede ser negativo").max(99999),
  duracion: z.coerce
    .number({ error: "Duración no válida" })
    .int("Usa minutos enteros")
    .min(5, "Mínimo 5 minutos")
    .max(480, "Máximo 480 minutos"),
  visible: z.boolean(),
  activo: z.boolean(),
});

export type DatosTratamiento = z.input<typeof esquemaTratamiento>;
