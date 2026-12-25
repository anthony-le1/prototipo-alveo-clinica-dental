-- Pruebas de S7: la limpieza respeta los plazos. Terminan en rollback.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_cons uuid; v_viejo uuid; v_activo uuid; v_con_cita uuid; v_r jsonb; v_n bigint;
begin
  insert into consentimientos (negocio_id, titular_tipo, titular_id, finalidad, version_politica, canal)
  values (v_neg, 'paciente', gen_random_uuid(), 'prueba', 'v0.1-borrador', 'presencial') returning id into v_cons;

  -- Pacientes: uno viejo sin actividad, uno reciente, uno viejo con cita futura
  insert into pacientes (negocio_id, nombre, celular, correo, consentimiento_id, creado_en)
  values (v_neg, 'Viejo Inactivo', '593990000401', 'a@b.test', v_cons, now() - interval '30 months') returning id into v_viejo;
  insert into pacientes (negocio_id, nombre, celular, consentimiento_id) values (v_neg, 'Reciente', '593990000402', v_cons) returning id into v_activo;
  insert into pacientes (negocio_id, nombre, celular, consentimiento_id, creado_en)
  values (v_neg, 'Viejo Con Cita', '593990000403', v_cons, now() - interval '30 months') returning id into v_con_cita;
  insert into citas (negocio_id, paciente_id, sillon_id, profesional_id, tratamiento_id, periodo, origen, precio)
  select v_neg, v_con_cita, (select id from sillones limit 1), (select id from profesionales limit 1), (select id from tratamientos limit 1),
         tstzrange(now() + interval '2 days', now() + interval '2 days 30 minutes'), 'panel', 1;

  -- Contactos: uno de 13 meses y uno reciente
  insert into contactos (negocio_id, nombre, celular, consentimiento_id, creado_en) values
    (v_neg, 'Contacto Viejo', '593990000404', v_cons, now() - interval '13 months'),
    (v_neg, 'Contacto Nuevo', '593990000405', v_cons, now());

  -- Contadores: uno vencido, uno vigente, uno bloqueado
  insert into intentos_login (correo, intentos, actualizado_en) values ('viejo@x.test', 1, now() - interval '8 days');
  insert into intentos_login (correo, intentos, actualizado_en) values ('nuevo@x.test', 1, now());
  insert into intentos_login (correo, intentos, bloqueado_hasta, actualizado_en)
  values ('bloqueado@x.test', 3, now() + interval '10 minutes', now() - interval '8 days');
  insert into limites_peticiones (clave, ventana_inicio, conteo) values ('k', now() - interval '3 days', 1);

  -- Solo service_role la ejecuta
  perform set_config('request.jwt.claims', '{"role":"authenticated","sub":"33333333-3333-3333-3333-333333333333"}', true);
  set local role authenticated;
  begin
    perform limpieza_programada();
    assert false, 'authenticated ejecutó la limpieza';
  exception when insufficient_privilege then null;
  end;
  reset role;

  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  set local role service_role;
  v_r := limpieza_programada();
  reset role;

  assert (v_r ->> 'pacientes')::int = 1, 'debe anonimizar solo al paciente inactivo: ' || v_r;
  assert (v_r ->> 'contactos')::int = 1, 'debe borrar solo el contacto viejo: ' || v_r;
  assert (v_r ->> 'intentos')::int = 1, 'debe borrar solo el contador vencido sin bloqueo: ' || v_r;
  assert (v_r ->> 'cuotas')::int >= 1, 'debe borrar la ventana vieja';

  select count(*) into v_n from pacientes where id = v_viejo and anonimizado and celular = '000000000' and correo is null and nombre = 'Paciente anonimizado';
  assert v_n = 1, 'el paciente inactivo no quedó anonimizado';
  select count(*) into v_n from pacientes where id in (v_activo, v_con_cita) and not anonimizado;
  assert v_n = 2, 'se anonimizó a quien tiene actividad o cita futura';
  assert (select count(*) from intentos_login where correo = 'bloqueado@x.test') = 1, 'se borró un bloqueo vigente';
  assert (select count(*) from contactos where nombre = 'Contacto Nuevo') = 1, 'se borró un contacto reciente';

  -- Segunda ejecución: no hay nada más que hacer
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  set local role service_role;
  v_r := limpieza_programada();
  reset role;
  assert (v_r ->> 'pacientes')::int = 0 and (v_r ->> 'contactos')::int = 0, 'la limpieza no es idempotente';
end;
$$;

rollback;
select 'ok: limpieza';
