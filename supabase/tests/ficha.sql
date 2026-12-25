-- Pruebas de S4/S5: la ficha y el odontograma solo los abre el clínico; las versiones no cambian.
begin;

do $$
declare
  v_ger uuid := '22222222-2222-2222-2222-222222222222';
  v_rec uuid := '33333333-3333-3333-3333-333333333333';
  v_cli uuid := '44444444-4444-4444-4444-444444444444';
  v_pac uuid;
  v_n bigint;
  v_json jsonb;
begin
  -- Un paciente de prueba (con su consentimiento)
  perform set_config('request.jwt.claims', json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  v_pac := crear_paciente('Ficha Prueba', '593990000100', null, null, null, null, true, 'v0.1-borrador');
  reset role;

  -- 1. Recepción y gerencia no leen ni por función ni por tabla
  foreach v_json in array array['{"sub":"33333333-3333-3333-3333-333333333333","aal":"aal1"}'::jsonb,
                                '{"sub":"22222222-2222-2222-2222-222222222222","aal":"aal2"}'::jsonb] loop
    perform set_config('request.jwt.claims', (v_json || '{"role":"authenticated"}'::jsonb)::text, true);
    set local role authenticated;
    begin
      perform ver_ficha(v_pac);
      assert false, 'un rol no clínico abrió la ficha';
    exception when insufficient_privilege then null;
    end;
    begin
      perform ver_odontograma(v_pac);
      assert false, 'un rol no clínico abrió el odontograma';
    exception when insufficient_privilege then null;
    end;
    begin
      perform 1 from fichas;
      assert false, 'lectura directa de fichas';
    exception when insufficient_privilege then null;
    end;
    reset role;
  end loop;

  -- 2. Clínico con aal1 no entra (falta el segundo factor)
  perform set_config('request.jwt.claims', json_build_object('sub', v_cli, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform ver_ficha(v_pac);
    assert false, 'clínico sin segundo factor abrió la ficha';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 3. Clínico con aal2: guarda ficha, evolución y versiones; cada lectura queda auditada
  perform set_config('request.jwt.claims', json_build_object('sub', v_cli, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  perform guardar_ficha(v_pac, 'Alergia ficticia', 'Antecedente ficticio');
  perform agregar_evolucion(v_pac, 'Control sin novedades (ficticio)');
  v_json := ver_ficha(v_pac);
  assert v_json ->> 'alergias' = 'Alergia ficticia', 'no devuelve la ficha';
  assert jsonb_array_length(v_json -> 'evoluciones') = 1, 'falta la evolución';

  assert guardar_odontograma(v_pac, '[{"pieza":16,"estado":"caries"},{"pieza":36,"estado":"ausente"}]') = 1, 'primera versión';
  assert guardar_odontograma(v_pac, '[{"pieza":16,"estado":"obturado"}]') = 2, 'segunda versión';
  v_json := ver_odontograma(v_pac);
  assert (v_json ->> 'version')::int = 2 and jsonb_array_length(v_json -> 'piezas') = 1, 'la última versión no es la vigente';
  begin
    perform guardar_odontograma(v_pac, '[{"pieza":99,"estado":"caries"}]');
    assert false, 'pieza FDI inválida aceptada';
  exception when check_violation then null;
  end;
  reset role;

  select count(*) into v_n from auditoria where accion = 'ver_ficha' and registro_id = v_pac and usuario_id = v_cli;
  assert v_n = 1, 'la lectura de la ficha no quedó auditada';

  -- 4. Las versiones y evoluciones no se modifican ni se borran (ni siquiera como dueño)
  begin
    update odontograma_piezas set estado = 'sano' where true;
    assert false, 'se editó una versión';
  exception when others then
    assert sqlerrm like 'Este registro no se modifica%' or sqlerrm like '%check%', 'error inesperado: ' || sqlerrm;
  end;
  begin
    delete from odontogramas;
    assert false, 'se borró una versión';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from evoluciones;
    assert false, 'se borró una evolución';
  exception when insufficient_privilege then null;
  end;
end;
$$;

rollback;
select 'ok: ficha';
