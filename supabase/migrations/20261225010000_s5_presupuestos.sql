-- S5 · Presupuestos y abonos.
-- El precio se copia del tarifario al crear el presupuesto: un cambio de tarifa no altera lo ya ofrecido.
-- Los presupuestos no llevan datos clínicos (ni piezas ni diagnósticos): los puede leer recepción.

create table presupuestos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  paciente_id uuid not null,
  estado text not null default 'abierto' check (estado in ('abierto', 'aceptado', 'rechazado')),
  total numeric(10,2) not null check (total >= 0),
  abonado numeric(10,2) not null default 0 check (abonado >= 0),
  vigente_hasta date not null,
  creado_por uuid not null,
  creado_en timestamptz not null default now(),
  check (abonado <= total),
  unique (id, negocio_id),
  foreign key (paciente_id, negocio_id) references pacientes (id, negocio_id)
);
create index presupuestos_negocio_idx on presupuestos (negocio_id, creado_en desc);

create table presupuesto_items (
  id uuid primary key default gen_random_uuid(),
  presupuesto_id uuid not null,
  negocio_id uuid not null,
  tratamiento_id uuid not null,
  descripcion text not null,
  cantidad int not null check (cantidad between 1 and 32),
  precio numeric(10,2) not null check (precio >= 0),
  foreign key (presupuesto_id, negocio_id) references presupuestos (id, negocio_id),
  foreign key (tratamiento_id, negocio_id) references tratamientos (id, negocio_id)
);
create index presupuesto_items_idx on presupuesto_items (presupuesto_id);

create table abonos (
  id uuid primary key default gen_random_uuid(),
  presupuesto_id uuid not null,
  negocio_id uuid not null,
  monto numeric(10,2) not null check (monto > 0),
  metodo text not null check (metodo in ('efectivo', 'transferencia', 'tarjeta')),
  creado_por uuid not null,
  creado_en timestamptz not null default now(),
  foreign key (presupuesto_id, negocio_id) references presupuestos (id, negocio_id)
);
create index abonos_idx on abonos (presupuesto_id, creado_en);

create trigger items_sin_cambios before update or delete on presupuesto_items
  for each row execute function historia_intocable();
create trigger abonos_sin_cambios before update or delete on abonos
  for each row execute function historia_intocable();

alter table presupuestos enable row level security;
alter table presupuesto_items enable row level security;
alter table abonos enable row level security;

create policy presupuestos_lectura on presupuestos for select to authenticated
  using (negocio_id = (select mi_negocio()));
create policy items_lectura on presupuesto_items for select to authenticated
  using (negocio_id = (select mi_negocio()));
create policy abonos_lectura on abonos for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('recepcion', 'gerencia'));

revoke insert, update, delete on presupuestos, presupuesto_items, abonos from anon, authenticated;
revoke all on presupuestos, presupuesto_items, abonos from anon;

-- Crea el presupuesto con los precios vigentes. p_items: [{"tratamiento_id": "...", "cantidad": 2}]
create function crear_presupuesto(p_paciente uuid, p_items jsonb, p_dias int default 30) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_id uuid := gen_random_uuid();
  v_total numeric;
begin
  if v_negocio is null or public.mi_rol() not in ('clinico', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if not exists (select 1 from public.pacientes where id = p_paciente and negocio_id = v_negocio and not anonimizado) then
    raise exception 'Paciente no encontrado' using errcode = '42501';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'El presupuesto necesita entre 1 y 20 conceptos';
  end if;
  if p_dias not between 1 and 90 then
    raise exception 'La vigencia debe estar entre 1 y 90 días';
  end if;

  if exists (
    select 1 from jsonb_to_recordset(p_items) as i(tratamiento_id uuid, cantidad int)
    left join public.tratamientos t on t.id = i.tratamiento_id and t.negocio_id = v_negocio and t.activo
    where t.id is null
  ) then
    raise exception 'Tratamiento no encontrado' using errcode = '42501';
  end if;

  select sum(t.precio * i.cantidad) into v_total
  from jsonb_to_recordset(p_items) as i(tratamiento_id uuid, cantidad int)
  join public.tratamientos t on t.id = i.tratamiento_id;

  insert into public.presupuestos (id, negocio_id, paciente_id, total, vigente_hasta, creado_por)
  values (v_id, v_negocio, p_paciente, v_total, current_date + p_dias, (select auth.uid()));

  insert into public.presupuesto_items (presupuesto_id, negocio_id, tratamiento_id, descripcion, cantidad, precio)
  select v_id, v_negocio, t.id, t.nombre, i.cantidad, t.precio
  from jsonb_to_recordset(p_items) as i(tratamiento_id uuid, cantidad int)
  join public.tratamientos t on t.id = i.tratamiento_id;

  perform public.registrar_auditoria('crear_presupuesto', 'presupuestos', v_id, null);
  return v_id;
end;
$$;

-- Aceptar o rechazar: solo mientras esté abierto y vigente
create function responder_presupuesto(p_id uuid, p_acepta boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v public.presupuestos%rowtype;
begin
  if v_negocio is null or public.mi_rol() not in ('recepcion', 'clinico', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  select * into v from public.presupuestos where id = p_id and negocio_id = v_negocio for update;
  if not found then
    raise exception 'Presupuesto no encontrado' using errcode = '42501';
  end if;
  if v.estado <> 'abierto' then
    raise exception 'Este presupuesto ya fue respondido';
  end if;
  if p_acepta and v.vigente_hasta < current_date then
    raise exception 'Este presupuesto está vencido';
  end if;
  update public.presupuestos set estado = case when p_acepta then 'aceptado' else 'rechazado' end where id = p_id;
  perform public.registrar_auditoria(case when p_acepta then 'aceptar_presupuesto' else 'rechazar_presupuesto' end, 'presupuestos', p_id, null);
end;
$$;

-- Abonos: solo sobre presupuestos aceptados y sin pasar del total
create function registrar_abono(p_id uuid, p_monto numeric, p_metodo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v public.presupuestos%rowtype;
  v_abono uuid;
begin
  if v_negocio is null or public.mi_rol() not in ('recepcion', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  select * into v from public.presupuestos where id = p_id and negocio_id = v_negocio for update;
  if not found then
    raise exception 'Presupuesto no encontrado' using errcode = '42501';
  end if;
  if v.estado <> 'aceptado' then
    raise exception 'Solo se abona a un presupuesto aceptado';
  end if;
  if p_monto is null or p_monto <= 0 then
    raise exception 'El monto debe ser mayor que cero';
  end if;
  if v.abonado + p_monto > v.total then
    raise exception 'El abono supera el saldo pendiente';
  end if;
  insert into public.abonos (presupuesto_id, negocio_id, monto, metodo, creado_por)
  values (p_id, v_negocio, p_monto, p_metodo, (select auth.uid())) returning id into v_abono;
  update public.presupuestos set abonado = abonado + p_monto where id = p_id;
  perform public.registrar_auditoria('registrar_abono', 'abonos', v_abono, null);
  return v_abono;
end;
$$;

revoke execute on function crear_presupuesto(uuid, jsonb, int), responder_presupuesto(uuid, boolean),
  registrar_abono(uuid, numeric, text) from public, anon;
grant execute on function crear_presupuesto(uuid, jsonb, int), responder_presupuesto(uuid, boolean),
  registrar_abono(uuid, numeric, text) to authenticated;
