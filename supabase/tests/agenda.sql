-- Pruebas de S3: disponibilidad, citas sin cruce, estados y permisos. Terminan en rollback.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_ger uuid := '22222222-2222-2222-2222-222222222222';
  v_rec uuid := '33333333-3333-3333-3333-333333333333';
  v_cli uuid := '44444444-4444-4444-4444-444444444444';
  v_trat uuid;
  v_lunes date := current_date + 7 + ((1 - extract(dow from current_date)::int + 7) % 7);
  v_ini timestamptz;
  v_n bigint;
  v_c1 uuid; v_c2 uuid; v_c3 uuid; v_c4 uuid;
  v_pac uuid;
begin
  select id into v_trat from tratamientos where nombre = 'Valoración';  -- 30 min
  v_ini := (v_lunes + time '09:00') at time zone 'America/Guayaquil';

  -- 1. El sitio (service_role) ve horas libres; anon y authenticated no llaman la función
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  begin
    perform * from horarios_web('alveo-demo', v_trat, v_lunes);
    assert false, 'anon consulta horarios_web';
  exception when insufficient_privilege then null;
  end;
  reset role;

  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  set local role service_role;
  select count(*) into v_n from horarios_web('alveo-demo', v_trat, v_lunes);
  assert v_n = 18, 'lunes 9 a 18 con 30 min deben ser 18 horas, hay ' || v_n;
  -- domingo: cerrado
  select count(*) into v_n from horarios_web('alveo-demo', v_trat, v_lunes + 6);
  assert v_n = 0, 'domingo debería estar cerrado';

  -- 2. Tres personas piden la misma hora: hay 3 sillones pero solo 2 profesionales -> entran 2
  v_c1 := reservar_cita_web('alveo-demo', 'Ana Prueba', '593990000001', v_trat, v_ini, 'v0.1-borrador');
  v_c2 := reservar_cita_web('alveo-demo', 'Beto Prueba', '593990000002', v_trat, v_ini, 'v0.1-borrador');
  v_c3 := reservar_cita_web('alveo-demo', 'Carla Prueba', '593990000003', v_trat, v_ini, 'v0.1-borrador');
  assert v_c1 is not null and v_c2 is not null, 'las dos primeras reservas deben entrar';
  assert v_c3 is null, 'la tercera reserva de la misma hora no debe entrar';
  select count(*) into v_n from horarios_web('alveo-demo', v_trat, v_lunes);
  assert v_n = 17, 'la hora ocupada no debe seguir ofreciéndose';
  reset role;

  -- 3. La base rechaza el cruce aunque se salte la función (sillón y profesional)
  begin
    insert into citas (negocio_id, paciente_id, sillon_id, profesional_id, tratamiento_id, periodo, origen, precio)
    select negocio_id, paciente_id, sillon_id, (select id from profesionales where id <> c.profesional_id limit 1),
           tratamiento_id, tstzrange(v_ini + interval '10 minutes', v_ini + interval '40 minutes'), 'panel', 1
    from citas c where id = v_c1;
    assert false, 'dos citas en el mismo sillón';
  exception when exclusion_violation then null;
  end;
  begin
    insert into citas (negocio_id, paciente_id, sillon_id, profesional_id, tratamiento_id, periodo, origen, precio)
    select negocio_id, paciente_id, (select id from sillones where id <> c.sillon_id limit 1), profesional_id,
           tratamiento_id, tstzrange(v_ini, v_ini + interval '30 minutes'), 'panel', 1
    from citas c where id = v_c1;
    assert false, 'dos citas con el mismo profesional';
  exception when exclusion_violation then null;
  end;

  -- 4. Citas pegadas (una termina cuando empieza la otra) sí se permiten
  perform set_config('request.jwt.claims', json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select id into v_pac from pacientes where nombre = 'Ana Prueba';
  v_c4 := crear_cita_panel(v_pac, v_trat, v_ini + interval '30 minutes');
  assert v_c4 is not null, 'una cita contigua debe entrar';
  begin
    perform crear_cita_panel(v_pac, v_trat, v_ini);
    assert false, 'se creó una cita sin espacio libre';
  exception when others then
    assert sqlerrm like 'Ese horario ya no está disponible%', 'error inesperado: ' || sqlerrm;
  end;

  -- 5. Cancelar libera el horario
  perform cambiar_estado_cita(v_c1, 'cancelada', 'prueba');
  reset role;
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  set local role service_role;
  select count(*) into v_n from horarios_web('alveo-demo', v_trat, v_lunes) where inicio = v_ini;
  assert v_n = 1, 'cancelar no liberó la hora';
  reset role;

  -- 6. Estados: no se salta pendiente -> atendida
  perform set_config('request.jwt.claims', json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform cambiar_estado_cita(v_c2, 'atendida');
    assert false, 'pendiente pasó directo a atendida';
  exception when others then
    assert sqlerrm like 'No se puede pasar%', 'error inesperado: ' || sqlerrm;
  end;
  perform cambiar_estado_cita(v_c2, 'confirmada');
  -- recepción no cierra la atención clínica... pero sí puede marcar inasistencia
  perform cambiar_estado_cita(v_c2, 'no_asistio');
  begin
    perform cambiar_estado_cita(v_c2, 'confirmada');
    assert false, 'una cita cerrada volvió a abrirse';
  exception when others then
    assert sqlerrm like 'No se puede pasar%', 'error inesperado: ' || sqlerrm;
  end;

  -- 7. Pacientes: exige consentimiento y representante para menores
  begin
    perform crear_paciente('Sin Permiso', '593990000009', null, null, null, null, false, 'v0.1-borrador');
    assert false, 'paciente sin consentimiento';
  exception when others then
    assert sqlerrm like 'Falta el consentimiento%', 'error inesperado: ' || sqlerrm;
  end;
  begin
    perform crear_paciente('Menor Prueba', '593990000009', null, null, (current_date - interval '8 years')::date, null, true, 'v0.1-borrador');
    assert false, 'menor sin representante';
  exception when others then
    assert sqlerrm like 'Un menor de edad%', 'error inesperado: ' || sqlerrm;
  end;
  perform crear_paciente('Menor Prueba', '593990000009', null, null, (current_date - interval '8 years')::date, 'Madre Prueba', true, 'v0.1-borrador');
  begin
    insert into pacientes (negocio_id, nombre, celular, consentimiento_id)
    select negocio_id, 'Directo', '593990000008', consentimiento_id from pacientes limit 1;
    assert false, 'recepción inserta pacientes directo';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 8. El clínico (aal2) solo ve y cierra sus propias citas
  perform set_config('request.jwt.claims', json_build_object('sub', v_cli, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_n from citas;
  assert v_n between 1 and 2, 'el clínico debe ver solo las citas de su profesional, ve ' || v_n;
  begin
    perform horarios_disponibles(v_trat, v_lunes);
    assert false, 'el clínico consulta horarios del panel';
  exception when insufficient_privilege then null;
  end;
  begin
    perform cambiar_estado_cita(v_c2, 'confirmada');
    assert false, 'el clínico confirma citas';
  exception when others then
    assert sqlerrm like 'Sin permiso%' or sqlerrm like 'No se puede%', 'error inesperado: ' || sqlerrm;
  end;
  reset role;

  -- 9. Una sesión sin perfil (otro negocio o sin negocio) no ve nada
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_n from citas;
  assert v_n = 0, 'un usuario sin negocio ve citas';
  select count(*) into v_n from pacientes;
  assert v_n = 0, 'un usuario sin negocio ve pacientes';
  reset role;

  -- 10. Límite: el mismo celular no reserva más de 3 veces por hora
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  set local role service_role;
  perform reservar_cita_web('alveo-demo', 'Dani Prueba', '593990000077', v_trat, v_ini + interval '2 hours', 'v0.1-borrador');
  perform reservar_cita_web('alveo-demo', 'Dani Prueba', '593990000077', v_trat, v_ini + interval '3 hours', 'v0.1-borrador');
  perform reservar_cita_web('alveo-demo', 'Dani Prueba', '593990000077', v_trat, v_ini + interval '4 hours', 'v0.1-borrador');
  assert reservar_cita_web('alveo-demo', 'Dani Prueba', '593990000077', v_trat, v_ini + interval '5 hours', 'v0.1-borrador') is null,
    'la cuarta reserva del mismo celular debe rechazarse';
  reset role;
end;
$$;

rollback;
select 'ok: agenda';
