-- Pruebas de acceso de Alveo (S1): segundo factor, bloqueo de intentos, usuarios y auditoría.
-- No dejan datos: terminan en rollback. Ejecutar con: npm run test:bd
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111'; -- negocio del seed
  v_ger uuid := '22222222-2222-2222-2222-222222222222'; -- gerencia del seed
  v_rec uuid := '33333333-3333-3333-3333-333333333333'; -- recepción del seed
  v_cli uuid := '44444444-4444-4444-4444-444444444444'; -- clínico del seed
  v_neg_b uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
  v_nuevo uuid := gen_random_uuid();
  v_valor uuid;
  v_hasta timestamptz;
  v_n bigint;
  v_ok boolean;
begin
  -- 1. Segundo factor: gerencia y clínico sin aal2 no obtienen negocio ni rol; recepción sí
  perform set_config('request.jwt.claims', json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  assert (select mi_negocio()) is null, 'gerencia aal1 obtiene negocio';
  assert (select mi_rol()) is null, 'gerencia aal1 obtiene rol';
  select count(*) into v_n from negocios;
  assert v_n = 0, 'gerencia aal1 ve negocios';
  select count(*) into v_n from perfiles;
  assert v_n = 1, 'gerencia aal1 debe ver solo su propio perfil';
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_cli, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  assert (select mi_negocio()) is null, 'clínico aal1 obtiene negocio';
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  assert (select mi_rol()) = 'gerencia', 'gerencia aal2 no obtiene su rol';
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  assert (select mi_rol()) = 'recepcion', 'recepción no debería exigir segundo factor';
  reset role;

  -- 2. Los contadores de acceso solo los toca service_role
  assert not has_function_privilege('anon', 'registrar_intento_login_fallido(text)', 'execute'), 'anon cuenta intentos';
  assert not has_function_privilege('authenticated', 'registrar_intento_login_fallido(text)', 'execute'), 'authenticated cuenta intentos';
  assert not has_function_privilege('authenticated', 'limpiar_intentos_login(text)', 'execute'), 'authenticated limpia intentos';
  assert not has_function_privilege('authenticated', 'login_bloqueado(text)', 'execute'), 'authenticated consulta bloqueos';
  assert not has_function_privilege('authenticated', 'permitir_recuperacion(text)', 'execute'), 'authenticated gasta cuota de recuperación';
  assert has_function_privilege('service_role', 'registrar_intento_login_fallido(text)', 'execute'), 'service_role no puede contar intentos';

  -- 3. Bloqueo: al tercer intento fallido, 15 minutos; limpiar lo levanta
  assert registrar_intento_login_fallido('Alguien@Ejemplo.test') is null, 'bloquea en el intento 1';
  assert registrar_intento_login_fallido('alguien@ejemplo.test') is null, 'bloquea en el intento 2';
  v_hasta := registrar_intento_login_fallido('alguien@ejemplo.test');
  assert v_hasta between now() + interval '14 minutes' and now() + interval '16 minutes', 'no bloquea 15 min en el intento 3';
  assert login_bloqueado('ALGUIEN@ejemplo.test') is not null, 'el bloqueo no se consulta sin distinguir mayúsculas';
  perform limpiar_intentos_login('alguien@ejemplo.test');
  assert login_bloqueado('alguien@ejemplo.test') is null, 'limpiar no levanta el bloqueo';

  -- 4. Recuperación: 3 enlaces por hora y por correo
  assert permitir_recuperacion('x@ejemplo.test'), 'recuperación 1';
  assert permitir_recuperacion('x@ejemplo.test'), 'recuperación 2';
  assert permitir_recuperacion('x@ejemplo.test'), 'recuperación 3';
  assert not permitir_recuperacion('x@ejemplo.test'), 'la cuarta recuperación no se limita';

  -- 5. Invitar: solo gerencia con aal2; el negocio sale de la sesión
  insert into auth.users (id, email) values (v_nuevo, 'nuevo@example.com');

  perform set_config('request.jwt.claims', json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform crear_perfil_invitado(v_nuevo, 'Nuevo', 'nuevo@example.com', 'recepcion');
    assert false, 'recepción invita usuarios';
  exception when insufficient_privilege then null;
  end;
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform crear_perfil_invitado(v_nuevo, 'Nuevo', 'nuevo@example.com', 'recepcion');
    assert false, 'gerencia sin segundo factor invita usuarios';
  exception when insufficient_privilege then null;
  end;
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  perform crear_perfil_invitado(v_nuevo, 'Nuevo', 'Nuevo@Example.com', 'recepcion');
  reset role;
  select negocio_id into v_valor from perfiles where id = v_nuevo;
  assert v_valor = v_neg, 'el perfil invitado no quedó en el negocio de quien invita';
  assert (select correo from perfiles where id = v_nuevo) = 'nuevo@example.com', 'el correo no se normaliza';
  assert exists (select 1 from auditoria where accion = 'invitar_usuario' and registro_id = v_nuevo and usuario_id = v_ger),
    'invitar no dejó auditoría';

  -- 6. Roles: gerencia no se cambia a sí misma ni deja el negocio sin gerencia
  set local role authenticated;
  begin
    perform cambiar_estado_perfil(v_ger, false);
    assert false, 'gerencia se desactiva a sí misma';
  exception when raise_exception then null;
  end;
  begin
    perform cambiar_rol_perfil(v_ger, 'recepcion');
    assert false, 'gerencia se cambia el rol';
  exception when raise_exception then null;
  end;
  perform cambiar_rol_perfil(v_nuevo, 'gerencia');
  perform cambiar_estado_perfil(v_nuevo, false);
  perform cambiar_estado_perfil(v_nuevo, true);
  reset role;
  assert (select rol from perfiles where id = v_nuevo) = 'gerencia', 'cambiar_rol_perfil no cambió el rol';
  assert exists (select 1 from auditoria where accion = 'cambiar_rol' and registro_id = v_nuevo), 'cambiar rol no dejó auditoría';
  assert exists (select 1 from auditoria where accion = 'desactivar_usuario' and registro_id = v_nuevo), 'desactivar no dejó auditoría';

  -- La segunda gerencia (v_nuevo) ahora puede quitarse a la primera, pero no a la última
  perform set_config('request.jwt.claims', json_build_object('sub', v_nuevo, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  perform cambiar_rol_perfil(v_ger, 'recepcion');
  reset role;
  assert (select rol from perfiles where id = v_ger) = 'recepcion', 'no se pudo bajar la primera gerencia';

  -- 7. Otro negocio: su gerencia no toca usuarios de este
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B (prueba)', 'negocio-b-prueba');
  insert into auth.users (id, email) values (v_ger_b, 'gerencia-b2@example.com');
  insert into perfiles (id, negocio_id, nombre, correo, rol) values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia-b2@example.com', 'gerencia');
  perform set_config('request.jwt.claims', json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  begin
    perform cambiar_estado_perfil(v_rec, false);
    assert false, 'otro negocio desactiva usuarios ajenos';
  exception when insufficient_privilege then null;
  end;
  begin
    perform cambiar_rol_perfil(v_rec, 'gerencia');
    assert false, 'otro negocio cambia roles ajenos';
  exception when insufficient_privilege then null;
  end;
  reset role;
  assert (select activo from perfiles where id = v_rec), 'el usuario de otro negocio quedó desactivado';

  -- 8. La auditoría no se edita, no se borra y no se vacía, ni siquiera con acceso directo
  begin
    update auditoria set accion = 'otra';
    assert false, 'la auditoría se edita';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from auditoria;
    assert false, 'la auditoría se borra';
  exception when insufficient_privilege then null;
  end;
  begin
    truncate auditoria;
    assert false, 'la auditoría se vacía';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select 'ok: acceso';
rollback;
