import { z } from "zod";

const correo = z
  .string()
  .trim()
  .min(1, "Escribe tu correo")
  .pipe(z.email("Ese correo no parece válido"));

export const esquemaAcceso = z.object({
  correo,
  contrasena: z.string().min(1, "Escribe tu contraseña"),
});

export const esquemaRecuperacion = z.object({ correo });

// El mínimo debe coincidir con minimum_password_length en supabase/config.jsonc
export const esquemaNuevaContrasena = z
  .object({
    contrasena: z
      .string()
      .min(10, "Usa al menos 10 caracteres")
      .max(72, "Usa como máximo 72 caracteres")
      .regex(/[a-z]/, "Incluye una minúscula")
      .regex(/[A-Z]/, "Incluye una mayúscula")
      .regex(/\d/, "Incluye un número"),
    confirmacion: z.string().min(1, "Repite la contraseña"),
    codigo: z
      .string()
      .trim()
      .regex(/^(\d{6})?$/, "Escribe los 6 números del código"),
  })
  .refine((d) => d.contrasena === d.confirmacion, {
    path: ["confirmacion"],
    message: "Las contraseñas no coinciden",
  });

export const esquemaVerificacion = z.object({
  factorId: z.uuid(),
  codigo: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Escribe los 6 números del código"),
});

export type DatosAcceso = z.infer<typeof esquemaAcceso>;
export type DatosRecuperacion = z.infer<typeof esquemaRecuperacion>;
export type DatosNuevaContrasena = z.infer<typeof esquemaNuevaContrasena>;
export type DatosVerificacion = z.infer<typeof esquemaVerificacion>;
