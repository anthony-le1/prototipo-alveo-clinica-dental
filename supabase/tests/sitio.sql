-- Pruebas de S2: vistas públicas, tarifario y solicitudes de contacto. Terminan en rollback.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_ger uuid := '22222222-2222-2222-2222-222222222222';
  v_rec uuid := '33333333-3333-3333-3333-333333333333';
  v_cli uuid := '44444444-4444-4444-4444-444444444444';
  v_trat uuid;
  v_neg_b uuid := gen_random_uuid();
  v_trat_b uuid := gen_random_uuid();
  v_n bigint;
  v_ok boolean;
begin
  select id into v_trat from tratamientos where nombre = 'Limpieza';

  -- 1. anon lee solo las vistas web_*, y estas no exponen datos personales ni costos internos
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  select count(*) into v_n from web_tratamientos where negocio_slug = 'alveo-demo';
  assert v_n = 5, 'anon no ve el tarifario público: ' || v_n;
  select count(*) into v_n from web_profesionales;
  assert v_n = 2, 'anon no ve los profesionales';
  begin
    perform 1 from tratamientos;
    assert false, 'anon lee la tabla tratamientos';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from contactos;
    assert false, 'anon lee contactos';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 2. Un tratamiento oculto o desactivado no aparece en la web
  update tratamientos set visible_en_web = false where id = v_trat;
  set local role anon;
  select count(*) into v_n from web_tratamientos;
  assert v_n = 4, 'un tratamiento oculto sigue en la web';
  reset role;
  update tratamientos set visible_en_web = true where id = v_trat;

  -- 3. Solo gerencia (aal2) cambia precios; el cambio se ve en la web y queda auditado
  perform set_config('request.jwt.claims', json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform guardar_tratamiento(v_trat, 'Limpieza', null, 1, 45, true, true);
    assert false, 'recepción cambia precios';
  exception when insufficient_privilege then null;
  end;
  begin
    update tratamientos set precio = 1;
    assert false, 'recepción edita la tabla directamente';
  exception when insufficient_privilege then null;
  end;
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform guardar_tratamiento(v_trat, 'Limpieza', null, 1, 45, true, true);
    assert false, 'gerencia sin segundo factor cambia precios';
  exception when insufficient_privilege then null;
  end;
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  perform guardar_tratamiento(v_trat, 'Limpieza profunda', 'Nueva descripción', 52.5, 50, true, true);
  perform guardar_tratamiento(null, 'Radiografía', null, 15, 15, true, true);
  reset role;
  assert (select precio from web_tratamientos where id = v_trat) = 52.5, 'el precio nuevo no llega a la web';
  assert (select count(*) from web_tratamientos) = 6, 'el tratamiento nuevo no llega a la web';
  assert exists (select 1 from auditoria where accion = 'cambiar_precio' and registro_id = v_trat
    and (detalle ->> 'precio_anterior')::numeric = 45), 'el cambio de precio no se auditó';

  -- 4. Otro negocio no toca ni ve el tarifario de este
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B', 'negocio-b-sitio');
  insert into tratamientos (id, negocio_id, nombre, precio, duracion_min) values (v_trat_b, v_neg_b, 'B', 1, 10);
  insert into auth.users (id, email) values ('99999999-9999-9999-9999-999999999999', 'ger-b-sitio@example.com');
  insert into perfiles (id, negocio_id, nombre, correo, rol)
  values ('99999999-9999-9999-9999-999999999999', v_neg_b, 'Gerencia B', 'ger-b-sitio@example.com', 'gerencia');
  perform set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-9999-9999-999999999999', 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_n from tratamientos;
  assert v_n = 1, 'la gerencia de B ve tratamientos de A';
  begin
    perform guardar_tratamiento(v_trat, 'Hackeado', null, 0, 10, true, true);
    assert false, 'la gerencia de B edita tratamientos de A';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 5. Solicitudes: solo service_role; consentimiento guardado; límites por celular
  assert not has_function_privilege('anon', 'solicitar_contacto(text,text,text,uuid,text,text,text)', 'execute'), 'anon solicita contacto directo';
  assert not has_function_privilege('authenticated', 'solicitar_contacto(text,text,text,uuid,text,text,text)', 'execute'), 'authenticated solicita contacto directo';
  assert solicitar_contacto('alveo-demo', 'Persona Ficticia', '593990000001', v_trat, 'Mañana', 'Hola', 'v0.1'), 'no se creó la solicitud';
  assert (select count(*) from contactos where celular = '593990000001') = 1, 'la solicitud no quedó guardada';
  assert exists (select 1 from consentimientos c join contactos k on k.consentimiento_id = c.id
    where k.celular = '593990000001' and c.negocio_id = v_neg and c.canal = 'web' and c.version_politica = 'v0.1'), 'no se guardó el consentimiento';
  assert solicitar_contacto('alveo-demo', 'Persona Ficticia', '593990000001', null, null, null, 'v0.1'), 'segunda solicitud';
  assert solicitar_contacto('alveo-demo', 'Persona Ficticia', '593990000001', null, null, null, 'v0.1'), 'tercera solicitud';
  assert not solicitar_contacto('alveo-demo', 'Persona Ficticia', '593990000001', null, null, null, 'v0.1'), 'no limita la cuarta solicitud';
  assert not solicitar_contacto('no-existe', 'Persona Ficticia', '593990000002', null, null, null, 'v0.1'), 'acepta un negocio inexistente';
  -- Un tratamiento de otro negocio se ignora, no se enlaza
  perform solicitar_contacto('alveo-demo', 'Otra Persona', '593990000003', v_trat_b, null, null, 'v0.1');
  assert (select tratamiento_id from contactos where celular = '593990000003') is null, 'enlaza un tratamiento de otro negocio';

  -- 6. Quién lee las solicitudes: recepción y gerencia, no clínico ni otro negocio
  perform set_config('request.jwt.claims', json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select count(*) into v_n from contactos;
  assert v_n = 4, 'recepción no ve las solicitudes: ' || v_n;
  perform marcar_contacto_atendido((select id from contactos limit 1));
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', v_cli, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_n from contactos;
  assert v_n = 0, 'el clínico ve solicitudes de contacto';
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-9999-9999-999999999999', 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_n from contactos;
  assert v_n = 0, 'otro negocio ve solicitudes ajenas';
  begin
    perform marcar_contacto_atendido((select id from public.contactos limit 1));
  exception when others then null;
  end;
  reset role;
end;
$$;

select 'ok: sitio';
rollback;
