-- S4 · Ficha clínica (DEMO, solo datos ficticios, D-15) y S5 · Odontograma versionado.
-- Son datos de salud: solo el rol clínico los lee, solo por funciones y cada lectura queda en la auditoría.
-- Las tablas no tienen política de lectura: ni por la API ni con SQL directo de un usuario.

create table fichas (
  paciente_id uuid primary key,
  negocio_id uuid not null,
  alergias text check (alergias is null or length(alergias) <= 500),
  antecedentes text check (antecedentes is null or length(antecedentes) <= 1000),
  actualizado_por uuid,
  actualizado_en timestamptz not null default now(),
  foreign key (paciente_id, negocio_id) references pacientes (id, negocio_id)
);

create table evoluciones (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  paciente_id uuid not null,
  nota text not null check (length(btrim(nota)) between 1 and 1000),
  creado_por uuid not null,
  creado_en timestamptz not null default now(),
  foreign key (paciente_id, negocio_id) references pacientes (id, negocio_id)
);
create index evoluciones_paciente_idx on evoluciones (paciente_id, creado_en desc);

create table odontogramas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  paciente_id uuid not null,
  version int not null check (version >= 1),
  creado_por uuid not null,
  creado_en timestamptz not null default now(),
  unique (paciente_id, version),
  unique (id, negocio_id),
  foreign key (paciente_id, negocio_id) references pacientes (id, negocio_id)
);

create table odontograma_piezas (
  odontograma_id uuid not null references odontogramas (id),
  -- Notación FDI: cuadrante 1-4 y diente 1-8 (permanentes)
  pieza smallint not null check (pieza between 11 and 48 and pieza % 10 between 1 and 8),
  estado text not null check (estado in ('caries', 'obturado', 'ausente', 'corona', 'endodoncia', 'implante')),
  primary key (odontograma_id, pieza)
);

alter table fichas enable row level security;
alter table evoluciones enable row level security;
alter table odontogramas enable row level security;
alter table odontograma_piezas enable row level security;
revoke all on fichas, evoluciones, odontogramas, odontograma_piezas from anon, authenticated;

-- Las versiones y las evoluciones no se editan ni se borran
create function historia_intocable() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Este registro no se modifica ni se borra' using errcode = '42501';
end;
$$;
create trigger evoluciones_sin_cambios before update or delete on evoluciones
  for each row execute function historia_intocable();
create trigger odontogramas_sin_cambios before update or delete on odontogramas
  for each row execute function historia_intocable();
create trigger piezas_sin_cambios before update or delete on odontograma_piezas
  for each row execute function historia_intocable();

-- Quien consulta debe ser clínico con 2FA (mi_rol ya lo exige) y el paciente debe ser de su negocio
create function clinico_de_paciente(p_paciente uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() <> 'clinico' then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if not exists (select 1 from public.pacientes where id = p_paciente and negocio_id = v_negocio and not anonimizado) then
    raise exception 'Paciente no encontrado' using errcode = '42501';
  end if;
  return v_negocio;
end;
$$;
revoke execute on function clinico_de_paciente(uuid) from public, anon, authenticated;

-- Lectura de la ficha: queda registrado quién la abrió
create function ver_ficha(p_paciente uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_negocio uuid := public.clinico_de_paciente(p_paciente);
begin
  perform public.registrar_auditoria('ver_ficha', 'fichas', p_paciente, null);
  return jsonb_build_object(
    'alergias', (select alergias from public.fichas where paciente_id = p_paciente),
    'antecedentes', (select antecedentes from public.fichas where paciente_id = p_paciente),
    'evoluciones', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'nota', e.nota, 'creado_en', e.creado_en) order by e.creado_en desc)
      from (select * from public.evoluciones where paciente_id = p_paciente and negocio_id = v_negocio
            order by creado_en desc limit 50) e), '[]'::jsonb)
  );
end;
$$;

