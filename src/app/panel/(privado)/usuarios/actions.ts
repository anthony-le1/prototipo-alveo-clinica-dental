"use server";

import { revalidatePath } from "next/cache";
import { requerirGerencia } from "@/lib/auth/requerir-perfil";
import {
  esquemaEstadoUsuario,
  esquemaInvitacion,
  esquemaRolUsuario,
  type DatosEstadoUsuario,
  type DatosInvitacion,
  type DatosRolUsuario,
} from "@/lib/schemas/usuarios";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Resultado = { ok: true } | { error: string };

// P0001: mensaje propio de la base («No puedes desactivarte…», «Debe quedar una gerencia…»)
function mensajeDeBase(error: { code?: string; message: string }, porDefecto: string) {
  return error.code === "P0001" ? error.message : porDefecto;
}

export async function invitarUsuario(datos: DatosInvitacion): Promise<Resultado> {
  await requerirGerencia();
  const validado = esquemaInvitacion.safeParse(datos);
  if (!validado.success) return { error: "Revisa los datos del formulario." };
  const { nombre, correo, rol } = validado.data;
  const correoNormal = correo.toLowerCase();

  // 1. Cuenta de Auth y correo de invitación (solo el servidor puede hacerlo)
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(correoNormal);
  if (error) {
    if (error.code === "email_exists") return { error: "Ese correo ya tiene una cuenta." };
    console.error("Invitación:", error.code ?? error.name);
    return { error: "No pudimos enviar la invitación. Inténtalo en unos minutos." };
  }

  // 2. Perfil con la sesión de gerencia: el negocio sale de la sesión y queda auditado
  const supabase = await createClient();
  const { error: errorPerfil } = await supabase.rpc("crear_perfil_invitado", {
    p_id: data.user.id,
    p_nombre: nombre,
    p_correo: correoNormal,
    p_rol: rol,
  });
  if (errorPerfil) {
    console.error("Perfil invitado:", errorPerfil.code);
    // La cuenta recién creada no sirve sin perfil: se retira para poder reintentar
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: "No pudimos crear el usuario. Inténtalo de nuevo." };
  }

  revalidatePath("/panel/usuarios");
  return { ok: true };
}

export async function cambiarEstadoUsuario(datos: DatosEstadoUsuario): Promise<Resultado> {
  await requerirGerencia();
  const validado = esquemaEstadoUsuario.safeParse(datos);
  if (!validado.success) return { error: "Datos no válidos." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("cambiar_estado_perfil", {
    p_id: validado.data.id,
    p_activo: validado.data.activo,
  });
  if (error) return { error: mensajeDeBase(error, "No pudimos actualizar el usuario.") };

  revalidatePath("/panel/usuarios");
  return { ok: true };
}

export async function cambiarRolUsuario(datos: DatosRolUsuario): Promise<Resultado> {
  await requerirGerencia();
  const validado = esquemaRolUsuario.safeParse(datos);
  if (!validado.success) return { error: "Datos no válidos." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("cambiar_rol_perfil", {
    p_id: validado.data.id,
    p_rol: validado.data.rol,
  });
  if (error) return { error: mensajeDeBase(error, "No pudimos actualizar el usuario.") };

  revalidatePath("/panel/usuarios");
  return { ok: true };
}
