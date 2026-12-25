-- S3 · Agenda: sillones, pacientes, citas y disponibilidad.
-- La regla principal vive en la base: un sillón y un profesional nunca tienen dos citas a la misma hora.

create extension if not exists btree_gist with schema extensions;

-- ============================================================
-- sillones
-- ============================================================
create table sillones (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  nombre text not null check (length(btrim(nombre)) between 1 and 40),
  activo boolean not null default true,
  unique (id, negocio_id)
);
create index sillones_negocio_idx on sillones (negocio_id);

-- ============================================================
-- pacientes (datos de contacto; la ficha clínica queda fuera, D-15)
-- ============================================================
create table pacientes (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  nombre text not null check (length(btrim(nombre)) between 2 and 80),
  celular text not null check (celular ~ '^[0-9]{9,15}$'),
  correo text check (correo is null or correo ~ '^[^@\s]+@[^@\s]+$'),
  documento text check (documento is null or length(documento) between 5 and 20),
  fecha_nacimiento date check (fecha_nacimiento is null or fecha_nacimiento <= current_date),
  representante text check (representante is null or length(btrim(representante)) between 2 and 80),
  consentimiento_id uuid not null references consentimientos(id),
  anonimizado boolean not null default false,
  creado_en timestamptz not null default now(),
  unique (id, negocio_id)
);
create index pacientes_negocio_idx on pacientes (negocio_id, nombre);
create index pacientes_celular_idx on pacientes (negocio_id, celular);

-- ============================================================
-- citas: el periodo no se cruza por sillón ni por profesional (salvo las canceladas)
-- ============================================================
create table citas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  paciente_id uuid not null,
  sillon_id uuid not null,
  profesional_id uuid not null,
  tratamiento_id uuid not null,
  periodo tstzrange not null check (not isempty(periodo) and lower_inc(periodo) and not upper_inc(periodo)),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'confirmada', 'atendida', 'no_asistio', 'cancelada')),
  origen text not null check (origen in ('web', 'panel', 'whatsapp')),
  precio numeric(10,2) not null check (precio >= 0),
  motivo_cancelacion text check (motivo_cancelacion is null or length(motivo_cancelacion) <= 200),
  creado_por uuid,
  creado_en timestamptz not null default now(),
  foreign key (paciente_id, negocio_id) references pacientes (id, negocio_id),
  foreign key (sillon_id, negocio_id) references sillones (id, negocio_id),
  foreign key (profesional_id, negocio_id) references profesionales (id, negocio_id),
  foreign key (tratamiento_id, negocio_id) references tratamientos (id, negocio_id),
  constraint sillon_sin_cruce exclude using gist
    (sillon_id with =, periodo with &&) where (estado <> 'cancelada'),
  constraint profesional_sin_cruce exclude using gist
    (profesional_id with =, periodo with &&) where (estado <> 'cancelada')
);
create index citas_negocio_periodo_idx on citas using gist (negocio_id, periodo);
create index citas_paciente_idx on citas (paciente_id);
comment on table citas is 'Una cita ocupa un sillón y un profesional. El precio se copia al reservar para que un cambio de tarifa no altere el historial.';

-- ============================================================
-- RLS: recepción y gerencia ven todo; el clínico solo sus citas
-- ============================================================
alter table sillones enable row level security;
create policy sillones_lectura on sillones for select to authenticated
  using (negocio_id = (select mi_negocio()));

alter table pacientes enable row level security;
create policy pacientes_lectura on pacientes for select to authenticated
  using (negocio_id = (select mi_negocio()));

alter table citas enable row level security;
create policy citas_lectura on citas for select to authenticated
  using (
    negocio_id = (select mi_negocio())
    and (
      (select mi_rol()) in ('recepcion', 'gerencia')
      or profesional_id in (
        select id from profesionales
        where perfil_id = (select auth.uid()) and negocio_id = (select mi_negocio())
      )
    )
  );

revoke insert, update on sillones, pacientes, citas from authenticated;

-- ============================================================
-- Disponibilidad: espacios cada 30 min dentro del horario, con un sillón y un profesional libres.
-- Interna (solo la usan las funciones de abajo); no la llama ningún cliente.
-- ============================================================
create function slots_libres(p_negocio uuid, p_tratamiento uuid, p_fecha date)
returns table (inicio timestamptz, fin timestamptz, sillon_id uuid, profesional_id uuid)
language sql stable security definer set search_path = '' as $$
  with trat as (
    select duracion_min from public.tratamientos
    where id = p_tratamiento and negocio_id = p_negocio and activo
  ),
  h as (
    select abre, cierra from public.horario_atencion
    where negocio_id = p_negocio and dia_semana = extract(dow from p_fecha)::int
  ),
  s as (
    select g as inicio, g + make_interval(mins => trat.duracion_min) as fin
    from trat, h, generate_series(
      (p_fecha + h.abre) at time zone 'America/Guayaquil',
      (p_fecha + h.cierra) at time zone 'America/Guayaquil' - make_interval(mins => trat.duracion_min),
      interval '30 minutes'
    ) g
  )
  select s.inicio, s.fin, si.id, pr.id
  from s
  cross join lateral (
    select x.id from public.sillones x
    where x.negocio_id = p_negocio and x.activo
      and not exists (
        select 1 from public.citas c
        where c.sillon_id = x.id and c.estado <> 'cancelada' and c.periodo && tstzrange(s.inicio, s.fin)
      )
    order by x.nombre limit 1
  ) si
  cross join lateral (
    select x.id from public.profesionales x
    where x.negocio_id = p_negocio and x.activo
      and not exists (
        select 1 from public.citas c
        where c.profesional_id = x.id and c.estado <> 'cancelada' and c.periodo && tstzrange(s.inicio, s.fin)
      )
    order by x.nombre limit 1
  ) pr
  where s.inicio > now() + interval '1 hour'
  order by s.inicio
