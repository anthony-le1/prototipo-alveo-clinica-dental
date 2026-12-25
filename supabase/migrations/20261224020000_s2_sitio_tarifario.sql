-- S2 · Sitio y tarifario: tratamientos con precio, profesionales, horario, solicitudes de
-- contacto y las vistas públicas web_* (lo único que lee el sitio sin sesión).
-- Las tablas solo cambian mediante funciones que validan rol y dejan auditoría.

-- ============================================================
-- tratamientos (el tarifario)
-- ============================================================
create table tratamientos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  nombre text not null check (length(btrim(nombre)) between 1 and 80),
  descripcion text check (length(descripcion) <= 300),
  precio numeric(10,2) not null check (precio >= 0 and precio < 100000),
  duracion_min int not null check (duracion_min between 5 and 480),
  visible_en_web boolean not null default true,
  activo boolean not null default true,
  orden int not null default 0,
  creado_en timestamptz not null default now(),
  unique (id, negocio_id)
);
create index tratamientos_negocio_idx on tratamientos (negocio_id, orden);

-- ============================================================
-- profesionales (S3 agrega la relación con la agenda)
-- ============================================================
create table profesionales (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  perfil_id uuid,
  nombre text not null check (length(btrim(nombre)) between 1 and 80),
  especialidad text check (length(especialidad) <= 80),
  visible_en_web boolean not null default true,
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  unique (id, negocio_id),
  foreign key (perfil_id, negocio_id) references perfiles (id, negocio_id)
);
create index profesionales_negocio_idx on profesionales (negocio_id);

-- ============================================================
-- horario_atencion (0 = domingo … 6 = sábado; sin fila = cerrado)
-- ============================================================
create table horario_atencion (
  negocio_id uuid not null references negocios(id),
  dia_semana int not null check (dia_semana between 0 and 6),
  abre time not null,
  cierra time not null,
  primary key (negocio_id, dia_semana),
  check (cierra > abre)
);

-- ============================================================
-- contactos: solicitudes de cita que llegan del sitio
-- ============================================================
create table contactos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  nombre text not null check (length(btrim(nombre)) between 2 and 80),
  celular text not null check (celular ~ '^[0-9]{9,15}$'),
  tratamiento_id uuid,
  preferencia text check (length(preferencia) <= 80),
  mensaje text check (length(mensaje) <= 500),
  consentimiento_id uuid not null references consentimientos(id),
  estado text not null default 'nuevo' check (estado in ('nuevo', 'atendido')),
  creado_en timestamptz not null default now(),
  foreign key (tratamiento_id, negocio_id) references tratamientos (id, negocio_id)
);
create index contactos_negocio_idx on contactos (negocio_id, creado_en desc);
comment on table contactos is 'Datos personales (nombre, celular). Se conservan 12 meses si no se vuelven pacientes (docs/CUMPLIMIENTO.md §6).';

-- ============================================================
-- RLS: lectura por negocio y rol; ninguna escritura directa
-- ============================================================
alter table tratamientos enable row level security;
create policy tratamientos_lectura on tratamientos for select to authenticated
  using (negocio_id = (select mi_negocio()));

alter table profesionales enable row level security;
create policy profesionales_lectura on profesionales for select to authenticated
  using (negocio_id = (select mi_negocio()));

alter table horario_atencion enable row level security;
create policy horario_lectura on horario_atencion for select to authenticated
  using (negocio_id = (select mi_negocio()));

alter table contactos enable row level security;
create policy contactos_lectura on contactos for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('recepcion', 'gerencia'));

revoke insert, update on tratamientos, profesionales, horario_atencion, contactos from authenticated;

