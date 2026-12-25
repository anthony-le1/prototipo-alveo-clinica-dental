-- S1 · Acceso: segundo factor en la base, bloqueo de intentos, límite de recuperación,
-- gestión de usuarios con auditoría y auditoría realmente intocable.
-- Adaptada de GymOS. Los contadores los mueve solo el servidor de Next.js con service_role
-- (nada con permiso para anon ni authenticated). Ver docs/DECISIONES.md, D-16.

-- ============================================================
-- Auditoría intocable: SEGURIDAD.md §4. En S0 solo estaba cubierta por permisos de la API;
-- este disparador la protege también de quien tenga acceso directo a la base.
-- ============================================================
create function auditoria_intocable() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'La auditoría no se modifica ni se borra' using errcode = '42501';
end;
$$;

create trigger auditoria_sin_cambios before update or delete on auditoria
  for each row execute function auditoria_intocable();
create trigger auditoria_sin_vaciar before truncate on auditoria
  for each statement execute function auditoria_intocable();

-- ============================================================
-- Perfiles: correo para identificar a la persona en el panel
-- ============================================================
alter table perfiles add column correo text check (correo = lower(btrim(correo)));
create unique index perfiles_correo_idx on perfiles (correo);
update perfiles p set correo = lower(u.email) from auth.users u where u.id = p.id;
alter table perfiles alter column correo set not null;