$$;
revoke execute on function slots_libres(uuid, uuid, date) from public, anon, authenticated;

-- Para el panel (recepción y gerencia)
create function horarios_disponibles(p_tratamiento uuid, p_fecha date)
returns table (inicio timestamptz, fin timestamptz, sillon_id uuid, profesional_id uuid)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() not in ('recepcion', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  return query select * from public.slots_libres(v_negocio, p_tratamiento, p_fecha);
end;
$$;

-- Para el sitio público (solo service_role): solo las horas, sin sillones ni profesionales
create function horarios_web(p_slug text, p_tratamiento uuid, p_fecha date)
returns table (inicio timestamptz)
language sql stable security definer set search_path = '' as $$
  select distinct s.inicio
  from public.negocios n, lateral public.slots_libres(n.id, p_tratamiento, p_fecha) s
  where n.slug = p_slug and n.activo
    and exists (
      select 1 from public.tratamientos t
      where t.id = p_tratamiento and t.negocio_id = n.id and t.visible_en_web
    )
  order by s.inicio
$$;

-- ============================================================
-- Altas: crean la cita con el sillón y el profesional que el sistema elige libres.
-- La base rechaza el cruce aunque dos personas reserven a la vez (restricciones de arriba).
-- ============================================================
create function reservar_cita_web(
  p_slug text, p_nombre text, p_celular text, p_tratamiento uuid, p_inicio timestamptz,
  p_version_politica text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid;
  v_slot record;
  v_precio numeric;
  v_paciente uuid;
  v_consentimiento uuid;
  v_cita uuid;
begin
  select id into v_negocio from public.negocios where slug = p_slug and activo;
  if v_negocio is null then
    return null;
  end if;

  if not public.consumir_cuota('reserva:' || v_negocio || ':' || p_celular, 3, 3600)
     or not public.consumir_cuota('reserva:' || v_negocio, 120, 3600) then
    return null;
  end if;

  select s.* into v_slot
  from public.slots_libres(v_negocio, p_tratamiento,
         (p_inicio at time zone 'America/Guayaquil')::date) s
  where s.inicio = p_inicio;
  if not found then
    return null;
  end if;

  select precio into v_precio from public.tratamientos
  where id = p_tratamiento and negocio_id = v_negocio and visible_en_web;
  if not found then
    return null;
  end if;

  -- Mismo celular y mismo nombre en el negocio: es el mismo paciente
  select id into v_paciente from public.pacientes
  where negocio_id = v_negocio and celular = p_celular
    and lower(btrim(nombre)) = lower(btrim(p_nombre)) and not anonimizado
  limit 1;

  if v_paciente is null then
    v_paciente := gen_random_uuid();
    insert into public.consentimientos (negocio_id, titular_tipo, titular_id, finalidad, version_politica, canal)
    values (v_negocio, 'paciente', v_paciente, 'Agendar y avisar sobre la cita', p_version_politica, 'web')
    returning id into v_consentimiento;
    insert into public.pacientes (id, negocio_id, nombre, celular, consentimiento_id)
    values (v_paciente, v_negocio, btrim(p_nombre), p_celular, v_consentimiento);
  end if;

  begin
    insert into public.citas (negocio_id, paciente_id, sillon_id, profesional_id, tratamiento_id, periodo, origen, precio)
    values (v_negocio, v_paciente, v_slot.sillon_id, v_slot.profesional_id, p_tratamiento,
            tstzrange(v_slot.inicio, v_slot.fin), 'web', v_precio)
    returning id into v_cita;
  exception when exclusion_violation then
    -- Otra persona tomó el espacio un instante antes
    return null;
  end;
  return v_cita;
end;
$$;

create function crear_paciente(
  p_nombre text, p_celular text, p_correo text, p_documento text, p_fecha_nacimiento date,
  p_representante text, p_consentimiento boolean, p_version_politica text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_id uuid := gen_random_uuid();
  v_consentimiento uuid;
begin
  if v_negocio is null or public.mi_rol() not in ('recepcion', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if not coalesce(p_consentimiento, false) then
    raise exception 'Falta el consentimiento de la persona';
  end if;
  -- Los menores se registran con su representante
  if p_fecha_nacimiento is not null and p_fecha_nacimiento > (current_date - interval '18 years')
     and coalesce(btrim(p_representante), '') = '' then
    raise exception 'Un menor de edad necesita el nombre de su representante';
  end if;

  insert into public.consentimientos (negocio_id, titular_tipo, titular_id, finalidad, version_politica, canal)
  values (v_negocio, 'paciente', v_id, 'Agendar y avisar sobre la cita', p_version_politica, 'presencial')
  returning id into v_consentimiento;

  insert into public.pacientes (id, negocio_id, nombre, celular, correo, documento, fecha_nacimiento, representante, consentimiento_id)
  values (v_id, v_negocio, btrim(p_nombre), p_celular, nullif(btrim(p_correo), ''), nullif(btrim(p_documento), ''),
          p_fecha_nacimiento, nullif(btrim(p_representante), ''), v_consentimiento);

  perform public.registrar_auditoria('crear_paciente', 'pacientes', v_id, null);
  return v_id;
end;
$$;

create function crear_cita_panel(p_paciente uuid, p_tratamiento uuid, p_inicio timestamptz)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_slot record;
  v_precio numeric;
  v_cita uuid;
begin
  if v_negocio is null or public.mi_rol() not in ('recepcion', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if not exists (select 1 from public.pacientes where id = p_paciente and negocio_id = v_negocio and not anonimizado) then
    raise exception 'Paciente no encontrado' using errcode = '42501';
  end if;

  select precio into v_precio from public.tratamientos where id = p_tratamiento and negocio_id = v_negocio and activo;
  if not found then
    raise exception 'Tratamiento no encontrado' using errcode = '42501';
  end if;

  select s.* into v_slot
  from public.slots_libres(v_negocio, p_tratamiento, (p_inicio at time zone 'America/Guayaquil')::date) s
  where s.inicio = p_inicio;
  if not found then
    raise exception 'Ese horario ya no está disponible. Elige otro.';
  end if;

  begin
    insert into public.citas (negocio_id, paciente_id, sillon_id, profesional_id, tratamiento_id, periodo, origen, precio, creado_por)
    values (v_negocio, p_paciente, v_slot.sillon_id, v_slot.profesional_id, p_tratamiento,
            tstzrange(v_slot.inicio, v_slot.fin), 'panel', v_precio, (select auth.uid()))
    returning id into v_cita;
  exception when exclusion_violation then
    raise exception 'Ese horario ya no está disponible. Elige otro.';
  end;

  perform public.registrar_auditoria('crear_cita', 'citas', v_cita, null);
  return v_cita;
end;
$$;

-- Estados: pendiente -> confirmada | cancelada; confirmada -> atendida | no_asistio | cancelada.
-- El clínico solo cierra (atendida o no asistió) las citas de sus propios pacientes.
create function cambiar_estado_cita(p_id uuid, p_estado text, p_motivo text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_rol text := public.mi_rol();
  v_cita public.citas%rowtype;
begin
  if v_negocio is null then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;

  select * into v_cita from public.citas where id = p_id and negocio_id = v_negocio for update;
  if not found then
    raise exception 'Cita no encontrada' using errcode = '42501';
  end if;

  if v_rol = 'clinico' then
    if p_estado not in ('atendida', 'no_asistio') or not exists (
      select 1 from public.profesionales where id = v_cita.profesional_id and perfil_id = (select auth.uid())
    ) then
      raise exception 'Sin permiso' using errcode = '42501';
    end if;
  elsif v_rol not in ('recepcion', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;

  if not (
    (v_cita.estado = 'pendiente' and p_estado in ('confirmada', 'cancelada'))
    or (v_cita.estado = 'confirmada' and p_estado in ('atendida', 'no_asistio', 'cancelada'))
  ) then
    raise exception 'No se puede pasar una cita de % a %', v_cita.estado, p_estado;
  end if;

  update public.citas
  set estado = p_estado,
      motivo_cancelacion = case when p_estado = 'cancelada' then left(nullif(btrim(p_motivo), ''), 200) else motivo_cancelacion end
  where id = p_id;

  perform public.registrar_auditoria('cita_' || p_estado, 'citas', p_id, null);
end;
$$;

revoke execute on function
  horarios_disponibles(uuid, date), crear_paciente(text, text, text, text, date, text, boolean, text),
  crear_cita_panel(uuid, uuid, timestamptz), cambiar_estado_cita(uuid, text, text)
  from public, anon;
grant execute on function
  horarios_disponibles(uuid, date), crear_paciente(text, text, text, text, date, text, boolean, text),
  crear_cita_panel(uuid, uuid, timestamptz), cambiar_estado_cita(uuid, text, text)
  to authenticated;

revoke execute on function
  horarios_web(text, uuid, date), reservar_cita_web(text, text, text, uuid, timestamptz, text)
  from public, anon, authenticated;
grant execute on function
  horarios_web(text, uuid, date), reservar_cita_web(text, text, text, uuid, timestamptz, text)
  to service_role;
