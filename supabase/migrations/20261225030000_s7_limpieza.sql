-- S7 · Limpieza programada según los plazos de docs/CUMPLIMIENTO.md §6.
-- La llama una tarea del servidor (service_role). Devuelve solo conteos.
-- Anonimizar deja montos y fechas y quita lo que identifica a la persona.
-- Límite conocido: el texto de las evoluciones clínicas no se puede borrar (son inmodificables);
-- queda ligado a un paciente anonimizado.

create function limpieza_programada() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_intentos int; v_cuotas int; v_contactos int; v_pacientes int;
begin
  -- Contadores de acceso sin bloqueo vigente (7 días) y ventanas de límite (2 días)
  delete from public.intentos_login
  where actualizado_en < now() - interval '7 days' and (bloqueado_hasta is null or bloqueado_hasta < now());
  get diagnostics v_intentos = row_count;

  delete from public.limites_peticiones where ventana_inicio < now() - interval '2 days';
  get diagnostics v_cuotas = row_count;

  -- Contactos del sitio que no se volvieron pacientes: 12 meses
  delete from public.contactos where creado_en < now() - interval '12 months';
  get diagnostics v_contactos = row_count;

  -- Pacientes sin actividad en 24 meses y sin citas futuras: se anonimizan
  with inactivos as (
    select p.id from public.pacientes p
    where not p.anonimizado and p.creado_en < now() - interval '24 months'
      and not exists (select 1 from public.citas c where c.paciente_id = p.id
                      and (c.creado_en >= now() - interval '24 months' or upper(c.periodo) > now()))
      and not exists (select 1 from public.presupuestos r where r.paciente_id = p.id
                      and r.creado_en >= now() - interval '24 months')
  ), borrar_ficha as (
    update public.fichas f set alergias = null, antecedentes = null from inactivos i where f.paciente_id = i.id
  )
  update public.pacientes p
  set nombre = 'Paciente anonimizado', celular = '000000000', correo = null, documento = null,
      fecha_nacimiento = null, representante = null, anonimizado = true
  from inactivos i where p.id = i.id;
  get diagnostics v_pacientes = row_count;

  return jsonb_build_object('intentos', v_intentos, 'cuotas', v_cuotas, 'contactos', v_contactos, 'pacientes', v_pacientes);
end;
$$;
revoke execute on function limpieza_programada() from public, anon, authenticated;
grant execute on function limpieza_programada() to service_role;