-- ============================================================
-- Funciones del panel (gerencia): el negocio sale de la sesión
-- ============================================================
create function guardar_tratamiento(
  p_id uuid, p_nombre text, p_descripcion text, p_precio numeric, p_duracion_min int,
  p_visible boolean, p_activo boolean
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_id uuid;
  v_precio_anterior numeric;
begin
  if v_negocio is null or public.mi_rol() <> 'gerencia' then
    raise exception 'Solo gerencia puede cambiar el tarifario' using errcode = '42501';
  end if;

  if p_id is null then
    insert into public.tratamientos (negocio_id, nombre, descripcion, precio, duracion_min, visible_en_web, activo, orden)
    values (
      v_negocio, btrim(p_nombre), nullif(btrim(p_descripcion), ''), p_precio, p_duracion_min, p_visible, p_activo,
      coalesce((select max(orden) + 1 from public.tratamientos where negocio_id = v_negocio), 0)
    )
    returning id into v_id;
    perform public.registrar_auditoria('crear_tratamiento', 'tratamientos', v_id, jsonb_build_object('precio', p_precio));
  else
    select precio into v_precio_anterior from public.tratamientos
    where id = p_id and negocio_id = v_negocio for update;
    if not found then
      raise exception 'Tratamiento no encontrado' using errcode = '42501';
    end if;
    update public.tratamientos
    set nombre = btrim(p_nombre), descripcion = nullif(btrim(p_descripcion), ''), precio = p_precio,
        duracion_min = p_duracion_min, visible_en_web = p_visible, activo = p_activo
    where id = p_id;
    v_id := p_id;
    perform public.registrar_auditoria(
      case when v_precio_anterior <> p_precio then 'cambiar_precio' else 'editar_tratamiento' end,
      'tratamientos', v_id,
      jsonb_build_object('precio_anterior', v_precio_anterior, 'precio', p_precio)
    );
  end if;
  return v_id;
end;
$$;

create function marcar_contacto_atendido(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() not in ('recepcion', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  update public.contactos set estado = 'atendido' where id = p_id and negocio_id = v_negocio;
  if not found then
    raise exception 'Solicitud no encontrada' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function
  guardar_tratamiento(uuid, text, text, numeric, int, boolean, boolean), marcar_contacto_atendido(uuid)
  from public, anon;
grant execute on function
  guardar_tratamiento(uuid, text, text, numeric, int, boolean, boolean), marcar_contacto_atendido(uuid)
  to authenticated;

-- ============================================================
-- Solicitud desde el sitio: solo service_role (Server Action). Guarda el consentimiento
-- y la solicitud en un mismo paso. El negocio llega por slug desde el servidor, no del navegador.
-- ============================================================
create function solicitar_contacto(
  p_slug text, p_nombre text, p_celular text, p_tratamiento_id uuid, p_preferencia text,
  p_mensaje text, p_version_politica text
) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid;
  v_consentimiento uuid;
  v_contacto uuid := gen_random_uuid();
begin
  select id into v_negocio from public.negocios where slug = p_slug and activo;
  if v_negocio is null then
    return false;
  end if;

  -- Máximo 3 solicitudes por celular por hora y 60 por hora en total (sin guardar la IP)
  if not public.consumir_cuota('contacto:' || v_negocio || ':' || p_celular, 3, 3600)
     or not public.consumir_cuota('contacto:' || v_negocio, 60, 3600) then
    return false;
  end if;

  -- Si el tratamiento no es de este negocio o no está visible, se ignora
  if p_tratamiento_id is not null and not exists (
    select 1 from public.tratamientos
    where id = p_tratamiento_id and negocio_id = v_negocio and activo and visible_en_web
  ) then
    p_tratamiento_id := null;
  end if;

  insert into public.consentimientos (negocio_id, titular_tipo, titular_id, finalidad, version_politica, canal)
  values (v_negocio, 'contacto', v_contacto, 'Responder a la solicitud de cita', p_version_politica, 'web')
  returning id into v_consentimiento;

  insert into public.contactos (id, negocio_id, nombre, celular, tratamiento_id, preferencia, mensaje, consentimiento_id)
  values (
    v_contacto, v_negocio, btrim(p_nombre), p_celular, p_tratamiento_id,
    nullif(btrim(p_preferencia), ''), nullif(btrim(p_mensaje), ''), v_consentimiento
  );
  return true;
end;
$$;

revoke execute on function solicitar_contacto(text, text, text, uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function solicitar_contacto(text, text, text, uuid, text, text, text) to service_role;

-- ============================================================
-- Vistas públicas: solo columnas elegidas, sin datos personales. Son del dueño de la base
-- (security_invoker = false) a propósito: anon no lee las tablas, solo estas vistas.
-- ============================================================
create view web_negocio with (security_invoker = false) as
  select slug, nombre, direccion, whatsapp, correo
  from negocios where activo;

create view web_tratamientos with (security_invoker = false) as
  select n.slug as negocio_slug, t.id, t.nombre, t.descripcion, t.precio, t.duracion_min, t.orden
  from tratamientos t join negocios n on n.id = t.negocio_id
  where t.activo and t.visible_en_web and n.activo;

create view web_profesionales with (security_invoker = false) as
  select n.slug as negocio_slug, p.id, p.nombre, p.especialidad
  from profesionales p join negocios n on n.id = p.negocio_id
  where p.activo and p.visible_en_web and n.activo;

create view web_horario with (security_invoker = false) as
  select n.slug as negocio_slug, h.dia_semana, h.abre, h.cierra
  from horario_atencion h join negocios n on n.id = h.negocio_id
  where n.activo;

grant select on web_negocio, web_tratamientos, web_profesionales, web_horario to anon, authenticated;
