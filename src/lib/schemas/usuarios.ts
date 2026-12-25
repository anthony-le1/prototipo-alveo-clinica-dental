import { z } from "zod";

export const ROLES = ["recepcion", "clinico", "gerencia"] as const;
export const ETIQUETA_ROL: Record<(typeof ROLES)[number], string> = {
  recepcion: "Recepción",
  clinico: "Odontólogo",
  gerencia: "Gerencia",
};

export const esquemaInvitacion = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre").max(80, "Usa como máximo 80 caracteres"),
  correo: z
    .string()
    .trim()
    .min(1, "Escribe el correo")
    .pipe(z.email("Ese correo no parece válido")),
  rol: z.enum(ROLES),
});

// guid y no uuid: acepta identificadores fijos como los usuarios de ejemplo
export const esquemaEstadoUsuario = z.object({ id: z.guid(), activo: z.boolean() });
export const esquemaRolUsuario = z.object({ id: z.guid(), rol: z.enum(ROLES) });

export type DatosInvitacion = z.infer<typeof esquemaInvitacion>;
export type DatosEstadoUsuario = z.infer<typeof esquemaEstadoUsuario>;
export type DatosRolUsuario = z.infer<typeof esquemaRolUsuario>;
