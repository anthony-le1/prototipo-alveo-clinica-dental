import { z } from "zod";

export const esquemaPaciente = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre").max(80),
  celular: z
    .string()
    .trim()
    .regex(/^(0\d{9}|\d{9,15})$/, "Celular no válido, por ejemplo 0991234567"),
  correo: z.union([z.literal(""), z.email("Correo no válido")]),
  documento: z.string().trim().max(20, "Máximo 20 caracteres"),
  nacimiento: z.union([z.literal(""), z.iso.date("Fecha no válida")]),
  representante: z.string().trim().max(80),
  consentimiento: z.literal(true, { error: "Debe aceptar el tratamiento de sus datos" }),
});
export type DatosPaciente = z.input<typeof esquemaPaciente>;

export const esquemaCita = z.object({
  pacienteId: z.uuid("Elige un paciente"),
  tratamientoId: z.uuid("Elige un tratamiento"),
  inicio: z.iso.datetime({ offset: true, error: "Elige una hora" }),
});
export type DatosCita = z.input<typeof esquemaCita>;

export const ESTADOS_NUEVOS = ["confirmada", "cancelada", "atendida", "no_asistio"] as const;