-- ============================================================
-- Segundo factor obligatorio para gerencia y rol clínico (README, Seguridad).
-- Se exige en la base y no solo en la pantalla: una sesión que solo pasó la contraseña
-- (aal1) no obtiene negocio ni rol, así que RLS le niega todo. Sigue leyendo su propio
-- perfil (perfiles_lectura usa auth.uid()) para saber que debe verificarse.
-- Recepción no está obligada a usar segundo factor.
-- ============================================================
create or replace function mi_negocio() returns uuid
language sql stable security definer set search_path = '' as $$
  select negocio_id from public.perfiles
  where id = (select auth.uid()) and activo
    and (rol = 'recepcion' or coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2')
$$;

create or replace function mi_rol() returns text
language sql stable security definer set search_path = '' as $$
  select rol from public.perfiles
  where id = (select auth.uid()) and activo
    and (rol = 'recepcion' or coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2')
$$;

comment on function mi_negocio() is 'Negocio del usuario con sesión. Base de todas las políticas RLS. Devuelve null a gerencia y clínico si la sesión no completó aal2.';

-- ============================================================
-- Bloqueo de 3 intentos por 15 minutos (SEGURIDAD.md §6).
-- Solo service_role: si el cliente pudiera llamarlas, cualquiera bloquearía la cuenta de otra
-- persona o borraría su propio contador.
-- ============================================================
create function login_bloqueado(p_correo text) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select bloqueado_hasta from public.intentos_login
  where correo = lower(btrim(p_correo)) and bloqueado_hasta > now()
$$;

-- Cuenta un intento fallido. Al tercero consecutivo (dentro de 15 min) bloquea 15 min.
-- Se registra igual para correos que no existen, para no revelar qué cuentas existen.
create function registrar_intento_login_fallido(p_correo text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_correo text := lower(btrim(p_correo));
  v_fila public.intentos_login%rowtype;
  v_intentos int;
  v_bloqueo timestamptz;
begin
  if v_correo is null or length(v_correo) not between 3 and 254 then
    return null;
  end if;

  insert into public.intentos_login (correo) values (v_correo) on conflict (correo) do nothing;
  select * into v_fila from public.intentos_login where correo = v_correo for update;

  if v_fila.bloqueado_hasta > now() then
    return v_fila.bloqueado_hasta;
  end if;

  -- Bloqueo vencido o última falla hace más de 15 min: la cuenta empieza de nuevo
  if v_fila.bloqueado_hasta is not null or v_fila.actualizado_en < now() - interval '15 minutes' then
    v_intentos := 1;
  else
    v_intentos := v_fila.intentos + 1;
  end if;

  if v_intentos >= 3 then
    v_bloqueo := now() + interval '15 minutes';
  end if;

  update public.intentos_login
  set intentos = v_intentos, bloqueado_hasta = v_bloqueo, actualizado_en = now()
  where correo = v_correo;

  return v_bloqueo;
end;
$$;

create function limpiar_intentos_login(p_correo text) returns void
language sql security definer set search_path = '' as $$
  update public.intentos_login
  set intentos = 0, bloqueado_hasta = null, actualizado_en = now()
  where correo = lower(btrim(p_correo))
$$;

-- Recuperar contraseña: máximo 3 enlaces por correo por hora. Se cuenta igual para correos
-- que no existen, para no revelar qué cuentas existen.
create function permitir_recuperacion(p_correo text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_correo text := lower(btrim(p_correo));
begin
  if v_correo is null or length(v_correo) not between 3 and 254 then
    return false;
  end if;
  return public.consumir_cuota('recuperar:' || v_correo, 3, 3600);
end;
$$;

revoke execute on function
  login_bloqueado(text), registrar_intento_login_fallido(text),
  limpiar_intentos_login(text), permitir_recuperacion(text)
  from public, anon, authenticated;
grant execute on function
  login_bloqueado(text), registrar_intento_login_fallido(text),
  limpiar_intentos_login(text), permitir_recuperacion(text)
  to service_role;

-- ============================================================
-- Usuarios: invitar, cambiar rol y activar o desactivar. Todo pasa por funciones que
-- validan rol y negocio desde la sesión y dejan auditoría. El negocio nunca llega del cliente.
-- ============================================================

-- La cuenta de Auth ya existe (la crea el servidor con service_role al invitar).
-- Solo gerencia con segundo factor completo: mi_rol() es null si no.
create function crear_perfil_invitado(p_id uuid, p_nombre text, p_correo text, p_rol text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() <> 'gerencia' then
    raise exception 'Solo gerencia puede invitar usuarios' using errcode = '42501';
  end if;
  if p_rol not in ('recepcion', 'clinico', 'gerencia') then
    raise exception 'Rol no válido' using errcode = '22023';
  end if;

  insert into public.perfiles (id, negocio_id, nombre, correo, rol)
  values (p_id, v_negocio, btrim(p_nombre), lower(btrim(p_correo)), p_rol);

  perform public.registrar_auditoria('invitar_usuario', 'perfiles', p_id, jsonb_build_object('rol', p_rol));
end;
$$;

create function cambiar_estado_perfil(p_id uuid, p_activo boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_perfil public.perfiles%rowtype;
begin
  if v_negocio is null or public.mi_rol() <> 'gerencia' then
    raise exception 'Solo gerencia puede cambiar usuarios' using errcode = '42501';
  end if;
  if p_id = (select auth.uid()) then
    raise exception 'No puedes desactivarte ni cambiar tu propio rol';
  end if;

  -- Bloquea las gerencias del negocio: dos gerentes no se desactivan entre sí a la vez
  perform 1 from public.perfiles where negocio_id = v_negocio and rol = 'gerencia' for update;
  select * into v_perfil from public.perfiles where id = p_id and negocio_id = v_negocio;
  if not found then
    raise exception 'Usuario no encontrado' using errcode = '42501';
  end if;

  if v_perfil.rol = 'gerencia' and v_perfil.activo and not p_activo
     and not exists (
       select 1 from public.perfiles
       where negocio_id = v_negocio and id <> p_id and rol = 'gerencia' and activo
     ) then
    raise exception 'Debe quedar al menos una cuenta de gerencia activa';
  end if;

  update public.perfiles set activo = p_activo where id = p_id;
  perform public.registrar_auditoria(
    case when p_activo then 'activar_usuario' else 'desactivar_usuario' end,
    'perfiles', p_id, null
  );
end;
$$;

create function cambiar_rol_perfil(p_id uuid, p_rol text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_perfil public.perfiles%rowtype;
begin
  if v_negocio is null or public.mi_rol() <> 'gerencia' then
    raise exception 'Solo gerencia puede cambiar usuarios' using errcode = '42501';
  end if;
  if p_rol not in ('recepcion', 'clinico', 'gerencia') then
    raise exception 'Rol no válido' using errcode = '22023';
  end if;
  if p_id = (select auth.uid()) then
    raise exception 'No puedes desactivarte ni cambiar tu propio rol';
  end if;

  perform 1 from public.perfiles where negocio_id = v_negocio and rol = 'gerencia' for update;
  select * into v_perfil from public.perfiles where id = p_id and negocio_id = v_negocio;
  if not found then
    raise exception 'Usuario no encontrado' using errcode = '42501';
  end if;

  if v_perfil.rol = 'gerencia' and v_perfil.activo and p_rol <> 'gerencia'
     and not exists (
       select 1 from public.perfiles
       where negocio_id = v_negocio and id <> p_id and rol = 'gerencia' and activo
     ) then
    raise exception 'Debe quedar al menos una cuenta de gerencia activa';
  end if;

  update public.perfiles set rol = p_rol where id = p_id;
  perform public.registrar_auditoria(
    'cambiar_rol', 'perfiles', p_id, jsonb_build_object('de', v_perfil.rol, 'a', p_rol)
  );
end;
$$;

revoke execute on function
  crear_perfil_invitado(uuid, text, text, text), cambiar_estado_perfil(uuid, boolean),
  cambiar_rol_perfil(uuid, text)
  from public, anon;
grant execute on function
  crear_perfil_invitado(uuid, text, text, text), cambiar_estado_perfil(uuid, boolean),
  cambiar_rol_perfil(uuid, text)
  to authenticated;
