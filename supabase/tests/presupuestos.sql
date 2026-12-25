-- Pruebas de S5: presupuestos, precios congelados y abonos. Terminan en rollback.
begin;

do $$
declare
  v_ger uuid := '22222222-2222-2222-2222-222222222222';
  v_rec uuid := '33333333-3333-3333-3333-333333333333';
  v_cli uuid := '44444444-4444-4444-4444-444444444444';
  v_pac uuid;
  v_t1 uuid; v_t2 uuid;
  v_pre uuid;
  v_n numeric;
begin
  select id into v_t1 from tratamientos where nombre = 'Limpieza';  -- 45
  select id into v_t2 from tratamientos where nombre = 'Resina';    -- 60

  perform set_config('request.jwt.claims', json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  v_pac := crear_paciente('Presupuesto Prueba', '593990000200', null, null, null, null, true, 'v0.1-borrador');
  -- 1. Recepción no crea presupuestos
  begin
    perform crear_presupuesto(v_pac, jsonb_build_array(jsonb_build_object('tratamiento_id', v_t1, 'cantidad', 1)));
    assert false, 'recepción creó un presupuesto';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 2. El clínico lo crea; el total usa los precios vigentes
  perform set_config('request.jwt.claims', json_build_object('sub', v_cli, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  v_pre := crear_presupuesto(v_pac, jsonb_build_array(
    jsonb_build_object('tratamiento_id', v_t1, 'cantidad', 2), jsonb_build_object('tratamiento_id', v_t2, 'cantidad', 1)));
  select total into v_n from presupuestos where id = v_pre;
  assert v_n = 150, 'total esperado 150, hay ' || v_n;
  begin
    perform crear_presupuesto(v_pac, '[]');
    assert false, 'presupuesto vacío aceptado';
  exception when others then
    assert sqlerrm like 'El presupuesto necesita%', 'error inesperado: ' || sqlerrm;
  end;
  begin
    perform crear_presupuesto(v_pac, jsonb_build_array(jsonb_build_object('tratamiento_id', gen_random_uuid(), 'cantidad', 1)));
    assert false, 'tratamiento ajeno aceptado';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 3. Cambiar la tarifa no altera el presupuesto ya hecho
  update tratamientos set precio = 999 where id = v_t1;
  select total into v_n from presupuestos where id = v_pre;
  assert v_n = 150, 'el total cambió al subir la tarifa';
  update tratamientos set precio = 45 where id = v_t1;

  -- 4. Recepción: no abona a un presupuesto abierto; acepta; abona; no pasa del saldo
  perform set_config('request.jwt.claims', json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform registrar_abono(v_pre, 10, 'efectivo');
    assert false, 'abono a un presupuesto abierto';
  exception when others then
    assert sqlerrm like 'Solo se abona%', 'error inesperado: ' || sqlerrm;
  end;
  perform responder_presupuesto(v_pre, true);
  begin
    perform responder_presupuesto(v_pre, false);
    assert false, 'se respondió dos veces';
  exception when others then
    assert sqlerrm like 'Este presupuesto ya fue respondido%', 'error inesperado: ' || sqlerrm;
  end;
  perform registrar_abono(v_pre, 100, 'efectivo');
  begin
    perform registrar_abono(v_pre, 60, 'tarjeta');
    assert false, 'abono mayor al saldo';
  exception when others then
    assert sqlerrm like 'El abono supera%', 'error inesperado: ' || sqlerrm;
  end;
  begin
    perform registrar_abono(v_pre, 0, 'efectivo');
    assert false, 'abono de cero';
  exception when others then
    assert sqlerrm like 'El monto debe%', 'error inesperado: ' || sqlerrm;
  end;
  perform registrar_abono(v_pre, 50, 'transferencia');
  select abonado into v_n from presupuestos where id = v_pre;
  assert v_n = 150, 'saldo final incorrecto';
  begin
    update presupuestos set abonado = 0;
    assert false, 'recepción editó el saldo directo';
  exception when insufficient_privilege then null;
  end;
  -- recepción lee los abonos; el clínico no
  select count(*) into v_n from abonos;
  assert v_n = 2, 'recepción no ve los abonos';
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_cli, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_n from abonos;
  assert v_n = 0, 'el clínico ve los abonos';
  reset role;

  -- 5. Los abonos no se borran ni se editan
  begin
    delete from abonos;
    assert false, 'se borró un abono';
  exception when others then
    assert sqlerrm like 'Este registro no se modifica%', 'error inesperado: ' || sqlerrm;
  end;

  -- 6. Un presupuesto vencido no se acepta
  perform set_config('request.jwt.claims', json_build_object('sub', v_cli, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  v_pre := crear_presupuesto(v_pac, jsonb_build_array(jsonb_build_object('tratamiento_id', v_t1, 'cantidad', 1)));
  reset role;
  update presupuestos set vigente_hasta = current_date - 1 where id = v_pre;
  perform set_config('request.jwt.claims', json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform responder_presupuesto(v_pre, true);
    assert false, 'se aceptó un presupuesto vencido';
  exception when others then
    assert sqlerrm like 'Este presupuesto está vencido%', 'error inesperado: ' || sqlerrm;
  end;
  reset role;
end;
$$;

rollback;
select 'ok: presupuestos';
