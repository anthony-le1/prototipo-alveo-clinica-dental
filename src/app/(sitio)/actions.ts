"use server";

import { z } from "zod";
import { NEGOCIO_SLUG } from "@/lib/sitio/datos";
import { createAdminClient } from "@/lib/supabase/admin";

// Texto y versión del aviso que acepta la persona (se guarda en consentimientos).
// BORRADOR: lo revisa un abogado antes de usar datos reales (docs/CUMPLIMIENTO.md §4).
const VERSION_POLITICA = "v0.1-borrador";

const esquema = z.object({
  nombre: z.string().trim().min(2, "Escribe tu nombre").max(80),
  celular: z.string().trim().min(1, "Escribe tu celular"),
  tratamientoId: z.uuid().nullable(),
  preferencia: z.string().trim().max(80).optional(),
  mensaje: z.string().trim().max(500).optional(),
  acepta: z.literal(true, { error: "Debes aceptar para enviar la solicitud" }),
});

// 0991234567 -> 593991234567; también acepta 593… o +593…
function normalizarCelular(texto: string) {
  const digitos = texto.replace(/\D/g, "");
  if (/^0\d{9}$/.test(digitos)) return `593${digitos.slice(1)}`;
  return /^\d{9,15}$/.test(digitos) ? digitos : null;
}

export async function solicitarCita(
  datos: z.input<typeof esquema>,
): Promise<{ ok: true } | { error: string }> {
  const validado = esquema.safeParse(datos);
  if (!validado.success) {
    return { error: validado.error.issues[0]?.message ?? "Revisa los datos del formulario." };
  }
  const celular = normalizarCelular(validado.data.celular);
  if (!celular) return { error: "Escribe un celular válido, por ejemplo 0991234567." };

  const { data, error } = await createAdminClient().rpc("solicitar_contacto", {
    p_slug: NEGOCIO_SLUG,
    p_nombre: validado.data.nombre,
    p_celular: celular,
    // Los tipos generados no admiten null en argumentos; la función SQL sí lo acepta
    p_tratamiento_id: validado.data.tratamientoId as string,
    p_preferencia: validado.data.preferencia ?? "",
    p_mensaje: validado.data.mensaje ?? "",
    p_version_politica: VERSION_POLITICA,
  });
  if (error) {
    console.error("Solicitud de cita:", error.code);
    return { error: "No pudimos enviar la solicitud. Inténtalo de nuevo en unos minutos." };
  }
  // false: demasiadas solicitudes con ese celular o negocio no disponible
  if (!data) {
    return {
      error:
        "Ya recibimos varias solicitudes con este celular. Espera un poco o escríbenos por WhatsApp.",
    };
  }
  return { ok: true };
}

const esquemaFecha = z.iso.date();

// Horas libres de un tratamiento en una fecha (hasta 60 días hacia adelante)
export async function horasDisponibles(
  tratamientoId: string,
  fecha: string,
): Promise<{ horas: string[] } | { error: string }> {
  const t = z.uuid().safeParse(tratamientoId);
  const f = esquemaFecha.safeParse(fecha);
  if (!t.success || !f.success) return { error: "Datos no válidos." };
  const dias = (new Date(f.data).getTime() - Date.now()) / 86_400_000;
  if (dias < -1 || dias > 60) return { error: "Elige una fecha de los próximos 60 días." };

  const { data, error } = await createAdminClient().rpc("horarios_web", {
    p_slug: NEGOCIO_SLUG,
    p_tratamiento: t.data,
    p_fecha: f.data,
  });
  if (error) {
    console.error("Horarios:", error.code);
    return { error: "No pudimos cargar los horarios." };
  }
  return { horas: data.map((h) => h.inicio) };
}

const esquemaReserva = z.object({
  nombre: z.string().trim().min(2, "Escribe tu nombre").max(80),
  celular: z.string().trim().min(1, "Escribe tu celular"),
  tratamientoId: z.uuid(),
  inicio: z.iso.datetime({ offset: true }),
  acepta: z.literal(true, { error: "Debes aceptar para reservar" }),
});

export async function reservarCita(
  datos: z.input<typeof esquemaReserva>,
): Promise<{ ok: true } | { error: string }> {
  const v = esquemaReserva.safeParse(datos);
  if (!v.success) return { error: v.error.issues[0]?.message ?? "Revisa los datos." };
  const celular = normalizarCelular(v.data.celular);
  if (!celular) return { error: "Escribe un celular válido, por ejemplo 0991234567." };

  const { data, error } = await createAdminClient().rpc("reservar_cita_web", {
    p_slug: NEGOCIO_SLUG,
    p_nombre: v.data.nombre,
    p_celular: celular,
    p_tratamiento: v.data.tratamientoId,
    p_inicio: v.data.inicio,
    p_version_politica: VERSION_POLITICA,
  });
  if (error) {
    console.error("Reserva:", error.code);
    return { error: "No pudimos reservar. Inténtalo de nuevo en unos minutos." };
  }
  // null: ese horario se ocupó, o hay demasiados intentos con este celular
  if (!data) {
    return { error: "Ese horario ya no está disponible. Elige otro o escríbenos por WhatsApp." };
  }
  return { ok: true };
}
