-- S6 · Recordatorios 24 h antes y configuración de IA (apagada).
-- La cola evita duplicados con una restricción única por cita y tipo; el envío lo hace un proceso
-- del servidor (service_role) o la clínica a mano desde el panel.

create table recordatorios (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null,
  cita_id uuid not null,
  tipo text not null default '24h' check (tipo in ('24h')),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'enviado', 'fallido')),
  canal text check (canal in ('manual', 'whatsapp')),
  intentos int not null default 0 check (intentos >= 0),
  creado_en timestamptz not null default now(),
  enviado_en timestamptz,
  unique (cita_id, tipo),
  foreign key (cita_id) references citas (id),
  foreign key (negocio_id) references negocios (id)
);
create index recordatorios_pendientes_idx on recordatorios (negocio_id, estado);

alter table recordatorios enable row level security;
create policy recordatorios_lectura on recordatorios for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('recepcion', 'gerencia'));
revoke insert, update, delete on recordatorios from anon, authenticated;
revoke all on recordatorios from anon;

-- Genera los recordatorios de las citas confirmadas que empiezan en las próximas 24 h.
-- Solo si la persona tiene consentimiento vigente. Se puede llamar cada hora: no duplica.
create function generar_recordatorios() returns int
language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  with nuevos as (
    insert into public.recordatorios (negocio_id, cita_id)
    select c.negocio_id, c.id
    from public.citas c
    join public.pacientes p on p.id = c.paciente_id and p.negocio_id = c.negocio_id
    join public.consentimientos k on k.id = p.consentimiento_id and k.retirado_en is null
    where c.estado = 'confirmada' and not p.anonimizado
      and lower(c.periodo) > now() and lower(c.periodo) <= now() + interval '24 hours'
    on conflict (cita_id, tipo) do nothing
    returning 1
  )
  select count(*) into v_n from nuevos;
  return v_n;
end;
$$;

-- Datos que necesita quien envía. Solo servidor. No devuelve más que lo del mensaje.
create function recordatorios_por_enviar(p_limite int default 50)
returns table (id uuid, celular text, paciente text, inicio timestamptz, clinica text, intentos int)
language sql stable security definer set search_path = '' as $$
  select r.id, p.celular, split_part(p.nombre, ' ', 1), lower(c.periodo), n.nombre, r.intentos
  from public.recordatorios r
  join public.citas c on c.id = r.cita_id
  join public.pacientes p on p.id = c.paciente_id
  join public.negocios n on n.id = r.negocio_id
  where r.estado = 'pendiente' and c.estado = 'confirmada' and lower(c.periodo) > now() and r.intentos < 3
  order by lower(c.periodo)
  limit least(greatest(p_limite, 1), 200)
$$;

create function resultado_recordatorio(p_id uuid, p_ok boolean) returns void
language sql security definer set search_path = '' as $$
  update public.recordatorios
  set intentos = intentos + 1,
      estado = case when p_ok then 'enviado' when intentos + 1 >= 3 then 'fallido' else 'pendiente' end,
      canal = case when p_ok then 'whatsapp' else canal end,
      enviado_en = case when p_ok then now() else enviado_en end
  where id = p_id and estado = 'pendiente'
$$;

-- La clínica lo envía a mano (enlace de WhatsApp) y lo marca
create function marcar_recordatorio_enviado(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() not in ('recepcion', 'gerencia') then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  update public.recordatorios set estado = 'enviado', canal = 'manual', enviado_en = now()
  where id = p_id and negocio_id = v_negocio and estado = 'pendiente';
  if not found then
    raise exception 'Recordatorio no encontrado' using errcode = '42501';
  end if;
  perform public.registrar_auditoria('recordatorio_enviado', 'recordatorios', p_id, null);
end;
$$;

revoke execute on function generar_recordatorios(), recordatorios_por_enviar(int), resultado_recordatorio(uuid, boolean)
  from public, anon, authenticated;
grant execute on function generar_recordatorios(), recordatorios_por_enviar(int), resultado_recordatorio(uuid, boolean)
  to service_role;
revoke execute on function marcar_recordatorio_enviado(uuid) from public, anon;
grant execute on function marcar_recordatorio_enviado(uuid) to authenticated;

-- ============================================================
-- IA apagada por defecto; no se activa sin evaluación aprobada (docs/IA.md)
-- ============================================================
create table ia_configuracion (
  negocio_id uuid primary key references negocios(id),
  activa boolean not null default false,
  evaluacion_aprobada boolean not null default false,
  tope_mensual_usd numeric(8,2) not null default 0 check (tope_mensual_usd >= 0),
  check (not activa or (evaluacion_aprobada and tope_mensual_usd > 0))
);
alter table ia_configuracion enable row level security;
create policy ia_lectura on ia_configuracion for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) = 'gerencia');
revoke insert, update, delete on ia_configuracion from anon, authenticated;
revoke all on ia_configuracion from anon;
insert into ia_configuracion (negocio_id) select id from negocios on conflict do nothing;

-- Todo negocio nuevo nace con la IA apagada
create function crear_ia_configuracion() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.ia_configuracion (negocio_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
create trigger negocios_ia_configuracion after insert on negocios
  for each row execute function crear_ia_configuracion();
revoke execute on function crear_ia_configuracion() from public, anon, authenticated;
