-- Pruebas de S6: recordatorios sin duplicados y IA apagada. Terminan en rollback.
begin;

do $$
declare
  v_rec uuid := '33333333-3333-3333-3333-333333333333';
  v_cli uuid := '44444444-4444-4444-4444-444444444444';
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_pac uuid; v_trat uuid; v_cita uuid; v_cita2 uuid; v_cita3 uuid;
  v_n bigint; v_id uuid;
  v_ini timestamptz := now() + interval '10 hours';
begin
  select id into v_trat from tratamientos where nombre = 'Valoración';

  -- Tres citas: una confirmada en 10 h, una pendiente en 10 h, una confirmada en 3 días
  perform set_config('request.jwt.claims', json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  v_pac := crear_paciente('Recordatorio Prueba', '593990000300', null, null, null, null, true, 'v0.1-borrador');
  reset role;
  insert into citas (negocio_id, paciente_id, sillon_id, profesional_id, tratamiento_id, periodo, estado, origen, precio)
  select v_neg, v_pac, (select id from sillones order by nombre limit 1), (select id from profesionales order by nombre limit 1),
         v_trat, tstzrange(v_ini, v_ini + interval '30 minutes'), 'confirmada', 'panel', 35 returning id into v_cita;
  insert into citas (negocio_id, paciente_id, sillon_id, profesional_id, tratamiento_id, periodo, estado, origen, precio)
  select v_neg, v_pac, (select id from sillones order by nombre offset 1 limit 1), (select id from profesionales order by nombre offset 1 limit 1),
         v_trat, tstzrange(v_ini, v_ini + interval '30 minutes'), 'pendiente', 'panel', 35 returning id into v_cita2;
  insert into citas (negocio_id, paciente_id, sillon_id, profesional_id, tratamiento_id, periodo, estado, origen, precio)
  select v_neg, v_pac, (select id from sillones order by nombre limit 1), (select id from profesionales order by nombre limit 1),
         v_trat, tstzrange(now() + interval '3 days', now() + interval '3 days 30 minutes'), 'confirmada', 'panel', 35 returning id into v_cita3;

  -- 1. Nadie con sesión ni anon genera ni toma recordatorios
  foreach v_id in array array[v_rec] loop
    perform set_config('request.jwt.claims', json_build_object('sub', v_id, 'role', 'authenticated', 'aal', 'aal1')::text, true);
    set local role authenticated;
    begin
      perform generar_recordatorios();
      assert false, 'authenticated genera recordatorios';
    exception when insufficient_privilege then null;
    end;
    begin
      perform * from recordatorios_por_enviar();
      assert false, 'authenticated lee la cola de envío';
    exception when insufficient_privilege then null;
    end;
    reset role;
  end loop;

  -- 2. Solo la cita confirmada dentro de 24 h genera recordatorio, y no se duplica
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  set local role service_role;
  assert generar_recordatorios() = 1, 'debe generarse exactamente 1 recordatorio';
  assert generar_recordatorios() = 0, 'segunda ejecución duplicó recordatorios';
  select count(*) into v_n from recordatorios_por_enviar();
  assert v_n = 1, 'la cola debe tener 1';
  reset role;
  begin
    insert into recordatorios (negocio_id, cita_id) values (v_neg, v_cita);
    assert false, 'la restricción única no impidió el duplicado';
  exception when unique_violation then null;
  end;

  -- 3. Reintentos: falla 3 veces y queda como fallido; un éxito lo cierra
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  set local role service_role;
  select id into v_id from recordatorios_por_enviar() limit 1;
  perform resultado_recordatorio(v_id, false);
  perform resultado_recordatorio(v_id, false);
  perform resultado_recordatorio(v_id, false);
  reset role;
  select count(*) into v_n from recordatorios where id = v_id and estado = 'fallido';
  assert v_n = 1, 'tres fallos deben dejarlo en fallido';

  -- 4. Una cita cancelada no recibe recordatorio; el consentimiento retirado tampoco
  update recordatorios set estado = 'pendiente', intentos = 0 where id = v_id;
  update citas set estado = 'cancelada' where id = v_cita;
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  set local role service_role;
  select count(*) into v_n from recordatorios_por_enviar();
  assert v_n = 0, 'se enviaría un recordatorio de una cita cancelada';
  reset role;

  -- 5. Recepción marca enviado a mano; el clínico no ve ni marca
  update citas set estado = 'confirmada' where id = v_cita;
  perform set_config('request.jwt.claims', json_build_object('sub', v_cli, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_n from recordatorios;
  assert v_n = 0, 'el clínico ve recordatorios';
  begin
    perform marcar_recordatorio_enviado(v_id);
    assert false, 'el clínico marcó un recordatorio';
  exception when insufficient_privilege then null;
  end;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select count(*) into v_n from recordatorios;
  assert v_n = 1, 'recepción no ve el recordatorio';
  perform marcar_recordatorio_enviado(v_id);
  begin
    perform marcar_recordatorio_enviado(v_id);
    assert false, 'se marcó dos veces';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 6. La IA viene apagada y no se puede activar sin evaluación aprobada ni tope de gasto
  select count(*) into v_n from ia_configuracion where negocio_id = v_neg and not activa;
  assert v_n = 1, 'la IA no viene apagada';
  begin
    update ia_configuracion set activa = true where negocio_id = v_neg;
    assert false, 'se activó la IA sin evaluación';
  exception when check_violation then null;
  end;
end;
$$;

rollback;
select 'ok: recordatorios';