create function guardar_ficha(p_paciente uuid, p_alergias text, p_antecedentes text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_negocio uuid := public.clinico_de_paciente(p_paciente);
begin
  insert into public.fichas (paciente_id, negocio_id, alergias, antecedentes, actualizado_por)
  values (p_paciente, v_negocio, nullif(btrim(p_alergias), ''), nullif(btrim(p_antecedentes), ''), (select auth.uid()))
  on conflict (paciente_id) do update
    set alergias = excluded.alergias, antecedentes = excluded.antecedentes,
        actualizado_por = excluded.actualizado_por, actualizado_en = now();
  perform public.registrar_auditoria('guardar_ficha', 'fichas', p_paciente, null);
end;
$$;

create function agregar_evolucion(p_paciente uuid, p_nota text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_negocio uuid := public.clinico_de_paciente(p_paciente); v_id uuid;
begin
  insert into public.evoluciones (negocio_id, paciente_id, nota, creado_por)
  values (v_negocio, p_paciente, p_nota, (select auth.uid())) returning id into v_id;
  perform public.registrar_auditoria('agregar_evolucion', 'evoluciones', v_id, null);
  return v_id;
end;
$$;

-- Odontograma: cada guardado crea una versión nueva con el estado completo (solo hallazgos).
-- p_piezas: [{"pieza":16,"estado":"caries"}, ...]. Las versiones anteriores no cambian.
create function guardar_odontograma(p_paciente uuid, p_piezas jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.clinico_de_paciente(p_paciente);
  v_version int;
  v_id uuid;
begin
  if jsonb_typeof(p_piezas) <> 'array' or jsonb_array_length(p_piezas) > 32 then
    raise exception 'Piezas no válidas';
  end if;
  -- Evita dos versiones simultáneas del mismo paciente
  perform pg_advisory_xact_lock(hashtextextended(p_paciente::text, 0));
  select coalesce(max(version), 0) + 1 into v_version from public.odontogramas where paciente_id = p_paciente;

  insert into public.odontogramas (negocio_id, paciente_id, version, creado_por)
  values (v_negocio, p_paciente, v_version, (select auth.uid())) returning id into v_id;

  insert into public.odontograma_piezas (odontograma_id, pieza, estado)
  select v_id, (x ->> 'pieza')::smallint, x ->> 'estado' from jsonb_array_elements(p_piezas) x;

  perform public.registrar_auditoria('guardar_odontograma', 'odontogramas', v_id, null);
  return v_version;
end;
$$;

create function ver_odontograma(p_paciente uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_negocio uuid := public.clinico_de_paciente(p_paciente);
begin
  perform public.registrar_auditoria('ver_odontograma', 'odontogramas', p_paciente, null);
  return coalesce((
    select jsonb_build_object(
      'version', o.version, 'creado_en', o.creado_en,
      'piezas', coalesce((select jsonb_agg(jsonb_build_object('pieza', p.pieza, 'estado', p.estado) order by p.pieza)
                          from public.odontograma_piezas p where p.odontograma_id = o.id), '[]'::jsonb),
      'versiones', (select jsonb_agg(v.version order by v.version desc) from public.odontogramas v where v.paciente_id = p_paciente))
    from public.odontogramas o
    where o.paciente_id = p_paciente and o.negocio_id = v_negocio
    order by o.version desc limit 1), jsonb_build_object('version', 0, 'piezas', '[]'::jsonb, 'versiones', '[]'::jsonb));
end;
$$;

revoke execute on function
  ver_ficha(uuid), guardar_ficha(uuid, text, text), agregar_evolucion(uuid, text),
  guardar_odontograma(uuid, jsonb), ver_odontograma(uuid)
  from public, anon;
grant execute on function
  ver_ficha(uuid), guardar_ficha(uuid, text, text), agregar_evolucion(uuid, text),
  guardar_odontograma(uuid, jsonb), ver_odontograma(uuid)
  to authenticated;
